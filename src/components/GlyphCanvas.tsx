import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Grid3x3,
  Maximize2,
  Redo2,
  SlidersHorizontal,
  Undo2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  EditableGlyph,
  FontMetrics,
  PathCommand,
  TransformParams,
  TransformScope,
  UnicodeFormat,
} from '../types/font';
import {
  applyScopedTransform,
  commandsToSvgD,
  extractAnchorNodes,
  getPathBounds,
} from '../utils/pathMath';
import { formatUnicode, SPANISH_CHAR_BY_UNICODE } from '../utils/spanishChars';

interface GlyphCanvasProps {
  glyph: EditableGlyph;
  metrics: FontMetrics;
  transform: TransformParams;
  transformScope: TransformScope;
  onTransformChange: (next: TransformParams) => void;
  onAdvanceWidthChange: (width: number) => void;
  onAdvanceWidthCommit: () => void;
  onOpenSettings: () => void;
  unicodeFormat: UnicodeFormat;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const GlyphCanvas: React.FC<GlyphCanvasProps> = ({
  glyph,
  metrics,
  transform,
  transformScope,
  onTransformChange,
  onAdvanceWidthChange,
  onAdvanceWidthCommit,
  onOpenSettings,
  unicodeFormat,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showNodes, setShowNodes] = useState<boolean>(true);

  const dragStateRef = useRef<{
    mode: 'move-glyph' | 'drag-advance' | 'pan' | null;
    startClientX: number;
    startClientY: number;
    startDx: number;
    startDy: number;
    startAdv: number;
    startPanX: number;
    startPanY: number;
  }>({
    mode: null,
    startClientX: 0,
    startClientY: 0,
    startDx: 0,
    startDy: 0,
    startAdv: 0,
    startPanX: 0,
    startPanY: 0,
  });

  useEffect(() => {
    setPan({ x: 0, y: 0 });
  }, [glyph.id]);

  const upm = metrics.unitsPerEm || 1000;
  const asc = metrics.ascender || Math.round(upm * 0.8);
  const desc = metrics.descender || -Math.round(upm * 0.2);
  const xHeight = metrics.xHeight || Math.round(asc * 0.65);

  const displayCommands = useMemo<PathCommand[]>(
    () => applyScopedTransform(glyph.commands, transform, transformScope, glyph.lastLayerStart),
    [glyph.commands, transform, transformScope, glyph.lastLayerStart]
  );

  const hasLayerSplit =
    glyph.lastLayerStart !== null &&
    glyph.lastLayerStart > 0 &&
    glyph.lastLayerStart < displayCommands.length;

  const baseSvgD = useMemo(() => {
    if (transformScope === 'layer' && hasLayerSplit && glyph.lastLayerStart !== null) {
      return commandsToSvgD(displayCommands.slice(0, glyph.lastLayerStart), 2);
    }
    return commandsToSvgD(displayCommands, 2);
  }, [displayCommands, transformScope, hasLayerSplit, glyph.lastLayerStart]);

  const activeLayerSvgD = useMemo(() => {
    if (transformScope === 'layer' && hasLayerSplit && glyph.lastLayerStart !== null) {
      return commandsToSvgD(displayCommands.slice(glyph.lastLayerStart), 2);
    }
    return '';
  }, [displayCommands, transformScope, hasLayerSplit, glyph.lastLayerStart]);

  const nodes = useMemo(
    () => (showNodes ? extractAnchorNodes(displayCommands) : null),
    [showNodes, displayCommands]
  );

  const bounds = useMemo(() => getPathBounds(displayCommands), [displayCommands]);

  const baseSpan = Math.max(asc - desc, upm) * 1.48;
  const viewH = baseSpan / zoom;
  const viewW = viewH * 1.25;
  const centerX = Math.max(glyph.advanceWidth, upm * 0.45) / 2 - pan.x;
  const centerY = -((asc + desc) / 2) - pan.y;
  const minX = centerX - viewW / 2;
  const minY = centerY - viewH / 2;

  const clientDeltaToFontUnits = useCallback(
    (clientDx: number, clientDy: number): [number, number] => {
      const svg = svgRef.current;
      if (!svg) return [0, 0];
      const rect = svg.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return [0, 0];
      const scale = Math.max(viewW / rect.width, viewH / rect.height);
      return [clientDx * scale, clientDy * scale];
    },
    [viewW, viewH]
  );

  const handlePointerDownGlyph = (e: React.PointerEvent) => {
    if (e.button !== 0 || glyph.commands.length === 0) return;
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode: 'move-glyph',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDx: transform.dx,
      startDy: transform.dy,
      startAdv: glyph.advanceWidth,
      startPanX: pan.x,
      startPanY: pan.y,
    };
  };

  const handlePointerDownAdvance = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode: 'drag-advance',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDx: transform.dx,
      startDy: transform.dy,
      startAdv: glyph.advanceWidth,
      startPanX: pan.x,
      startPanY: pan.y,
    };
  };

  const handlePointerDownBackground = (e: React.PointerEvent) => {
    if (e.button !== 0 && e.button !== 1) return;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDx: transform.dx,
      startDy: transform.dy,
      startAdv: glyph.advanceWidth,
      startPanX: pan.x,
      startPanY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const state = dragStateRef.current;
    if (!state.mode) return;
    const [fx, fy] = clientDeltaToFontUnits(
      e.clientX - state.startClientX,
      e.clientY - state.startClientY
    );

    if (state.mode === 'move-glyph') {
      onTransformChange({
        ...transform,
        dx: Math.round(state.startDx + fx),
        dy: Math.round(state.startDy - fy),
      });
    } else if (state.mode === 'drag-advance') {
      const nextAdv = Math.max(0, Math.round(state.startAdv + fx));
      onAdvanceWidthChange(nextAdv);
    } else if (state.mode === 'pan') {
      setPan({
        x: state.startPanX + fx,
        y: state.startPanY + fy,
      });
    }
  };

  const handlePointerUp = () => {
    const prevMode = dragStateRef.current.mode;
    dragStateRef.current.mode = null;
    if (prevMode === 'drag-advance') {
      onAdvanceWidthCommit();
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setZoom((z) => Math.max(0.4, Math.min(3.5, Number((z * factor).toFixed(3)))));
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const isSpanish = glyph.unicode !== null && SPANISH_CHAR_BY_UNICODE.has(glyph.unicode);
  const isMissing = glyph.commands.length === 0;
  const strokeUnit = Math.max(1.2, viewH * 0.0014);
  const labelFontSize = Math.max(18, viewH * 0.017);
  const gridStep = upm >= 1500 ? 100 : 50;

  const gridMinX = Math.floor(minX / gridStep) * gridStep;
  const gridMaxX = Math.ceil((minX + viewW) / gridStep) * gridStep;
  const gridMinY = Math.floor(minY / gridStep) * gridStep;
  const gridMaxY = Math.ceil((minY + viewH) / gridStep) * gridStep;

  // Color-coded guides matching mockup: Ascendente (blue), x-height (green), Baseline (yellow), Descendente (red)
  const guideLines = [
    { label: `Ascendente (${asc})`, value: asc, color: '#3B82F6', dash: undefined },
    { label: `x-height (${xHeight})`, value: xHeight, color: '#10B981', dash: `${strokeUnit * 6} ${strokeUnit * 4}` },
    { label: 'Baseline (0)', value: 0, color: '#F59E0B', dash: undefined },
    { label: `Descendente (${desc})`, value: desc, color: '#EF4444', dash: undefined },
  ];

  return (
    <section className="flex flex-1 flex-col min-w-0 min-h-0 bg-[#0B0F17]">
      {/* Canvas Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E293B] bg-[#0F1522] px-4 py-2.5">
        {/* Selected glyph metadata */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#1E293B] bg-[#131A26] text-base font-bold text-[#F8FAFC] shrink-0">
            {glyph.char && glyph.char !== ' ' ? glyph.char : '?'}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#F8FAFC] truncate">{glyph.name}</span>
              {isMissing ? (
                <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-semibold text-white whitespace-nowrap">
                  Vacío
                </span>
              ) : glyph.isModified ? (
                <span className="rounded bg-emerald-600/90 px-1.5 py-0.5 text-[10px] font-semibold text-white whitespace-nowrap">
                  Editado
                </span>
              ) : null}
            </div>
            <p className="font-mono text-[11px] tabular-nums text-[#94A3B8] truncate">
              {formatUnicode(glyph.unicode, unicodeFormat)} · Ancho: {glyph.advanceWidth} u
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#131A26] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3 w-3 text-[#94A3B8]" />
            Detalles y métricas
          </button>
        </div>

        {/* Canvas Tools: Nodes checkbox, Undo/Redo, Grid, Zoom */}
        <div className="flex items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showNodes}
              onChange={(e) => setShowNodes(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-700 bg-[#0B0F17] accent-[#2563EB]"
            />
            <span>Nodos</span>
          </label>

          <div className="h-4 w-px bg-[#1E293B]" />

          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Deshacer (Ctrl+Z)"
            className="rounded-md p-1.5 text-slate-300 hover:bg-[#131A26] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="Rehacer (Ctrl+Y)"
            className="rounded-md p-1.5 text-slate-300 hover:bg-[#131A26] hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            title="Mostrar / ocultar cuadrícula"
            className={`rounded-md p-1.5 transition-colors ${
              showGrid
                ? 'bg-[#1E293B] text-[#3B82F6]'
                : 'text-[#94A3B8] hover:bg-[#131A26] hover:text-white'
            }`}
          >
            <Grid3x3 className="h-3.5 w-3.5" />
          </button>

          <div className="h-4 w-px bg-[#1E293B]" />

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.4, Number((z * 0.85).toFixed(2))))}
            title="Alejar"
            className="rounded-md border border-[#1E293B] bg-[#131A26] p-1 text-slate-300 hover:border-slate-600 hover:text-white transition-colors"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center font-mono text-[11px] tabular-nums text-slate-300 select-none">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3.5, Number((z * 1.18).toFixed(2))))}
            title="Acercar"
            className="rounded-md border border-[#1E293B] bg-[#131A26] p-1 text-slate-300 hover:border-slate-600 hover:text-white transition-colors"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetView}
            title="Ajustar vista"
            className="rounded-md border border-[#1E293B] bg-[#131A26] p-1 text-[#94A3B8] hover:border-slate-600 hover:text-white transition-colors"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Vector Drafting Area */}
      <div className="relative flex-1 min-h-0 overflow-hidden select-none">
        <svg
          ref={svgRef}
          viewBox={`${minX} ${minY} ${viewW} ${viewH}`}
          onWheel={handleWheel}
          onPointerDown={handlePointerDownBackground}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="h-full w-full cursor-grab active:cursor-grabbing"
        >
          {/* Optional Drafting Grid */}
          {showGrid && (
            <g pointerEvents="none">
              {Array.from(
                { length: Math.min(120, Math.floor((gridMaxX - gridMinX) / gridStep) + 1) },
                (_, i) => {
                  const x = gridMinX + i * gridStep;
                  const major = x % (gridStep * 4) === 0;
                  return (
                    <line
                      key={`gx-${x}`}
                      x1={x}
                      y1={minY}
                      x2={x}
                      y2={minY + viewH}
                      stroke={major ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.035)'}
                      strokeWidth={strokeUnit * 0.8}
                    />
                  );
                }
              )}
              {Array.from(
                { length: Math.min(120, Math.floor((gridMaxY - gridMinY) / gridStep) + 1) },
                (_, i) => {
                  const y = gridMinY + i * gridStep;
                  const major = y % (gridStep * 4) === 0;
                  return (
                    <line
                      key={`gy-${y}`}
                      x1={minX}
                      y1={y}
                      x2={minX + viewW}
                      y2={y}
                      stroke={major ? 'rgba(148,163,184,0.08)' : 'rgba(148,163,184,0.035)'}
                      strokeWidth={strokeUnit * 0.8}
                    />
                  );
                }
              )}
            </g>
          )}

          {/* Advance Width Shaded Region */}
          <rect
            x={0}
            y={-asc}
            width={Math.max(0, glyph.advanceWidth)}
            height={asc - desc}
            fill="rgba(59, 130, 246, 0.025)"
            pointerEvents="none"
          />

          {/* Horizontal Typographic Guide Lines */}
          <g pointerEvents="none">
            {guideLines.map((guide) => {
              const svgY = -guide.value;
              return (
                <g key={guide.label}>
                  <line
                    x1={minX}
                    y1={svgY}
                    x2={minX + viewW}
                    y2={svgY}
                    stroke={guide.color}
                    strokeOpacity={guide.value === 0 ? 0.82 : 0.55}
                    strokeWidth={guide.value === 0 ? strokeUnit * 1.4 : strokeUnit}
                    strokeDasharray={guide.dash}
                  />
                  <text
                    x={minX + viewW * 0.02}
                    y={svgY - labelFontSize * 0.35}
                    fill={guide.color}
                    fillOpacity={0.92}
                    fontSize={labelFontSize}
                    fontFamily="'JetBrains Mono', monospace"
                  >
                    {guide.label}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Origin Vertical Guide (X = 0) */}
          <line
            x1={0}
            y1={minY}
            x2={0}
            y2={minY + viewH}
            stroke="#64748B"
            strokeOpacity={0.5}
            strokeDasharray={`${strokeUnit * 6} ${strokeUnit * 4}`}
            strokeWidth={strokeUnit * 1.1}
            pointerEvents="none"
          />

          {/* Draggable Advance Width Vertical Guide (AW: xxx) */}
          <g>
            <line
              x1={glyph.advanceWidth}
              y1={minY}
              x2={glyph.advanceWidth}
              y2={minY + viewH}
              stroke="#94A3B8"
              strokeOpacity={0.75}
              strokeWidth={strokeUnit * 1.4}
              strokeDasharray={`${strokeUnit * 7} ${strokeUnit * 4}`}
              pointerEvents="none"
            />
            <line
              x1={glyph.advanceWidth}
              y1={minY}
              x2={glyph.advanceWidth}
              y2={minY + viewH}
              stroke="transparent"
              strokeWidth={strokeUnit * 22}
              className="cursor-ew-resize"
              onPointerDown={handlePointerDownAdvance}
            />
            <g
              transform={`translate(${glyph.advanceWidth}, ${-asc - labelFontSize * 0.7})`}
              className="cursor-ew-resize"
              onPointerDown={handlePointerDownAdvance}
            >
              <text
                x={strokeUnit * 6}
                y={0}
                fill="#CBD5E1"
                fontSize={labelFontSize}
                fontFamily="'JetBrains Mono', monospace"
              >
                AW: {glyph.advanceWidth}
              </text>
            </g>
          </g>

          {/* Glyph Path(s) */}
          {displayCommands.length > 0 && (
            <g onPointerDown={handlePointerDownGlyph} className="cursor-move">
              {baseSvgD && (
                <path
                  d={baseSvgD}
                  fill={transformScope === 'layer' && hasLayerSplit ? '#CBD5E1' : '#E2E8F0'}
                  fillOpacity={transformScope === 'layer' && hasLayerSplit ? 0.65 : 0.92}
                  stroke="#3B82F6"
                  strokeOpacity={transformScope === 'layer' && hasLayerSplit ? 0.3 : 0.65}
                  strokeWidth={strokeUnit * 1.3}
                  fillRule="nonzero"
                />
              )}
              {activeLayerSvgD && (
                <path
                  d={activeLayerSvgD}
                  fill="#38BDF8"
                  fillOpacity={0.92}
                  stroke="#93C5FD"
                  strokeWidth={strokeUnit * 1.6}
                  fillRule="nonzero"
                />
              )}
            </g>
          )}

          {/* Optional Bounding Box */}
          {bounds && (
            <rect
              x={bounds.x1}
              y={-bounds.y2}
              width={bounds.width}
              height={bounds.height}
              fill="none"
              stroke="rgba(59, 130, 246, 0.35)"
              strokeWidth={strokeUnit}
              strokeDasharray={`${strokeUnit * 4} ${strokeUnit * 4}`}
              pointerEvents="none"
            />
          )}

          {/* Bezier Anchor & Off-Curve Nodes */}
          {nodes && (
            <g pointerEvents="none">
              {nodes.offCurve.map((pt, i) => (
                <g key={`off-${i}`}>
                  <line
                    x1={pt.anchorX}
                    y1={-pt.anchorY}
                    x2={pt.x}
                    y2={-pt.y}
                    stroke="#38BDF8"
                    strokeOpacity={0.55}
                    strokeWidth={strokeUnit * 0.9}
                  />
                  <circle
                    cx={pt.x}
                    cy={-pt.y}
                    r={strokeUnit * 3.1}
                    fill="#0B0F17"
                    stroke="#38BDF8"
                    strokeWidth={strokeUnit * 1.2}
                  />
                </g>
              ))}
              {nodes.onCurve.map((pt, i) => (
                <rect
                  key={`on-${i}`}
                  x={pt.x - strokeUnit * 3.4}
                  y={-pt.y - strokeUnit * 3.4}
                  width={strokeUnit * 6.8}
                  height={strokeUnit * 6.8}
                  fill={pt.kind === 'M' ? '#10B981' : '#3B82F6'}
                  stroke="#0B0F17"
                  strokeWidth={strokeUnit}
                />
              ))}
            </g>
          )}
        </svg>

        {/* Empty Glyph Guiding Message */}
        {isMissing && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
            <div className="rounded-xl border border-[#1E293B] bg-[#131A26]/85 px-5 py-3 text-center backdrop-blur-xs">
              <p className="text-xs font-medium text-[#94A3B8]">
                {isSpanish
                  ? `Glifo «${glyph.char}» vacío — usa "Clonar desde letra base" o "Importar SVG"`
                  : 'Glifo vacío — usa "Clonar desde letra base" o "Importar SVG"'}
              </p>
            </div>
          </div>
        )}

        {/* Bottom-left Color Guide Legend & Drag Hint */}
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
            <span>Arrastra el trazado en el lienzo para mover X/Y</span>
            {bounds && (
              <>
                <span>·</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {Math.round(bounds.width)} × {Math.round(bounds.height)} u
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
