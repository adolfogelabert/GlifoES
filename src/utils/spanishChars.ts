import type { DiacriticKind, FontMetrics, PathBounds, PathCommand, SpanishCharSpec } from '../types/font';

export const DEFAULT_PREVIEW_TEXT =
  '¡Cigüeña añeja! ¿Pingüino rápido? ÁÉÍÓÚ üÜ ñÑ';

export const SPANISH_ESSENTIAL_CHARS: SpanishCharSpec[] = [
  { char: 'ñ', unicode: 0x00f1, name: 'ntilde', baseChar: 'n', actionType: 'diacritic', diacritic: 'tilde', isUppercase: false, hint: 'Clonar "n" + virgulilla (~)' },
  { char: 'Ñ', unicode: 0x00d1, name: 'Ntilde', baseChar: 'N', actionType: 'diacritic', diacritic: 'tilde', isUppercase: true, hint: 'Clonar "N" + virgulilla (~)' },
  { char: 'á', unicode: 0x00e1, name: 'aacute', baseChar: 'a', actionType: 'diacritic', diacritic: 'acute', isUppercase: false, hint: 'Clonar "a" + acento agudo (´)' },
  { char: 'é', unicode: 0x00e9, name: 'eacute', baseChar: 'e', actionType: 'diacritic', diacritic: 'acute', isUppercase: false, hint: 'Clonar "e" + acento agudo (´)' },
  { char: 'í', unicode: 0x00ed, name: 'iacute', baseChar: 'i', actionType: 'diacritic', diacritic: 'acute', isUppercase: false, hint: 'Clonar "i" (o "ı") + acento agudo (´)' },
  { char: 'ó', unicode: 0x00f3, name: 'oacute', baseChar: 'o', actionType: 'diacritic', diacritic: 'acute', isUppercase: false, hint: 'Clonar "o" + acento agudo (´)' },
  { char: 'ú', unicode: 0x00fa, name: 'uacute', baseChar: 'u', actionType: 'diacritic', diacritic: 'acute', isUppercase: false, hint: 'Clonar "u" + acento agudo (´)' },
  { char: 'Á', unicode: 0x00c1, name: 'Aacute', baseChar: 'A', actionType: 'diacritic', diacritic: 'acute', isUppercase: true, hint: 'Clonar "A" + acento agudo (´)' },
  { char: 'É', unicode: 0x00c9, name: 'Eacute', baseChar: 'E', actionType: 'diacritic', diacritic: 'acute', isUppercase: true, hint: 'Clonar "E" + acento agudo (´)' },
  { char: 'Í', unicode: 0x00cd, name: 'Iacute', baseChar: 'I', actionType: 'diacritic', diacritic: 'acute', isUppercase: true, hint: 'Clonar "I" + acento agudo (´)' },
  { char: 'Ó', unicode: 0x00d3, name: 'Oacute', baseChar: 'O', actionType: 'diacritic', diacritic: 'acute', isUppercase: true, hint: 'Clonar "O" + acento agudo (´)' },
  { char: 'Ú', unicode: 0x00da, name: 'Uacute', baseChar: 'U', actionType: 'diacritic', diacritic: 'acute', isUppercase: true, hint: 'Clonar "U" + acento agudo (´)' },
  { char: 'ü', unicode: 0x00fc, name: 'udieresis', baseChar: 'u', actionType: 'diacritic', diacritic: 'dieresis', isUppercase: false, hint: 'Clonar "u" + diéresis (¨)' },
  { char: 'Ü', unicode: 0x00dc, name: 'Udieresis', baseChar: 'U', actionType: 'diacritic', diacritic: 'dieresis', isUppercase: true, hint: 'Clonar "U" + diéresis (¨)' },
  { char: '¿', unicode: 0x00bf, name: 'questiondown', baseChar: '?', actionType: 'invert', isUppercase: false, hint: 'Clonar "?" y rotar 180°' },
  { char: '¡', unicode: 0x00a1, name: 'exclamdown', baseChar: '!', actionType: 'invert', isUppercase: false, hint: 'Clonar "!" y rotar 180°' },
];

export const SPANISH_CHAR_BY_UNICODE = new Map<number, SpanishCharSpec>(
  SPANISH_ESSENTIAL_CHARS.map((spec) => [spec.unicode, spec])
);

export function isSpanishEssential(unicode: number | null): boolean {
  return unicode !== null && SPANISH_CHAR_BY_UNICODE.has(unicode);
}

export function formatUnicode(unicode: number | null, format: 'hex' | 'dec'): string {
  if (unicode === null || unicode === undefined) return '—';
  if (format === 'dec') return String(unicode);
  return `U+${unicode.toString(16).toUpperCase().padStart(4, '0')}`;
}

/**
 * Generates clean, geometrically balanced vector outlines for Spanish diacritics
 * (`acute`, `tilde`, `dieresis`) scaled proportionally to the loaded font's UPM.
 */
export function buildVectorDiacritic(
  kind: DiacriticKind,
  metrics: FontMetrics,
  baseBounds: PathBounds | null,
  isUppercase = false
): PathCommand[] {
  const upm = metrics.unitsPerEm || 1000;
  const cx = baseBounds ? baseBounds.cx : upm * 0.28;
  const refTop = baseBounds
    ? baseBounds.y2
    : isUppercase
      ? metrics.capHeight || metrics.ascender * 0.88
      : metrics.xHeight || metrics.ascender * 0.65;
  const gap = Math.round(upm * (isUppercase ? 0.055 : 0.068));
  const yBase = Math.round(refTop + gap);

  if (kind === 'acute') {
    const wBottom = upm * 0.045;
    const wTop = upm * 0.088;
    const h = upm * 0.145;
    const slant = upm * 0.085;
    const bx = cx - slant * 0.45;
    const tx = cx + slant * 0.75;
    return [
      { type: 'M', x: bx - wBottom * 0.5, y: yBase },
      { type: 'L', x: bx + wBottom * 0.5, y: yBase },
      { type: 'L', x: tx + wTop * 0.5, y: yBase + h },
      { type: 'L', x: tx - wTop * 0.5, y: yBase + h },
      { type: 'Z' },
    ];
  }

  if (kind === 'dieresis') {
    const r = upm * 0.044;
    const spacing = upm * 0.105;
    const cy = yBase + r;
    const k = 0.5522847498;
    const circle = (ccx: number, ccy: number, rad: number): PathCommand[] => [
      { type: 'M', x: ccx, y: ccy + rad },
      { type: 'C', x1: ccx + rad * k, y1: ccy + rad, x2: ccx + rad, y2: ccy + rad * k, x: ccx + rad, y: ccy },
      { type: 'C', x1: ccx + rad, y1: ccy - rad * k, x2: ccx + rad * k, y2: ccy - rad, x: ccx, y: ccy - rad },
      { type: 'C', x1: ccx - rad * k, y1: ccy - rad, x2: ccx - rad, y2: ccy - rad * k, x: ccx - rad, y: ccy },
      { type: 'C', x1: ccx - rad, y1: ccy + rad * k, x2: ccx - rad * k, y2: ccy + rad, x: ccx, y: ccy + rad },
      { type: 'Z' },
    ];
    return [...circle(cx - spacing, cy, r), ...circle(cx + spacing, cy, r)];
  }

  // Spanish tilde / virgulilla (~)
  const w = Math.max(upm * 0.34, baseBounds ? Math.min(baseBounds.width * 0.72, upm * 0.44) : upm * 0.34);
  const hw = w / 2;
  const thick = upm * 0.056;
  const wave = upm * 0.042;
  const midY = yBase + thick * 0.75;

  return [
    { type: 'M', x: cx - hw, y: midY - wave * 0.35 },
    {
      type: 'C',
      x1: cx - hw * 0.65,
      y1: midY + wave * 1.45,
      x2: cx - hw * 0.18,
      y2: midY + wave * 1.45,
      x: cx,
      y: midY + wave * 0.3,
    },
    {
      type: 'C',
      x1: cx + hw * 0.18,
      y1: midY - wave * 0.85,
      x2: cx + hw * 0.65,
      y2: midY - wave * 0.85,
      x: cx + hw,
      y: midY + wave * 0.65,
    },
    { type: 'L', x: cx + hw, y: midY + wave * 0.65 - thick },
    {
      type: 'C',
      x1: cx + hw * 0.65,
      y1: midY - wave * 0.85 - thick,
      x2: cx + hw * 0.18,
      y2: midY - wave * 0.85 - thick,
      x: cx,
      y: midY + wave * 0.3 - thick,
    },
    {
      type: 'C',
      x1: cx - hw * 0.18,
      y1: midY + wave * 1.45 - thick,
      x2: cx - hw * 0.65,
      y2: midY + wave * 1.45 - thick,
      x: cx - hw,
      y: midY - wave * 0.35 - thick,
    },
    { type: 'Z' },
  ];
}
