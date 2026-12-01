"use server";

import { prisma } from "@/lib/prisma";
import { requireTenant } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { getAvailableSlotsForDate } from "@/lib/scheduling";
import { notifyOrderStatusViaWhatsApp } from "@/lib/whatsapp-cloud";
import { z } from "zod";

export async function getAppointments() {
  const tenantId = await requireTenant();
  return prisma.appointment.findMany({
    where: { tenantId },
    include: {
      user: { select: { name: true, phone: true } },
      staff: { select: { id: true, name: true } },
      order: {
        select: {
          id: true,
          totalAmount: true,
          depositAmount: true,
          status: true,
          pixPaymentId: true,
          orderType: true,
          items: {
            select: {
              quantity: true,
              product: { select: { name: true, isService: true } },
            },
          },
        },
      },
    },
    orderBy: { startTime: "asc" },
  });
}

/**
 * Consulta pública de horários disponíveis chamada pelo checkout da loja
 */
export async function getStoreAvailableSlots(slug: string, dateStr: string, durationMin: number) {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { slug },
      select: { id: true },
    });

    if (!tenant) {
      return { error: "Loja não encontrada." };
    }

    const result = await getAvailableSlotsForDate({
      tenantId: tenant.id,
      dateStr,
      durationMin,
    });

    return result;
  } catch (error: any) {
    console.error("Erro ao buscar horários disponíveis:", error);
    return { error: "Falha ao calcular horários disponíveis." };
  }
}

/**
 * Lojista aceita o agendamento
 */
export async function acceptAppointment(id: string) {
  const tenantId = await requireTenant();
  try {
    const apt = await prisma.appointment.update({
      where: { id, tenantId },
      data: { status: "CONFIRMED" },
      include: { order: true },
    });

    if (apt.orderId) {
      await prisma.order.update({
        where: { id: apt.orderId },
        data: { status: "PREPARING" },
      });
      try {
        await notifyOrderStatusViaWhatsApp(apt.orderId, "PREPARING", tenantId);
      } catch (e) {
        console.error("[acceptAppointment] Erro notificação WhatsApp:", e);
      }
    }

    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    return { success: true };
  } catch (error) {
    console.error("Erro ao aceitar agendamento:", error);
    return { error: "Falha ao aceitar agendamento." };
  }
}

/**
 * Lojista recusa o agendamento (libera o horário imediatamente)
 */
export async function rejectAppointment(id: string, reason?: string) {
  const tenantId = await requireTenant();
  try {
    const justification = reason?.trim() || "Horário indisponível no momento";

    const apt = await prisma.appointment.update({
      where: { id, tenantId },
      data: {
        status: "CANCELED",
        notes: `Recusado pelo lojista: ${justification}`,
      },
      include: { order: true },
    });

    if (apt.orderId) {
      await prisma.order.update({
        where: { id: apt.orderId },
        data: {
          status: "CANCELED",
          observation: `[RECUSADO] ${justification}`,
        },
      });
      try {
        await notifyOrderStatusViaWhatsApp(apt.orderId, "CANCELED", tenantId);
      } catch (e) {
        console.error("[rejectAppointment] Erro notificação WhatsApp:", e);
      }
    }

    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    return { success: true };
  } catch (error) {
    console.error("Erro ao recusar agendamento:", error);
    return { error: "Falha ao recusar agendamento." };
  }
}

export async function updateAppointmentStatus(id: string, status: string, notes?: string) {
  const tenantId = await requireTenant();
  try {
    const orderStatusMap: Record<string, string> = {
      SCHEDULED: "PENDING",
      CONFIRMED: "PREPARING",
      IN_PROGRESS: "PREPARING",
      COMPLETED: "COMPLETED",
      CANCELED: "CANCELED",
    };

    const updatedApt = await prisma.$transaction(async (tx) => {
      const apt = await tx.appointment.update({
        where: { id, tenantId },
        data: { status: status as any, notes },
      });
      if (apt.orderId && orderStatusMap[status]) {
        await tx.order.updateMany({
          where: { id: apt.orderId, tenantId },
          data: { status: orderStatusMap[status] as any },
        });
      }
      return apt;
    });

    if (updatedApt.orderId && orderStatusMap[status]) {
      try {
        await notifyOrderStatusViaWhatsApp(updatedApt.orderId, orderStatusMap[status], tenantId);
      } catch (e) {
        console.error("[updateAppointmentStatus] Erro notificação WhatsApp:", e);
      }
    }

    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    return { success: true };
  } catch (error) {
    console.error(error);
    return { error: "Erro ao atualizar agendamento." };
  }
}

export async function cancelAppointment(id: string, reason: string) {
  const tenantId = await requireTenant();
  try {
    const appointment = await prisma.appointment.findUnique({
      where: { id, tenantId },
      include: { order: true },
    });

    if (!appointment) return { error: "Agendamento não encontrado." };

    const settings = await prisma.globalSettings.findUnique({ where: { tenantId } });
    const limitHours = settings?.cancellationHoursLimit || 2;

    const now = new Date();
    const diffHours = (appointment.startTime.getTime() - now.getTime()) / (1000 * 60 * 60);

    let willRefund = false;
    let nextOrderStatus: "CANCELED" | "REFUNDED" = "CANCELED";
    let orderObservation = `[CANCELADO NA AGENDA] ${reason}`;

    // Se o cliente pagou sinal e cancelou dentro do prazo, nós estornamos
    if (appointment.order && appointment.order.depositAmount > 0) {
      if (diffHours >= limitHours) {
        willRefund = true;
        nextOrderStatus = "REFUNDED";
        orderObservation = `Cancelado e Estornado: ${reason}`;
        console.log("ESTORNO AUTOMÁTICO INICIADO PARA PIX ID:", appointment.order.pixPaymentId);
      } else {
        orderObservation = `Cancelamento tardio (Sem estorno). Motivo: ${reason}`;
      }
    }

    await prisma.$transaction(async (tx) => {
      if (appointment.orderId) {
        await tx.order.updateMany({
          where: { id: appointment.orderId, tenantId },
          data: {
            status: nextOrderStatus,
            observation: orderObservation,
          },
        });
      }

      await tx.appointment.update({
        where: { id, tenantId },
        data: {
          status: "CANCELED",
          notes: `Cancelado: ${reason} ${willRefund ? "(Estornado)" : "(Sem Estorno)"}`,
        },
      });
    });

    if (appointment.orderId) {
      try {
        await notifyOrderStatusViaWhatsApp(appointment.orderId, nextOrderStatus, tenantId);
      } catch (e) {
        console.error("[cancelAppointment] Erro notificação WhatsApp:", e);
      }
    }

    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    return { success: true, refunded: willRefund };
  } catch (error) {
    console.error(error);
    return { error: "Erro ao cancelar agendamento." };
  }
}

export async function getAdminAvailableSlots(dateStr: string, durationMin: number) {
  try {
    const tenantId = await requireTenant();
    return await getAvailableSlotsForDate({
      tenantId,
      dateStr,
      durationMin,
    });
  } catch (error) {
    console.error("Erro ao buscar horários disponíveis (admin):", error);
    return { error: "Falha ao calcular horários disponíveis.", availableSlots: [] };
  }
}

const CreateAgendaAppointmentSchema = z.object({
  dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida."),
  timeStr: z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido."),
  serviceId: z.string().min(1, "Selecione um serviço."),
  staffId: z.string().optional().nullable(),
  clientId: z.string().optional().nullable(),
  newClientName: z.string().optional().nullable(),
  newClientPhone: z.string().optional().nullable(),
  paymentMethod: z.enum(["PIX", "MONEY", "CARD_DEBIT", "CARD_CREDIT"]).default("PIX"),
  notes: z.string().max(500).optional().nullable(),
});

export async function createAgendaAppointment(rawInput: z.infer<typeof CreateAgendaAppointmentSchema>) {
  try {
    const tenantId = await requireTenant();
    const parsed = CreateAgendaAppointmentSchema.safeParse(rawInput);
    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || "Dados inválidos." };
    }

    const data = parsed.data;

    // Constrói data/hora no fuso de Brasília (-03:00) e valida bloqueio retroativo
    const startTime = new Date(`${data.dateStr}T${data.timeStr}:00-03:00`);
    if (Number.isNaN(startTime.getTime())) {
      return { error: "Data ou horário inválido." };
    }

    const now = new Date();
    if (startTime.getTime() < now.getTime() - 60_000) {
      return { error: "Não é possível criar agendamentos em datas ou horários retroativos." };
    }

    const service = await prisma.product.findFirst({
      where: { id: data.serviceId, tenantId, isRawMaterial: false },
      select: { id: true, name: true, price: true, durationMin: true, costPrice: true },
    });

    if (!service) {
      return { error: "Serviço não encontrado ou inativo." };
    }

    let userId = data.clientId?.trim() || "";

    if (!userId) {
      const name = data.newClientName?.trim();
      const phone = data.newClientPhone?.replace(/\D/g, "");
      if (!name || !phone || phone.length < 10) {
        return { error: "Selecione um cliente ou informe nome e WhatsApp válidos." };
      }

      const existingOrNew = await prisma.user.upsert({
        where: { tenantId_phone: { tenantId, phone } },
        update: { name },
        create: {
          tenantId,
          name,
          phone,
          role: "CUSTOMER",
        },
        select: { id: true },
      });
      userId = existingOrNew.id;
    } else {
      const clientExists = await prisma.user.findFirst({
        where: { id: userId, tenantId },
        select: { id: true },
      });
      if (!clientExists) {
        return { error: "Cliente selecionado não pertence a esta loja." };
      }
    }

    const durationMin = service.durationMin || 30;
    const endTime = new Date(startTime.getTime() + durationMin * 60_000);

    await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          tenantId,
          userId,
          totalAmount: service.price,
          depositAmount: 0,
          paymentMethod: data.paymentMethod as any,
          paymentTiming: "ON_SITE",
          status: "CONFIRMED",
          isManual: true,
          orderType: "RETIRADA",
          scheduledAt: startTime,
          deliveryFee: 0,
          observation: data.notes?.trim() || null,
          items: {
            create: {
              productId: service.id,
              quantity: 1,
              price: service.price,
              costPrice: service.costPrice || 0,
              observation: data.notes?.trim() || null,
            },
          },
        },
      });

      await tx.appointment.create({
        data: {
          tenantId,
          userId,
          orderId: order.id,
          staffId: data.staffId || null,
          startTime,
          endTime,
          status: "CONFIRMED",
          notes: data.notes?.trim() || null,
        },
      });
    });

    revalidatePath("/admin/agenda");
    revalidatePath("/admin/pedidos");
    revalidatePath("/admin/clientes");
    return { success: true };
  } catch (error: any) {
    console.error("Erro ao criar agendamento na agenda:", error);
    return { error: error?.message || "Falha ao salvar agendamento." };
  }
}
