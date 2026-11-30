"use client";

import { useEffect, useState, useTransition } from "react";
import {
  X,
  Calendar,
  Clock,
  User,
  Scissors,
  Users,
  Banknote,
  Loader2,
  UserPlus,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  createAgendaAppointment,
  getAdminAvailableSlots,
} from "@/app/actions/appointment-actions";
import { SearchSelect } from "@/components/ui/SearchSelect";
import type { SearchSelectOption } from "@/components/ui/SearchSelect";

export interface AgendaClientOption {
  id: string;
  name: string;
  phone: string;
}

export interface AgendaServiceOption {
  id: string;
  name: string;
  price: number;
  durationMin: number | null;
  isService: boolean;
}

export interface AgendaStaffOption {
  id: string;
  name: string;
  roleTitle: string;
}

interface NewAppointmentModalProps {
  isOpen: boolean;
  initialDateStr: string;
  todayStr: string;
  clients: AgendaClientOption[];
  services: AgendaServiceOption[];
  staffList: AgendaStaffOption[];
  onClose: () => void;
  onSuccess: () => void;
}

export function NewAppointmentModal({
  isOpen,
  initialDateStr,
  todayStr,
  clients,
  services,
  staffList,
  onClose,
  onSuccess,
}: NewAppointmentModalProps) {
  const [isPending, startTransition] = useTransition();
  const [clientMode, setClientMode] = useState<"existing" | "new">(
    clients.length > 0 ? "existing" : "new"
  );
  const [clientId, setClientId] = useState(clients[0]?.id || "");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");

  const [serviceId, setServiceId] = useState(services[0]?.id || "");
  const [staffId, setStaffId] = useState("");
  const [dateStr, setDateStr] = useState(initialDateStr);
  const [timeStr, setTimeStr] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "PIX" | "MONEY" | "CARD_DEBIT" | "CARD_CREDIT"
  >("PIX");
  const [notes, setNotes] = useState("");

  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotReason, setSlotReason] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setDateStr(initialDateStr >= todayStr ? initialDateStr : todayStr);
      setTimeStr("");
      setErrorMsg("");
    }
  }, [isOpen, initialDateStr, todayStr]);

  const selectedService = services.find((s) => s.id === serviceId);
  const durationMin = selectedService?.durationMin || 30;

  // Opções formatadas para o SearchSelect
  const serviceOptions: SearchSelectOption[] = services.map((s) => ({
    value: s.id,
    label: s.name,
    sublabel: `R$ ${s.price.toFixed(2).replace(".", ",")} · ${s.durationMin || 30}min`,
  }));

  useEffect(() => {
    if (!isOpen || !dateStr || dateStr < todayStr) return;

    let cancelled = false;
    setLoadingSlots(true);
    setSlotReason(null);

    getAdminAvailableSlots(dateStr, durationMin)
      .then((res: any) => {
        if (cancelled) return;
        const slots: string[] = res?.availableSlots || [];
        setAvailableSlots(slots);
        setSlotReason(slots.length === 0 ? res?.reason || null : null);
        if (slots.length > 0) {
          setTimeStr((prev) => (slots.includes(prev) ? prev : slots[0]));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAvailableSlots([]);
          setSlotReason("Não foi possível carregar os horários automáticos.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, dateStr, durationMin, todayStr]);

  if (!isOpen) return null;

  const isPastDate = dateStr < todayStr;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (isPastDate) {
      setErrorMsg("Não é possível agendar para datas anteriores a hoje.");
      return;
    }

    if (!serviceId) {
      setErrorMsg("Selecione um serviço.");
      return;
    }

    if (!timeStr) {
      setErrorMsg("Selecione ou informe um horário.");
      return;
    }

    // Validação frontend de horário retroativo no dia atual
    const chosenDateTime = new Date(`${dateStr}T${timeStr}:00-03:00`);
    if (chosenDateTime.getTime() < Date.now() - 60_000) {
      setErrorMsg("O horário escolhido já passou. Escolha um horário futuro.");
      return;
    }

    startTransition(async () => {
      const res = await createAgendaAppointment({
        dateStr,
        timeStr,
        serviceId,
        staffId: staffId || null,
        clientId: clientMode === "existing" ? clientId : null,
        newClientName: clientMode === "new" ? newClientName : null,
        newClientPhone: clientMode === "new" ? newClientPhone : null,
        paymentMethod,
        notes: notes.trim() || null,
      });

      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setNewClientName("");
        setNewClientPhone("");
        setNotes("");
        onSuccess();
        onClose();
      }
    });
  };

  const fmtBrl = (v: number) =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-apt-title"
        className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100">
          <div>
            <h2
              id="new-apt-title"
              className="font-black text-gray-900 text-base flex items-center gap-2"
            >
              <Calendar size={18} className="text-blue-600" />
              Novo Agendamento
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              O agendamento será salvo na Agenda e na Central de Pedidos.
            </p>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition"
          >
            <X size={18} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 px-5 py-4 space-y-4">
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Cliente */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <User size={13} className="text-blue-600" />
                Cliente
              </label>
              {clients.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setClientMode((prev) => (prev === "existing" ? "new" : "existing"))
                  }
                  className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <UserPlus size={12} />
                  {clientMode === "existing" ? "Cadastrar rápido" : "Selecionar existente"}
                </button>
              )}
            </div>

            {clientMode === "existing" && clients.length > 0 ? (
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Nome do cliente *"
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="tel"
                  value={newClientPhone}
                  onChange={(e) => setNewClientPhone(e.target.value)}
                  placeholder="WhatsApp (ex: 11999999999) *"
                  className="w-full p-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            )}
          </div>

          {/* Serviço */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
              <Scissors size={13} className="text-purple-600" />
              Serviço / Item
            </label>
            {services.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                Nenhum serviço ou produto ativo cadastrado.
              </p>
            ) : (
              <SearchSelect
                options={serviceOptions}
                value={serviceId}
                onChange={setServiceId}
                placeholder="Buscar serviço / produto..."
                emptyMessage="Nenhum serviço encontrado."
              />
            )}
          </div>

          {/* Profissional / Staff */}
          {staffList.length > 0 && (
            <div className="space-y-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Users size={13} className="text-emerald-600" />
                Profissional (Opcional)
              </label>
              <select
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Qualquer profissional</option>
                {staffList.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.roleTitle})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Data e Horários Livres (Slot Engine) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar size={13} className="text-blue-600" />
                Data
              </label>
              <input
                type="date"
                min={todayStr}
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
                <Clock size={13} className="text-amber-600" />
                Horário
              </label>
              <input
                type="time"
                value={timeStr}
                onChange={(e) => setTimeStr(e.target.value)}
                className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>

          {/* Sugestões do Slot Engine */}
          <div className="bg-gray-50 rounded-xl p-3 border border-gray-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider">
                Horários livres ({durationMin} min)
              </span>
              {loadingSlots && <Loader2 size={13} className="animate-spin text-blue-600" />}
            </div>
            {availableSlots.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                {availableSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeStr(slot)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition border ${
                      timeStr === slot
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-white text-gray-700 border-gray-200 hover:border-blue-300"
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            ) : (
              !loadingSlots && (
                <p className="text-[11px] text-gray-500">
                  {slotReason || "Nenhum slot automático livre. Você pode definir um horário manual futuro acima."}
                </p>
              )
            )}
          </div>

          {/* Pagamento */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
              <Banknote size={13} className="text-emerald-600" />
              Forma de Pagamento
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              className="w-full p-2.5 border border-gray-200 rounded-xl text-sm font-medium bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="PIX">Pix</option>
              <option value="MONEY">Dinheiro</option>
              <option value="CARD_DEBIT">Cartão de Débito</option>
              <option value="CARD_CREDIT">Cartão de Crédito</option>
            </select>
          </div>

          {/* Observações */}
          <div className="space-y-1.5">
            <label className="text-xs font-black text-gray-700 uppercase tracking-wider">
              Observações (Opcional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Detalhes do atendimento..."
              className="w-full p-2.5 border border-gray-200 rounded-xl text-xs resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Footer Submit */}
          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending || isPastDate || services.length === 0}
              className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition disabled:opacity-50 flex items-center justify-center gap-1.5 shadow-sm"
            >
              {isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <CheckCircle2 size={14} />
              )}
              Salvar Agendamento
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
