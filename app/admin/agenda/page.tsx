import { AgendaClient } from "./AgendaClient";
import { getAppointments } from "@/app/actions/appointment-actions";
import { getGlobalSettings } from "@/app/actions/settings-actions";
import { prisma } from "@/lib/prisma";
import { requireTenant } from "@/lib/supabase/server";

export default async function AgendaPage() {
  const tenantId = await requireTenant();

  const [appointments, settings, clients, products, staffList] = await Promise.all([
    getAppointments(),
    getGlobalSettings(),
    prisma.user.findMany({
      where: { tenantId, role: "CUSTOMER" },
      select: { id: true, name: true, phone: true },
      orderBy: { name: "asc" },
    }),
    prisma.product.findMany({
      where: { tenantId, isRawMaterial: false },
      select: { id: true, name: true, price: true, durationMin: true, isService: true },
      orderBy: [{ isService: "desc" }, { name: "asc" }],
    }),
    prisma.staff.findMany({
      where: { tenantId, isActive: true },
      select: { id: true, name: true, roleTitle: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <AgendaClient
        appointments={appointments as any}
        cancellationHoursLimit={settings.cancellationHoursLimit}
        clients={clients}
        services={products}
        staffList={staffList}
      />
    </div>
  );
}
