/**
 * App Dash game logic and drawing, kept free of React so the component only
 * owns the loop, input and UI. Everything is in world units: the world is
 * WORLD_H tall and as wide as the landscape screen's aspect allows.
 */

export const WORLD_H = 180;
const GROUND = 150;
const GRAVITY = 1900;
const JUMP_V = 600;
const START_SPEED = 200;
const MAX_SPEED = 430;
const ACCEL = 7;
const PLAYER = { x: 46, w: 22, h: 26 };
const ICON = 22;
export const APP_POINTS = 50;

export type DashApp = { slug: string; title: string; icon: string };
type Bug = { x: number; w: number; h: number; fly: boolean };
type Coin = { x: number; y: number; app: number; taken: boolean };
type Spark = { x: number; y: number; t: number };

export type Palette = { bg: string; fg: string; muted: string; accent: string; card: string; danger: string };

export type DashState = {
  t: number;
  speed: number;
  dist: number;
  y: number;
  vy: number;
  grounded: boolean;
  bugs: Bug[];
  coins: Coin[];
  sparks: Spark[];
  nextBug: number;
  nextCoin: number;
  taken: number;
  dead: boolean;
  /** Order apps appear in this run (shuffled), so every run shows different work. */
  order: number[];
  cursor: number;
};

/** A fresh run. `shuffle: false` gives the fixed idle scene drawn before Play (safe during render). */
export function newState(appCount: number, shuffle = true): DashState {
  const order = Array.from({ length: appCount }, (_, i) => i);
  for (let i = shuffle ? order.length - 1 : 0; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return {
    t: 0,
    speed: START_SPEED,
    dist: 0,
    y: GROUND - PLAYER.h,
    vy: 0,
    grounded: true,
    bugs: [],
    coins: [],
    sparks: [],
    // The first bug comes after a short run-up, so the player sees the game start.
    nextBug: 420,
    nextCoin: 260,
    taken: 0,
    dead: false,
    order,
    cursor: 0,
  };
}

export const score = (s: DashState) => Math.floor(s.dist / 10) + s.taken * APP_POINTS;

export function jump(s: DashState) {
  if (s.dead || !s.grounded) return false;
  s.vy = -JUMP_V;
  s.grounded = false;
  return true;
}

/** Releasing early cuts the jump short: tap for a hop, hold for a full jump. */
export function release(s: DashState) {
  if (s.vy < -JUMP_V * 0.45) s.vy = -JUMP_V * 0.45;
}

const overlap = (ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) =>
  ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

/** Advance the world. Returns the app index collected this step, if any. */
export function step(s: DashState, dt: number, width: number): number | null {
  if (s.dead) return null;
  s.t += dt;
  s.speed = Math.min(MAX_SPEED, START_SPEED + ACCEL * s.t);
  const dx = s.speed * dt;
  s.dist += dx;

  // Player physics.
  s.vy += GRAVITY * dt;
  s.y += s.vy * dt;
  if (s.y >= GROUND - PLAYER.h) {
    s.y = GROUND - PLAYER.h;
    s.vy = 0;
    s.grounded = true;
  }

  // Spawn: gaps grow with speed so a jump always fits between bugs.
  s.nextBug -= dx;
  if (s.nextBug <= 0) {
    const late = s.t > 14;
    const fly = late && Math.random() < 0.25;
    const pair = !fly && s.t > 6 && Math.random() < 0.35;
    s.bugs.push({ x: width + 10, w: pair ? 34 : 18, h: fly ? 14 : 16 + Math.random() * 6, fly });
    s.nextBug = s.speed * (0.95 + Math.random() * 0.9) + 90;
  }
  s.nextCoin -= dx;
  if (s.nextCoin <= 0 && s.order.length) {
    const app = s.order[s.cursor++ % s.order.length];
    const high = Math.random() < 0.6;
    s.coins.push({ x: width + 30, y: high ? GROUND - 92 : GROUND - 40, app, taken: false });
    s.nextCoin = 300 + Math.random() * 260;
  }

  for (const b of s.bugs) b.x -= dx;
  for (const c of s.coins) c.x -= dx;
  for (const p of s.sparks) p.t += dt;
  s.bugs = s.bugs.filter((b) => b.x + b.w > -20);
  s.coins = s.coins.filter((c) => c.x > -40 && !c.taken);
  s.sparks = s.sparks.filter((p) => p.t < 0.5);

  // Hit boxes are a little smaller than the drawings, so near misses feel fair.
  const px = PLAYER.x + 3;
  const pw = PLAYER.w - 6;
  const py = s.y + 3;
  const ph = PLAYER.h - 4;
  for (const b of s.bugs) {
    const by = b.fly ? GROUND - 52 : GROUND - b.h;
    if (overlap(px, py, pw, ph, b.x + 2, by + 2, b.w - 4, b.h - 3)) {
      s.dead = true;
      return null;
    }
  }
  for (const c of s.coins) {
    if (!c.taken && overlap(px, s.y, PLAYER.w, PLAYER.h, c.x - 2, c.y - 2, ICON + 4, ICON + 4)) {
      c.taken = true;
      s.taken++;
      s.sparks.push({ x: c.x + ICON / 2, y: c.y + ICON / 2, t: 0 });
      return c.app;
    }
  }
  return null;
}

// ── Drawing ─────────────────────────────────────────────────────────────────

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawPlayer(ctx: CanvasRenderingContext2D, s: DashState, pal: Palette) {
  const { x, w, h } = PLAYER;
  const y = s.y;
  const run = s.grounded && !s.dead ? Math.floor(s.t * 12) % 2 : 0;
  // Legs.
  ctx.fillStyle = pal.fg;
  ctx.fillRect(x + 5, y + h - 4, 4, run ? 4 : 2);
  ctx.fillRect(x + w - 9, y + h - 4, 4, run ? 2 : 4);
  // Body: a rounded phone-shaped bot in the accent colour.
  ctx.fillStyle = pal.accent;
  roundRect(ctx, x, y, w, h - 3, 6);
  ctx.fill();
  // Screen face.
  ctx.fillStyle = pal.bg;
  roundRect(ctx, x + 3, y + 4, w - 6, 11, 3);
  ctx.fill();
  ctx.fillStyle = pal.accent;
  if (s.dead) {
    ctx.fillRect(x + 6, y + 8, 3, 1.5);
    ctx.fillRect(x + w - 9, y + 8, 3, 1.5);
  } else {
    ctx.fillRect(x + 7, y + 7, 2.5, 4);
    ctx.fillRect(x + w - 9.5, y + 7, 2.5, 4);
  }
  // Antenna.
  ctx.fillStyle = pal.fg;
  ctx.fillRect(x + w / 2 - 0.75, y - 4, 1.5, 4);
  ctx.beginPath();
  ctx.arc(x + w / 2, y - 5, 2, 0, Math.PI * 2);
  ctx.fill();
}

function drawBug(ctx: CanvasRenderingContext2D, b: Bug, t: number, pal: Palette) {
  const count = b.w > 24 ? 2 : 1;
  const each = b.w / count;
  for (let i = 0; i < count; i++) {
    const cx = b.x + each * i + each / 2;
    const bob = b.fly ? Math.sin(t * 10 + i) * 2 : 0;
    const cy = (b.fly ? GROUND - 52 + b.h / 2 : GROUND - b.h / 2) + bob;
    const rx = each / 2 - 1;
    const ry = b.h / 2;
    ctx.strokeStyle = pal.fg;
    ctx.lineWidth = 1.2;
    // Legs (or wings when flying).
    ctx.beginPath();
    if (b.fly) {
      const flap = Math.sin(t * 30) * 3;
      ctx.ellipse(cx - 3, cy - ry - 1 + flap / 2, 5, 2.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 3, cy - ry - 1 - flap / 2, 5, 2.5, 0.5, 0, Math.PI * 2);
    } else {
      for (const k of [-1, 0, 1]) {
        ctx.moveTo(cx + k * rx * 0.6, cy);
        ctx.lineTo(cx + k * rx * 0.9 - 2, cy + ry + 1);
        ctx.moveTo(cx + k * rx * 0.6, cy);
        ctx.lineTo(cx + k * rx * 0.9 + 2, cy + ry + 1);
      }
    }
    ctx.stroke();
    ctx.fillStyle = pal.danger;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shell line, head and eyes.
    ctx.strokeStyle = pal.bg;
    ctx.beginPath();
    ctx.moveTo(cx, cy - ry + 2);
    ctx.lineTo(cx, cy + ry - 1);
    ctx.stroke();
    ctx.fillStyle = pal.fg;
    ctx.beginPath();
    ctx.arc(cx - rx + 1, cy - 1, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCoin(
  ctx: CanvasRenderingContext2D,
  c: Coin,
  t: number,
  pal: Palette,
  app: DashApp | undefined,
  img: HTMLImageElement | undefined,
) {
  const y = c.y + Math.sin(t * 4 + c.x / 40) * 2;
  ctx.save();
  ctx.shadowColor = pal.accent;
  ctx.shadowBlur = 8;
  ctx.fillStyle = pal.card;
  roundRect(ctx, c.x - 1, y - 1, ICON + 2, ICON + 2, 6);
  ctx.fill();
  ctx.restore();
  roundRect(ctx, c.x, y, ICON, ICON, 5.5);
  if (img?.complete && img.naturalWidth) {
    ctx.save();
    ctx.clip();
    ctx.drawImage(img, c.x, y, ICON, ICON);
    ctx.restore();
  } else {
    ctx.fillStyle = pal.accent;
    ctx.fill();
    ctx.fillStyle = pal.bg;
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((app?.title ?? "?").slice(0, 2).toUpperCase(), c.x + ICON / 2, y + ICON / 2 + 0.5);
  }
}

export function draw(
  ctx: CanvasRenderingContext2D,
  s: DashState,
  width: number,
  pal: Palette,
  apps: DashApp[],
  images: Map<number, HTMLImageElement>,
  best: number | null,
) {
  // Sky.
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, width, WORLD_H);

  // Far layer: a skyline of app-icon towers drifting slowly.
  const far = (s.dist * 0.15) % 60;
  ctx.fillStyle = pal.card;
  for (let x = -far - 60; x < width + 60; x += 60) {
    const k = Math.abs(Math.floor((x + s.dist * 0.15) / 60)) % 5;
    const h = 30 + k * 9;
    roundRect(ctx, x, GROUND - h, 34, h, 6);
    ctx.fill();
  }
  // Mid layer: dotted grid line.
  ctx.fillStyle = pal.muted;
  const mid = (s.dist * 0.5) % 16;
  for (let x = -mid; x < width; x += 16) ctx.fillRect(x, GROUND - 6, 6, 1);

  // Ground.
  ctx.fillStyle = pal.fg;
  ctx.fillRect(0, GROUND, width, 1.5);
  const near = s.dist % 24;
  ctx.fillStyle = pal.muted;
  for (let x = -near; x < width; x += 24) ctx.fillRect(x, GROUND + 8, 10, 1.5);
  for (let x = -((s.dist * 1.0 + 9) % 37); x < width; x += 37) ctx.fillRect(x, GROUND + 16, 4, 1.5);

  for (const c of s.coins) drawCoin(ctx, c, s.t, pal, apps[c.app], images.get(c.app));
  for (const b of s.bugs) drawBug(ctx, b, s.t, pal);
  drawPlayer(ctx, s, pal);

  // "+50" sparks where an app was collected.
  ctx.font = "bold 9px ui-monospace, monospace";
  ctx.textAlign = "center";
  for (const p of s.sparks) {
    ctx.globalAlpha = 1 - p.t / 0.5;
    ctx.fillStyle = pal.accent;
    ctx.fillText(`+${APP_POINTS}`, p.x, p.y - 8 - p.t * 30);
  }
  ctx.globalAlpha = 1;

  // HUD: score and best, top right (the pause button sits at the top left).
  ctx.font = "600 10px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = pal.fg;
  ctx.fillText(String(score(s)).padStart(5, "0"), width - 14, 12);
  if (best !== null) {
    ctx.fillStyle = pal.muted;
    ctx.fillText(`HI ${String(best).padStart(5, "0")}`, width - 60, 12);
  }
  ctx.textBaseline = "alphabetic";
}
