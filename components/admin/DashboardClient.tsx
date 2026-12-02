"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  DollarSign,
  Package,
  Users,
  Bell,
  BellOff,
  Volume2,
  VolumeX,
  AlertCircle,
  ArrowUpRight,
  TrendingUp,
  Clock,
  Calendar,
  Sparkles,
} from "lucide-react";
import { useTabAlert } from "@/hooks/useTabAlert";

interface DashboardClientProps {
  pendingCount: number;
  ordersToday: number;
  totalOrders: number;
  totalProducts: number;
  totalClients: number;
  revenueToday: number;
  revenueMonth: number;
  lowStockCount: number;
  audioIntervalSeconds: number;
  storeName: string;
  recentOrders: {
    id: string;
    shortCode: string;
    userName: string;
    totalAmount: number;
    status: string;
    createdAt: string;
  }[];
}

export function DashboardClient({
  pendingCount,
  ordersToday,
  totalOrders,
  totalProducts,
  totalClients,
  revenueToday,
  revenueMonth,
  lowStockCount,
  audioIntervalSeconds,
  storeName,
  recentOrders,
}: DashboardClientProps) {
  const [alertsEnabled, setAlertsEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);

  // Persiste preferências no localStorage
  useEffect(() => {
    const saved = localStorage.getItem("vitrinia_dashboard_alerts");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setAlertsEnabled(parsed.alertsEnabled ?? true);
        setAudioEnabled(parsed.audioEnabled ?? true);
      } catch {
        // ignore
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "vitrinia_dashboard_alerts",
      JSON.stringify({ alertsEnabled, audioEnabled })
    );
  }, [alertsEnabled, audioEnabled]);

  // Hook de piscar aba + áudio quando minimizado
  useTabAlert({
    pendingCount: alertsEnabled ? pendingCount : 0,
    audioEnabled: alertsEnabled && audioEnabled,
    audioIntervalSeconds,
    storeName,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => {
    if (typeof window !== "undefined") {
      audioRef.current = new Audio("/sounds/NewNotification.mp3");
    }
  }, []);

  // Loop de áudio sonoro baseado em notificationAudioInterval
  useEffect(() => {
    if (pendingCount <= 0 || !alertsEnabled || !audioEnabled) return;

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

    // Toca imediatamente
    playSound();

    // Se o intervalo for > 0, repete a cada X segundos
    if (audioIntervalSeconds > 0) {
      const interval = setInterval(playSound, audioIntervalSeconds * 1000);
      return () => clearInterval(interval);
    }
  }, [pendingCount, alertsEnabled, audioEnabled, audioIntervalSeconds]);

  const handleToggleAudio = () => {
    const next = !audioEnabled;
    setAudioEnabled(next);
    if (next) {
      // Toca na hora para dar feedback e destravar permissão de áudio do navegador
      try {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {});
        }
      } catch {}
    }
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

  const statusLabel = (status: string) => {
    switch (status) {
      case "PENDING":
      case "RECEIVED":
        return { label: "Aguardando", cls: "bg-amber-100 text-amber-800" };
      case "PREPARING":
        return { label: "Preparando", cls: "bg-blue-100 text-blue-800" };
      case "DONE":
      case "COMPLETED":
        return { label: "Concluído", cls: "bg-emerald-100 text-emerald-800" };
      case "CANCELLED":
      case "CANCELED":
        return { label: "Cancelado", cls: "bg-red-100 text-red-800" };
      case "REFUNDED":
        return { label: "Estornado", cls: "bg-purple-100 text-purple-800" };
      default:
        return { label: status, cls: "bg-gray-100 text-gray-800" };
    }
  };

  return (
    <div className="space-y-6">
      {/* ── BARRA STICKY DE ALERTA & CONTROLE ── */}
      <div className="sticky top-0 z-30 -mx-4 lg:-mx-8 px-4 lg:px-8 py-3 bg-[#F8FAFC]/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-white/10 space-y-3 transition-all">
        {pendingCount > 0 && alertsEnabled && (
          <div className="bg-amber-500/10 border border-amber-500/40 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500 text-white flex items-center justify-center animate-bounce shadow-sm shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-amber-950 dark:text-amber-200 text-sm flex items-center gap-2 tracking-tight">
                  <span className="tabular-nums">{pendingCount}</span>{" "}
                  {pendingCount === 1
                    ? "pedido aguardando sua confirmação"
                    : "pedidos aguardando sua confirmação"}
                  !
                  <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
                </h4>
                <p className="text-xs text-amber-800 dark:text-amber-300/80">
                  Acesse a tela de pedidos para aceitar ou gerenciar.
                </p>
              </div>
            </div>
            <Link
              href="/admin/pedidos"
              className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2 rounded-lg text-sm transition-all duration-200 active:scale-[0.98] shadow-sm shrink-0"
            >
              <ShoppingCart size={16} />
              Ver Pedidos
            </Link>
          </div>
        )}

        {/* ── TOGGLE DE ALERTAS ── */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setAlertsEnabled(!alertsEnabled)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all duration-200 ${
              alertsEnabled
                ? "bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-400/30 hover:bg-violet-100/70"
                : "bg-white dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5"
            }`}
          >
            {alertsEnabled ? <Bell size={14} /> : <BellOff size={14} />}
            {alertsEnabled ? "Alertas Visuais Ativos" : "Alertas Visuais Desligados"}
          </button>

          <button
            onClick={handleToggleAudio}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all duration-200 ${
              audioEnabled
                ? "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-400/30 hover:bg-amber-100/70"
                : "bg-white dark:bg-slate-900/70 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5"
            }`}
          >
            {audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            {audioEnabled ? "Som Ativo" : "Som Desligado"}
          </button>

          {pendingCount > 0 && (
            <span className="flex items-center gap-1.5 bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 font-bold text-xs px-3 py-1.5 rounded-lg tabular-nums animate-pulse">
              <AlertCircle size={12} />
              {pendingCount} pendente{pendingCount > 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>

      {/* ── KPI CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-5">
        <KpiCard
          title="Pedidos Hoje"
          value={ordersToday.toString()}
          subtitle="Recebidos hoje"
          icon={<ShoppingCart size={20} />}
          iconBg="bg-blue-50 dark:bg-blue-500/15"
          iconColor="text-blue-600 dark:text-blue-400"
          highlight={ordersToday > 0}
        />
        <KpiCard
          title="Faturamento Hoje"
          value={formatCurrency(revenueToday)}
          subtitle="Vendas do dia"
          icon={<DollarSign size={20} />}
          iconBg="bg-emerald-50 dark:bg-emerald-500/15"
          iconColor="text-emerald-600 dark:text-emerald-400"
        />
        <KpiCard
          title="Faturamento Mês"
          value={formatCurrency(revenueMonth)}
          subtitle="Acumulado mensal"
          icon={<TrendingUp size={20} />}
          iconBg="bg-violet-50 dark:bg-violet-500/15"
          iconColor="text-violet-600 dark:text-violet-400"
        />
        <KpiCard
          title="Total de Clientes"
          value={totalClients.toString()}
          subtitle="Clientes cadastrados"
          icon={<Users size={20} />}
          iconBg="bg-amber-50 dark:bg-amber-500/15"
          iconColor="text-amber-600 dark:text-amber-400"
        />
      </div>

      {/* ── CARDS MENORES: Produtos, Vendas Totais, Estoque Baixo ── */}
      <div className="grid grid-cols-3 gap-3 lg:gap-5">
        <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md p-4 lg:p-5 rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-blue-50 dark:bg-blue-500/15 rounded-lg">
              <Package size={16} className="text-blue-600 dark:text-blue-400" />
            </div>
            <span className="text-[10px] lg:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Produtos
            </span>
          </div>
          <p className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight tabular-nums">
            {totalProducts}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md p-4 lg:p-5 rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-sm">
          <div className="flex items-center gap-2 mb-2">
            <div className="p-1.5 bg-emerald-50 dark:bg-emerald-500/15 rounded-lg">
              <ArrowUpRight size={16} className="text-emerald-600 dark:text-emerald-400" />
            </div>
            <span className="text-[10px] lg:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Vendas Total
            </span>
          </div>
          <p className="text-2xl lg:text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight tabular-nums">
            {totalOrders}
          </p>
        </div>

        <div
          className={`p-4 lg:p-5 rounded-xl border shadow-sm ${
            lowStockCount > 0
              ? "bg-red-50 dark:bg-red-500/10 border-red-200 dark:border-red-500/30"
              : "bg-white dark:bg-slate-900/70 dark:backdrop-blur-md border-[#E2E8F0] dark:border-white/10"
          }`}
        >
          <div className="flex items-center gap-2 mb-2">
            <div
              className={`p-1.5 rounded-lg ${
                lowStockCount > 0
                  ? "bg-red-500 text-white"
                  : "bg-slate-100 dark:bg-white/10 text-slate-400"
              }`}
            >
              <AlertCircle size={16} />
            </div>
            <span className="text-[10px] lg:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Estoque Baixo
            </span>
          </div>
          <p
            className={`text-2xl lg:text-3xl font-extrabold tracking-tight tabular-nums ${
              lowStockCount > 0 ? "text-red-600 dark:text-red-400" : "text-[#0F172A] dark:text-white"
            }`}
          >
            {lowStockCount}
          </p>
          {lowStockCount > 0 && (
            <Link
              href="/admin/produtos"
              className="text-[10px] font-bold text-red-700 dark:text-red-300 hover:underline mt-1 flex items-center gap-1"
            >
              Ver alertas <ArrowUpRight size={10} />
            </Link>
          )}
        </div>
      </div>

      {/* ── ÚLTIMOS PEDIDOS ── */}
      <div>
        <div className="flex items-center justify-between mb-4 px-1">
          <h2 className="text-base lg:text-lg font-bold text-[#0F172A] dark:text-slate-100 tracking-tight flex items-center gap-2">
            <Clock size={18} className="text-slate-400" />
            Últimos Pedidos
          </h2>
          <Link
            href="/admin/pedidos"
            className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
          >
            Ver todos
          </Link>
        </div>

        <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-sm overflow-hidden">
          {recentOrders.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-emerald-50 dark:bg-emerald-500/15 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Sparkles size={24} className="text-emerald-500" />
              </div>
              <p className="text-sm font-bold text-slate-500 dark:text-slate-300">
                Nenhum pedido ainda.
              </p>
              <p className="text-xs mt-1 text-slate-400">
                As vendas aparecerão aqui após o primeiro pedido.
              </p>
              <Link
                href="/admin/pedidos"
                className="mt-4 inline-flex items-center gap-2 text-xs font-bold bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 text-white px-5 py-2.5 rounded-lg hover:brightness-110 transition-all duration-200 shadow-sm shadow-violet-500/20"
              >
                Lançar Primeira Venda
              </Link>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <table className="hidden md:table w-full text-left">
                <thead className="bg-[#F8FAFC] dark:bg-white/5 border-b border-[#E2E8F0] dark:border-white/10 text-[10px] uppercase font-bold text-slate-400 tracking-widest">
                  <tr>
                    <th className="px-5 py-3">Pedido</th>
                    <th className="px-5 py-3">Cliente</th>
                    <th className="px-5 py-3 text-center">Status</th>
                    <th className="px-5 py-3 text-right">Valor</th>
                    <th className="px-5 py-3 text-right">Hora</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-white/10">
                  {recentOrders.map((o) => {
                    const st = statusLabel(o.status);
                    const isPending =
                      o.status === "PENDING" || o.status === "RECEIVED";
                    return (
                      <tr
                        key={o.id}
                        className={`transition-colors ${
                          isPending
                            ? "bg-amber-50/40 dark:bg-amber-500/10 animate-pulse"
                            : "hover:bg-[#F8FAFC] dark:hover:bg-white/5"
                        }`}
                      >
                        <td className="px-5 py-3">
                          <Link
                            href={`/recibo/${o.id}`}
                            className="font-mono text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline"
                          >
                            #{o.shortCode}
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-sm font-medium text-[#0F172A] dark:text-slate-100 truncate max-w-[160px]">
                          {o.userName}
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg ${st.cls}`}
                          >
                            {st.label}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right text-sm font-bold text-[#0F172A] dark:text-white tabular-nums">
                          {formatCurrency(o.totalAmount)}
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-slate-400 tabular-nums">
                          {new Date(o.createdAt).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-[#E2E8F0] dark:divide-white/10">
                {recentOrders.map((o) => {
                  const st = statusLabel(o.status);
                  const isPending =
                    o.status === "PENDING" || o.status === "RECEIVED";
                  return (
                    <Link
                      key={o.id}
                      href={`/recibo/${o.id}`}
                      className={`block p-4 transition ${
                        isPending ? "bg-amber-50/40 dark:bg-amber-500/10 animate-pulse" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-violet-600 dark:text-violet-400">
                              #{o.shortCode}
                            </span>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-lg ${st.cls}`}
                            >
                              {st.label}
                            </span>
                          </div>
                          <p className="text-sm font-medium text-[#0F172A] dark:text-slate-100 truncate mt-0.5">
                            {o.userName}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-[#0F172A] dark:text-white tabular-nums">
                            {formatCurrency(o.totalAmount)}
                          </p>
                          <p className="text-[10px] text-slate-400 tabular-nums">
                            {new Date(o.createdAt).toLocaleTimeString("pt-BR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── KPI Card Component ──
function KpiCard({
  title,
  value,
  subtitle,
  icon,
  iconBg,
  iconColor,
  highlight,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`bg-white dark:bg-slate-900/70 dark:backdrop-blur-md p-4 lg:p-6 rounded-xl border shadow-sm hover:shadow-md transition-all duration-200 ${
        highlight
          ? "border-violet-400/50 ring-2 ring-violet-500/15"
          : "border-[#E2E8F0] dark:border-white/10"
      }`}
    >
      <div className={`p-2 ${iconBg} rounded-lg w-fit mb-2.5 lg:mb-3 ${iconColor}`}>
        {icon}
      </div>
      <h3 className="text-[10px] lg:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        {title}
      </h3>
      <p className="text-xl lg:text-2xl font-extrabold text-[#0F172A] dark:text-white tracking-tight tabular-nums my-0.5">
        {value}
      </p>
      <p className="text-[10px] lg:text-xs text-slate-400 font-medium hidden sm:block">
        {subtitle}
      </p>
    </div>
  );
}

