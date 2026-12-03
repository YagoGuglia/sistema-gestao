"use client";

import { useState, useEffect, use } from "react";
import { useCart } from "@/components/vitrine/CartContext";
import { useCustomerAuth } from "@/components/vitrine/CustomerAuthContext";
import { processCheckout } from "@/app/actions/checkout-actions";
import { useRouter } from "next/navigation";
import { ArrowLeft, Trash2, User, CheckCircle2, AlertCircle, LogOut } from "lucide-react";
import Link from "next/link";
import { BookingCalendarPicker } from "@/components/vitrine/BookingCalendarPicker";
import { formatPhoneDisplay } from "@/lib/whatsapp";

export default function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { items, cartTotal, removeFromCart, clearCart, updateQuantity, updateObservation } = useCart();
  const { customer, isLoggedIn, loginWithGoogle, logout, openLoginModal } = useCustomerAuth();
  const router = useRouter();

  const [orderType, setOrderType] = useState<"RETIRADA" | "DELIVERY">("RETIRADA");
  const [scheduledAt, setScheduledAt] = useState<string>("");
  const [isSchedulingEnabled, setIsSchedulingEnabled] = useState(false);
  const [showScheduling, setShowScheduling] = useState(false);
  const [paymentTiming, setPaymentTiming] = useState("ON_SITE");
  const [paymentMethod, setPaymentMethod] = useState("PIX");
  const [changeAmount, setChangeAmount] = useState("");
  const [selectedAddressId, setSelectedAddressId] = useState("");
  
  useEffect(() => {
    async function fetchSettings() {
      const { getStoreSettingsForClient } = await import("@/app/actions/checkout-actions");
      const settings = await getStoreSettingsForClient(slug);
      if (settings?.defaultSchedulingEnabled) {
        setIsSchedulingEnabled(true);
      }
    }
    fetchSettings();
  }, [slug]);
  
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    address: "",
    neighborhood: "",
    city: ""
  });

  // Atualiza campos quando o cliente logar ou deslogar
  useEffect(() => {
    if (customer) {
      setFormData(prev => ({
        ...prev,
        name: customer.name || "",
        phone: formatPhoneDisplay(customer.phone) || "",
        address: customer.address || prev.address || "",
        neighborhood: customer.neighborhood || prev.neighborhood || "",
        city: customer.city || prev.city || "",
      }));
      if (customer.addresses && customer.addresses.length > 0) {
        const defaultAddr = customer.addresses.find(a => a.isDefault) || customer.addresses[0];
        setSelectedAddressId(defaultAddr.id);
      }
    }
  }, [customer]);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePhoneChange = (val: string) => {
    const raw = val.replace(/\D/g, "");
    if (raw.length <= 11) {
      setFormData({ ...formData, phone: formatPhoneDisplay(raw) });
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    
    setIsLoading(true);
    setError("");

    // LOGIN OBRIGATÓRIO: Se o cliente ainda não estiver logado via Google, abre modal de login
    let activeCustomer = customer;
    if (!isLoggedIn || !activeCustomer) {
      setError("Para finalizar o pedido, faça login com sua conta Google.");
      setIsLoading(false);
      openLoginModal();
      return;
    }

    const cleanPhone = formData.phone.replace(/\D/g, "");

    const result = await processCheckout({
      slug,
      items: items.map(i => ({ id: i.id, price: i.price, quantity: i.quantity, observation: i.observation })),
      customer: {
        id: activeCustomer?.id,
        name: formData.name,
        phone: cleanPhone,
      },
      orderType,
      scheduledAt: scheduledAt || null,
      customerAddressId: selectedAddressId || null,
      deliveryStreet: formData.address,
      deliveryNeighborhood: formData.neighborhood,
      deliveryCity: formData.city,
      paymentTiming,
      paymentMethod,
      changeAmount: changeAmount ? parseFloat(changeAmount.replace(",", ".")) : null,
    });

    setIsLoading(false);

    if (result.error) {
      setError(result.error);
    } else if (result.orderId) {
      clearCart();
      router.push(`/recibo/${result.orderId}?justOrdered=1`);
    } else {
      clearCart();
      router.push(`/loja/${slug}`);
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-vitrinia-bg flex flex-col items-center justify-center p-4">
        <h1 className="text-2xl font-bold text-gray-800 mb-4">Sua sacola está vazia</h1>
        <Link href={`/loja/${slug}`} className="bg-vitrinia-purple text-white px-6 py-3 rounded-full font-bold">
          Voltar para a loja
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-vitrinia-bg pb-32 font-sans">
      <div className="bg-vitrinia-purple text-white p-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Link href={`/loja/${slug}`} className="p-1 hover:bg-white/20 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-lg font-bold">Finalizar Pedido</h1>
        </div>

        {isLoggedIn && (
          <span className="text-xs font-medium text-purple-200">
            {customer?.name.split(" ")[0]}
          </span>
        )}
      </div>

      <div className="max-w-6xl mx-auto p-4 mt-2 grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Lado Esquerdo: Identificação */}
        <div className="md:col-span-2 space-y-6">
          {/* Formulário com Login Obrigatório */}
          <form id="checkout-form" onSubmit={handleCheckout} className="space-y-6">
            
            {/* Seção de Login / Identificação do Cliente */}
            <section className="bg-white p-5 lg:p-8 rounded-xl shadow-xs border border-slate-200/80 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-bold tracking-tight text-slate-900 text-lg">Seus Dados</h2>
                    <p className="text-xs text-slate-500">Para identificarmos seu pedido</p>
                  </div>
                </div>

                {isLoggedIn && (
                  <button
                    type="button"
                    onClick={logout}
                    className="flex items-center gap-1 text-xs font-bold text-slate-400 hover:text-red-500 transition-colors"
                    title="Trocar de conta"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sair</span>
                  </button>
                )}
              </div>

              {isLoggedIn ? (
                <div className="p-4 bg-emerald-50/70 border border-emerald-200/80 rounded-xl flex items-center gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                  <div className="text-sm flex-1">
                    <p className="text-emerald-900 font-bold">
                      Conectado como <span>{customer?.name}</span>
                    </p>
                    <p className="text-emerald-700 font-medium text-xs">
                      {customer?.email || customer?.phone}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs font-medium text-amber-800 flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
                    <span>
                      Para finalizar seu pedido, você precisa estar logado com sua conta Google.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={loginWithGoogle}
                    className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white border border-slate-200 rounded-lg font-bold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-all duration-200 shadow-xs active:scale-[0.98]"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Continuar com Google
                  </button>
                </div>
              )}

            </section>

          </form>
        </div>

        {/* Lado Direito: Resumo do Pedido e Logística */}
        <div className="md:col-span-1">
          <div className="bg-[#0F172A] text-white p-5 lg:p-6 rounded-xl border border-white/10 shadow-2xl md:sticky md:top-6 flex flex-col justify-between min-h-[400px]">
            <div>
              <h3 className="text-xl font-bold tracking-tight flex items-center gap-2 mb-6">
                <div className="w-8 h-8 rounded-lg bg-vitrinia-purple/20 text-vitrinia-purple flex items-center justify-center">🛍️</div>
                Sua Sacola
              </h3>
              
              <div className="space-y-4 mb-6 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                {items.map((item, idx) => (
                  <div key={idx} className="group border-b border-gray-800 pb-4 last:border-0 last:pb-0">
                    <div className="flex justify-between items-start mb-3">
                      <div className="flex gap-3">
                        {item.image && (
                          <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover bg-gray-800" />
                        )}
                        <div>
                          <p className="font-bold text-sm tracking-wide text-gray-100">{item.name}</p>
                          <p className="text-xs text-vitrinia-purple font-bold tabular-nums">R$ {item.price.toFixed(2)}</p>
                        </div>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="text-gray-500 hover:text-red-400 transition p-1">
                        <Trash2 size={16} />
                      </button>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="flex items-center bg-gray-800 rounded-lg p-1 shadow-inner w-fit">
                        <button type="button" onClick={() => updateQuantity(item.id, item.observation || "", Math.max(1, item.quantity - 1))} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-white transition bg-gray-700/50 rounded-md font-bold">-</button>
                        <span className="text-sm font-black w-8 text-center tabular-nums">{item.quantity}</span>
                        <button type="button" onClick={() => updateQuantity(item.id, item.observation || "", item.quantity + 1)} className="w-7 h-7 flex items-center justify-center text-gray-400 hover:text-white transition bg-gray-700/50 rounded-md font-bold">+</button>
                      </div>
                      
                      <div className="flex-1">
                        <input 
                          type="text" 
                          placeholder="Ex: sem cebola..."
                          value={item.observation || ""}
                          onChange={(e) => updateObservation(item.id, item.observation || "", e.target.value)}
                          className="w-full bg-gray-800 border border-gray-700 text-gray-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-vitrinia-purple focus:ring-1 focus:ring-vitrinia-purple transition-all placeholder:text-gray-600"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-gray-800 space-y-5">
              {/* Opções de Logística */}
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Como deseja receber?</label>
                <div className="grid grid-cols-2 gap-2">
                  <button 
                    type="button"
                    onClick={() => setOrderType("RETIRADA")}
                    className={`py-2.5 text-xs font-bold rounded-lg transition border ${orderType === "RETIRADA" ? 'bg-vitrinia-purple text-white border-vitrinia-purple shadow-lg shadow-vitrinia-purple/20' : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-white hover:border-gray-600'}`}
                  >
                    Vou Retirar
                  </button>
                  <button 
                    type="button"
                    onClick={() => setOrderType("DELIVERY")}
                    className={`py-2.5 text-xs font-bold rounded-lg transition border ${orderType === "DELIVERY" ? 'bg-vitrinia-purple text-white border-vitrinia-purple shadow-lg shadow-vitrinia-purple/20' : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-white hover:border-gray-600'}`}
                  >
                    Entrega
                  </button>
                </div>
              </div>

              {/* Endereço Delivery (só mostra se for delivery) */}
              {orderType === 'DELIVERY' && (
                <div className="space-y-3 bg-gray-800 p-4 rounded-xl border border-gray-700 animate-in fade-in">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Endereço de Entrega</label>
                  </div>
                  
                  {customer?.addresses && customer.addresses.length > 0 ? (
                    <div className="space-y-2">
                      {customer.addresses.map((addr: any) => (
                        <label key={addr.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${selectedAddressId === addr.id ? 'bg-vitrinia-purple/10 border-vitrinia-purple' : 'bg-gray-900 border-gray-700 hover:border-gray-600'}`}>
                          <input 
                            type="radio" 
                            name="address" 
                            value={addr.id} 
                            checked={selectedAddressId === addr.id}
                            onChange={() => setSelectedAddressId(addr.id)}
                            className="mt-1 text-vitrinia-purple bg-gray-800 border-gray-600 focus:ring-vitrinia-purple"
                          />
                          <div>
                            <p className="text-xs font-bold text-gray-200">{addr.label} {addr.isDefault && <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded ml-1">Padrão</span>}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{addr.street}, {addr.number} {addr.complement ? ` - ${addr.complement}` : ''}</p>
                            <p className="text-xs text-gray-500">{addr.neighborhood}, {addr.city}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <>
                      <div>
                        <input
                          form="checkout-form"
                          required={orderType === 'DELIVERY' && !selectedAddressId}
                          type="text"
                          value={formData.address}
                          onChange={e => setFormData({ ...formData, address: e.target.value })}
                          className="w-full bg-gray-900 border border-gray-700 text-gray-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-vitrinia-purple transition-all"
                          placeholder="Rua, Número, Complemento"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <input
                            form="checkout-form"
                            required={orderType === 'DELIVERY' && !selectedAddressId}
                            type="text"
                            value={formData.neighborhood}
                            onChange={e => setFormData({ ...formData, neighborhood: e.target.value })}
                            className="w-full bg-gray-900 border border-gray-700 text-gray-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-vitrinia-purple transition-all"
                            placeholder="Bairro"
                          />
                        </div>
                        <div>
                          <input
                            form="checkout-form"
                            required={orderType === 'DELIVERY' && !selectedAddressId}
                            type="text"
                            value={formData.city}
                            onChange={e => setFormData({ ...formData, city: e.target.value })}
                            className="w-full bg-gray-900 border border-gray-700 text-gray-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-vitrinia-purple transition-all"
                            placeholder="Cidade"
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Pagamento */}
              <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-2">Pagamento</label>
                
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <button 
                    type="button"
                    onClick={() => setPaymentTiming("NOW_PIX")}
                    className={`py-2 text-xs font-bold rounded-lg transition border ${paymentTiming === "NOW_PIX" ? 'bg-vitrinia-purple text-white border-vitrinia-purple' : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white'}`}
                  >
                    Pagar Agora (Pix)
                  </button>
                  <button 
                    type="button"
                    onClick={() => {
                      setPaymentTiming("ON_SITE");
                      if (paymentMethod === "PIX") setPaymentMethod("MONEY"); // muda o default se trocar
                    }}
                    className={`py-2 text-xs font-bold rounded-lg transition border ${paymentTiming === "ON_SITE" ? 'bg-vitrinia-purple text-white border-vitrinia-purple' : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white'}`}
                  >
                    Pagar {orderType === 'DELIVERY' ? 'na Entrega' : 'na Retirada'}
                  </button>
                </div>

                {paymentTiming === "NOW_PIX" && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                    <p className="text-xs text-emerald-400 font-medium text-center">
                      O código Pix (Copia e Cola) e o QR Code serão gerados na próxima tela.
                    </p>
                  </div>
                )}

                {paymentTiming === "ON_SITE" && (
                  <div className="space-y-3 mt-3 pt-3 border-t border-gray-700">
                    <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wider">Forma de Pagamento</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button 
                        type="button"
                        onClick={() => setPaymentMethod("MONEY")}
                        className={`py-2 text-xs font-bold rounded-lg transition border ${paymentMethod === "MONEY" ? 'bg-gray-700 text-white border-gray-500' : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white'}`}
                      >
                        Dinheiro
                      </button>
                      <button 
                        type="button"
                        onClick={() => setPaymentMethod("CARD_CREDIT")}
                        className={`py-2 text-xs font-bold rounded-lg transition border ${paymentMethod === "CARD_CREDIT" ? 'bg-gray-700 text-white border-gray-500' : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white'}`}
                      >
                        Cartão (Crédito)
                      </button>
                      <button 
                        type="button"
                        onClick={() => setPaymentMethod("CARD_DEBIT")}
                        className={`py-2 text-xs font-bold rounded-lg transition border ${paymentMethod === "CARD_DEBIT" ? 'bg-gray-700 text-white border-gray-500' : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white'}`}
                      >
                        Cartão (Débito)
                      </button>
                      <button 
                        type="button"
                        onClick={() => setPaymentMethod("PIX")}
                        className={`py-2 text-xs font-bold rounded-lg transition border ${paymentMethod === "PIX" ? 'bg-gray-700 text-white border-gray-500' : 'bg-gray-900 text-gray-400 border-gray-700 hover:text-white'}`}
                      >
                        Pix
                      </button>
                    </div>

                    {paymentMethod === "MONEY" && (
                      <div className="mt-2">
                        <input
                          type="text"
                          placeholder="Troco para quanto? (Deixe em branco se não precisar)"
                          value={changeAmount}
                          onChange={e => setChangeAmount(e.target.value)}
                          className="w-full bg-gray-900 border border-gray-700 text-gray-200 text-xs rounded-lg px-3 py-2 outline-none focus:border-vitrinia-purple transition-all"
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Agendamento no Sidebar */}
              {isSchedulingEnabled && (
                <div className="bg-gray-800 p-4 rounded-xl border border-gray-700">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-bold text-gray-200">Deseja agendar?</label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowScheduling(!showScheduling);
                        if (showScheduling) setScheduledAt("");
                      }}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${showScheduling ? 'bg-vitrinia-purple' : 'bg-gray-600'}`}
                    >
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${showScheduling ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                  </div>
                  {showScheduling && (
                    <div className="mt-4">
                      <BookingCalendarPicker
                        slug={slug}
                        durationMin={30}
                        isDelivery={orderType === "DELIVERY"}
                        value={scheduledAt}
                        onChange={setScheduledAt}
                      />
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs font-bold flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {/* Total e Confirmação */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-gray-400 font-bold text-sm">Total do Pedido</span>
                  <span className="text-3xl font-black text-white tracking-tight tabular-nums">R$ {cartTotal.toFixed(2)}</span>
                </div>

                <button
                  form="checkout-form"
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 text-white p-3.5 rounded-lg font-black text-base transition-all duration-200 active:scale-[0.98] shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {isLoading ? (
                    "Processando..."
                  ) : (
                    <>
                      Confirmar Pedido
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                      </svg>
                    </>
                  )}
                </button>
                <p className="text-center text-[10px] text-gray-500 mt-3 font-medium">Você será redirecionado para o WhatsApp da loja.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
