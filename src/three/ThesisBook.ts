import * as THREE from 'three';
import type { BookConfig, BookPose } from '../types';
import { BOARD_MM, PAPER, SQUARE_MM, computeDimensions } from '../data/thesis';
import { paintBackCover } from './BackCover';
import { paintSpine } from './BookSpine';
import { paintFrontCover } from './FrontCover';
import { PageBlock } from './PageBlock';
import { createClothTexture } from './textures';

/** Scene scale: 1 unit = 100 mm. */
const MM = 0.01;
const PAGE_W = PAPER.widthMm * MM;
const PAGE_H = PAPER.heightMm * MM;
const BOARD = BOARD_MM * MM;
const BOARD_W_MM = PAPER.widthMm + SQUARE_MM;
const BOARD_H_MM = PAPER.heightMm + 2 * SQUARE_MM;
const BOARD_W = BOARD_W_MM * MM;
export const BOOK_HEIGHT = BOARD_H_MM * MM;

// Front faces +Z, spine faces -X, head faces +Y. The whole book is centred on the origin.
const SPINE_X = -(BOARD + BOARD_W) / 2; // outer face of the spine
const BOARD_X = SPINE_X + BOARD + BOARD_W / 2;
const LAMINATE_GAP = 0.0004;
const CLOTH_TILES = 12; // weave repeats across the board width

/** How far each pose tips the head of the book back, in degrees. */
export const POSE_TILT: Record<BookPose, number> = { standing: 0, leaning: 15, lying: 90 };
// Display stand for the leaning pose: a back plate flush with the back cover, on a base board.
const STAND_T = 0.03;
const STAND_BACK_H = BOOK_HEIGHT * 0.7;
const STAND_MARGIN = 0.06;

/**
 * The hardcover book: front board, back board, spine, text block and a thin
 * protective laminate over the outer cover. Rebuilt in place when the config changes.
 */
export class ThesisBook {
  /** Book and stand. The book itself sits in `body`, which tilts about the book's centre. */
  readonly group = new THREE.Group();
  private readonly body = new THREE.Group();
  private readonly standMaterial = new THREE.MeshStandardMaterial({ color: 0xd2bf9f, roughness: 0.72 });
  private readonly standBack = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W * 0.6, STAND_BACK_H, STAND_T), this.standMaterial);
  private readonly standBase = new THREE.Mesh(new THREE.BoxGeometry(BOARD_W * 0.8, STAND_T, 1), this.standMaterial);
  private total = 0;
  private readonly clothTexture = createClothTexture();
  private readonly spineBump = this.clothTexture.clone();
  private readonly cloth = new THREE.MeshStandardMaterial({ roughness: 0.86, bumpMap: this.clothTexture, bumpScale: 0.6 });
  private readonly frontArt = artMaterial(this.clothTexture);
  private readonly backArt = artMaterial(this.clothTexture);
  private readonly spineArt = artMaterial(this.spineBump);
  // Additive and black: the laminate adds only its sheen on top of the cloth.
  private readonly laminate = new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    roughness: 0.5,
    clearcoat: 0.3,
    clearcoatRoughness: 0.4,
    transparent: true,
    opacity: 0.4,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  private readonly boardGeometry = new THREE.BoxGeometry(BOARD_W, BOOK_HEIGHT, BOARD);
  private readonly planeGeometry = new THREE.PlaneGeometry(1, 1);
  private readonly front: THREE.Mesh;
  private readonly back: THREE.Mesh;
  private readonly spine: THREE.Mesh;
  private readonly pages = new PageBlock();
  private readonly laminateFront: THREE.Mesh;
  private readonly laminateBack: THREE.Mesh;
  private readonly laminateSpine: THREE.Mesh;
  private readonly logo: HTMLImageElement | null;
  /** Inputs each texture was last painted from, so unchanged artwork is not repainted. */
  private readonly painted = new Map<string, string>();
  private layoutKey = '';
  /** Lowest point of the book and stand, where the floor goes. */
  bottom = -BOOK_HEIGHT / 2;

  constructor(logo: HTMLImageElement | null) {
    this.logo = logo;
    this.clothTexture.repeat.set(CLOTH_TILES, (CLOTH_TILES * BOOK_HEIGHT) / BOARD_W);
    this.spineBump.needsUpdate = true;
    const c = this.cloth;
    // BoxGeometry material order: +X, -X, +Y, -Y, +Z, -Z
    this.front = new THREE.Mesh(this.boardGeometry, [c, c, c, c, this.frontArt, c]);
    this.back = new THREE.Mesh(this.boardGeometry, [c, c, c, c, c, this.backArt]);
    this.spine = new THREE.Mesh(new THREE.BoxGeometry(BOARD, BOOK_HEIGHT, 1), [c, this.spineArt, c, c, c, c]);
    for (const mesh of [this.front, this.back, this.spine, this.standBack, this.standBase]) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    this.pages.group.position.x = SPINE_X + BOARD + PAGE_W / 2;

    this.laminateFront = this.laminatePlane(BOARD_W, 0);
    this.laminateBack = this.laminatePlane(BOARD_W, Math.PI);
    this.laminateSpine = this.laminatePlane(1, -Math.PI / 2);
    this.laminateFront.position.x = this.laminateBack.position.x = BOARD_X;
    this.laminateSpine.position.x = SPINE_X - LAMINATE_GAP;

    this.body.add(this.front, this.back, this.spine, this.pages.group, this.laminateFront, this.laminateBack, this.laminateSpine, this.standBack);
    this.group.add(this.body, this.standBase);
  }

  private laminatePlane(width: number, rotationY: number): THREE.Mesh {
    const mesh = new THREE.Mesh(this.planeGeometry, this.laminate);
    mesh.scale.set(width, BOOK_HEIGHT, 1);
    mesh.rotation.y = rotationY;
    return mesh;
  }

  update(config: BookConfig): void {
    const { sheets, blockMm, totalMm } = computeDimensions(config);
    const { coverColor: color, backCover } = config;
    const back = JSON.stringify(backCover);
    const spine = totalMm.toFixed(3);
    this.standBack.visible = this.standBase.visible = config.pose === 'leaning';

    this.cloth.color.set(color);
    this.paint(this.frontArt, 'map', color, () => paintFrontCover(false, color, BOARD_W_MM, BOARD_H_MM, this.logo));
    this.paint(this.frontArt, 'mask', '', () => paintFrontCover(true, color, BOARD_W_MM, BOARD_H_MM, this.logo));
    this.paint(this.backArt, 'map', color + back, () => paintBackCover(false, color, BOARD_W_MM, BOARD_H_MM, backCover, this.logo));
    this.paint(this.backArt, 'mask', back, () => paintBackCover(true, color, BOARD_W_MM, BOARD_H_MM, backCover, this.logo));
    this.paint(this.spineArt, 'map', color + spine, () => paintSpine(false, color, totalMm, BOARD_H_MM));
    this.paint(this.spineArt, 'mask', spine, () => paintSpine(true, color, totalMm, BOARD_H_MM));

    const layoutKey = `${spine}|${sheets}`;
    if (layoutKey !== this.layoutKey) {
      this.layoutKey = layoutKey;
      this.layout(blockMm * MM, totalMm * MM, sheets);
    }
  }

  /** Tips the head of the book back by `deg` (0 = standing, 90 = lying, front cover up) and rests it on the floor or stand. */
  setTilt(deg: number): void {
    const tilt = THREE.MathUtils.degToRad(deg);
    const sin = Math.sin(tilt);
    const cos = Math.cos(tilt);
    const t = this.total;
    this.body.rotation.x = -tilt;
    const lowest = -(BOOK_HEIGHT / 2) * cos - (t / 2) * sin; // the back cover's bottom edge
    // the base runs from just past the front bottom edge to just past the top of the back plate
    const front = (BOOK_HEIGHT / 2) * sin + (t / 2) * cos + STAND_MARGIN;
    const plateTop = this.standBack.position.y + STAND_BACK_H / 2;
    const back = -plateTop * sin - (t / 2 + STAND_T) * cos - STAND_MARGIN;
    this.standBase.scale.z = front - back;
    this.standBase.position.set(0, lowest - STAND_T / 2, (front + back) / 2);
    this.bottom = lowest - (this.standBase.visible ? STAND_T : 0);
  }

  private paint(material: THREE.MeshStandardMaterial, slot: 'map' | 'mask', inputs: string, make: () => THREE.Texture): void {
    const id = `${material.uuid}:${slot}`;
    if (this.painted.get(id) === inputs) return;
    this.painted.set(id, inputs);
    const texture = make();
    if (slot === 'map') {
      material.map?.dispose();
      material.map = texture;
    } else {
      material.roughnessMap?.dispose();
      material.roughnessMap = material.metalnessMap = texture;
    }
    material.needsUpdate = true;
  }

  private layout(block: number, total: number, sheets: number): void {
    this.total = total;
    // raised so its lower back corner meets the base at the leaning angle
    const lift = STAND_T * Math.tan(THREE.MathUtils.degToRad(POSE_TILT.leaning));
    this.standBack.position.set(0, -BOOK_HEIGHT / 2 + STAND_BACK_H / 2 + lift, -total / 2 - STAND_T / 2);
    this.front.position.set(BOARD_X, 0, total / 2 - BOARD / 2);
    this.back.position.set(BOARD_X, 0, -total / 2 + BOARD / 2);
    this.spine.geometry.dispose();
    this.spine.geometry = new THREE.BoxGeometry(BOARD, BOOK_HEIGHT, total);
    this.spine.position.set(SPINE_X + BOARD / 2, 0, 0);
    this.spineBump.repeat.set((CLOTH_TILES * total) / BOARD_W, (CLOTH_TILES * BOOK_HEIGHT) / BOARD_W);
    this.pages.update(PAGE_W, PAGE_H, block, sheets);
    this.laminateFront.position.z = total / 2 + LAMINATE_GAP;
    this.laminateBack.position.z = -total / 2 - LAMINATE_GAP;
    this.laminateSpine.scale.x = total;
  }

  dispose(): void {
    for (const m of [this.frontArt, this.backArt, this.spineArt]) {
      m.map?.dispose();
      m.roughnessMap?.dispose();
      m.dispose();
    }
    this.cloth.dispose();
    this.laminate.dispose();
    this.standMaterial.dispose();
    this.standBack.geometry.dispose();
    this.standBase.geometry.dispose();
    this.clothTexture.dispose();
    this.spineBump.dispose();
    this.boardGeometry.dispose();
    this.spine.geometry.dispose();
    this.planeGeometry.dispose();
    this.pages.dispose();
  }
}

/** Cover face material; the mask texture switches the print to smooth silver foil. */
function artMaterial(bump: THREE.Texture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ roughness: 0.86, metalness: 0.4, bumpMap: bump, bumpScale: 0.6 });
}
