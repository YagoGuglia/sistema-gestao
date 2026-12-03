"use client";

import { useState, useEffect } from "react";
import {
  X,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
  MapPin,
  Store,
  Truck,
  Calendar,
  CreditCard,
  Banknote,
  QrCode,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Search,
  Phone,
  MessageCircle,
} from "lucide-react";
import { getBrandContrastColor } from "@/lib/utils";
import { useCart } from "./CartContext";
import { useCustomerAuth } from "./CustomerAuthContext";
import { createStoreOrder } from "@/app/actions/checkout-actions";
import { buildOrderTrackingMessage, createWhatsAppLink, formatPhoneDisplay } from "@/lib/whatsapp";

interface CartDrawerProps {
  slug: string;
  primaryColor: string;
  settings?: {
    defaultDeliveryFee?: number | null;
    pixKey?: string | null;
    companyName?: string | null;
    whatsappNumber?: string | null;
  } | null;
}

export function CartDrawer({ slug, primaryColor, settings }: CartDrawerProps) {
  const {
    items,
    cartTotal,
    cartCount,
    isCartOpen,
    closeCart,
    updateQuantity,
    removeItemCompletely,
    clearCart,
  } = useCart();

  const {
    customer,
    isLoggedIn,
    openLoginModal,
    openOrdersModal,
    refreshSession,
  } = useCustomerAuth();

  const hasPhysicalProducts = items.some((i) => !i.isService);
  const scheduledItems = items.filter((i) => i.scheduledAt);

  const [orderType, setOrderType] = useState<"DELIVERY" | "RETIRADA">("RETIRADA");
  const [selectedAddressId, setSelectedAddressId] = useState<string>("NEW");
  const [saveAddress, setSaveAddress] = useState(true);
  const [loadingCep, setLoadingCep] = useState(false);

  const [addressForm, setAddressForm] = useState({
    zipCode: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
  });

  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "PIX" | "MONEY" | "CARD_DEBIT" | "CARD_CREDIT"
  >("PIX");
  const [changeAmount, setChangeAmount] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Estado pós-compra
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderId: string;
    totalAmount: number;
    pixPayload: string | null;
  } | null>(null);
  const [copiedPix, setCopiedPix] = useState(false);

  useEffect(() => {
    if (customer) {
      if (customer.phone) {
        setCustomerPhone(formatPhoneDisplay(customer.phone));
      }
      if (customer.addresses && customer.addresses.length > 0) {
        const def =
          customer.addresses.find((a: any) => a.isDefault) ||
          customer.addresses[0];
        setSelectedAddressId(def.id);
      } else {
        setSelectedAddressId("NEW");
      }
    }
  }, [customer]);

  // Se só tem serviços, mantém RETIRADA (atendimento no local)
  useEffect(() => {
    if (!hasPhysicalProducts && orderType === "DELIVERY") {
      setOrderType("RETIRADA");
    }
  }, [hasPhysicalProducts, orderType]);

  if (!isCartOpen) return null;

  const deliveryFee =
    orderType === "DELIVERY" ? Number(settings?.defaultDeliveryFee || 0) : 0;
  const finalTotal = cartTotal + deliveryFee;

  const fmtBrl = (v: number) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(v);

  const handleCepLookup = async (rawCep: string) => {
    const cep = rawCep.replace(/\D/g, "");
    if (cep.length !== 8) return;

    setLoadingCep(true);
    setErrorMsg("");
    try {
      const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await res.json();
      if (data.erro) {
        setErrorMsg("CEP não encontrado. Preencha o endereço manualmente.");
      } else {
        setAddressForm((prev) => ({
          ...prev,
          street: data.logradouro || prev.street,
          neighborhood: data.bairro || prev.neighborhood,
          city: data.localidade || prev.city,
          state: data.uf || prev.state,
        }));
      }
    } catch {
      setErrorMsg("Não foi possível consultar o CEP agora.");
    } finally {
      setLoadingCep(false);
    }
  };

  const handleCopyPix = async () => {
    if (!confirmedOrder?.pixPayload) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.pixPayload);
      setCopiedPix(true);
      setTimeout(() => setCopiedPix(false), 2500);
    } catch {
      // Fallback silencioso
    }
  };

  const handleFinishOrder = async () => {
    setErrorMsg("");

    if (!isLoggedIn || !customer) {
      openLoginModal();
      return;
    }

    const cleanPhone = customerPhone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      setErrorMsg("Informe um WhatsApp válido com DDD para receber a confirmação.");
      return;
    }

    let deliveryData: {
      customerAddressId?: string | null;
      deliveryZipCode?: string | null;
      deliveryStreet?: string | null;
      deliveryNumber?: string | null;
      deliveryComplement?: string | null;
      deliveryNeighborhood?: string | null;
      deliveryCity?: string | null;
      deliveryState?: string | null;
    } = {};

    if (orderType === "DELIVERY") {
      if (selectedAddressId !== "NEW" && customer.addresses?.length) {
        const addr = customer.addresses.find((a: any) => a.id === selectedAddressId);
        if (addr) {
          deliveryData = {
            customerAddressId: addr.id,
            deliveryZipCode: addr.zipCode,
            deliveryStreet: addr.street,
            deliveryNumber: addr.number,
            deliveryComplement: addr.complement,
            deliveryNeighborhood: addr.neighborhood,
            deliveryCity: addr.city,
            deliveryState: addr.state,
          };
        }
      } else {
        if (!addressForm.street.trim() || !addressForm.number.trim() || !addressForm.city.trim()) {
          setErrorMsg("Preencha Rua, Número e Cidade para a entrega.");
          return;
        }
        deliveryData = {
          deliveryZipCode: addressForm.zipCode,
          deliveryStreet: addressForm.street,
          deliveryNumber: addressForm.number,
          deliveryComplement: addressForm.complement,
          deliveryNeighborhood: addressForm.neighborhood,
          deliveryCity: addressForm.city,
          deliveryState: addressForm.state,
        };
      }
    }

    setSubmitting(true);
    const res = await createStoreOrder({
      slug,
      userId: customer.id,
      customerName: customer.name,
      customerPhone: cleanPhone,
      items: items.map((i) => ({
        id: i.id,
        quantity: i.quantity,
        observation: i.observation,
        scheduledAt: i.scheduledAt || null,
        staffId: i.staffId || null,
      })),
      orderType,
      scheduledAt: scheduledItems[0]?.scheduledAt || null,
      staffId: scheduledItems[0]?.staffId || null,
      ...deliveryData,
      saveAddress: orderType === "DELIVERY" && selectedAddressId === "NEW" && saveAddress,
      paymentMethod,
      changeAmount:
        paymentMethod === "MONEY" && changeAmount
          ? Number(changeAmount.replace(",", "."))
          : null,
    });
    setSubmitting(false);

    if (res.error) {
      setErrorMsg(res.error);
      return;
    }

    if (res.success && res.orderId) {
      clearCart();
      await refreshSession();
      setConfirmedOrder({
        orderId: res.orderId,
        totalAmount: res.totalAmount ?? finalTotal,
        pixPayload: res.pixPayload || null,
      });
    }
  };

  const handleCloseDrawer = () => {
    setConfirmedOrder(null);
    setErrorMsg("");
    closeCart();
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={handleCloseDrawer}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shadow-xs"
              style={{ backgroundColor: primaryColor, color: getBrandContrastColor(primaryColor) }}
            >
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-black tracking-tight text-slate-900 text-base">
                {confirmedOrder ? "Pedido Confirmado!" : "Sua Sacola"}
              </h2>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {confirmedOrder
                  ? `Pedido #${confirmedOrder.orderId.slice(-6).toUpperCase()}`
                  : `${cartCount} ${cartCount === 1 ? "item" : "itens"} selecionados`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
            aria-label="Fechar sacola"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tela Pós-Compra */}
        {confirmedOrder ? (
          <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center text-center space-y-5">
            <div className="w-16 h-16 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h3 className="text-xl font-black tracking-tight text-slate-900">
                Recebemos seu pedido!
              </h3>
              <p className="text-sm text-slate-500 mt-1 tabular-nums">
                Código{" "}
                <span className="font-bold text-slate-800">
                  #{confirmedOrder.orderId.slice(-6).toUpperCase()}
                </span>{" "}
                • Total{" "}
                <span className="font-bold text-slate-800">
                  {fmtBrl(confirmedOrder.totalAmount)}
                </span>
              </p>
            </div>

            {confirmedOrder.pixPayload && (
              <div className="w-full bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-3 text-left">
                <div className="flex items-center gap-2 text-xs font-black text-slate-800 uppercase tracking-wider">
                  <QrCode className="w-4 h-4 text-emerald-600" />
                  <span>Pix Copia e Cola</span>
                </div>
                <p className="text-[11px] font-mono bg-white p-2.5 rounded-lg border border-slate-200 break-all text-slate-600 max-h-24 overflow-y-auto">
                  {confirmedOrder.pixPayload}
                </p>
                <button
                  type="button"
                  onClick={handleCopyPix}
                  className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]"
                >
                  {copiedPix ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Código Pix Copiado!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copiar Código Pix</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="w-full space-y-2.5 pt-2">
              {settings?.whatsappNumber && (
                <a
                  href={createWhatsAppLink(
                    settings.whatsappNumber,
                    buildOrderTrackingMessage(
                      settings.companyName || "Loja",
                      confirmedOrder.orderId.slice(-6).toUpperCase()
                    )
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-sm transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Acompanhar por WhatsApp</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  handleCloseDrawer();
                  openOrdersModal();
                }}
                className="w-full py-3 rounded-lg font-bold text-sm shadow-sm transition-all duration-200 hover:brightness-95 active:scale-[0.98]"
                style={{ backgroundColor: primaryColor, color: getBrandContrastColor(primaryColor) }}
              >
                Acompanhar Status do Pedido
              </button>
              <button
                type="button"
                onClick={handleCloseDrawer}
                className="w-full py-3 rounded-lg border border-slate-200 text-slate-700 font-bold text-sm hover:bg-slate-50 transition-colors"
              >
                Voltar à Vitrine
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          /* Sacola Vazia */
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3">
            <div className="w-16 h-16 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <h3 className="font-bold text-slate-800 text-base">
              Sua sacola está vazia
            </h3>
            <p className="text-xs text-slate-500 max-w-xs">
              Explore os produtos e serviços da loja e toque em adicionar para montar seu pedido.
            </p>
          </div>
        ) : (
          /* Conteúdo do Checkout */
          <>
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Lista de Itens */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider">
                  Itens da Sacola
                </h3>
                <div className="space-y-2.5">
                  {items.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="p-3 bg-slate-50/80 rounded-xl border border-slate-200/80 flex gap-3"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-14 h-14 rounded-lg object-cover shrink-0 bg-white border border-slate-200/60"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-lg bg-white border border-slate-200/60 flex items-center justify-center shrink-0">
                          <ShoppingBag className="w-5 h-5 text-slate-300" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold text-sm text-slate-900 truncate">
                            {item.name}
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              removeItemCompletely(
                                item.id,
                                item.observation || "",
                                item.scheduledAt
                              )
                            }
                            className="text-slate-400 hover:text-red-500 transition-colors p-0.5"
                            title="Remover item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {item.scheduledAt && (
                          <p className="text-[11px] font-bold text-blue-600 flex items-center gap-1 mt-0.5 tabular-nums">
                            <Calendar className="w-3 h-3" />
                            {new Date(item.scheduledAt).toLocaleString("pt-BR", {
                              day: "2-digit",
                              month: "2-digit",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                            {item.staffName ? ` • ${item.staffName}` : ""}
                          </p>
                        )}

                        {item.observation && (
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            Obs: {item.observation}
                          </p>
                        )}

                        <div className="flex items-center justify-between mt-2">
                          <span
                            className="text-xs font-black tabular-nums"
                            style={{ color: primaryColor }}
                          >
                            {fmtBrl(item.price * item.quantity)}
                          </span>

                          <div className="flex items-center bg-white border border-slate-200 rounded-lg h-7 px-1">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.id,
                                  item.observation || "",
                                  item.quantity - 1,
                                  item.scheduledAt
                                )
                              }
                              className="w-6 h-full flex items-center justify-center text-slate-600 hover:text-slate-900"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-bold text-slate-800 tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.id,
                                  item.observation || "",
                                  item.quantity + 1,
                                  item.scheduledAt
                                )
                              }
                              className="w-6 h-full flex items-center justify-center text-slate-600 hover:text-slate-900"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Modalidade (Entrega vs Retirada) */}
              {hasPhysicalProducts && (
                <section className="space-y-2">
                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider">
                    Modalidade
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderType("RETIRADA")}
                      className={`p-3 rounded-lg border-2 text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150 ${
                        orderType === "RETIRADA"
                          ? "bg-slate-50 text-slate-900"
                          : "border-slate-200/80 text-slate-500 hover:border-slate-300"
                      }`}
                      style={
                        orderType === "RETIRADA"
                          ? { borderColor: primaryColor, color: primaryColor }
                          : undefined
                      }
                    >
                      <Store className="w-4 h-4" />
                      <span>Retirada</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setOrderType("DELIVERY")}
                      className={`p-3 rounded-lg border-2 text-xs font-bold flex items-center justify-center gap-2 transition-all duration-150 tabular-nums ${
                        orderType === "DELIVERY"
                          ? "bg-slate-50 text-slate-900"
                          : "border-slate-200/80 text-slate-500 hover:border-slate-300"
                      }`}
                      style={
                        orderType === "DELIVERY"
                          ? { borderColor: primaryColor, color: primaryColor }
                          : undefined
                      }
                    >
                      <Truck className="w-4 h-4" />
                      <span>
                        Entrega
                        {Number(settings?.defaultDeliveryFee || 0) > 0
                          ? ` (+${fmtBrl(Number(settings?.defaultDeliveryFee))})`
                          : ""}
                      </span>
                    </button>
                  </div>
                </section>
              )}

              {/* Endereço de Entrega (se Delivery) */}
              {orderType === "DELIVERY" && (
                <section className="space-y-3">
                  <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    Endereço de Entrega
                  </h3>

                  {customer?.addresses && customer.addresses.length > 0 && (
                    <div className="space-y-2">
                      {customer.addresses.map((addr: any) => (
                        <button
                          key={addr.id}
                          type="button"
                          onClick={() => setSelectedAddressId(addr.id)}
                          className={`w-full text-left p-3 rounded-xl border-2 text-xs transition-all ${
                            selectedAddressId === addr.id
                              ? "bg-slate-50"
                              : "border-slate-200/80 hover:border-slate-300"
                          }`}
                          style={
                            selectedAddressId === addr.id
                              ? { borderColor: primaryColor }
                              : undefined
                          }
                        >
                          <p className="font-bold text-slate-900">{addr.label}</p>
                          <p className="text-slate-600 mt-0.5">
                            {addr.street}, {addr.number}
                            {addr.complement ? ` - ${addr.complement}` : ""} •{" "}
                            {addr.neighborhood}, {addr.city}/{addr.state}
                          </p>
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() => setSelectedAddressId("NEW")}
                        className={`w-full text-center py-2.5 rounded-lg border text-xs font-bold transition-colors ${
                          selectedAddressId === "NEW"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        + Usar outro endereço
                      </button>
                    </div>
                  )}

                  {selectedAddressId === "NEW" && (
                    <div className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="CEP (ex: 01001-000)"
                          maxLength={9}
                          value={addressForm.zipCode}
                          onChange={(e) => {
                            const v = e.target.value;
                            setAddressForm((p) => ({ ...p, zipCode: v }));
                            if (v.replace(/\D/g, "").length === 8) {
                              handleCepLookup(v);
                            }
                          }}
                          className="w-full pl-3 pr-9 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-slate-400 focus-visible:ring-2 focus-visible:ring-slate-400/30"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                          {loadingCep ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Search className="w-4 h-4" />
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Rua *"
                          value={addressForm.street}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, street: e.target.value }))
                          }
                          className="col-span-2 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-slate-400"
                        />
                        <input
                          type="text"
                          placeholder="Nº *"
                          value={addressForm.number}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, number: e.target.value }))
                          }
                          className="px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-slate-400"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Complemento"
                          value={addressForm.complement}
                          onChange={(e) =>
                            setAddressForm((p) => ({
                              ...p,
                              complement: e.target.value,
                            }))
                          }
                          className="px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-slate-400"
                        />
                        <input
                          type="text"
                          placeholder="Bairro *"
                          value={addressForm.neighborhood}
                          onChange={(e) =>
                            setAddressForm((p) => ({
                              ...p,
                              neighborhood: e.target.value,
                            }))
                          }
                          className="px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-slate-400"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          placeholder="Cidade *"
                          value={addressForm.city}
                          onChange={(e) =>
                            setAddressForm((p) => ({ ...p, city: e.target.value }))
                          }
                          className="col-span-2 px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-slate-400"
                        />
                        <input
                          type="text"
                          placeholder="UF"
                          maxLength={2}
                          value={addressForm.state}
                          onChange={(e) =>
                            setAddressForm((p) => ({
                              ...p,
                              state: e.target.value.toUpperCase(),
                            }))
                          }
                          className="px-3 py-2.5 bg-white border border-slate-200 rounded-lg text-xs font-medium outline-none focus:border-slate-400 uppercase"
                        />
                      </div>

                      {isLoggedIn && (
                        <label className="flex items-center gap-2 text-xs text-slate-600 font-medium pt-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={saveAddress}
                            onChange={(e) => setSaveAddress(e.target.checked)}
                            className="rounded border-slate-300"
                          />
                          <span>Salvar endereço no meu perfil</span>
                        </label>
                      )}
                    </div>
                  )}
                </section>
              )}

              {/* WhatsApp de Contato (se logado) */}
              {isLoggedIn && (
                <section className="space-y-1.5">
                  <label className="text-xs font-black text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    WhatsApp para Contato
                  </label>
                  <input
                    type="tel"
                    placeholder="(11) 99999-9999"
                    value={customerPhone}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/\D/g, "");
                      if (raw.length <= 11) {
                        setCustomerPhone(formatPhoneDisplay(raw));
                      }
                    }}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-slate-300"
                  />
                </section>
              )}

              {/* Forma de Pagamento */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-black text-slate-500 uppercase tracking-wider">
                  Forma de Pagamento
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "PIX", label: "Pix", icon: QrCode },
                    { id: "MONEY", label: "Dinheiro", icon: Banknote },
                    { id: "CARD_CREDIT", label: "Cartão", icon: CreditCard },
                  ].map((pm) => {
                    const Icon = pm.icon;
                    const active =
                      paymentMethod === pm.id ||
                      (pm.id === "CARD_CREDIT" && paymentMethod === "CARD_DEBIT");
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id as any)}
                        className={`p-2.5 rounded-lg border-2 text-xs font-bold flex flex-col items-center gap-1 transition-all duration-150 ${
                          active
                            ? "bg-slate-50 text-slate-900"
                            : "border-slate-200/80 text-slate-500 hover:border-slate-300"
                        }`}
                        style={
                          active
                            ? { borderColor: primaryColor, color: primaryColor }
                            : undefined
                        }
                      >
                        <Icon className="w-4 h-4" />
                        <span>{pm.label}</span>
                      </button>
                    );
                  })}
                </div>

                {paymentMethod === "PIX" && (
                  <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                    {settings?.pixKey
                      ? "Ao confirmar, geraremos o código Pix Copia e Cola com o valor exato do pedido."
                      : "Pagamento via Pix combinado diretamente com a loja após a confirmação."}
                  </p>
                )}

                {paymentMethod === "MONEY" && (
                  <input
                    type="text"
                    placeholder="Precisa de troco para quanto? (ex: 50,00)"
                    value={changeAmount}
                    onChange={(e) => setChangeAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium outline-none focus:bg-white focus:border-slate-300"
                  />
                )}

                {(paymentMethod === "CARD_CREDIT" || paymentMethod === "CARD_DEBIT") && (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("CARD_CREDIT")}
                        className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                          paymentMethod === "CARD_CREDIT"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        Crédito
                      </button>
                      <button
                        type="button"
                        onClick={() => setPaymentMethod("CARD_DEBIT")}
                        className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold border transition-colors ${
                          paymentMethod === "CARD_DEBIT"
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        Débito
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                      Pagamento presencial via maquininha na entrega ou retirada.
                    </p>
                  </div>
                )}
              </section>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2 text-xs font-semibold text-red-600">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}
            </div>

            {/* Rodapé Resumo & Botão Confirmar */}
            <div className="p-5 border-t border-slate-100 bg-white space-y-3 shrink-0">
              <div className="space-y-1 text-xs tabular-nums">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span>{fmtBrl(cartTotal)}</span>
                </div>
                {orderType === "DELIVERY" && (
                  <div className="flex justify-between text-slate-500">
                    <span>Taxa de entrega</span>
                    <span>
                      {deliveryFee > 0 ? fmtBrl(deliveryFee) : "Grátis"}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-base font-black text-slate-900 pt-1">
                  <span>Total</span>
                  <span style={{ color: primaryColor }}>{fmtBrl(finalTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleFinishOrder}
                disabled={submitting}
                className="w-full h-12 rounded-lg font-bold text-sm flex items-center justify-center gap-2 shadow-sm hover:brightness-95 active:scale-[0.98] transition-all duration-200 disabled:opacity-60"
                style={{ backgroundColor: primaryColor, color: getBrandContrastColor(primaryColor) }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Finalizando...</span>
                  </>
                ) : !isLoggedIn ? (
                  <span>Entrar com Google para Finalizar</span>
                ) : scheduledItems.length > 0 ? (
                  <span>Finalizar Pedido / Agendar</span>
                ) : (
                  <span>Finalizar Pedido</span>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
