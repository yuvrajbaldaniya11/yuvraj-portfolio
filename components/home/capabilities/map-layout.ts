import type { SkillGroup } from "@/content/types";
import { wrapText } from "./text-metrics";

/*
 * Desktop mind-map geometry (viewBox units). The root sits on the left; the
 * groups fill three columns in reading order. Each group block is a header
 * box, a wrapped one-line description and an item list on a small rail.
 *
 * Edges into the first column are single cubic curves. Edges into later
 * columns would cut across item text, so they run like circuit traces: curve
 * into a free horizontal lane of the first column (above, between or below
 * its groups), along it to the gutter, then lane by lane / gutter by gutter to
 * the target header, with rounded elbows. Edges that share a lane or a gutter
 * are spread apart and ordered so they do not cross.
 */

export const W = 1104;
export const ROOT = { x: 16, w: 184, h: 68 };
/** Header box width; the description wraps inside it and items stay well within. */
export const BLOCK_W = 232;
const GUTTER = 46;
/** Left edge of each column's header boxes. */
export const COL_LEFT = [300, 300 + BLOCK_W + GUTTER, 300 + 2 * (BLOCK_W + GUTTER)];

export const HEAD_H = 36;
export const DESC_SIZE = 12;
export const DESC_LINE = 16;
export const DESC_W = BLOCK_W - 20;
export const ITEM_SIZE = 13;
export const LINE = 21;
const GAP = 44;
const PAD = 52;
/** Lane above the first / below the last group of a column. */
const EDGE_LANE = 22;
/** Spacing of parallel traces in a lane (y) or a gutter (x). */
const TRACK = 6;
/** Corner radius of the routed edges' elbows. */
const R = 10;

export type Block = {
  group: SkillGroup;
  col: number;
  /** Header box top-left. */
  x: number;
  top: number;
  desc: string[];
  /** Baselines. */
  descY: number[];
  itemY: number[];
  bottom: number;
};

function measure(group: SkillGroup) {
  const desc = wrapText(group.description, DESC_W, DESC_SIZE);
  const descY = desc.map((_, k) => HEAD_H + 17 + k * DESC_LINE);
  const first = descY[descY.length - 1] + 27;
  const itemY = group.items.map((_, k) => first + k * LINE);
  return { desc, descY, itemY, height: itemY[itemY.length - 1] + 6 };
}

/** Three columns in reading order, split where the tallest column is shortest. */
export function layout(groups: SkillGroup[]) {
  const m = groups.map(measure);
  const colH = (a: number, b: number) => m.slice(a, b).reduce((s, x) => s + x.height + GAP, 0) - GAP;
  let best = { h: Infinity, a: 1, b: 2 };
  const n = groups.length;
  for (let a = 1; a < n - 1; a++) {
    for (let b = a + 1; b < n; b++) {
      const h = Math.max(colH(0, a), colH(a, b), colH(b, n));
      if (h < best.h) best = { h, a, b };
    }
  }
  const acc = [PAD, PAD, PAD];
  const blocks: Block[] = groups.map((group, i) => {
    const col = i < best.a ? 0 : i < best.b ? 1 : 2;
    const top = acc[col];
    acc[col] += m[i].height + GAP;
    return {
      group,
      col,
      x: COL_LEFT[col],
      top,
      desc: m[i].desc,
      descY: m[i].descY.map((y) => top + y),
      itemY: m[i].itemY.map((y) => top + y),
      bottom: top + m[i].height,
    };
  });
  const height = best.h + PAD * 2;
  return { blocks, height, rootY: height / 2 - ROOT.h / 2 };
}

/** Free horizontal lanes through a column: above, between and below its groups. */
function lanes(blocks: Block[], col: number) {
  const bs = blocks.filter((b) => b.col === col);
  const ys = [bs[0].top - EDGE_LANE];
  for (let k = 0; k + 1 < bs.length; k++) ys.push((bs[k].bottom + bs[k + 1].top) / 2);
  ys.push(bs[bs.length - 1].bottom + EDGE_LANE);
  return ys;
}
const nearest = (ys: number[], y: number) => ys.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));

/** Orthogonal polyline with rounded corners (quadratic elbows). */
function rounded(points: [number, number][]) {
  // Drop zero-length legs and collinear midpoints.
  const pts = points.filter((p, k) => k === 0 || p[0] !== points[k - 1][0] || p[1] !== points[k - 1][1]);
  const keep = pts.filter((p, k) => {
    if (k === 0 || k === pts.length - 1) return true;
    const [a, c] = [pts[k - 1], pts[k + 1]];
    return !((a[0] === p[0] && p[0] === c[0]) || (a[1] === p[1] && p[1] === c[1]));
  });
  let d = "";
  for (let k = 1; k < keep.length; k++) {
    const [x, y] = keep[k];
    if (k === keep.length - 1) {
      d += ` L ${x} ${y}`;
      break;
    }
    const [px, py] = keep[k - 1];
    const [nx, ny] = keep[k + 1];
    const r = Math.min(R, Math.hypot(x - px, y - py) / 2, Math.hypot(nx - x, ny - y) / 2);
    const inX = x - Math.sign(x - px) * r;
    const inY = y - Math.sign(y - py) * r;
    const outX = x + Math.sign(nx - x) * r;
    const outY = y + Math.sign(ny - y) * r;
    d += ` L ${inX} ${inY} Q ${x} ${y}, ${outX} ${outY}`;
  }
  return d;
}

/** One `d` per block, in block order. */
export function edgePaths(blocks: Block[], rootMid: number) {
  const sx = ROOT.x + ROOT.w;
  const laneYs = [0, 1, 2].map((c) => (blocks.some((b) => b.col === c) ? lanes(blocks, c) : []));
  const gutterX = [0, 1].map((c) => COL_LEFT[c] + BLOCK_W + GUTTER / 2);

  // Waypoint ys per routed edge: lane y in each column before the target's,
  // chosen from the target backwards so each hop is short.
  type Route = { i: number; ty: number; ys: number[] };
  const routes: Route[] = [];
  blocks.forEach((b, i) => {
    if (b.col === 0) return;
    const ty = b.top + HEAD_H / 2;
    const ys: number[] = [];
    let want = ty;
    for (let c = b.col - 1; c >= 0; c--) {
      want = nearest(laneYs[c], want);
      ys.unshift(want);
    }
    routes.push({ i, ty, ys });
  });
  const nextY = (r: Route, c: number) => (c + 1 < r.ys.length ? r.ys[c + 1] : r.ty);

  // Lane offsets: edges sharing a lane are stacked by where they head next
  // (upward-bound on top), so their turns into the gutter never cross.
  const laneOff = new Map<string, number>();
  for (let c = 0; c < 2; c++) {
    const byLane = new Map<number, Route[]>();
    routes.filter((r) => r.ys.length > c).forEach((r) => byLane.set(r.ys[c], [...(byLane.get(r.ys[c]) ?? []), r]));
    byLane.forEach((rs) => {
      rs.sort((a, b) => nextY(a, c) - nextY(b, c));
      rs.forEach((r, k) => laneOff.set(`${r.i}:${c}`, (k - (rs.length - 1) / 2) * TRACK));
    });
  }
  // An edge that carries straight on into the same lane y keeps its offset (no jog).
  const yAt = (r: Route, c: number): number =>
    c > 0 && r.ys[c] === r.ys[c - 1] ? yAt(r, c - 1) : r.ys[c] + (laneOff.get(`${r.i}:${c}`) ?? 0);
  const yNext = (r: Route, c: number) => (c + 1 < r.ys.length ? yAt(r, c + 1) : r.ty);

  // Gutter slots: the edge with the longest vertical run turns first (leftmost).
  const slotX = new Map<string, number>();
  for (let c = 0; c < 2; c++) {
    const rs = routes.filter((r) => r.ys.length > c && Math.abs(yNext(r, c) - yAt(r, c)) > 0.5);
    rs.sort((a, b) => Math.abs(yNext(b, c) - yAt(b, c)) - Math.abs(yNext(a, c) - yAt(a, c)));
    rs.forEach((r, k) => slotX.set(`${r.i}:${c}`, gutterX[c] + (k - (rs.length - 1) / 2) * (TRACK + 1)));
  }

  return blocks.map((b, i) => {
    const tx = b.x;
    const ty = b.top + HEAD_H / 2;
    if (b.col === 0) {
      const dx = tx - sx;
      return `M ${sx} ${rootMid} C ${sx + dx * 0.6} ${rootMid}, ${tx - dx * 0.6} ${ty}, ${tx} ${ty}`;
    }
    const r = routes.find((x) => x.i === i)!;
    const laneStart = COL_LEFT[0] - 24;
    const y0 = yAt(r, 0);
    const pts: [number, number][] = [[laneStart, y0]];
    for (let c = 0; c < r.ys.length; c++) {
      const gx = slotX.get(`${i}:${c}`) ?? gutterX[c];
      pts.push([gx, yAt(r, c)], [gx, yNext(r, c)]);
    }
    pts.push([tx, ty]);
    const enter = `M ${sx} ${rootMid} C ${sx + 44} ${rootMid}, ${laneStart - 44} ${y0}, ${laneStart} ${y0}`;
    return enter + rounded(pts);
  });
}
