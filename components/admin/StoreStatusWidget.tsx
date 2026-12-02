"use client";

import { useState } from "react";
import { Store, Wallet, AlertCircle, CheckCircle2, X, Loader2 } from "lucide-react";
import { updateStoreAndRegisterStatus } from "@/app/actions/settings-actions";

interface StoreStatusWidgetProps {
  initialStoreOpen: boolean;
  initialRegisterOpen: boolean;
}

export function StoreStatusWidget({
  initialStoreOpen,
  initialRegisterOpen,
}: StoreStatusWidgetProps) {
  const [isStoreOpen, setIsStoreOpen] = useState(initialStoreOpen);
  const [isRegisterOpen, setIsRegisterOpen] = useState(initialRegisterOpen);
  const [loading, setLoading] = useState(false);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingStoreAction, setPendingStoreAction] = useState<"OPEN" | "CLOSE" | null>(null);

  // Iniciar fluxo ao clicar no botão da loja
  const handleStoreClick = () => {
    if (isStoreOpen) {
      setPendingStoreAction("CLOSE");
    } else {
      setPendingStoreAction("OPEN");
    }
    setIsModalOpen(true);
  };

  // Executar a ação confirmada no modal
  const executeStoreAction = async (alsoToggleRegister: boolean) => {
    const nextStoreOpen = pendingStoreAction === "OPEN";
    const nextRegisterOpen = alsoToggleRegister ? nextStoreOpen : isRegisterOpen;

    setLoading(true);
    setIsModalOpen(false);

    try {
      await updateStoreAndRegisterStatus({
        isStoreOpen: nextStoreOpen,
        ...(alsoToggleRegister ? { isRegisterOpen: nextRegisterOpen } : {}),
      });
      setIsStoreOpen(nextStoreOpen);
      if (alsoToggleRegister) {
        setIsRegisterOpen(nextRegisterOpen);
      }
    } catch (error) {
      console.error("Erro ao atualizar status:", error);
    } finally {
      setLoading(false);
      setPendingStoreAction(null);
    }
  };

  // Alternar o caixa diretamente
  const handleDirectRegisterToggle = async () => {
    const nextRegisterOpen = !isRegisterOpen;
    setLoading(true);
    try {
      await updateStoreAndRegisterStatus({
        isRegisterOpen: nextRegisterOpen,
      });
      setIsRegisterOpen(nextRegisterOpen);
    } catch (error) {
      console.error("Erro ao alterar status do caixa:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-sm p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* BLOCO DA LOJA */}
          <div className="flex-1 flex items-center justify-between p-4 bg-[#F8FAFC] dark:bg-white/5 rounded-xl border border-[#E2E8F0] dark:border-white/10">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                  isStoreOpen
                    ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                    : "bg-red-100 dark:bg-red-500/20 text-red-700 dark:text-red-300"
                }`}
              >
                <Store size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isStoreOpen
                        ? "bg-emerald-500 animate-pulse ring-4 ring-emerald-100 dark:ring-emerald-500/20"
                        : "bg-red-500 ring-4 ring-red-100 dark:ring-red-500/20"
                    }`}
                  />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Status da Loja
                  </span>
                </div>
                <p className="text-base font-bold text-[#0F172A] dark:text-white tracking-tight mt-0.5">
                  {isStoreOpen ? "Loja Aberta" : "Loja Fechada"}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isStoreOpen
                    ? "Recebendo pedidos na vitrine pública"
                    : "Aviso de fechado na vitrine"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStoreClick}
              disabled={loading}
              className={`px-4 py-2 rounded-lg font-bold text-xs transition-all duration-200 active:scale-[0.98] disabled:opacity-50 shrink-0 ${
                isStoreOpen
                  ? "bg-white dark:bg-white/5 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-500/30 hover:bg-red-50 dark:hover:bg-red-500/10"
                  : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm shadow-emerald-600/20"
              }`}
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin mx-auto" />
              ) : isStoreOpen ? (
                "Fechar Loja"
              ) : (
                "Abrir Loja"
              )}
            </button>
          </div>

          {/* DIVISOR SUTIL EM DESKTOP */}
          <div className="hidden sm:block w-px h-12 bg-[#E2E8F0] dark:bg-white/10 self-center" />

          {/* BLOCO DO CAIXA */}
          <div className="flex-1 flex items-center justify-between p-4 bg-[#F8FAFC] dark:bg-white/5 rounded-xl border border-[#E2E8F0] dark:border-white/10">
            <div className="flex items-center gap-3.5">
              <div
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                  isRegisterOpen
                    ? "bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300"
                    : "bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-400"
                }`}
              >
                <Wallet size={20} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isRegisterOpen
                        ? "bg-violet-500 animate-pulse ring-4 ring-violet-100 dark:ring-violet-500/20"
                        : "bg-slate-400 ring-4 ring-slate-100 dark:ring-white/10"
                    }`}
                  />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Status do Caixa
                  </span>
                </div>
                <p className="text-base font-bold text-[#0F172A] dark:text-white tracking-tight mt-0.5">
                  {isRegisterOpen ? "Caixa Aberto" : "Caixa Fechado"}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isRegisterOpen
                    ? "Registros e vendas operacionais"
                    : "Nenhuma movimentação em andamento"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleDirectRegisterToggle}
              disabled={loading}
              className={`px-4 py-2 rounded-lg font-bold text-xs transition-all duration-200 active:scale-[0.98] disabled:opacity-50 shrink-0 ${
                isRegisterOpen
                  ? "bg-white dark:bg-white/5 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-400/30 hover:bg-violet-50 dark:hover:bg-violet-500/10"
                  : "bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 text-white hover:brightness-110 shadow-sm shadow-violet-500/20"
              }`}
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin mx-auto" />
              ) : isRegisterOpen ? (
                "Fechar Caixa"
              ) : (
                "Abrir Caixa"
              )}
            </button>
          </div>
        </div>
      </div>

      {/* MODAL DE CONFIRMAÇÃO AO ABRIR OU FECHAR A LOJA */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900/95 dark:backdrop-blur-md rounded-xl max-w-md w-full p-6 shadow-2xl border border-[#E2E8F0] dark:border-white/10 space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-lg flex items-center justify-center ${
                    pendingStoreAction === "OPEN"
                      ? "bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                      : "bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300"
                  }`}
                >
                  {pendingStoreAction === "OPEN" ? (
                    <Store size={22} />
                  ) : (
                    <AlertCircle size={22} />
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#0F172A] dark:text-white tracking-tight">
                    {pendingStoreAction === "OPEN" ? "Abrir Loja" : "Fechar Loja"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {pendingStoreAction === "OPEN"
                      ? "Sua loja passará a aceitar novos pedidos."
                      : "Sua loja deixará de aceitar novos pedidos no momento."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition"
              >
                <X size={18} />
              </button>
            </div>

            {/* PERGUNTA SOBRE O CAIXA */}
            {pendingStoreAction === "OPEN" ? (
              <div className="p-4 bg-emerald-50/70 dark:bg-emerald-500/10 rounded-xl border border-emerald-200 dark:border-emerald-500/30 text-sm text-emerald-900 dark:text-emerald-200 space-y-1">
                <p className="font-bold flex items-center gap-2">
                  <Wallet size={18} className="text-emerald-700 dark:text-emerald-400" />
                  Deseja também abrir o caixa agora?
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-300">
                  {isRegisterOpen
                    ? "O caixa já se encontra aberto no sistema."
                    : "Você pode abrir a loja e o caixa simultaneamente com apenas 1 clique."}
                </p>
              </div>
            ) : (
              <div className="p-4 bg-amber-50/70 dark:bg-amber-500/10 rounded-xl border border-amber-200 dark:border-amber-500/30 text-sm text-amber-900 dark:text-amber-200 space-y-1">
                <p className="font-bold flex items-center gap-2">
                  <Wallet size={18} className="text-amber-700 dark:text-amber-400" />
                  Deseja também fechar o caixa agora?
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  {!isRegisterOpen
                    ? "O caixa já se encontra fechado no sistema."
                    : "Recomendado ao encerrar o expediente para fechar o movimento do dia."}
                </p>
              </div>
            )}

            {/* BOTÕES DE AÇÃO */}
            <div className="flex flex-col gap-2.5 pt-2">
              {pendingStoreAction === "OPEN" ? (
                <>
                  {!isRegisterOpen ? (
                    <button
                      type="button"
                      onClick={() => executeStoreAction(true)}
                      className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm shadow-emerald-600/20 text-sm transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 size={18} />
                      Abrir Loja e Caixa Juntos
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => executeStoreAction(false)}
                    className="w-full py-2.5 px-4 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-800 dark:text-slate-100 font-bold rounded-lg text-sm transition-all duration-200 active:scale-[0.98]"
                  >
                    Abrir Apenas a Loja
                  </button>
                </>
              ) : (
                <>
                  {isRegisterOpen ? (
                    <button
                      type="button"
                      onClick={() => executeStoreAction(true)}
                      className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg shadow-sm shadow-red-600/20 text-sm transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <CheckCircle2 size={18} />
                      Fechar Loja e Caixa Juntos
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => executeStoreAction(false)}
                    className="w-full py-2.5 px-4 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-800 dark:text-slate-100 font-bold rounded-lg text-sm transition-all duration-200 active:scale-[0.98]"
                  >
                    Fechar Apenas a Loja
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-full py-2 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
