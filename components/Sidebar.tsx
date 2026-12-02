"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Package,
  ShoppingCart,
  Calendar,
  Users,
  Settings,
  Menu,
  X,
  PlusCircle,
  Building2,
  Wallet,
  Star,
  UsersRound,
  ExternalLink,
} from "lucide-react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { VitriniaLogo } from "@/components/common/VitriniaLogo";
import { ThemeToggle } from "@/components/common/ThemeToggle";

const menuItems = [
  { name: "Dashboard", href: "/admin", icon: BarChart3 },
  { name: "Estoque", href: "/admin/produtos", icon: Package },
  { name: "Pedidos", href: "/admin/pedidos", icon: ShoppingCart },
  { name: "Agenda", href: "/admin/agenda", icon: Calendar },
  { name: "Financeiro", href: "/admin/financeiro", icon: Wallet },
  { name: "Equipe", href: "/admin/equipe", icon: UsersRound },
  { name: "Clientes", href: "/admin/clientes", icon: Users },
  { name: "Avaliações", href: "/admin/avaliacoes", icon: Star },
  { name: "Empresa", href: "/admin/empresa", icon: Building2 },
  { name: "Configurações", href: "/admin/config", icon: Settings },
];

interface SidebarProps {
  tenantSlug?: string;
  storeName?: string;
}

export function Sidebar({ tenantSlug, storeName }: SidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      {/* Header Mobile Fixo */}
      <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white/90 dark:bg-[#0B1120]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-white/10">
        <div className="flex items-center justify-between px-4 h-14">
          <Link href="/admin" className="hover:opacity-90 transition-opacity">
            <VitriniaLogo size="sm" priority />
          </Link>

          <div className="flex items-center gap-2">
            {tenantSlug && (
              <a
                href={`/loja/${tenantSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#F8FAFC] dark:bg-white/5 text-violet-700 dark:text-violet-300 hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg text-xs font-semibold transition-all duration-200 border border-[#E2E8F0] dark:border-white/10"
                title="Ver Minha Loja"
              >
                <ExternalLink size={13} />
                <span className="text-[11px]">Ver Loja</span>
              </a>
            )}
            <ThemeToggle className="w-8 h-8" />
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 rounded-lg transition-all duration-200 active:scale-95"
              aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
            >
              {isOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      {/* Sidebar Overlay (Mobile) */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Principal */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-72 bg-white dark:bg-slate-900/75 dark:backdrop-blur-md border-r border-[#E2E8F0] dark:border-white/10 transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex flex-col h-full p-5 pt-20 lg:pt-5">
          {/* Logo Desktop + ThemeToggle */}
          <div className="mb-4 hidden lg:block">
            <div className="flex items-center justify-between gap-2">
              <Link href="/admin" className="hover:opacity-90 transition-opacity">
                <VitriniaLogo size="md" priority />
              </Link>
              <ThemeToggle />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium mt-1.5">
              Gestão para Pequenos Negócios
            </p>
          </div>

          {/* Botão Secundário: Ver Minha Loja (Desktop) */}
          {tenantSlug && (
            <div className="mb-5 hidden lg:block">
              <a
                href={`/loja/${tenantSlug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between w-full px-3 py-2 bg-[#F8FAFC] dark:bg-white/5 hover:bg-violet-50 dark:hover:bg-violet-500/10 text-slate-700 dark:text-slate-200 hover:text-violet-700 dark:hover:text-violet-300 rounded-lg text-xs font-semibold transition-all duration-200 border border-[#E2E8F0] dark:border-white/10 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
                title="Abrir vitrine da loja em nova aba"
              >
                <span className="flex items-center gap-2 truncate">
                  <ExternalLink
                    size={14}
                    className="text-violet-600 dark:text-violet-400 group-hover:scale-110 transition-transform shrink-0"
                  />
                  <span className="truncate">{storeName || "Ver Minha Loja"}</span>
                </span>
                <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-white dark:bg-white/5 px-1.5 py-0.5 rounded border border-slate-200 dark:border-white/10 shrink-0">
                  /loja
                </span>
              </a>
            </div>
          )}

          <nav className="flex-1 space-y-1 overflow-y-auto pr-1 pb-4 -mr-1">
            {menuItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (pathname.startsWith(item.href) && item.href !== "/admin");
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border",
                    isActive
                      ? "bg-violet-50 dark:bg-violet-500/15 text-[#7C3AED] dark:text-violet-300 border-violet-200/80 dark:border-violet-400/20 font-semibold shadow-2xs"
                      : "border-transparent text-slate-600 dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-white/5 hover:text-[#0F172A] dark:hover:text-slate-100"
                  )}
                >
                  <item.icon
                    size={18}
                    className={cn(
                      isActive
                        ? "text-[#7C3AED] dark:text-violet-400"
                        : "text-slate-400 dark:text-slate-500"
                    )}
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto pt-4 border-t border-[#E2E8F0] dark:border-white/10">
            <Link
              href="/admin/produtos/novo"
              onClick={() => setIsOpen(false)}
              className="flex items-center justify-center gap-2 w-full bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white py-2.5 px-4 rounded-lg text-sm font-bold shadow-sm shadow-violet-500/20 transition-all duration-200 active:scale-[0.98]"
            >
              <PlusCircle size={18} />
              Novo Produto
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
}
