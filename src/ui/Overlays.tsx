import { useEffect, useRef, useState } from 'react';
import { useHome } from '../state/home';
import { useStore } from '../state/store';
import { PlanSvg } from './PlanSvg';
import type { RoomId } from '../data/types';

export function Loader() {
  const loading = useStore((s) => s.loading);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!loading.done) return;
    const t = setTimeout(() => setGone(true), 700);
    return () => clearTimeout(t);
  }, [loading.done]);
  if (gone) return null;
  const pct = Math.round(loading.progress * 100);
  return (
    <div className={`loader${loading.done ? ' is-done' : ''}`} role="status" aria-live="polite">
      <div className="loader-card">
        <div className="loader-mark" aria-hidden>
          ◰
        </div>
        <h1>Cargando la vivienda</h1>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progreso de carga">
          <div className="progress-bar" style={{ width: `${pct}%` }} />
        </div>
        <p>
          {loading.stage} <span className="muted">{pct}%</span>
        </p>
      </div>
    </div>
  );
}

export function HelpOverlay() {
  const open = useStore((s) => s.helpOpen);
  const setHelp = useStore((s) => s.setHelp);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    btn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setHelp(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setHelp]);
  if (!open) return null;
  return (
    <div className="overlay" onClick={() => setHelp(false)}>
      <div className="dialog help" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="help-title">Cómo moverte por el piso</h2>
        <div className="help-grid">
          <section>
            <h3>Dos formas de ver</h3>
            <p>
              <strong>Casa de muñecas:</strong> la vivienda vista desde fuera, sin techo. Pulsa una estancia (en el plano, en la lista o en su etiqueta) para acercarte.
            </p>
            <p>
              <strong>Recorrido:</strong> caminas por dentro a la altura de los ojos.
            </p>
          </section>
          <section>
            <h3>Ratón y teclado</h3>
            <ul>
              <li>Arrastrar: girar · botón derecho: desplazar · rueda: zoom</li>
              <li>A pie: W A S D o flechas para caminar, Q/E para girar, Mayús para ir más rápido</li>
              <li>
                <kbd>V</kbd> cambiar de modo · <kbd>R</kbd> restablecer · <kbd>T</kbd> techo · <kbd>M</kbd> muebles · <kbd>N</kbd> luz (atardecer, noche, mañana, mediodía) · <kbd>P</kbd> paredes · <kbd>I</kbd> aislar · <kbd>1</kbd>–<kbd>0</kbd> estancias
              </li>
            </ul>
          </section>
          <section>
            <h3>Pantalla táctil</h3>
            <ul>
              <li>Un dedo: girar · dos dedos: zoom y desplazamiento</li>
              <li>A pie: arrastra para mirar y usa el joystick para caminar</li>
            </ul>
          </section>
        </div>
        <p className="hint">
          Las medidas salen del plano comercial y cuadran con sus m² útiles. Son orientativas: antes de comprar muebles, conviene medir en la vivienda.
        </p>
        <button ref={btn} type="button" className="btn btn-primary" onClick={() => setHelp(false)}>
          Empezar
        </button>
      </div>
    </div>
  );
}

/** Alternativa sin WebGL: plano 2D interactivo y fichas de las estancias. */
export function Fallback({ reason }: { reason: 'nowebgl' | 'error' }) {
  const home = useHome();
  const [room, setRoom] = useState<RoomId>('salon');
  const info = home.roomInfo.find((r) => r.id === room) ?? home.roomInfo[0];
  return (
    <div className="fallback">
      <div className="fallback-inner">
        <h1>Casa en 3D</h1>
        <p className="notice" role="alert">
          {reason === 'nowebgl'
            ? 'Tu navegador o dispositivo no admite WebGL, que es necesario para el modelo 3D. Te mostramos el plano y las fichas de cada estancia.'
            : 'No se ha podido iniciar el visor 3D. Prueba a recargar la página o a usar otro navegador. Mientras tanto, aquí tienes el plano y las fichas.'}
        </p>
        <div className="fallback-grid">
          <PlanSvg home={home} className="fallback-plan" selected={info.id} onSelect={setRoom} />
          <div>
            <ul className="room-list" aria-label="Estancias">
              {home.roomInfo.map((r) => (
                <li key={r.id}>
                  <button type="button" className={`room-item${r.id === info.id ? ' is-active' : ''}`} aria-current={r.id === info.id ? 'true' : undefined} onClick={() => setRoom(r.id)}>
                    <span className="room-key" aria-hidden>
                      {r.key}
                    </span>
                    <span className="room-name">{r.name}</span>
                    <span className="room-area">{r.area.toLocaleString('es-ES')} m²</span>
                  </button>
                </li>
              ))}
            </ul>
            <article className="room-card">
              <h2>{info.name}</h2>
              <p className="room-meta">{info.dims}</p>
              <p>{info.layout}</p>
              <ul>
                {info.design.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
