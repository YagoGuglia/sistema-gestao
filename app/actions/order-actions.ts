"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { requireTenant } from "@/lib/supabase/server";
import { executeGatewayRefund, GatewayProvider } from "@/lib/gateways/refund";
import { notifyOrderStatusViaWhatsApp } from "@/lib/whatsapp-cloud";
import { z } from "zod";

interface OrderItemInput {
  productId: string;
  quantity: number;
  price: number;
  observation?: string;
}

export async function createManualOrder(data: {
  userId: string;
  orderType: string; // "RETIRADA" or "DELIVERY"
  paymentMethod?: string;
  depositAmount?: number;
  pixPaymentId?: string;
  status?: string;   // "RECEIVED", "PREPARING", "DONE"
  scheduledAt?: Date | null;
  deliveryFee: number;
  observation?: string;
  items: OrderItemInput[];
}) {
  try {
    const tenantId = await requireTenant();
    const totalItemsAmount = data.items.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    const totalAmount = totalItemsAmount + data.deliveryFee;

    const order = await prisma.$transaction(async (tx) => {
      // Buscar custos atuais dos produtos para "travar" no momento da venda (snapshot)
      const products = await tx.product.findMany({
        where: { id: { in: data.items.map(i => i.productId) } },
        select: { id: true, costPrice: true }
      });
      const costMap = new Map(products.map(p => [p.id, p.costPrice]));

      // 1. Criar o pedido
      const newOrder = await tx.order.create({
        data: {
          tenantId,
          userId: data.userId,
          totalAmount,
          depositAmount: data.depositAmount || 0,
          paymentMethod: (data.paymentMethod || "PIX") as any,
          pixPaymentId: data.pixPaymentId || null,
          status: (data.status === "RECEIVED" ? "PENDING" : data.status || "PENDING") as any,
          isManual: true,
          orderType: data.orderType,
          scheduledAt: data.scheduledAt,
          deliveryFee: data.deliveryFee,
          observation: data.observation,
          items: {
            create: data.items.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
              costPrice: costMap.get(item.productId) || 0,
              observation: item.observation || null
            }))
          }
        }
      });

      // 2. Dar baixa no estoque do produto e das matérias-primas (Ficha Técnica)
      for (const item of data.items) {
        // Reduz estoque do produto final
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } }
        });

        // Registrar Log de saída de venda (Sales)
        await tx.stockLog.create({
          data: {
            tenantId,
            productId: item.productId,
            quantityChange: -Math.abs(item.quantity),
            type: "SALE",
            justification: `Venda via pedido manual #${newOrder.id}`
          }
        });

        // Reduzir estoques de matérias-primas baseados nas receitas (Ficha Técnica)
        const productWithRecipe = await tx.product.findUnique({
          where: { id: item.productId },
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
                justification: `Consumo de insumo na receita de "${productWithRecipe.name}" (Pedido #${newOrder.id})`
              }
            });
          }
        }
      }


      // 3. Se houver data agendada, cria o agendamento já confirmado
      if (data.scheduledAt) {
        const startTime = new Date(data.scheduledAt);
        const endTime = new Date(startTime.getTime() + 30 * 60000);

        await tx.appointment.create({
          data: {
            tenantId,
            userId: data.userId,
            orderId: newOrder.id,
            startTime,
            endTime,
            status: "CONFIRMED",
          },
        });
      }

      return newOrder;
    });

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/produtos");
    revalidatePath("/");
    
    return { success: true, orderId: order.id };
  } catch (error) {
    console.error("Erro ao criar pedido:", error);
    return { error: "Falha ao registrar pedido." };
  }
}

function mapOrderStatusToAppointmentStatus(orderStatus: string): "CONFIRMED" | "COMPLETED" | "CANCELED" | "SCHEDULED" | null {
  switch (orderStatus) {
    case "PENDING":
    case "RECEIVED":
      return "SCHEDULED";
    case "CONFIRMED":
    case "PREPARING":
    case "READY_FOR_PICKUP":
    case "IN_TRANSIT":
      return "CONFIRMED";
    case "COMPLETED":
    case "DONE":
      return "COMPLETED";
    case "CANCELED":
    case "CANCELLED":
    case "REFUNDED":
      return "CANCELED";
    default:
      return null;
  }
}

export async function acceptOrder(orderId: string): Promise<{ success?: boolean; error?: string }> {
  try {
    const tenantId = await requireTenant();
    const order = await prisma.order.findFirst({ where: { id: orderId, tenantId } });
    if (!order) return { error: "Pedido não encontrado ou sem permissão." };
    if (order.status !== "PENDING" && (order.status as string) !== "RECEIVED") {
      return { error: "Pedido não está mais pendente." };
    }
    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: "PREPARING" as any },
      });
      await tx.appointment.updateMany({
        where: { orderId, tenantId },
        data: { status: "CONFIRMED" },
      });
    });

    try {
      await notifyOrderStatusViaWhatsApp(orderId, "PREPARING", tenantId);
    } catch (e) {
      console.error("[acceptOrder] Erro notificação WhatsApp:", e);
    }

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");
    return { success: true };
  } catch (error: any) {
    console.error("Erro ao aceitar pedido:", error);
    return { error: error.message || "Falha ao aceitar pedido." };
  }
}

export async function rejectOrder(orderId: string): Promise<{ success?: boolean; error?: string; refunded?: boolean }> {
  try {
    const tenantId = await requireTenant();
    const order = await prisma.order.findFirst({
      where: { id: orderId, tenantId },
      include: {
        items: true,
        tenant: { include: { settings: true } },
      },
    });
    if (!order) return { error: "Pedido não encontrado ou sem permissão." };
    if (order.status === "CANCELED" || (order.status as string) === "CANCELLED" || order.status === "REFUNDED") {
      return { error: "Pedido já está cancelado ou estornado." };
    }

    const settings = order.tenant?.settings;
    let finalStatus: "CANCELED" | "REFUNDED" = "CANCELED";
    let refundStatusNote = "";

    // Tentar estorno automático se houver gateway configurado
    if (order.pixPaymentId && settings?.gatewayProvider && settings?.gatewayAccessToken) {
      const refundResult = await executeGatewayRefund({
        provider: settings.gatewayProvider as GatewayProvider,
        accessToken: settings.gatewayAccessToken,
        paymentId: order.pixPaymentId,
        amount: order.totalAmount,
        reason: "Pedido recusado pelo lojista",
      });
      if (refundResult.success) {
        finalStatus = "REFUNDED";
        refundStatusNote = `\n[ESTORNO AUTOMÁTICO REALIZADO VIA ${settings.gatewayProvider}] ID: ${refundResult.refundId}`;
      } else {
        refundStatusNote = `\n[ALERTA ESTORNO MANUAL NECESSÁRIO]: ${refundResult.message}`;
      }
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: finalStatus,
          observation: order.observation
            ? `${order.observation}\n[RECUSADO PELO LOJISTA]${refundStatusNote}`
            : `[RECUSADO PELO LOJISTA]${refundStatusNote}`,
        },
      });
      await tx.appointment.updateMany({
        where: { orderId, tenantId },
        data: { status: "CANCELED", notes: "Recusado pelo lojista" },
      });
      // Restaurar estoque
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
        await tx.stockLog.create({
          data: {
            tenantId: order.tenantId,
            productId: item.productId,
            quantityChange: Math.abs(item.quantity),
            type: "MANUAL",
            justification: `Estorno por recusa do pedido #${orderId.slice(-6).toUpperCase()}`,
          },
        });
      }
    });

    try {
      await notifyOrderStatusViaWhatsApp(orderId, finalStatus, tenantId);
    } catch (e) {
      console.error("[rejectOrder] Erro notificação WhatsApp:", e);
    }

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/produtos");
    revalidatePath("/admin/financeiro");
    return { success: true, refunded: finalStatus === "REFUNDED" };
  } catch (error: any) {
    console.error("Erro ao recusar pedido:", error);
    return { error: error.message || "Falha ao recusar pedido." };
  }
}

export async function updateOrderStatus(orderId: string, status: string) {
  try {
    const tenantId = await requireTenant();
    const order = await prisma.order.findFirst({
      where: { id: orderId, tenantId },
      select: { id: true },
    });
    if (!order) {
      return { error: "Pedido não encontrado ou sem permissão." };
    }

    const normalizedStatus = status === "RECEIVED" ? "PENDING" : status === "DONE" ? "COMPLETED" : status;
    const mappedAppointmentStatus = mapOrderStatusToAppointmentStatus(normalizedStatus);

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { status: normalizedStatus as any },
      });
      if (mappedAppointmentStatus) {
        await tx.appointment.updateMany({
          where: { orderId, tenantId },
          data: { status: mappedAppointmentStatus },
        });
      }
    });

    try {
      await notifyOrderStatusViaWhatsApp(orderId, normalizedStatus, tenantId);
    } catch (e) {
      console.error("[updateOrderStatus] Erro notificação WhatsApp:", e);
    }

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");
    return { success: true };
  } catch (error) {
    console.error("Erro ao atualizar status:", error);
    return { error: "Falha ao atualizar status." };
  }
}

export async function cancelOrder(orderId: string, justification: string) {
  if (!justification?.trim()) {
    return { error: "Justificativa é obrigatória para cancelar um pedido." };
  }
  try {
    const tenantId = await requireTenant();

    // Buscar pedido garantindo isolamento por tenantId (RLS)
    const order = await prisma.order.findFirst({
      where: { id: orderId, tenantId },
      include: {
        items: true,
        tenant: {
          include: { settings: true },
        },
      },
    });

    if (!order) return { error: "Pedido não encontrado ou sem permissão." };
    if (order.status === "CANCELED" || (order.status as string) === "CANCELLED" || order.status === "REFUNDED") {
      return { error: "Pedido já está cancelado ou estornado." };
    }

    const settings = order.tenant?.settings;
    const limitHours = settings?.cancellationHoursLimit ?? 2;
    const hoursSinceCreation = (Date.now() - new Date(order.createdAt).getTime()) / (1000 * 60 * 60);
    const isWithinRefundLimit = hoursSinceCreation <= limitHours;

    let refundStatusNote = "";
    let finalStatus: "CANCELED" | "REFUNDED" = "CANCELED";

    // Se o pedido tiver pagamento via gateway registrado e estiver dentro do limite de horas
    if (order.pixPaymentId && settings?.gatewayProvider && settings?.gatewayAccessToken) {
      if (isWithinRefundLimit) {
        const refundResult = await executeGatewayRefund({
          provider: settings.gatewayProvider as GatewayProvider,
          accessToken: settings.gatewayAccessToken,
          paymentId: order.pixPaymentId,
          amount: order.totalAmount,
          reason: justification,
        });

        if (refundResult.success) {
          finalStatus = "REFUNDED";
          refundStatusNote = `\n[ESTORNO AUTOMÁTICO REALIZADO VIA ${settings.gatewayProvider}] ID: ${refundResult.refundId}`;
        } else {
          refundStatusNote = `\n[ALERTA ESTORNO MANUAL NECESSÁRIO]: ${refundResult.message}`;
        }
      } else {
        refundStatusNote = `\n[PRAZO DE ESTORNO EXPIRADO]: Pedido cancelado após ${limitHours}h da criação. Estorno automático desativado.`;
      }
    }

    await prisma.$transaction(async (tx) => {
      // Atualizar status do pedido
      await tx.order.update({
        where: { id: orderId },
        data: { 
          status: finalStatus,
          observation: order.observation 
            ? `${order.observation}\n[CANCELADO] ${justification}${refundStatusNote}`
            : `[CANCELADO] ${justification}${refundStatusNote}`
        }
      });

      await tx.appointment.updateMany({
        where: { orderId, tenantId },
        data: { status: "CANCELED", notes: "Recusado pelo lojista" },
      });
      await tx.appointment.updateMany({
        where: { orderId, tenantId },
        data: { status: "CANCELED", notes: `Cancelado: ${justification}` },
      });

      // Restaurar estoque de cada item
      for (const item of order.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } }
        });
        await tx.stockLog.create({
          data: {
            tenantId: order.tenantId,
            productId: item.productId,
            quantityChange: Math.abs(item.quantity),
            type: "MANUAL",
            justification: `Estorno por cancelamento do pedido #${orderId.slice(-6).toUpperCase()} — ${justification}`
          }
        });
      }
    });

    try {
      await notifyOrderStatusViaWhatsApp(orderId, finalStatus, tenantId);
    } catch (e) {
      console.error("[cancelOrder] Erro notificação WhatsApp:", e);
    }

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/produtos");
    revalidatePath("/admin/financeiro");
    revalidatePath("/");
    return { success: true, refunded: finalStatus === "REFUNDED", note: refundStatusNote };
  } catch (error: any) {
    console.error("Erro ao cancelar pedido:", error);
    return { error: error.message || "Falha ao cancelar pedido." };
  }
}

const UpdateOrderSchema = z.object({
  orderId: z.string().min(1),
  customerName: z.string().trim().min(1, "Nome do cliente é obrigatório."),
  customerPhone: z.string().trim().min(8, "WhatsApp do cliente é obrigatório."),
  orderType: z.enum(["RETIRADA", "DELIVERY"]),
  scheduledAt: z.string().nullable().optional(),
  deliveryFee: z.number().min(0).default(0),
  discount: z.number().min(0).default(0),
  paymentMethod: z.enum(["PIX", "MONEY", "CARD_DEBIT", "CARD_CREDIT"]),
  paymentTiming: z.enum(["NOW_PIX", "ON_SITE"]),
  changeAmount: z.number().min(0).nullable().optional(),
  observation: z.string().max(1000).nullable().optional(),
  deliveryStreet: z.string().nullable().optional(),
  deliveryNumber: z.string().nullable().optional(),
  deliveryComplement: z.string().nullable().optional(),
  deliveryNeighborhood: z.string().nullable().optional(),
  deliveryCity: z.string().nullable().optional(),
  deliveryState: z.string().nullable().optional(),
  deliveryZipCode: z.string().nullable().optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.number().int().min(1),
        price: z.number().min(0),
        observation: z.string().nullable().optional(),
      })
    )
    .min(1, "O pedido deve ter pelo menos 1 item."),
});

export async function updateOrder(rawInput: z.infer<typeof UpdateOrderSchema>) {
  try {
    const tenantId = await requireTenant();
    const parsed = UpdateOrderSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || "Dados inválidos para atualizar o pedido." };
    }

    const data = parsed.data;

    const existingOrder = await prisma.order.findFirst({
      where: { id: data.orderId, tenantId },
      include: { items: true, appointment: true },
    });

    if (!existingOrder) {
      return { error: "Pedido não encontrado ou sem permissão." };
    }

    const subtotal = data.items.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const totalAmount = Math.max(0, subtotal + data.deliveryFee - data.discount);
    const parsedScheduledAt = data.scheduledAt ? new Date(data.scheduledAt) : null;

    if (parsedScheduledAt && Number.isNaN(parsedScheduledAt.getTime())) {
      return { error: "Data/horário de agendamento inválido." };
    }

    await prisma.$transaction(async (tx) => {
      // 1. Atualiza dados do cliente vinculados ao tenant
      const cleanPhone = data.customerPhone.replace(/\D/g, "") || data.customerPhone;
      await tx.user.updateMany({
        where: { id: existingOrder.userId, tenantId },
        data: {
          name: data.customerName,
          phone: cleanPhone,
        },
      });

      // 2. Calcula delta de estoque por produto
      const stockDelta = new Map<string, number>();
      for (const oldItem of existingOrder.items) {
        stockDelta.set(oldItem.productId, (stockDelta.get(oldItem.productId) || 0) + oldItem.quantity);
      }
      for (const newItem of data.items) {
        stockDelta.set(newItem.productId, (stockDelta.get(newItem.productId) || 0) - newItem.quantity);
      }

      for (const [productId, delta] of stockDelta.entries()) {
        if (delta !== 0) {
          await tx.product.updateMany({
            where: { id: productId, tenantId },
            data: { stock: { increment: delta } },
          });
        }
      }

      // 3. Busca costPrice atual dos produtos
      const products = await tx.product.findMany({
        where: { tenantId, id: { in: data.items.map((i) => i.productId) } },
        select: { id: true, costPrice: true },
      });
      const costMap = new Map(products.map((p) => [p.id, p.costPrice]));

      // 4. Recria itens do pedido
      await tx.orderItem.deleteMany({
        where: { orderId: existingOrder.id },
      });

      await tx.order.update({
        where: { id: existingOrder.id },
        data: {
          orderType: data.orderType,
          scheduledAt: parsedScheduledAt,
          deliveryFee: data.deliveryFee,
          totalAmount,
          paymentMethod: data.paymentMethod as any,
          paymentTiming: data.paymentTiming as any,
          changeAmount: data.paymentMethod === "MONEY" ? data.changeAmount ?? null : null,
          observation: data.observation?.trim() || null,
          deliveryStreet: data.orderType === "DELIVERY" ? data.deliveryStreet?.trim() || null : null,
          deliveryNumber: data.orderType === "DELIVERY" ? data.deliveryNumber?.trim() || null : null,
          deliveryComplement: data.orderType === "DELIVERY" ? data.deliveryComplement?.trim() || null : null,
          deliveryNeighborhood: data.orderType === "DELIVERY" ? data.deliveryNeighborhood?.trim() || null : null,
          deliveryCity: data.orderType === "DELIVERY" ? data.deliveryCity?.trim() || null : null,
          deliveryState: data.orderType === "DELIVERY" ? data.deliveryState?.trim() || null : null,
          deliveryZipCode: data.orderType === "DELIVERY" ? data.deliveryZipCode?.trim() || null : null,
          items: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              price: item.price,
              costPrice: costMap.get(item.productId) || 0,
              observation: item.observation?.trim() || null,
            })),
          },
        },
      });

      // 5. Sincroniza agendamento vinculado se houver
      if (parsedScheduledAt) {
        const endTime = new Date(parsedScheduledAt.getTime() + 30 * 60_000);
        if (existingOrder.appointment) {
          await tx.appointment.update({
            where: { id: existingOrder.appointment.id },
            data: { startTime: parsedScheduledAt, endTime },
          });
        }
      }
    });

    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/produtos");
    revalidatePath("/admin/financeiro");
    return { success: true };
  } catch (error: any) {
    console.error("Erro ao atualizar pedido:", error);
    return { error: error?.message || "Falha ao atualizar pedido." };
  }
}
