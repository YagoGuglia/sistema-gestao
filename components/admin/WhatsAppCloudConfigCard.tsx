"use client";

import { useState } from "react";
import { Bot, Eye, EyeOff, Lock, Sparkles } from "lucide-react";
import { UpgradeModal } from "@/components/common/UpgradeModal";

interface WhatsAppCloudConfigCardProps {
  isPro: boolean;
  initialEnabled: boolean;
  initialPhoneNumberId: string | null;
  initialAccessToken: string | null;
}

export function WhatsAppCloudConfigCard({
  isPro,
  initialEnabled,
  initialPhoneNumberId,
  initialAccessToken,
}: WhatsAppCloudConfigCardProps) {
  const [showToken, setShowToken] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);

  return (
    <section className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl shadow-sm border border-[#E2E8F0] dark:border-white/10 overflow-hidden">
      <div className="p-5 border-b border-[#E2E8F0] dark:border-white/10 bg-gradient-to-r from-emerald-50 to-transparent dark:from-emerald-500/10 dark:to-transparent flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-2">
            <Bot size={16} />
            Automação de WhatsApp (API Oficial)
          </h2>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-400/30">
            {!isPro && <Lock size={10} />}
            PRO
          </span>
        </div>

        {!isPro && (
          <button
            type="button"
            onClick={() => setIsUpgradeOpen(true)}
            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-bold px-3.5 py-1.5 rounded-lg text-xs shadow-sm transition-all duration-200 active:scale-[0.98]"
          >
            <Sparkles size={13} />
            Desbloquear no Plano PRO
          </button>
        )}
      </div>

      <div className="p-6 space-y-5">
        {!isPro && (
          <div className="bg-violet-50/80 dark:bg-violet-500/10 border border-violet-200 dark:border-violet-400/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-violet-950 dark:text-violet-200 leading-relaxed">
              <strong>Recurso exclusivo do Plano PRO:</strong> Conecte a API Oficial da Meta para responder pedidos automaticamente, notificar mudanças de status em tempo real e renovar a janela de 24h.
            </div>
            <button
              type="button"
              onClick={() => setIsUpgradeOpen(true)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white font-bold px-4 py-2 rounded-lg text-xs shadow-sm shadow-violet-500/20 transition-all duration-200 active:scale-[0.98]"
            >
              <Lock size={13} />
              Desbloquear no Plano PRO
            </button>
          </div>
        )}

        <div
          className={`flex items-center justify-between gap-4 p-4 rounded-xl border border-[#E2E8F0] dark:border-white/10 bg-[#F8FAFC] dark:bg-white/5 ${
            !isPro ? "opacity-60" : ""
          }`}
        >
          <div>
            <label
              htmlFor="whatsappCloudEnabled"
              className="text-sm font-bold text-[#0F172A] dark:text-white cursor-pointer block"
            >
              Ativar notificações automáticas via WhatsApp
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dispara mensagens automáticas a cada mudança de status dos pedidos e agendamentos.
            </p>
          </div>

          <label
            className={`relative inline-flex items-center shrink-0 ${
              isPro ? "cursor-pointer" : "cursor-not-allowed"
            }`}
          >
            <input
              id="whatsappCloudEnabled"
              type="checkbox"
              name="whatsappCloudEnabled"
              defaultChecked={initialEnabled}
              disabled={!isPro}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-violet-500/40 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 peer-disabled:opacity-60" />
          </label>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-2 gap-5 ${!isPro ? "opacity-60" : ""}`}>
          <div className="space-y-2">
            <label
              htmlFor="whatsappPhoneNumberId"
              className="block text-sm font-bold text-slate-700 dark:text-slate-300"
            >
              Phone Number ID (Identificação do número)
            </label>
            <input
              id="whatsappPhoneNumberId"
              type="text"
              name="whatsappPhoneNumberId"
              defaultValue={initialPhoneNumberId || ""}
              disabled={!isPro}
              placeholder="Ex: 1488582774340405"
              className="w-full p-2.5 border border-slate-200 dark:border-white/10 rounded-lg bg-white dark:bg-[#0B1120]/70 text-[#0F172A] dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 focus:border-violet-500 transition-all duration-200 text-sm disabled:bg-slate-100 dark:disabled:bg-white/5 disabled:cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="whatsappAccessToken"
              className="block text-sm font-bold text-slate-700 dark:text-slate-300"
            >
              Access Token (Token de Acesso)
            </label>
            <div className="relative">
              <input
                id="whatsappAccessToken"
                type={showToken ? "text" : "password"}
                name="whatsappAccessToken"
                defaultValue={initialAccessToken || ""}
                disabled={!isPro}
                placeholder="Cole aqui o token gerado no Meta for Developers"
                className="w-full p-2.5 pr-11 border border-slate-200 dark:border-white/10 rounded-lg bg-white dark:bg-[#0B1120]/70 text-[#0F172A] dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 focus:border-violet-500 transition-all duration-200 text-sm disabled:bg-slate-100 dark:disabled:bg-white/5 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                disabled={!isPro}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition disabled:opacity-40 disabled:cursor-not-allowed"
                aria-label={showToken ? "Ocultar token" : "Exibir token"}
                title={showToken ? "Ocultar token" : "Exibir token"}
              >
                {showToken ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <UpgradeModal
        isOpen={isUpgradeOpen}
        onClose={() => setIsUpgradeOpen(false)}
        featureName="Automação de WhatsApp (API Oficial)"
      />
    </section>
  );
}
