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
    <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-emerald-50 to-transparent flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-2">
            <Bot size={16} />
            Automação de WhatsApp (API Oficial)
          </h2>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-purple-100 text-vitrinia-purple border border-purple-200">
            {!isPro && <Lock size={10} />}
            PRO
          </span>
        </div>

        {!isPro && (
          <button
            type="button"
            onClick={() => setIsUpgradeOpen(true)}
            className="inline-flex items-center gap-1.5 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-purple-950 font-black px-3.5 py-1.5 rounded-xl text-xs shadow-sm transition active:scale-95"
          >
            <Sparkles size={13} />
            Desbloquear no Plano PRO
          </button>
        )}
      </div>

      <div className="p-6 space-y-5">
        {!isPro && (
          <div className="bg-purple-50/80 border border-purple-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-purple-900 leading-relaxed">
              <strong>Recurso exclusivo do Plano PRO:</strong> Conecte a API Oficial da Meta para responder pedidos automaticamente, notificar mudanças de status em tempo real e renovar a janela de 24h.
            </div>
            <button
              type="button"
              onClick={() => setIsUpgradeOpen(true)}
              className="shrink-0 inline-flex items-center justify-center gap-1.5 bg-vitrinia-purple hover:bg-vitrinia-purple/90 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-sm transition active:scale-95"
            >
              <Lock size={13} />
              Desbloquear no Plano PRO
            </button>
          </div>
        )}

        <div
          className={`flex items-center justify-between gap-4 p-4 rounded-2xl border border-gray-100 bg-gray-50/70 ${
            !isPro ? "opacity-60" : ""
          }`}
        >
          <div>
            <label
              htmlFor="whatsappCloudEnabled"
              className="text-sm font-bold text-gray-800 cursor-pointer block"
            >
              Ativar notificações automáticas via WhatsApp
            </label>
            <p className="text-xs text-gray-500 mt-0.5">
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
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 peer-disabled:opacity-60" />
          </label>
        </div>

        <div className={`grid grid-cols-1 md:grid-cols-2 gap-5 ${!isPro ? "opacity-60" : ""}`}>
          <div className="space-y-2">
            <label
              htmlFor="whatsappPhoneNumberId"
              className="block text-sm font-bold text-gray-700"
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
              className="w-full p-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-300 outline-none transition text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label
              htmlFor="whatsappAccessToken"
              className="block text-sm font-bold text-gray-700"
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
                className="w-full p-3 pr-11 border border-gray-200 rounded-xl focus:ring-2 focus:ring-emerald-300 outline-none transition text-sm disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                disabled={!isPro}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700 transition disabled:opacity-40 disabled:cursor-not-allowed"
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
