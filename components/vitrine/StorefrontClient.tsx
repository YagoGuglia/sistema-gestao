"use client";

import { useState, useRef, useEffect } from "react";
import { ProductCard } from "./ProductCard";
import {
  ProductDetailModal,
  StoreProductItem,
  StoreStaffOption,
} from "./ProductDetailModal";
import { StoreFloatingNav } from "./StoreFloatingNav";
import { CartDrawer } from "./CartDrawer";
import { MessageCircle, Search, X, CheckCircle2 } from "lucide-react";
import { useCart } from "./CartContext";
import { useParams } from "next/navigation";
import { createWhatsAppLink } from "@/lib/whatsapp";
import { resolveBrandColor } from "@/lib/utils";

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  user: { name: string };
  createdAt: Date;
}

export function StorefrontClient({
  products,
  settings,
  slug: propSlug,
  staff = [],
  reviews,
}: {
  products: StoreProductItem[];
  settings?: any;
  tenantId: string;
  slug?: string;
  staff?: StoreStaffOption[];
  reviews?: Review[];
}) {
  const { addToCart, openCart } = useCart();
  const params = useParams();
  const slug = propSlug || String(params?.slug || "");
  const primaryColor = resolveBrandColor(settings?.primaryColor);

  const [selectedProduct, setSelectedProduct] = useState<StoreProductItem | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(null), 2800);
  };

  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [isSearchOpen]);

  const handleQuickAdd = (product: StoreProductItem) => {
    if (product.isService) {
      setSelectedProduct(product);
      return;
    }
    addToCart(product);
    showToast("Adicionado à sacola!");
  };

  const handleModalAdd = (item: any) => {
    addToCart(item);
    showToast(
      item.isService ? "Agendamento adicionado à sacola!" : "Adicionado à sacola!"
    );
  };

  const businessType = settings?.businessType || "BOTH";
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesSearch = (p: StoreProductItem) => {
    if (!normalizedQuery) return true;
    return (
      p.name.toLowerCase().includes(normalizedQuery) ||
      (p.description || "").toLowerCase().includes(normalizedQuery)
    );
  };

  const physicalProducts = products.filter((p) => !p.isService && matchesSearch(p));
  const services = products.filter((p) => p.isService && matchesSearch(p));

  return (
    <div className="px-4 mt-6 pb-24 max-w-3xl mx-auto space-y-8">
      {/* Barra de Pesquisa Rápida */}
      {isSearchOpen && (
        <div className="sticky top-3 z-30 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="flex items-center gap-2 bg-white/95 backdrop-blur-md border border-slate-200/80 rounded-xl px-4 py-3 shadow-lg focus-within:ring-2 focus-within:ring-slate-400/30">
            <Search className="w-4 h-4 text-slate-400 shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar produtos ou serviços..."
              className="flex-1 text-sm bg-transparent outline-none text-slate-800 placeholder-slate-400 font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg transition-colors"
                aria-label="Limpar busca"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setIsSearchOpen(false);
                setSearchQuery("");
              }}
              className="text-xs font-bold text-slate-600 hover:text-slate-900 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* BANNER DE PROMOÇÃO (LOGO ACIMA DOS PRODUTOS) */}
      {!normalizedQuery && (
        <section>
          {settings?.promoBannerUrl ? (
            <div className="w-full aspect-[2/1] rounded-xl overflow-hidden shadow-xs border border-slate-200/80 group bg-white flex items-center justify-center">
              <img
                src={settings.promoBannerUrl}
                alt="Banner Promocional"
                className="w-full h-full object-contain transition duration-300 group-hover:scale-[1.01]"
              />
            </div>
          ) : (
            <div className="w-full p-4 sm:p-5 rounded-xl bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-purple-500/10 border border-orange-200/60 flex items-center justify-between gap-4 shadow-xs">
              <div className="flex items-center gap-3.5">
                <div className="w-11 h-11 rounded-lg bg-vitrinia-orange/15 text-vitrinia-orange flex items-center justify-center text-xl shrink-0">
                  🔥
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg bg-vitrinia-orange text-white">
                      Ofertas & Destaques
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Melhores opções para você
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Toque em qualquer item para ver detalhes ou clique em + para adicionar à sacola!
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* SEÇÃO DE PRODUTOS */}
      {(businessType === "BOTH" || businessType === "PRODUCTS") && (
        <section>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[var(--brand-color)]/10 text-[var(--brand-color)] flex items-center justify-center">
              🛍️
            </span>
            Catálogo de Produtos
          </h2>

          {physicalProducts.length === 0 ? (
            <div className="text-center text-slate-500 py-10 bg-white rounded-xl border border-slate-200/80 text-sm">
              {normalizedQuery
                ? `Nenhum produto encontrado para "${searchQuery}".`
                : "Nenhum produto físico cadastrado."}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {physicalProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  description={product.description}
                  price={product.price}
                  imageUrl={product.image}
                  brandColor={primaryColor}
                  onAdd={() => handleQuickAdd(product)}
                  onCardClick={() => setSelectedProduct(product)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* SEÇÃO DE SERVIÇOS */}
      {(businessType === "BOTH" || businessType === "SERVICES") && (
        <section>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-4 flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-[var(--brand-color)]/10 text-[var(--brand-color)] flex items-center justify-center">
              ✂️
            </span>
            Serviços Disponíveis
          </h2>

          {services.length === 0 ? (
            <div className="text-center text-slate-500 py-10 bg-white rounded-xl border border-slate-200/80 text-sm">
              {normalizedQuery
                ? `Nenhum serviço encontrado para "${searchQuery}".`
                : "Nenhum serviço cadastrado."}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {services.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  description={product.description}
                  price={product.price}
                  imageUrl={product.image}
                  isService={true}
                  brandColor={primaryColor}
                  onAdd={() => handleQuickAdd(product)}
                  onCardClick={() => setSelectedProduct(product)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* SEÇÃO DE AVALIAÇÕES */}
      {reviews && reviews.length > 0 && (
        <section className="pt-4 border-t border-slate-200">
          <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-4">
            O que dizem nossos clientes
          </h2>
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="min-w-[280px] bg-white p-5 rounded-xl border border-slate-200/80 shadow-xs snap-start"
              >
                <div className="flex items-center gap-1 mb-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className={`w-4 h-4 ${
                        star <= review.rating
                          ? "text-amber-400 fill-amber-400"
                          : "text-slate-200"
                      }`}
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
                <p className="text-slate-600 text-sm leading-relaxed mb-4">
                  "{review.comment}"
                </p>
                <div className="text-xs font-bold text-slate-900">
                  {review.user.name}
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                  {new Date(review.createdAt).toLocaleDateString("pt-BR")}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Botão Flutuante de WhatsApp */}
      {settings?.whatsappNumber && (
        <a
          href={createWhatsAppLink(
            settings.whatsappNumber,
            "Olá! Gostaria de tirar uma dúvida sobre a loja."
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-24 right-4 z-30 bg-emerald-500 hover:bg-emerald-600 text-white p-3.5 rounded-xl shadow-lg shadow-emerald-500/25 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] flex items-center gap-2"
          title="Falar no WhatsApp"
        >
          <MessageCircle className="w-5 h-5" />
        </a>
      )}

      {/* Toast Feedback ao Adicionar */}
      {toastMessage && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-2xl border border-white/10 flex items-center gap-3 text-xs font-bold animate-in fade-in slide-in-from-bottom-3 duration-200 whitespace-nowrap">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              openCart();
            }}
            className="px-2.5 py-1 rounded-lg text-[11px] font-black text-white transition-all duration-200 active:scale-[0.98]"
            style={{ backgroundColor: primaryColor }}
          >
            Ver Sacola
          </button>
        </div>
      )}

      {/* Modal de Detalhes do Produto / Serviço */}
      <ProductDetailModal
        product={selectedProduct}
        slug={slug}
        staffList={staff}
        primaryColor={primaryColor}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleModalAdd}
      />

      {/* Gaveta de Sacola & Checkout */}
      <CartDrawer slug={slug} primaryColor={primaryColor} settings={settings} />

      {/* Menu Flutuante Fixo em Formato de Pílula (Estilo ND+) */}
      <StoreFloatingNav
        slug={slug}
        primaryColor={primaryColor}
        isSearchOpen={isSearchOpen}
        onToggleSearch={() => setIsSearchOpen((v) => !v)}
        onResetHome={() => {
          setSearchQuery("");
          setIsSearchOpen(false);
        }}
      />
    </div>
  );
}
