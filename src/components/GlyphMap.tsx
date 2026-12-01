import React, { useMemo } from 'react';
import { ArrowRight, Check, Filter, Search } from 'lucide-react';
import type { EditableGlyph, FontMetrics, UnicodeFormat } from '../types/font';
import { commandsToSvgD } from '../utils/pathMath';
import { formatUnicode, SPANISH_CHAR_BY_UNICODE, SPANISH_ESSENTIAL_CHARS } from '../utils/spanishChars';

export type GlyphFilterMode = 'all' | 'spanish_missing';

interface GlyphMapProps {
  glyphs: EditableGlyph[];
  metrics: FontMetrics;
  selectedGlyphId: string;
  onSelectGlyph: (glyphId: string) => void;
  filterMode: GlyphFilterMode;
  onFilterModeChange: (mode: GlyphFilterMode) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  unicodeFormat: UnicodeFormat;
  onJumpNextMissing: () => void;
  missingSpanishCount: number;
}

const GlyphThumbnail: React.FC<{
  glyph: EditableGlyph;
  metrics: FontMetrics;
  isMissingSpanish: boolean;
}> = React.memo(({ glyph, metrics, isMissingSpanish }) => {
  const d = useMemo(() => commandsToSvgD(glyph.commands, 1), [glyph.commands]);

  if (glyph.commands.length === 0) {
    if (isMissingSpanish) {
      return (
        <div className="flex h-full w-full items-center justify-center select-none">
          <span className="text-xl font-semibold text-red-400/70 leading-none">
            {glyph.char}
          </span>
        </div>
      );
    }
    return (
      <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-600 select-none">
        {glyph.unicode === 0x20 ? '␣' : 'vacío'}
      </div>
    );
  }

  const upm = metrics.unitsPerEm || 1000;
  const asc = metrics.ascender || Math.round(upm * 0.8);
  const desc = metrics.descender || -Math.round(upm * 0.2);
  const totalH = Math.max(asc - desc, upm);
  const padY = totalH * 0.14;
  const advW = Math.max(glyph.advanceWidth || upm * 0.55, upm * 0.35);
  const padX = Math.max(upm * 0.14, advW * 0.18);

  const minX = -padX;
  const minY = -(asc + padY);
  const viewW = advW + padX * 2;
  const viewH = totalH + padY * 2;

  return (
    <svg
      viewBox={`${minX} ${minY} ${viewW} ${viewH}`}
      className="h-full w-full overflow-visible"
      aria-hidden="true"
    >
      <path d={d} fill="currentColor" fillRule="nonzero" />
    </svg>
  );
});

export const GlyphMap: React.FC<GlyphMapProps> = ({
  glyphs,
  metrics,
  selectedGlyphId,
  onSelectGlyph,
  filterMode,
  onFilterModeChange,
  searchQuery,
  onSearchQueryChange,
  unicodeFormat,
  onJumpNextMissing,
  missingSpanishCount,
}) => {
  const spanishOrderMap = useMemo(() => {
    const map = new Map<number, number>();
    SPANISH_ESSENTIAL_CHARS.forEach((s, idx) => map.set(s.unicode, idx));
    return map;
  }, []);

  const filteredGlyphs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    let list = glyphs;
    if (filterMode === 'spanish_missing') {
      list = glyphs
        .filter((g) => g.unicode !== null && SPANISH_CHAR_BY_UNICODE.has(g.unicode))
        .sort((a, b) => {
          const aMissing = a.commands.length === 0 ? 0 : 1;
          const bMissing = b.commands.length === 0 ? 0 : 1;
          if (aMissing !== bMissing) return aMissing - bMissing;
          const aOrder = a.unicode !== null ? (spanishOrderMap.get(a.unicode) ?? 99) : 99;
          const bOrder = b.unicode !== null ? (spanishOrderMap.get(b.unicode) ?? 99) : 99;
          return aOrder - bOrder;
        });
    }

    if (!q) return list;

    return list.filter((g) => {
      if (g.char && g.char.toLowerCase() === q) return true;
      if (g.name.toLowerCase().includes(q)) return true;
      if (g.unicode !== null) {
        const hex = g.unicode.toString(16).toLowerCase().padStart(4, '0');
        if (hex.includes(q.replace(/^u\+/, ''))) return true;
        if (String(g.unicode).includes(q)) return true;
      }
      return false;
    });
  }, [glyphs, filterMode, searchQuery, spanishOrderMap]);

  const totalSpanish = SPANISH_ESSENTIAL_CHARS.length;
  const readySpanish = totalSpanish - missingSpanishCount;

  return (
    <aside className="flex w-76 xl:w-80 shrink-0 flex-col border-r border-[#1E293B] bg-[#131A26] min-h-0">
      {/* Header & Filter Controls */}
      <div className="shrink-0 space-y-2.5 border-b border-[#1E293B] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold text-[#F8FAFC] whitespace-nowrap">
            Mapa de glifos
          </h2>
          <span
            className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap ${
              missingSpanishCount > 0
                ? 'bg-[#DC2626] text-white'
                : 'bg-emerald-600/90 text-white'
            }`}
          >
            {missingSpanishCount} faltantes
          </span>
        </div>

        {/* Toggle Faltantes en Español vs Todos */}
        <div className="flex items-center gap-1 rounded-lg border border-[#1E293B] bg-[#0B0F17] p-1">
          <button
            type="button"
            onClick={() =>
              onFilterModeChange(
                filterMode === 'spanish_missing' ? 'all' : 'spanish_missing'
              )
            }
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filterMode === 'spanish_missing'
                ? 'bg-[#450A0A] text-red-200 ring-1 ring-inset ring-[#991B1B]'
                : 'text-slate-300 hover:bg-[#131A26] hover:text-white'
            }`}
          >
            <Filter className="h-3.5 w-3.5 text-red-400 shrink-0" />
            <span>Faltantes en Español</span>
          </button>
          <button
            type="button"
            onClick={() => onFilterModeChange('all')}
            className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-[#1E293B] text-[#F8FAFC]'
                : 'text-[#94A3B8] hover:text-[#F8FAFC]'
            }`}
          >
            Todos
          </button>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Buscar carácter o U+..."
            className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] py-1.5 pl-8 pr-3 text-xs text-[#F8FAFC] placeholder-slate-500 focus:border-[#3B82F6] focus:outline-none"
          />
        </div>
      </div>

      {/* Glyph Grid */}
      <div className="flex-1 overflow-y-auto p-3">
        {filteredGlyphs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <p className="text-xs font-medium text-[#94A3B8]">
              No se encontraron glifos
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Prueba con otro carácter o código Unicode.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1.5">
            {filteredGlyphs.map((glyph) => {
              const isSelected = glyph.id === selectedGlyphId;
              const isSpanish = glyph.unicode !== null && SPANISH_CHAR_BY_UNICODE.has(glyph.unicode);
              const isMissingSpanish = isSpanish && glyph.commands.length === 0;
              const isReadySpanish = isSpanish && glyph.commands.length > 0;

              let tileClasses =
                'border-[#1E293B] bg-[#0F1522] text-slate-200 hover:border-slate-600 hover:bg-[#172033]';
              if (isSelected) {
                tileClasses = isMissingSpanish
                  ? 'border-red-400 bg-[#450A0A] text-white ring-1 ring-red-400/70'
                  : 'border-[#3B82F6] bg-[#172540] text-white ring-1 ring-[#3B82F6]/60';
              } else if (isMissingSpanish) {
                tileClasses =
                  'border-[#991B1B] bg-[#450A0A]/80 text-red-200 hover:border-red-500 hover:bg-[#450A0A]';
              } else if (isReadySpanish) {
                tileClasses =
                  'border-emerald-500/40 bg-emerald-950/25 text-slate-100 hover:border-emerald-400/70';
              }

              return (
                <button
                  key={glyph.id}
                  type="button"
                  onClick={() => onSelectGlyph(glyph.id)}
                  title={`${glyph.char || glyph.name} (${formatUnicode(glyph.unicode, unicodeFormat)})`}
                  className={`flex flex-col items-center overflow-hidden rounded-lg border px-1 py-1.5 text-center transition-colors focus-visible:outline-2 focus-visible:outline-[#3B82F6] ${tileClasses}`}
                >
                  {/* Unicode top row */}
                  <div className="flex w-full items-center justify-between px-0.5 text-[9px] font-mono tabular-nums text-[#94A3B8]">
                    <span className="truncate w-full text-center">
                      {formatUnicode(glyph.unicode, unicodeFormat)}
                    </span>
                    {isReadySpanish && (
                      <Check className="h-2.5 w-2.5 shrink-0 text-emerald-400" />
                    )}
                  </div>

                  {/* Vector miniature */}
                  <div className="my-0.5 h-10 w-full">
                    <GlyphThumbnail
                      glyph={glyph}
                      metrics={metrics}
                      isMissingSpanish={isMissingSpanish}
                    />
                  </div>

                  {/* Glyph name bottom row */}
                  <span className="w-full truncate text-[10px] text-[#94A3B8]">
                    {glyph.char && glyph.char !== ' ' ? glyph.char : glyph.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Spanish Coverage Progress & Next Missing */}
      <div className="shrink-0 border-t border-[#1E293B] bg-[#0F1522] px-3.5 py-2.5">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-[#94A3B8]">Progreso Español</span>
          <span
            className={`font-mono font-semibold tabular-nums ${
              missingSpanishCount > 0 ? 'text-red-400' : 'text-emerald-400'
            }`}
          >
            {readySpanish} / {totalSpanish}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#1E293B]">
          <div
            className={`h-full transition-all duration-200 ${
              missingSpanishCount === 0 ? 'bg-emerald-500' : 'bg-[#2563EB]'
            }`}
            style={{ width: `${(readySpanish / totalSpanish) * 100}%` }}
          />
        </div>
        {missingSpanishCount > 0 && (
          <button
            type="button"
            onClick={onJumpNextMissing}
            className="mt-2 flex w-full items-center justify-between rounded-lg border border-[#991B1B] bg-[#450A0A]/50 px-2.5 py-1.5 text-[11px] font-medium text-red-200 hover:bg-[#450A0A] transition-colors"
          >
            <span>Siguiente faltante</span>
            <ArrowRight className="h-3.5 w-3.5 text-red-400" />
          </button>
        )}
      </div>
    </aside>
  );
};
