import { redirect } from "next/navigation";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { Sidebar } from "@/components/Sidebar";
import { VitriniaBrandLoader } from "@/components/common/VitriniaBrandLoader";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email! },
    include: { tenant: { select: { slug: true, name: true } } },
  });

  if (dbUser?.role === "SUPERADMIN") {
    redirect("/superadmin");
  }

  if (!dbUser?.tenantId || !dbUser.tenant) {
    redirect("/#planos");
  }

  const tenantSlug = dbUser.tenant.slug;
  const storeName = dbUser.tenant.name;

  return (
    <div className="vitrinia-admin flex h-screen bg-[#F8FAFC] dark:bg-[#0B1120] text-[#0F172A] dark:text-[#F8FAFC] overflow-hidden transition-colors duration-200">
      <Sidebar tenantSlug={tenantSlug} storeName={storeName} />
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="flex-1 p-4 pt-18 lg:pt-8 lg:p-8">
          <Suspense fallback={<VitriniaBrandLoader />}>{children}</Suspense>
        </div>
      </main>
    </div>
  );
}
