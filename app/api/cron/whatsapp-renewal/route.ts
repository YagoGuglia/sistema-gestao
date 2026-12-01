import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildRenewalPromptMessage,
  sendWhatsAppInteractiveButton,
} from "@/lib/whatsapp-cloud";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const now = new Date();
    const inSixtyMinutes = new Date(now.getTime() + 60 * 60 * 1000);

    const ordersToRenew = await prisma.order.findMany({
      where: {
        status: {
          notIn: ["COMPLETED", "CANCELED", "REFUNDED"],
        },
        whatsappOptIn: true,
        whatsappRenewalSent: false,
        whatsappSessionExpiresAt: {
          gt: now,
          lte: inSixtyMinutes,
        },
        tenant: {
          plan: "PRO",
          settings: {
            whatsappCloudEnabled: true,
          },
        },
      },
      include: {
        user: { select: { name: true, phone: true } },
        tenant: {
          include: { settings: true },
        },
      },
      take: 100,
    });

    let sent = 0;
    let errors = 0;

    for (const order of ordersToRenew) {
      try {
        const settings = order.tenant.settings;
        if (!settings?.whatsappPhoneNumberId || !settings?.whatsappAccessToken) {
          continue;
        }

        const destinationPhone = order.whatsappPhone || order.user?.phone;
        if (!destinationPhone) continue;

        const customerName = order.user?.name?.trim() || "Cliente";
        const loja = settings.companyName || order.tenant.name || "Vitrinia";

        const result = await sendWhatsAppInteractiveButton({
          phoneNumberId: settings.whatsappPhoneNumberId,
          accessToken: settings.whatsappAccessToken,
          to: destinationPhone,
          bodyText: buildRenewalPromptMessage(customerName, loja),
          buttonId: `RENEW_ORDER_${order.id}`,
          buttonTitle: "Continuar acompanhando",
        });

        if (result.ok) {
          await prisma.order.update({
            where: { id: order.id },
            data: { whatsappRenewalSent: true },
          });
          sent += 1;
        } else {
          errors += 1;
        }
      } catch (err) {
        console.error(`[Cron WhatsApp Renewal] Erro no pedido ${order.id}:`, err);
        errors += 1;
      }
    }

    return NextResponse.json({
      success: true,
      checked: ordersToRenew.length,
      sent,
      errors,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Falha ao processar lembretes.";
    console.error("[Cron WhatsApp Renewal] Erro geral:", error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
