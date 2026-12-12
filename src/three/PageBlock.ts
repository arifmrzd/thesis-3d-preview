import * as THREE from 'three';
import { createPageEdgeTexture, EDGE_TEXTURE_SHEETS } from './textures';

type Axis = [number, number, number];

/** Text block: the pages themselves plus textured planes for the top, bottom and fore-edge. */
export class PageBlock {
  readonly group = new THREE.Group();
  private readonly edgeTexture = createPageEdgeTexture();
  private readonly paper = new THREE.MeshStandardMaterial({ color: '#f5f3ee', roughness: 0.9 });
  private readonly edgeMaterial = new THREE.MeshStandardMaterial({ map: this.edgeTexture, roughness: 0.95 });
  private readonly boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  private readonly planeGeometry = new THREE.PlaneGeometry(1, 1);
  private readonly pages = new THREE.Mesh(this.boxGeometry, this.paper);
  // Each edge plane is turned so its texture u-axis runs across the sheets (the book's thickness).
  private readonly top = this.edge([0, 0, 1], [1, 0, 0], [0, 1, 0]);
  private readonly bottom = this.edge([0, 0, 1], [-1, 0, 0], [0, -1, 0]);
  private readonly foreEdge = this.edge([0, 0, -1], [0, 1, 0], [1, 0, 0]);

  constructor() {
    this.pages.castShadow = true;
    this.pages.receiveShadow = true;
    this.group.add(this.pages, this.top, this.bottom, this.foreEdge);
  }

  private edge(u: Axis, v: Axis, normal: Axis): THREE.Mesh {
    const mesh = new THREE.Mesh(this.planeGeometry, this.edgeMaterial);
    const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(...u), new THREE.Vector3(...v), new THREE.Vector3(...normal));
    mesh.quaternion.setFromRotationMatrix(basis);
    mesh.receiveShadow = true;
    return mesh;
  }

  /** Sizes in scene units; the group's origin is the centre of the block. */
  update(width: number, height: number, depth: number, sheets: number): void {
    const inset = 0.002; // keeps the box just under the edge planes
    this.pages.scale.set(width - inset, height - inset, depth);
    this.pages.position.x = -inset / 2;
    this.top.position.set(0, height / 2, 0);
    this.top.scale.set(depth, width, 1);
    this.bottom.position.set(0, -height / 2, 0);
    this.bottom.scale.set(depth, width, 1);
    this.foreEdge.position.set(width / 2, 0, 0);
    this.foreEdge.scale.set(depth, height, 1);
    this.edgeTexture.repeat.set(sheets / EDGE_TEXTURE_SHEETS, 3);
  }

  dispose(): void {
    this.edgeTexture.dispose();
    this.paper.dispose();
    this.edgeMaterial.dispose();
    this.boxGeometry.dispose();
    this.planeGeometry.dispose();
  }
}
