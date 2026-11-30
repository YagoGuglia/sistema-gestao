"use client";

import { useState, useTransition } from "react";
import {
  X,
  Pencil,
  User,
  Phone,
  MapPin,
  Calendar,
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Banknote,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { updateOrder } from "@/app/actions/order-actions";
import type { OrderData } from "@/components/admin/OrdersKanbanClient";
import { SearchSelect } from "@/components/ui/SearchSelect";
import type { SearchSelectOption } from "@/components/ui/SearchSelect";

export interface CatalogProductOption {
  id: string;
  name: string;
  price: number;
  isService: boolean;
}

interface EditableItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  observation: string;
}

interface EditOrderModalProps {
  order: OrderData;
  catalogProducts: CatalogProductOption[];
  onClose: () => void;
  onSuccess: () => void;
}

function toDatetimeLocalValue(dateInput?: string | Date | null): string {
  if (!dateInput) return "";
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function EditOrderModal({
  order,
  catalogProducts,
  onClose,
  onSuccess,
}: EditOrderModalProps) {
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState("");

  // Cliente
  const [customerName, setCustomerName] = useState(order.user.name || "");
  const [customerPhone, setCustomerPhone] = useState(order.user.phone || "");

  // Modalidade e Agendamento
  const [orderType, setOrderType] = useState<"RETIRADA" | "DELIVERY">(
    order.orderType === "DELIVERY" ? "DELIVERY" : "RETIRADA"
  );
  const [hasSchedule, setHasSchedule] = useState(Boolean(order.scheduledAt));
  const [scheduledLocal, setScheduledLocal] = useState(
    toDatetimeLocalValue(order.scheduledAt)
  );

  // Endereço de entrega
  const [deliveryStreet, setDeliveryStreet] = useState(
    order.deliveryStreet || order.customerAddress?.street || order.user.address || ""
  );
  const [deliveryNumber, setDeliveryNumber] = useState(
    order.deliveryNumber || order.customerAddress?.number || ""
  );
  const [deliveryComplement, setDeliveryComplement] = useState(
    order.deliveryComplement || order.customerAddress?.complement || ""
  );
  const [deliveryNeighborhood, setDeliveryNeighborhood] = useState(
    order.deliveryNeighborhood ||
      order.customerAddress?.neighborhood ||
      order.user.neighborhood ||
      ""
  );
  const [deliveryCity, setDeliveryCity] = useState(
    order.deliveryCity || order.customerAddress?.city || order.user.city || ""
  );
  const [deliveryState, setDeliveryState] = useState(
    order.deliveryState || order.customerAddress?.state || ""
  );
  const [deliveryZipCode, setDeliveryZipCode] = useState(
    order.deliveryZipCode || order.customerAddress?.zipCode || ""
  );

  // Itens
  const [items, setItems] = useState<EditableItem[]>(() =>
    order.items.map((item) => ({
      productId: item.productId || "",
      name: item.product.name,
      quantity: item.quantity,
      price: item.price,
      observation: item.observation || "",
    }))
  );
  const [selectedNewProductId, setSelectedNewProductId] = useState(
    catalogProducts[0]?.id || ""
  );

  // Opções formatadas para o SearchSelect
  const catalogOptions: SearchSelectOption[] = catalogProducts.map((p) => ({
    value: p.id,
    label: p.name,
    sublabel: `R$ ${p.price.toFixed(2).replace(".", ",")}`,
  }));

  // Pagamento e Valores
  const initialSubtotal = order.items.reduce(
    (acc, i) => acc + i.price * i.quantity,
    0
  );
  const initialDeliveryFee = order.deliveryFee ?? 0;
  const inferredDiscount = Math.max(
    0,
    Number((initialSubtotal + initialDeliveryFee - order.totalAmount).toFixed(2))
  );

  const [deliveryFee, setDeliveryFee] = useState(initialDeliveryFee);
  const [discount, setDiscount] = useState(inferredDiscount);
  const [paymentMethod, setPaymentMethod] = useState<
    "PIX" | "MONEY" | "CARD_DEBIT" | "CARD_CREDIT"
  >((order.paymentMethod as any) || "PIX");
  const [paymentTiming, setPaymentTiming] = useState<"NOW_PIX" | "ON_SITE">(
    order.paymentTiming === "NOW_PIX" ? "NOW_PIX" : "ON_SITE"
  );
  const [changeAmount, setChangeAmount] = useState<string>(
    order.changeAmount != null ? String(order.changeAmount) : ""
  );
  const [observation, setObservation] = useState(order.observation || "");

  const subtotal = items.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const totalAmount = Math.max(0, subtotal + (deliveryFee || 0) - (discount || 0));

  const fmtBrl = (v: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

  const handleAddProduct = () => {
    const prod = catalogProducts.find((p) => p.id === selectedNewProductId);
    if (!prod) return;

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === prod.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: updated[idx].quantity + 1 };
        return updated;
      }
      return [
        ...prev,
        {
          productId: prod.id,
          name: prod.name,
          quantity: 1,
          price: prod.price,
          observation: "",
        },
      ];
    });
  };

  const handleQtyChange = (index: number, delta: number) => {
    setItems((prev) =>
      prev
        .map((item, i) =>
          i === index ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item
        )
    );
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg("Informe o nome e WhatsApp do cliente.");
      return;
    }

    if (items.length === 0) {
      setErrorMsg("O pedido precisa ter pelo menos 1 item.");
      return;
    }

    if (items.some((i) => !i.productId)) {
      setErrorMsg("Um ou mais itens não possuem produto vinculado.");
      return;
    }

    let scheduledIso: string | null = null;
    if (hasSchedule && scheduledLocal) {
      const d = new Date(scheduledLocal);
      if (Number.isNaN(d.getTime())) {
        setErrorMsg("Data e hora de agendamento inválidas.");
        return;
      }
      scheduledIso = d.toISOString();
    }

    startTransition(async () => {
      const res = await updateOrder({
        orderId: order.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        scheduledAt: scheduledIso,
        deliveryFee: Number(deliveryFee) || 0,
        discount: Number(discount) || 0,
        paymentMethod,
        paymentTiming,
        changeAmount:
          paymentMethod === "MONEY" && changeAmount.trim() !== ""
            ? Number(changeAmount)
            : null,
        observation: observation.trim() || null,
        deliveryStreet: orderType === "DELIVERY" ? deliveryStreet : null,
        deliveryNumber: orderType === "DELIVERY" ? deliveryNumber : null,
        deliveryComplement: orderType === "DELIVERY" ? deliveryComplement : null,
        deliveryNeighborhood: orderType === "DELIVERY" ? deliveryNeighborhood : null,
        deliveryCity: orderType === "DELIVERY" ? deliveryCity : null,
        deliveryState: orderType === "DELIVERY" ? deliveryState : null,
        deliveryZipCode: orderType === "DELIVERY" ? deliveryZipCode : null,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity,
          price: i.price,
          observation: i.observation || null,
        })),
      });

      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        onSuccess();
        onClose();
      }
    });
  };

  const shortCode = order.id.slice(-6).toUpperCase();

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-order-title"
        className="bg-white w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
          <div>
            <h2
              id="edit-order-title"
              className="font-black text-gray-900 text-base flex items-center gap-2"
            >
              <Pencil size={17} className="text-blue-600" />
              Editar Pedido #{shortCode}
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Altere cliente, itens, modalidade ou valores com recálculo automático.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-5">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Dados do Cliente */}
          <section className="bg-gray-50 rounded-xl p-3.5 space-y-3 border border-gray-100">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
              <User size={12} className="text-blue-600" />
              Dados do Cliente
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Nome *</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  WhatsApp *
                </label>
                <div className="relative">
                  <Phone
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Modalidade, Endereço e Data/Hora */}
          <section className="bg-gray-50 rounded-xl p-3.5 space-y-3 border border-gray-100">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
              <MapPin size={12} className="text-purple-600" />
              Modalidade e Data/Hora
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {(["RETIRADA", "DELIVERY"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setOrderType(type)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-black border-2 transition ${
                    orderType === type
                      ? "border-blue-600 bg-blue-50 text-blue-700"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300"
                  }`}
                >
                  {type === "DELIVERY" ? "🛵 Entrega (Delivery)" : "🏪 Retirada"}
                </button>
              ))}
            </div>

            {orderType === "DELIVERY" && (
              <div className="grid grid-cols-1 sm:grid-cols-6 gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Rua / Avenida"
                  value={deliveryStreet}
                  onChange={(e) => setDeliveryStreet(e.target.value)}
                  className="sm:col-span-4 p-2 border border-gray-200 rounded-xl text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="Nº"
                  value={deliveryNumber}
                  onChange={(e) => setDeliveryNumber(e.target.value)}
                  className="sm:col-span-2 p-2 border border-gray-200 rounded-xl text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="Bairro"
                  value={deliveryNeighborhood}
                  onChange={(e) => setDeliveryNeighborhood(e.target.value)}
                  className="sm:col-span-3 p-2 border border-gray-200 rounded-xl text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="Complemento"
                  value={deliveryComplement}
                  onChange={(e) => setDeliveryComplement(e.target.value)}
                  className="sm:col-span-3 p-2 border border-gray-200 rounded-xl text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="Cidade"
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                  className="sm:col-span-3 p-2 border border-gray-200 rounded-xl text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="UF"
                  value={deliveryState}
                  onChange={(e) => setDeliveryState(e.target.value)}
                  className="sm:col-span-1 p-2 border border-gray-200 rounded-xl text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="CEP"
                  value={deliveryZipCode}
                  onChange={(e) => setDeliveryZipCode(e.target.value)}
                  className="sm:col-span-2 p-2 border border-gray-200 rounded-xl text-xs bg-white"
                />
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-1 flex-wrap">
              <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasSchedule}
                  onChange={(e) => setHasSchedule(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <Calendar size={13} className="text-amber-600" />
                Pedido / Serviço Agendado
              </label>

              {hasSchedule && (
                <input
                  type="datetime-local"
                  value={scheduledLocal}
                  onChange={(e) => setScheduledLocal(e.target.value)}
                  className="p-2 border border-gray-200 rounded-xl text-xs font-bold bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              )}
            </div>
          </section>

          {/* Itens do Pedido */}
          <section className="space-y-3">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
              <ShoppingBag size={12} className="text-blue-600" />
              Itens do Pedido
            </p>

            {/* Adicionar novo produto do catálogo */}
            {catalogProducts.length > 0 && (
              <div className="flex gap-2">
                <SearchSelect
                  options={catalogOptions}
                  value={selectedNewProductId}
                  onChange={setSelectedNewProductId}
                  placeholder="Buscar produto..."
                  className="flex-1"
                />
                <button
                  type="button"
                  onClick={handleAddProduct}
                  className="flex items-center gap-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition shrink-0"
                >
                  <Plus size={14} />
                  Adicionar
                </button>
              </div>
            )}

            <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 bg-white">
              {items.map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-gray-900 truncate">{item.name}</p>
                      <p className="text-[11px] text-gray-400">
                        {fmtBrl(item.price)} / unid.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleQtyChange(idx, -1)}
                        className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="w-7 text-center text-xs font-black text-gray-900">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQtyChange(idx, 1)}
                        className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-gray-700"
                      >
                        <Plus size={12} />
                      </button>
                    </div>

                    <span className="text-sm font-black text-gray-900 w-20 text-right shrink-0">
                      {fmtBrl(item.price * item.quantity)}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition"
                      title="Remover item"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <input
                    type="text"
                    value={item.observation}
                    onChange={(e) => {
                      const val = e.target.value;
                      setItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, observation: val } : it
                        )
                      );
                    }}
                    placeholder="Observação do item (opcional)..."
                    className="w-full px-2.5 py-1.5 border border-gray-100 rounded-lg text-[11px] bg-gray-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Pagamento e Totais */}
          <section className="bg-gray-50 rounded-xl p-3.5 space-y-3 border border-gray-100">
            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1.5">
              <Banknote size={12} className="text-emerald-600" />
              Pagamento e Valores
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Forma de Pagamento
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold bg-white"
                >
                  <option value="PIX">Pix</option>
                  <option value="MONEY">Dinheiro</option>
                  <option value="CARD_DEBIT">Cartão de Débito</option>
                  <option value="CARD_CREDIT">Cartão de Crédito</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Status do Pagamento
                </label>
                <select
                  value={paymentTiming}
                  onChange={(e) => setPaymentTiming(e.target.value as any)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold bg-white"
                >
                  <option value="NOW_PIX">Pago (Online)</option>
                  <option value="ON_SITE">Pendente / Pagar na Entrega</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Taxa de Entrega (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(parseFloat(e.target.value) || 0)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Desconto (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={discount}
                  onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold bg-white"
                />
              </div>

              {paymentMethod === "MONEY" && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Troco para (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Ex: 100.00"
                    value={changeAmount}
                    onChange={(e) => setChangeAmount(e.target.value)}
                    className="w-full p-2.5 border border-gray-200 rounded-xl text-xs font-bold bg-white"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Observação Geral
              </label>
              <textarea
                value={observation}
                onChange={(e) => setObservation(e.target.value)}
                rows={2}
                className="w-full p-2.5 border border-gray-200 rounded-xl text-xs bg-white resize-none"
              />
            </div>

            <div className="pt-2 border-t border-gray-200 flex items-center justify-between text-sm font-black text-gray-900">
              <span>Total Recalculado</span>
              <span className="text-lg text-blue-700">{fmtBrl(totalAmount)}</span>
            </div>
          </section>

          {/* Footer */}
          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
            >
              {isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CheckCircle2 size={14} />
              )}
              Salvar Alterações
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
