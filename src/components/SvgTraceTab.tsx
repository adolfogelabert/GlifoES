import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FileCode2,
  ImageUp,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { EditableGlyph, FontMetrics, PathCommand } from '../types/font';
import {
  commandsToSvgD,
  DEFAULT_TRANSFORM,
  extractAnchorNodes,
  getPathBounds,
  sanitizeCommandsForFont,
  transformCommands,
} from '../utils/pathMath';
import { formatUnicode, SPANISH_ESSENTIAL_CHARS } from '../utils/spanishChars';
import {
  parseSvgInputToFontCommands,
  parseSvgToFontCommands,
  VIRGULILLA_PRESET_PATH,
} from '../utils/svgToPath';
import { traceImageToFontCommands } from '../utils/imageTracer';

interface SvgTraceTabProps {
  glyphs: EditableGlyph[];
  metrics: FontMetrics;
  selectedGlyphId: string;
  onSelectGlyph: (glyphId: string) => void;
  onApplyTracedPath: (
    targetGlyphId: string,
    commands: PathCommand[],
    mode: 'combine' | 'replace',
    advanceWidth: number
  ) => void;
  onNotify: (message: string, tone: 'info' | 'success' | 'error') => void;
}

export const SvgTraceTab: React.FC<SvgTraceTabProps> = ({
  glyphs,
  metrics,
  selectedGlyphId,
  onSelectGlyph,
  onApplyTracedPath,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const svgCanvasRef = useRef<SVGSVGElement>(null);

  // Source SVG text (prefilled with virgulilla so canvas is live immediately!)
  const [svgCode, setSvgCode] = useState<string>(VIRGULILLA_PRESET_PATH);
  const [tracedCommands, setTracedCommands] = useState<PathCommand[]>(() => {
    try {
      return parseSvgInputToFontCommands(VIRGULILLA_PRESET_PATH, metrics).commands;
    } catch {
      return [];
    }
  });

  // Uploaded bitmap reference state for HTML5 Canvas vectorization
  const [bitmapDataUrl, setBitmapDataUrl] = useState<string | null>(null);
  const [bitmapName, setBitmapName] = useState<string | null>(null);
  const [threshold, setThreshold] = useState<number>(128);
  const [simplifyPx, setSimplifyPx] = useState<number>(2);
  const [invertBitmap, setInvertBitmap] = useState<boolean>(false);
  const [isVectorizing, setIsVectorizing] = useState<boolean>(false);

  // Canvas view options
  const [showBackgroundGlyph, setShowBackgroundGlyph] = useState<boolean>(true);
  const [showNodes, setShowNodes] = useState<boolean>(true);

  // Target glyph & geometric adjustment controls
  const [targetGlyphId, setTargetGlyphId] = useState<string>(() => {
    const ntilde = glyphs.find((g) => g.unicode === 0x00f1);
    return ntilde?.id ?? selectedGlyphId;
  });
  const [dx, setDx] = useState<number>(0);
  const [dy, setDy] = useState<number>(0);
  const [scale, setScale] = useState<number>(100);
  const [applyMode, setApplyMode] = useState<'combine' | 'replace'>('combine');

  // Keep target glyph synced when selected glyph changes to a Spanish character
  useEffect(() => {
    const g = glyphs.find((item) => item.id === selectedGlyphId);
    if (g) setTargetGlyphId(g.id);
  }, [selectedGlyphId, glyphs]);

  const targetGlyph = useMemo(
    () => glyphs.find((g) => g.id === targetGlyphId) ?? glyphs[0],
    [glyphs, targetGlyphId]
  );

  const [advanceWidth, setAdvanceWidth] = useState<number>(
    targetGlyph?.advanceWidth || 560
  );

  useEffect(() => {
    if (targetGlyph) {
      setAdvanceWidth(targetGlyph.advanceWidth || 560);
    }
  }, [targetGlyph?.id, targetGlyph?.advanceWidth]);

  // Prioritize the 16 Spanish essential characters at the top of the destination dropdown
  const destinationOptions = useMemo(() => {
    const spanishUnicodes = new Set(SPANISH_ESSENTIAL_CHARS.map((s) => s.unicode));
    const spanishGlyphs = SPANISH_ESSENTIAL_CHARS.map((spec) =>
      glyphs.find((g) => g.unicode === spec.unicode)
    ).filter((g): g is EditableGlyph => Boolean(g));
    const others = glyphs.filter(
      (g) => g.name !== '.notdef' && (g.unicode === null || !spanishUnicodes.has(g.unicode))
    );
    return { spanishGlyphs, others };
  }, [glyphs]);

  // Background reference glyph: if target glyph is empty (e.g. ñ has no path yet),
  // show its logical base letter (e.g. 'n') faintly if available so alignment is effortless!
  const backgroundCommands = useMemo(() => {
    if (!targetGlyph) return [];
    if (targetGlyph.commands.length > 0) return targetGlyph.commands;
    const spec = SPANISH_ESSENTIAL_CHARS.find((s) => s.unicode === targetGlyph.unicode);
    if (spec) {
      const base = glyphs.find((g) => g.char === spec.baseChar && g.commands.length > 0);
      if (base) return base.commands;
    }
    return [];
  }, [targetGlyph, glyphs]);

  const isBackgroundHintBase =
    Boolean(targetGlyph && targetGlyph.commands.length === 0 && backgroundCommands.length > 0);

  // Transformed cyan traced commands
  const transformedTraced = useMemo<PathCommand[]>(() => {
    if (tracedCommands.length === 0) return [];
    return transformCommands(tracedCommands, {
      ...DEFAULT_TRANSFORM,
      dx,
      dy,
      scale,
    });
  }, [tracedCommands, dx, dy, scale]);

  const tracedSvgD = useMemo(() => commandsToSvgD(transformedTraced, 2), [transformedTraced]);
  const bgSvgD = useMemo(() => commandsToSvgD(backgroundCommands, 2), [backgroundCommands]);
  const nodes = useMemo(
    () => (showNodes ? extractAnchorNodes(transformedTraced) : null),
    [showNodes, transformedTraced]
  );

  // Parse pasted SVG code
  const handleAnalyzeSvgCode = () => {
    try {
      const { commands } = parseSvgInputToFontCommands(svgCode, metrics);
      setTracedCommands(commands);
      setDx(0);
      setDy(0);
      setScale(100);
      onNotify(`Trazado analizado (${commands.length} comandos vectoriales).`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'No se pudo analizar el código SVG.',
        'error'
      );
    }
  };

  const handleLoadVirgulilla = () => {
    setSvgCode(VIRGULILLA_PRESET_PATH);
    try {
      const { commands } = parseSvgInputToFontCommands(VIRGULILLA_PRESET_PATH, metrics);
      setTracedCommands(commands);
      setDx(0);
      setDy(0);
      setScale(100);
      onNotify('Virgulilla (~) cargada en el calco vectorial.', 'info');
    } catch {
      // ignore
    }
  };

  // Upload SVG or PNG/JPG reference image
  const handleSourceFile = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (lower.endsWith('.svg')) {
      try {
        const text = await file.text();
        setSvgCode(text);
        const { commands, suggestedAdvanceWidth } = parseSvgToFontCommands(text, metrics);
        setTracedCommands(commands);
        setDx(0);
        setDy(0);
        setScale(100);
        if (applyMode === 'replace') {
          setAdvanceWidth(suggestedAdvanceWidth);
        }
        onNotify(`Archivo SVG "${file.name}" cargado (${commands.length} comandos).`, 'success');
      } catch (err) {
        onNotify(
          err instanceof Error ? err.message : 'Error al leer el archivo SVG.',
          'error'
        );
      }
      return;
    }

    if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|bmp)$/i.test(lower)) {
      const reader = new FileReader();
      reader.onload = async () => {
        const dataUrl = String(reader.result || '');
        setBitmapDataUrl(dataUrl);
        setBitmapName(file.name);
        // Auto-vectorize immediately on upload
        setIsVectorizing(true);
        try {
          const result = await traceImageToFontCommands(
            dataUrl,
            { threshold, simplifyPx, invert: invertBitmap },
            metrics
          );
          setTracedCommands(result.commands);
          setSvgCode(result.svgPathD);
          setDx(0);
          setDy(0);
          setScale(100);
          onNotify(
            `Imagen "${file.name}" vectorizada (${result.nodeCount} nodos).`,
            'success'
          );
        } catch (err) {
          onNotify(
            err instanceof Error ? err.message : 'Error al vectorizar la imagen.',
            'error'
          );
        } finally {
          setIsVectorizing(false);
        }
      };
      reader.readAsDataURL(file);
      return;
    }

    onNotify('Formato no admitido. Sube un archivo .svg, .png o .jpg.', 'error');
  };

  // Re-run bitmap tracer with current sliders
  const handleVectorizeImage = async () => {
    if (!bitmapDataUrl) {
      onNotify(
        'Primero sube una imagen de referencia (.png o .jpg) en la zona superior.',
        'info'
      );
      return;
    }
    setIsVectorizing(true);
    try {
      const result = await traceImageToFontCommands(
        bitmapDataUrl,
        { threshold, simplifyPx, invert: invertBitmap },
        metrics
      );
      setTracedCommands(result.commands);
      setSvgCode(result.svgPathD);
      setDx(0);
      setDy(0);
      setScale(100);
      onNotify(`Imagen vectorizada con éxito (${result.nodeCount} nodos).`, 'success');
    } catch (err) {
      onNotify(
        err instanceof Error ? err.message : 'No se pudo vectorizar la imagen.',
        'error'
      );
    } finally {
      setIsVectorizing(false);
    }
  };

  // Quick fit buttons: "Ajustar a x-height" & "Ajustar a Mayús."
  const handleFitHeight = (mode: 'xheight' | 'cap') => {
    const b = getPathBounds(tracedCommands);
    if (!b || b.height <= 0) return;

    // If combining (e.g. diacritic above x-height or Cap), place neatly above reference line!
    if (applyMode === 'combine') {
      const targetTopBase =
        mode === 'xheight'
          ? metrics.xHeight || Math.round(metrics.ascender * 0.65)
          : metrics.capHeight || Math.round(metrics.ascender * 0.88);
      const gap = Math.round((metrics.unitsPerEm || 1000) * 0.075);
      const desiredBottom = targetTopBase + gap;
      const targetCenterX = (advanceWidth || 560) / 2;
      setScale(100);
      setDx(Math.round(targetCenterX - b.cx));
      setDy(Math.round(desiredBottom - b.y1));
      return;
    }

    // If replacing whole glyph, scale to fill baseline -> x-height or baseline -> CapHeight
    const targetH =
      mode === 'xheight'
        ? metrics.xHeight || Math.round(metrics.ascender * 0.65)
        : metrics.capHeight || Math.round(metrics.ascender * 0.88);
    const nextScale = Math.max(15, Math.min(300, Math.round((targetH / b.height) * 100)));
    const scaledTemp = transformCommands(tracedCommands, {
      ...DEFAULT_TRANSFORM,
      scale: nextScale,
    });
    const sb = getPathBounds(scaledTemp);
    if (!sb) return;
    setScale(nextScale);
    setDx(Math.round((advanceWidth || 560) / 2 - sb.cx));
    setDy(Math.round(-sb.y1));
  };

  // Direct drag on cyan vector path in central preview
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startDx: number;
    startDy: number;
  }>({ active: false, startX: 0, startY: 0, startDx: 0, startDy: 0 });

  const upm = metrics.unitsPerEm || 1000;
  const asc = metrics.ascender || Math.round(upm * 0.8);
  const desc = metrics.descender || -Math.round(upm * 0.2);
  const xHeight = metrics.xHeight || Math.round(asc * 0.65);

  const viewH = Math.max(asc - desc, upm) * 1.48;
  const viewW = viewH * 1.2;
  const centerX = Math.max(advanceWidth, upm * 0.5) / 2;
  const centerY = -((asc + desc) / 2);
  const minX = centerX - viewW / 2;
  const minY = centerY - viewH / 2;

  const clientDeltaToFont = useCallback(
    (cdx: number, cdy: number): [number, number] => {
      const svg = svgCanvasRef.current;
      if (!svg) return [0, 0];
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return [0, 0];
      const factor = Math.max(viewW / rect.width, viewH / rect.height);
      return [cdx * factor, cdy * factor];
    },
    [viewW, viewH]
  );

  const handleApply = () => {
    if (transformedTraced.length === 0) {
      onNotify('No hay ningún trazado vectorial cargado para aplicar.', 'error');
      return;
    }
    const clean = sanitizeCommandsForFont(transformedTraced);
    onApplyTracedPath(targetGlyph.id, clean, applyMode, advanceWidth);
  };

  const strokeUnit = Math.max(1.2, viewH * 0.0014);
  const labelFontSize = Math.max(18, viewH * 0.017);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden bg-[#0B0F17]">
      {/* Column 1: Origen SVG y Calco */}
      <aside className="flex w-80 shrink-0 flex-col gap-3.5 overflow-y-auto border-r border-[#1E293B] bg-[#131A26] p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#F8FAFC]">Origen SVG y Calco</h2>
          <span className="rounded bg-blue-500/15 px-2 py-0.5 text-[11px] font-medium text-[#3B82F6]">
            Vectorización
          </span>
        </div>

        {/* Upload Dropzone */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            const f = e.dataTransfer.files?.[0];
            if (f) handleSourceFile(f);
          }}
          className="rounded-xl border border-dashed border-[#1E293B] bg-[#0B0F17]/70 p-4 text-center"
        >
          <ImageUp className="mx-auto h-5 w-5 text-[#94A3B8]" />
          <p className="mt-2 text-xs text-[#94A3B8]">
            Sube un archivo <strong className="text-slate-200">.svg</strong> o imagen de referencia
            <span className="block">(.png/.jpg)</span>
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".svg,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleSourceFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-3 rounded-lg border border-[#1E293B] bg-[#131A26] px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white transition-colors"
          >
            Seleccionar archivo
          </button>
          {bitmapName && (
            <p className="mt-2 text-[11px] font-mono text-cyan-400 truncate">
              Imagen activa: {bitmapName}
            </p>
          )}
        </div>

        {/* Paste SVG Code */}
        <div className="rounded-xl border border-[#1E293B] bg-[#0F1522] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="svg-paste-box" className="text-xs font-semibold text-slate-200">
              Pegar código SVG
            </label>
            <button
              type="button"
              onClick={handleLoadVirgulilla}
              className="text-[11px] font-medium text-[#3B82F6] hover:text-blue-400 transition-colors whitespace-nowrap"
            >
              Cargar virgulilla (~)
            </button>
          </div>
          <textarea
            id="svg-paste-box"
            rows={5}
            value={svgCode}
            onChange={(e) => setSvgCode(e.target.value)}
            spellCheck={false}
            placeholder="Pega aquí un <svg>...</svg> o comandos M, L, C, Q, Z..."
            className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] p-2.5 font-mono text-[11px] leading-relaxed text-slate-200 placeholder-slate-600 focus:border-[#3B82F6] focus:outline-none resize-none"
          />
          <button
            type="button"
            onClick={handleAnalyzeSvgCode}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-2 text-xs font-medium text-slate-100 hover:border-[#3B82F6]/60 hover:bg-slate-800/80 transition-colors"
          >
            <FileCode2 className="h-3.5 w-3.5 text-cyan-400" />
            Analizar trazado SVG
          </button>
        </div>

        {/* Automatic Image Tracing */}
        <div className="rounded-xl border border-[#1E293B] bg-[#0F1522] p-3.5 space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-slate-200">
              Trazado automático de imagen
            </h3>
            <p className="mt-1 text-[11px] leading-relaxed text-[#94A3B8]">
              Convierte una imagen de calco en contornos vectoriales editables.
            </p>
          </div>

          {bitmapDataUrl && (
            <div className="flex items-center gap-3 rounded-lg border border-[#1E293B] bg-[#0B0F17] p-2">
              <img
                src={bitmapDataUrl}
                alt="Vista previa de imagen de referencia"
                className="h-10 w-10 rounded object-contain bg-white p-0.5"
              />
              <div className="min-w-0 text-[11px]">
                <p className="truncate font-medium text-slate-200">{bitmapName}</p>
                <p className="text-slate-400">Lista para vectorizar</p>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#94A3B8]">Umbral de contraste</span>
              <span className="font-mono tabular-nums text-cyan-400">{threshold}</span>
            </div>
            <input
              type="range"
              min={10}
              max={245}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#94A3B8]">Simplificación de nodos</span>
              <span className="font-mono tabular-nums text-cyan-400">{simplifyPx} px</span>
            </div>
            <input
              type="range"
              min={1}
              max={8}
              step={1}
              value={simplifyPx}
              onChange={(e) => setSimplifyPx(Number(e.target.value))}
              className="studio-range w-full"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={invertBitmap}
              onChange={(e) => setInvertBitmap(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-700 bg-[#0B0F17] accent-[#2563EB]"
            />
            <span>Invertir blanco y negro</span>
          </label>

          <button
            type="button"
            disabled={isVectorizing}
            onClick={handleVectorizeImage}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#1E293B] bg-[#131A26] px-3 py-2 text-xs font-medium text-slate-100 hover:border-[#3B82F6]/60 hover:bg-slate-800/80 disabled:opacity-50 transition-colors"
          >
            <Wand2 className="h-3.5 w-3.5 text-cyan-400" />
            {isVectorizing ? 'Vectorizando...' : 'Vectorizar imagen a trazado'}
          </button>
        </div>
      </aside>

      {/* Column 2: Central Vector Trace Preview Canvas */}
      <section className="flex flex-1 flex-col min-w-0 min-h-0 bg-[#0B0F17]">
        {/* Header bar */}
        <div className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-[#1E293B] bg-[#0F1522] px-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1E293B] bg-[#131A26] text-sm font-bold text-[#F8FAFC] shrink-0">
              {targetGlyph?.char || '?'}
            </span>
            <div className="min-w-0">
              <h2 className="text-xs font-semibold text-[#F8FAFC] truncate">
                Previsualización de calco vectorial
              </h2>
              <p className="text-[11px] font-mono tabular-nums text-[#94A3B8]">
                {transformedTraced.length} comandos · Escala {scale}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-300 shrink-0">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showBackgroundGlyph}
                onChange={(e) => setShowBackgroundGlyph(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-700 bg-[#0B0F17] accent-[#2563EB]"
              />
              <span className="hidden sm:inline">Mostrar glifo actual de fondo</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showNodes}
                onChange={(e) => setShowNodes(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-700 bg-[#0B0F17] accent-[#2563EB]"
              />
              <span>Nodos</span>
            </label>
          </div>
        </div>

        {/* SVG Interactive Overlay Viewport */}
        <div className="relative flex-1 min-h-0 overflow-hidden select-none">
          <svg
            ref={svgCanvasRef}
            viewBox={`${minX} ${minY} ${viewW} ${viewH}`}
            onPointerMove={(e) => {
              if (!dragRef.current.active) return;
              const [fx, fy] = clientDeltaToFont(
                e.clientX - dragRef.current.startX,
                e.clientY - dragRef.current.startY
              );
              setDx(Math.round(dragRef.current.startDx + fx));
              setDy(Math.round(dragRef.current.startDy - fy));
            }}
            onPointerUp={() => {
              dragRef.current.active = false;
            }}
            onPointerCancel={() => {
              dragRef.current.active = false;
            }}
            className="h-full w-full"
          >
            {/* Horizontal Metric Guide Lines */}
            {[
              { label: `Ascendente (${asc})`, val: asc, color: '#3B82F6', dash: undefined },
              { label: `x-height (${xHeight})`, val: xHeight, color: '#10B981', dash: `${strokeUnit * 6} ${strokeUnit * 4}` },
              { label: 'Baseline (0)', val: 0, color: '#F59E0B', dash: undefined },
              { label: `Descendente (${desc})`, val: desc, color: '#EF4444', dash: undefined },
            ].map((g) => (
              <g key={g.label} pointerEvents="none">
                <line
                  x1={minX}
                  y1={-g.val}
                  x2={minX + viewW}
                  y2={-g.val}
                  stroke={g.color}
                  strokeOpacity={g.val === 0 ? 0.8 : 0.55}
                  strokeWidth={g.val === 0 ? strokeUnit * 1.4 : strokeUnit}
                  strokeDasharray={g.dash}
                />
                <text
                  x={minX + viewW * 0.02}
                  y={-g.val - labelFontSize * 0.35}
                  fill={g.color}
                  fontSize={labelFontSize}
                  fontFamily="'JetBrains Mono', monospace"
                >
                  {g.label}
                </text>
              </g>
            ))}

            {/* Origin & Advance Width Vertical Guides */}
            <line
              x1={0}
              y1={minY}
              x2={0}
              y2={minY + viewH}
              stroke="#64748B"
              strokeOpacity={0.45}
              strokeDasharray={`${strokeUnit * 6} ${strokeUnit * 4}`}
              strokeWidth={strokeUnit}
              pointerEvents="none"
            />
            <line
              x1={advanceWidth}
              y1={minY}
              x2={advanceWidth}
              y2={minY + viewH}
              stroke="#94A3B8"
              strokeOpacity={0.6}
              strokeDasharray={`${strokeUnit * 6} ${strokeUnit * 4}`}
              strokeWidth={strokeUnit * 1.2}
              pointerEvents="none"
            />
            <text
              x={advanceWidth + strokeUnit * 6}
              y={-asc - labelFontSize * 0.8}
              fill="#94A3B8"
              fontSize={labelFontSize}
              fontFamily="'JetBrains Mono', monospace"
              pointerEvents="none"
            >
              AW: {advanceWidth}
            </text>

            {/* Background Base Glyph in Translucent Gray */}
            {showBackgroundGlyph && bgSvgD && (
              <path
                d={bgSvgD}
                fill="rgba(148, 163, 184, 0.16)"
                stroke="rgba(148, 163, 184, 0.45)"
                strokeWidth={strokeUnit * 1.2}
                strokeDasharray={`${strokeUnit * 5} ${strokeUnit * 4}`}
                pointerEvents="none"
              />
            )}

            {/* Imported / Traced Cyan SVG Path (Draggable!) */}
            {tracedSvgD && (
              <g
                className="cursor-move"
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.stopPropagation();
                  (e.currentTarget as Element).setPointerCapture(e.pointerId);
                  dragRef.current = {
                    active: true,
                    startX: e.clientX,
                    startY: e.clientY,
                    startDx: dx,
                    startDy: dy,
                  };
                }}
              >
                <path
                  d={tracedSvgD}
                  fill="rgba(56, 189, 248, 0.22)"
                  stroke="#38BDF8"
                  strokeWidth={strokeUnit * 2}
                />
              </g>
            )}

            {/* Nodes on Traced Path */}
            {nodes && (
              <g pointerEvents="none">
                {nodes.onCurve.map((pt, i) => (
                  <circle
                    key={`tr-on-${i}`}
                    cx={pt.x}
                    cy={-pt.y}
                    r={strokeUnit * 4.2}
                    fill="#F8FAFC"
                    stroke="#2563EB"
                    strokeWidth={strokeUnit * 1.4}
                  />
                ))}
              </g>
            )}
          </svg>

          {/* Bottom Legends */}
          <div className="pointer-events-none absolute bottom-3 left-4 flex flex-col gap-1.5">
            <div className="inline-flex flex-wrap items-center gap-3 rounded-lg border border-[#1E293B] bg-[#131A26]/90 px-3 py-1.5 text-[11px] font-mono text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-2.5 bg-[#3B82F6]" />
                Ascendente
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-2.5 bg-[#10B981]" />
                x-height
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-2.5 bg-[#F59E0B]" />
                Baseline (0)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-2.5 bg-[#EF4444]" />
                Descendente
              </span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-lg border border-[#1E293B] bg-[#131A26]/90 px-3 py-1 text-[11px] text-[#94A3B8]">
              <span className="text-cyan-400">Cian: trazado SVG importado</span>
              <span>·</span>
              <span>
                {isBackgroundHintBase
                  ? 'Gris: referencia base sugerida'
                  : 'Gris: glifo base'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Column 3: Glifo destino y Ajuste */}
      <aside className="flex w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-[#1E293B] bg-[#131A26] p-4">
        {/* Destination Glyph Selector */}
        <div className="rounded-xl border border-[#1E293B] bg-[#0F1522] p-3.5 space-y-3">
          <div>
            <h3 className="text-xs font-semibold text-[#F8FAFC]">
              Glifo destino (Español)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#94A3B8]">
              Elige el carácter al que se aplicará el trazado vectorial.
            </p>
          </div>

          <select
            value={targetGlyph?.id ?? ''}
            onChange={(e) => {
              setTargetGlyphId(e.target.value);
              onSelectGlyph(e.target.value);
            }}
            className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-3 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
          >
            <optgroup label="Caracteres esenciales en Español">
              {destinationOptions.spanishGlyphs.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.char} — {g.name} ({formatUnicode(g.unicode, 'hex')})
                </option>
              ))}
            </optgroup>
            <optgroup label="Otros glifos de la fuente">
              {destinationOptions.others.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.char ? `${g.char} — ${g.name}` : g.name} (
                  {formatUnicode(g.unicode, 'hex')})
                </option>
              ))}
            </optgroup>
          </select>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleFitHeight('xheight')}
              className="rounded-lg border border-[#1E293B] bg-[#131A26] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors"
            >
              Ajustar a x-height
            </button>
            <button
              type="button"
              onClick={() => handleFitHeight('cap')}
              className="rounded-lg border border-[#1E293B] bg-[#131A26] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-[#3B82F6]/60 hover:text-white transition-colors"
            >
              Ajustar a Mayús.
            </button>
          </div>
        </div>

        {/* Geometric Adjustment */}
        <div className="rounded-xl border border-[#1E293B] bg-[#0F1522] p-3.5 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#F8FAFC]">Ajuste geométrico</h3>
            <button
              type="button"
              onClick={() => {
                setDx(0);
                setDy(0);
                setScale(100);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-[#3B82F6] hover:text-blue-400 transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
              Reiniciar
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Mover X (u)</label>
              <input
                type="number"
                step={5}
                value={dx}
                onChange={(e) => setDx(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Mover Y (u)</label>
              <input
                type="number"
                step={5}
                value={dy}
                onChange={(e) => setDy(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Escala (%)</label>
              <input
                type="number"
                min={10}
                max={300}
                value={scale}
                onChange={(e) =>
                  setScale(Math.max(10, Math.min(300, Number(e.target.value) || 100)))
                }
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] text-[#94A3B8] mb-1">Ancho avance</label>
              <input
                type="number"
                min={0}
                max={4000}
                step={10}
                value={advanceWidth}
                onChange={(e) => setAdvanceWidth(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] text-[#94A3B8] mb-1.5">
              Modo de aplicación
            </label>
            <select
              value={applyMode}
              onChange={(e) => setApplyMode(e.target.value as 'combine' | 'replace')}
              className="w-full rounded-lg border border-[#1E293B] bg-[#0B0F17] px-2.5 py-2 text-xs text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            >
              <option value="combine">
                Combinar con el glifo actual (ej. añadir tilde)
              </option>
              <option value="replace">Reemplazar glifo completo</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleApply}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#3B82F6] transition-colors"
          >
            <CheckCircle2 className="h-4 w-4" />
            Aplicar trazado al glifo
          </button>

          {isBackgroundHintBase && applyMode === 'combine' && (
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[#94A3B8]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-400 mt-0.5" />
              <span>
                El glifo «{targetGlyph.char}» está vacío: al combinar incluiremos automáticamente su letra base junto al trazado.
              </span>
            </p>
          )}
        </div>
      </aside>
    </div>
  );
};
