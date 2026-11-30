"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  customerLoginOrRegister,
  syncGoogleCustomerSession,
  CustomerData,
} from "@/app/actions/customer-auth-actions";
import { createClient } from "@/lib/supabase/client";

interface CustomerAuthContextType {
  customer: CustomerData | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  login: (data: {
    phone: string;
    name?: string;
    address?: string;
    neighborhood?: string;
    city?: string;
  }) => Promise<{ success?: boolean; needName?: boolean; error?: string; message?: string }>;
  loginWithGoogle: () => Promise<void>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
  isLoginModalOpen: boolean;
  openLoginModal: (onSuccessCallback?: () => void) => void;
  closeLoginModal: () => void;
  isOrdersModalOpen: boolean;
  openOrdersModal: () => void;
  closeOrdersModal: () => void;
  storeSlug: string;
}

const CustomerAuthContext = createContext<CustomerAuthContextType | undefined>(undefined);

export function CustomerAuthProvider({
  children,
  slug,
}: {
  children: React.ReactNode;
  slug: string;
}) {
  const [customer, setCustomer] = useState<CustomerData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isOrdersModalOpen, setIsOrdersModalOpen] = useState(false);
  const [pendingCallback, setPendingCallback] = useState<(() => void) | null>(null);

  const storageKey = `vitrinia_customer_${slug}`;

  const refreshSession = useCallback(async () => {
    try {
      const { customer: googleCustomer } = await syncGoogleCustomerSession();
      if (googleCustomer) {
        setCustomer(googleCustomer);
        localStorage.setItem(storageKey, JSON.stringify(googleCustomer));
        return;
      }

      const stored = localStorage.getItem(storageKey);
      if (stored) {
        setCustomer(JSON.parse(stored));
      } else {
        setCustomer(null);
      }
    } catch (e) {
      console.error("Erro ao sincronizar sessão do cliente:", e);
    } finally {
      setIsLoading(false);
    }
  }, [storageKey]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const loginWithGoogle = async () => {
    const supabase = createClient();
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
      `/loja/${slug}`
    )}`;
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
      },
    });
  };

  const login = async (data: {
    phone: string;
    name?: string;
    address?: string;
    neighborhood?: string;
    city?: string;
  }) => {
    setIsLoading(true);
    try {
      const res = await customerLoginOrRegister({
        slug,
        phone: data.phone,
        name: data.name,
        address: data.address,
        neighborhood: data.neighborhood,
        city: data.city,
      });

      if (res.error) {
        setIsLoading(false);
        return { error: res.error };
      }

      if (res.needName) {
        setIsLoading(false);
        return { needName: true, message: res.message };
      }

      if (res.customer) {
        setCustomer(res.customer);
        localStorage.setItem(storageKey, JSON.stringify(res.customer));
        setIsLoading(false);
        setIsLoginModalOpen(false);

        if (pendingCallback) {
          pendingCallback();
          setPendingCallback(null);
        }

        return { success: true };
      }

      setIsLoading(false);
      return { error: "Não foi possível concluir o login." };
    } catch (err: any) {
      setIsLoading(false);
      return { error: err.message || "Erro inesperado." };
    }
  };

  const logout = async () => {
    setCustomer(null);
    try {
      localStorage.removeItem(storageKey);
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch (e) {
      console.error("Erro ao sair:", e);
    }
  };

  const openLoginModal = (onSuccessCallback?: () => void) => {
    if (onSuccessCallback) {
      setPendingCallback(() => onSuccessCallback);
    }
    setIsLoginModalOpen(true);
  };

  const closeLoginModal = () => {
    setIsLoginModalOpen(false);
    setPendingCallback(null);
  };

  const openOrdersModal = () => setIsOrdersModalOpen(true);
  const closeOrdersModal = () => setIsOrdersModalOpen(false);

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        isLoggedIn: !!customer,
        isLoading,
        login,
        loginWithGoogle,
        refreshSession,
        logout,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        isOrdersModalOpen,
        openOrdersModal,
        closeOrdersModal,
        storeSlug: slug,
      }}
    >
      {children}
    </CustomerAuthContext.Provider>
  );
}

export function useCustomerAuth() {
  const ctx = useContext(CustomerAuthContext);
  if (!ctx) {
    throw new Error("useCustomerAuth deve ser utilizado dentro de CustomerAuthProvider");
  }
  return ctx;
}
