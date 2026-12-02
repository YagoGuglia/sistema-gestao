"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Package,
  Calendar,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  Zap,
  Globe,
  Smartphone,
  MessageCircle,
  CreditCard,
  Bell,
  ChevronLeft,
  ChevronRight,
  Printer,
  Check,
} from "lucide-react";
import { VitriniaLogo } from "@/components/common/VitriniaLogo";
import { ThemeToggle } from "@/components/common/ThemeToggle";

// ── Nichos com Demonstrações Reais do Sistema ──────────────────
interface NicheData {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  category: string;
  desc: string;
  features: string[];
  mockup: {
    badge: string;
    storeName: string;
    itemTitle: string;
    itemDetails: string[];
    price: string;
    actionLabel: string;
    status: string;
    extraNote?: string;
  };
}

const NICHES: NicheData[] = [
  {
    id: "quadras",
    emoji: "⚽",
    title: "Aluguel de Quadras Esportivas",
    subtitle: "Futsal · Fut7 · Beach Tênis · Vôlei",
    category: "Quadras & Arenas",
    desc: "Controle de horários livres por quadra, bloqueio de horários fixos e agendamento online com confirmação instantânea via Pix.",
    features: [
      "Grade de horários por quadra (manhã, tarde e noite)",
      "Bloqueio rápido para mensalistas e eventos",
      "Confirmação direta via Pix na sua conta",
      "Lembrete automático para o time no WhatsApp",
    ],
    mockup: {
      badge: "Arena Beach Tennis & Fut7",
      storeName: "Arena Central Sports",
      itemTitle: "Quadra 2 (Beach Tênis / Areia)",
      itemDetails: [
        "📅 Terça-feira, 19:00 às 20:00",
        "🎾 Incluso: Bolas e rede oficial",
        "👤 Cliente: Rodrigo Martins (11) 98822-1100",
      ],
      price: "R$ 120,00",
      actionLabel: "Reserva Confirmada via Pix",
      status: "HORÁRIO CONFIRMADO",
      extraNote: "🔔 Notificação enviada para o capitão do time",
    },
  },
  {
    id: "barbearia",
    emoji: "💈",
    title: "Barbearia & Salão de Beleza",
    subtitle: "Cortes · Barba · Manicure · Estética",
    category: "Beleza & Estética",
    desc: "Agenda organizada por profissional com duração do serviço, comissões automáticas da equipe e lembrete para evitar faltas de clientes.",
    features: [
      "Agenda individual por barbeiro ou cabeleireiro",
      "Duração personalizada por procedimento",
      "Lembrete de horário automático no WhatsApp",
      "Cálculo de comissão por profissional",
    ],
    mockup: {
      badge: "Barbearia & Estética Masculina",
      storeName: "Barbearia Imperial",
      itemTitle: "Corte Fade Navalhado + Barba Terapia",
      itemDetails: [
        "⏰ Duração estimada: 45 min",
        "✂️ Profissional: Barbeiro Lucas",
        "📅 Hoje às 16:30",
      ],
      price: "R$ 75,00",
      actionLabel: "Horário Agendado",
      status: "AGENDAMENTO CONFIRMADO",
      extraNote: "📲 Lembrete automático enviado 2h antes",
    },
  },
  {
    id: "confeitaria",
    emoji: "🍰",
    title: "Confeitaria & Doceria Artesanal",
    subtitle: "Bolos · Doces · Salgados · Encomendas",
    category: "Alimentação Artesanal",
    desc: "Catálogo visual com fotos, cálculo de custo de insumos (Ficha Técnica/BOM) para garantir sua margem de lucro e data de entrega.",
    features: [
      "Catálogo com fotos e opções de personalização",
      "Data e horário programado para entrega ou retirada",
      "Ficha técnica com cálculo do custo de ingredientes",
      "Controle de estoque de insumos (farinha, leite, embalagens)",
    ],
    mockup: {
      badge: "Confeitaria Artesanal",
      storeName: "Doce Encanto Gourmet",
      itemTitle: "Bolo Vulcão Ninho com Nutella (1,5kg)",
      itemDetails: [
        "🎂 Tema: Aniversário · Topo Personalizado",
        "📍 Retirada: Sábado às 14:00",
        "📦 Embalagem para presente inclusa",
      ],
      price: "R$ 98,00",
      actionLabel: "Pedido em Preparação",
      status: "EM PRODUÇÃO",
      extraNote: "📊 Margem de lucro calculada: 62%",
    },
  },
  {
    id: "presentes",
    emoji: "🎁",
    title: "Cestas, Flores & Presentes",
    subtitle: "Cestas de Café · Buquês · Personalizados",
    category: "Presentes & Variedades",
    desc: "Vitrine encantadora com fotos de alta qualidade, agendamento de data de entrega e mensagens personalizadas para presentes.",
    features: [
      "Catálogo com fotos, adicionais e cartões dedicatórios",
      "Agendamento de data e horário exato de entrega",
      "Controle de estoque de itens e embalagens",
      "Recibo térmico e QR Code para acompanhamento pelo cliente",
    ],
    mockup: {
      badge: "Cestas & Presentes Especiais",
      storeName: "Presentes da Joana",
      itemTitle: "Cesta de Café da Manhã Completa (2 pessoas)",
      itemDetails: [
        "🎀 Embalagem: Caixa cartonada com laço vermelho",
        "💌 Cartão: 'Feliz Aniversário, com muito carinho!'",
        "🛵 Entrega: Amanhã às 08:30 (Rua das Flores, 250)",
      ],
      price: "R$ 149,90",
      actionLabel: "Pedido Confirmado via Pix",
      status: "EM PRODUÇÃO",
      extraNote: "💝 Cartão personalizado anexado ao pedido",
    },
  },
  {
    id: "servicos",
    emoji: "🛠️",
    title: "Prestadores de Serviço & Autônomos",
    subtitle: "Manutenção · Consultoria · Fotografia · Aulas",
    category: "Serviços Gerais",
    desc: "Página profissional com seus serviços, valores claros, agendamento de visitas técnicas e emissão de recibos digitais com QR Code.",
    features: [
      "Vitrine com lista de serviços e portfólio",
      "Agendamento de visita técnica ou atendimento",
      "Recibo digital com QR Code e link para o cliente",
      "Sem intermediários: pagamento direto via Pix ou dinheiro",
    ],
    mockup: {
      badge: "Prestador de Serviços",
      storeName: "EletroTech Instalações",
      itemTitle: "Instalação de Padrão & Quadro Elétrico",
      itemDetails: [
        "⚡ Visita técnica e medição de carga",
        "📅 Agendado: Sexta-feira às 10:00",
        "📍 Residencial Quinta do Bosque",
      ],
      price: "R$ 250,00",
      actionLabel: "Orçamento Aprovado",
      status: "SERVIÇO AGENDADO",
      extraNote: "📄 Recibo digital emitido com QR Code",
    },
  },
];

// ── Features Principais ────────────────────────────────
const FEATURES = [
  {
    icon: <Globe size={20} className="text-violet-600 dark:text-violet-400" />,
    bg: "bg-violet-50 dark:bg-violet-500/15",
    title: "Vitrine Digital com seu Link",
    desc: "Seus clientes acessam sua loja direto pelo link na bio do Instagram ou WhatsApp. Sem precisar baixar aplicativo.",
  },
  {
    icon: <Calendar size={20} className="text-blue-600 dark:text-blue-400" />,
    bg: "bg-blue-50 dark:bg-blue-500/15",
    title: "Agendamento Sem Conflitos",
    desc: "Motor de agendamento que cruza os horários livres com a duração exata do serviço. Acabou o problema de marcar dois clientes no mesmo horário.",
  },
  {
    icon: <CreditCard size={20} className="text-emerald-600 dark:text-emerald-400" />,
    bg: "bg-emerald-50 dark:bg-emerald-500/15",
    title: "Pix Direto na sua Conta",
    desc: "O cliente paga pelo Pix Copia e Cola direto para você. O dinheiro cai na sua conta sem retenção ou taxas da plataforma.",
  },
  {
    icon: <Printer size={20} className="text-slate-700 dark:text-slate-300" />,
    bg: "bg-slate-100 dark:bg-white/10",
    title: "Impressão Térmica 58mm",
    desc: "Imprima recibos de pedidos, vias de balcão e comprovantes em mini impressoras térmicas (POS58) com QR Code do recibo digital.",
  },
  {
    icon: <Bell size={20} className="text-amber-600 dark:text-amber-400" />,
    bg: "bg-amber-50 dark:bg-amber-500/15",
    title: "Alertas Sonoros & Visuais",
    desc: "Campainha sonora em loop contínuo e título da aba piscando quando chega pedido novo, mesmo se você estiver em outra tela ou com o navegador minimizado.",
  },
  {
    icon: <MessageCircle size={20} className="text-emerald-600 dark:text-emerald-400" />,
    bg: "bg-emerald-50 dark:bg-emerald-500/15",
    title: "WhatsApp Automático (API Oficial)",
    desc: "Confirmação de pedido, aviso de preparo, saída para entrega e atualização em tempo real direto no WhatsApp do cliente.",
  },
  {
    icon: <Package size={20} className="text-fuchsia-600 dark:text-fuchsia-400" />,
    bg: "bg-fuchsia-50 dark:bg-fuchsia-500/15",
    title: "Estoque & Insumos (BOM)",
    desc: "Controle preciso de produtos prontos e insumos de produção com até 2 casas decimais e alerta quando estiver abaixo do estoque mínimo.",
  },
  {
    icon: <BarChart3 size={20} className="text-indigo-600 dark:text-indigo-400" />,
    bg: "bg-indigo-50 dark:bg-indigo-500/15",
    title: "DRE & Margem de Lucro",
    desc: "Saiba exatamente quanto você lucra em cada venda. Cálculo de margem bruta (preço de venda menos custo) e controle financeiro simples.",
  },
  {
    icon: <Smartphone size={20} className="text-cyan-600 dark:text-cyan-400" />,
    bg: "bg-cyan-50 dark:bg-cyan-500/15",
    title: "Interface 100% Mobile-First",
    desc: "Gerencie pedidos, estoque e agenda no celular enquanto trabalha. Para o cliente, fazer um pedido leva menos de 1 minuto.",
  },
];

export default function LandingPage() {
  const [activeNicheIdx, setActiveNicheIdx] = useState(0);
  const activeNiche = NICHES[activeNicheIdx];

  const handlePrev = () => {
    setActiveNicheIdx((prev) => (prev - 1 + NICHES.length) % NICHES.length);
  };

  const handleNext = () => {
    setActiveNicheIdx((prev) => (prev + 1) % NICHES.length);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] font-sans selection:bg-violet-600 selection:text-white transition-colors duration-200">
      {/* ── NAVBAR ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md border-b border-[#E2E8F0] dark:border-white/10">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between">
          <Link href="/" className="hover:opacity-90 transition-opacity">
            <VitriniaLogo size="md" priority />
          </Link>

          {/* Links Centrais */}
          <div className="hidden md:flex items-center gap-7">
            <a
              href="#nichos"
              className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Nichos Atendidos
            </a>
            <a
              href="#funcionalidades"
              className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Funcionalidades
            </a>
            <a
              href="#planos"
              className="text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition-colors"
            >
              Planos & Preços
            </a>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/login"
              className="text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-[#0F172A] dark:hover:text-white px-3 py-2 rounded-lg border border-transparent hover:border-slate-200 dark:hover:border-white/10 transition-all duration-200"
            >
              Entrar
            </Link>
            <Link
              href="/login?plano=free"
              className="inline-flex items-center gap-1.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white text-xs sm:text-sm font-bold px-4 py-2 rounded-lg shadow-sm shadow-violet-500/20 transition-all duration-200 active:scale-[0.98]"
            >
              <span>Criar Loja Grátis</span>
              <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </nav>

      {/* ── HERO SECTION ── */}
      <section className="pt-32 pb-20 px-5 text-center relative overflow-hidden bg-gradient-to-b from-[#F8FAFC] via-white to-white dark:from-[#0B1120] dark:via-[#0B1120] dark:to-[#0B1120]">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[780px] h-[380px] bg-gradient-to-tr from-violet-500/10 via-fuchsia-500/10 to-purple-500/10 dark:from-violet-500/20 dark:via-fuchsia-500/15 dark:to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-4xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 bg-violet-50 dark:bg-violet-500/10 text-[#581C87] dark:text-violet-300 border border-violet-200 dark:border-violet-400/20 text-xs font-bold px-3.5 py-1.5 rounded-lg">
            <Zap size={13} className="fill-violet-600 text-violet-600 dark:fill-violet-400 dark:text-violet-400" />
            <span>SaaS para Micro e Pequenos Empreendedores Brasileiros</span>
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight leading-[1.08]">
            Sua vitrine digital e seus agendamentos,{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#581C87] via-[#7C3AED] to-[#C026D3] dark:from-violet-400 dark:via-purple-400 dark:to-fuchsia-400">
              sem complicação.
            </span>
          </h1>

          <p className="text-base sm:text-xl text-slate-600 dark:text-slate-300 font-medium max-w-2xl mx-auto leading-relaxed">
            Elimine a perda de tempo anotando pedidos e conferindo Pix no WhatsApp.
            Seu cliente escolhe, agenda e pede pelo link exclusivo da sua loja — você recebe tudo organizado no painel com alerta sonoro.
          </p>

          {/* Botões CTA */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-3">
            <Link
              href="/login?plano=free"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white font-bold px-7 py-3.5 rounded-lg shadow-sm shadow-violet-500/25 transition-all duration-200 active:scale-[0.98] text-base"
            >
              <span>Começar Minha Loja Grátis</span>
              <ArrowRight size={17} />
            </Link>
            <a
              href="#nichos"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white dark:bg-slate-900/70 dark:backdrop-blur-md text-[#0F172A] dark:text-slate-100 font-semibold px-7 py-3.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-all duration-200 border border-[#E2E8F0] dark:border-white/10 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
            >
              <span>Ver Exemplos por Nicho</span>
            </a>
          </div>

          {/* Propostas de valor */}
          <div className="pt-8 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-3xl mx-auto text-left">
            {[
              { title: "Pix Direto na Conta", desc: "Sem taxa por venda" },
              { title: "Agenda Inteligente", desc: "Sem conflito de horários" },
              { title: "Recibo Térmico 58mm", desc: "Pronto para balcão e entrega" },
              { title: "100% no seu WhatsApp", desc: "Link pronto para a bio" },
            ].map((prop) => (
              <div
                key={prop.title}
                className="bg-[#F8FAFC] dark:bg-slate-900/70 dark:backdrop-blur-md p-3.5 rounded-xl border border-[#E2E8F0] dark:border-white/10"
              >
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold text-xs">
                  <Check size={14} className="stroke-[3]" />
                  <span>{prop.title}</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">{prop.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CARROSSEL DE NICHOS COM DEMONSTRAÇÕES REAIS ── */}
      <section
        id="nichos"
        className="py-20 px-5 bg-[#F8FAFC] dark:bg-slate-950/40 border-y border-[#E2E8F0] dark:border-white/10 scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#7C3AED] dark:text-[#8B5CF6]">
              Solução Sob Medida
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              O Vitrinia funciona perfeitamente para o seu modelo de negócio
            </h2>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
              Veja na prática como a plataforma se comporta para agendamento de quadras, salões, delivery e muito mais.
            </p>
          </div>

          {/* Seletor de Nichos */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none justify-start lg:justify-center">
            {NICHES.map((niche, idx) => {
              const isActive = activeNicheIdx === idx;
              return (
                <button
                  key={niche.id}
                  onClick={() => setActiveNicheIdx(idx)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 border shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 ${
                    isActive
                      ? "bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 text-white border-transparent shadow-sm shadow-violet-500/20"
                      : "bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border-[#E2E8F0] dark:border-white/10 hover:border-slate-300 dark:hover:border-white/20"
                  }`}
                >
                  <span className="text-base">{niche.emoji}</span>
                  <span>{niche.category}</span>
                </button>
              );
            })}
          </div>

          {/* Card do Nicho com Mockup */}
          <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl border border-[#E2E8F0] dark:border-white/10 shadow-sm overflow-hidden transition-all duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-between space-y-8">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl sm:text-4xl">{activeNiche.emoji}</span>
                    <div>
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        {activeNiche.category}
                      </span>
                      <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                        {activeNiche.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-xs font-bold text-[#7C3AED] dark:text-[#D946EF] uppercase tracking-wider">
                    {activeNiche.subtitle}
                  </p>

                  <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
                    {activeNiche.desc}
                  </p>

                  <div className="space-y-2.5 pt-2">
                    {activeNiche.features.map((feat) => (
                      <div
                        key={feat}
                        className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-200 font-semibold"
                      >
                        <div className="w-5 h-5 rounded-lg bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                          <CheckCircle2 size={13} className="stroke-[2.5]" />
                        </div>
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Controles de Navegação */}
                <div className="pt-6 border-t border-[#E2E8F0] dark:border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handlePrev}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all duration-200 active:scale-95"
                      title="Anterior"
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      onClick={handleNext}
                      className="p-2 rounded-lg border border-[#E2E8F0] dark:border-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-all duration-200 active:scale-95"
                      title="Próximo"
                    >
                      <ChevronRight size={18} />
                    </button>
                    <span className="text-xs font-bold text-slate-400 ml-2 tabular-nums">
                      {activeNicheIdx + 1} de {NICHES.length}
                    </span>
                  </div>

                  <Link
                    href="/login?plano=free"
                    className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#7C3AED] dark:text-[#8B5CF6] hover:underline"
                  >
                    <span>Configurar para este nicho</span>
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>

              {/* Lado Direito: Mockup Realista */}
              <div className="lg:col-span-6 bg-[#0B1120] p-6 sm:p-10 text-white flex flex-col justify-center border-t lg:border-t-0 lg:border-l border-[#E2E8F0] dark:border-white/10">
                <div className="max-w-md mx-auto w-full space-y-4">
                  <div className="flex items-center justify-between text-xs text-slate-400 pb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="font-mono text-[11px] text-slate-300">{activeNiche.mockup.badge}</span>
                    </div>
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-white/10 text-slate-300 px-2 py-0.5 rounded-lg">
                      Demonstração
                    </span>
                  </div>

                  <div className="bg-slate-900/80 backdrop-blur-md rounded-xl p-5 border border-white/10 space-y-4 shadow-xl">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                          {activeNiche.mockup.status}
                        </span>
                        <h4 className="text-lg font-extrabold text-white tracking-tight mt-0.5">
                          {activeNiche.mockup.itemTitle}
                        </h4>
                        <p className="text-xs text-slate-400">{activeNiche.mockup.storeName}</p>
                      </div>
                      <span className="text-lg font-extrabold text-emerald-400 shrink-0 tabular-nums">
                        {activeNiche.mockup.price}
                      </span>
                    </div>

                    <div className="bg-[#0B1120]/90 rounded-lg p-3.5 space-y-1.5 border border-white/10">
                      {activeNiche.mockup.itemDetails.map((det) => (
                        <p key={det} className="text-xs text-slate-300 font-medium">
                          {det}
                        </p>
                      ))}
                    </div>

                    <div className="pt-1">
                      <div className="w-full py-2.5 bg-emerald-600 text-white font-bold rounded-lg text-center text-xs tracking-wider uppercase shadow-sm flex items-center justify-center gap-2">
                        <CheckCircle2 size={16} />
                        <span>{activeNiche.mockup.actionLabel}</span>
                      </div>
                      {activeNiche.mockup.extraNote && (
                        <p className="text-[11px] text-slate-400 text-center mt-2.5">
                          {activeNiche.mockup.extraNote}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-white/5 rounded-lg border border-white/10 text-center">
                    <p className="text-xs text-slate-400">
                      ⚡ Pagamento via Pix com baixa direta · Sem taxas por venda
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── COMO FUNCIONA ── */}
      <section className="py-20 px-5 bg-white dark:bg-[#0B1120]">
        <div className="max-w-5xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#7C3AED] dark:text-[#8B5CF6]">
              Simplicidade Total
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Coloque seu negócio no ar em 3 passos
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: "01",
                title: "Crie sua loja em 2 minutos",
                desc: "Cadastre seu nome, logotipo e cor da sua marca. Sua vitrine fica pronta instantaneamente com link próprio.",
              },
              {
                step: "02",
                title: "Cadastre produtos ou horários",
                desc: "Adicione seus produtos físicos, serviços com duração ou horários de quadras esportivas com fotos e preços.",
              },
              {
                step: "03",
                title: "Divulgue e receba pedidos",
                desc: "Cole o link no Instagram e WhatsApp. Os pedidos e reservas chegam direto no seu painel com aviso sonoro.",
              },
            ].map((st) => (
              <div
                key={st.step}
                className="bg-[#F8FAFC] dark:bg-slate-900/70 dark:backdrop-blur-md p-6 rounded-xl border border-[#E2E8F0] dark:border-white/10 space-y-3"
              >
                <span className="text-2xl font-extrabold text-[#7C3AED]/60 dark:text-[#8B5CF6] tabular-nums">
                  {st.step}
                </span>
                <h3 className="text-lg font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  {st.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FUNCIONALIDADES DO SISTEMA ── */}
      <section
        id="funcionalidades"
        className="py-20 px-5 bg-[#F8FAFC] dark:bg-slate-950/40 border-t border-[#E2E8F0] dark:border-white/10 scroll-mt-16"
      >
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#7C3AED] dark:text-[#8B5CF6]">
              Recursos Profissionais
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Tudo o que seu negócio precisa para crescer
            </h2>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
              Desenvolvido com foco na rotina real de quem atende clientes todos os dias.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((feat) => (
              <div
                key={feat.title}
                className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md p-6 rounded-xl border border-[#E2E8F0] dark:border-white/10 hover:border-violet-300 dark:hover:border-violet-500/40 transition-all duration-200 space-y-3"
              >
                <div className={`w-10 h-10 rounded-lg ${feat.bg} flex items-center justify-center shrink-0`}>
                  {feat.icon}
                </div>
                <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
                  {feat.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed font-medium">
                  {feat.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PLANOS & PREÇOS ── */}
      <section id="planos" className="py-20 px-5 bg-white dark:bg-[#0B1120] scroll-mt-16">
        <div className="max-w-4xl mx-auto space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-widest text-[#7C3AED] dark:text-[#8B5CF6]">
              Preço Justo e Transparente
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Escolha o plano ideal para seu momento
            </h2>
            <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
              Comece gratuitamente. Faça upgrade para o PRO apenas quando quiser automatizar seu WhatsApp e receber com baixa instantânea do Pix.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* PLANO FREE */}
            <div className="bg-[#F8FAFC] dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl border border-[#E2E8F0] dark:border-white/10 p-8 flex flex-col justify-between space-y-8 transition-all duration-200">
              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                    Comece sem custo
                  </span>
                  <h3 className="text-2xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight mt-1">
                    Plano Gratuito
                  </h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-4xl sm:text-5xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
                      R$ 0
                    </span>
                    <span className="text-xs font-bold text-slate-400">/mês para sempre</span>
                  </div>
                </div>

                <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                  {[
                    "Vitrine online com link exclusivo",
                    "Até 30 produtos ou serviços cadastrados",
                    "Agendamentos básicos",
                    "Painel de gestão de pedidos",
                    "Pix Copia e Cola manual",
                    "Impressão de recibo térmico 58mm",
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-500 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/login?plano=free"
                className="w-full py-3 px-4 rounded-lg border border-slate-300 dark:border-white/15 bg-white dark:bg-white/5 text-[#0F172A] dark:text-white font-bold text-sm text-center hover:bg-slate-100 dark:hover:bg-white/10 transition-all duration-200 active:scale-[0.98]"
              >
                Criar Conta Grátis
              </Link>
            </div>

            {/* PLANO PRO */}
            <div className="relative bg-gradient-to-b from-slate-900 via-[#0B1120] to-[#0B1120] text-white rounded-xl p-8 flex flex-col justify-between space-y-8 shadow-xl border border-violet-500/40">
              <div className="absolute -top-3 right-6 bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-lg shadow-sm shadow-violet-500/30">
                Mais Escolhido
              </div>

              <div className="space-y-6">
                <div>
                  <span className="text-xs font-bold uppercase tracking-widest text-violet-400">
                    Automação e Escala
                  </span>
                  <h3 className="text-2xl font-extrabold text-white tracking-tight mt-1">
                    Plano PRO
                  </h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-4xl sm:text-5xl font-extrabold text-white tabular-nums">
                      R$ 49,90
                    </span>
                    <span className="text-xs font-bold text-slate-400">/mês</span>
                  </div>
                  <p className="text-xs text-fuchsia-300 mt-1 font-semibold">
                    Economize 2 horas por dia e evite faltas de clientes.
                  </p>
                </div>

                <div className="space-y-3 text-sm text-slate-300">
                  <div className="flex items-center gap-2.5 text-white font-medium">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span><strong>Tudo do Plano Gratuito</strong></span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span><strong>Produtos e serviços ilimitados</strong></span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span><strong>Pix com baixa automática</strong> (Webhook)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span>WhatsApp Cloud API com atualizações automáticas</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span>Dashboard Financeiro completo (DRE e margens)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span>Alertas sonoros contínuos (loop de 3s, 5s e 10s)</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span>Suporte prioritário via WhatsApp</span>
                  </div>
                </div>
              </div>

              <Link
                href="/login?plano=pro"
                className="w-full py-3 px-4 rounded-lg bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white font-bold text-sm text-center transition-all duration-200 shadow-sm shadow-violet-500/30 active:scale-[0.98]"
              >
                Assinar o PRO por R$ 49,90/mês
              </Link>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400 font-medium">
            Sem fidelidade ou multas de cancelamento. Cancele quando quiser.
          </p>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] py-12 px-5 border-t border-[#E2E8F0] dark:border-white/10">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <VitriniaLogo size="md" />
            <span className="text-xs text-slate-500 dark:text-slate-400 border-l border-[#E2E8F0] dark:border-white/10 pl-3">
              Plataforma de Gestão e Vitrine Digital
            </span>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <Link href="/termos" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
              Termos de Uso
            </Link>
            <Link href="/privacidade" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
              Privacidade
            </Link>
            <Link href="/reembolso" className="hover:text-[#0F172A] dark:hover:text-white transition-colors">
              Política de Reembolso
            </Link>
          </div>

          <p className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            © {new Date().getFullYear()} Vitrinia. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
