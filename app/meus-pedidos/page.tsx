import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { CustomerHeader } from "@/components/customer/CustomerHeader";
import { getBrandContrastColor, resolveBrandColor } from "@/lib/utils";
import { 
  Store, 
  ShoppingBag, 
  Calendar, 
  ExternalLink, 
  Clock, 
  Receipt, 
  ChevronRight,
  PackageCheck,
  Building2,
  AlertCircle
} from "lucide-react";

export const metadata = {
  title: "Meus Pedidos & Lojas | Vitrinia",
  description: "Acompanhe seus pedidos, agendamentos e acesse as lojas que você frequenta na Vitrinia.",
};

const ORDER_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  PENDING: { label: "Aguardando Confirmação", color: "bg-amber-50 text-amber-700 border-amber-200" },
  CONFIRMED: { label: "Confirmado", color: "bg-blue-50 text-blue-700 border-blue-200" },
  PREPARING: { label: "Em Preparo", color: "bg-purple-50 text-purple-700 border-purple-200" },
  READY_FOR_PICKUP: { label: "Pronto para Retirada", color: "bg-orange-50 text-orange-700 border-orange-200" },
  IN_TRANSIT: { label: "Em Entrega", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  COMPLETED: { label: "Concluído", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  CANCELED: { label: "Cancelado", color: "bg-red-50 text-red-700 border-red-200" },
  REFUNDED: { label: "Reembolsado", color: "bg-gray-100 text-gray-700 border-gray-200" },
};

const APPOINTMENT_STATUS_LABELS: Record<string, { label: string; color: string }> = {
  SCHEDULED: { label: "Agendado", color: "bg-blue-50 text-blue-700 border-blue-200" },
  CONFIRMED: { label: "Confirmado", color: "bg-purple-50 text-purple-700 border-purple-200" },
  IN_PROGRESS: { label: "Em Atendimento", color: "bg-amber-50 text-amber-700 border-amber-200" },
  COMPLETED: { label: "Realizado", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  CANCELED: { label: "Cancelado", color: "bg-red-50 text-red-700 border-red-200" },
};

export default async function CustomerPortalPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect("/login?next=/meus-pedidos");
  }

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email },
    include: {
      orders: {
        orderBy: { createdAt: "desc" },
        include: {
          tenant: {
            select: {
              id: true,
              name: true,
              slug: true,
              settings: {
                select: {
                  companyName: true,
                  logoUrl: true,
                  companyLogoUrl: true,
                  primaryColor: true,
                },
              },
            },
          },
          items: {
            include: {
              product: {
                select: { name: true, image: true },
              },
            },
          },
        },
      },
      appointments: {
        orderBy: { startTime: "desc" },
        include: {
          tenant: {
            select: {
              id: true,
              name: true,
              slug: true,
              settings: {
                select: {
                  companyName: true,
                  logoUrl: true,
                  companyLogoUrl: true,
                  primaryColor: true,
                },
              },
            },
          },
          staff: {
            select: { name: true },
          },
        },
      },
    },
  });

  if (!dbUser) {
    redirect("/login");
  }

  const orders = dbUser.orders || [];
  const appointments = dbUser.appointments || [];

  // Mapeamento e agregação das Lojas que o usuário acompanha
  interface StoreInfo {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    primaryColor: string;
    totalOrders: number;
    totalAppointments: number;
    lastInteraction: Date;
  }

  const storesMap = new Map<string, StoreInfo>();

  orders.forEach((order) => {
    if (!order.tenant) return;
    const tId = order.tenant.id;
    const current = storesMap.get(tId);
    const logo = order.tenant.settings?.logoUrl || order.tenant.settings?.companyLogoUrl || null;
    const name = order.tenant.settings?.companyName || order.tenant.name;
    const primaryColor = order.tenant.settings?.primaryColor || "#7C3AED";

    if (!current) {
      storesMap.set(tId, {
        id: tId,
        name,
        slug: order.tenant.slug,
        logoUrl: logo,
        primaryColor,
        totalOrders: 1,
        totalAppointments: 0,
        lastInteraction: order.createdAt,
      });
    } else {
      current.totalOrders += 1;
      if (order.createdAt > current.lastInteraction) {
        current.lastInteraction = order.createdAt;
      }
    }
  });

  appointments.forEach((app) => {
    if (!app.tenant) return;
    const tId = app.tenant.id;
    const current = storesMap.get(tId);
    const logo = app.tenant.settings?.logoUrl || app.tenant.settings?.companyLogoUrl || null;
    const name = app.tenant.settings?.companyName || app.tenant.name;
    const primaryColor = app.tenant.settings?.primaryColor || "#7C3AED";

    if (!current) {
      storesMap.set(tId, {
        id: tId,
        name,
        slug: app.tenant.slug,
        logoUrl: logo,
        primaryColor,
        totalOrders: 0,
        totalAppointments: 1,
        lastInteraction: app.startTime,
      });
    } else {
      current.totalAppointments += 1;
      if (app.startTime > current.lastInteraction) {
        current.lastInteraction = app.startTime;
      }
    }
  });

  const stores = Array.from(storesMap.values()).sort(
    (a, b) => b.lastInteraction.getTime() - a.lastInteraction.getTime()
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] flex flex-col font-sans">
      <CustomerHeader
        userName={dbUser.name}
        userEmail={dbUser.email || ""}
        hasTenant={Boolean(dbUser.tenantId || dbUser.role === "TENANT")}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Banner de Boas-vindas */}
        <section className="bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-xl p-6 sm:p-8 text-white shadow-sm shadow-violet-500/20 relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="text-xs font-bold uppercase tracking-widest bg-white/20 px-3 py-1 rounded-lg backdrop-blur-md">
              Área do Cliente
            </span>
            <h1 className="text-2xl sm:text-3xl font-black mt-3 tracking-tight">
              Acompanhe suas compras e agendamentos
            </h1>
            <p className="text-sm text-purple-100 mt-2 font-medium">
              Aqui você encontra os links diretos para as lojas que você já comprou e o histórico completo de pedidos.
            </p>
          </div>
          <div className="absolute right-4 bottom-[-20px] opacity-10 hidden sm:block pointer-events-none">
            <ShoppingBag size={200} />
          </div>
        </section>

        {/* ── SESSÃO 1: LOJAS QUE VOCÊ ACOMPANHA ── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <Building2 size={18} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Lojas que você acompanha</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Acesse com um clique as vitrines onde você já fez pedidos</p>
              </div>
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-white/10 px-2.5 py-1 rounded-lg tabular-nums">
              {stores.length} {stores.length === 1 ? "loja" : "lojas"}
            </span>
          </div>

          {stores.length === 0 ? (
            <div className="bg-white dark:bg-[#0F172A] rounded-xl p-8 border border-slate-200/80 dark:border-white/10 text-center shadow-xs">
              <Store className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Nenhuma loja visitada ainda</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-md mx-auto">
                Quando você realizar um pedido ou agendamento em qualquer loja da plataforma, ela aparecerá aqui para fácil acesso.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {stores.map((store) => {
                const brandColor = resolveBrandColor(store.primaryColor);
                const brandContrast = getBrandContrastColor(brandColor);

                return (
                <div
                  key={store.id}
                  className="bg-white dark:bg-[#0F172A] rounded-xl p-5 border border-slate-200/80 dark:border-white/10 shadow-xs hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col justify-between gap-4 group"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-14 h-14 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                      {store.logoUrl ? (
                        <img
                          src={store.logoUrl}
                          alt={store.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Store className="w-6 h-6" style={{ color: brandColor }} />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold tracking-tight text-slate-900 dark:text-white text-sm truncate transition-colors">
                        {store.name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-400 truncate">/loja/{store.slug}</p>
                      <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500 font-medium tabular-nums">
                        {store.totalOrders > 0 && (
                          <span className="bg-violet-50 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-lg font-bold">
                            {store.totalOrders} {store.totalOrders === 1 ? "pedido" : "pedidos"}
                          </span>
                        )}
                        {store.totalAppointments > 0 && (
                          <span className="bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-lg font-bold">
                            {store.totalAppointments} {store.totalAppointments === 1 ? "agendamento" : "agendamentos"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/loja/${store.slug}`}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg text-xs font-bold transition-all duration-200 hover:brightness-110 active:scale-[0.98] shadow-xs"
                    style={{ backgroundColor: brandColor, color: brandContrast }}
                  >
                    <span>Acessar Loja</span>
                    <ExternalLink size={13} />
                  </Link>
                </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── SESSÃO 2: HISTÓRICO GERAL DE PEDIDOS ── */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <ShoppingBag size={18} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Histórico Geral de Pedidos</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Acompanhe o status e recibos de todas as suas compras</p>
              </div>
            </div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-white/10 px-2.5 py-1 rounded-lg tabular-nums">
              {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="bg-white dark:bg-[#0F172A] rounded-xl p-8 border border-slate-200/80 dark:border-white/10 text-center shadow-xs">
              <ShoppingBag className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">Nenhum pedido realizado ainda</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-md mx-auto">
                Assim que você concluir uma compra em qualquer vitrine Vitrinia, o status em tempo real aparecerá aqui.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const storeName = order.tenant?.settings?.companyName || order.tenant?.name || "Loja";
                const storeSlug = order.tenant?.slug;
                const brandColor = resolveBrandColor(order.tenant?.settings?.primaryColor);
                const statusInfo = ORDER_STATUS_LABELS[order.status] || {
                  label: order.status,
                  color: "bg-slate-100 text-slate-700 border-slate-200",
                };
                const formattedDate = new Date(order.createdAt).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div
                    key={order.id}
                    className="bg-white dark:bg-[#0F172A] rounded-xl p-4 sm:p-5 border border-slate-200/80 dark:border-white/10 shadow-xs hover:shadow-md transition-all duration-200 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-white/10 pb-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 tabular-nums"
                          style={{ backgroundColor: `${brandColor}18`, color: brandColor }}
                        >
                          #{order.id.slice(0, 6).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{storeName}</span>
                            {storeSlug && (
                              <Link
                                href={`/loja/${storeSlug}`}
                                className="hover:underline inline-flex items-center gap-0.5"
                                style={{ color: brandColor }}
                                title="Ir para a loja"
                              >
                                <ExternalLink size={11} />
                              </Link>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 tabular-nums">
                            <Clock size={11} />
                            {formattedDate} · {order.orderType === "DELIVERY" ? "Entrega" : "Retirada"}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-start sm:self-center">
                        <span className={`text-xs font-bold px-3 py-1 rounded-lg border ${statusInfo.color}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>

                    {/* Resumo de itens */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <div className="text-xs text-slate-600 dark:text-slate-300 space-y-0.5 max-w-xl">
                        {order.items.slice(0, 3).map((item, idx) => (
                          <p key={idx} className="truncate">
                            <span className="font-bold text-slate-800 dark:text-white tabular-nums">{item.quantity}x</span> {item.product?.name || "Item"}
                          </p>
                        ))}
                        {order.items.length > 3 && (
                          <p className="text-[11px] text-slate-400 tabular-nums">
                            + {order.items.length - 3} outros itens...
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t border-slate-100 dark:border-white/10 sm:border-t-0 pt-2 sm:pt-0">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-bold">
                            Total
                          </span>
                          <span className="text-base font-black text-slate-900 dark:text-white tabular-nums">
                            R$ {order.totalAmount.toFixed(2).replace(".", ",")}
                          </span>
                        </div>

                        <Link
                          href={`/recibo/${order.id}`}
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-bold transition-all duration-200 active:scale-[0.98]"
                          title="Ver recibo do pedido"
                        >
                          <Receipt size={14} />
                          <span>Recibo</span>
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ── SESSÃO 3: AGENDAMENTOS (SE HOUVER) ── */}
        {appointments.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                  <Calendar size={18} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Meus Agendamentos de Serviços</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Histórico de horários e atendimentos agendados</p>
                </div>
              </div>
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-200/70 dark:bg-white/10 px-2.5 py-1 rounded-lg tabular-nums">
                {appointments.length}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {appointments.map((app) => {
                const storeName = app.tenant?.settings?.companyName || app.tenant?.name || "Loja";
                const statusInfo = APPOINTMENT_STATUS_LABELS[app.status] || {
                  label: app.status,
                  color: "bg-slate-100 text-slate-700 border-slate-200",
                };
                const formattedDate = new Date(app.startTime).toLocaleDateString("pt-BR", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <div
                    key={app.id}
                    className="bg-white dark:bg-[#0F172A] rounded-xl p-4 border border-slate-200/80 dark:border-white/10 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{storeName}</span>
                        {app.tenant?.slug && (
                          <Link href={`/loja/${app.tenant.slug}`} className="text-violet-600 dark:text-violet-400">
                            <ExternalLink size={12} />
                          </Link>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 tabular-nums">
                        <Clock size={12} />
                        {formattedDate}
                        {app.staff?.name && ` · Profissional: ${app.staff.name}`}
                      </p>
                    </div>

                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0 ${statusInfo.color}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
