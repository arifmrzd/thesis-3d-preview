export type PrintMode = 'single' | 'duplex';

/** Standing upright, leaning back on a display stand, or lying on the table with the front cover up. */
export type BookPose = 'standing' | 'leaning' | 'lying';

export interface BackCoverContent {
  /** Free text printed on the back cover; empty keeps it plain. */
  text: string;
  showLogo: boolean;
}

export interface BookConfig {
  pages: number;
  printMode: PrintMode;
  /** Thickness of one sheet in mm. A visual assumption, not a printer's specification. */
  paperThicknessMm: number;
  coverColor: string;
  backCover: BackCoverContent;
  pose: BookPose;
}

export interface BookDimensions {
  sheets: number;
  /** Text block (pages only) in mm. */
  blockMm: number;
  /** Text block plus both hardcover boards, in mm. */
  totalMm: number;
}

/** A run of text inside one line, so a title can mix upright and italic words. */
export interface TextRun {
  text: string;
  italic?: boolean;
}

export type ViewPresetId = 'default' | 'front' | 'back' | 'spine' | 'top' | 'bottom' | 'isometric';

export interface ViewState {
  /** Preset the camera currently sits on, or null after free rotation. */
  preset: ViewPresetId | null;
  /** Degrees around the book, 0 = facing the front cover, -90 = facing the spine. */
  azimuth: number;
  /** Degrees above (+) or below (-) the book's middle. */
  elevation: number;
  /** 0 = farthest, 100 = closest. */
  zoom: number;
}
