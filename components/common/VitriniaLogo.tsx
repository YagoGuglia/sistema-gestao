import Image from "next/image";
import { cn } from "@/lib/utils";

interface VitriniaLogoProps {
  size?: "sm" | "md" | "lg" | "xl";
  showWordmark?: boolean;
  forceVariant?: "light" | "dark";
  className?: string;
  wordmarkClassName?: string;
  priority?: boolean;
}

const SIZE_MAP = {
  sm: 28,
  md: 36,
  lg: 44,
  xl: 60,
} as const;

export function VitriniaLogo({
  size = "md",
  showWordmark = true,
  forceVariant,
  className,
  wordmarkClassName,
  priority = false,
}: VitriniaLogoProps) {
  const px = SIZE_MAP[size];

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: px, height: px }}
      >
        {forceVariant !== "dark" && (
          <Image
            src="/logos/Vitrinia tema claro.webp"
            alt="Vitrinia"
            width={px}
            height={px}
            priority={priority}
            className={cn(
              "object-contain mix-blend-multiply",
              forceVariant === "light" ? "block" : "block dark:hidden"
            )}
          />
        )}
        {forceVariant !== "light" && (
          <Image
            src="/logos/Vitrinia tema escuro.webp"
            alt="Vitrinia"
            width={px}
            height={px}
            priority={priority}
            className={cn(
              "object-contain mix-blend-screen",
              forceVariant === "dark" ? "block" : "hidden dark:block"
            )}
          />
        )}
      </span>

      {showWordmark && (
        <span
          className={cn(
            "font-extrabold tracking-tight bg-gradient-to-r from-[#581C87] via-[#7C3AED] to-[#C026D3] dark:from-violet-300 dark:via-violet-400 dark:to-fuchsia-400 bg-clip-text text-transparent",
            size === "sm" && "text-lg",
            size === "md" && "text-xl",
            size === "lg" && "text-2xl",
            size === "xl" && "text-3xl",
            wordmarkClassName
          )}
        >
          vitrinia
        </span>
      )}
    </span>
  );
}
