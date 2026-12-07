/** Gambar kartu hasil 1080×1350 (rasio 4:5, pas untuk Instagram & WhatsApp). */
export interface CardInput {
  kicker: string;
  big: string;
  title: string;
  tagline: string;
  accent: string;
  axes: { label: string; value: number }[];
  bullets: string[];
  footer: string;
}

export const CARD_W = 1080;
export const CARD_H = 1350;
const FONT = '"Plus Jakarta Sans Variable", system-ui, sans-serif';

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { out.push(line); line = w; } else line = test;
  }
  if (line) out.push(line);
  return out;
}

function tint(hex: string, a: number) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

export function drawCard(canvas: HTMLCanvasElement, c: CardInput): boolean {
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  // latar: putih dengan rona aksen di sudut
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const g = ctx.createRadialGradient(CARD_W, 0, 50, CARD_W, 0, 1100);
  g.addColorStop(0, tint(c.accent, 0.28));
  g.addColorStop(1, tint(c.accent, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = tint(c.accent, 0.08);
  ctx.beginPath(); ctx.arc(CARD_W - 120, CARD_H - 160, 260, 0, Math.PI * 2); ctx.fill();

  const X = 90;
  ctx.fillStyle = "#475069";
  ctx.font = `600 34px ${FONT}`;
  ctx.fillText(c.kicker, X, 150);
  ctx.fillStyle = c.accent;
  ctx.font = `900 200px ${FONT}`;
  ctx.fillText(c.big, X - 8, 345);
  ctx.fillStyle = "#151b2e";
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(c.title, X, 440);
  ctx.fillStyle = "#2c3550";
  ctx.font = `600 36px ${FONT}`;
  wrap(ctx, c.tagline, CARD_W - 2 * X).slice(0, 3).forEach((l, i) => ctx.fillText(l, X, 510 + i * 50));

  // radar
  const n = c.axes.length;
  const cx = 300;
  const cy = 870;
  const R = 175;
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [cx + (v / 100) * R * Math.cos(a), cy + (v / 100) * R * Math.sin(a)] as const;
  };
  if (n >= 3) {
    ctx.strokeStyle = "#dfe3ec";
    ctx.lineWidth = 2;
    for (const ring of [25, 50, 75, 100]) {
      ctx.beginPath();
      c.axes.forEach((_, i) => { const [x, y] = pt(i, ring); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.closePath(); ctx.stroke();
    }
    ctx.beginPath();
    c.axes.forEach((a, i) => { const [x, y] = pt(i, Math.max(4, a.value)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.closePath();
    ctx.fillStyle = tint(c.accent, 0.22); ctx.fill();
    ctx.strokeStyle = c.accent; ctx.lineWidth = 5; ctx.lineJoin = "round"; ctx.stroke();
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = "#475069";
    c.axes.forEach((a, i) => {
      const [x, y] = pt(i, 128);
      ctx.textAlign = Math.abs(x - cx) < 20 ? "center" : x > cx ? "left" : "right";
      ctx.fillText(a.label, x, y + 8);
    });
    ctx.textAlign = "left";
  }

  // kekuatan utama
  const BX = 560;
  ctx.fillStyle = "#151b2e";
  ctx.font = `800 34px ${FONT}`;
  ctx.fillText("Kekuatanku", BX, 720);
  ctx.font = `600 30px ${FONT}`;
  let y = 785;
  for (const b of c.bullets.slice(0, 4)) {
    ctx.fillStyle = c.accent;
    ctx.beginPath(); ctx.arc(BX + 12, y - 10, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2c3550";
    const lines = wrap(ctx, b, CARD_W - BX - 110).slice(0, 2);
    lines.forEach((l, i) => ctx.fillText(l, BX + 38, y + i * 40));
    y += lines.length * 40 + 28;
  }

  ctx.fillStyle = c.accent;
  ctx.fillRect(X, CARD_H - 140, 70, 8);
  ctx.fillStyle = "#475069";
  ctx.font = `600 28px ${FONT}`;
  ctx.fillText(c.footer, X, CARD_H - 85);
  return true;
}
