import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  buildRenewalConfirmedMessage,
  buildWebhookStatusReplyMessage,
  sendWhatsAppTextMessage,
} from "@/lib/whatsapp-cloud";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");

  if (mode !== "subscribe" || !token || !challenge) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const globalVerifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (globalVerifyToken && token === globalVerifyToken) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  const matchedSettings = await prisma.globalSettings.findFirst({
    where: { whatsappVerifyToken: token },
    select: { id: true },
  });

  if (!matchedSettings) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  return new NextResponse(challenge, {
    status: 200,
    headers: { "Content-Type": "text/plain" },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || body.object !== "whatsapp_business_account") {
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const entries = Array.isArray(body.entry) ? body.entry : [];

    for (const entry of entries) {
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];

      for (const change of changes) {
        const value = change?.value;
        const phoneNumberId = value?.metadata?.phone_number_id
          ? String(value.metadata.phone_number_id)
          : null;

        if (!phoneNumberId) continue;

        const settings = await prisma.globalSettings.findFirst({
          where: { whatsappPhoneNumberId: phoneNumberId },
          include: { tenant: true },
        });

        if (
          !settings ||
          settings.tenant.plan !== "PRO" ||
          !settings.whatsappCloudEnabled ||
          !settings.whatsappAccessToken
        ) {
          continue;
        }

        const loja = settings.companyName || settings.tenant.name || "Vitrinia";
        const contacts = Array.isArray(value?.contacts) ? value.contacts : [];
        const messages = Array.isArray(value?.messages) ? value.messages : [];

        for (const msg of messages) {
          const from = String(msg?.from || "").replace(/\D/g, "");
          if (!from) continue;

          const matchedContact = contacts.find(
            (c: { wa_id?: string; profile?: { name?: string } }) =>
              String(c?.wa_id || "").replace(/\D/g, "") === from
          );
          const waProfileName = matchedContact?.profile?.name?.trim() || "";

          // 1. Clique em botão interativo de renovação ("RENEW_ORDER_{order.id}")
          const buttonId: string | undefined =
            msg?.interactive?.button_reply?.id || msg?.button?.payload;

          if (buttonId && buttonId.startsWith("RENEW_ORDER_")) {
            const orderId = buttonId.slice("RENEW_ORDER_".length).trim();
            if (!orderId) continue;

            const order = await prisma.order.findFirst({
              where: {
                id: orderId,
                tenantId: settings.tenantId,
              },
              include: {
                user: { select: { id: true, name: true, phone: true } },
              },
            });

            if (!order) continue;

            const nextExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
            await prisma.order.update({
              where: { id: order.id },
              data: {
                whatsappOptIn: true,
                whatsappSessionExpiresAt: nextExpiresAt,
                whatsappRenewalSent: false,
                whatsappPhone: order.whatsappPhone || from,
              },
            });

            const customerName = order.user?.name?.trim() || waProfileName || "Cliente";
            const codigo = order.id.slice(-6).toUpperCase();

            await sendWhatsAppTextMessage({
              phoneNumberId: settings.whatsappPhoneNumberId!,
              accessToken: settings.whatsappAccessToken,
              to: from,
              text: buildRenewalConfirmedMessage(customerName, codigo),
            });

            continue;
          }

          // 2. Mensagem de texto com código do pedido (#CODIGO)
          const textBody: string = msg?.text?.body || "";
          const codeMatch = textBody.match(/#([A-Za-z0-9-]{4,36})/);
          if (!codeMatch) continue;

          const rawCode = codeMatch[1].trim();

          let order = null;
          if (rawCode.length > 10) {
            order = await prisma.order.findFirst({
              where: {
                id: rawCode,
                tenantId: settings.tenantId,
              },
              include: {
                user: { select: { id: true, name: true, phone: true } },
              },
            });
          }

          if (!order) {
            order = await prisma.order.findFirst({
              where: {
                tenantId: settings.tenantId,
                id: { endsWith: rawCode, mode: "insensitive" },
              },
              orderBy: { createdAt: "desc" },
              include: {
                user: { select: { id: true, name: true, phone: true } },
              },
            });
          }

          if (!order) {
            order = await prisma.order.findFirst({
              where: {
                tenantId: settings.tenantId,
                id: { startsWith: rawCode, mode: "insensitive" },
              },
              orderBy: { createdAt: "desc" },
              include: {
                user: { select: { id: true, name: true, phone: true } },
              },
            });
          }

          if (!order) continue;

          // Salva o telefone no cadastro do cliente se ainda não houver
          if (order.user && !order.user.phone?.trim()) {
            const phoneConflict = await prisma.user.findUnique({
              where: {
                tenantId_phone: {
                  tenantId: settings.tenantId,
                  phone: from,
                },
              },
              select: { id: true },
            });
            if (!phoneConflict) {
              await prisma.user.update({
                where: { id: order.user.id },
                data: { phone: from },
              });
            }
          }

          const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
          await prisma.order.update({
            where: { id: order.id },
            data: {
              whatsappOptIn: true,
              whatsappRenewalSent: false,
              whatsappSessionExpiresAt: expiresAt,
              whatsappPhone: order.whatsappPhone || from,
            },
          });

          const customerName = order.user?.name?.trim() || waProfileName || "Cliente";
          const codigo = order.id.slice(-6).toUpperCase();
          const replyText = buildWebhookStatusReplyMessage(order.status, {
            customerName,
            codigo,
            loja,
          });

          await sendWhatsAppTextMessage({
            phoneNumberId: settings.whatsappPhoneNumberId!,
            accessToken: settings.whatsappAccessToken,
            to: from,
            text: replyText,
          });
        }
      }
    }

    return NextResponse.json({ received: true }, { status: 200 });
  } catch (error) {
    console.error("[Webhook WhatsApp] Erro ao processar evento:", error);
    return NextResponse.json({ received: true }, { status: 200 });
  }
}
