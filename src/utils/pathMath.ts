import type { PathBounds, PathCommand, TransformParams } from '../types/font';

export const DEFAULT_TRANSFORM: TransformParams = {
  dx: 0,
  dy: 0,
  scale: 100,
  rotation: 0,
  flipH: false,
  flipV: false,
};

export function isIdentityTransform(t: TransformParams): boolean {
  return (
    t.dx === 0 &&
    t.dy === 0 &&
    t.scale === 100 &&
    t.rotation === 0 &&
    !t.flipH &&
    !t.flipV
  );
}

export function cloneCommands(commands: PathCommand[]): PathCommand[] {
  return commands.map((cmd) => ({ ...cmd }));
}

export function getPathBounds(commands: PathCommand[]): PathBounds | null {
  if (!commands || commands.length === 0) return null;

  let x1 = Infinity;
  let y1 = Infinity;
  let x2 = -Infinity;
  let y2 = -Infinity;
  let hasPoint = false;

  const include = (x: number, y: number) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    hasPoint = true;
    if (x < x1) x1 = x;
    if (y < y1) y1 = y;
    if (x > x2) x2 = x;
    if (y > y2) y2 = y;
  };

  for (const cmd of commands) {
    if (cmd.type === 'M' || cmd.type === 'L') {
      include(cmd.x, cmd.y);
    } else if (cmd.type === 'Q') {
      include(cmd.x1, cmd.y1);
      include(cmd.x, cmd.y);
    } else if (cmd.type === 'C') {
      include(cmd.x1, cmd.y1);
      include(cmd.x2, cmd.y2);
      include(cmd.x, cmd.y);
    }
  }

  if (!hasPoint) return null;

  const width = x2 - x1;
  const height = y2 - y1;
  return {
    x1,
    y1,
    x2,
    y2,
    width,
    height,
    cx: x1 + width / 2,
    cy: y1 + height / 2,
  };
}

/**
 * Reverses contour winding order so odd reflections (flipH xor flipV) keep
 * TrueType/CFF winding semantics intact.
 */
function reverseContours(commands: PathCommand[]): PathCommand[] {
  const contours: PathCommand[][] = [];
  let current: PathCommand[] = [];

  for (const cmd of commands) {
    if (cmd.type === 'M') {
      if (current.length > 0) contours.push(current);
      current = [cmd];
    } else {
      current.push(cmd);
    }
  }
  if (current.length > 0) contours.push(current);

  const result: PathCommand[] = [];

  for (const contour of contours) {
    if (contour.length <= 1 || contour[0].type !== 'M') {
      result.push(...contour);
      continue;
    }

    const closed = contour[contour.length - 1].type === 'Z';
    const body = closed ? contour.slice(0, -1) : contour;
    if (body.length <= 1) {
      result.push(...contour);
      continue;
    }

    // Build segment list from start point to end point
    interface Seg {
      fromX: number;
      fromY: number;
      cmd: Exclude<PathCommand, { type: 'M' } | { type: 'Z' }>;
    }
    const segs: Seg[] = [];
    let curX = contour[0].x;
    let curY = contour[0].y;

    for (let i = 1; i < body.length; i++) {
      const c = body[i];
      if (c.type === 'L' || c.type === 'Q' || c.type === 'C') {
        segs.push({ fromX: curX, fromY: curY, cmd: c });
        curX = c.x;
        curY = c.y;
      }
    }

    if (segs.length === 0) {
      result.push(...contour);
      continue;
    }

    result.push({ type: 'M', x: curX, y: curY });
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      if (s.cmd.type === 'L') {
        result.push({ type: 'L', x: s.fromX, y: s.fromY });
      } else if (s.cmd.type === 'Q') {
        result.push({
          type: 'Q',
          x1: s.cmd.x1,
          y1: s.cmd.y1,
          x: s.fromX,
          y: s.fromY,
        });
      } else if (s.cmd.type === 'C') {
        result.push({
          type: 'C',
          x1: s.cmd.x2,
          y1: s.cmd.y2,
          x2: s.cmd.x1,
          y2: s.cmd.y1,
          x: s.fromX,
          y: s.fromY,
        });
      }
    }
    if (closed) {
      result.push({ type: 'Z' });
    }
  }

  return result;
}

export function transformCommands(
  commands: PathCommand[],
  params: TransformParams,
  pivot?: { x: number; y: number }
): PathCommand[] {
  if (commands.length === 0) return [];
  if (isIdentityTransform(params)) return cloneCommands(commands);

  const bounds = getPathBounds(commands);
  const cx = pivot ? pivot.x : bounds ? bounds.cx : 0;
  const cy = pivot ? pivot.y : bounds ? bounds.cy : 0;

  const s = params.scale / 100;
  const sx = (params.flipH ? -1 : 1) * s;
  const sy = (params.flipV ? -1 : 1) * s;
  // Negative angle in Y-up font coordinates produces intuitive clockwise visual rotation
  const rad = (-params.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const tx = (x: number, y: number): [number, number] => {
    const px = (x - cx) * sx;
    const py = (y - cy) * sy;
    const rx = px * cos - py * sin;
    const ry = px * sin + py * cos;
    return [rx + cx + params.dx, ry + cy + params.dy];
  };

  let out: PathCommand[] = commands.map((cmd) => {
    if (cmd.type === 'Z') return { type: 'Z' };
    if (cmd.type === 'M' || cmd.type === 'L') {
      const [x, y] = tx(cmd.x, cmd.y);
      return { type: cmd.type, x, y };
    }
    if (cmd.type === 'Q') {
      const [x1, y1] = tx(cmd.x1, cmd.y1);
      const [x, y] = tx(cmd.x, cmd.y);
      return { type: 'Q', x1, y1, x, y };
    }
    const [x1, y1] = tx(cmd.x1, cmd.y1);
    const [x2, y2] = tx(cmd.x2, cmd.y2);
    const [x, y] = tx(cmd.x, cmd.y);
    return { type: 'C', x1, y1, x2, y2, x, y };
  });

  if (params.flipH !== params.flipV) {
    out = reverseContours(out);
  }

  return out;
}

export function applyScopedTransform(
  commands: PathCommand[],
  params: TransformParams,
  scope: 'all' | 'layer',
  lastLayerStart: number | null
): PathCommand[] {
  if (commands.length === 0 || isIdentityTransform(params)) {
    return cloneCommands(commands);
  }
  if (scope === 'layer' && lastLayerStart !== null && lastLayerStart > 0 && lastLayerStart < commands.length) {
    const basePart = cloneCommands(commands.slice(0, lastLayerStart));
    const layerPart = transformCommands(commands.slice(lastLayerStart), params);
    return [...basePart, ...layerPart];
  }
  return transformCommands(commands, params);
}

/**
 * Converts font-space Y-up commands to an SVG path `d` attribute in SVG Y-down coordinates
 * (where SVG y = -fontY).
 */
export function commandsToSvgD(commands: PathCommand[], precision = 2): string {
  if (!commands || commands.length === 0) return '';
  const f = (n: number) => {
    const v = Number.isFinite(n) ? Number(n.toFixed(precision)) : 0;
    return Object.is(v, -0) ? '0' : String(v);
  };

  const parts: string[] = [];
  for (const cmd of commands) {
    if (cmd.type === 'M') {
      parts.push(`M${f(cmd.x)} ${f(-cmd.y)}`);
    } else if (cmd.type === 'L') {
      parts.push(`L${f(cmd.x)} ${f(-cmd.y)}`);
    } else if (cmd.type === 'Q') {
      parts.push(`Q${f(cmd.x1)} ${f(-cmd.y1)} ${f(cmd.x)} ${f(-cmd.y)}`);
    } else if (cmd.type === 'C') {
      parts.push(
        `C${f(cmd.x1)} ${f(-cmd.y1)} ${f(cmd.x2)} ${f(-cmd.y2)} ${f(cmd.x)} ${f(-cmd.y)}`
      );
    } else if (cmd.type === 'Z') {
      parts.push('Z');
    }
  }
  return parts.join(' ');
}

/**
 * Sanitizes and rounds commands to integer font units for crisp TTF/OTF serialization.
 */
export function sanitizeCommandsForFont(commands: PathCommand[]): PathCommand[] {
  const clean: PathCommand[] = [];
  const r = (n: number) => (Number.isFinite(n) ? Math.round(n) : 0);

  for (const cmd of commands) {
    if (cmd.type === 'M' || cmd.type === 'L') {
      clean.push({ type: cmd.type, x: r(cmd.x), y: r(cmd.y) });
    } else if (cmd.type === 'Q') {
      clean.push({
        type: 'Q',
        x1: r(cmd.x1),
        y1: r(cmd.y1),
        x: r(cmd.x),
        y: r(cmd.y),
      });
    } else if (cmd.type === 'C') {
      clean.push({
        type: 'C',
        x1: r(cmd.x1),
        y1: r(cmd.y1),
        x2: r(cmd.x2),
        y2: r(cmd.y2),
        x: r(cmd.x),
        y: r(cmd.y),
      });
    } else if (cmd.type === 'Z') {
      clean.push({ type: 'Z' });
    }
  }
  return clean;
}

export function extractAnchorNodes(commands: PathCommand[]): {
  onCurve: Array<{ x: number; y: number; kind: 'M' | 'L' | 'Q' | 'C' }>;
  offCurve: Array<{ x: number; y: number; anchorX: number; anchorY: number }>;
} {
  const onCurve: Array<{ x: number; y: number; kind: 'M' | 'L' | 'Q' | 'C' }> = [];
  const offCurve: Array<{ x: number; y: number; anchorX: number; anchorY: number }> = [];
  let prevX = 0;
  let prevY = 0;

  for (const cmd of commands) {
    if (cmd.type === 'M' || cmd.type === 'L') {
      onCurve.push({ x: cmd.x, y: cmd.y, kind: cmd.type });
      prevX = cmd.x;
      prevY = cmd.y;
    } else if (cmd.type === 'Q') {
      offCurve.push({ x: cmd.x1, y: cmd.y1, anchorX: prevX, anchorY: prevY });
      offCurve.push({ x: cmd.x1, y: cmd.y1, anchorX: cmd.x, anchorY: cmd.y });
      onCurve.push({ x: cmd.x, y: cmd.y, kind: 'Q' });
      prevX = cmd.x;
      prevY = cmd.y;
    } else if (cmd.type === 'C') {
      offCurve.push({ x: cmd.x1, y: cmd.y1, anchorX: prevX, anchorY: prevY });
      offCurve.push({ x: cmd.x2, y: cmd.y2, anchorX: cmd.x, anchorY: cmd.y });
      onCurve.push({ x: cmd.x, y: cmd.y, kind: 'C' });
      prevX = cmd.x;
      prevY = cmd.y;
    }
  }

  return { onCurve, offCurve };
}
