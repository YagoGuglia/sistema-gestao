"use client";

import { useState } from "react";
import { 
  Plus, 
  Search, 
  Filter, 
  Trash2, 
  Edit3, 
  Package, 
  Layers,
  AlertTriangle,
  ArrowLeftRight
} from "lucide-react";
import { Drawer } from "./Drawer";
import { ProductForm } from "./ProductForm";
import { ConfirmationModal } from "./ConfirmationModal";
import { deleteProduct, getProduct } from "@/app/actions/product-actions";
import { cn } from "@/lib/utils";
import Link from "next/link";

import { ProductionModal } from "./admin/ProductionModal";
import { StockScanModal } from "./admin/StockScanModal";
import { Wrench, Sparkles } from "lucide-react";

interface ProductListItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  stock: number;
  minStock: number;
  unit?: string;
  isRawMaterial: boolean;
  ingredients?: any[];
}

interface ProductListClientProps {
  initialProducts: ProductListItem[];
  availableInsumos: any[];
  defaultMinStock?: number;
  decimalSeparator?: string;
}

export function ProductListClient({ 
  initialProducts, 
  availableInsumos,
  defaultMinStock = 10,
  decimalSeparator = "."
}: ProductListClientProps) {
  const [products, setProducts] = useState(initialProducts);
  const [searchTerm, setSearchTerm] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isScanModalOpen, setIsScanModalOpen] = useState(false);
  const [productionProduct, setProductionProduct] = useState<any | null>(null);
  const [editingProduct, setEditingProduct] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  
  // Estados para Modal de Confirmação
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isFormDirty, setIsFormDirty] = useState(false);

  const [filterType, setFilterType] = useState<"ALL" | "PRODUCT" | "RAW_MATERIAL">("ALL");

  const filtered = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ).filter(p => {
    if (filterType === "PRODUCT") return !p.isRawMaterial;
    if (filterType === "RAW_MATERIAL") return p.isRawMaterial;
    return true;
  });

  const finalProducts = filtered.filter(p => !p.isRawMaterial);
  const rawMaterials = filtered.filter(p => p.isRawMaterial);

  const handleEdit = async (id: string) => {
    setLoading(true);
    const product = await getProduct(id);
    setEditingProduct(product);
    setIsDrawerOpen(true);
    setLoading(false);
  };

  const handleOpenProduction = async (id: string) => {
    setLoading(true);
    const product = await getProduct(id);
    setProductionProduct(product);
    setLoading(false);
  };

  const handleCloseDrawer = () => {
    if (isFormDirty) {
      setShowConfirmModal(true);
    } else {
      forceCloseDrawer();
    }
  };

  const forceCloseDrawer = () => {
    setIsDrawerOpen(false);
    setEditingProduct(null);
    setIsFormDirty(false);
    setShowConfirmModal(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este item?")) return;
    const res = await deleteProduct(id);
    if (res.error) alert(res.error);
    else setProducts(products.filter(p => p.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Modal Customizado de Confirmação */}
      <ConfirmationModal 
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={forceCloseDrawer}
        title="Alterações não salvas!"
        message="Você fez mudanças que serão perdidas se fechar agora. Tem certeza?"
        confirmLabel="Sim, Fechar"
        cancelLabel="Voltar ao formulário"
      />

      {/* Modal de Scan Inteligente OCR */}
      <StockScanModal
        isOpen={isScanModalOpen}
        onClose={() => setIsScanModalOpen(false)}
        products={products.map(p => ({
          id: p.id,
          name: p.name,
          unit: p.unit,
          isRawMaterial: p.isRawMaterial
        }))}
        onSuccess={() => window.location.reload()}
      />

      {/* Modal de Produção / Montagem de Lote */}
      <ProductionModal 
        isOpen={!!productionProduct}
        onClose={() => setProductionProduct(null)}
        product={productionProduct}
        onSuccess={() => window.location.reload()}
      />

      <header className="space-y-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">Estoque e Produtos</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Gerencie seu catálogo de vendas, matérias-primas e montagem de lote.</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
          <button
            onClick={() => setIsScanModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-lg font-bold transition-all duration-200 shadow-sm active:scale-[0.98] text-sm"
          >
            <Sparkles size={18} className="text-yellow-300" />
            Scan / Nota
          </button>

          <button 
            onClick={() => { setEditingProduct(null); setIsDrawerOpen(true); setIsFormDirty(false); }}
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-violet-600 to-fuchsia-600 dark:from-violet-500 dark:to-fuchsia-500 hover:brightness-110 text-white px-5 py-2.5 rounded-lg font-bold transition-all duration-200 shadow-sm shadow-violet-500/20 active:scale-[0.98] text-sm"
          >
            <Plus size={20} />
            Novo Item
          </button>
        </div>
      </header>

      {/* Busca e Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white dark:bg-slate-900/70 dark:backdrop-blur-md p-3 lg:p-4 rounded-xl shadow-sm border border-[#E2E8F0] dark:border-white/10">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por nome ou descrição..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-slate-200 dark:border-white/10 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 focus:border-violet-500 transition-all duration-200 font-medium text-sm"
          />
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as "ALL" | "PRODUCT" | "RAW_MATERIAL")}
          className="px-4 py-2.5 border border-slate-200 dark:border-white/10 rounded-lg bg-white dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 outline-none transition-all duration-200 font-bold text-sm cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-violet-500/40"
        >
          <option value="ALL">Todos os Tipos</option>
          <option value="PRODUCT">Produtos de Revenda</option>
          <option value="RAW_MATERIAL">Insumos/Matérias-primas</option>
        </select>
      </div>

      <div className="space-y-8">
        {(filterType === "ALL" || filterType === "PRODUCT") && (
          <ProductSection 
            title="Produtos de Revenda" 
            items={finalProducts} 
            icon={<Package className="text-blue-600" size={20} />} 
            onEdit={handleEdit} 
            onDelete={handleDelete}
            onProduce={handleOpenProduction}
            badgeColor="bg-blue-100 text-blue-700"
          />
        )}
        
        {(filterType === "ALL" || filterType === "RAW_MATERIAL") && (
          <ProductSection 
            title="Matérias-primas e Insumos" 
            items={rawMaterials} 
            icon={<Layers className="text-amber-600" size={20} />} 
            onEdit={handleEdit} 
            onDelete={handleDelete}
            badgeColor="bg-amber-100 text-amber-700"
          />
        )}
      </div>

      {/* Drawer Lateral */}
      <Drawer 
        isOpen={isDrawerOpen} 
        onClose={handleCloseDrawer}
        title={editingProduct ? "Editar Item" : "Novo Item"}
      >
        <div key={editingProduct?.id || "new"}>
          <ProductForm 
            initialData={editingProduct} 
            availableInsumos={availableInsumos} 
            defaultMinStock={defaultMinStock}
            onDirtyChange={setIsFormDirty}
            onSuccess={() => {
                setIsFormDirty(false); // Limpar estado dirty ao salvar
                forceCloseDrawer();
                window.location.reload(); 
            }}
          />
        </div>
      </Drawer>

      {loading && (
        <div className="fixed inset-0 bg-white/20 backdrop-blur-[1px] z-[100] flex items-center justify-center cursor-wait" />
      )}
    </div>
  );
}

function formatUnitQuantity(val: number): string {
  if (val === null || val === undefined || isNaN(val)) return "0";
  return Number(val).toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function ProductSection({ title, items, icon, onEdit, onDelete, onProduce, badgeColor }: any) {
  return (
    <section>
      <div className="flex items-center gap-2 mb-3 lg:mb-4">
        {icon}
        <h2 className="text-base lg:text-lg font-bold text-gray-800">{title}</h2>
        <span className={cn("text-[10px] px-2 py-0.5 rounded-full font-bold", badgeColor)}>
          {items.length} itens
        </span>
      </div>

      {/* Desktop: Table */}
      <div className="hidden md:block bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50/50 border-b border-gray-100 text-gray-400 text-[10px] tracking-wider uppercase font-bold">
            <tr>
              <th className="px-6 py-4">Item</th>
              <th className="px-6 py-4 text-center">Tipo</th>
              <th className="px-6 py-4">Estoque</th>
              <th className="px-6 py-4">Preço</th>
              <th className="px-6 py-4 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 italic">
            {items.length === 0 ? (
              <tr><td colSpan={5} className="px-6 py-12 text-center text-gray-400 text-xs">Sem resultados para esta categoria.</td></tr>
            ) : items.map((p: any) => {
              const isLowStock = p.stock < p.minStock;
              const unit = p.unit || "UN";
              return (
                <tr key={p.id} className="hover:bg-gray-50/50 transition border-b border-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden border shadow-sm shrink-0">
                        {p.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                        ) : (
                          <Package size={18} className="text-gray-300" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-gray-900 text-sm truncate">{p.name}</div>
                        <div className="text-[10px] text-gray-400 truncate max-w-[150px]">{p.description}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={cn(
                      "text-[9px] uppercase font-bold tracking-widest px-2 py-1 rounded",
                      p.isRawMaterial ? "text-amber-600 bg-amber-50" : "text-blue-600 bg-blue-50"
                    )}>
                      {p.isRawMaterial ? "Insumo" : "Produto"}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          isLowStock ? "bg-red-500 animate-pulse" : "bg-green-500"
                        )} title={isLowStock ? "Estoque Baixo" : "Estoque OK"} />
                        <span className={cn("text-sm font-bold", isLowStock ? "text-red-600" : "text-gray-700")}>
                          {formatUnitQuantity(p.stock)} <span className="text-xs text-gray-400 font-bold uppercase">{unit}</span>
                        </span>
                      </div>
                      {isLowStock && (
                        <div className="flex items-center gap-1 mt-1">
                          <AlertTriangle size={10} className="text-red-500" />
                          <span className="text-[10px] text-red-500 font-medium">Min {formatUnitQuantity(p.minStock)} {unit}</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-gray-900">R$ {p.price.toFixed(2)}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {!p.isRawMaterial && onProduce && (
                        <button
                          onClick={() => onProduce(p.id)}
                          className="px-2.5 py-1 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-lg text-xs font-bold transition flex items-center gap-1 mr-1"
                          title="Montar / Produzir Lote deste produto"
                        >
                          <Wrench size={14} />
                          Produzir
                        </button>
                      )}

                      <Link
                        href={`/admin/produtos/ajuste/${p.id}`}
                        className="p-2 text-gray-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition"
                        title="Ajustar Estoque"
                      >
                        <Plus size={18} />
                      </Link>
                      <button 
                        onClick={() => onEdit(p.id)}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                      >
                        <Edit3 size={18} />
                      </button>
                      <button 
                        onClick={() => onDelete(p.id)}
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile: Cards */}
      <div className="md:hidden space-y-3">
        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-400 text-xs">Sem resultados para esta categoria.</div>
        ) : items.map((p: any) => {
          const isLowStock = p.stock < p.minStock;
          const unit = p.unit || "UN";
          return (
            <div key={p.id} className="bg-white rounded-2xl border border-gray-200 p-4 shadow-sm">
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center overflow-hidden border shadow-sm shrink-0">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <Package size={20} className="text-gray-300" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-gray-900 text-sm truncate">{p.name}</div>
                      <div className="text-[10px] text-gray-400 truncate">{p.description}</div>
                    </div>
                    <span className="text-sm font-black text-gray-900 shrink-0">R$ {p.price.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-2">
                    <span className={cn(
                      "text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded",
                      p.isRawMaterial ? "text-amber-600 bg-amber-50" : "text-blue-600 bg-blue-50"
                    )}>
                      {p.isRawMaterial ? "Insumo" : "Produto"}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className={cn(
                        "w-2 h-2 rounded-full",
                        isLowStock ? "bg-red-500 animate-pulse" : "bg-green-500"
                      )} />
                      <span className={cn("text-xs font-bold", isLowStock ? "text-red-600" : "text-gray-600")}>
                        {formatUnitQuantity(p.stock)} {unit}
                      </span>
                    </div>
                    {isLowStock && (
                      <span className="text-[10px] text-red-500 font-medium flex items-center gap-0.5">
                        <AlertTriangle size={10} /> Min {formatUnitQuantity(p.minStock)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Ações Mobile */}
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                {!p.isRawMaterial && onProduce && (
                  <button
                    onClick={() => onProduce(p.id)}
                    className="flex-1 py-2 bg-amber-50 text-amber-700 hover:bg-amber-100 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1"
                  >
                    <Wrench size={14} />
                    Produzir
                  </button>
                )}
                <Link
                  href={`/admin/produtos/ajuste/${p.id}`}
                  className="flex-1 py-2 bg-gray-50 text-gray-600 hover:bg-gray-100 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1"
                >
                  <ArrowLeftRight size={14} />
                  Ajustar
                </Link>
                <button 
                  onClick={() => onEdit(p.id)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition"
                >
                  <Edit3 size={16} />
                </button>
                <button 
                  onClick={() => onDelete(p.id)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}


