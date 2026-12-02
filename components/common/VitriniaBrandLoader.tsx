import Image from "next/image";
import { cn } from "@/lib/utils";

interface VitriniaBrandLoaderProps {
  fullScreen?: boolean;
  className?: string;
}

export function VitriniaBrandLoader({
  fullScreen = true,
  className,
}: VitriniaBrandLoaderProps) {
  return (
    <div
      role="status"
      aria-label="Carregando Vitrinia"
      className={cn(
        fullScreen
          ? "fixed inset-0 z-50 flex items-center justify-center bg-white/75 dark:bg-[#0B1120]/80 backdrop-blur-sm"
          : "flex items-center justify-center w-full min-h-[55vh] bg-white/60 dark:bg-[#0B1120]/60 backdrop-blur-sm rounded-xl",
        className
      )}
    >
      <div className="relative w-16 h-16 animate-vitrinia-pulse select-none">
        <Image
          src="/logos/Vitrinia tema claro.webp"
          alt="Vitrinia"
          width={64}
          height={64}
          priority
          className="absolute inset-0 w-16 h-16 object-contain rounded-xl animate-vitrinia-fade-light"
        />
        <Image
          src="/logos/Vitrinia tema escuro.webp"
          alt="Vitrinia"
          width={64}
          height={64}
          priority
          className="absolute inset-0 w-16 h-16 object-contain rounded-xl animate-vitrinia-fade-dark"
        />
      </div>
    </div>
  );
}
