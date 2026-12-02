"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  PackageSearch,
  MapPin,
  Calendar,
  Bell,
  BellOff,
  Printer,
  Volume2,
  AlertCircle,
  Check,
  X,
  Eye,
  Truck,
  PackageCheck,
  CheckCircle2,
  ListFilter,
} from "lucide-react";
import Link from "next/link";
import { OrderActions } from "@/components/OrderActions";
import {
  OrderDetailModal,
  type OrderModalAddress,
  type OrderModalData,
} from "@/components/admin/OrderDetailModal";
import {
  EditOrderModal,
  type CatalogProductOption,
} from "@/components/admin/EditOrderModal";
import { acceptOrder, rejectOrder, updateOrderStatus } from "@/app/actions/order-actions";

export interface OrderItemData {
  id: string;
  productId?: string;
  quantity: number;
  price: number;
  observation?: string | null;
  product: {
    name: string;
  };
}

export interface OrderData {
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
  items: OrderItemData[];
}

interface OrdersKanbanClientProps {
  initialOrders: OrderData[];
  audioIntervalSeconds: number;
  autoPrintOnAccept?: boolean;
  catalogProducts?: CatalogProductOption[];
}

type TabKey = "ALL" | "DELIVERY" | "RETIRADA" | "SCHEDULED";

const FINAL_STATUSES = new Set(["COMPLETED", "DONE", "CANCELED", "CANCELLED", "REFUNDED"]);

export function OrdersKanbanClient({
  initialOrders,
  audioIntervalSeconds = 0,
  autoPrintOnAccept = false,
  catalogProducts = [],
}: OrdersKanbanClientProps) {
  const router = useRouter();
  const [audioEnabled, setAudioEnabled] = useState(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [orders, setOrders] = useState<OrderData[]>(initialOrders);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("ALL");

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  const pendingOrders = orders.filter(
    (o) => o.status === "PENDING" || o.status === "RECEIVED"
  );
  const hasPending = pendingOrders.length > 0;

  useEffect(() => {
    if (typeof window !== "undefined") {
      audioRef.current = new Audio("/sounds/NewNotification.mp3");
    }
  }, []);

  useEffect(() => {
    if (!hasPending || !audioEnabled) {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      return;
    }

    const playSound = () => {
      try {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch((err) => {
            console.log("Autoplay aguardando interação do usuário:", err);
          });
        }
      } catch (err) {
        console.error("Erro ao tocar áudio:", err);
      }
    };

    playSound();
    if (audioIntervalSeconds > 0) {
      const interval = setInterval(playSound, audioIntervalSeconds * 1000);
      return () => clearInterval(interval);
    }
  }, [hasPending, audioEnabled, audioIntervalSeconds]);

  const handleLocalStatusUpdate = (orderId: string, newStatus: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
  };

  const handleAcceptCard = async (e: React.MouseEvent, orderId: string) => {
    e.stopPropagation();
    setProcessingId(orderId);
    handleLocalStatusUpdate(orderId, "PREPARING");
    const res = await acceptOrder(orderId);
    setProcessingId(null);
    if (res?.error) {
      alert(res.error);
    } else if (autoPrintOnAccept) {
      window.open(`/recibo/${orderId}/termica?autoprint=1`, "_blank");
    }
  };

  const handleRejectCard = async (e: React.MouseEvent, orderId: string) => {
    e.stopPropagation();
    setProcessingId(orderId);
    const res = await rejectOrder(orderId);
    setProcessingId(null);
    if (res?.error) {
      alert(res.error);
    } else {
      handleLocalStatusUpdate(orderId, res?.refunded ? "REFUNDED" : "CANCELED");
    }
  };

  const handleAdvanceStatus = async (
    e: React.MouseEvent,
    orderId: string,
    nextStatus: string
  ) => {
    e.stopPropagation();
    setProcessingId(orderId);
    handleLocalStatusUpdate(orderId, nextStatus);
    const res = await updateOrderStatus(orderId, nextStatus);
    setProcessingId(null);
    if (res?.error) {
      alert(res.error);
    }
  };

  const isActiveOrder = (o: OrderData) => !FINAL_STATUSES.has(o.status);

  const deliveryOrders = orders.filter((o) => o.orderType === "DELIVERY");
  const retiradaOrders = orders.filter((o) => o.orderType === "RETIRADA");
  const scheduledOrders = orders.filter((o) => Boolean(o.scheduledAt));

  const tabs: { key: TabKey; label: string; activeCount: number; icon: React.ReactNode }[] = [
    {
      key: "ALL",
      label: "Todos",
      activeCount: orders.filter(isActiveOrder).length,
      icon: <ListFilter size={14} />,
    },
    {
      key: "DELIVERY",
      label: "Entrega (Delivery)",
      activeCount: deliveryOrders.filter(isActiveOrder).length,
      icon: <Truck size={14} />,
    },
    {
      key: "RETIRADA",
      label: "Retirada",
      activeCount: retiradaOrders.filter(isActiveOrder).length,
      icon: <PackageSearch size={14} />,
    },
    {
      key: "SCHEDULED",
      label: "Agendamentos",
      activeCount: scheduledOrders.filter(isActiveOrder).length,
      icon: <Calendar size={14} />,
    },
  ];

  const filteredOrders =
    activeTab === "ALL"
      ? orders
      : activeTab === "DELIVERY"
      ? deliveryOrders
      : activeTab === "RETIRADA"
      ? retiradaOrders
      : scheduledOrders;

  const selectedOrder = orders.find((o) => o.id === selectedOrderId) ?? null;
  const editingOrder = orders.find((o) => o.id === editingOrderId) ?? null;

  return (
    <div className="space-y-4">
      {/* Barra de Notificações */}
      {hasPending && (
        <div className="bg-amber-500/10 border-2 border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center animate-bounce shadow-md">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-amber-950 text-sm flex items-center gap-2">
                {pendingOrders.length}{" "}
                {pendingOrders.length === 1
                  ? "novo pedido aguardando"
                  : "novos pedidos aguardando"}
                !
                <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
              </h4>
              <p className="text-xs text-amber-800">
                Os pedidos em destaque abaixo estão piscando até receberem seu aceite.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setAudioEnabled(!audioEnabled)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition shadow-sm border ${
                audioEnabled
                  ? "bg-amber-100 text-amber-900 border-amber-300 hover:bg-amber-200"
                  : "bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200"
              }`}
              title="Ativar/Desativar alerta sonoro contínuo"
            >
              {audioEnabled ? (
                <Volume2 className="w-4 h-4 text-amber-700" />
              ) : (
                <BellOff className="w-4 h-4 text-gray-400" />
              )}
              {audioEnabled ? "Alerta Sonoro Ativo" : "Som Silenciado"}
            </button>
          </div>
        </div>
      )}

      {/* Abas de Subdivisão por Modalidade */}
      <div
        role="tablist"
        aria-label="Filtrar pedidos por modalidade"
        className="flex items-center gap-1.5 bg-[#F8FAFC] dark:bg-slate-900/70 p-1.5 rounded-xl border border-[#E2E8F0] dark:border-white/10 overflow-x-auto"
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold transition-all duration-200 whitespace-nowrap ${
                isSelected
                  ? "bg-white dark:bg-white/10 text-[#0F172A] dark:text-white shadow-sm border border-[#E2E8F0] dark:border-white/15"
                  : "text-slate-600 dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-white/60 dark:hover:bg-white/5"
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-lg text-[10px] font-bold tabular-nums ${
                  tab.activeCount > 0
                    ? isSelected
                      ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white"
                      : "bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300"
                    : "bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400"
                }`}
              >
                {tab.activeCount}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lista Compacta de Pedidos */}
      {filteredOrders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 text-center text-sm text-gray-500 font-medium">
          Nenhum pedido encontrado nesta modalidade.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredOrders.map((order) => {
            const isPending = order.status === "PENDING" || order.status === "RECEIVED";
            const isProcessing = processingId === order.id;
            const isScheduled = Boolean(order.scheduledAt);
            const isPreparing = order.status === "PREPARING" || order.status === "CONFIRMED";
            const isReadyOrTransit =
              order.status === "READY_FOR_PICKUP" || order.status === "IN_TRANSIT";

            return (
              <div
                key={order.id}
                onClick={() => setSelectedOrderId(order.id)}
                className={`rounded-2xl px-4 py-3.5 shadow-sm transition flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 relative cursor-pointer ${
                  isPending
                    ? "bg-amber-50/70 border-2 border-amber-400 ring-2 ring-amber-200/60 animate-pulse"
                    : "bg-white border border-gray-100 hover:shadow-md hover:border-blue-100"
                }`}
              >
                {isPending && (
                  <div className="absolute -top-2.5 left-4 bg-amber-500 text-white text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full tracking-wider flex items-center gap-1 shadow-sm">
                    <AlertCircle className="w-3 h-3" />
                    Ação Necessária
                  </div>
                )}

                {/* Esquerda: Dia + Cliente + Badges */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className={`flex flex-col items-center justify-center w-11 h-11 rounded-xl shrink-0 border ${
                      isPending
                        ? "border-amber-300 bg-amber-100/70"
                        : "border-gray-100 bg-gray-50"
                    }`}
                  >
                    <span className="text-[8px] font-black uppercase text-gray-400 tracking-wider">
                      Dia
                    </span>
                    <span
                      className={`text-sm font-black leading-none ${
                        isPending ? "text-amber-700" : "text-blue-600"
                      }`}
                    >
                      {new Date(order.createdAt).getDate().toString().padStart(2, "0")}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-gray-900 text-sm lg:text-base truncate">
                        {order.user.name}
                      </h3>
                      <span className="text-[11px] text-gray-400 font-mono">
                        #{order.id.slice(-6).toUpperCase()}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md">
                        <Eye size={10} />
                        Detalhes
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider ${
                          isPending
                            ? "bg-amber-200 text-amber-900"
                            : order.status === "CONFIRMED"
                            ? "bg-emerald-100 text-emerald-700"
                            : order.status === "PREPARING"
                            ? "bg-orange-100 text-orange-700"
                            : order.status === "READY_FOR_PICKUP"
                            ? "bg-blue-100 text-blue-700"
                            : order.status === "IN_TRANSIT"
                            ? "bg-purple-100 text-purple-700"
                            : order.status === "DONE" || order.status === "COMPLETED"
                            ? "bg-green-100 text-green-700"
                            : order.status === "REFUNDED"
                            ? "bg-purple-100 text-purple-700 font-bold"
                            : order.status === "CANCELLED" || order.status === "CANCELED"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {isPending
                          ? "Aguardando Confirmação"
                          : order.status === "CONFIRMED"
                          ? "Confirmado"
                          : order.status === "PREPARING"
                          ? "Preparando"
                          : order.status === "READY_FOR_PICKUP"
                          ? "Pronto p/ Retirada"
                          : order.status === "IN_TRANSIT"
                          ? "Saiu p/ Entrega"
                          : order.status === "DONE" || order.status === "COMPLETED"
                          ? "Concluído"
                          : order.status === "REFUNDED"
                          ? "Estornado (Pix)"
                          : order.status === "CANCELLED" || order.status === "CANCELED"
                          ? "Cancelado"
                          : order.status}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider flex items-center gap-1 ${
                          order.orderType === "DELIVERY"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {order.orderType === "DELIVERY" ? (
                          <MapPin size={10} />
                        ) : (
                          <PackageSearch size={10} />
                        )}
                        {order.orderType}
                      </span>

                      <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-md font-bold">
                        {order.paymentMethod}
                      </span>

                      {order.items.length > 0 && (
                        <span className="text-[10px] text-gray-400 font-medium">
                          {order.items.reduce((acc, i) => acc + i.quantity, 0)} itens
                        </span>
                      )}
                    </div>

                    {order.observation && (
                      <p className="text-[11px] text-gray-500 mt-1 italic truncate max-w-md">
                        📝 {order.observation}
                      </p>
                    )}
                  </div>
                </div>

                {/* Direita (linha única no desktop): Agendamento + Total + Cupom + Próxima Etapa + Ações */}
                <div
                  className="flex flex-row items-center justify-between lg:justify-end gap-2.5 pt-2.5 border-t border-gray-100 lg:border-0 lg:pt-0 flex-wrap shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {order.scheduledAt && (
                    <div className="flex items-center gap-1.5 text-[11px] text-amber-800 bg-amber-100/80 px-2.5 py-1 rounded-lg border border-amber-200 font-bold">
                      <Calendar size={12} />
                      <span>
                        {new Date(order.scheduledAt).toLocaleString("pt-BR", {
                          day: "2-digit",
                          month: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  )}

                  <div className="text-left lg:text-right mr-1">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest leading-none">
                      Total
                    </p>
                    <p className="text-sm lg:text-base font-black text-gray-900">
                      {new Intl.NumberFormat("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      }).format(order.totalAmount)}
                    </p>
                  </div>

                  {/* Imprimir */}
                  <Link
                    href={`/recibo/${order.id}/termica`}
                    target="_blank"
                    className="flex items-center gap-1 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold px-2.5 py-1.5 rounded-lg transition border border-gray-200"
                    title="Imprimir Recibo Térmico POS58"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">Imprimir</span>
                  </Link>

                  {/* Fluxo Inteligente de 1 Clique */}
                  {isPending && isScheduled && (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={(e) => handleAcceptCard(e, order.id)}
                        disabled={isProcessing}
                        className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg transition shadow-sm disabled:opacity-50"
                        title="Confirmar Agendamento"
                      >
                        <Check size={13} />
                        Confirmar
                      </button>
                      <button
                        onClick={(e) => handleRejectCard(e, order.id)}
                        disabled={isProcessing}
                        className="flex items-center gap-1 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold px-2.5 py-1.5 rounded-lg transition disabled:opacity-50"
                        title="Recusar Agendamento"
                      >
                        <X size={13} />
                        Recusar
                      </button>
                    </div>
                  )}

                  {isPending && !isScheduled && (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => handleAcceptCard(e, order.id)}
                        disabled={isProcessing}
                        className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-lg transition shadow-sm disabled:opacity-50"
                        title="Aceitar Pedido"
                      >
                        <Check size={13} />
                        Aceitar
                      </button>
                      <button
                        onClick={(e) => handleRejectCard(e, order.id)}
                        disabled={isProcessing}
                        className="flex items-center justify-center w-7 h-7 bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 rounded-lg transition disabled:opacity-50"
                        title="Recusar Pedido"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  )}

                  {isPreparing && (
                    <button
                      onClick={(e) =>
                        handleAdvanceStatus(
                          e,
                          order.id,
                          order.orderType === "DELIVERY" ? "IN_TRANSIT" : "READY_FOR_PICKUP"
                        )
                      }
                      disabled={isProcessing}
                      className={`flex items-center gap-1 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg transition shadow-sm disabled:opacity-50 ${
                        order.orderType === "DELIVERY"
                          ? "bg-purple-600 hover:bg-purple-700"
                          : "bg-blue-600 hover:bg-blue-700"
                      }`}
                    >
                      {order.orderType === "DELIVERY" ? (
                        <>
                          <Truck size={13} />
                          Saiu p/ Entrega
                        </>
                      ) : (
                        <>
                          <PackageCheck size={13} />
                          Pronto p/ Retirada
                        </>
                      )}
                    </button>
                  )}

                  {isReadyOrTransit && (
                    <button
                      onClick={(e) => handleAdvanceStatus(e, order.id, "COMPLETED")}
                      disabled={isProcessing}
                      className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2.5 py-1.5 rounded-lg transition shadow-sm disabled:opacity-50"
                    >
                      <CheckCircle2 size={13} />
                      Concluir
                    </button>
                  )}

                  <OrderActions
                    orderId={order.id}
                    currentStatus={order.status}
                    orderType={order.orderType}
                    userPhone={order.user.phone}
                    totalAmount={order.totalAmount}
                    onStatusUpdated={(newStatus) =>
                      handleLocalStatusUpdate(order.id, newStatus)
                    }
                    onEditClick={() => setEditingOrderId(order.id)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Detalhes */}
      {selectedOrder && (
        <OrderDetailModal
          order={selectedOrder as OrderModalData}
          autoPrintOnAccept={autoPrintOnAccept}
          onClose={() => setSelectedOrderId(null)}
          onOrderUpdated={(newStatus) => {
            handleLocalStatusUpdate(selectedOrder.id, newStatus);
          }}
        />
      )}

      {/* Modal de Edição */}
      {editingOrder && (
        <EditOrderModal
          order={editingOrder}
          catalogProducts={catalogProducts}
          onClose={() => setEditingOrderId(null)}
          onSuccess={() => {
            router.refresh();
            showToast("Pedido atualizado com sucesso!");
          }}
        />
      )}

      {/* Toast de Confirmação */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[120] bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-black animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 size={16} />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
