import { prisma } from "@/lib/prisma";
import { formatPhoneWithCountryCode } from "@/lib/whatsapp";

const META_GRAPH_VERSION = "v21.0";
const FETCH_TIMEOUT_MS = 5000;

interface SendTextParams {
  phoneNumberId: string;
  accessToken: string;
  to: string;
  text: string;
}

interface SendInteractiveButtonParams {
  phoneNumberId: string;
  accessToken: string;
  to: string;
  bodyText: string;
  buttonId: string;
  buttonTitle: string;
}

export interface WhatsAppSendResult {
  ok: boolean;
  messageId?: string;
  error?: string;
}

async function callWhatsAppGraphApi(
  phoneNumberId: string,
  accessToken: string,
  payload: Record<string, unknown>
): Promise<WhatsAppSendResult> {
  const url = `https://graph.facebook.com/${META_GRAPH_VERSION}/${encodeURIComponent(phoneNumberId)}/messages`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const errMsg = data?.error?.message || `HTTP ${res.status}`;
      console.error("[WhatsApp Cloud API] Erro na resposta Meta:", errMsg, data);
      return { ok: false, error: errMsg };
    }

    return {
      ok: true,
      messageId: data?.messages?.[0]?.id,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[WhatsApp Cloud API] Falha de rede/timeout:", message);
    return { ok: false, error: message || "Erro de rede ao contatar Meta API" };
  }
}

export async function sendWhatsAppTextMessage({
  phoneNumberId,
  accessToken,
  to,
  text,
}: SendTextParams): Promise<WhatsAppSendResult> {
  const formattedTo = formatPhoneWithCountryCode(to);
  if (!formattedTo) {
    return { ok: false, error: "Número de destino inválido." };
  }

  return callWhatsAppGraphApi(phoneNumberId, accessToken, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: formattedTo,
    type: "text",
    text: {
      preview_url: false,
      body: text,
    },
  });
}

export async function sendWhatsAppInteractiveButton({
  phoneNumberId,
  accessToken,
  to,
  bodyText,
  buttonId,
  buttonTitle,
}: SendInteractiveButtonParams): Promise<WhatsAppSendResult> {
  const formattedTo = formatPhoneWithCountryCode(to);
  if (!formattedTo) {
    return { ok: false, error: "Número de destino inválido." };
  }

  return callWhatsAppGraphApi(phoneNumberId, accessToken, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: formattedTo,
    type: "interactive",
    interactive: {
      type: "button",
      body: {
        text: bodyText,
      },
      action: {
        buttons: [
          {
            type: "reply",
            reply: {
              id: buttonId,
              title: buttonTitle,
            },
          },
        ],
      },
    },
  });
}

interface TemplateVars {
  customerName: string;
  codigo: string;
  loja: string;
}

export function buildWebhookStatusReplyMessage(
  status: string,
  { customerName, codigo, loja }: TemplateVars
): string {
  const s = status?.toUpperCase();
  switch (s) {
    case "PENDING":
    case "RECEIVED":
      return `Olá ${customerName}! Recebemos seu contato. Seu pedido #${codigo} na *${loja}* está aguardando confirmação da loja. Avisaremos você por aqui assim que for aceito!`;
    case "CONFIRMED":
    case "PREPARING":
    case "IN_PROGRESS":
      return `Olá ${customerName}! Seu pedido #${codigo} na *${loja}* já foi confirmado e está em preparo! Avisaremos por aqui a cada atualização.`;
    case "OUT_FOR_DELIVERY":
    case "IN_TRANSIT":
      return `Olá ${customerName}! Boas notícias: seu pedido #${codigo} na *${loja}* já saiu para entrega!`;
    case "READY":
    case "READY_FOR_PICKUP":
      return `Olá ${customerName}! Seu pedido #${codigo} na *${loja}* já está pronto para retirada!`;
    case "COMPLETED":
    case "DONE":
      return `Olá ${customerName}! Seu pedido #${codigo} na *${loja}* já consta como concluído. Obrigado pela preferência!`;
    case "CANCELLED":
    case "CANCELED":
    case "REFUNDED":
      return `Olá ${customerName}! Seu pedido #${codigo} na *${loja}* foi cancelado. Qualquer dúvida, estamos à disposição por aqui.`;
    default:
      return `Olá ${customerName}! Recebemos seu contato referente ao pedido #${codigo} na *${loja}*. Avisaremos você por aqui a cada atualização!`;
  }
}

export function buildStatusUpdateMessage(
  status: string,
  { customerName, codigo, loja }: TemplateVars
): string | null {
  const s = status?.toUpperCase();
  switch (s) {
    case "CONFIRMED":
    case "PREPARING":
    case "IN_PROGRESS":
      return `Olá ${customerName}! Seu pedido #${codigo} na *${loja}* foi confirmado e já está em preparo!`;
    case "OUT_FOR_DELIVERY":
    case "IN_TRANSIT":
      return `Boas notícias, ${customerName}! Seu pedido #${codigo} na *${loja}* acabou de sair para entrega!`;
    case "READY":
    case "READY_FOR_PICKUP":
      return `Olá ${customerName}! Seu pedido #${codigo} na *${loja}* já está pronto para retirada!`;
    case "COMPLETED":
    case "DONE":
      return `Obrigado pela preferência, ${customerName}! Seu pedido #${codigo} na *${loja}* foi concluído. Até a próxima!`;
    case "CANCELLED":
    case "CANCELED":
    case "REFUNDED":
      return `Olá ${customerName}, seu pedido #${codigo} na *${loja}* foi cancelado. Qualquer dúvida, responda por aqui.`;
    default:
      return null;
  }
}

export function buildRenewalPromptMessage(customerName: string, loja: string): string {
  return `Olá ${customerName}! Você ainda tem um pedido em andamento com ${loja} . Toque no botão abaixo para continuar recebendo as atualizações por aqui:`;
}

export function buildRenewalConfirmedMessage(customerName: string, codigo: string): string {
  return `Perfeito, ${customerName}! Seguiremos avisando você sobre o pedido #${codigo} por aqui.`;
}

/**
 * Dispara notificação automática de atualização de status via WhatsApp Cloud API
 * quando o pedido possui opt-in ativo dentro da janela de 24h e a loja é PRO.
 * Nunca lança exceção para não travar o fluxo do painel administrativo.
 */
export async function notifyOrderStatusViaWhatsApp(
  orderId: string,
  nextStatus: string,
  expectedTenantId?: string
): Promise<void> {
  try {
    const order = await prisma.order.findFirst({
      where: expectedTenantId ? { id: orderId, tenantId: expectedTenantId } : { id: orderId },
      include: {
        user: { select: { name: true, phone: true } },
        tenant: {
          include: {
            settings: true,
          },
        },
      },
    });

    if (!order) return;

    const tenant = order.tenant;
    const settings = tenant?.settings;

    if (tenant?.plan !== "PRO") return;
    if (!settings?.whatsappCloudEnabled) return;
    if (!settings.whatsappPhoneNumberId || !settings.whatsappAccessToken) return;
    if (!order.whatsappOptIn) return;
    if (!order.whatsappSessionExpiresAt || order.whatsappSessionExpiresAt <= new Date()) {
      return;
    }

    const destinationPhone = order.whatsappPhone || order.user?.phone;
    if (!destinationPhone) return;

    const customerName = order.user?.name?.trim() || "Cliente";
    const codigo = order.id.slice(-6).toUpperCase();
    const loja = settings.companyName || tenant.name || "Vitrinia";

    const message = buildStatusUpdateMessage(nextStatus, {
      customerName,
      codigo,
      loja,
    });

    if (!message) return;

    await sendWhatsAppTextMessage({
      phoneNumberId: settings.whatsappPhoneNumberId,
      accessToken: settings.whatsappAccessToken,
      to: destinationPhone,
      text: message,
    });
  } catch (error) {
    console.error("[WhatsApp Cloud] Erro ao disparar notificação de status:", error);
  }
}
