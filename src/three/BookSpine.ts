import type * as THREE from 'three';
import { THESIS } from '../data/thesis';
import { lineWidth, paintTexture, textLine } from './canvas';

const END_MARGIN_MM = 22;
const MIN_GAP_MM = 7;

const ITEMS = [
  { text: THESIS.author, bold: true },
  { text: THESIS.shortTitle, bold: false },
  { text: THESIS.documentType, bold: true },
  { text: THESIS.year, bold: true },
];

/**
 * Spine artwork sized to the real spine (thickness x height in mm). Text runs top to bottom
 * with letter tops toward the front cover, centred across the width and spread along the length.
 * The font shrinks with the spine so nothing is ever cut off.
 */
export function paintSpine(mask: boolean, color: string, thicknessMm: number, heightMm: number): THREE.CanvasTexture {
  return paintTexture(thicknessMm, heightMm, color, mask, (p) => {
    const length = heightMm - 2 * END_MARGIN_MM;
    const room = length - MIN_GAP_MM * (ITEMS.length - 1);
    const widths = (size: number) => ITEMS.map((it) => lineWidth(p, it.text, size, { bold: it.bold }));

    let size = Math.min(thicknessMm * 0.34, 6.2);
    let w = widths(size);
    const natural = w.reduce((a, b) => a + b, 0);
    if (natural > room) {
      size *= room / natural;
      w = widths(size);
    }
    const gap = (length - w.reduce((a, b) => a + b, 0)) / (ITEMS.length - 1);

    p.ctx.translate((thicknessMm / 2) * p.k, (heightMm / 2) * p.k);
    p.ctx.rotate(Math.PI / 2);
    let x = -length / 2;
    ITEMS.forEach((it, i) => {
      textLine(p, it.text, x, 0, size, { bold: it.bold, align: 'left' });
      x += w[i] + gap;
      if (i < ITEMS.length - 1) {
        p.ctx.fillStyle = p.ink;
        p.ctx.beginPath();
        p.ctx.arc((x - gap / 2) * p.k, 0, size * 0.1 * p.k, 0, Math.PI * 2);
        p.ctx.fill();
      }
    });
  });
}
