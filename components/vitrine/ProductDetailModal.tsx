"use client";

import { useState, useEffect } from "react";
import {
  X,
  Minus,
  Plus,
  ShoppingBag,
  CalendarPlus,
  Clock,
  User,
  MessageSquare,
  AlertCircle,
} from "lucide-react";
import { BookingCalendarPicker } from "./BookingCalendarPicker";

export interface StoreProductItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  isService?: boolean;
  durationMin?: number | null;
}

export interface StoreStaffOption {
  id: string;
  name: string;
  roleTitle: string;
}

interface ProductDetailModalProps {
  product: StoreProductItem | null;
  slug: string;
  staffList?: StoreStaffOption[];
  primaryColor: string;
  onClose: () => void;
  onAddToCart: (item: {
    id: string;
    name: string;
    price: number;
    image: string | null;
    quantity: number;
    observation: string;
    isService?: boolean;
    durationMin?: number;
    scheduledAt?: string | null;
    staffId?: string | null;
    staffName?: string | null;
  }) => void;
}

export function ProductDetailModal({
  product,
  slug,
  staffList = [],
  primaryColor,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [observation, setObservation] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (product) {
      setQuantity(1);
      setObservation("");
      setSelectedStaffId("");
      setScheduledAt("");
      setErrorMsg("");
    }
  }, [product?.id]);

  if (!product) return null;

  const isService = Boolean(product.isService);
  const durationMin = product.durationMin || 30;
  const totalPrice = product.price * quantity;

  const fmtBrl = (v: number) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(v);

  const handleConfirm = () => {
    setErrorMsg("");

    if (isService && !scheduledAt) {
      setErrorMsg("Escolha a data e um horário disponível para agendar este serviço.");
      return;
    }

    const staffObj = staffList.find((s) => s.id === selectedStaffId);

    onAddToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      quantity,
      observation: observation.trim(),
      isService,
      durationMin,
      scheduledAt: isService ? scheduledAt : null,
      staffId: isService && selectedStaffId ? selectedStaffId : null,
      staffName: isService && staffObj ? staffObj.name : null,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Foto Ampliada */}
        <div className="relative w-full h-56 sm:h-64 bg-gray-100 shrink-0 flex items-center justify-center overflow-hidden">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          ) : isService ? (
            <CalendarPlus
              className="w-16 h-16 opacity-25"
              style={{ color: primaryColor }}
            />
          ) : (
            <ShoppingBag
              className="w-16 h-16 opacity-25"
              style={{ color: primaryColor }}
            />
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-white shadow-md flex items-center justify-center transition"
          >
            <X className="w-5 h-5" />
          </button>

          {isService && (
            <span className="absolute bottom-3 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-sm text-xs font-bold text-gray-800 shadow-sm">
              <Clock className="w-3.5 h-3.5" style={{ color: primaryColor }} />
              Duração: {durationMin} min
            </span>
          )}
        </div>

        {/* Corpo rolável */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-black text-gray-900 leading-tight">
                {product.name}
              </h2>
              <span
                className="text-xl font-black shrink-0"
                style={{ color: primaryColor }}
              >
                {fmtBrl(product.price)}
              </span>
            </div>
            {product.description && (
              <p className="text-sm text-gray-600 mt-2 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            )}
          </div>

          {/* Se for serviço: Profissional + Data/Horário */}
          {isService && (
            <div className="space-y-4">
              {staffList.length > 0 && (
                <div className="space-y-1.5">
                  <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5" style={{ color: primaryColor }} />
                    Profissional (Opcional)
                  </label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="w-full p-3 border border-gray-200 rounded-2xl text-sm font-medium bg-gray-50 focus:bg-white outline-none transition"
                  >
                    <option value="">Qualquer profissional disponível</option>
                    {staffList.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.roleTitle})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <BookingCalendarPicker
                slug={slug}
                durationMin={durationMin}
                value={scheduledAt}
                onChange={(val) => {
                  setScheduledAt(val);
                  if (val) setErrorMsg("");
                }}
              />
            </div>
          )}

          {/* Campo de Observação */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-gray-400" />
              Observação (opcional)
            </label>
            <textarea
              rows={2}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder={
                isService
                  ? "Ex: Preferência de atendimento, detalhes do serviço..."
                  : "Ex: Sem cebola, cor azul, embalagem para presente..."
              }
              className="w-full p-3 border border-gray-200 rounded-2xl text-sm bg-gray-50 focus:bg-white focus:border-gray-300 outline-none resize-none transition"
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-2 text-xs font-semibold text-red-600">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Rodapé fixo: Quantidade + Botão Adicionar */}
        <div className="p-4 sm:p-5 border-t border-gray-100 bg-white flex items-center gap-3 shrink-0">
          <div className="flex items-center border border-gray-200 rounded-2xl h-12 px-1 bg-gray-50">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-9 h-10 flex items-center justify-center text-gray-600 hover:text-gray-900 transition"
              aria-label="Diminuir quantidade"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-8 text-center text-sm font-black text-gray-900">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-9 h-10 flex items-center justify-center text-gray-600 hover:text-gray-900 transition"
              aria-label="Aumentar quantidade"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 h-12 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg hover:brightness-95 active:scale-[0.98] transition px-4"
            style={{ backgroundColor: primaryColor }}
          >
            {isService ? (
              <CalendarPlus className="w-4 h-4 shrink-0" />
            ) : (
              <ShoppingBag className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">
              {isService ? "Agendar" : "Adicionar à Sacola"} • {fmtBrl(totalPrice)}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
