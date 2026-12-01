import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { EditableFont, UnicodeFormat } from '../types/font';

interface FontSettingsModalProps {
  font: EditableFont;
  unicodeFormat: UnicodeFormat;
  onUnicodeFormatChange: (fmt: UnicodeFormat) => void;
  onUpdateFontMeta: (updates: {
    familyName: string;
    styleName: string;
    ascender: number;
    descender: number;
    xHeight: number;
  }) => void;
  onClose: () => void;
}

export const FontSettingsModal: React.FC<FontSettingsModalProps> = ({
  font,
  unicodeFormat,
  onUnicodeFormatChange,
  onUpdateFontMeta,
  onClose,
}) => {
  const [familyName, setFamilyName] = useState(font.familyName);
  const [styleName, setStyleName] = useState(font.styleName);
  const [ascender, setAscender] = useState(font.metrics.ascender);
  const [descender, setDescender] = useState(font.metrics.descender);
  const [xHeight, setXHeight] = useState(font.metrics.xHeight);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateFontMeta({
      familyName: familyName.trim() || 'FuenteES',
      styleName: styleName.trim() || 'Regular',
      ascender: Number.isFinite(ascender) ? Math.round(ascender) : font.metrics.ascender,
      descender: Number.isFinite(descender) ? Math.round(descender) : font.metrics.descender,
      xHeight: Number.isFinite(xHeight) ? Math.round(xHeight) : font.metrics.xHeight,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-700/80 bg-[#111620] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Ajustes de la fuente y visualización
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {/* Naming */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-300">Identificación</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Familia tipográfica
                </label>
                <input
                  type="text"
                  value={familyName}
                  onChange={(e) => setFamilyName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Estilo
                </label>
                <input
                  type="text"
                  value={styleName}
                  onChange={(e) => setStyleName(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-1.5 text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-800/80" />

          {/* Vertical Metrics */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-300">Métricas verticales</h3>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                Units per Em: {font.metrics.unitsPerEm}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Ascendente</label>
                <input
                  type="number"
                  value={ascender}
                  onChange={(e) => setAscender(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-800 bg-[#0B0E14] px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">x-height</label>
                <input
                  type="number"
                  value={xHeight}
                  onChange={(e) => setXHeight(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-800 bg-[#0B0E14] px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Descendente</label>
                <input
                  type="number"
                  value={descender}
                  onChange={(e) => setDescender(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-800 bg-[#0B0E14] px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="h-px bg-slate-800/80" />

          {/* Display Options (inspired by FontCreator Options dialog) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-semibold text-slate-300">Formato de código Unicode</h3>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-[#0B0E14] p-1">
              <button
                type="button"
                onClick={() => onUnicodeFormatChange('hex')}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                  unicodeFormat === 'hex'
                    ? 'bg-[#1C2436] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Hexadecimal (U+00F1)
              </button>
              <button
                type="button"
                onClick={() => onUnicodeFormatChange('dec')}
                className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                  unicodeFormat === 'dec'
                    ? 'bg-[#1C2436] text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Decimal (241)
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700/80 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
            >
              Guardar cambios
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
