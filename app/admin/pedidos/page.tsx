import { prisma } from "@/lib/prisma";
import { Plus, PackageSearch, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { requireTenant } from "@/lib/supabase/server";
import { OrdersKanbanClient } from "@/components/admin/OrdersKanbanClient";

export default async function PedidosPage() {
  const tenantId = await requireTenant();

  const [orders, settings, catalogProducts] = await Promise.all([
    prisma.order.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      include: {
        user: true,
        customerAddress: true,
        items: {
          include: { product: true },
        },
      },
    }),
    prisma.globalSettings.findUnique({
      where: { tenantId },
    }),
    prisma.product.findMany({
      where: { tenantId, isRawMaterial: false },
      select: { id: true, name: true, price: true, isService: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight flex items-center gap-2">
            <ShoppingBag className="text-violet-600 dark:text-violet-400" />
            Central de Pedidos
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
            Histórico de vendas, alertas em tempo real e deliveries.
          </p>
        </div>

        <Link
          href="/admin/pedidos/novo"
          className="flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 text-white px-5 py-2.5 rounded-lg font-bold hover:brightness-110 transition-all duration-200 shadow-sm shadow-violet-500/20 active:scale-[0.98] text-sm"
        >
          <Plus size={18} />
          Lançar Pedido
        </Link>
      </header>

      {orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl border border-[#E2E8F0] dark:border-white/10 p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-slate-50 dark:bg-white/5 rounded-xl flex items-center justify-center mx-auto mb-4 border border-[#E2E8F0] dark:border-white/10">
            <PackageSearch size={24} className="text-slate-400" />
          </div>
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white tracking-tight mb-1">
            Nenhum pedido lançado
          </h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 max-w-sm mx-auto">
            Comece a registrar suas vendas e entregas clicando no botão acima para lançar o primeiro pedido.
          </p>
        </div>
      ) : (
        <OrdersKanbanClient
          initialOrders={orders as any}
          audioIntervalSeconds={settings?.notificationAudioInterval || 0}
          autoPrintOnAccept={Boolean((settings as any)?.autoPrintOnAccept)}
          catalogProducts={catalogProducts}
        />
      )}
    </div>
  );
}
