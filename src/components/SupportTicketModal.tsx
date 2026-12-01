import React, { useRef, useState } from 'react';
import { CheckCircle2, Headphones, Paperclip, Send, X } from 'lucide-react';

export interface SupportTicketItem {
  code: string;
  subject: string;
  category: string;
  status: 'Resuelto' | 'Enviado';
}

interface SupportTicketModalProps {
  defaultEmail?: string;
  tickets: SupportTicketItem[];
  onSubmitTicket: (ticket: {
    category: string;
    priority: string;
    email: string;
    subject: string;
    description: string;
    attachmentName: string | null;
  }) => string;
  onClose: () => void;
}

export const SupportTicketModal: React.FC<SupportTicketModalProps> = ({
  defaultEmail,
  tickets,
  onSubmitTicket,
  onClose,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [category, setCategory] = useState('Carga o exportación .ttf/.otf/.woff');
  const [priority, setPriority] = useState('Normal');
  const [email, setEmail] = useState(defaultEmail || 'tipografia@estudio.es');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [createdCode, setCreatedCode] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      setError('Introduce un correo de contacto válido.');
      return;
    }
    if (subject.trim().length < 3) {
      setError('Escribe un asunto breve para tu ticket.');
      return;
    }
    if (description.trim().length < 6) {
      setError('Añade una descripción detallada del problema o consulta.');
      return;
    }

    setError('');
    const code = onSubmitTicket({
      category,
      priority,
      email: email.trim(),
      subject: subject.trim(),
      description: description.trim(),
      attachmentName,
    });
    setCreatedCode(code);
    setSubject('');
    setDescription('');
    setAttachmentName(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17]/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-[#1E293B] bg-[#131A26] shadow-2xl shadow-black/60 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1E293B] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-blue-500/30 bg-blue-950/50 text-[#3B82F6]">
              <Headphones className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#F8FAFC]">
                Generar ticket de soporte
              </h2>
              <p className="text-[11px] text-[#94A3B8]">
                Centro de ayuda GlifoES · Versión 1.4.0
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar modal de soporte"
            className="rounded-lg border border-[#1E293B] p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {createdCode && (
            <div className="flex items-center gap-2.5 rounded-lg border border-emerald-500/40 bg-emerald-950/35 px-4 py-3 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>
                Ticket <strong className="font-mono">{createdCode}</strong> registrado correctamente. Te responderemos pronto a tu correo.
              </span>
            </div>
          )}

          {/* Category & Priority */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Categoría
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="Carga o exportación .ttf/.otf/.woff">
                  Carga o exportación .ttf/.otf/.woff
                </option>
                <option value="Edición de nodos">Edición de nodos</option>
                <option value="Importación SVG">Importación SVG</option>
                <option value="Métricas y ancho de avance">Métricas y ancho de avance</option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Prioridad
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              >
                <option value="Baja">Baja</option>
                <option value="Normal">Normal</option>
                <option value="Alta">Alta</option>
                <option value="Urgente">Urgente</option>
              </select>
            </div>
          </div>

          {/* Contact Email & Subject */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Correo de contacto
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tipografia@estudio.es"
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                Asunto
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ej. Error al exportar fuente con diéresis"
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          {/* Detailed Description */}
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Descripción detallada
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe el comportamiento esperado, la fuente utilizada y los pasos para reproducirlo..."
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none resize-none"
            />
          </div>

          {/* Optional Attachment */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-[#1E293B] bg-[#0B0F17]/70 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Paperclip className="h-4 w-4 shrink-0 text-[#94A3B8]" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-200 truncate">
                  Adjuntar archivo de fuente o captura (opcional)
                </p>
                <p className="text-[11px] text-[#94A3B8] truncate">
                  {attachmentName
                    ? `Adjunto: ${attachmentName}`
                    : 'Ningún archivo seleccionado (.ttf, .otf, .woff, .svg, .png)'}
                </p>
              </div>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".ttf,.otf,.woff,.svg,.png,.jpg,.jpeg"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) setAttachmentName(f.name);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Seleccionar archivo
            </button>
          </div>

          {error && <p className="text-xs text-red-400">{error}</p>}

          {/* Recent Tickets */}
          <div className="space-y-2 border-t border-[#1E293B] pt-4">
            <h3 className="text-xs font-semibold text-[#94A3B8]">Tickets recientes</h3>
            <div className="space-y-1.5 max-h-28 overflow-y-auto">
              {tickets.map((t) => (
                <div
                  key={t.code}
                  className="flex items-center justify-between gap-3 rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[#94A3B8] shrink-0">{t.code}</span>
                    <span className="text-slate-200 truncate">{t.subject}</span>
                  </div>
                  <span
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                      t.status === 'Resuelto'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-blue-500/20 text-blue-300'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#1E293B] bg-[#0B0F17] px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              Enviar ticket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
