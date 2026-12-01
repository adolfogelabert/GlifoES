import type { FontMetrics, PathCommand } from '../types/font';
import { getPathBounds } from './pathMath';

type Mat2D = [number, number, number, number, number, number];

const IDENTITY_MAT: Mat2D = [1, 0, 0, 1, 0, 0];

function mulMat(a: Mat2D, b: Mat2D): Mat2D {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

function applyMat(m: Mat2D, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function parseTransformAttr(attr: string | null): Mat2D {
  if (!attr) return IDENTITY_MAT;
  let mat: Mat2D = [...IDENTITY_MAT];
  const regex = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]+)\)/gi;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(attr)) !== null) {
    const fn = match[1].toLowerCase();
    const nums = match[2]
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));

    let next: Mat2D = [...IDENTITY_MAT];
    if (fn === 'matrix' && nums.length >= 6) {
      next = [nums[0], nums[1], nums[2], nums[3], nums[4], nums[5]];
    } else if (fn === 'translate' && nums.length >= 1) {
      next = [1, 0, 0, 1, nums[0], nums[1] ?? 0];
    } else if (fn === 'scale' && nums.length >= 1) {
      next = [nums[0], 0, 0, nums[1] ?? nums[0], 0, 0];
    } else if (fn === 'rotate' && nums.length >= 1) {
      const rad = (nums[0] * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      if (nums.length >= 3) {
        const cx = nums[1];
        const cy = nums[2];
        next = mulMat(mulMat([1, 0, 0, 1, cx, cy], [cos, sin, -sin, cos, 0, 0]), [1, 0, 0, 1, -cx, -cy]);
      } else {
        next = [cos, sin, -sin, cos, 0, 0];
      }
    } else if (fn === 'skewx' && nums.length >= 1) {
      next = [1, 0, Math.tan((nums[0] * Math.PI) / 180), 1, 0, 0];
    } else if (fn === 'skewy' && nums.length >= 1) {
      next = [1, Math.tan((nums[0] * Math.PI) / 180), 0, 1, 0, 0];
    }

    mat = mulMat(mat, next);
  }
  return mat;
}

/**
 * Converts an SVG elliptical arc segment to one or more cubic Bezier curves.
 * Follows W3C SVG 1.1 F.6.5/F.6.6 parameterization.
 */
function arcToCubicBeziers(
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  phiDeg: number,
  largeArc: number,
  sweep: number,
  x2: number,
  y2: number
): Array<{ x1: number; y1: number; x2: number; y2: number; x: number; y: number }> {
  if (x1 === x2 && y1 === y2) return [];
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) {
    return [{ x1, y1, x2, y2, x: x2, y: y2 }];
  }

  const phi = (phiDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;

  const lambda = x1pSq / rxSq + y1pSq / rySq;
  if (lambda > 1) {
    const scale = Math.sqrt(lambda);
    rx *= scale;
    ry *= scale;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1pSq - ry2 * x1pSq);
  const den = rx2 * y1pSq + ry2 * x1pSq;
  const sign = largeArc === sweep ? -1 : 1;
  const coef = den === 0 ? 0 : sign * Math.sqrt(num / den);

  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * (-(ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const angle = (ux: number, uy: number, vx: number, vy: number) => {
    const dot = ux * vx + uy * vy;
    const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
    const val = Math.max(-1, Math.min(1, len === 0 ? 1 : dot / len));
    const ang = Math.acos(val);
    return ux * vy - uy * vx < 0 ? -ang : ang;
  };

  const theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dTheta = angle(
    (x1p - cxp) / rx,
    (y1p - cyp) / ry,
    (-x1p - cxp) / rx,
    (-y1p - cyp) / ry
  );

  if (sweep === 0 && dTheta > 0) dTheta -= 2 * Math.PI;
  if (sweep === 1 && dTheta < 0) dTheta += 2 * Math.PI;

  const segments = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI / 2)));
  const delta = dTheta / segments;
  const t = (8 / 3) * Math.sin(delta / 4) * Math.sin(delta / 4) / Math.sin(delta / 2);

  const out: Array<{ x1: number; y1: number; x2: number; y2: number; x: number; y: number }> = [];
  for (let i = 0; i < segments; i++) {
    const a1 = theta1 + i * delta;
    const a2 = a1 + delta;
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);
    const cos2 = Math.cos(a2);
    const sin2 = Math.sin(a2);

    const p1x = cos1 - t * sin1;
    const p1y = sin1 + t * cos1;
    const p2x = cos2 + t * sin2;
    const p2y = sin2 - t * cos2;

    const toOrig = (ux: number, uy: number): [number, number] => [
      cosPhi * rx * ux - sinPhi * ry * uy + cx,
      sinPhi * rx * ux + cosPhi * ry * uy + cy,
    ];

    const [c1x, c1y] = toOrig(p1x, p1y);
    const [c2x, c2y] = toOrig(p2x, p2y);
    const [ex, ey] = toOrig(cos2, sin2);
    out.push({ x1: c1x, y1: c1y, x2: c2x, y2: c2y, x: ex, y: ey });
  }
  return out;
}

/**
 * Parses an SVG `d` path string into absolute M/L/Q/C/Z commands in SVG space.
 */
export function parseSvgPathData(d: string): PathCommand[] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens) return [];

  const cmds: PathCommand[] = [];
  let idx = 0;
  let cmd = '';
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  let lastCtrlX: number | null = null;
  let lastCtrlY: number | null = null;
  let lastCmdType = '';

  const isLetter = (s: string) => /^[a-zA-Z]$/.test(s);
  const nextNum = () => {
    const val = parseFloat(tokens[idx++]);
    return Number.isFinite(val) ? val : 0;
  };

  while (idx < tokens.length) {
    if (isLetter(tokens[idx])) {
      cmd = tokens[idx++];
    } else if (!cmd) {
      idx++;
      continue;
    }

    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();

    if (upper === 'Z') {
      cmds.push({ type: 'Z' });
      curX = startX;
      curY = startY;
      lastCtrlX = null;
      lastCtrlY = null;
      lastCmdType = 'Z';
      cmd = '';
      continue;
    }

    if (upper === 'M') {
      const x = nextNum() + (rel ? curX : 0);
      const y = nextNum() + (rel ? curY : 0);
      cmds.push({ type: 'M', x, y });
      curX = x;
      curY = y;
      startX = x;
      startY = y;
      lastCtrlX = null;
      lastCtrlY = null;
      lastCmdType = 'M';
      // Subsequent coordinate pairs after M are implicit L
      cmd = rel ? 'l' : 'L';
      continue;
    }

    if (upper === 'L') {
      const x = nextNum() + (rel ? curX : 0);
      const y = nextNum() + (rel ? curY : 0);
      cmds.push({ type: 'L', x, y });
      curX = x;
      curY = y;
      lastCtrlX = null;
      lastCtrlY = null;
      lastCmdType = 'L';
      continue;
    }

    if (upper === 'H') {
      const x = nextNum() + (rel ? curX : 0);
      cmds.push({ type: 'L', x, y: curY });
      curX = x;
      lastCtrlX = null;
      lastCtrlY = null;
      lastCmdType = 'L';
      continue;
    }

    if (upper === 'V') {
      const y = nextNum() + (rel ? curY : 0);
      cmds.push({ type: 'L', x: curX, y });
      curY = y;
      lastCtrlX = null;
      lastCtrlY = null;
      lastCmdType = 'L';
      continue;
    }

    if (upper === 'C') {
      const x1 = nextNum() + (rel ? curX : 0);
      const y1 = nextNum() + (rel ? curY : 0);
      const x2 = nextNum() + (rel ? curX : 0);
      const y2 = nextNum() + (rel ? curY : 0);
      const x = nextNum() + (rel ? curX : 0);
      const y = nextNum() + (rel ? curY : 0);
      cmds.push({ type: 'C', x1, y1, x2, y2, x, y });
      lastCtrlX = x2;
      lastCtrlY = y2;
      curX = x;
      curY = y;
      lastCmdType = 'C';
      continue;
    }

    if (upper === 'S') {
      const x1: number =
        (lastCmdType === 'C' || lastCmdType === 'S') && lastCtrlX !== null
          ? 2 * curX - lastCtrlX
          : curX;
      const y1: number =
        (lastCmdType === 'C' || lastCmdType === 'S') && lastCtrlY !== null
          ? 2 * curY - lastCtrlY
          : curY;
      const x2 = nextNum() + (rel ? curX : 0);
      const y2 = nextNum() + (rel ? curY : 0);
      const x = nextNum() + (rel ? curX : 0);
      const y = nextNum() + (rel ? curY : 0);
      cmds.push({ type: 'C', x1, y1, x2, y2, x, y });
      lastCtrlX = x2;
      lastCtrlY = y2;
      curX = x;
      curY = y;
      lastCmdType = 'S';
      continue;
    }

    if (upper === 'Q') {
      const x1 = nextNum() + (rel ? curX : 0);
      const y1 = nextNum() + (rel ? curY : 0);
      const x = nextNum() + (rel ? curX : 0);
      const y = nextNum() + (rel ? curY : 0);
      cmds.push({ type: 'Q', x1, y1, x, y });
      lastCtrlX = x1;
      lastCtrlY = y1;
      curX = x;
      curY = y;
      lastCmdType = 'Q';
      continue;
    }

    if (upper === 'T') {
      const x1: number =
        (lastCmdType === 'Q' || lastCmdType === 'T') && lastCtrlX !== null
          ? 2 * curX - lastCtrlX
          : curX;
      const y1: number =
        (lastCmdType === 'Q' || lastCmdType === 'T') && lastCtrlY !== null
          ? 2 * curY - lastCtrlY
          : curY;
      const x = nextNum() + (rel ? curX : 0);
      const y = nextNum() + (rel ? curY : 0);
      cmds.push({ type: 'Q', x1, y1, x, y });
      lastCtrlX = x1;
      lastCtrlY = y1;
      curX = x;
      curY = y;
      lastCmdType = 'T';
      continue;
    }

    if (upper === 'A') {
      const rx = nextNum();
      const ry = nextNum();
      const rot = nextNum();
      const largeArc = nextNum();
      const sweep = nextNum();
      const x = nextNum() + (rel ? curX : 0);
      const y = nextNum() + (rel ? curY : 0);
      const cubics = arcToCubicBeziers(curX, curY, rx, ry, rot, largeArc, sweep, x, y);
      for (const c of cubics) {
        cmds.push({ type: 'C', ...c });
      }
      curX = x;
      curY = y;
      lastCtrlX = null;
      lastCtrlY = null;
      lastCmdType = 'A';
      continue;
    }

    // Unknown token safety
    idx++;
  }

  return cmds;
}

function shapeToCommands(el: Element): PathCommand[] {
  const tag = el.tagName.toLowerCase();
  const num = (name: string, fallback = 0) => {
    const v = parseFloat(el.getAttribute(name) ?? '');
    return Number.isFinite(v) ? v : fallback;
  };

  if (tag === 'path') {
    const d = el.getAttribute('d');
    return d ? parseSvgPathData(d) : [];
  }

  if (tag === 'rect') {
    const x = num('x');
    const y = num('y');
    const w = num('width');
    const h = num('height');
    if (w <= 0 || h <= 0) return [];
    return [
      { type: 'M', x, y },
      { type: 'L', x: x + w, y },
      { type: 'L', x: x + w, y: y + h },
      { type: 'L', x, y: y + h },
      { type: 'Z' },
    ];
  }

  if (tag === 'circle' || tag === 'ellipse') {
    const cx = num('cx');
    const cy = num('cy');
    const rx = tag === 'circle' ? num('r') : num('rx');
    const ry = tag === 'circle' ? num('r') : num('ry');
    if (rx <= 0 || ry <= 0) return [];
    const k = 0.5522847498;
    return [
      { type: 'M', x: cx, y: cy - ry },
      { type: 'C', x1: cx + rx * k, y1: cy - ry, x2: cx + rx, y2: cy - ry * k, x: cx + rx, y: cy },
      { type: 'C', x1: cx + rx, y1: cy + ry * k, x2: cx + rx * k, y2: cy + ry, x: cx, y: cy + ry },
      { type: 'C', x1: cx - rx * k, y1: cy + ry, x2: cx - rx, y2: cy + ry * k, x: cx - rx, y: cy },
      { type: 'C', x1: cx - rx, y1: cy - ry * k, x2: cx - rx * k, y2: cy - ry, x: cx, y: cy - ry },
      { type: 'Z' },
    ];
  }

  if (tag === 'polygon' || tag === 'polyline') {
    const pts = (el.getAttribute('points') ?? '')
      .trim()
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (pts.length < 4) return [];
    const out: PathCommand[] = [{ type: 'M', x: pts[0], y: pts[1] }];
    for (let i = 2; i < pts.length - 1; i += 2) {
      out.push({ type: 'L', x: pts[i], y: pts[i + 1] });
    }
    if (tag === 'polygon') out.push({ type: 'Z' });
    return out;
  }

  return [];
}

function applyMatrixToCommands(cmds: PathCommand[], m: Mat2D): PathCommand[] {
  return cmds.map((cmd) => {
    if (cmd.type === 'Z') return { type: 'Z' };
    if (cmd.type === 'M' || cmd.type === 'L') {
      const [x, y] = applyMat(m, cmd.x, cmd.y);
      return { type: cmd.type, x, y };
    }
    if (cmd.type === 'Q') {
      const [x1, y1] = applyMat(m, cmd.x1, cmd.y1);
      const [x, y] = applyMat(m, cmd.x, cmd.y);
      return { type: 'Q', x1, y1, x, y };
    }
    const [x1, y1] = applyMat(m, cmd.x1, cmd.y1);
    const [x2, y2] = applyMat(m, cmd.x2, cmd.y2);
    const [x, y] = applyMat(m, cmd.x, cmd.y);
    return { type: 'C', x1, y1, x2, y2, x, y };
  });
}

/**
 * Parses an SVG document string and normalizes all vector shapes into font-space
 * Y-up PathCommands scaled cleanly to fit the font's vertical metrics.
 */
export function parseSvgToFontCommands(
  svgText: string,
  metrics: FontMetrics
): { commands: PathCommand[]; suggestedAdvanceWidth: number } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError) {
    throw new Error('El archivo SVG no tiene una estructura XML válida.');
  }

  const svgRoot = doc.querySelector('svg');
  if (!svgRoot) {
    throw new Error('No se encontró un elemento <svg> en el archivo.');
  }

  const rawCommands: PathCommand[] = [];

  const walk = (node: Element, parentMat: Mat2D) => {
    const tag = node.tagName.toLowerCase();
    if (tag === 'defs' || tag === 'clippath' || tag === 'mask' || tag === 'style' || tag === 'title' || tag === 'desc') {
      return;
    }

    const localMat = parseTransformAttr(node.getAttribute('transform'));
    const combinedMat = mulMat(parentMat, localMat);

    const shapeCmds = shapeToCommands(node);
    if (shapeCmds.length > 0) {
      rawCommands.push(...applyMatrixToCommands(shapeCmds, combinedMat));
    }

    for (const child of Array.from(node.children)) {
      walk(child, combinedMat);
    }
  };

  walk(svgRoot, IDENTITY_MAT);

  if (rawCommands.length === 0) {
    throw new Error('El archivo SVG no contiene trazados (<path>) ni formas vectoriales importables.');
  }

  // Flip Y (SVG Y-down -> Font Y-up)
  const flipped: PathCommand[] = rawCommands.map((cmd) => {
    if (cmd.type === 'Z') return { type: 'Z' };
    if (cmd.type === 'M' || cmd.type === 'L') {
      return { type: cmd.type, x: cmd.x, y: -cmd.y };
    }
    if (cmd.type === 'Q') {
      return { type: 'Q', x1: cmd.x1, y1: -cmd.y1, x: cmd.x, y: -cmd.y };
    }
    return {
      type: 'C',
      x1: cmd.x1,
      y1: -cmd.y1,
      x2: cmd.x2,
      y2: -cmd.y2,
      x: cmd.x,
      y: -cmd.y,
    };
  });

  const bounds = getPathBounds(flipped);
  if (!bounds || (bounds.width === 0 && bounds.height === 0)) {
    throw new Error('Los trazados del SVG tienen dimensiones vacías.');
  }

  const targetHeight = Math.max(metrics.capHeight || metrics.ascender * 0.85, metrics.unitsPerEm * 0.65);
  const maxDim = Math.max(bounds.height, bounds.width * 0.85, 1);
  const scale = targetHeight / maxDim;
  const sideBearing = Math.round(metrics.unitsPerEm * 0.06);

  const norm = (x: number, y: number): [number, number] => [
    (x - bounds.x1) * scale + sideBearing,
    (y - bounds.y1) * scale,
  ];

  const normalized: PathCommand[] = flipped.map((cmd) => {
    if (cmd.type === 'Z') return { type: 'Z' };
    if (cmd.type === 'M' || cmd.type === 'L') {
      const [x, y] = norm(cmd.x, cmd.y);
      return { type: cmd.type, x, y };
    }
    if (cmd.type === 'Q') {
      const [x1, y1] = norm(cmd.x1, cmd.y1);
      const [x, y] = norm(cmd.x, cmd.y);
      return { type: 'Q', x1, y1, x, y };
    }
    const [x1, y1] = norm(cmd.x1, cmd.y1);
    const [x2, y2] = norm(cmd.x2, cmd.y2);
    const [x, y] = norm(cmd.x, cmd.y);
    return { type: 'C', x1, y1, x2, y2, x, y };
  });

  const finalWidth = Math.round(bounds.width * scale + sideBearing * 2);
  return {
    commands: normalized,
    suggestedAdvanceWidth: Math.max(Math.round(metrics.unitsPerEm * 0.25), finalWidth),
  };
}

export const VIRGULILLA_PRESET_PATH =
  'M 140 720 C 185 785, 255 785, 300 740 C 335 705, 385 705, 425 755 L 445 715 C 395 655, 330 655, 285 700 C 245 735, 195 735, 160 685 Z';

/**
 * Parses either a complete `<svg>...</svg>` string OR a raw SVG path `d` string
 * (such as pasted font-space path data like the virgulilla preset).
 */
export function parseSvgInputToFontCommands(
  input: string,
  metrics: FontMetrics
): { commands: PathCommand[]; suggestedAdvanceWidth: number } {
  const trimmed = input.trim();
  if (!trimmed) {
    throw new Error('Pega código SVG o un trazado de comandos (M, L, C, Q, Z) para analizar.');
  }

  // Full SVG markup
  if (trimmed.includes('<svg')) {
    return parseSvgToFontCommands(trimmed, metrics);
  }

  // Extract d="..." if user pasted a standalone <path d="..."/>
  let rawD = trimmed;
  const dAttrMatch = trimmed.match(/d\s*=\s*["']([^"']+)["']/i);
  if (dAttrMatch) {
    rawD = dAttrMatch[1];
  }

  const parsed = parseSvgPathData(rawD);
  if (parsed.length === 0) {
    throw new Error('No se encontraron comandos vectoriales válidos en el texto pegado.');
  }

  const bounds = getPathBounds(parsed);
  if (!bounds) {
    throw new Error('El trazado pegado no contiene coordenadas válidas.');
  }

  // Keep font-space coordinates directly when they are already in typical UPM range
  const suggestedAdvanceWidth = Math.max(
    Math.round(metrics.unitsPerEm * 0.35),
    Math.round(bounds.x2 + metrics.unitsPerEm * 0.08)
  );

  return {
    commands: parsed,
    suggestedAdvanceWidth,
  };
}

