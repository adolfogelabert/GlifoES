import type { FontMetrics, PathCommand } from '../types/font';
import { getPathBounds } from './pathMath';

interface Point2D {
  x: number;
  y: number;
}

/**
 * Ramer-Douglas-Peucker polyline simplification for clean, editable vector nodes.
 */
function simplifyPolygon(points: Point2D[], epsilon: number): Point2D[] {
  if (points.length <= 3 || epsilon <= 0) return points;

  const perpDist = (p: Point2D, a: Point2D, b: Point2D): number => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
    return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
  };

  const rdp = (pts: Point2D[], eps: number): Point2D[] => {
    if (pts.length <= 2) return pts;
    let maxDist = 0;
    let maxIdx = 0;
    const first = pts[0];
    const last = pts[pts.length - 1];

    for (let i = 1; i < pts.length - 1; i++) {
      const d = perpDist(pts[i], first, last);
      if (d > maxDist) {
        maxDist = d;
        maxIdx = i;
      }
    }

    if (maxDist > eps) {
      const left = rdp(pts.slice(0, maxIdx + 1), eps);
      const right = rdp(pts.slice(maxIdx), eps);
      return [...left.slice(0, -1), ...right];
    }
    return [first, last];
  };

  const simplified = rdp([...points, points[0]], epsilon);
  if (simplified.length > 1) {
    simplified.pop();
  }
  return simplified.length >= 3 ? simplified : points;
}

/**
 * Marching-Squares contour extractor on a binary pixel grid.
 * Produces clean closed polygonal boundary loops for dark shapes and inner counters.
 */
function extractBinaryContours(
  grid: Uint8Array,
  width: number,
  height: number
): Point2D[][] {
  const at = (x: number, y: number): number => {
    if (x < 0 || y < 0 || x >= width || y >= height) return 0;
    return grid[y * width + x];
  };

  // Directed boundary edges along pixel grid cell corners
  interface Edge {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    used: boolean;
  }

  const edges: Edge[] = [];
  const startMap = new Map<string, number[]>();

  const addEdge = (x1: number, y1: number, x2: number, y2: number) => {
    const idx = edges.length;
    edges.push({ x1, y1, x2, y2, used: false });
    const key = `${x1},${y1}`;
    const list = startMap.get(key);
    if (list) list.push(idx);
    else startMap.set(key, [idx]);
  };

  // For each foreground pixel (x, y), emit directed boundary edges where neighbor is background
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (at(x, y) === 0) continue;
      // Top edge (left -> right)
      if (at(x, y - 1) === 0) addEdge(x, y, x + 1, y);
      // Right edge (top -> bottom)
      if (at(x + 1, y) === 0) addEdge(x + 1, y, x + 1, y + 1);
      // Bottom edge (right -> left)
      if (at(x, y + 1) === 0) addEdge(x + 1, y + 1, x, y + 1);
      // Left edge (bottom -> top)
      if (at(x - 1, y) === 0) addEdge(x, y + 1, x, y);
    }
  }

  // Chain directed edges into closed loops
  const loops: Point2D[][] = [];
  for (let i = 0; i < edges.length; i++) {
    if (edges[i].used) continue;

    const loop: Point2D[] = [];
    let curIdx = i;
    let guard = 0;
    const maxSteps = edges.length + 2;

    while (curIdx !== -1 && guard++ < maxSteps) {
      const e = edges[curIdx];
      if (e.used) break;
      e.used = true;
      loop.push({ x: e.x1, y: e.y1 });

      const nextKey = `${e.x2},${e.y2}`;
      const candidates = startMap.get(nextKey);
      let nextIdx = -1;
      if (candidates) {
        // Prefer turning to avoid crossing at checkerboard vertices
        for (const c of candidates) {
          if (!edges[c].used) {
            nextIdx = c;
            break;
          }
        }
      }
      curIdx = nextIdx;
    }

    // Filter out tiny 1px speckle noise
    if (loop.length >= 4) {
      // Remove collinear redundant mid-points first
      const compacted: Point2D[] = [];
      for (let k = 0; k < loop.length; k++) {
        const prev = loop[(k - 1 + loop.length) % loop.length];
        const curr = loop[k];
        const next = loop[(k + 1) % loop.length];
        const cross = (curr.x - prev.x) * (next.y - curr.y) - (curr.y - prev.y) * (next.x - curr.x);
        if (Math.abs(cross) > 0.0001) {
          compacted.push(curr);
        }
      }
      if (compacted.length >= 3) {
        loops.push(compacted);
      }
    }
  }

  return loops;
}

/**
 * Vectorizes an uploaded reference image (PNG/JPG) into font-space PathCommands
 * and a clean SVG path `d` string using HTML5 Canvas thresholding + contour extraction.
 */
export async function traceImageToFontCommands(
  imageDataUrl: string,
  options: {
    threshold: number;
    simplifyPx: number;
    invert: boolean;
  },
  metrics: FontMetrics
): Promise<{ commands: PathCommand[]; svgPathD: string; nodeCount: number }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('No se pudo cargar la imagen para vectorizar.'));
    el.src = imageDataUrl;
  });

  // Downscale to crisp working resolution for fast, smooth tracing
  const maxDim = 136;
  const scaleRatio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(8, Math.round(img.width * scaleRatio));
  const h = Math.max(8, Math.round(img.height * scaleRatio));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto Canvas 2D.');
  }

  // Fill white backdrop so transparent PNGs threshold cleanly
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h).data;
  const grid = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const r = imgData[i * 4];
    const g = imgData[i * 4 + 1];
    const b = imgData[i * 4 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const isDark = lum < options.threshold;
    grid[i] = options.invert ? (isDark ? 0 : 1) : isDark ? 1 : 0;
  }

  const rawLoops = extractBinaryContours(grid, w, h);
  if (rawLoops.length === 0) {
    throw new Error(
      'No se detectaron contornos con ese umbral. Ajusta el umbral de contraste o prueba invertir blanco y negro.'
    );
  }

  // Simplify each contour with Ramer-Douglas-Peucker
  const eps = Math.max(0.4, options.simplifyPx * 0.65);
  const simplifiedLoops = rawLoops
    .map((loop) => simplifyPolygon(loop, eps))
    .filter((loop) => loop.length >= 3);

  // Convert pixel space (Y-down) to font coordinates (Y-up)
  const rawCommands: PathCommand[] = [];
  for (const loop of simplifiedLoops) {
    rawCommands.push({ type: 'M', x: loop[0].x, y: -loop[0].y });
    for (let i = 1; i < loop.length; i++) {
      rawCommands.push({ type: 'L', x: loop[i].x, y: -loop[i].y });
    }
    rawCommands.push({ type: 'Z' });
  }

  const bounds = getPathBounds(rawCommands);
  if (!bounds || (bounds.width === 0 && bounds.height === 0)) {
    throw new Error('Los contornos vectorizados están vacíos.');
  }

  // Fit neatly to the font's x-height / ascender scale
  const targetHeight = Math.round(metrics.xHeight || metrics.ascender * 0.65);
  const fitScale = targetHeight / Math.max(bounds.height, bounds.width * 0.85, 1);
  const sideBearing = Math.round((metrics.unitsPerEm || 1000) * 0.08);

  const normalized: PathCommand[] = rawCommands.map((cmd) => {
    if (cmd.type === 'Z') return { type: 'Z' };
    if (cmd.type === 'M' || cmd.type === 'L') {
      return {
        type: cmd.type,
        x: Math.round((cmd.x - bounds.x1) * fitScale + sideBearing),
        y: Math.round((cmd.y - bounds.y1) * fitScale),
      };
    }
    return cmd;
  });

  // Build readable font-space SVG path `d` string so user can inspect/edit it directly
  const dParts: string[] = [];
  let nodeCount = 0;
  for (const cmd of normalized) {
    if (cmd.type === 'M') {
      dParts.push(`M ${cmd.x} ${cmd.y}`);
      nodeCount++;
    } else if (cmd.type === 'L') {
      dParts.push(`L ${cmd.x} ${cmd.y}`);
      nodeCount++;
    } else if (cmd.type === 'Z') {
      dParts.push('Z');
    }
  }

  return {
    commands: normalized,
    svgPathD: dParts.join(' '),
    nodeCount,
  };
}
