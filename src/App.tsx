import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react';
import { hasWebGL } from './lib/webgl';
import { isTypingTarget } from './lib/input';
import { syncUrl, useStore } from './state/store';
import { getHome } from './state/home';
import { Hud } from './ui/Hud';
import { Fallback, HelpOverlay, Loader } from './ui/Overlays';

const Experience = lazy(() => import('./three/Experience'));

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.error('Error en el visor 3D', err);
    useStore.getState().setLoading(1, 'Error', true);
  }
  render() {
    return this.state.failed ? <Fallback reason="error" /> : this.props.children;
  }
}

/** Atajos de teclado globales. */
function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      const s = useStore.getState();
      if (e.key === 'Escape') {
        if (s.helpOpen) s.setHelp(false);
        else if (s.panelOpen && window.innerWidth < 900) s.closePanel();
        return;
      }
      if (s.helpOpen) return;
      const walking = s.mode === 'walk';
      const k = e.key.toLowerCase();
      // En el recorrido, W A S D Q E se usan para moverse.
      if (walking && ['w', 'a', 's', 'd', 'q', 'e'].includes(k)) return;
      const room = getHome().roomInfo.find((r) => r.key === e.key);
      if (room) s.selectRoom(room.id);
      else if (k === 'r') s.resetCamera();
      else if (k === 't') s.toggleCeiling();
      else if (k === 'm') s.toggleFurniture();
      else if (k === 'n') s.cycleTime();
      else if (k === 'v') s.toggleMode();
      else if (k === 'p') s.cycleWallMode();
      else if (k === 'i') s.toggleIsolate();
      else if (k === 'h' || e.key === '?') s.setHelp(true);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export default function App() {
  const [webgl] = useState(hasWebGL);
  const setLoading = useStore((s) => s.setLoading);
  const mode = useStore((s) => s.mode);
  const night = useStore((s) => s.night);
  useShortcuts();
  useEffect(() => syncUrl(), []);
  useEffect(() => {
    if (webgl) setLoading(0.08, 'Descargando el motor 3D…');
  }, [webgl, setLoading]);

  if (!webgl) return <Fallback reason="nowebgl" />;

  return (
    <div className="app" data-mode={mode} data-night={night ? 'true' : 'false'}>
      <main className="stage" aria-label="Visor 3D">
        <SceneBoundary>
          <Suspense fallback={null}>
            <Experience />
          </Suspense>
        </SceneBoundary>
      </main>
      <Hud />
      <Loader />
      <HelpOverlay />
    </div>
  );
}
