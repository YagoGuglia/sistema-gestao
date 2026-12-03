"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import {
  Home,
  Search,
  ShoppingBag,
  Receipt,
  User,
  MapPin,
  Package,
  LogOut,
} from "lucide-react";
import { useCart } from "./CartContext";
import { useCustomerAuth } from "./CustomerAuthContext";

interface StoreFloatingNavProps {
  slug: string;
  primaryColor: string;
  isSearchOpen: boolean;
  onToggleSearch: () => void;
  onResetHome: () => void;
}

export function StoreFloatingNav({
  slug,
  primaryColor,
  isSearchOpen,
  onToggleSearch,
  onResetHome,
}: StoreFloatingNavProps) {
  const { cartCount, openCart } = useCart();
  const {
    customer,
    isLoggedIn,
    openLoginModal,
    openOrdersModal,
    logout,
  } = useCustomerAuth();

  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showAccountMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowAccountMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showAccountMenu]);

  const handleHomeClick = () => {
    setShowAccountMenu(false);
    onResetHome();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOrdersClick = () => {
    setShowAccountMenu(false);
    if (isLoggedIn) {
      openOrdersModal();
    } else {
      openLoginModal(() => openOrdersModal());
    }
  };

  const handleAccountClick = () => {
    if (!isLoggedIn) {
      openLoginModal();
    } else {
      setShowAccountMenu((v) => !v);
    }
  };

  const initials = customer?.name
    ? customer.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "C";

  return (
    <div
      ref={menuRef}
      className="fixed bottom-4 inset-x-4 max-w-md mx-auto z-40"
    >
      {/* Popover da Conta (quando logado) */}
      {showAccountMenu && isLoggedIn && customer && (
        <div className="mb-3 ml-auto w-60 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-slate-200/80 p-2 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <div className="px-3 py-2 border-b border-slate-100 mb-1">
            <p className="text-xs font-black text-slate-900 truncate">
              {customer.name}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {customer.email || customer.phone}
            </p>
          </div>

          <Link
            href={`/loja/${slug}/perfil`}
            onClick={() => setShowAccountMenu(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <MapPin className="w-4 h-4 text-slate-500" />
            <span>Meus Endereços</span>
          </Link>

          <Link
            href="/meus-pedidos"
            onClick={() => setShowAccountMenu(false)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Package className="w-4 h-4 text-slate-500" />
            <span>Todos os Meus Pedidos</span>
          </Link>

          <button
            type="button"
            onClick={async () => {
              setShowAccountMenu(false);
              await logout();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 transition-colors mt-0.5"
          >
            <LogOut className="w-4 h-4" />
            <span>Sair</span>
          </button>
        </div>
      )}

      {/* Barra Flutuante Moderna */}
      <nav
        aria-label="Menu principal da loja"
        className="bg-white/95 backdrop-blur-md shadow-lg border border-slate-200/80 rounded-xl h-14 px-2 grid grid-cols-5 items-center"
      >
        {/* 1. Início */}
        <button
          type="button"
          onClick={handleHomeClick}
          className="flex flex-col items-center justify-center gap-0.5 text-slate-600 hover:text-slate-900 transition-colors h-full"
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-bold">Início</span>
        </button>

        {/* 2. Busca */}
        <button
          type="button"
          onClick={() => {
            setShowAccountMenu(false);
            onToggleSearch();
          }}
          className="flex flex-col items-center justify-center gap-0.5 transition-colors h-full"
          style={{ color: isSearchOpen ? primaryColor : "#475569" }}
        >
          <Search className="w-5 h-5" />
          <span className="text-[10px] font-bold">Busca</span>
        </button>

        {/* 3. Botão Central Destacado: Sacola */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => {
              setShowAccountMenu(false);
              openCart();
            }}
            aria-label="Abrir sacola"
            className="w-13 h-13 -mt-4 rounded-xl shadow-md flex items-center justify-center relative text-white hover:brightness-105 active:scale-[0.98] transition-all duration-200"
            style={{ backgroundColor: primaryColor || "#6D28D9", color: "#FFFFFF" }}
          >
            <ShoppingBag
              className="w-6 h-6 text-white opacity-100 relative z-10"
              strokeWidth={2.5}
            />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 z-20 min-w-[20px] h-5 px-1 rounded-lg bg-slate-900 text-white text-[10px] font-black tabular-nums flex items-center justify-center border-2 border-white shadow-xs">
                {cartCount}
              </span>
            )}
          </button>
        </div>

        {/* 4. Pedidos */}
        <button
          type="button"
          onClick={handleOrdersClick}
          className="flex flex-col items-center justify-center gap-0.5 text-slate-600 hover:text-slate-900 transition-colors h-full"
        >
          <Receipt className="w-5 h-5" />
          <span className="text-[10px] font-bold">Pedidos</span>
        </button>

        {/* 5. Conta / Entrar */}
        <button
          type="button"
          onClick={handleAccountClick}
          className="flex flex-col items-center justify-center gap-0.5 text-slate-600 hover:text-slate-900 transition-colors h-full"
        >
          {isLoggedIn && customer ? (
            <>
              {customer.avatarUrl ? (
                <img
                  src={customer.avatarUrl}
                  alt={customer.name}
                  className="w-6 h-6 rounded-lg object-cover border border-slate-200"
                />
              ) : (
                <div
                  className="w-6 h-6 rounded-lg text-white text-[10px] font-black flex items-center justify-center"
                  style={{ backgroundColor: primaryColor }}
                >
                  {initials}
                </div>
              )}
              <span className="text-[10px] font-bold">Conta</span>
            </>
          ) : (
            <>
              <User className="w-5 h-5" />
              <span className="text-[10px] font-bold">Entrar</span>
            </>
          )}
        </button>
      </nav>
    </div>
  );
}
