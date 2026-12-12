import { useId, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { BookConfig, BookPose, PrintMode } from '../types';
import { DEFAULT_COVER_COLOR, MAX_PAGES, formatNumber } from '../data/thesis';

interface BookSettingsProps {
  config: BookConfig;
  onChange: (patch: Partial<BookConfig>) => void;
}

const PRINT_MODES: { value: PrintMode; label: string }[] = [
  { value: 'single', label: 'Satu sisi' },
  { value: 'duplex', label: 'Bolak-balik' },
];

const POSES: { value: BookPose; label: string }[] = [
  { value: 'standing', label: 'Berdiri' },
  { value: 'leaning', label: 'Bersandar' },
  { value: 'lying', label: 'Diletakkan' },
];

/** Number box that lets the user clear and retype, committing only valid page counts. */
function PagesInput({ id, value, onCommit }: { id: string; value: number; onCommit: (pages: number) => void }) {
  const [draft, setDraft] = useState(String(value));
  const [synced, setSynced] = useState(value);
  if (synced !== value) {
    setSynced(value);
    setDraft(String(value));
  }
  return (
    <input
      id={id}
      type="number"
      inputMode="numeric"
      min={1}
      max={MAX_PAGES}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        const pages = Math.round(e.target.valueAsNumber);
        if (pages >= 1 && pages <= MAX_PAGES) onCommit(pages);
      }}
      onBlur={() => setDraft(String(value))}
    />
  );
}

export function BookSettings({ config, onChange }: BookSettingsProps) {
  const id = useId();
  const isDefaultColor = config.coverColor.toUpperCase() === DEFAULT_COVER_COLOR;

  return (
    <section className="panel" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>
        <SlidersHorizontal aria-hidden="true" />
        Pengaturan Buku
      </h2>

      <div className="field">
        <div className="field-head">
          <label htmlFor={`${id}-pages`}>Jumlah halaman</label>
          <span className="field-value">1–{MAX_PAGES}</span>
        </div>
        <div className="row">
          <PagesInput id={`${id}-pages`} value={config.pages} onCommit={(pages) => onChange({ pages })} />
          <input
            type="range"
            min={1}
            max={MAX_PAGES}
            value={config.pages}
            aria-label="Jumlah halaman"
            onChange={(e) => onChange({ pages: e.target.valueAsNumber })}
          />
        </div>
      </div>

      <fieldset className="field">
        <legend>Metode pencetakan</legend>
        <div className="segmented">
          {PRINT_MODES.map((mode) => (
            <label key={mode.value}>
              <input
                type="radio"
                name={`${id}-print`}
                value={mode.value}
                checked={config.printMode === mode.value}
                onChange={() => onChange({ printMode: mode.value })}
              />
              {mode.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <div className="field-head">
          <label htmlFor={`${id}-paper`}>Ketebalan kertas per lembar</label>
          <span className="field-value">{formatNumber(config.paperThicknessMm, 3)} mm</span>
        </div>
        <input
          id={`${id}-paper`}
          type="range"
          min={0.05}
          max={0.2}
          step={0.005}
          value={config.paperThicknessMm}
          onChange={(e) => onChange({ paperThicknessMm: e.target.valueAsNumber })}
        />
      </div>

      <div className="field">
        <label htmlFor={`${id}-color`}>Warna cover</label>
        <div className="row">
          <input
            id={`${id}-color`}
            type="color"
            value={config.coverColor}
            onChange={(e) => onChange({ coverColor: e.target.value.toUpperCase() })}
          />
          <code className="hex">{config.coverColor.toUpperCase()}</code>
          <button
            type="button"
            className="link-btn"
            disabled={isDefaultColor}
            onClick={() => onChange({ coverColor: DEFAULT_COVER_COLOR })}
          >
            Kembalikan ke {DEFAULT_COVER_COLOR}
          </button>
        </div>
      </div>

      <fieldset className="field">
        <legend>Posisi buku</legend>
        <div className="segmented">
          {POSES.map((pose) => (
            <label key={pose.value}>
              <input
                type="radio"
                name={`${id}-pose`}
                value={pose.value}
                checked={config.pose === pose.value}
                onChange={() => onChange({ pose: pose.value })}
              />
              {pose.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor={`${id}-back`}>Teks sampul belakang</label>
        <textarea
          id={`${id}-back`}
          rows={3}
          maxLength={240}
          placeholder="Kosongkan agar sampul belakang polos"
          value={config.backCover.text}
          onChange={(e) => onChange({ backCover: { ...config.backCover, text: e.target.value } })}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={config.backCover.showLogo}
            onChange={(e) => onChange({ backCover: { ...config.backCover, showLogo: e.target.checked } })}
          />
          Tampilkan logo di sampul belakang
        </label>
      </div>
    </section>
  );
}
