import { prisma } from "@/lib/prisma";
import { Plus, Users, Building2, User as UserIcon } from "lucide-react";
import Link from "next/link";

export default async function ClientesPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight flex items-center gap-2">
            <Users className="text-violet-600 dark:text-violet-400" />
            Central de Clientes
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
            Gerencie o cadastro de pessoas físicas e jurídicas.
          </p>
        </div>
        
        <Link 
          href="/admin/clientes/novo"
          className="flex items-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 text-white px-5 py-2.5 rounded-lg font-bold hover:brightness-110 transition-all duration-200 shadow-sm shadow-violet-500/20 active:scale-[0.98] text-sm"
        >
          <Plus size={18} />
          Novo Cliente
        </Link>
      </header>

      {users.length === 0 ? (
        <div className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl border border-[#E2E8F0] dark:border-white/10 p-12 text-center shadow-sm">
          <div className="w-16 h-16 bg-slate-50 dark:bg-white/5 rounded-xl flex items-center justify-center mx-auto mb-4 border border-[#E2E8F0] dark:border-white/10">
             <Users size={24} className="text-slate-400" />
          </div>
          <h3 className="text-lg font-bold text-[#0F172A] dark:text-white tracking-tight mb-1">Nenhum cliente cadastrado</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 max-w-sm mx-auto">
            Comece a montar sua base criando seu primeiro cadastro de cliente.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {users.map(user => (
            <div key={user.id} className="bg-white dark:bg-slate-900/70 dark:backdrop-blur-md rounded-xl border border-[#E2E8F0] dark:border-white/10 p-5 shadow-sm hover:border-violet-300 dark:hover:border-violet-500/40 transition-all duration-200 group flex flex-col gap-4">
               
               <div className="flex gap-4 items-center">
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 
                    ${user.personType === "PJ" ? "bg-amber-100 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300" : "bg-violet-100 dark:bg-violet-500/15 text-violet-700 dark:text-violet-300"}`}>
                     {user.personType === "PJ" ? <Building2 size={22} /> : <UserIcon size={22} />}
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0F172A] dark:text-white text-base tracking-tight leading-tight line-clamp-1" title={user.tradeName || user.name}>
                       {user.tradeName || user.name}
                    </h3>
                    <div className="flex gap-2 items-center mt-0.5">
                       <span className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded-lg 
                         ${user.personType === "PJ" ? "bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-300" : "bg-violet-50 dark:bg-violet-500/15 text-violet-600 dark:text-violet-300"}`}>
                         {user.personType}
                       </span>
                       <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{user.document || "S/ Doc"}</span>
                    </div>
                  </div>
               </div>

               <div className="pt-3 border-t border-[#E2E8F0] dark:border-white/10 space-y-1">
                 <p className="text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">📞 {user.phone}</p>
                 <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                   📍 {user.address ? `${user.address} - ${user.neighborhood || ''} ${user.city ? `(${user.city})` : ''}` : 'Sem endereço'}
                 </p>
               </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
