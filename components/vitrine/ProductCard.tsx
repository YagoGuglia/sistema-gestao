"use client";

import { ShoppingBag, CalendarPlus, Minus, Plus } from "lucide-react";
import { useCart } from "./CartContext";

interface ProductCardProps {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  imageUrl?: string | null;
  isService?: boolean;
  brandColor?: string;
  onAdd?: () => void;
  onCardClick?: () => void;
}

export function ProductCard({
  id,
  name,
  description,
  price,
  imageUrl,
  isService,
  brandColor = "#6D28D9",
  onAdd,
  onCardClick,
}: ProductCardProps) {
  const color = brandColor || "#6D28D9";
  const { items, updateQuantity, removeFromCart } = useCart();

  // Calculate total quantity of this specific product in the cart (across any observations)
  const productCartItems = items.filter((item) => item.id === id);
  const totalQuantity = productCartItems.reduce(
    (acc, item) => acc + item.quantity,
    0
  );

  const handleDecrease = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (totalQuantity <= 0) return;

    const firstItem = productCartItems[0];
    if (firstItem.quantity > 1) {
      updateQuantity(
        firstItem.id,
        firstItem.observation || "",
        firstItem.quantity - 1,
        firstItem.scheduledAt
      );
    } else {
      removeFromCart(
        firstItem.id,
        firstItem.observation || "",
        firstItem.scheduledAt
      );
    }
  };

  const handleIncrease = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isService) {
      // Serviços exigem escolha de horário/profissional no modal
      if (onCardClick) onCardClick();
      else if (onAdd) onAdd();
      return;
    }
    if (totalQuantity === 0) {
      if (onAdd) onAdd();
    } else {
      const firstItem = productCartItems[0];
      updateQuantity(
        firstItem.id,
        firstItem.observation || "",
        firstItem.quantity + 1,
        firstItem.scheduledAt
      );
    }
  };

  return (
    <div
      onClick={onCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onCardClick?.();
        }
      }}
      className="bg-white rounded-2xl p-3 shadow-sm border border-gray-100 flex flex-col justify-between h-full hover:shadow-md hover:border-gray-200 transition-all cursor-pointer active:scale-[0.99] text-left"
    >
      {/* Product Image / Placeholder */}
      <div className="w-full aspect-square rounded-xl bg-gray-50 mb-3 flex items-center justify-center overflow-hidden relative">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          />
        ) : isService ? (
          <CalendarPlus className="w-10 h-10 text-[var(--brand-color)] opacity-25" />
        ) : (
          <ShoppingBag className="w-10 h-10 text-[var(--brand-color)] opacity-25" />
        )}
      </div>

      {/* Product Details */}
      <div className="flex-1 flex flex-col">
        <h3 className="font-bold text-gray-800 text-sm sm:text-base leading-tight mb-1 line-clamp-2">
          {name}
        </h3>
        {description && (
          <p className="text-[11px] sm:text-xs text-gray-500 line-clamp-2 mb-2 flex-1">
            {description}
          </p>
        )}
      </div>

      {/* Price & Action */}
      <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-50 h-10">
        <span
          className="font-extrabold text-sm sm:text-base"
          style={{ color }}
        >
          {new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL",
          }).format(price)}
        </span>

        {isService && totalQuantity === 0 ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (onCardClick) onCardClick();
              else if (onAdd) onAdd();
            }}
            className="w-8 h-8 rounded-lg transition-colors flex items-center justify-center shadow-sm hover:brightness-110 relative"
            style={{ backgroundColor: color, color: "#FFFFFF" }}
            aria-label="Agendar serviço"
            title="Agendar horário"
          >
            <CalendarPlus
              className="w-4 h-4 text-white opacity-100 relative z-10"
              strokeWidth={2.5}
            />
          </button>
        ) : totalQuantity === 0 ? (
          <button
            type="button"
            onClick={handleIncrease}
            className="w-8 h-8 rounded-lg transition-colors flex items-center justify-center shadow-sm text-white hover:brightness-110 active:scale-95 relative"
            style={{ backgroundColor: color, color: "#FFFFFF" }}
            aria-label={`Adicionar ${name} à sacola`}
            title="Adicionar à sacola"
          >
            <Plus
              className="w-4 h-4 text-white opacity-100 relative z-10"
              strokeWidth={2.5}
            />
          </button>
        ) : (
          <div
            className="flex items-center rounded-lg overflow-hidden h-8"
            style={{ border: `1px solid ${color}` }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={handleDecrease}
              className="w-7 h-full flex items-center justify-center transition-colors hover:bg-gray-50"
              style={{ color }}
              aria-label="Diminuir quantidade"
            >
              <Minus className="w-3.5 h-3.5" strokeWidth={2.5} />
            </button>
            <span
              className="w-6 text-center text-xs font-bold"
              style={{ color }}
            >
              {totalQuantity}
            </span>
            <button
              type="button"
              onClick={handleIncrease}
              className="w-7 h-full flex items-center justify-center transition-colors text-white hover:brightness-110 relative"
              style={{ backgroundColor: color, color: "#FFFFFF" }}
              aria-label="Aumentar quantidade"
            >
              <Plus
                className="w-3.5 h-3.5 text-white opacity-100 relative z-10"
                strokeWidth={2.5}
              />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
