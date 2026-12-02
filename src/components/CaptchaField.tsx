import React from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import type { CaptchaChallenge } from '../lib/captcha';

interface CaptchaFieldProps {
  challenge: CaptchaChallenge;
  value: string;
  onValueChange: (value: string) => void;
  onRefresh: () => void;
  honeypotValue: string;
  onHoneypotChange: (value: string) => void;
  idPrefix: string;
}

/**
 * Reto anti-bots visual (suma aleatoria) con botón de refrescar y campo
 * oculto tipo honeypot que bloquea a los bots que rellenan formularios.
 */
export const CaptchaField: React.FC<CaptchaFieldProps> = ({
  challenge,
  value,
  onValueChange,
  onRefresh,
  honeypotValue,
  onHoneypotChange,
  idPrefix,
}) => {
  return (
    <div>
      <label
        htmlFor={`${idPrefix}-captcha`}
        className="flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] mb-1.5"
      >
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
        Verificación anti-bots
      </label>

      <div className="flex items-center gap-2.5 rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2">
        <span
          className="font-mono text-sm font-semibold tabular-nums tracking-widest text-cyan-300 select-none"
          style={{ textShadow: '1px 1px 0 rgba(59,130,246,0.35)' }}
        >
          {challenge.question}
        </span>
        <input
          id={`${idPrefix}-captcha`}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={value}
          onChange={(e) => onValueChange(e.target.value)}
          placeholder="Resultado"
          className="w-20 rounded-md border border-[#1E293B] bg-[#131A26] px-2 py-1 text-center text-sm font-mono tabular-nums text-[#F8FAFC] placeholder-slate-600 focus:border-[#3B82F6] focus:outline-none"
        />
        <button
          type="button"
          onClick={onRefresh}
          title="Generar nuevo reto"
          aria-label="Generar nuevo reto de verificación"
          className="rounded-md p-1.5 text-[#94A3B8] hover:bg-slate-800 hover:text-white transition-colors shrink-0"
        >
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Honeypot: invisible para humanos, tentador para bots */}
      <div style={{ display: 'none' }} aria-hidden="true">
        <label htmlFor={`${idPrefix}-website`}>No rellenar este campo</label>
        <input
          id={`${idPrefix}-website`}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypotValue}
          onChange={(e) => onHoneypotChange(e.target.value)}
        />
      </div>
    </div>
  );
};
