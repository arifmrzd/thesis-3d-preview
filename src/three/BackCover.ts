import type * as THREE from 'three';
import type { BackCoverContent } from '../types';
import { drawLogo, hingeGroove, paintTexture, textLine } from './canvas';

const LOGO_MM = 28;
const LINE_MM = 7;

/**
 * Back board artwork: plain cloth, with optional user text and a small logo centred on the board.
 * Seen from behind, the left edge of the texture is the fore-edge and the right edge the spine.
 */
export function paintBackCover(
  mask: boolean,
  color: string,
  widthMm: number,
  heightMm: number,
  content: BackCoverContent,
  logo: HTMLImageElement | null,
): THREE.CanvasTexture {
  return paintTexture(widthMm, heightMm, color, mask, (p) => {
    hingeGroove(p, widthMm - 9);
    const lines = content.text.split('\n').map((l) => l.trim()).filter(Boolean);
    const logoMm = content.showLogo ? LOGO_MM : 0;
    const gap = logoMm && lines.length ? 10 : 0;
    let y = heightMm / 2 - (logoMm + gap + lines.length * LINE_MM) / 2;
    if (logoMm) {
      drawLogo(p, logo, widthMm / 2, y + logoMm / 2, logoMm);
      y += logoMm + gap;
    }
    lines.forEach((line, i) => textLine(p, line, widthMm / 2, y + LINE_MM * (i + 0.5), 4.4, { maxWidth: widthMm - 44 }));
  });
}
