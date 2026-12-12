import { useEffect, useMemo, useRef, useState } from 'react';
import type { BookConfig, ViewPresetId, ViewState } from './types';
import { DEFAULT_CONFIG, PAPER, THESIS, computeDimensions, formatNumber } from './data/thesis';
import { VIEW_PRESETS } from './three/ThesisScene';
import { LOGO_URL } from './three/textures';
import { ThesisViewer, type ViewerHandle } from './components/ThesisViewer';
import { ViewPresets } from './components/ViewPresets';
import { CameraControls } from './components/CameraControls';
import { BookSettings } from './components/BookSettings';
import { InformationPanel } from './components/InformationPanel';

const fullscreenSupported = typeof document !== 'undefined' && document.fullscreenEnabled;

export default function App() {
  const [config, setConfig] = useState<BookConfig>(DEFAULT_CONFIG);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showInfo, setShowInfo] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [view, setView] = useState<ViewState>({
    preset: 'default',
    azimuth: VIEW_PRESETS.default.azimuth,
    elevation: VIEW_PRESETS.default.elevation,
    zoom: 0,
  });
  const viewer = useRef<ViewerHandle>(null);
  const stage = useRef<HTMLElement>(null);
  const dims = useMemo(() => computeDimensions(config), [config]);

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === stage.current);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const updateConfig = (patch: Partial<BookConfig>) => setConfig((current) => ({ ...current, ...patch }));

  const goTo = (id: ViewPresetId) => {
    setAutoRotate(false);
    viewer.current?.goTo(id);
  };

  const resetCamera = () => {
    setAutoRotate(false);
    viewer.current?.resetCamera();
  };

  const zoomTo = (percent: number) => {
    setView((v) => ({ ...v, zoom: percent })); // keep the slider steady until the scene reports back
    viewer.current?.setZoom(percent);
  };

  const toggleFullscreen = () => {
    const request = document.fullscreenElement ? document.exitFullscreen() : stage.current?.requestFullscreen();
    request?.catch((error: unknown) => console.warn('Fullscreen ditolak browser:', error));
  };

  return (
    <div className="app">
      <header className="app-header">
        <div className="brand">
          <img src={LOGO_URL} alt="" className="brand-logo" />
          <div>
            <h1>3D Thesis Preview</h1>
            <p>{THESIS.university}</p>
          </div>
        </div>
        <p className="header-note">
          {THESIS.documentType} · {THESIS.author} · {THESIS.year}
        </p>
      </header>

      <main className="layout">
        <section className="stage" ref={stage} aria-label="Pratinjau 3D buku skripsi">
          <ThesisViewer ref={viewer} config={config} autoRotate={autoRotate} onViewChange={setView}>
            <div className="view-indicator">
              <strong>
                <span className="view-dot" aria-hidden="true" />
                {view.preset ? VIEW_PRESETS[view.preset].label : 'Custom View'}
              </strong>
              <span className="view-angles">
                Azimuth {view.azimuth}° · Elevasi {view.elevation}° · Zoom {view.zoom}%
              </span>
            </div>
            {showInfo && (
              <div className="spec-chip">
                {PAPER.label} · {config.pages} hlm · {dims.sheets} lembar · ± {formatNumber(dims.totalMm)} mm
              </div>
            )}
          </ThesisViewer>
          <div className="stage-toolbar">
            <ViewPresets active={view.preset} onSelect={goTo} />
            <CameraControls
              zoom={view.zoom}
              onZoom={zoomTo}
              autoRotate={autoRotate}
              onToggleAutoRotate={() => setAutoRotate((on) => !on)}
              showInfo={showInfo}
              onToggleInfo={() => setShowInfo((on) => !on)}
              onResetCamera={resetCamera}
              fullscreen={fullscreen}
              fullscreenSupported={fullscreenSupported}
              onToggleFullscreen={toggleFullscreen}
            />
          </div>
        </section>

        <aside className="sidebar">
          {showInfo && <InformationPanel config={config} dims={dims} />}
          <BookSettings config={config} onChange={updateConfig} />
        </aside>
      </main>
    </div>
  );
}
