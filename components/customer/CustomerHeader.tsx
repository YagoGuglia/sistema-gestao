"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { LogOut, User, Store } from "lucide-react";
import { useState } from "react";
import { VitriniaLogo } from "@/components/common/VitriniaLogo";

interface CustomerHeaderProps {
  userName: string;
  userEmail: string;
  hasTenant?: boolean;
}

export function CustomerHeader({ userName, userEmail, hasTenant }: CustomerHeaderProps) {
  const [loggingOut, setLoggingOut] = useState(false);
  const supabase = createClient();

  const handleLogout = async () => {
    setLoggingOut(true);
    await supabase.auth.signOut();
    window.location.href = "/login";
  };

  const firstName = userName ? userName.split(" ")[0] : "Cliente";

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0F172A]/95 backdrop-blur-md border-b border-slate-200/80 dark:border-white/10 shadow-2xs">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        {/* Logo Vitrinia */}
        <Link href="/" className="flex items-center gap-2.5 hover:opacity-85 transition-opacity">
          <VitriniaLogo size="sm" />
          <span className="hidden sm:inline-block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-lg border border-slate-200/70 dark:border-white/10">
            Portal do Cliente
          </span>
        </Link>

        {/* Ações do Usuário */}
        <div className="flex items-center gap-3">
          {hasTenant && (
            <Link
              href="/admin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-500/20 rounded-lg text-xs font-bold transition-colors border border-violet-200/70 dark:border-violet-500/20"
            >
              <Store size={14} />
              <span>Painel do Lojista</span>
            </Link>
          )}

          <div className="flex items-center gap-2 pl-2.5 border-l border-slate-200/80 dark:border-white/10">
            <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300 flex items-center justify-center font-bold text-xs">
              <User size={15} />
            </div>
            <div className="hidden md:block text-left">
              <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">Olá, {firstName}</p>
              <p className="text-[10px] text-slate-400 dark:text-slate-400 font-mono truncate max-w-[140px]">{userEmail}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            disabled={loggingOut}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-red-600 dark:text-red-400 hover:text-red-700 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 rounded-lg transition-all duration-200 border border-red-200/70 dark:border-red-500/20 active:scale-[0.98] disabled:opacity-50"
            title="Sair da conta"
          >
            <LogOut size={14} />
            <span className="hidden sm:inline">{loggingOut ? "Saindo..." : "Sair"}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

