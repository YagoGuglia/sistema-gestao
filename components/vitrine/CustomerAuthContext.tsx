"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import {
  syncGoogleCustomerSession,
  CustomerData,
} from "@/app/actions/customer-auth-actions";
import { createClient } from "@/lib/supabase/client";

interface CustomerAuthContextType {
  customer: CustomerData | null;
  isLoggedIn: boolean;
  isLoading: boolean;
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

  const refreshSession = useCallback(async () => {
    try {
      // Remove qualquer cache legado de sessão em localStorage
      try {
        localStorage.removeItem(`vitrinia_customer_${slug}`);
      } catch {}

      const { customer: authCustomer } = await syncGoogleCustomerSession();
      setCustomer(authCustomer ?? null);
    } catch (e) {
      console.error("Erro ao validar sessão do cliente:", e);
      setCustomer(null);
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    refreshSession();

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setCustomer(null);
      } else if (event === "SIGNED_IN" || event === "TOKEN_REFRESHED") {
        refreshSession();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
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

  const logout = async () => {
    setCustomer(null);
    try {
      localStorage.removeItem(`vitrinia_customer_${slug}`);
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

  const openOrdersModal = () => {
    if (!customer) {
      openLoginModal(() => setIsOrdersModalOpen(true));
      return;
    }
    setIsOrdersModalOpen(true);
  };
  const closeOrdersModal = () => setIsOrdersModalOpen(false);

  useEffect(() => {
    if (customer && pendingCallback) {
      pendingCallback();
      setPendingCallback(null);
    }
  }, [customer, pendingCallback]);

  return (
    <CustomerAuthContext.Provider
      value={{
        customer,
        isLoggedIn: !!customer,
        isLoading,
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
