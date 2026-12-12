import type * as THREE from 'three';
import { COVER_INSTITUTION_LINES, COVER_PURPOSE_LINES, COVER_TITLE_LINES, SQUARE_MM, THESIS } from '../data/thesis';
import { drawLogo, hingeGroove, paintTexture, textLine } from './canvas';

/**
 * Front board artwork. Positions are mm from the top of the A4 page and follow the
 * official cover page (COVER SKRIPSI.pdf); the page starts SQUARE_MM below the board edge.
 * The left edge of the texture is the spine side.
 */
export function paintFrontCover(
  mask: boolean,
  color: string,
  widthMm: number,
  heightMm: number,
  logo: HTMLImageElement | null,
): THREE.CanvasTexture {
  return paintTexture(widthMm, heightMm, color, mask, (p) => {
    const cx = widthMm / 2;
    const top = SQUARE_MM;
    const maxWidth = widthMm - 44;

    hingeGroove(p, 9);
    COVER_TITLE_LINES.forEach((line, i) => textLine(p, line, cx, top + 34 + i * 9.6, 5.1, { bold: true, maxWidth }));
    textLine(p, THESIS.documentType, cx, top + 77, 4.4, { bold: true });
    COVER_PURPOSE_LINES.forEach((line, i) => textLine(p, line, cx, top + 89 + i * 9, 4.2, { italic: true, maxWidth }));
    drawLogo(p, logo, cx, top + 150, 50);
    textLine(p, 'Diajukan Oleh:', cx, top + 189, 3.9, { bold: true });
    textLine(p, THESIS.author, cx, top + 199, 5, { bold: true, underline: true });
    textLine(p, THESIS.nobp, cx, top + 207, 4.6, { bold: true });
    COVER_INSTITUTION_LINES.forEach((line, i) => textLine(p, line, cx, top + 237 + i * 6.4, 4.5, { bold: true, maxWidth }));
  });
}
