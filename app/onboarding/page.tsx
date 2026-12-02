import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { OnboardingForm } from "@/components/OnboardingForm";
import { CheckCircle2, Star } from "lucide-react";
import Link from "next/link";
import { VitriniaLogo } from "@/components/common/VitriniaLogo";
import { ThemeToggle } from "@/components/common/ThemeToggle";

const PLAN_INFO: Record<string, { label: string; price: string; perks: string[] }> = {
  free: {
    label: "Gratuito",
    price: "R$ 0 / para sempre",
    perks: ["Até 30 produtos", "Pedidos manuais", "Dashboard básico"],
  },
  pro: {
    label: "Pro ⭐",
    price: "R$ 49,90 / mês",
    perks: ["Produtos ilimitados", "Vitrine digital", "WhatsApp + Agendamentos", "Suporte prioritário"],
  },
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ plano?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const existingUser = await prisma.user.findFirst({
    where: { email: user.email },
    include: { tenant: true },
  });

  if (existingUser?.tenantId) redirect("/admin");

  const params = await searchParams;
  const plano = params?.plano && PLAN_INFO[params.plano] ? params.plano : null;
  const planInfo = plano ? PLAN_INFO[plano] : null;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] font-sans transition-colors duration-200">
      {/* Navbar */}
      <nav className="bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md border-b border-[#E2E8F0] dark:border-white/10 px-6 py-3.5 flex items-center justify-between">
        <Link href="/" className="hover:opacity-90 transition-opacity">
          <VitriniaLogo size="md" priority />
        </Link>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-slate-400">Cadastro da sua loja</span>
          <ThemeToggle />
        </div>
      </nav>

      <div className="max-w-lg mx-auto px-4 py-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-violet-50 dark:bg-violet-500/15 text-[#581C87] dark:text-violet-300 border border-violet-200 dark:border-violet-400/20 text-xs font-bold px-3.5 py-1.5 rounded-lg mb-4">
            🎉 Quase lá!
          </div>
          <h1 className="text-3xl font-extrabold text-[#0F172A] dark:text-white tracking-tight">
            Bem-vindo, {user.user_metadata?.full_name?.split(" ")[0] || "Empreendedor"}!
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2 font-medium">
            Configure sua loja em menos de 2 minutos.
          </p>
        </div>

        <div className="space-y-4">
          {planInfo ? (
            <div
              className={`rounded-xl border p-4 ${
                plano === "pro"
                  ? "border-violet-400/50 bg-violet-50/70 dark:bg-violet-500/10"
                  : "border-[#E2E8F0] dark:border-white/10 bg-white dark:bg-slate-900/70 dark:backdrop-blur-md"
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <CheckCircle2 size={18} className="text-violet-600 dark:text-violet-400 shrink-0" />
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400">
                    Plano escolhido
                  </p>
                  <p className="font-bold text-[#0F172A] dark:text-white tracking-tight">
                    {planInfo.label} —{" "}
                    <span className="font-medium text-sm text-slate-500 dark:text-slate-400 tabular-nums">
                      {planInfo.price}
                    </span>
                  </p>
                </div>
                {plano === "pro" && <Star size={16} className="text-amber-400 fill-amber-400 ml-auto" />}
              </div>
              <ul className="flex flex-wrap gap-2">
                {planInfo.perks.map((p) => (
                  <li
                    key={p}
                    className="text-[11px] font-medium text-slate-600 dark:text-slate-300 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 px-2.5 py-1 rounded-lg"
                  >
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-4 text-center">
              <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                Nenhum plano selecionado.{" "}
                <Link href="/#planos" className="font-bold underline">
                  Escolher um plano
                </Link>
              </p>
            </div>
          )}

          {/* Formulário */}
          <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl p-6 border border-[#E2E8F0] dark:border-white/10 shadow-sm">
            <h2 className="font-bold text-[#0F172A] dark:text-white tracking-tight mb-6">
              Configure sua loja
            </h2>
            <OnboardingForm
              email={user.email!}
              name={user.user_metadata?.full_name || ""}
              plano={plano || "free"}
            />
          </div>

          <div className="text-center">
            <Link
              href="/"
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition font-medium"
            >
              ← Voltar para a página inicial
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
