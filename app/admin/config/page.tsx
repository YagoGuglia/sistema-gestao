import { getGlobalSettings, updateGlobalSettings } from "@/app/actions/settings-actions";
import { prisma } from "@/lib/prisma";
import { OperatingHoursConfig } from "@/components/admin/OperatingHoursConfig";
import { SchedulingConfig } from "@/components/admin/SchedulingConfig";
import { WhatsAppTemplateEditor } from "@/components/admin/WhatsAppTemplateEditor";
import {
  Settings,
  Save,
  Palette,
  Clock,
  CreditCard,
  Users,
  MessageCircle,
  Store,
  Calendar,
  Shield,
  Bell,
  Volume2,
  Printer,
} from "lucide-react";

export default async function ConfigPage() {
  const settings = await getGlobalSettings();
  const tenant = await prisma.tenant.findUnique({
    where: { id: settings.tenantId },
    select: { plan: true },
  });
  const isPro = tenant?.plan === "PRO";

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-20">
      <header>
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="text-vitrinia-purple" />
          Configurações do Sistema
        </h1>
        <p className="text-sm text-gray-500 font-medium mt-1">
          Configure todos os aspectos do seu negócio.
        </p>
      </header>

      <form action={updateGlobalSettings} className="space-y-8">
        {/* ── CENTRALIZAÇÃO DA IDENTIDADE VISUAL & MODO DE NEGÓCIO ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-vitrinia-purple/5 to-transparent flex items-center justify-between">
            <h2 className="text-sm font-bold text-vitrinia-purple uppercase tracking-wider flex items-center gap-2">
              <Store size={16} />
              Modo de Operação do Negócio
            </h2>
            <a
              href="/admin/empresa"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-vitrinia-purple hover:underline bg-purple-50 px-3 py-1.5 rounded-xl border border-purple-100 transition"
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Personalizar Marca & Vitrine em Minha Empresa →</span>
            </a>
          </div>
          <div className="p-6 space-y-5">
            <div className="bg-purple-50/60 rounded-xl p-4 border border-purple-100 flex items-start gap-3">
              <Palette className="w-5 h-5 text-vitrinia-purple shrink-0 mt-0.5" />
              <div className="text-xs text-purple-900 leading-relaxed">
                <strong>Identidade Visual Centralizada:</strong> O envio de logo, superbanners, banner de ofertas, cores da loja, tipografia e slogan da vitrine foram centralizados com <em>Live Preview</em> em tempo real na página{" "}
                <a href="/admin/empresa" className="font-bold underline text-vitrinia-purple">
                  Minha Empresa
                </a>.
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700">Modo de Negócio</label>
              <div className="flex flex-wrap gap-3">
                {[
                  { value: "PRODUCTS", label: "Apenas Produtos", icon: "📦" },
                  { value: "SERVICES", label: "Apenas Serviços", icon: "✂️" },
                  { value: "BOTH", label: "Produtos & Serviços", icon: "🏪" },
                ].map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex-1 min-w-[140px] flex items-center gap-3 p-4 border-2 rounded-2xl cursor-pointer transition-all ${
                      settings.businessType === opt.value
                        ? "border-vitrinia-purple bg-vitrinia-purple/5"
                        : "border-gray-100 hover:border-gray-200"
                    }`}
                  >
                    <span className="text-xl">{opt.icon}</span>
                    <div className="flex-1">
                      <span className="text-xs font-bold text-gray-700">{opt.label}</span>
                    </div>
                    <input
                      type="radio"
                      name="businessType"
                      value={opt.value}
                      defaultChecked={settings.businessType === opt.value}
                      className="w-4 h-4 text-vitrinia-purple"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Switch: Imprimir automaticamente ao aceitar pedido */}
            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-gray-100 bg-gray-50/70">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0 mt-0.5">
                  <Printer size={18} />
                </div>
                <div>
                  <label htmlFor="autoPrintOnAccept" className="text-sm font-bold text-gray-800 cursor-pointer block">
                    Imprimir automaticamente ao aceitar pedido
                  </label>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Ao aceitar ou confirmar um pedido pendente, abre automaticamente a impressão do recibo térmico POS58.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input
                  id="autoPrintOnAccept"
                  type="checkbox"
                  name="autoPrintOnAccept"
                  defaultChecked={Boolean((settings as any).autoPrintOnAccept)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
              </label>
            </div>
          </div>
        </section>

        {/* ── HORÁRIOS ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-amber-50 to-transparent">
            <h2 className="text-sm font-bold text-amber-700 uppercase tracking-wider flex items-center gap-2">
              <Clock size={16} />
              Horários de Funcionamento & Turnos
            </h2>
          </div>
          <div className="p-6">
            <OperatingHoursConfig
              initialWorkDays={settings.workDays}
              initialOperatingHours={(settings as any).operatingHours}
              initialOpeningTime={settings.openingTime}
              initialClosingTime={settings.closingTime}
            />
          </div>
        </section>

        {/* ── AGENDAMENTO & CANCELAMENTO ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-emerald-50 to-transparent">
            <h2 className="text-sm font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
              <Calendar size={16} />
              Agendamento & Cancelamento
            </h2>
          </div>
          <div className="p-6">
            <SchedulingConfig
              initialSchedulingEnabled={settings.defaultSchedulingEnabled}
              initialSchedulingAppliesTo={(settings as any).schedulingAppliesTo || "BOTH"}
              initialDepositType={settings.depositType}
              initialDepositPercentage={settings.depositPercentage}
              initialCancellationHoursLimit={settings.cancellationHoursLimit}
              initialSchedulingDays={(settings as any).schedulingDays}
              initialSchedulingStartTime={(settings as any).schedulingStartTime}
              initialSchedulingEndTime={(settings as any).schedulingEndTime}
              initialSchedulingPeriod={(settings as any).schedulingPeriod}
              initialSlotIntervalMin={(settings as any).slotIntervalMin ?? 30}
            />
          </div>
        </section>

        {/* ── COMISSÕES ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-transparent">
            <h2 className="text-sm font-bold text-indigo-700 uppercase tracking-wider flex items-center gap-2">
              <Users size={16} />
              Multi-Profissionais & Comissões
            </h2>
          </div>
          <div className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-bold text-gray-700">Ativar Módulo de Comissões</label>
                <p className="text-xs text-gray-400 mt-1 italic">
                  Permite calcular comissões por atendimento para cada profissional da equipe.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="enableCommissions"
                  defaultChecked={settings.enableCommissions}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500" />
              </label>
            </div>
          </div>
        </section>

        {/* ── GATEWAY DE PAGAMENTO ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-green-50 to-transparent">
            <h2 className="text-sm font-bold text-green-700 uppercase tracking-wider flex items-center gap-2">
              <CreditCard size={16} />
              Gateway de Pagamento (Pix Direto)
            </h2>
          </div>
          <div className="p-6 space-y-5">
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-sm text-green-800">
              <div className="flex items-start gap-2">
                <Shield size={16} className="mt-0.5 shrink-0" />
                <p>
                  <strong>SaaS Não-Intermediário:</strong> O pagamento Pix vai diretamente da conta do cliente para a sua conta bancária/gateway. O Vitrinia não retém nenhum valor.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700">Provedor do Gateway</label>
              <select
                name="gatewayProvider"
                defaultValue={settings.gatewayProvider || ""}
                className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-300 outline-none transition text-sm font-medium"
              >
                <option value="">Nenhum (pagamento presencial / manual)</option>
                <option value="MERCADO_PAGO">Mercado Pago (Pix com Baixa Automática)</option>
                <option value="PABANK">PagBank / PagSeguro</option>
                <option value="ASAAS">Asaas (Cobranças & Pix)</option>
                <option value="STRIPE">Stripe</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Access Token / API Key</label>
                <input
                  type="password"
                  name="gatewayAccessToken"
                  defaultValue={settings.gatewayAccessToken || ""}
                  placeholder="Cole sua chave de API aqui..."
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-300 outline-none transition text-sm"
                />
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Chave Pix</label>
                <input
                  type="text"
                  name="pixKey"
                  defaultValue={settings.pixKey || ""}
                  placeholder="CPF, E-mail, Telefone ou chave aleatória"
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-300 outline-none transition text-sm"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ── WHATSAPP ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-green-50 to-transparent">
            <h2 className="text-sm font-bold text-green-700 uppercase tracking-wider flex items-center gap-2">
              <MessageCircle size={16} />
              WhatsApp & Notificações
            </h2>
          </div>
          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700">Número do WhatsApp</label>
              <input
                type="text"
                name="whatsappNumber"
                defaultValue={settings.whatsappNumber || ""}
                placeholder="5511999999999"
                className="w-full max-w-sm p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-300 outline-none transition text-sm"
              />
              <p className="text-xs text-gray-400 italic">Formato: DDI + DDD + Número (sem espaços ou traços).</p>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-bold text-gray-700">Envio Automático de Mensagens</label>
                <p className="text-xs text-gray-400 mt-1 italic">Recibos e notificações automáticas via WhatsApp.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="autoWhatsappEnabled"
                  defaultChecked={settings.autoWhatsappEnabled}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-green-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-500" />
              </label>
            </div>

            {/* ── WHATSAPP CLOUD API (PRO) ── */}
            <div className="pt-5 border-t border-gray-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-800">
                      WhatsApp Cloud API (Automação Oficial Meta)
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-100 text-vitrinia-purple border border-purple-200">
                      PRO
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Responde automaticamente pedidos (#CODIGO), envia mudanças de status e renova a janela de 24h.
                  </p>
                </div>

                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="whatsappCloudEnabled"
                    defaultChecked={Boolean(settings.whatsappCloudEnabled)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-vitrinia-purple rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-vitrinia-purple" />
                </label>
              </div>

              {!isPro && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium">
                  Recurso exclusivo do <strong>Plano PRO</strong>. Suas credenciais ficam salvas, mas o disparo automático só é ativado após o upgrade.
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700">Phone Number ID (Meta)</label>
                  <input
                    type="text"
                    name="whatsappPhoneNumberId"
                    defaultValue={settings.whatsappPhoneNumberId || ""}
                    placeholder="Ex: 109876543210987"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-300 outline-none transition text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-700">Verify Token (Webhook)</label>
                  <input
                    type="text"
                    name="whatsappVerifyToken"
                    defaultValue={settings.whatsappVerifyToken || ""}
                    placeholder="Token secreto para validação da Meta"
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-300 outline-none transition text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-gray-700">Access Token (Meta Graph API)</label>
                <input
                  type="password"
                  name="whatsappAccessToken"
                  defaultValue={settings.whatsappAccessToken || ""}
                  placeholder="EAA..."
                  className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-300 outline-none transition text-sm"
                />
                <p className="text-[11px] text-gray-400">
                  Webhook URL para configurar no Meta for Developers: <code className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">/api/webhooks/whatsapp</code>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── MODELOS DE MENSAGEM WHATSAPP ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-green-50 to-transparent">
            <h2 className="text-sm font-bold text-green-700 uppercase tracking-wider flex items-center gap-2">
              <MessageCircle size={16} />
              Modelos de Mensagem WhatsApp
            </h2>
            <p className="text-xs text-gray-500 mt-1">
              Personalize as mensagens enviadas automaticamente para cada situação.
            </p>
          </div>
          <div className="p-6">
            <WhatsAppTemplateEditor
              initialTemplates={(settings as any).whatsappTemplates || null}
            />
          </div>
        </section>

        {/* ── ALERTAS SONOROS DE NOVOS PEDIDOS ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-amber-50 to-transparent">
            <h2 className="text-sm font-bold text-amber-700 uppercase tracking-wider flex items-center gap-2">
              <Bell size={16} />
              Alertas Sonoros de Novos Pedidos (Campainha)
            </h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700">
                Intervalo de Repetição do Bipe sonoro
              </label>
              <p className="text-xs text-gray-500">
                Define a frequência com que o som de alerta tocará enquanto houver pedidos aguardando ação no painel.
              </p>
              <select
                name="notificationAudioInterval"
                defaultValue={settings.notificationAudioInterval ?? 0}
                className="w-full max-w-md p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-amber-300 outline-none transition text-sm font-bold bg-white"
              >
                <option value="0">Tocar apenas 1 vez (Ao receber o pedido)</option>
                <option value="3">Repetir a cada 3 segundos (Urgência Máxima)</option>
                <option value="5">Repetir a cada 5 segundos (Delivery Intenso)</option>
                <option value="10">Repetir a cada 10 segundos (Urgente / Delivery Rápido)</option>
                <option value="30">Repetir a cada 30 segundos (Recomendado)</option>
                <option value="60">Repetir a cada 1 minuto</option>
              </select>
            </div>
          </div>
        </section>

        {/* ── ESTOQUE LEGACY ── */}
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-blue-50 to-transparent">
            <h2 className="text-sm font-bold text-blue-700 uppercase tracking-wider flex items-center gap-2">
              <Store size={16} />
              Gestão de Inventário
            </h2>
          </div>
          <div className="p-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Estoque Mínimo Padrão</label>
                <div className="relative max-w-xs">
                  <input
                    type="number"
                    name="defaultMinStock"
                    defaultValue={settings.defaultMinStock}
                    className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-300 outline-none transition font-bold text-lg text-blue-600"
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400 uppercase">un / kg</div>
                </div>
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-bold text-gray-700">Taxa de Entrega Padrão</label>
                <div className="relative max-w-xs">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-400">R$</div>
                  <input
                    type="text"
                    name="defaultDeliveryFee"
                    defaultValue={settings.defaultDeliveryFee ? settings.defaultDeliveryFee.toString().replace(".", settings.decimalSeparator) : "0"}
                    className="w-full pl-10 p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-300 outline-none transition font-bold text-lg text-blue-600"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-bold text-gray-700">Separador Decimal</label>
              <div className="flex gap-4 max-w-sm">
                <label className={`flex-1 flex items-center justify-between p-4 border-2 rounded-2xl cursor-pointer transition-all ${settings.decimalSeparator === ',' ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:border-gray-200'}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-black text-blue-600">,</span>
                    <span className="text-xs font-bold text-gray-700">Vírgula</span>
                  </div>
                  <input type="radio" name="decimalSeparator" value="," defaultChecked={settings.decimalSeparator === ','} className="w-4 h-4 text-blue-600" />
                </label>
                <label className={`flex-1 flex items-center justify-between p-4 border-2 rounded-2xl cursor-pointer transition-all ${settings.decimalSeparator === '.' ? 'border-blue-600 bg-blue-50' : 'border-gray-100 hover:border-gray-200'}`}>
                  <div className="flex items-center gap-3">
                    <span className="text-xl font-black text-blue-600">.</span>
                    <span className="text-xs font-bold text-gray-700">Ponto</span>
                  </div>
                  <input type="radio" name="decimalSeparator" value="." defaultChecked={settings.decimalSeparator === '.'} className="w-4 h-4 text-blue-600" />
                </label>
              </div>
            </div>
          </div>
        </section>

        {/* ── SUBMIT ── */}
        <div className="flex justify-end sticky bottom-4 z-10">
          <button
            type="submit"
            className="flex items-center gap-2 bg-vitrinia-purple text-white px-8 py-3.5 rounded-2xl font-bold hover:bg-vitrinia-purple/90 transition active:scale-95 shadow-xl shadow-vitrinia-purple/20 text-sm"
          >
            <Save size={18} />
            Salvar Todas as Configurações
          </button>
        </div>
      </form>
    </div>
  );
}
