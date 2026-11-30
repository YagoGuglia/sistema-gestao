"use server";

import { prisma } from "@/lib/prisma";
import { calculateOrderDuration, validateAppointmentSlot } from "@/lib/scheduling";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { generatePixPayload } from "@/lib/pix";

export async function getStoreSettingsForClient(slug: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    include: { settings: true }
  });
  if (!tenant) return null;
  return {
    defaultSchedulingEnabled: tenant.settings?.defaultSchedulingEnabled || false,
    schedulingAppliesTo: tenant.settings?.schedulingAppliesTo || "SERVICES",
  };
}

interface CheckoutData {
  slug: string;
  items: { id: string; price: number; quantity: number; observation?: string }[];
  customer: {
    id?: string;
    name: string;
    phone: string;
  };
  orderType: "DELIVERY" | "RETIRADA";
  scheduledAt?: string | null;
  // Endereço
  customerAddressId?: string | null;
  deliveryStreet?: string | null;
  deliveryNumber?: string | null;
  deliveryComplement?: string | null;
  deliveryNeighborhood?: string | null;
  deliveryCity?: string | null;
  deliveryState?: string | null;
  deliveryZipCode?: string | null;
  // Pagamento
  paymentTiming: string;
  paymentMethod: string;
  changeAmount?: number | null;
}

export async function processCheckout(data: CheckoutData) {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { slug: data.slug },
      include: { settings: true },
    });

    if (!tenant) throw new Error("Loja não encontrada");
    if (tenant.status === "BLOCKED" || tenant.status === "SUSPENDED") {
      throw new Error("Esta loja está temporariamente indisponível para receber pedidos.");
    }

    const tenantId = tenant.id;

    // Se o cliente escolheu um horário, valida antecipadamente antes de iniciar a transação
    let scheduleValidation: any = null;
    let orderDurationMin = 30;

    if (data.scheduledAt && tenant.settings?.defaultSchedulingEnabled) {
      const scheduledDate = new Date(data.scheduledAt);
      orderDurationMin = await calculateOrderDuration(tenantId, data.items);

      scheduleValidation = await validateAppointmentSlot({
        tenantId,
        scheduledAt: scheduledDate,
        durationMin: orderDurationMin,
      });

      if (!scheduleValidation.valid) {
        return { error: scheduleValidation.error };
      }
    }

    // Upsert Customer (nome apenas)
    const user = await prisma.user.upsert({
      where: { tenantId_phone: { tenantId, phone: data.customer.phone } },
      update: {
        name: data.customer.name,
      },
      create: {
        tenantId,
        name: data.customer.name,
        phone: data.customer.phone,
        role: "CUSTOMER",
      },
    });

    const totalItemsAmount = data.items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const deliveryFee = data.orderType === "DELIVERY" ? tenant.settings?.defaultDeliveryFee || 0 : 0;
    const totalAmount = totalItemsAmount + deliveryFee;

    const newOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          tenantId,
          userId: user.id,
          totalAmount,
          status: "PENDING",
          isManual: false,
          orderType: data.orderType,
          scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
          deliveryFee,
          customerAddressId: data.customerAddressId || null,
          deliveryStreet: data.deliveryStreet || null,
          deliveryNumber: data.deliveryNumber || null,
          deliveryComplement: data.deliveryComplement || null,
          deliveryNeighborhood: data.deliveryNeighborhood || null,
          deliveryCity: data.deliveryCity || null,
          deliveryState: data.deliveryState || null,
          deliveryZipCode: data.deliveryZipCode || null,
          paymentTiming: (data.paymentTiming === "NOW_PIX" ? "NOW_PIX" : "ON_SITE") as any,
          paymentMethod: (data.paymentMethod || "PIX") as any,
          changeAmount: data.changeAmount || null,
        },
      });

      for (const item of data.items) {
        // Create OrderItem
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.id,
            quantity: item.quantity,
            price: item.price,
            observation: item.observation || null,
          },
        });

        // Update Stock and create Log
        await tx.product.update({
          where: { id: item.id },
          data: { stock: { decrement: item.quantity } },
        });

        await tx.stockLog.create({
          data: {
            tenantId,
            productId: item.id,
            quantityChange: -Math.abs(item.quantity),
            type: "SALE",
            justification: `Venda via Vitrine #${order.id}`,
          },
        });

        // Deduct Raw Material Ingredients (BOM)
        const productWithRecipe = await tx.product.findUnique({
          where: { id: item.id },
          include: { ingredients: true }
        });

        if (productWithRecipe?.ingredients && productWithRecipe.ingredients.length > 0) {
          for (const ing of productWithRecipe.ingredients) {
            const rawDeduction = ing.quantity * item.quantity;
            await tx.product.update({
              where: { id: ing.ingredientId },
              data: { stock: { decrement: rawDeduction } }
            });

            await tx.stockLog.create({
              data: {
                tenantId,
                productId: ing.ingredientId,
                quantityChange: -Math.abs(rawDeduction),
                type: "BOM_CONSUMPTION",
                justification: `Consumo de insumo na receita de "${productWithRecipe.name}" (Pedido #${order.id})`
              }
            });
          }
        }
      }


      // Se houver agendamento validado, cria o appointment
      if (data.scheduledAt && scheduleValidation && scheduleValidation.valid) {
        // Calcula valor da comissão se aplicável
        let commissionValue = 0;
        if (tenant.settings?.enableCommissions && scheduleValidation.commissionRate > 0) {
          commissionValue = Math.round((totalItemsAmount * (scheduleValidation.commissionRate / 100)) * 100) / 100;
        }

        await tx.appointment.create({
          data: {
            tenantId,
            userId: user.id,
            orderId: order.id,
            staffId: scheduleValidation.staffId,
            startTime: scheduleValidation.startTime,
            endTime: scheduleValidation.endTime,
            status: "SCHEDULED", // Aguardando aceite do lojista
            commission: commissionValue,
          },
        });
      }

      return order;
    });

    return { success: true, orderId: newOrder.id };
  } catch (error: any) {
    console.error(error);
    return { error: error.message || "Erro ao processar o pedido" };
  }
}

const CreateStoreOrderSchema = z.object({
  slug: z.string().min(1),
  userId: z.string().optional(),
  customerName: z.string().min(2, "Informe seu nome"),
  customerPhone: z.string().optional(),
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        quantity: z.number().int().min(1),
        observation: z.string().optional(),
        scheduledAt: z.string().optional().nullable(),
        staffId: z.string().optional().nullable(),
      })
    )
    .min(1, "Sua sacola está vazia"),
  orderType: z.enum(["DELIVERY", "RETIRADA"]),
  scheduledAt: z.string().optional().nullable(),
  staffId: z.string().optional().nullable(),
  customerAddressId: z.string().optional().nullable(),
  deliveryZipCode: z.string().optional().nullable(),
  deliveryStreet: z.string().optional().nullable(),
  deliveryNumber: z.string().optional().nullable(),
  deliveryComplement: z.string().optional().nullable(),
  deliveryNeighborhood: z.string().optional().nullable(),
  deliveryCity: z.string().optional().nullable(),
  deliveryState: z.string().optional().nullable(),
  saveAddress: z.boolean().optional(),
  paymentMethod: z.enum(["PIX", "MONEY", "CARD_CREDIT", "CARD_DEBIT"]),
  changeAmount: z.number().optional().nullable(),
});

export async function createStoreOrder(rawInput: z.infer<typeof CreateStoreOrderSchema>) {
  try {
    const parsed = CreateStoreOrderSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || "Dados do pedido inválidos." };
    }
    const data = parsed.data;

    const tenant = await prisma.tenant.findUnique({
      where: { slug: data.slug },
      include: { settings: true },
    });

    if (!tenant) return { error: "Loja não encontrada." };
    if (tenant.status === "BLOCKED" || tenant.status === "SUSPENDED") {
      return { error: "Esta loja está temporariamente indisponível para receber pedidos." };
    }

    const tenantId = tenant.id;

    // Busca produtos autoritativos no banco (isolamento por tenantId)
    const dbProducts = await prisma.product.findMany({
      where: {
        tenantId,
        id: { in: data.items.map((i) => i.id) },
      },
      include: { ingredients: true },
    });

    if (dbProducts.length === 0) {
      return { error: "Nenhum item válido encontrado no catálogo desta loja." };
    }
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    // Determina data/horário agendado (do item de serviço ou do pedido)
    const firstScheduledItem = data.items.find((i) => i.scheduledAt);
    const effectiveScheduledAt = data.scheduledAt || firstScheduledItem?.scheduledAt || null;
    const effectiveStaffId = data.staffId || firstScheduledItem?.staffId || null;

    let scheduleValidation: any = null;
    if (effectiveScheduledAt) {
      const scheduledDate = new Date(effectiveScheduledAt);
      const orderDurationMin = await calculateOrderDuration(tenantId, data.items);

      scheduleValidation = await validateAppointmentSlot({
        tenantId,
        scheduledAt: scheduledDate,
        durationMin: orderDurationMin,
      });

      if (!scheduleValidation.valid) {
        return { error: scheduleValidation.error || "Horário indisponível." };
      }
    }

    // Resolve usuário (prioriza userId autenticado via Google; senão upsert por telefone)
    const cleanPhone = (data.customerPhone || "").replace(/\D/g, "");
    let resolvedUser = data.userId
      ? await prisma.user.findUnique({ where: { id: data.userId } })
      : null;

    if (resolvedUser) {
      if (cleanPhone.length >= 10 && resolvedUser.phone !== cleanPhone) {
        const conflict = await prisma.user.findUnique({
          where: { tenantId_phone: { tenantId, phone: cleanPhone } },
        });
        if (!conflict) {
          resolvedUser = await prisma.user.update({
            where: { id: resolvedUser.id },
            data: { phone: cleanPhone, name: data.customerName || resolvedUser.name },
          });
        }
      }
    } else {
      if (cleanPhone.length < 10) {
        return { error: "Informe um WhatsApp válido com DDD para continuar." };
      }
      resolvedUser = await prisma.user.upsert({
        where: { tenantId_phone: { tenantId, phone: cleanPhone } },
        update: { name: data.customerName },
        create: {
          tenantId,
          name: data.customerName,
          phone: cleanPhone,
          role: "CUSTOMER",
        },
      });
    }

    // Calcula totais com preços autoritativos do banco
    let totalItemsAmount = 0;
    for (const item of data.items) {
      const dbProd = productMap.get(item.id);
      if (!dbProd) return { error: "Produto inválido no carrinho." };
      totalItemsAmount += dbProd.price * item.quantity;
    }

    const deliveryFee =
      data.orderType === "DELIVERY" ? tenant.settings?.defaultDeliveryFee || 0 : 0;
    const totalAmount = totalItemsAmount + deliveryFee;

    // Se pediu para salvar o novo endereço no perfil
    let resolvedAddressId = data.customerAddressId || null;
    if (
      data.orderType === "DELIVERY" &&
      !resolvedAddressId &&
      data.saveAddress &&
      data.deliveryStreet &&
      data.deliveryNumber &&
      data.deliveryCity
    ) {
      const savedAddr = await prisma.customerAddress.create({
        data: {
          userId: resolvedUser.id,
          label: "Casa",
          zipCode: (data.deliveryZipCode || "").replace(/\D/g, ""),
          street: data.deliveryStreet,
          number: data.deliveryNumber,
          complement: data.deliveryComplement || "",
          neighborhood: data.deliveryNeighborhood || "",
          city: data.deliveryCity,
          state: data.deliveryState || "",
          isDefault: false,
        },
      });
      resolvedAddressId = savedAddr.id;
    }

    const newOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          tenantId,
          userId: resolvedUser!.id,
          totalAmount,
          status: "PENDING",
          isManual: false,
          orderType: data.orderType,
          scheduledAt: effectiveScheduledAt ? new Date(effectiveScheduledAt) : null,
          deliveryFee,
          customerAddressId: resolvedAddressId,
          deliveryStreet: data.deliveryStreet || null,
          deliveryNumber: data.deliveryNumber || null,
          deliveryComplement: data.deliveryComplement || null,
          deliveryNeighborhood: data.deliveryNeighborhood || null,
          deliveryCity: data.deliveryCity || null,
          deliveryState: data.deliveryState || null,
          deliveryZipCode: data.deliveryZipCode || null,
          paymentTiming: data.paymentMethod === "PIX" ? "NOW_PIX" : "ON_SITE",
          paymentMethod: data.paymentMethod,
          changeAmount: data.changeAmount || null,
        },
      });

      for (const item of data.items) {
        const dbProd = productMap.get(item.id)!;

        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: dbProd.id,
            quantity: item.quantity,
            price: dbProd.price,
            costPrice: dbProd.costPrice,
            observation: item.observation || null,
          },
        });

        if (!dbProd.isService) {
          await tx.product.update({
            where: { id: dbProd.id },
            data: { stock: { decrement: item.quantity } },
          });

          await tx.stockLog.create({
            data: {
              tenantId,
              productId: dbProd.id,
              quantityChange: -Math.abs(item.quantity),
              type: "SALE",
              justification: `Venda via Vitrine #${order.id.slice(-6).toUpperCase()}`,
            },
          });

          if (dbProd.ingredients && dbProd.ingredients.length > 0) {
            for (const ing of dbProd.ingredients) {
              const rawDeduction = ing.quantity * item.quantity;
              await tx.product.update({
                where: { id: ing.ingredientId },
                data: { stock: { decrement: rawDeduction } },
              });
              await tx.stockLog.create({
                data: {
                  tenantId,
                  productId: ing.ingredientId,
                  quantityChange: -Math.abs(rawDeduction),
                  type: "BOM_CONSUMPTION",
                  justification: `Insumo de "${dbProd.name}" (Pedido #${order.id.slice(-6).toUpperCase()})`,
                },
              });
            }
          }
        }
      }

      if (effectiveScheduledAt && scheduleValidation?.valid) {
        let commissionValue = 0;
        if (tenant.settings?.enableCommissions && scheduleValidation.commissionRate > 0) {
          commissionValue =
            Math.round(totalItemsAmount * (scheduleValidation.commissionRate / 100) * 100) / 100;
        }

        await tx.appointment.create({
          data: {
            tenantId,
            userId: resolvedUser!.id,
            orderId: order.id,
            staffId: effectiveStaffId || scheduleValidation.staffId || null,
            startTime: scheduleValidation.startTime,
            endTime: scheduleValidation.endTime,
            status: "SCHEDULED",
            commission: commissionValue,
          },
        });
      }

      return order;
    });

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");

    let pixPayload: string | null = null;
    if (data.paymentMethod === "PIX" && tenant.settings?.pixKey) {
      pixPayload = generatePixPayload({
        pixKey: tenant.settings.pixKey,
        merchantName: tenant.settings.companyName || tenant.name,
        amount: totalAmount,
        txid: newOrder.id.slice(-10).toUpperCase(),
      });
    }

    return {
      success: true,
      orderId: newOrder.id,
      totalAmount,
      pixPayload,
    };
  } catch (error: any) {
    console.error("Erro em createStoreOrder:", error);
    return { error: error.message || "Erro ao finalizar o pedido." };
  }
}

