import { ArrowDownToLine, ArrowUpToLine, Box, FlipHorizontal2, PanelLeft, RotateCcw, Square, type LucideIcon } from 'lucide-react';
import type { ViewPresetId } from '../types';

const BUTTONS: { id: ViewPresetId; label: string; Icon: LucideIcon }[] = [
  { id: 'front', label: 'Front View', Icon: Square },
  { id: 'back', label: 'Back View', Icon: FlipHorizontal2 },
  { id: 'spine', label: 'Spine View', Icon: PanelLeft },
  { id: 'top', label: 'Top View', Icon: ArrowDownToLine },
  { id: 'bottom', label: 'Bottom View', Icon: ArrowUpToLine },
  { id: 'isometric', label: 'Isometric View', Icon: Box },
  { id: 'default', label: 'Reset View', Icon: RotateCcw },
];

interface ViewPresetsProps {
  active: ViewPresetId | null;
  onSelect: (id: ViewPresetId) => void;
}

export function ViewPresets({ active, onSelect }: ViewPresetsProps) {
  return (
    <div className="preset-group" role="group" aria-label="Preset tampilan kamera">
      {BUTTONS.map(({ id, label, Icon }) => (
        <button key={id} type="button" className="chip" aria-pressed={active === id} onClick={() => onSelect(id)}>
          <Icon aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  );
}
