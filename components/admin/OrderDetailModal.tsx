"use client";

import { useState, useTransition } from "react";
import {
  X,
  Phone,
  MapPin,
  Calendar,
  ShoppingBag,
  Banknote,
  Loader2,
  Check,
  Printer,
  AlertTriangle,
  MessageCircle,
} from "lucide-react";
import Link from "next/link";
import { acceptOrder, rejectOrder, updateOrderStatus, cancelOrder } from "@/app/actions/order-actions";

export interface OrderModalItem {
  id: string;
  quantity: number;
  price: number;
  observation?: string | null;
  product: { name: string };
}

export interface OrderModalAddress {
  street: string;
  number: string;
  complement?: string | null;
  neighborhood: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface OrderModalData {
  id: string;
  createdAt: string | Date;
  status: string;
  orderType: string;
  totalAmount: number;
  depositAmount?: number;
  changeAmount?: number | null;
  deliveryFee?: number;
  observation?: string | null;
  scheduledAt?: string | Date | null;
  paymentMethod: string;
  paymentTiming: string;
  pixPaymentId?: string | null;
  customerAddress?: OrderModalAddress | null;
  deliveryStreet?: string | null;
  deliveryNumber?: string | null;
  deliveryComplement?: string | null;
  deliveryNeighborhood?: string | null;
  deliveryCity?: string | null;
  deliveryState?: string | null;
  deliveryZipCode?: string | null;
  user: {
    name: string;
    phone: string;
    email?: string | null;
    address?: string | null;
    neighborhood?: string | null;
    city?: string | null;
  };
  items: OrderModalItem[];
}

interface OrderDetailModalProps {
  order: OrderModalData;
  onClose: () => void;
  onOrderUpdated?: (newStatus: string) => void;
  autoPrintOnAccept?: boolean;
}

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Aguardando Confirmação",
  RECEIVED: "Aguardando Confirmação",
  CONFIRMED: "Confirmado",
  PREPARING: "Preparando",
  READY_FOR_PICKUP: "Pronto para Retirada",
  IN_TRANSIT: "Saiu para Entrega",
  COMPLETED: "Concluído",
  DONE: "Concluído",
  CANCELED: "Cancelado",
  CANCELLED: "Cancelado",
  REFUNDED: "Estornado (Pix)",
};

const STATUS_OPTIONS = [
  { value: "PREPARING", label: "Preparando" },
  { value: "READY_FOR_PICKUP", label: "Pronto p/ Retirada" },
  { value: "IN_TRANSIT", label: "Saiu p/ Entrega" },
  { value: "COMPLETED", label: "Concluído" },
];

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  PIX: "Pix",
  MONEY: "Dinheiro",
  CARD_DEBIT: "Cartão de Débito",
  CARD_CREDIT: "Cartão de Crédito",
};

function formatFullAddress(order: OrderModalData): string | null {
  if (order.customerAddress) {
    const a = order.customerAddress;
    const line1 = `${a.street}, ${a.number}${a.complement ? ` - ${a.complement}` : ""}`;
    const line2 = `${a.neighborhood} • ${a.city}/${a.state}${a.zipCode ? ` (CEP ${a.zipCode})` : ""}`;
    return `${line1} — ${line2}`;
  }
  if (order.deliveryStreet) {
    const line1 = `${order.deliveryStreet}${order.deliveryNumber ? `, ${order.deliveryNumber}` : ""}${order.deliveryComplement ? ` - ${order.deliveryComplement}` : ""}`;
    const line2 = [order.deliveryNeighborhood, order.deliveryCity, order.deliveryState].filter(Boolean).join(", ");
    return line2 ? `${line1} — ${line2}` : line1;
  }
  if (order.user.address) {
    return [order.user.address, order.user.neighborhood, order.user.city].filter(Boolean).join(", ");
  }
  return null;
}

export function OrderDetailModal({ order, onClose, onOrderUpdated, autoPrintOnAccept = false }: OrderDetailModalProps) {
  const [isPending, startTransition] = useTransition();
  const [showCancelSection, setShowCancelSection] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [localStatus, setLocalStatus] = useState(order.status);

  const isPendingStatus = localStatus === "PENDING" || localStatus === "RECEIVED";
  const isCancelledStatus = localStatus === "CANCELED" || localStatus === "CANCELLED" || localStatus === "REFUNDED";
  const isFinalStatus = localStatus === "COMPLETED" || localStatus === "DONE" || isCancelledStatus;

  const shortCode = order.id.slice(-6).toUpperCase();
  const fullAddress = formatFullAddress(order);

  const handleAccept = () => {
    startTransition(async () => {
      const result = await acceptOrder(order.id);
      if (!result.error) {
        setLocalStatus("PREPARING");
        onOrderUpdated?.("PREPARING");
        if (autoPrintOnAccept) {
          window.open(`/recibo/${order.id}/termica?autoprint=1`, "_blank");
        }
      }
    });
  };

  const handleReject = () => {
    startTransition(async () => {
      const result = await rejectOrder(order.id);
      if (!result.error) {
        const nextStatus = result.refunded ? "REFUNDED" : "CANCELED";
        setLocalStatus(nextStatus);
        onOrderUpdated?.(nextStatus);
      }
    });
  };

  const handleStatusChange = (newStatus: string) => {
    startTransition(async () => {
      const result = await updateOrderStatus(order.id, newStatus);
      if (!result.error) {
        setLocalStatus(newStatus);
        onOrderUpdated?.(newStatus);
      }
    });
  };

  const handleCancelConfirm = async () => {
    if (!cancelReason.trim()) {
      setCancelError("Por favor, informe o motivo do cancelamento.");
      return;
    }
    setCancelError("");
    startTransition(async () => {
      const result = await cancelOrder(order.id, cancelReason);
      if (result?.error) {
        setCancelError(result.error);
      } else {
        const nextStatus = result?.refunded ? "REFUNDED" : "CANCELED";
        setLocalStatus(nextStatus);
        setShowCancelSection(false);
        onOrderUpdated?.(nextStatus);
      }
    });
  };

  const handleWhatsApp = () => {
    const baseUrl = window.location.origin;
    const receiptUrl = `${baseUrl}/recibo/${order.id}`;
    let cleanPhone = order.user.phone.replace(/\D/g, "");
    if (cleanPhone.length === 10 || cleanPhone.length === 11) cleanPhone = `55${cleanPhone}`;
    const formattedTotal = order.totalAmount.toFixed(2).replace(".", ",");
    const text = `Olá, ${order.user.name}! 👋\n\n✅ Seu pedido *#${shortCode}* no valor de *R$ ${formattedTotal}* foi registrado com sucesso!\n\n📄 *Comprovante:* ${receiptUrl}\n\nQualquer dúvida, fale conosco por aqui mesmo. 😊`;
    window.open(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(text)}`, "_blank");
  };

  const totalItems = order.items.reduce((acc, i) => acc + i.quantity, 0);
  const subtotal = order.items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const deliveryFee = order.deliveryFee ?? 0;

  const isPaidOnline = order.paymentTiming === "NOW_PIX" || Boolean(order.pixPaymentId);

  const fmtBrl = (v: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-detail-title"
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
          <div>
            <h2 id="order-detail-title" className="font-black text-gray-900 text-base flex items-center gap-2">
              <ShoppingBag size={18} className="text-blue-600" />
              Pedido #{shortCode}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(order.createdAt).toLocaleString("pt-BR", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                isPendingStatus
                  ? "bg-amber-100 text-amber-800"
                  : localStatus === "PREPARING"
                  ? "bg-orange-100 text-orange-700"
                  : localStatus === "READY_FOR_PICKUP"
                  ? "bg-blue-100 text-blue-700"
                  : localStatus === "IN_TRANSIT"
                  ? "bg-purple-100 text-purple-700"
                  : localStatus === "COMPLETED" || localStatus === "DONE"
                  ? "bg-green-100 text-green-700"
                  : isCancelledStatus
                  ? "bg-red-100 text-red-700"
                  : "bg-gray-100 text-gray-700"
              }`}
            >
              {STATUS_LABELS[localStatus] ?? localStatus}
            </span>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition"
              aria-label="Fechar modal"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scroll body */}
        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {/* Cliente */}
          <section className="bg-gray-50 rounded-xl p-3 space-y-1.5">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
              Cliente
            </p>
            <p className="font-bold text-gray-900 text-sm">{order.user.name}</p>
            {order.user.phone && (
              <div className="flex items-center gap-2 flex-wrap">
                <Phone size={12} className="text-gray-400" />
                <span className="text-xs text-gray-600">{order.user.phone}</span>
                <button
                  onClick={handleWhatsApp}
                  className="flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 rounded-md text-[10px] font-bold hover:bg-green-200 transition"
                >
                  <MessageCircle size={10} />
                  WhatsApp
                </button>
              </div>
            )}
            {order.orderType === "DELIVERY" && fullAddress && (
              <div className="flex items-start gap-2 pt-1.5 mt-1.5 border-t border-gray-200/60">
                <MapPin size={13} className="text-purple-600 mt-0.5 shrink-0" />
                <span className="text-xs text-gray-700 leading-relaxed">{fullAddress}</span>
              </div>
            )}
          </section>

          {/* Modalidade */}
          <section className="bg-gray-50 rounded-xl p-3 space-y-1.5">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
              Modalidade
            </p>
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${
                  order.orderType === "DELIVERY"
                    ? "bg-purple-100 text-purple-700"
                    : "bg-blue-100 text-blue-700"
                }`}
              >
                {order.orderType === "DELIVERY"
                  ? "🛵 Entrega (Delivery)"
                  : order.orderType === "RETIRADA"
                  ? "🏪 Retirada"
                  : order.orderType}
              </span>
              {order.scheduledAt && (
                <span className="flex items-center gap-1 text-xs text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg font-bold">
                  <Calendar size={12} />
                  Agendamento:{" "}
                  {new Date(order.scheduledAt).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              )}
            </div>
          </section>

          {/* Itens */}
          <section>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
              Itens ({totalItems})
            </p>
            <div className="border border-gray-100 rounded-xl overflow-hidden divide-y divide-gray-50">
              {order.items.map((item) => (
                <div key={item.id} className="flex items-start gap-3 px-3 py-2.5">
                  <span className="w-6 h-6 bg-blue-100 text-blue-700 rounded-md flex items-center justify-center text-xs font-black shrink-0">
                    {item.quantity}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-800 truncate">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      Unitário: {fmtBrl(item.price)}
                    </p>
                    {item.observation && (
                      <p className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded mt-1 italic">
                        Obs: {item.observation}
                      </p>
                    )}
                  </div>
                  <span className="text-sm font-bold text-gray-700 shrink-0">
                    {fmtBrl(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Financeiro */}
          <section className="bg-gray-50 rounded-xl p-3">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">
              Financeiro e Pagamento
            </p>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-gray-500">
                <span>Subtotal dos itens</span>
                <span>{fmtBrl(subtotal)}</span>
              </div>
              {deliveryFee > 0 && (
                <div className="flex justify-between text-xs text-gray-500">
                  <span>Taxa de Entrega</span>
                  <span>{fmtBrl(deliveryFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black text-gray-900 pt-1.5 border-t border-gray-200">
                <span>Total</span>
                <span>{fmtBrl(order.totalAmount)}</span>
              </div>
              <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-gray-200/60 flex-wrap">
                <div className="flex items-center gap-2">
                  <Banknote size={14} className="text-gray-500" />
                  <span className="text-xs font-bold text-gray-700">
                    {PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
                  </span>
                </div>
                <span
                  className={`text-[10px] font-black px-2.5 py-0.5 rounded-md uppercase tracking-wider ${
                    isPaidOnline
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {isPaidOnline ? "Pago (Pix Online)" : "Pendente / Pagar na entrega"}
                </span>
              </div>
              {order.paymentMethod === "MONEY" &&
                order.changeAmount != null &&
                order.changeAmount > 0 && (
                  <div className="flex justify-between text-xs text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1.5 rounded-lg mt-1">
                    <span>Troco solicitado para</span>
                    <span>{fmtBrl(order.changeAmount)}</span>
                  </div>
                )}
            </div>
          </section>

          {order.observation && (
            <section className="bg-amber-50 border border-amber-100 rounded-xl p-3">
              <p className="text-[10px] font-black text-amber-700 uppercase tracking-widest mb-1">
                Observação Geral
              </p>
              <p className="text-xs text-amber-900 whitespace-pre-line">{order.observation}</p>
            </section>
          )}

          {/* Cancel Section */}
          {showCancelSection && (
            <section className="bg-red-50 border border-red-100 rounded-xl p-3 space-y-2">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle size={14} className="text-red-600" />
                <p className="text-xs font-black text-red-700">
                  Informe o motivo do cancelamento
                </p>
              </div>
              <textarea
                value={cancelReason}
                onChange={(e) => {
                  setCancelReason(e.target.value);
                  setCancelError("");
                }}
                placeholder="Ex: Falta de ingrediente, cliente desistiu..."
                className="w-full p-2.5 border border-red-200 rounded-xl text-xs resize-none focus:outline-none focus:ring-2 focus:ring-red-400"
                rows={3}
                autoFocus
              />
              {cancelError && <p className="text-xs text-red-600 font-bold">{cancelError}</p>}
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowCancelSection(false);
                    setCancelReason("");
                    setCancelError("");
                  }}
                  className="flex-1 py-2 border border-red-200 rounded-xl text-xs font-bold text-red-600 hover:bg-red-100 transition"
                >
                  Voltar
                </button>
                <button
                  onClick={handleCancelConfirm}
                  disabled={isPending}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {isPending && <Loader2 size={12} className="animate-spin" />}
                  Confirmar Cancelamento
                </button>
              </div>
            </section>
          )}
        </div>

        {/* Footer Actions */}
        <div className="border-t border-gray-100 px-5 py-4 space-y-3 bg-white">
          {isPendingStatus && !showCancelSection && (
            <div className="flex gap-2">
              <button
                onClick={handleAccept}
                disabled={isPending}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-50"
              >
                {isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
                Aceitar Pedido
              </button>
              <button
                onClick={handleReject}
                disabled={isPending}
                className="flex-1 bg-red-50 hover:bg-red-100 text-red-700 font-bold py-2.5 px-3 rounded-xl text-xs transition flex items-center justify-center gap-1.5 border border-red-200 disabled:opacity-50"
              >
                {isPending ? <Loader2 size={15} className="animate-spin" /> : <X size={15} />}
                Recusar
              </button>
            </div>
          )}

          {!isPendingStatus && !isFinalStatus && !showCancelSection && (
            <div className="flex gap-2 flex-wrap">
              {STATUS_OPTIONS.filter((s) => {
                if (s.value === localStatus) return false;
                if (order.orderType === "RETIRADA" && s.value === "IN_TRANSIT") return false;
                if (order.orderType === "DELIVERY" && s.value === "READY_FOR_PICKUP") return false;
                return true;
              }).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleStatusChange(opt.value)}
                  disabled={isPending}
                  className="flex-1 min-w-[110px] py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
                >
                  {isPending ? <Loader2 size={12} className="animate-spin mx-auto" /> : opt.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            {!isFinalStatus && !showCancelSection && (
              <button
                onClick={() => setShowCancelSection(true)}
                className="flex-1 py-2 border border-gray-200 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-50 hover:text-red-600 transition"
              >
                Cancelar Pedido
              </button>
            )}
            <Link
              href={`/recibo/${order.id}/termica`}
              target="_blank"
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-xs font-bold transition"
            >
              <Printer size={13} />
              Imprimir
            </Link>
            <Link
              href={`/recibo/${order.id}`}
              target="_blank"
              className="flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-xl text-xs font-bold transition"
            >
              Ver Recibo
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
