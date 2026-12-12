import * as THREE from 'three';
import type { TextRun } from '../types';

/** Cover artwork resolution. */
const PX_PER_MM = 7;
const SERIF = '"Times New Roman", Times, Tinos, "Liberation Serif", Georgia, serif';
/** Silver-white print for dark covers, charcoal print for light ones. */
const INK_LIGHT = '#EDF0F5';
const INK_DARK = '#1B2130';
// The mask texture feeds roughnessMap (green) and metalnessMap (blue): matte cloth, smooth metallic foil.
const MASK_BACKGROUND = 'rgb(0,255,0)';
const MASK_INK = 'rgb(0,110,235)';

const luminance = (css: string) => {
  const { r, g, b } = new THREE.Color(css); // THREE.Color holds linear sRGB, as the WCAG formula needs
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** The print colour with the higher WCAG contrast against the cover colour. */
export function inkFor(cover: string): string {
  const background = luminance(cover);
  const contrast = (ink: string) => {
    const l = luminance(ink);
    return (Math.max(l, background) + 0.05) / (Math.min(l, background) + 0.05);
  };
  return contrast(INK_LIGHT) >= contrast(INK_DARK) ? INK_LIGHT : INK_DARK;
}

export interface Painter {
  ctx: CanvasRenderingContext2D;
  /** True while painting the roughness/metalness mask instead of colours. */
  mask: boolean;
  ink: string;
  /** Pixels per millimetre. Every layout value below is in mm. */
  k: number;
  widthMm: number;
  heightMm: number;
}

/** Paints artwork laid out in millimetres into a canvas texture: the colour map, or its material mask. */
export function paintTexture(
  widthMm: number,
  heightMm: number,
  background: string,
  mask: boolean,
  draw: (p: Painter) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(2, Math.round(widthMm * PX_PER_MM));
  canvas.height = Math.max(2, Math.round(heightMm * PX_PER_MM));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');
  ctx.fillStyle = mask ? MASK_BACKGROUND : background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  draw({ ctx, mask, ink: mask ? MASK_INK : inkFor(background), k: canvas.width / widthMm, widthMm, heightMm });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = mask ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

export interface LineStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  /** Shrinks the font until the line fits. */
  maxWidth?: number;
  align?: 'center' | 'left';
}

const toRuns = (content: string | TextRun[]): TextRun[] =>
  typeof content === 'string' ? [{ text: content }] : content;

const fontFor = (run: TextRun, sizePx: number, style: LineStyle) =>
  `${run.italic || style.italic ? 'italic ' : ''}${style.bold ? 'bold ' : ''}${sizePx}px ${SERIF}`;

function measure(p: Painter, runs: TextRun[], sizeMm: number, style: LineStyle) {
  return runs.map((run) => {
    p.ctx.font = fontFor(run, sizeMm * p.k, style);
    return p.ctx.measureText(run.text);
  });
}

const totalWidth = (metrics: TextMetrics[]) => metrics.reduce((sum, m) => sum + m.width, 0);

/** Width of a line in mm. */
export function lineWidth(p: Painter, content: string | TextRun[], sizeMm: number, style: LineStyle = {}): number {
  return totalWidth(measure(p, toRuns(content), sizeMm, style)) / p.k;
}

/** Draws one line of text, optionally mixing italic runs, with its ink centred vertically on y. */
export function textLine(
  p: Painter,
  content: string | TextRun[],
  x: number,
  y: number,
  sizeMm: number,
  style: LineStyle = {},
): void {
  const { ctx, k } = p;
  const runs = toRuns(content);
  let metrics = measure(p, runs, sizeMm, style);
  let width = totalWidth(metrics);
  if (style.maxWidth && width > style.maxWidth * k) {
    sizeMm *= (style.maxWidth * k) / width;
    metrics = measure(p, runs, sizeMm, style);
    width = totalWidth(metrics);
  }
  const ascent = Math.max(...metrics.map((m) => m.actualBoundingBoxAscent));
  const descent = Math.max(...metrics.map((m) => m.actualBoundingBoxDescent));
  const baseline = y * k + (ascent - descent) / 2;
  const start = style.align === 'left' ? x * k : x * k - width / 2;

  ctx.save();
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (!p.mask) {
    // a faint shadow makes the print read as foil pressed into the cloth
    ctx.shadowColor = 'rgba(0, 12, 40, 0.35)';
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1;
  }
  let cursor = start;
  runs.forEach((run, i) => {
    ctx.font = fontFor(run, sizeMm * k, style);
    ctx.fillText(run.text, cursor, baseline);
    cursor += metrics[i].width;
  });
  if (style.underline) ctx.fillRect(start, baseline + sizeMm * k * 0.12, width, sizeMm * k * 0.07);
  ctx.restore();
}

/** Printed logo, or a dashed placeholder when public/logo-upi-yptk.png is missing. */
export function drawLogo(p: Painter, logo: HTMLImageElement | null, cx: number, cy: number, heightMm: number): void {
  if (p.mask) return; // printed ink stays matte
  const { ctx, k } = p;
  if (logo) {
    const w = (heightMm * logo.naturalWidth) / logo.naturalHeight;
    ctx.drawImage(logo, (cx - w / 2) * k, (cy - heightMm / 2) * k, w * k, heightMm * k);
    return;
  }
  ctx.save();
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 0.5 * k;
  ctx.setLineDash([2 * k, 1.5 * k]);
  ctx.strokeRect((cx - heightMm * 0.45) * k, (cy - heightMm / 2) * k, heightMm * 0.9 * k, heightMm * k);
  ctx.restore();
  textLine(p, 'LOGO', cx, cy, heightMm * 0.16, { bold: true });
}

/** The pressed hinge groove that runs parallel to the spine on both boards. */
export function hingeGroove(p: Painter, xMm: number): void {
  if (p.mask) return;
  const { ctx, k } = p;
  const g = ctx.createLinearGradient((xMm - 2.5) * k, 0, (xMm + 2.5) * k, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.42, 'rgba(0,0,0,0.24)');
  g.addColorStop(0.62, 'rgba(255,255,255,0.10)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect((xMm - 2.5) * k, 0, 5 * k, p.heightMm * k);
}
