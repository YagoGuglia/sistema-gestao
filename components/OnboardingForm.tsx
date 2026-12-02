"use client";

import { useState } from "react";
import { createTenantAction } from "@/app/actions/onboarding-actions";
import { Store, Link2, Phone, User, Building2, FileText, MapPin, ChevronRight } from "lucide-react";
import { VitriniaBrandLoader } from "@/components/common/VitriniaBrandLoader";

export function OnboardingForm({ email, name, plano }: { email: string; name: string; plano: string }) {
  const [step, setStep] = useState(1);

  const [storeName, setStoreName] = useState("");
  const [slug, setSlug] = useState("");
  const [personType, setPersonType] = useState<"PF" | "PJ">("PF");
  const [document, setDocument] = useState("");
  const [tradeName, setTradeName] = useState("");
  const [ownerName, setOwnerName] = useState(name);

  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [address, setAddress] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setStoreName(val);
    setSlug(
      val
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const result = await createTenantAction({
        storeName: tradeName || storeName,
        slug,
        phone: whatsapp || phone,
        email,
        name: ownerName,
        plano,
      });

      if (result.error) {
        setError(result.error);
        setLoading(false);
      } else {
        window.location.href = "/admin";
      }
    } catch {
      setError("Erro ao criar a loja. Tente novamente.");
      setLoading(false);
    }
  };

  const CATEGORIES = [
    "Confeitaria / Doces",
    "Restaurante / Lanchonete",
    "Salão de Beleza",
    "Barbearia",
    "Boutique / Moda",
    "Serviços Gerais",
    "Artesanato",
    "Outro",
  ];

  const inputCls =
    "w-full px-3.5 py-2.5 border border-slate-200 dark:border-white/10 rounded-lg text-sm bg-white dark:bg-[#0B1120]/70 text-[#0F172A] dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 focus:border-violet-500 transition-all duration-200";

  return (
    <form onSubmit={handleSubmit} className="space-y-0">
      {loading && <VitriniaBrandLoader />}

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-sm rounded-lg border border-red-200 dark:border-red-500/30 mb-4">
          {error}
        </div>
      )}

      {/* Step Indicator */}
      <div className="flex items-center gap-2 mb-6">
        <div
          className={`flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
            step >= 1
              ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white"
              : "bg-slate-200 dark:bg-white/10 text-slate-500"
          }`}
        >
          1
        </div>
        <div
          className={`flex-1 h-1 rounded-lg transition-colors ${
            step >= 2 ? "bg-gradient-to-r from-violet-600 to-fuchsia-600" : "bg-slate-200 dark:bg-white/10"
          }`}
        />
        <div
          className={`flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
            step >= 2
              ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white"
              : "bg-slate-200 dark:bg-white/10 text-slate-500"
          }`}
        >
          2
        </div>
      </div>

      {/* ── STEP 1 ── */}
      {step === 1 && (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <User className="w-4 h-4 inline mr-1.5 text-violet-600 dark:text-violet-400" />
              Responsável pela loja
            </label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className={inputCls}
              placeholder="Seu nome completo"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <Building2 className="w-4 h-4 inline mr-1.5 text-violet-600 dark:text-violet-400" />
              Tipo de Pessoa
            </label>
            <div className="flex gap-3">
              {(["PF", "PJ"] as const).map((t) => (
                <label
                  key={t}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 border rounded-lg text-sm font-bold cursor-pointer transition-all duration-200 ${
                    personType === t
                      ? "border-violet-600 dark:border-violet-400 bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300"
                      : "border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400"
                  }`}
                >
                  <input
                    type="radio"
                    name="personType"
                    value={t}
                    className="hidden"
                    checked={personType === t}
                    onChange={() => setPersonType(t)}
                  />
                  {t === "PF" ? "Pessoa Física" : "Pessoa Jurídica"}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <FileText className="w-4 h-4 inline mr-1.5 text-violet-600 dark:text-violet-400" />
              {personType === "PF" ? "CPF" : "CNPJ"}
            </label>
            <input
              type="text"
              required
              value={document}
              onChange={(e) => setDocument(e.target.value)}
              className={inputCls}
              placeholder={personType === "PF" ? "000.000.000-00" : "00.000.000/0001-00"}
            />
          </div>

          {personType === "PJ" && (
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Razão Social
              </label>
              <input
                type="text"
                value={tradeName}
                onChange={(e) => setTradeName(e.target.value)}
                className={inputCls}
                placeholder="Nome registrado da empresa"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <Store className="w-4 h-4 inline mr-1.5 text-violet-600 dark:text-violet-400" />
              Nome Fantasia da Loja
            </label>
            <input
              type="text"
              required
              value={storeName}
              onChange={handleNameChange}
              className={inputCls}
              placeholder="Ex: Doces da Carol, Salão da Maria..."
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Segmento / Categoria
            </label>
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={inputCls}
            >
              <option value="">Selecione o segmento...</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <Link2 className="w-4 h-4 inline mr-1.5 text-violet-600 dark:text-violet-400" />
              Link da sua Vitrine
            </label>
            <div className="flex rounded-lg border border-slate-200 dark:border-white/10 overflow-hidden focus-within:ring-2 focus-within:ring-violet-500/40 focus-within:border-violet-500 transition bg-white dark:bg-[#0B1120]/70">
              <span className="flex items-center px-3 text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-white/5 border-r border-slate-200 dark:border-white/10 shrink-0">
                vitrinia.app/loja/
              </span>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                className="flex-1 px-3 py-2.5 text-sm bg-transparent focus:outline-none text-[#0F172A] dark:text-white"
                placeholder="minha-loja"
              />
            </div>
            <p className="mt-1 text-xs text-slate-400">Link público da sua vitrine. Gerado automaticamente.</p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!ownerName || !document || !storeName || !slug || !category) {
                setError("Preencha todos os campos obrigatórios.");
                return;
              }
              setError("");
              setStep(2);
            }}
            className="w-full flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white font-bold rounded-lg shadow-sm shadow-violet-500/20 transition-all duration-200 active:scale-[0.98]"
          >
            Próxima Etapa
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* ── STEP 2 ── */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <Phone className="w-4 h-4 inline mr-1.5 text-violet-600 dark:text-violet-400" />
              WhatsApp do Negócio <span className="text-rose-500 font-bold">*</span>
            </label>
            <input
              type="tel"
              required
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className={inputCls}
              placeholder="(11) 99999-9999"
            />
            <p className="mt-1 text-xs text-slate-400">Usado para receber notificações de pedidos.</p>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Telefone Fixo (Opcional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputCls}
              placeholder="(11) 3333-4444"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              <MapPin className="w-4 h-4 inline mr-1.5 text-violet-600 dark:text-violet-400" />
              Endereço da Loja
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className={inputCls}
              placeholder="Rua das Flores, 123"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Bairro
              </label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className={inputCls}
                placeholder="Centro"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Cidade
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputCls}
                placeholder="São Paulo"
              />
            </div>
          </div>

          {/* Resumo */}
          <div className="bg-[#F8FAFC] dark:bg-white/5 rounded-xl p-4 border border-[#E2E8F0] dark:border-white/10 space-y-1.5">
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Resumo</p>
            <p className="text-sm font-bold text-[#0F172A] dark:text-white">{tradeName || storeName}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              vitrinia.app/loja/<strong>{slug}</strong>
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Plano: <strong className="text-violet-600 dark:text-violet-400 capitalize">{plano}</strong>
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-400 text-sm rounded-lg border border-red-200 dark:border-red-500/30">
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 py-3 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 font-bold rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-all duration-200"
            >
              ← Voltar
            </button>
            <button
              type="submit"
              disabled={loading || !whatsapp}
              className="flex-[2] py-3 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white font-bold rounded-lg transition-all duration-200 active:scale-[0.98] disabled:opacity-50 shadow-sm shadow-violet-500/20"
            >
              {loading ? "Criando sua loja..." : "🚀 Criar Minha Loja!"}
            </button>
          </div>
        </div>
      )}
    </form>
  );
}
