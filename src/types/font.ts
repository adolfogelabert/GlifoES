export type PathCommand =
  | { type: 'M'; x: number; y: number }
  | { type: 'L'; x: number; y: number }
  | { type: 'Q'; x1: number; y1: number; x: number; y: number }
  | { type: 'C'; x1: number; y1: number; x2: number; y2: number; x: number; y: number }
  | { type: 'Z' };

export interface PathBounds {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export interface EditableGlyph {
  id: string;
  name: string;
  unicode: number | null;
  unicodes: number[];
  char: string;
  advanceWidth: number;
  commands: PathCommand[];
  originalCommands: PathCommand[];
  originalAdvanceWidth: number;
  isModified: boolean;
  /** True when the glyph did not originally exist in the loaded font (e.g. a missing Spanish character slot). */
  isVirtual: boolean;
  /** Index in `commands` where the most recently appended layer (diacritic / cloned overlay / SVG) begins. */
  lastLayerStart: number | null;
}

export interface FontMetrics {
  unitsPerEm: number;
  ascender: number;
  descender: number;
  xHeight: number;
  capHeight: number;
}

export interface EditableFont {
  familyName: string;
  styleName: string;
  fileName: string;
  metrics: FontMetrics;
  glyphs: EditableGlyph[];
  isDemo: boolean;
}

export interface TransformParams {
  dx: number;
  dy: number;
  scale: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
}

export type TransformScope = 'all' | 'layer';

export type UnicodeFormat = 'hex' | 'dec';

export type DiacriticKind = 'acute' | 'tilde' | 'dieresis';

export interface SpanishCharSpec {
  char: string;
  unicode: number;
  name: string;
  baseChar: string;
  actionType: 'diacritic' | 'invert';
  diacritic?: DiacriticKind;
  isUppercase: boolean;
  hint: string;
}
