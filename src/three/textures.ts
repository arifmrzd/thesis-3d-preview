import * as THREE from 'three';

/** Replace this file with another transparent PNG or SVG to change the logo. */
export const LOGO_URL = `${import.meta.env.BASE_URL}logo-upi-yptk.png`;

/** Resolves null instead of failing, so the cover can show a placeholder. */
export function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function noiseCanvas(width: number, height: number, pixel: (x: number, y: number) => [number, number, number]) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');
  const img = ctx.createImageData(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixel(x, y);
      const i = (y * width + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Fine bookcloth weave, used as a bump map for the matte hardcover surface. */
export function createClothTexture(): THREE.CanvasTexture {
  const canvas = noiseCanvas(256, 256, (x, y) => {
    const weave = (x >> 1) % 2 === (y >> 1) % 2 ? 14 : -14;
    const v = 128 + weave + (Math.random() - 0.5) * 44;
    return [v, v, v];
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Columns in the page-edge texture; one column stands for one sheet. */
export const EDGE_TEXTURE_SHEETS = 512;

/** Stacked sheet edges: thin lines of slightly different whites. */
export function createPageEdgeTexture(): THREE.CanvasTexture {
  const sheets = Array.from({ length: EDGE_TEXTURE_SHEETS }, () => 238 + Math.random() * 14 - (Math.random() < 0.15 ? 16 : 0));
  const canvas = noiseCanvas(EDGE_TEXTURE_SHEETS, 64, (x) => {
    const v = sheets[x] + (Math.random() - 0.5) * 5;
    return [v, v - 2, v - 7];
  });
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
