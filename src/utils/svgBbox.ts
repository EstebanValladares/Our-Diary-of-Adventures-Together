export interface BBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface PastelZoneColor {
  fill: string;
  stroke: string;
  badgeBg: string;
  badgeText: string;
}

export const PASTEL_ZONE_PALETTE: readonly PastelZoneColor[] = [
  { fill: '#E3F5EC', stroke: '#79C49E', badgeBg: '#D4EFE1', badgeText: '#2A6B4B' }, // Mint
  { fill: '#EDE8FA', stroke: '#A695E0', badgeBg: '#E3DCF7', badgeText: '#4F3D8A' }, // Lavender
  { fill: '#FDECE3', stroke: '#ECA07A', badgeBg: '#FADFD1', badgeText: '#8C4422' }, // Peach
  { fill: '#FDF5D9', stroke: '#E0BE5C', badgeBg: '#FAEDC3', badgeText: '#7D5E0D' }, // Butter
  { fill: '#E1F1FB', stroke: '#7EBBE0', badgeBg: '#D3EAF8', badgeText: '#255F85' }, // Sky
  { fill: '#FCE6EE', stroke: '#E28EAC', badgeBg: '#F9D8E4', badgeText: '#872D4D' }, // Rose
];

/**
 * Computes an accurate bounding box for an SVG path string (supports M/m, L/l, H/h, V/v, C/c, S/s, Q/q, T/t, Z/z).
 */
export function getSvgPathBbox(pathData: string): BBox {
  const tokens = pathData.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g);
  if (!tokens || tokens.length === 0) {
    return { minX: 0, minY: 0, maxX: 100, maxY: 100, width: 100, height: 100, cx: 50, cy: 50 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;
  let cmd = '';
  let i = 0;

  const record = (x: number, y: number) => {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  };

  const isCmd = (t: string) => /^[a-zA-Z]$/.test(t);

  while (i < tokens.length) {
    if (isCmd(tokens[i])) {
      cmd = tokens[i];
      i++;
      if (cmd === 'z' || cmd === 'Z') {
        curX = startX;
        curY = startY;
        continue;
      }
    }

    const num = () => parseFloat(tokens[i++]);

    switch (cmd) {
      case 'M': {
        curX = num();
        curY = num();
        startX = curX;
        startY = curY;
        record(curX, curY);
        cmd = 'L';
        break;
      }
      case 'm': {
        curX += num();
        curY += num();
        startX = curX;
        startY = curY;
        record(curX, curY);
        cmd = 'l';
        break;
      }
      case 'L': {
        curX = num();
        curY = num();
        record(curX, curY);
        break;
      }
      case 'l': {
        curX += num();
        curY += num();
        record(curX, curY);
        break;
      }
      case 'H': {
        curX = num();
        record(curX, curY);
        break;
      }
      case 'h': {
        curX += num();
        record(curX, curY);
        break;
      }
      case 'V': {
        curY = num();
        record(curX, curY);
        break;
      }
      case 'v': {
        curY += num();
        record(curX, curY);
        break;
      }
      case 'C': {
        const x1 = num();
        const y1 = num();
        const x2 = num();
        const y2 = num();
        curX = num();
        curY = num();
        record(x1, y1);
        record(x2, y2);
        record(curX, curY);
        break;
      }
      case 'c': {
        const x1 = curX + num();
        const y1 = curY + num();
        const x2 = curX + num();
        const y2 = curY + num();
        curX += num();
        curY += num();
        record(x1, y1);
        record(x2, y2);
        record(curX, curY);
        break;
      }
      case 'S':
      case 'Q': {
        const x1 = num();
        const y1 = num();
        curX = num();
        curY = num();
        record(x1, y1);
        record(curX, curY);
        break;
      }
      case 's':
      case 'q': {
        const x1 = curX + num();
        const y1 = curY + num();
        curX += num();
        curY += num();
        record(x1, y1);
        record(curX, curY);
        break;
      }
      case 'T': {
        curX = num();
        curY = num();
        record(curX, curY);
        break;
      }
      case 't': {
        curX += num();
        curY += num();
        record(curX, curY);
        break;
      }
      case 'A': {
        num();
        num();
        num();
        num();
        num();
        curX = num();
        curY = num();
        record(curX, curY);
        break;
      }
      case 'a': {
        num();
        num();
        num();
        num();
        num();
        curX += num();
        curY += num();
        record(curX, curY);
        break;
      }
      default: {
        i++;
        break;
      }
    }
  }

  if (!isFinite(minX)) {
    return { minX: 0, minY: 0, maxX: 100, maxY: 100, width: 100, height: 100, cx: 50, cy: 50 };
  }

  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width,
    height,
    cx: minX + width / 2,
    cy: minY + height / 2,
  };
}

/**
 * Clips a convex polygon against the half-plane closer to point A than point B.
 */
function clipPolygonByBisector(poly: Point2D[], a: Point2D, b: Point2D): Point2D[] {
  if (poly.length === 0) return [];
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;

  // Point P is inside (closer to A) if (P - M) · (B - A) <= 0
  const signedDist = (p: Point2D) => (p.x - mx) * dx + (p.y - my) * dy;

  const output: Point2D[] = [];
  for (let i = 0; i < poly.length; i++) {
    const curr = poly[i];
    const prev = poly[(i + poly.length - 1) % poly.length];
    const currDist = signedDist(curr);
    const prevDist = signedDist(prev);
    const currIn = currDist <= 0;
    const prevIn = prevDist <= 0;

    if (currIn !== prevIn) {
      const denom = prevDist - currDist;
      const t = Math.abs(denom) < 1e-9 ? 0.5 : prevDist / denom;
      output.push({
        x: prev.x + t * (curr.x - prev.x),
        y: prev.y + t * (curr.y - prev.y),
      });
    }
    if (currIn) {
      output.push(curr);
    }
  }
  return output;
}

export interface VoronoiZoneCell {
  polygon: Point2D[];
  path: string;
  bbox: BBox;
  labelPos: Point2D;
}

/**
 * Partitions a bounding box into gap-free Voronoi zone polygons for each seed point.
 * When rendered inside a state's SVG ClipPath, the state is cleanly divided into zones
 * that never spill outside the real state border.
 */
export function computeVoronoiZones(seeds: Point2D[], bounds: BBox): VoronoiZoneCell[] {
  const baseRect: Point2D[] = [
    { x: bounds.minX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.minY },
    { x: bounds.maxX, y: bounds.maxY },
    { x: bounds.minX, y: bounds.maxY },
  ];

  return seeds.map((seed, idx) => {
    let poly = baseRect;
    for (let j = 0; j < seeds.length; j++) {
      if (idx === j) continue;
      const other = seeds[j];
      if (Math.hypot(seed.x - other.x, seed.y - other.y) < 1e-6) continue;
      poly = clipPolygonByBisector(poly, seed, other);
      if (poly.length === 0) break;
    }

    if (poly.length === 0) {
      poly = baseRect;
    }

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let sumX = 0;
    let sumY = 0;

    for (const p of poly) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
      sumX += p.x;
      sumY += p.y;
    }

    const centroidX = sumX / poly.length;
    const centroidY = sumY / poly.length;

    // Blend seed & centroid so the label stays inside the actual state territory
    const labelPos: Point2D = {
      x: seed.x * 0.65 + centroidX * 0.35,
      y: seed.y * 0.65 + centroidY * 0.35,
    };

    const width = Math.max(1, maxX - minX);
    const height = Math.max(1, maxY - minY);
    const path =
      poly.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ') +
      ' Z';

    return {
      polygon: poly,
      path,
      bbox: {
        minX,
        minY,
        maxX,
        maxY,
        width,
        height,
        cx: minX + width / 2,
        cy: minY + height / 2,
      },
      labelPos,
    };
  });
}

/**
 * 12 distinct normalized organic municipal/city polygon silhouettes (centered around 0,0 in [-1..1]).
 */
export const CITY_SILHOUETTES: readonly (readonly [number, number])[][] = [
  [[-0.85, -0.35], [-0.35, -0.88], [0.35, -0.78], [0.88, -0.32], [0.76, 0.36], [0.24, 0.88], [-0.46, 0.76], [-0.92, 0.18]],
  [[-0.78, -0.64], [-0.12, -0.92], [0.58, -0.68], [0.92, -0.05], [0.64, 0.62], [-0.04, 0.90], [-0.66, 0.58], [-0.88, -0.08]],
  [[-0.92, -0.18], [-0.48, -0.76], [0.18, -0.86], [0.78, -0.44], [0.88, 0.24], [0.42, 0.82], [-0.28, 0.86], [-0.78, 0.42]],
  [[-0.68, -0.74], [0.06, -0.88], [0.74, -0.52], [0.86, 0.18], [0.48, 0.78], [-0.22, 0.88], [-0.82, 0.48], [-0.88, -0.22]],
  [[-0.86, -0.42], [-0.22, -0.90], [0.48, -0.74], [0.90, -0.12], [0.68, 0.56], [0.08, 0.88], [-0.58, 0.68], [-0.90, 0.10]],
  [[-0.74, -0.58], [-0.08, -0.86], [0.62, -0.72], [0.88, -0.16], [0.72, 0.52], [0.14, 0.90], [-0.54, 0.72], [-0.88, 0.08]],
  [[-0.88, -0.28], [-0.38, -0.84], [0.28, -0.84], [0.84, -0.36], [0.84, 0.34], [0.32, 0.86], [-0.38, 0.82], [-0.86, 0.32]],
  [[-0.64, -0.78], [0.12, -0.86], [0.78, -0.48], [0.88, 0.22], [0.42, 0.84], [-0.28, 0.84], [-0.84, 0.38], [-0.86, -0.28]],
  [[-0.82, -0.48], [-0.18, -0.88], [0.52, -0.76], [0.90, -0.18], [0.74, 0.48], [0.12, 0.88], [-0.56, 0.74], [-0.90, 0.14]],
  [[-0.76, -0.62], [-0.04, -0.90], [0.66, -0.64], [0.88, 0.04], [0.58, 0.72], [-0.12, 0.88], [-0.74, 0.54], [-0.88, -0.14]],
  [[-0.90, -0.22], [-0.42, -0.80], [0.24, -0.86], [0.82, -0.40], [0.86, 0.28], [0.36, 0.84], [-0.34, 0.84], [-0.82, 0.36]],
  [[-0.70, -0.70], [0.02, -0.88], [0.70, -0.58], [0.88, 0.12], [0.52, 0.76], [-0.18, 0.88], [-0.78, 0.48], [-0.88, -0.18]],
];

/**
 * Builds an SVG path string for a city silhouette centered at (cx, cy) with radius `r`.
 */
export function buildCityShapePath(cx: number, cy: number, r: number, shapeIndex: number): string {
  const pts = CITY_SILHOUETTES[Math.abs(shapeIndex) % CITY_SILHOUETTES.length];
  return (
    pts
      .map(([px, py], idx) => {
        const x = (cx + px * r).toFixed(2);
        const y = (cy + py * r).toFixed(2);
        return `${idx === 0 ? 'M' : 'L'} ${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}
