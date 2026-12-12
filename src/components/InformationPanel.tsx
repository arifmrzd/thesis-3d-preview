import type { ReactNode } from 'react';
import { BookMarked } from 'lucide-react';
import type { BookConfig, BookDimensions } from '../types';
import { BOARD_MM, DEFAULT_COVER_COLOR, PAPER, THESIS, formatNumber } from '../data/thesis';

interface InformationPanelProps {
  config: BookConfig;
  dims: BookDimensions;
}

export function InformationPanel({ config, dims }: InformationPanelProps) {
  const color = config.coverColor.toUpperCase();
  const rows: [string, ReactNode][] = [
    ['Jumlah halaman', `${config.pages} halaman`],
    ['Mode pencetakan', `${config.printMode === 'single' ? 'Satu sisi' : 'Bolak-balik'} · ${dims.sheets} lembar`],
    ['Ukuran', `${PAPER.label} (${PAPER.widthMm} × ${PAPER.heightMm} mm)`],
    ['Bahan', PAPER.material],
    ['Jilid', PAPER.binding],
    [
      'Warna',
      <>
        <span className="swatch" style={{ background: color }} aria-hidden="true" />
        {color === DEFAULT_COVER_COLOR ? `Electric Blue ${color}` : `Kustom ${color}`}
      </>,
    ],
    ['Estimasi ketebalan', `± ${formatNumber(dims.totalMm)} mm`],
  ];

  return (
    <section className="panel" aria-label="Spesifikasi buku">
      <h2>
        <BookMarked aria-hidden="true" />
        Spesifikasi Buku
      </h2>
      <p className="doc-title">{THESIS.title}</p>
      <p className="doc-meta">
        {THESIS.author} · {THESIS.nobp}
        <br />
        Program Studi {THESIS.studyProgram} · Fakultas {THESIS.faculty}
        <br />
        {THESIS.university} · {THESIS.city} · {THESIS.year}
      </p>
      <dl className="spec-list">
        {rows.map(([term, value]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="note">
        Isi {formatNumber(dims.blockMm)} mm ({dims.sheets} lembar × {formatNumber(config.paperThicknessMm, 3)} mm) + 2 papan
        hardcover × {formatNumber(BOARD_MM)} mm. Angka ini estimasi visual, bukan spesifikasi resmi percetakan.
      </p>
    </section>
  );
}
