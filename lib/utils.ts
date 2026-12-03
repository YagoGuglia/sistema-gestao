import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Garante uma cor de destaque vibrante e válida (nunca branca/transparente)
 * para botões e ícones com texto branco na vitrine.
 */
export function resolveBrandColor(color?: string | null, fallback = "#6D28D9"): string {
  if (!color || typeof color !== "string") return fallback;
  const trimmed = color.trim();
  const hexMatch = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed);
  if (!hexMatch) return fallback;

  let hex = hexMatch[1];
  if (hex.length === 3) {
    hex = hex.split("").map((c) => c + c).join("");
  }
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // Se for branco ou muito claro para texto branco, usa o fallback seguro
  if (luminance > 0.82) return fallback;
  return `#${hex}`;
}

/**
 * Calcula a cor de texto com melhor contraste (#0F172A ou #FFFFFF)
 * sobre a cor primária personalizada do lojista.
 */
export function getBrandContrastColor(color?: string | null): "#0F172A" | "#FFFFFF" {
  const safeHex = resolveBrandColor(color).replace("#", "");
  const r = parseInt(safeHex.slice(0, 2), 16);
  const g = parseInt(safeHex.slice(2, 4), 16);
  const b = parseInt(safeHex.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.62 ? "#0F172A" : "#FFFFFF";
}
