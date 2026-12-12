import type { BookConfig, BookDimensions, TextRun } from '../types.ts';

/** Thesis identity, as given for the library copy. Do not add details that are not set here. */
export const THESIS = {
  documentType: 'SKRIPSI',
  author: 'ARIF MAULANA RIZADI',
  nobp: '23101152610006',
  studyProgram: 'Sistem Informasi',
  faculty: 'Ilmu Komputer',
  university: 'Universitas Putra Indonesia YPTK',
  city: 'Padang',
  year: '2026',
  title:
    'SEGMENTASI ULASAN PENGGUNA ALODOKTER MENGGUNAKAN HIERARCHICAL CLUSTERING UNTUK ANALISIS FAKTOR KEPUASAN LAYANAN KESEHATAN DIGITAL',
  shortTitle: 'SEGMENTASI ULASAN PENGGUNA ALODOKTER',
} as const;

/** Title line breaks and italics as on the official cover page (COVER SKRIPSI.pdf). */
export const COVER_TITLE_LINES: TextRun[][] = [
  [{ text: 'SEGMENTASI ULASAN PENGGUNA ALODOKTER' }],
  [{ text: 'MENGGUNAKAN ' }, { text: 'HIERARCHICAL CLUSTERING', italic: true }],
  [{ text: 'UNTUK ANALISIS FAKTOR KEPUASAN LAYANAN' }],
  [{ text: 'KESEHATAN DIGITAL' }],
];

export const COVER_PURPOSE_LINES = [
  'Diajukan Sebagai Salah Satu Syarat Memperoleh Gelar Sarjana Komputer',
  'Universitas Putra Indonesia YPTK Padang',
];

export const COVER_INSTITUTION_LINES = [
  `PROGRAM STUDI ${THESIS.studyProgram.toUpperCase()}`,
  `FAKULTAS ${THESIS.faculty.toUpperCase()}`,
  'UNIVERSITAS PUTRA INDONESIA “YPTK”',
  THESIS.city.toUpperCase(),
  THESIS.year,
];

export const PAPER = {
  label: 'A4',
  widthMm: 210,
  heightMm: 297,
  material: 'HVS putih 80 gsm',
  binding: 'Hardcover',
} as const;

/** Assumed greyboard + cloth thickness of one hardcover board. */
export const BOARD_MM = 2.5;
/** How far the boards overhang the pages at top, bottom and fore-edge. */
export const SQUARE_MM = 3;
export const MAX_PAGES = 1000;

export const DEFAULT_COVER_COLOR = '#0066FF';

export const DEFAULT_CONFIG: BookConfig = {
  pages: 235,
  printMode: 'single',
  paperThicknessMm: 0.1,
  coverColor: DEFAULT_COVER_COLOR,
  backCover: { text: '', showLogo: false },
  pose: 'standing',
};

export function computeDimensions(config: BookConfig): BookDimensions {
  const sheets = config.printMode === 'single' ? config.pages : Math.ceil(config.pages / 2);
  const blockMm = sheets * config.paperThicknessMm;
  return { sheets, blockMm, totalMm: blockMm + 2 * BOARD_MM };
}

export const formatNumber = (value: number, digits = 1): string =>
  value.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits });
