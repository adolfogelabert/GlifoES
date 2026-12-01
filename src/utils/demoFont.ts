import type { EditableFont, EditableGlyph, FontMetrics, PathCommand } from '../types/font';
import { ensureSpanishSlots } from './fontEngine';
import { cloneCommands } from './pathMath';

/**
 * Stroke-to-outline helper that turns clean geometric centerlines (polylines)
 * into crisp filled contours for our built-in geometric sans demo font.
 */
function rect(x: number, y: number, w: number, h: number): PathCommand[] {
  return [
    { type: 'M', x, y },
    { type: 'L', x: x + w, y },
    { type: 'L', x: x + w, y: y + h },
    { type: 'L', x, y: y + h },
    { type: 'Z' },
  ];
}

function ring(cx: number, cy: number, rx: number, ry: number, stroke: number): PathCommand[] {
  const k = 0.55228475;
  const irx = Math.max(10, rx - stroke);
  const iry = Math.max(10, ry - stroke);

  // Outer clockwise
  const outer: PathCommand[] = [
    { type: 'M', x: cx, y: cy + ry },
    { type: 'C', x1: cx + rx * k, y1: cy + ry, x2: cx + rx, y2: cy + ry * k, x: cx + rx, y: cy },
    { type: 'C', x1: cx + rx, y1: cy - ry * k, x2: cx + rx * k, y2: cy - ry, x: cx, y: cy - ry },
    { type: 'C', x1: cx - rx * k, y1: cy - ry, x2: cx - rx, y2: cy - ry * k, x: cx - rx, y: cy },
    { type: 'C', x1: cx - rx, y1: cy + ry * k, x2: cx - rx * k, y2: cy + ry, x: cx, y: cy + ry },
    { type: 'Z' },
  ];
  // Inner counter-clockwise
  const inner: PathCommand[] = [
    { type: 'M', x: cx, y: cy + iry },
    { type: 'C', x1: cx - irx * k, y1: cy + iry, x2: cx - irx, y2: cy + iry * k, x: cx - irx, y: cy },
    { type: 'C', x1: cx - irx, y1: cy - iry * k, x2: cx - irx * k, y2: cy - iry, x: cx, y: cy - iry },
    { type: 'C', x1: cx + irx * k, y1: cy - iry, x2: cx + irx, y2: cy - iry * k, x: cx + irx, y: cy },
    { type: 'C', x1: cx + irx, y1: cy + iry * k, x2: cx + irx * k, y2: cy + iry, x: cx, y: cy + iry },
    { type: 'Z' },
  ];
  return [...outer, ...inner];
}

function strokePolyline(points: Array<[number, number]>, thickness: number): PathCommand[] {
  const r = thickness / 2;
  const out: PathCommand[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) continue;
    const nx = (-dy / len) * r;
    const ny = (dx / len) * r;
    const ex = (dx / len) * (r * 0.35);
    const ey = (dy / len) * (r * 0.35);

    out.push(
      { type: 'M', x: x1 - ex + nx, y: y1 - ey + ny },
      { type: 'L', x: x2 + ex + nx, y: y2 + ey + ny },
      { type: 'L', x: x2 + ex - nx, y: y2 + ey - ny },
      { type: 'L', x: x1 - ex - nx, y: y1 - ey - ny },
      { type: 'Z' }
    );
  }
  return out;
}

function dot(cx: number, cy: number, r: number): PathCommand[] {
  const k = 0.55228475;
  return [
    { type: 'M', x: cx, y: cy + r },
    { type: 'C', x1: cx + r * k, y1: cy + r, x2: cx + r, y2: cy + r * k, x: cx + r, y: cy },
    { type: 'C', x1: cx + r, y1: cy - r * k, x2: cx + r * k, y2: cy - r, x: cx, y: cy - r },
    { type: 'C', x1: cx - r * k, y1: cy - r, x2: cx - r, y2: cy - r * k, x: cx - r, y: cy },
    { type: 'C', x1: cx - r, y1: cy + r * k, x2: cx - r * k, y2: cy + r, x: cx, y: cy + r },
    { type: 'Z' },
  ];
}

interface GlyphBlueprint {
  char: string;
  name: string;
  advanceWidth: number;
  commands: PathCommand[];
}

/**
 * Generates a crisp, self-contained geometric sans font ("Ejemplo Sans") missing the
 * 16 essential Spanish characters so users can immediately inspect, repair, clone,
 * import SVGs, preview live Spanish text, and export a real .ttf without hunting for a font first.
 */
export function createDemoFont(): EditableFont {
  const metrics: FontMetrics = {
    unitsPerEm: 1000,
    ascender: 800,
    descender: -200,
    xHeight: 520,
    capHeight: 700,
  };

  const s = 74; // primary stroke thickness
  const CAP = 700;
  const XH = 520;

  const blueprints: GlyphBlueprint[] = [
    {
      char: ' ',
      name: 'space',
      advanceWidth: 280,
      commands: [],
    },
    {
      char: '!',
      name: 'exclam',
      advanceWidth: 280,
      commands: [...rect(103, 175, s, 525), ...dot(140, 52, 46)],
    },
    {
      char: '?',
      name: 'question',
      advanceWidth: 500,
      commands: [
        ...strokePolyline(
          [
            [110, 560],
            [150, 648],
            [255, 675],
            [365, 645],
            [400, 555],
            [375, 460],
            [260, 385],
            [245, 295],
            [245, 200],
          ],
          s
        ),
        ...dot(245, 52, 46),
      ],
    },
    {
      char: '.',
      name: 'period',
      advanceWidth: 260,
      commands: dot(130, 48, 44),
    },
    {
      char: ',',
      name: 'comma',
      advanceWidth: 260,
      commands: [...dot(130, 54, 42), ...strokePolyline([[148, 42], [105, -75]], 48)],
    },
    {
      char: '-',
      name: 'hyphen',
      advanceWidth: 380,
      commands: rect(65, 240, 250, 66),
    },
    {
      char: '~',
      name: 'asciitilde',
      advanceWidth: 520,
      commands: strokePolyline(
        [
          [80, 320],
          [160, 390],
          [260, 330],
          [360, 270],
          [440, 340],
        ],
        58
      ),
    },
    {
      char: '´',
      name: 'acute',
      advanceWidth: 340,
      commands: strokePolyline([[120, 590], [230, 725]], 60),
    },
    {
      char: '¨',
      name: 'dieresis',
      advanceWidth: 420,
      commands: [...dot(140, 635, 42), ...dot(280, 635, 42)],
    },
    // Uppercase A-Z
    {
      char: 'A',
      name: 'A',
      advanceWidth: 640,
      commands: [
        ...strokePolyline([[95, 20], [320, CAP - 15], [545, 20]], s),
        ...rect(175, 215, 290, 66),
      ],
    },
    {
      char: 'B',
      name: 'B',
      advanceWidth: 600,
      commands: [
        ...rect(85, 0, s, CAP),
        ...strokePolyline([[130, CAP - 37], [385, CAP - 37], [465, 610], [465, 470], [385, 385], [130, 385]], s),
        ...strokePolyline([[130, 385], [410, 385], [495, 290], [495, 115], [410, 37], [130, 37]], s),
      ],
    },
    {
      char: 'C',
      name: 'C',
      advanceWidth: 620,
      commands: strokePolyline(
        [
          [515, 575],
          [430, 658],
          [295, 668],
          [165, 615],
          [105, 480],
          [105, 220],
          [165, 85],
          [295, 32],
          [430, 42],
          [515, 125],
        ],
        s
      ),
    },
    {
      char: 'D',
      name: 'D',
      advanceWidth: 630,
      commands: [
        ...rect(85, 0, s, CAP),
        ...strokePolyline([[130, CAP - 37], [360, CAP - 37], [495, 575], [520, 350], [495, 125], [360, 37], [130, 37]], s),
      ],
    },
    {
      char: 'E',
      name: 'E',
      advanceWidth: 560,
      commands: [
        ...rect(85, 0, s, CAP),
        ...rect(85, CAP - s, 405, s),
        ...rect(85, 330, 340, 68),
        ...rect(85, 0, 415, s),
      ],
    },
    {
      char: 'F',
      name: 'F',
      advanceWidth: 540,
      commands: [
        ...rect(85, 0, s, CAP),
        ...rect(85, CAP - s, 390, s),
        ...rect(85, 330, 325, 68),
      ],
    },
    {
      char: 'G',
      name: 'G',
      advanceWidth: 650,
      commands: [
        ...strokePolyline(
          [
            [530, 575],
            [435, 662],
            [295, 668],
            [165, 615],
            [105, 480],
            [105, 220],
            [165, 85],
            [305, 32],
            [455, 50],
            [535, 155],
            [535, 330],
            [340, 330],
          ],
          s
        ),
      ],
    },
    {
      char: 'H',
      name: 'H',
      advanceWidth: 640,
      commands: [
        ...rect(85, 0, s, CAP),
        ...rect(480, 0, s, CAP),
        ...rect(85, 330, 469, 68),
      ],
    },
    {
      char: 'I',
      name: 'I',
      advanceWidth: 270,
      commands: rect(98, 0, s, CAP),
    },
    {
      char: 'J',
      name: 'J',
      advanceWidth: 480,
      commands: strokePolyline([[365, CAP], [365, 180], [320, 65], [220, 34], [115, 70], [85, 160]], s),
    },
    {
      char: 'K',
      name: 'K',
      advanceWidth: 600,
      commands: [
        ...rect(85, 0, s, CAP),
        ...strokePolyline([[505, CAP - 15], [140, 320], [515, 15]], s),
      ],
    },
    {
      char: 'L',
      name: 'L',
      advanceWidth: 520,
      commands: [...rect(85, 0, s, CAP), ...rect(85, 0, 375, s)],
    },
    {
      char: 'M',
      name: 'M',
      advanceWidth: 740,
      commands: [
        ...rect(85, 0, s, CAP),
        ...rect(580, 0, s, CAP),
        ...strokePolyline([[122, CAP - 20], [370, 210], [617, CAP - 20]], s),
      ],
    },
    {
      char: 'N',
      name: 'N',
      advanceWidth: 640,
      commands: [
        ...rect(85, 0, s, CAP),
        ...rect(480, 0, s, CAP),
        ...strokePolyline([[125, CAP - 15], [515, 15]], s),
      ],
    },
    {
      char: 'O',
      name: 'O',
      advanceWidth: 670,
      commands: ring(335, 350, 250, 350, s),
    },
    {
      char: 'P',
      name: 'P',
      advanceWidth: 590,
      commands: [
        ...rect(85, 0, s, CAP),
        ...strokePolyline([[130, CAP - 37], [385, CAP - 37], [485, 595], [485, 455], [385, 360], [130, 360]], s),
      ],
    },
    {
      char: 'Q',
      name: 'Q',
      advanceWidth: 670,
      commands: [...ring(335, 350, 250, 350, s), ...strokePolyline([[390, 175], [580, -35]], s)],
    },
    {
      char: 'R',
      name: 'R',
      advanceWidth: 610,
      commands: [
        ...rect(85, 0, s, CAP),
        ...strokePolyline([[130, CAP - 37], [385, CAP - 37], [485, 595], [485, 455], [385, 360], [130, 360]], s),
        ...strokePolyline([[340, 355], [515, 15]], s),
      ],
    },
    {
      char: 'S',
      name: 'S',
      advanceWidth: 580,
      commands: strokePolyline(
        [
          [475, 580],
          [395, 658],
          [265, 668],
          [145, 620],
          [110, 520],
          [145, 425],
          [285, 375],
          [435, 325],
          [485, 220],
          [450, 95],
          [330, 32],
          [185, 45],
          [95, 130],
        ],
        s
      ),
    },
    {
      char: 'T',
      name: 'T',
      advanceWidth: 580,
      commands: [...rect(55, CAP - s, 470, s), ...rect(253, 0, s, CAP)],
    },
    {
      char: 'U',
      name: 'U',
      advanceWidth: 630,
      commands: strokePolyline(
        [
          [122, CAP],
          [122, 210],
          [165, 85],
          [270, 34],
          [360, 34],
          [465, 85],
          [508, 210],
          [508, CAP],
        ],
        s
      ),
    },
    {
      char: 'V',
      name: 'V',
      advanceWidth: 620,
      commands: strokePolyline([[95, CAP - 10], [310, 20], [525, CAP - 10]], s),
    },
    {
      char: 'W',
      name: 'W',
      advanceWidth: 820,
      commands: strokePolyline([[85, CAP - 10], [225, 25], [410, 495], [595, 25], [735, CAP - 10]], s),
    },
    {
      char: 'X',
      name: 'X',
      advanceWidth: 600,
      commands: [
        ...strokePolyline([[100, CAP - 15], [500, 15]], s),
        ...strokePolyline([[500, CAP - 15], [100, 15]], s),
      ],
    },
    {
      char: 'Y',
      name: 'Y',
      advanceWidth: 590,
      commands: [
        ...strokePolyline([[95, CAP - 10], [295, 340], [495, CAP - 10]], s),
        ...rect(258, 0, s, 355),
      ],
    },
    {
      char: 'Z',
      name: 'Z',
      advanceWidth: 570,
      commands: [
        ...rect(80, CAP - s, 410, s),
        ...strokePolyline([[465, CAP - 35], [105, 35]], s),
        ...rect(80, 0, 410, s),
      ],
    },
    // Lowercase a-z
    {
      char: 'a',
      name: 'a',
      advanceWidth: 540,
      commands: [
        ...strokePolyline([[105, 435], [190, 488], [320, 488], [410, 430], [428, 340], [428, 0]], 68),
        ...strokePolyline([[420, 285], [225, 278], [115, 225], [95, 130], [135, 50], [245, 32], [370, 62], [425, 145]], 66),
      ],
    },
    {
      char: 'b',
      name: 'b',
      advanceWidth: 560,
      commands: [...rect(85, 0, 68, 740), ...ring(310, 260, 175, 255, 68)],
    },
    {
      char: 'c',
      name: 'c',
      advanceWidth: 500,
      commands: strokePolyline(
        [
          [420, 420],
          [345, 482],
          [240, 488],
          [135, 430],
          [100, 320],
          [100, 200],
          [135, 90],
          [240, 32],
          [345, 38],
          [420, 100],
        ],
        68
      ),
    },
    {
      char: 'd',
      name: 'd',
      advanceWidth: 560,
      commands: [...rect(407, 0, 68, 740), ...ring(250, 260, 175, 255, 68)],
    },
    {
      char: 'e',
      name: 'e',
      advanceWidth: 530,
      commands: [
        ...strokePolyline(
          [
            [435, 115],
            [360, 42],
            [250, 32],
            [140, 92],
            [100, 210],
            [100, 315],
            [140, 435],
            [260, 488],
            [380, 440],
            [435, 335],
            [435, 265],
            [105, 265],
          ],
          68
        ),
      ],
    },
    {
      char: 'f',
      name: 'f',
      advanceWidth: 360,
      commands: [
        ...strokePolyline([[155, 0], [155, 615], [195, 700], [285, 720], [335, 710]], 68),
        ...rect(65, 445, 235, 64),
      ],
    },
    {
      char: 'g',
      name: 'g',
      advanceWidth: 560,
      commands: [
        ...ring(255, 268, 175, 245, 66),
        ...strokePolyline([[430, XH], [430, -55], [385, -145], [275, -175], [160, -155], [105, -95]], 68),
      ],
    },
    {
      char: 'h',
      name: 'h',
      advanceWidth: 540,
      commands: [
        ...rect(85, 0, 68, 740),
        ...strokePolyline([[125, 385], [210, 475], [325, 485], [415, 435], [445, 340], [445, 0]], 68),
      ],
    },
    {
      char: 'i',
      name: 'i',
      advanceWidth: 250,
      commands: [...rect(91, 0, 68, XH), ...dot(125, 650, 44)],
    },
    {
      char: 'ı',
      name: 'dotlessi',
      advanceWidth: 250,
      commands: rect(91, 0, 68, XH),
    },
    {
      char: 'j',
      name: 'j',
      advanceWidth: 270,
      commands: [
        ...strokePolyline([[160, XH], [160, -75], [120, -155], [45, -175]], 68),
        ...dot(160, 650, 44),
      ],
    },
    {
      char: 'k',
      name: 'k',
      advanceWidth: 520,
      commands: [
        ...rect(85, 0, 68, 740),
        ...strokePolyline([[435, XH - 10], [140, 235], [445, 10]], 68),
      ],
    },
    {
      char: 'l',
      name: 'l',
      advanceWidth: 250,
      commands: rect(91, 0, 68, 740),
    },
    {
      char: 'm',
      name: 'm',
      advanceWidth: 790,
      commands: [
        ...rect(80, 0, 68, XH),
        ...strokePolyline([[120, 390], [195, 475], [295, 485], [375, 425], [395, 330], [395, 0]], 68),
        ...strokePolyline([[395, 390], [475, 475], [575, 485], [655, 425], [678, 330], [678, 0]], 68),
      ],
    },
    {
      char: 'n',
      name: 'n',
      advanceWidth: 540,
      commands: [
        ...rect(85, 0, 68, XH),
        ...strokePolyline([[125, 385], [210, 475], [325, 485], [415, 435], [445, 340], [445, 0]], 68),
      ],
    },
    {
      char: 'o',
      name: 'o',
      advanceWidth: 560,
      commands: ring(280, 260, 195, 260, 68),
    },
    {
      char: 'p',
      name: 'p',
      advanceWidth: 560,
      commands: [...rect(85, -190, 68, 710), ...ring(310, 260, 175, 255, 68)],
    },
    {
      char: 'q',
      name: 'q',
      advanceWidth: 560,
      commands: [...rect(407, -190, 68, 710), ...ring(250, 260, 175, 255, 68)],
    },
    {
      char: 'r',
      name: 'r',
      advanceWidth: 380,
      commands: [
        ...rect(85, 0, 68, XH),
        ...strokePolyline([[125, 365], [200, 465], [305, 485], [350, 475]], 68),
      ],
    },
    {
      char: 's',
      name: 's',
      advanceWidth: 480,
      commands: strokePolyline(
        [
          [390, 430],
          [320, 482],
          [215, 486],
          [120, 445],
          [98, 370],
          [135, 300],
          [255, 265],
          [375, 225],
          [405, 145],
          [365, 62],
          [250, 32],
          [140, 50],
          [85, 110],
        ],
        66
      ),
    },
    {
      char: 't',
      name: 't',
      advanceWidth: 360,
      commands: [
        ...strokePolyline([[160, 680], [160, 120], [195, 45], [275, 35], [320, 45]], 68),
        ...rect(65, 445, 235, 64),
      ],
    },
    {
      char: 'u',
      name: 'u',
      advanceWidth: 540,
      commands: [
        ...strokePolyline([[119, XH], [119, 175], [150, 80], [240, 34], [355, 48], [420, 130]], 68),
        ...rect(387, 0, 68, XH),
      ],
    },
    {
      char: 'v',
      name: 'v',
      advanceWidth: 510,
      commands: strokePolyline([[85, XH - 10], [255, 20], [425, XH - 10]], 68),
    },
    {
      char: 'w',
      name: 'w',
      advanceWidth: 720,
      commands: strokePolyline([[80, XH - 10], [195, 25], [360, 400], [525, 25], [640, XH - 10]], 66),
    },
    {
      char: 'x',
      name: 'x',
      advanceWidth: 500,
      commands: [
        ...strokePolyline([[95, XH - 10], [405, 10]], 68),
        ...strokePolyline([[405, XH - 10], [95, 10]], 68),
      ],
    },
    {
      char: 'y',
      name: 'y',
      advanceWidth: 510,
      commands: [
        ...strokePolyline([[85, XH - 10], [255, 60]], 68),
        ...strokePolyline([[425, XH - 10], [215, -135], [155, -175], [105, -175]], 68),
      ],
    },
    {
      char: 'z',
      name: 'z',
      advanceWidth: 480,
      commands: [
        ...rect(75, XH - 66, 330, 66),
        ...strokePolyline([[380, XH - 35], [100, 35]], 66),
        ...rect(75, 0, 330, 66),
      ],
    },
    // Digits 0-9
    { char: '0', name: 'zero', advanceWidth: 580, commands: ring(290, 350, 205, 350, 70) },
    {
      char: '1',
      name: 'one',
      advanceWidth: 440,
      commands: [...rect(200, 0, 72, CAP), ...strokePolyline([[105, 575], [235, 665]], 68)],
    },
    {
      char: '2',
      name: 'two',
      advanceWidth: 560,
      commands: [
        ...strokePolyline([[100, 560], [175, 650], [295, 668], [415, 625], [450, 520], [415, 400], [105, 45]], 70),
        ...rect(85, 0, 390, 70),
      ],
    },
    {
      char: '3',
      name: 'three',
      advanceWidth: 560,
      commands: [
        ...strokePolyline([[105, 580], [200, 660], [345, 665], [440, 595], [445, 480], [360, 385], [225, 370]], 70),
        ...strokePolyline([[225, 370], [385, 350], [465, 250], [455, 115], [355, 35], [200, 35], [100, 105]], 70),
      ],
    },
    {
      char: '4',
      name: 'four',
      advanceWidth: 580,
      commands: [
        ...strokePolyline([[385, 660], [95, 215], [495, 215]], 70),
        ...rect(355, 0, 72, CAP),
      ],
    },
    {
      char: '5',
      name: 'five',
      advanceWidth: 560,
      commands: [
        ...rect(115, CAP - 70, 345, 70),
        ...strokePolyline([[150, CAP - 35], [135, 385], [295, 425], [420, 375], [460, 240], [420, 95], [290, 34], [150, 55], [95, 125]], 70),
      ],
    },
    {
      char: '6',
      name: 'six',
      advanceWidth: 570,
      commands: [
        ...strokePolyline([[425, 645], [285, 668], [155, 575], [105, 390], [105, 215]], 70),
        ...ring(285, 220, 185, 215, 68),
      ],
    },
    {
      char: '7',
      name: 'seven',
      advanceWidth: 540,
      commands: [
        ...rect(80, CAP - 70, 385, 70),
        ...strokePolyline([[435, CAP - 35], [200, 15]], 72),
      ],
    },
    {
      char: '8',
      name: 'eight',
      advanceWidth: 580,
      commands: [
        ...ring(290, 520, 175, 175, 66),
        ...ring(290, 195, 195, 195, 68),
      ],
    },
    {
      char: '9',
      name: 'nine',
      advanceWidth: 570,
      commands: [
        ...ring(285, 475, 185, 215, 68),
        ...strokePolyline([[465, 460], [465, 290], [410, 110], [280, 35], [155, 55]], 70),
      ],
    },
  ];

  const notdefCommands: PathCommand[] = [
    ...rect(75, 0, 410, 700),
    // Inner cutout CCW
    { type: 'M', x: 135, y: 60 },
    { type: 'L', x: 135, y: 640 },
    { type: 'L', x: 425, y: 640 },
    { type: 'L', x: 425, y: 60 },
    { type: 'Z' },
  ];

  const baseGlyphs: EditableGlyph[] = [
    {
      id: 'glyph-0-.notdef',
      name: '.notdef',
      unicode: null,
      unicodes: [],
      char: '',
      advanceWidth: 560,
      commands: notdefCommands,
      originalCommands: cloneCommands(notdefCommands),
      originalAdvanceWidth: 560,
      isModified: false,
      isVirtual: false,
      lastLayerStart: null,
    },
    ...blueprints.map((bp, idx) => {
      const code = bp.char.codePointAt(0) ?? null;
      return {
        id: `glyph-${idx + 1}-${bp.name}`,
        name: bp.name,
        unicode: code,
        unicodes: code !== null ? [code] : [],
        char: bp.char,
        advanceWidth: bp.advanceWidth,
        commands: bp.commands,
        originalCommands: cloneCommands(bp.commands),
        originalAdvanceWidth: bp.advanceWidth,
        isModified: false,
        isVirtual: false,
        lastLayerStart: null,
      };
    }),
  ];

  return {
    familyName: 'DemoSans',
    styleName: 'Regular',
    fileName: 'DemoSans.ttf',
    metrics,
    glyphs: ensureSpanishSlots(baseGlyphs, metrics),
    isDemo: true,
  };
}
