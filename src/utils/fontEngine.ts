import opentype from 'opentype.js';
import type { EditableFont, EditableGlyph, FontMetrics, PathCommand } from '../types/font';
import { cloneCommands, getPathBounds, sanitizeCommandsForFont } from './pathMath';
import { SPANISH_ESSENTIAL_CHARS } from './spanishChars';

function extractFontName(names: Record<string, Record<string, string>> | undefined, key: string, fallback: string): string {
  const entry = names?.[key];
  if (!entry) return fallback;
  return entry.es || entry.en || Object.values(entry).find((v) => v && v.trim().length > 0) || fallback;
}

function normalizeOpentypeCommands(rawCommands: opentype.PathCommand[] | undefined): PathCommand[] {
  if (!rawCommands || rawCommands.length === 0) return [];
  const out: PathCommand[] = [];
  for (const cmd of rawCommands) {
    if (cmd.type === 'M' && cmd.x !== undefined && cmd.y !== undefined) {
      out.push({ type: 'M', x: cmd.x, y: cmd.y });
    } else if (cmd.type === 'L' && cmd.x !== undefined && cmd.y !== undefined) {
      out.push({ type: 'L', x: cmd.x, y: cmd.y });
    } else if (
      cmd.type === 'Q' &&
      cmd.x1 !== undefined &&
      cmd.y1 !== undefined &&
      cmd.x !== undefined &&
      cmd.y !== undefined
    ) {
      out.push({ type: 'Q', x1: cmd.x1, y1: cmd.y1, x: cmd.x, y: cmd.y });
    } else if (
      cmd.type === 'C' &&
      cmd.x1 !== undefined &&
      cmd.y1 !== undefined &&
      cmd.x2 !== undefined &&
      cmd.y2 !== undefined &&
      cmd.x !== undefined &&
      cmd.y !== undefined
    ) {
      out.push({
        type: 'C',
        x1: cmd.x1,
        y1: cmd.y1,
        x2: cmd.x2,
        y2: cmd.y2,
        x: cmd.x,
        y: cmd.y,
      });
    } else if (cmd.type === 'Z') {
      out.push({ type: 'Z' });
    }
  }
  return out;
}

/**
 * Ensures every contour begins with M, contains at least one drawing segment,
 * and avoids degenerate sequences that could fail CFF/TrueType serialization.
 */
function buildCleanOpentypePath(commands: PathCommand[]): opentype.Path {
  const path = new opentype.Path();
  const sanitized = sanitizeCommandsForFont(commands);
  if (sanitized.length === 0) return path;

  const contours: PathCommand[][] = [];
  let current: PathCommand[] = [];

  for (const cmd of sanitized) {
    if (cmd.type === 'M') {
      if (current.length > 0) contours.push(current);
      current = [cmd];
    } else if (current.length > 0) {
      current.push(cmd);
    }
  }
  if (current.length > 0) contours.push(current);

  for (const contour of contours) {
    if (contour[0].type !== 'M') continue;
    const hasDrawable = contour.some((c) => c.type === 'L' || c.type === 'Q' || c.type === 'C');
    if (!hasDrawable) continue;

    for (const cmd of contour) {
      if (cmd.type === 'M') path.moveTo(cmd.x, cmd.y);
      else if (cmd.type === 'L') path.lineTo(cmd.x, cmd.y);
      else if (cmd.type === 'Q') path.quadraticCurveTo(cmd.x1, cmd.y1, cmd.x, cmd.y);
      else if (cmd.type === 'C') path.bezierCurveTo(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y);
      else if (cmd.type === 'Z') path.close();
    }
    if (contour[contour.length - 1].type !== 'Z') {
      path.close();
    }
  }

  return path;
}

export function ensureSpanishSlots(glyphs: EditableGlyph[], metrics: FontMetrics): EditableGlyph[] {
  const existingUnicodes = new Set<number>();
  for (const g of glyphs) {
    if (g.unicode !== null) existingUnicodes.add(g.unicode);
    for (const u of g.unicodes) existingUnicodes.add(u);
  }

  const additions: EditableGlyph[] = [];
  const defaultWidth = Math.round(metrics.unitsPerEm * 0.56);

  for (const spec of SPANISH_ESSENTIAL_CHARS) {
    if (!existingUnicodes.has(spec.unicode)) {
      additions.push({
        id: `es-virtual-${spec.unicode}`,
        name: spec.name,
        unicode: spec.unicode,
        unicodes: [spec.unicode],
        char: spec.char,
        advanceWidth: defaultWidth,
        commands: [],
        originalCommands: [],
        originalAdvanceWidth: defaultWidth,
        isModified: false,
        isVirtual: true,
        lastLayerStart: null,
      });
    }
  }

  return [...glyphs, ...additions];
}

export function parseFontArrayBuffer(buffer: ArrayBuffer, fileName: string): EditableFont {
  const font = opentype.parse(buffer);
  const unitsPerEm = font.unitsPerEm || 1000;
  const ascender = Number.isFinite(font.ascender) ? Math.round(font.ascender) : Math.round(unitsPerEm * 0.8);
  const descender = Number.isFinite(font.descender) ? Math.round(font.descender) : -Math.round(unitsPerEm * 0.2);

  const familyName = extractFontName(
    font.names as unknown as Record<string, Record<string, string>>,
    'fontFamily',
    fileName.replace(/\.[^.]+$/, '') || 'Fuente'
  );
  const styleName = extractFontName(
    font.names as unknown as Record<string, Record<string, string>>,
    'fontSubfamily',
    'Regular'
  );

  const rawGlyphs: EditableGlyph[] = [];
  let detectedXHeight = (font.tables as { os2?: { sxHeight?: number } })?.os2?.sxHeight || 0;
  let detectedCapHeight = (font.tables as { os2?: { sCapHeight?: number } })?.os2?.sCapHeight || 0;

  for (let i = 0; i < font.glyphs.length; i++) {
    const g = font.glyphs.get(i);
    if (!g) continue;

    const commands = normalizeOpentypeCommands(g.path?.commands);
    const unicodes = Array.isArray(g.unicodes) && g.unicodes.length > 0
      ? g.unicodes.filter((u) => Number.isFinite(u) && u > 0)
      : g.unicode && g.unicode > 0
        ? [g.unicode]
        : [];
    const primaryUnicode = unicodes.length > 0 ? unicodes[0] : null;
    const char = primaryUnicode !== null ? String.fromCodePoint(primaryUnicode) : '';
    const advanceWidth =
      typeof g.advanceWidth === 'number' && Number.isFinite(g.advanceWidth)
        ? Math.round(g.advanceWidth)
        : Math.round(unitsPerEm * 0.5);

    if (primaryUnicode === 0x78 && !detectedXHeight && commands.length > 0) {
      const b = getPathBounds(commands);
      if (b && b.y2 > 0) detectedXHeight = Math.round(b.y2);
    }
    if (primaryUnicode === 0x48 && !detectedCapHeight && commands.length > 0) {
      const b = getPathBounds(commands);
      if (b && b.y2 > 0) detectedCapHeight = Math.round(b.y2);
    }

    rawGlyphs.push({
      id: `glyph-${i}-${g.name || 'unnamed'}`,
      name: g.name || (i === 0 ? '.notdef' : `glyph${i}`),
      unicode: primaryUnicode,
      unicodes,
      char,
      advanceWidth,
      commands,
      originalCommands: cloneCommands(commands),
      originalAdvanceWidth: advanceWidth,
      isModified: false,
      isVirtual: false,
      lastLayerStart: null,
    });
  }

  const metrics: FontMetrics = {
    unitsPerEm,
    ascender,
    descender,
    xHeight: detectedXHeight > 0 ? Math.round(detectedXHeight) : Math.round(ascender * 0.65),
    capHeight: detectedCapHeight > 0 ? Math.round(detectedCapHeight) : Math.round(ascender * 0.88),
  };

  const glyphs = ensureSpanishSlots(rawGlyphs, metrics);

  return {
    familyName,
    styleName,
    fileName,
    metrics,
    glyphs,
    isDemo: false,
  };
}

function makeNotdefGlyph(metrics: FontMetrics): opentype.Glyph {
  const upm = metrics.unitsPerEm || 1000;
  const w = Math.round(upm * 0.55);
  const pad = Math.round(upm * 0.08);
  const t = Math.round(upm * 0.06);
  const top = Math.round(metrics.capHeight || metrics.ascender * 0.85);

  const p = new opentype.Path();
  // Outer box
  p.moveTo(pad, 0);
  p.lineTo(w - pad, 0);
  p.lineTo(w - pad, top);
  p.lineTo(pad, top);
  p.close();
  // Inner cutout
  p.moveTo(pad + t, t);
  p.lineTo(pad + t, top - t);
  p.lineTo(w - pad - t, top - t);
  p.lineTo(w - pad - t, t);
  p.close();

  return new opentype.Glyph({
    name: '.notdef',
    unicode: 0,
    advanceWidth: w,
    path: p,
  });
}

function sanitizePostScriptName(input: string, fallback: string): string {
  const cleaned = input.replace(/[^\x21-\x7E]/g, '').replace(/[[\](){}<>/%]/g, '').trim();
  return cleaned.length > 0 ? cleaned.slice(0, 48) : fallback;
}

/**
 * Sanitiza el nombre de familia para la tabla `name`: conserva espacios
 * (válidos en fontFamily/fullName) pero elimina caracteres problemáticos.
 */
function sanitizeFontFamilyName(input: string, fallback: string): string {
  const cleaned = (input || '')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/[[\](){}<>/%]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 0 ? cleaned.slice(0, 48) : fallback;
}

/**
 * Rebuilds a standards-compliant OpenType/TTF ArrayBuffer via opentype.js
 * suitable for both live @font-face rendering and .ttf download.
 */
export function buildFontArrayBuffer(editableFont: EditableFont, overrideFamilyName?: string): ArrayBuffer {
  const { metrics } = editableFont;
  const otGlyphs: opentype.Glyph[] = [];
  const usedUnicodes = new Set<number>();

  // Guarantee index 0 is .notdef
  const existingNotdef = editableFont.glyphs.find((g) => g.name === '.notdef');
  if (existingNotdef) {
    otGlyphs.push(
      new opentype.Glyph({
        name: '.notdef',
        unicode: 0,
        advanceWidth: Math.max(0, Math.round(existingNotdef.advanceWidth || metrics.unitsPerEm * 0.5)),
        path: buildCleanOpentypePath(existingNotdef.commands),
      })
    );
  } else {
    otGlyphs.push(makeNotdefGlyph(metrics));
  }

  for (const g of editableFont.glyphs) {
    if (g.name === '.notdef') continue;
    // Skip virtual Spanish slots that are still empty so missing chars cleanly show .notdef
    if (g.isVirtual && g.commands.length === 0) continue;

    let unicodeToUse: number | undefined = undefined;
    if (g.unicode !== null && g.unicode > 0 && !usedUnicodes.has(g.unicode)) {
      unicodeToUse = g.unicode;
      usedUnicodes.add(g.unicode);
    }

    const safeName = sanitizePostScriptName(
      g.name,
      unicodeToUse ? `uni${unicodeToUse.toString(16).toUpperCase().padStart(4, '0')}` : `glyph${otGlyphs.length}`
    );

    otGlyphs.push(
      new opentype.Glyph({
        name: safeName,
        unicode: unicodeToUse,
        advanceWidth: Math.max(0, Math.round(g.advanceWidth || 0)),
        path: buildCleanOpentypePath(g.commands),
      })
    );
  }

  const familyName = sanitizeFontFamilyName(overrideFamilyName || editableFont.familyName, 'GlifoESFont');
  const styleName = sanitizePostScriptName(editableFont.styleName, 'Regular');
  // Tabla `name`: fullName legible y postScriptName sin espacios (requisito OpenType)
  const fullName = `${familyName} ${styleName}`.trim();
  const postScriptName = `${familyName}-${styleName}`.replace(/\s+/g, '') || 'GlifoESFont-Regular';

  const font = new opentype.Font({
    familyName,
    styleName,
    fullName,
    postScriptName,
    unitsPerEm: Math.max(16, Math.round(metrics.unitsPerEm || 1000)),
    ascender: Math.round(metrics.ascender || 800),
    descender: Math.min(0, Math.round(metrics.descender || -200)),
    glyphs: otGlyphs,
  });

  return font.toArrayBuffer();
}

/** Devuelve el nombre de archivo .ttf según el nombre personalizado de la fuente. */
export function buildTtfFileName(editableFont: EditableFont): string {
  const baseName = (editableFont.familyName || 'fuente')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  const safe = baseName || 'fuente';
  // Si el usuario ya personalizó el nombre con sufijo -ES, se respeta tal cual.
  return /-es$/i.test(safe) ? `${safe}.ttf` : `${safe}-ES.ttf`;
}

export function downloadTtfFile(editableFont: EditableFont): string {
  const buffer = buildFontArrayBuffer(editableFont);
  const blob = new Blob([buffer], { type: 'font/ttf' });
  const url = URL.createObjectURL(blob);
  const fileName = buildTtfFileName(editableFont);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return fileName;
}
