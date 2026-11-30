"use client";

import { useState } from "react";
import { useCustomerAuth } from "./CustomerAuthContext";
import {
  X,
  Lock,
  Phone,
  User,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Loader2,
  ShoppingBag,
} from "lucide-react";
import { formatPhoneDisplay } from "@/lib/whatsapp";

export function CustomerLoginModal() {
  const { isLoginModalOpen, closeLoginModal, login, loginWithGoogle } = useCustomerAuth();
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isLoginModalOpen) return null;

  const handleGoogleLogin = async () => {
    setErrorMsg("");
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch {
      setErrorMsg("Não foi possível iniciar o login com Google.");
      setGoogleLoading(false);
    }
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "");
    if (raw.length <= 11) {
      setPhone(formatPhoneDisplay(raw));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoading(true);

    const cleanDigits = phone.replace(/\D/g, "");
    if (cleanDigits.length < 10) {
      setErrorMsg("Digite um número de WhatsApp válido com DDD.");
      setLoading(false);
      return;
    }

    const res = await login({
      phone: cleanDigits,
      name: needsName ? name : undefined,
    });

    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error);
    } else if (res.needName) {
      setNeedsName(true);
      setErrorMsg("");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={closeLoginModal}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-gray-100 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={closeLoginModal}
          className="absolute top-5 right-5 p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition"
          aria-label="Fechar"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-gray-100 text-gray-800 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-inner">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h3 className="text-xl font-black text-gray-900">
            Entre para continuar
          </h3>
          <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
            Sua sacola continuará salva. Faça login rápido para finalizar seu pedido ou acompanhar seus agendamentos.
          </p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-2 text-xs font-semibold text-red-600">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Botão Principal: Continuar com Google */}
        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={googleLoading || loading}
          className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-50 text-gray-800 font-bold py-3.5 px-4 rounded-2xl border-2 border-gray-200 hover:border-gray-300 shadow-sm transition active:scale-[0.98] disabled:opacity-60 text-sm"
        >
          {googleLoading ? (
            <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
          ) : (
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
              />
            </svg>
          )}
          <span>{googleLoading ? "Redirecionando..." : "Continuar com Google"}</span>
        </button>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-gray-100" />
          <button
            type="button"
            onClick={() => setShowPhoneForm((v) => !v)}
            className="text-[11px] font-bold text-gray-400 hover:text-gray-600 transition"
          >
            {showPhoneForm ? "Ocultar acesso por WhatsApp" : "Ou entrar com WhatsApp"}
          </button>
          <div className="h-px flex-1 bg-gray-100" />
        </div>

        {showPhoneForm && (
          <form onSubmit={handleSubmit} className="space-y-3 animate-in fade-in duration-200">
            <div>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  placeholder="(11) 99999-9999"
                  value={phone}
                  onChange={handlePhoneChange}
                  disabled={needsName || loading}
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:border-emerald-600 outline-none transition disabled:opacity-60"
                />
              </div>
            </div>

            {needsName && (
              <div>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    placeholder="Seu nome completo"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={loading}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:bg-white focus:border-emerald-600 outline-none transition"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl transition disabled:opacity-50 text-xs"
            >
              {loading ? (
                <span>Conectando...</span>
              ) : needsName ? (
                <>
                  <span>Concluir e Entrar</span>
                  <CheckCircle2 className="w-4 h-4" />
                </>
              ) : (
                <>
                  <span>Continuar com WhatsApp</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-4 pt-3 border-t border-gray-100 text-center">
          <p className="text-[11px] text-gray-400 flex items-center justify-center gap-1">
            <Lock className="w-3 h-3" />
            Login seguro. Seus dados ficam protegidos.
          </p>
        </div>
      </div>
    </div>
  );
}

export const CustomerAuthModal = CustomerLoginModal;
