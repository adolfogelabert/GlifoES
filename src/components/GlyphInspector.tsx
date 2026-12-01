import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignHorizontalJustifyCenter,
  Copy,
  FileUp,
  FlipHorizontal2,
  FlipVertical2,
  Layers,
  RotateCcw,
  RotateCw,
  Trash2,
  Wand2,
} from 'lucide-react';
import type {
  DiacriticKind,
  EditableGlyph,
  TransformParams,
  TransformScope,
} from '../types/font';
import { isIdentityTransform } from '../utils/pathMath';
import { SPANISH_CHAR_BY_UNICODE } from '../utils/spanishChars';

interface GlyphInspectorProps {
  glyph: EditableGlyph;
  allGlyphs: EditableGlyph[];
  transform: TransformParams;
  transformScope: TransformScope;
  onTransformChange: (next: TransformParams) => void;
  onTransformScopeChange: (scope: TransformScope) => void;
  onCommitTransform: () => void;
  onResetTransform: () => void;
  onAdvanceWidthChange: (width: number) => void;
  onAdvanceWidthCommit: () => void;
  onCloneFromGlyph: (sourceGlyphId: string, mode: 'replace' | 'append', rotate180?: boolean) => void;
  onSmartSpanishRepair: () => void;
  onAddDiacritic: (kind: DiacriticKind) => void;
  onImportSvg: (file: File, mode: 'replace' | 'append') => void;
  onCenterGlyph: () => void;
  onAutoFitAdvance: () => void;
  onRestoreOriginal: () => void;
  onClearGlyph: () => void;
}

export const GlyphInspector: React.FC<GlyphInspectorProps> = ({
  glyph,
  allGlyphs,
  transform,
  transformScope,
  onTransformChange,
  onTransformScopeChange,
  onCommitTransform,
  onResetTransform,
  onAdvanceWidthChange,
  onAdvanceWidthCommit,
  onCloneFromGlyph,
  onSmartSpanishRepair,
  onAddDiacritic,
  onImportSvg,
  onCenterGlyph,
  onAutoFitAdvance,
  onRestoreOriginal,
  onClearGlyph,
}) => {
  const svgInputRef = useRef<HTMLInputElement>(null);
  const [cloneMode, setCloneMode] = useState<'replace' | 'append'>('replace');
  const [svgMode, setSvgMode] = useState<'replace' | 'append'>('replace');
  const [selectedSourceId, setSelectedSourceId] = useState<string>('');
  const [isSvgDragOver, setIsSvgDragOver] = useState<boolean>(false);

  const spanishSpec = useMemo(
    () => (glyph.unicode !== null ? SPANISH_CHAR_BY_UNICODE.get(glyph.unicode) ?? null : null),
    [glyph.unicode]
  );

  const cloneableGlyphs = useMemo(
    () => allGlyphs.filter((g) => g.commands.length > 0 && g.name !== '.notdef'),
    [allGlyphs]
  );

  const suggestedBaseId = useMemo(() => {
    if (!spanishSpec) return null;
    if (spanishSpec.char === 'í') {
      const dotless = cloneableGlyphs.find((g) => g.unicode === 0x0131);
      if (dotless) return dotless.id;
    }
    return cloneableGlyphs.find((g) => g.char === spanishSpec.baseChar)?.id ?? null;
  }, [spanishSpec, cloneableGlyphs]);

  useEffect(() => {
    if (suggestedBaseId) {
      setSelectedSourceId(suggestedBaseId);
      return;
    }
    if (!selectedSourceId || !cloneableGlyphs.some((g) => g.id === selectedSourceId)) {
      setSelectedSourceId(cloneableGlyphs[0]?.id ?? '');
    }
  }, [glyph.id, suggestedBaseId, cloneableGlyphs]);

  const hasLayerSplit =
    glyph.lastLayerStart !== null &&
    glyph.lastLayerStart > 0 &&
    glyph.lastLayerStart < glyph.commands.length;

  const hasPendingTransform = !isIdentityTransform(transform);

  const handleSvgFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImportSvg(file, svgMode);
    e.target.value = '';
  };

  const handleSvgDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsSvgDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.name.toLowerCase().endsWith('.svg')) {
      onImportSvg(file, svgMode);
    }
  };

  return (
    <aside className="flex w-80 xl:w-84 shrink-0 flex-col gap-3.5 overflow-y-auto border-l border-[#1E293B] bg-[#131A26] p-3.5 min-h-0">
      {/* Contextual 1-Click Spanish Repair */}
      {spanishSpec && (
        <div className="rounded-xl border border-blue-500/30 bg-[#0F172A] p-3.5">
          <p className="text-xs font-semibold text-[#F8FAFC]">
            Reparación rápida «{spanishSpec.char}»
          </p>
          <p className="mt-0.5 text-[11px] text-[#94A3B8]">{spanishSpec.hint}</p>
          <button
            type="button"
            onClick={onSmartSpanishRepair}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3B82F6] transition-colors"
          >
            <Wand2 className="h-3.5 w-3.5" />
            {spanishSpec.actionType === 'invert'
              ? `Clonar «${spanishSpec.baseChar}» y rotar 180°`
              : `Auto-generar «${spanishSpec.char}»`}
          </button>
        </div>
      )}

      {/* Card 1: Clonar desde letra base */}
      <div className="rounded-xl border border-[#1E293B] bg-[#0F1522] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#F8FAFC]">Clonar desde letra base</h3>
          <div className="flex items-center rounded-md border border-[#1E293B] bg-[#0B0F17] p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setCloneMode('replace')}
              className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
                cloneMode === 'replace'
                  ? 'bg-[#1E293B] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Reemplazar
            </button>
            <button
              type="button"
              onClick={() => setCloneMode('append')}
              className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
                cloneMode === 'append'
                  ? 'bg-[#1E293B] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Combinar
            </button>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-[#94A3B8]">
          Copia la forma de otro glifo (ej. &quot;n&quot; para &quot;ñ&quot;, o &quot;?&quot; rotado 180° para &quot;¿&quot;).
        </p>

        <select
          value={selectedSourceId}
          onChange={(e) => setSelectedSourceId(e.target.value)}
          aria-label="Seleccionar letra base para clonar"
          className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
        >
          {cloneableGlyphs.map((g) => {
            const isSuggested = g.id === suggestedBaseId;
            const hex =
              g.unicode !== null
                ? `U+${g.unicode.toString(16).toUpperCase().padStart(4, '0')}`
                : '';
            return (
              <option key={g.id} value={g.id}>
                {g.char ? `${g.char} — ${g.name}` : g.name}
                {hex ? ` (${hex})` : ''}
                {isSuggested ? ' (Sugerida)' : ''}
              </option>
            );
          })}
        </select>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={!selectedSourceId}
            onClick={() => onCloneFromGlyph(selectedSourceId, cloneMode, false)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:border-[#3B82F6]/60 hover:bg-slate-800/80 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5 text-[#94A3B8]" />
            Clonar
          </button>
          <button
            type="button"
            disabled={!selectedSourceId}
            onClick={() => onCloneFromGlyph(selectedSourceId, cloneMode, true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-2 text-xs font-medium text-[#F8FAFC] hover:border-[#3B82F6]/60 hover:bg-slate-800/80 disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <RotateCw className="h-3.5 w-3.5 text-[#94A3B8]" />
            Clonar 180°
          </button>
        </div>
      </div>

      {/* Card 2: Importar SVG */}
      <div className="rounded-xl border border-[#1E293B] bg-[#0F1522] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#F8FAFC]">Importar SVG</h3>
          <div className="flex items-center rounded-md border border-[#1E293B] bg-[#0B0F17] p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => setSvgMode('replace')}
              className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
                svgMode === 'replace'
                  ? 'bg-[#1E293B] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Reemplazar
            </button>
            <button
              type="button"
              onClick={() => setSvgMode('append')}
              className={`rounded px-1.5 py-0.5 font-medium transition-colors ${
                svgMode === 'append'
                  ? 'bg-[#1E293B] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Añadir
            </button>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-[#94A3B8]">
          Sube un archivo .svg y convierte sus trazados al glifo actual.
        </p>

        <input
          ref={svgInputRef}
          type="file"
          accept=".svg,image/svg+xml"
          className="hidden"
          onChange={handleSvgFileChange}
        />

        <button
          type="button"
          onClick={() => svgInputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setIsSvgDragOver(true);
          }}
          onDragLeave={() => setIsSvgDragOver(false)}
          onDrop={handleSvgDrop}
          className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
            isSvgDragOver
              ? 'border-[#3B82F6] bg-blue-950/40 text-blue-200'
              : 'border-[#1E293B] bg-[#131A26] text-[#F8FAFC] hover:border-slate-600 hover:bg-slate-800/80'
          }`}
        >
          <FileUp className="h-3.5 w-3.5 text-[#94A3B8]" />
          Subir archivo .svg
        </button>

        {/* Quick Spanish Diacritics */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={() => onAddDiacritic('acute')}
            className="rounded-lg border border-[#1E293B] bg-[#0B0F17] py-1.5 text-[11px] font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors"
          >
            + ´ Agudo
          </button>
          <button
            type="button"
            onClick={() => onAddDiacritic('tilde')}
            className="rounded-lg border border-[#1E293B] bg-[#0B0F17] py-1.5 text-[11px] font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors"
          >
            + ~ Tilde
          </button>
          <button
            type="button"
            onClick={() => onAddDiacritic('dieresis')}
            className="rounded-lg border border-[#1E293B] bg-[#0B0F17] py-1.5 text-[11px] font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors"
          >
            + ¨ Diéresis
          </button>
        </div>
      </div>

      {/* Card 3: Transformar y métricas */}
      <div className="rounded-xl border border-[#1E293B] bg-[#0F1522] p-3.5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#F8FAFC]">Transformar y métricas</h3>
          <div className="flex items-center gap-2">
            {hasPendingTransform && (
              <button
                type="button"
                onClick={onCommitTransform}
                className="text-[11px] font-semibold text-[#3B82F6] hover:text-blue-400 transition-colors"
              >
                Fijar
              </button>
            )}
            <button
              type="button"
              onClick={hasPendingTransform ? onResetTransform : onRestoreOriginal}
              disabled={!hasPendingTransform && !glyph.isModified}
              className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-white disabled:opacity-35 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              Reiniciar
            </button>
          </div>
        </div>

        {/* Layer scope selector when diacritic / overlay added */}
        {hasLayerSplit && (
          <div className="space-y-1">
            <span className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
              <Layers className="h-3 w-3 text-[#3B82F6]" />
              Objetivo de edición
            </span>
            <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#1E293B] bg-[#0B0F17] p-0.5">
              <button
                type="button"
                onClick={() => onTransformScopeChange('all')}
                className={`rounded py-1 text-[11px] font-medium transition-colors ${
                  transformScope === 'all'
                    ? 'bg-[#1E293B] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Todo el glifo
              </button>
              <button
                type="button"
                onClick={() => onTransformScopeChange('layer')}
                className={`rounded py-1 text-[11px] font-medium transition-colors ${
                  transformScope === 'layer'
                    ? 'bg-[#2563EB]/25 text-blue-200 ring-1 ring-inset ring-[#3B82F6]/45'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                Última capa
              </button>
            </div>
          </div>
        )}

        {/* Mover X / Mover Y */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Mover X (u)</label>
            <input
              type="number"
              step={5}
              disabled={glyph.commands.length === 0}
              value={transform.dx}
              onChange={(e) =>
                onTransformChange({ ...transform, dx: Number(e.target.value) || 0 })
              }
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none disabled:opacity-40"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Mover Y (u)</label>
            <input
              type="number"
              step={5}
              disabled={glyph.commands.length === 0}
              value={transform.dy}
              onChange={(e) =>
                onTransformChange({ ...transform, dy: Number(e.target.value) || 0 })
              }
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none disabled:opacity-40"
            />
          </div>
        </div>

        {/* Escala (%) / Rotar (°) */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Escala (%)</label>
            <input
              type="number"
              min={10}
              max={300}
              step={1}
              disabled={glyph.commands.length === 0}
              value={transform.scale}
              onChange={(e) =>
                onTransformChange({
                  ...transform,
                  scale: Math.max(10, Math.min(300, Number(e.target.value) || 100)),
                })
              }
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none disabled:opacity-40"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1">Rotar (°)</label>
            <input
              type="number"
              min={-360}
              max={360}
              step={1}
              disabled={glyph.commands.length === 0}
              value={transform.rotation}
              onChange={(e) =>
                onTransformChange({
                  ...transform,
                  rotation: Math.max(-360, Math.min(360, Number(e.target.value) || 0)),
                })
              }
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none disabled:opacity-40"
            />
          </div>
        </div>

        {/* Sliders for Scale & Rotation */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px] font-mono text-[#94A3B8]">
            <span>Escala</span>
            <span>{transform.scale}%</span>
          </div>
          <input
            type="range"
            min={25}
            max={200}
            step={1}
            disabled={glyph.commands.length === 0}
            value={Math.max(25, Math.min(200, transform.scale))}
            onChange={(e) =>
              onTransformChange({ ...transform, scale: Number(e.target.value) })
            }
            className="studio-range w-full disabled:opacity-40"
          />

          <div className="grid grid-cols-5 gap-1 pt-0.5">
            {[-90, 180, 90].map((deg) => (
              <button
                key={deg}
                type="button"
                disabled={glyph.commands.length === 0}
                onClick={() =>
                  onTransformChange({
                    ...transform,
                    rotation: transform.rotation === deg ? 0 : deg,
                  })
                }
                className={`rounded-md border py-1 font-mono text-[11px] tabular-nums transition-colors disabled:opacity-40 ${
                  transform.rotation === deg
                    ? 'border-[#3B82F6] bg-[#2563EB]/25 text-blue-200'
                    : 'border-[#1E293B] bg-[#0B0F17] text-slate-300 hover:border-slate-600'
                }`}
              >
                {deg > 0 ? `+${deg}°` : `${deg}°`}
              </button>
            ))}
            <button
              type="button"
              disabled={glyph.commands.length === 0}
              onClick={() => onTransformChange({ ...transform, flipH: !transform.flipH })}
              title="Voltear horizontalmente"
              className={`inline-flex items-center justify-center rounded-md border py-1 transition-colors disabled:opacity-40 ${
                transform.flipH
                  ? 'border-[#3B82F6] bg-[#2563EB]/25 text-blue-200'
                  : 'border-[#1E293B] bg-[#0B0F17] text-slate-300 hover:border-slate-600'
              }`}
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={glyph.commands.length === 0}
              onClick={() => onTransformChange({ ...transform, flipV: !transform.flipV })}
              title="Voltear verticalmente"
              className={`inline-flex items-center justify-center rounded-md border py-1 transition-colors disabled:opacity-40 ${
                transform.flipV
                  ? 'border-[#3B82F6] bg-[#2563EB]/25 text-blue-200'
                  : 'border-[#1E293B] bg-[#0B0F17] text-slate-300 hover:border-slate-600'
              }`}
            >
              <FlipVertical2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Ancho de avance (u) */}
        <div className="space-y-1.5 border-t border-[#1E293B] pt-3">
          <div className="flex items-center justify-between">
            <label className="text-[11px] text-[#94A3B8]">Ancho de avance (u)</label>
            <span className="font-mono text-[11px] tabular-nums text-slate-300">
              {glyph.advanceWidth}
            </span>
          </div>
          <input
            type="number"
            min={0}
            max={4000}
            step={10}
            value={glyph.advanceWidth}
            onChange={(e) =>
              onAdvanceWidthChange(Math.max(0, Number(e.target.value) || 0))
            }
            onBlur={onAdvanceWidthCommit}
            className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
          />
          <input
            type="range"
            min={0}
            max={1600}
            step={5}
            value={Math.min(1600, glyph.advanceWidth)}
            onChange={(e) => onAdvanceWidthChange(Number(e.target.value))}
            onPointerUp={onAdvanceWidthCommit}
            className="studio-range w-full"
          />
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              type="button"
              disabled={glyph.commands.length === 0}
              onClick={onCenterGlyph}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#1E293B] bg-[#131A26] py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-40 transition-colors"
            >
              <AlignHorizontalJustifyCenter className="h-3 w-3" />
              Centrar
            </button>
            <button
              type="button"
              disabled={glyph.commands.length === 0}
              onClick={onAutoFitAdvance}
              className="rounded-lg border border-[#1E293B] bg-[#131A26] py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-600 hover:text-white disabled:opacity-40 transition-colors"
            >
              Auto-ancho
            </button>
          </div>
        </div>

        {/* Vaciar glifo actual */}
        <button
          type="button"
          disabled={glyph.commands.length === 0}
          onClick={onClearGlyph}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#991B1B] bg-[#450A0A]/45 px-3 py-2 text-xs font-medium text-red-300 hover:bg-[#450A0A] hover:text-red-100 disabled:opacity-35 transition-colors"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Vaciar glifo actual
        </button>
      </div>
    </aside>
  );
};
