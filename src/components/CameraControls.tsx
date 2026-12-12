import { EyeOff, Info, Maximize, Minimize, Pause, RefreshCcw, Rotate3d, ZoomIn, ZoomOut } from 'lucide-react';

interface CameraControlsProps {
  zoom: number;
  onZoom: (percent: number) => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  showInfo: boolean;
  onToggleInfo: () => void;
  onResetCamera: () => void;
  fullscreen: boolean;
  /** False on browsers without element fullscreen (e.g. iPhone Safari): the button is hidden. */
  fullscreenSupported: boolean;
  onToggleFullscreen: () => void;
}

const ZOOM_STEP = 10;

export function CameraControls(props: CameraControlsProps) {
  const { zoom, onZoom } = props;
  return (
    <div className="camera-controls">
      <div className="zoom-control">
        <button type="button" className="icon-btn" aria-label="Perkecil" onClick={() => onZoom(Math.max(0, zoom - ZOOM_STEP))}>
          <ZoomOut aria-hidden="true" />
        </button>
        <input
          type="range"
          min={0}
          max={100}
          value={zoom}
          aria-label="Zoom"
          aria-valuetext={`${zoom}%`}
          onChange={(e) => onZoom(e.target.valueAsNumber)}
        />
        <button type="button" className="icon-btn" aria-label="Perbesar" onClick={() => onZoom(Math.min(100, zoom + ZOOM_STEP))}>
          <ZoomIn aria-hidden="true" />
        </button>
      </div>
      <div className="control-buttons">
        <button type="button" className="chip" aria-pressed={props.autoRotate} onClick={props.onToggleAutoRotate}>
          {props.autoRotate ? <Pause aria-hidden="true" /> : <Rotate3d aria-hidden="true" />}
          Auto Rotate {props.autoRotate ? 'On' : 'Off'}
        </button>
        <button type="button" className="chip" aria-pressed={props.showInfo} onClick={props.onToggleInfo}>
          {props.showInfo ? <EyeOff aria-hidden="true" /> : <Info aria-hidden="true" />}
          {props.showInfo ? 'Hide' : 'Show'} Information
        </button>
        <button type="button" className="chip" onClick={props.onResetCamera}>
          <RefreshCcw aria-hidden="true" />
          Reset Camera
        </button>
        {props.fullscreenSupported && (
          <button type="button" className="chip" aria-pressed={props.fullscreen} onClick={props.onToggleFullscreen}>
            {props.fullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
            {props.fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </button>
        )}
      </div>
    </div>
  );
}
