import { useEffect, useRef, useState } from 'react';
import { roomInfo } from '../data/homes';
import { TIME_PRESETS, presetOf, useStore } from '../state/store';
import { useHome } from '../state/home';
import { walkInput } from '../lib/input';
import { isTouchDevice } from '../lib/webgl';
import { PlanSvg } from './PlanSvg';
import { Panel } from './Panel';
import {
  IconCeiling,
  IconDollhouse,
  IconHelp,
  IconIsolate,
  IconMenu,
  IconMoon,
  IconPalette,
  IconReset,
  IconSofa,
  IconSun,
  IconSunset,
  IconWalk,
  IconWalls,
} from './icons';

function TopBar() {
  const mode = useStore((s) => s.mode);
  const selected = useStore((s) => s.selectedRoom);
  const current = useStore((s) => s.currentRoom);
  const setHelp = useStore((s) => s.setHelp);
  const openPanel = useStore((s) => s.openPanel);
  const togglePanel = useStore((s) => s.togglePanel);
  const resetCamera = useStore((s) => s.resetCamera);
  const home = useHome();
  const active = mode === 'walk' ? current : selected;
  const room = active ? roomInfo(home, active) : null;
  return (
    <header className="topbar">
      <div className="topbar-left">
        <button type="button" className="icon-btn menu-btn" onClick={togglePanel} aria-label="Abrir o cerrar el panel">
          <IconMenu />
        </button>
        <button type="button" className="brand" onClick={resetCamera} title="Ver toda la casa" aria-label="Ver toda la casa">
          <span className="brand-mark" aria-hidden>
            ◰
          </span>
          <span className="brand-name">CASA</span>
        </button>
        <div className="room-badge" aria-live="polite" aria-atomic="true">
          {room ? (
            <>
              <span className="badge-label">{mode === 'walk' ? 'Estás en' : 'Estancia'}</span>
              <strong>{room.name}</strong>
              <span className="badge-dims">{room.dims}</span>
            </>
          ) : (
            <>
              <span className="badge-label">Vista general</span>
              <strong>
                {home.name} · {home.totalArea}
              </strong>
            </>
          )}
        </div>
      </div>
      <div className="topbar-right">
        <button type="button" className="icon-btn" onClick={() => openPanel('materials')} aria-label="Materiales y acabados" title="Materiales y acabados">
          <IconPalette />
        </button>
        <button type="button" className="icon-btn" onClick={() => setHelp(true)} aria-label="Ayuda" title="Ayuda (H)">
          <IconHelp />
        </button>
      </div>
    </header>
  );
}

function ToolButton({ label, onClick, pressed, children, title }: { label: string; onClick: () => void; pressed?: boolean; children: React.ReactNode; title?: string }) {
  return (
    <button type="button" className="tool" onClick={onClick} aria-pressed={pressed} title={title ?? label}>
      {children}
      <span className="tool-label">{label}</span>
    </button>
  );
}

function Toolbar() {
  const s = useStore();
  const preset = presetOf(s.night, s.sunHour, s.season);
  const wallLabel = s.wallMode === 'auto' ? 'Paredes: auto' : s.wallMode === 'cut' ? 'Paredes: bajas' : 'Paredes: altas';
  return (
    <nav className="toolbar" aria-label="Controles de la vista">
      <div className="seg seg-mode" role="group" aria-label="Modo de visualización">
        <button type="button" aria-pressed={s.mode === 'dollhouse'} onClick={() => s.setMode('dollhouse')} title="Vista casa de muñecas (V)">
          <IconDollhouse size={18} />
          <span className="tool-label">Casa de muñecas</span>
        </button>
        <button type="button" aria-pressed={s.mode === 'walk'} onClick={() => s.setMode('walk')} title="Recorrido a pie (V)">
          <IconWalk size={18} />
          <span className="tool-label">Recorrido</span>
        </button>
      </div>
      <ToolButton label="Restablecer" onClick={s.resetCamera} title="Restablecer cámara (R)">
        <IconReset />
      </ToolButton>
      <ToolButton label="Techo" onClick={s.toggleCeiling} pressed={s.showCeiling} title="Mostrar u ocultar el techo (T)">
        <IconCeiling />
      </ToolButton>
      {s.mode === 'dollhouse' && (
        <ToolButton label={wallLabel} onClick={s.cycleWallMode} title="Cambiar el recorte de paredes (P)">
          <IconWalls />
        </ToolButton>
      )}
      <ToolButton label="Muebles" onClick={s.toggleFurniture} pressed={s.showFurniture} title="Mostrar u ocultar muebles (M)">
        <IconSofa />
      </ToolButton>
      {s.mode === 'dollhouse' && (
        <ToolButton label="Aislar" onClick={s.toggleIsolate} pressed={s.isolate} title="Ver solo la estancia seleccionada (I)">
          <IconIsolate />
        </ToolButton>
      )}
      <ToolButton label={TIME_PRESETS.find((p) => p.id === preset)!.label} onClick={s.cycleTime} title="Cambiar la luz: atardecer, noche, mañana, mediodía (N)">
        {preset === 'noche' ? <IconMoon /> : preset === 'atardecer' ? <IconSunset /> : <IconSun />}
      </ToolButton>
    </nav>
  );
}

function Minimap() {
  const show = useStore((s) => s.showMinimap);
  const mode = useStore((s) => s.mode);
  const selected = useStore((s) => s.selectedRoom);
  const current = useStore((s) => s.currentRoom);
  const pose = useStore((s) => s.walkPose);
  const selectRoom = useStore((s) => s.selectRoom);
  const home = useHome();
  if (!show) return null;
  return (
    <div className="minimap" aria-label="Minimapa">
      <PlanSvg home={home} selected={selected} current={mode === 'walk' ? current : null} pose={mode === 'walk' ? pose : null} onSelect={selectRoom} labels={false} title="Minimapa: pulsa una estancia para ir a ella" />
    </div>
  );
}

/** Joystick virtual para moverse a pie en pantallas táctiles. */
function Joystick() {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const active = useRef<number | null>(null);
  const R = 46;
  const update = (e: React.PointerEvent) => {
    const el = base.current;
    if (!el) return;
    const b = el.getBoundingClientRect();
    let dx = e.clientX - (b.left + b.width / 2);
    let dy = e.clientY - (b.top + b.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > R) {
      dx = (dx / len) * R;
      dy = (dy / len) * R;
    }
    setKnob({ x: dx, y: dy });
    walkInput.joyX = dx / R;
    walkInput.joyY = -dy / R;
  };
  const end = () => {
    active.current = null;
    setKnob({ x: 0, y: 0 });
    walkInput.joyX = 0;
    walkInput.joyY = 0;
  };
  useEffect(() => end, []);
  return (
    <div
      ref={base}
      className="joystick"
      role="application"
      aria-label="Joystick: arrastra para caminar"
      onPointerDown={(e) => {
        active.current = e.pointerId;
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => active.current === e.pointerId && update(e)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  );
}

function WalkHint() {
  const mode = useStore((s) => s.mode);
  const [touch] = useState(isTouchDevice);
  if (mode !== 'walk') return null;
  return (
    <>
      {touch && <Joystick />}
      <p className="walk-hint" aria-hidden>
        {touch ? 'Arrastra la pantalla para mirar · joystick para caminar' : 'Arrastra para mirar · W A S D o flechas para caminar · Mayús para ir más rápido'}
      </p>
    </>
  );
}

function ContextLost() {
  const lost = useStore((s) => s.contextLost);
  if (!lost) return null;
  return (
    <div className="overlay" role="alertdialog" aria-labelledby="ctx-title">
      <div className="dialog">
        <h2 id="ctx-title">Se ha perdido el contexto gráfico</h2>
        <p>El navegador ha liberado la memoria de la tarjeta gráfica. Recarga la página para continuar.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
          Recargar
        </button>
      </div>
    </div>
  );
}

export function Hud() {
  return (
    <>
      <TopBar />
      <Panel />
      <Toolbar />
      <Minimap />
      <WalkHint />
      <ContextLost />
    </>
  );
}
