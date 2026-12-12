import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react';
import { MonitorX } from 'lucide-react';
import type { BookConfig, ViewPresetId, ViewState } from '../types';
import { ThesisScene } from '../three/ThesisScene';
import { LOGO_URL, loadImage } from '../three/textures';

export interface ViewerHandle {
  goTo(id: ViewPresetId): void;
  resetCamera(): void;
  setZoom(percent: number): void;
}

interface ThesisViewerProps {
  config: BookConfig;
  autoRotate: boolean;
  onViewChange: (view: ViewState) => void;
  /** Overlays drawn on top of the canvas once the scene is ready. */
  children?: ReactNode;
  ref?: Ref<ViewerHandle>;
}

type Status = 'loading' | 'ready' | 'unsupported';

function supportsWebGL2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

/** Hosts the Three.js scene and keeps it in step with React state. */
export function ThesisViewer({ config, autoRotate, onViewChange, children, ref }: ThesisViewerProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<ThesisScene | null>(null);
  const onViewRef = useRef(onViewChange);
  const initialConfig = useRef(config);
  const [status, setStatus] = useState<Status>(() => (supportsWebGL2() ? 'loading' : 'unsupported'));

  useEffect(() => {
    onViewRef.current = onViewChange;
  }, [onViewChange]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || status === 'unsupported') return; // status as of mount
    let cancelled = false;
    let engine: ThesisScene | null = null;
    // Cover text is painted into textures, so fonts and logo must be ready first.
    Promise.all([loadImage(LOGO_URL), document.fonts.ready]).then(([logo]) => {
      if (cancelled) return;
      try {
        engine = new ThesisScene(host, logo, initialConfig.current, (view) => onViewRef.current(view));
      } catch (error) {
        console.error(error);
        setStatus('unsupported');
        return;
      }
      engineRef.current = engine;
      setStatus('ready');
    });
    return () => {
      cancelled = true;
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setConfig(config);
  }, [config, status]);

  useEffect(() => {
    engineRef.current?.setAutoRotate(autoRotate);
  }, [autoRotate, status]);

  useImperativeHandle(
    ref,
    () => ({
      goTo: (id) => engineRef.current?.goTo(id),
      resetCamera: () => engineRef.current?.resetCamera(),
      setZoom: (percent) => engineRef.current?.setZoom(percent),
    }),
    [],
  );

  return (
    <div className="viewer">
      <div
        ref={hostRef}
        className="viewer-canvas"
        role="region"
        aria-label="Model 3D buku skripsi. Seret untuk memutar, klik kanan lalu seret (atau dua jari) untuk menggeser, gulir atau cubit untuk zoom ke titik yang ditunjuk."
      />
      {status === 'ready' && children}
      {status === 'loading' && (
        <div className="viewer-status" role="status">
          <span className="spinner" aria-hidden="true" />
          <p>Menyiapkan model 3D…</p>
        </div>
      )}
      {status === 'unsupported' && (
        <div className="viewer-status is-error" role="alert">
          <MonitorX size={40} strokeWidth={1.5} aria-hidden="true" />
          <p>
            <strong>WebGL 2 tidak tersedia.</strong>
            <br />
            Aktifkan akselerasi perangkat keras atau buka di browser versi terbaru untuk melihat buku 3D.
          </p>
        </div>
      )}
    </div>
  );
}
