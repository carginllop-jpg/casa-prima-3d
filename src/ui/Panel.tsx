import { useMemo } from 'react';
import { roomInfo } from '../data/homes';
import { furnitureByRoom, shopLink, type ListItem } from '../data/furnitureList';
import { FINISHES } from '../data/materials';
import { useHome } from '../state/home';
import type { RoomId } from '../data/types';
import type { Season } from '../data/site';
import { textureSwatch } from '../lib/swatches';
import { TIME_PRESETS, presetOf, useStore, type PanelTab, type WallMode } from '../state/store';
import type { QualitySetting } from '../lib/quality';
import { IconClose, IconPalette, IconRooms, IconSettings, IconSofa, IconWalk } from './icons';

const TABS: { id: PanelTab; label: string; icon: JSX.Element }[] = [
  { id: 'rooms', label: 'Estancias', icon: <IconRooms size={18} /> },
  { id: 'furniture', label: 'Muebles', icon: <IconSofa size={18} /> },
  { id: 'materials', label: 'Materiales', icon: <IconPalette size={18} /> },
  { id: 'settings', label: 'Ajustes', icon: <IconSettings size={18} /> },
];

function FurnitureItem({ item }: { item: ListItem }) {
  const link = shopLink(item.product);
  const details = [item.product ? item.label : '', item.size, item.product?.shop, item.product?.price].filter(Boolean).join(' · ');
  return (
    <li className="shop-item">
      <div>
        <strong>
          {item.product?.name ?? item.label}
          {item.qty > 1 && <span className="shop-qty"> × {item.qty}</span>}
        </strong>
        {details && <p>{details}</p>}
      </div>
      {link ? (
        <a className="shop-link" href={link} target="_blank" rel="noopener noreferrer" aria-label={`Ver ${item.product!.name} en ${item.product!.shop} (se abre en otra pestaña)`} title={`Ver en ${item.product!.shop}`}>
          🔗
        </a>
      ) : (
        <span className="shop-none">Sin enlace</span>
      )}
    </li>
  );
}

function FurnitureTab() {
  const home = useHome();
  const selected = useStore((s) => s.selectedRoom);
  const current = useStore((s) => s.currentRoom);
  const mode = useStore((s) => s.mode);
  const selectRoom = useStore((s) => s.selectRoom);
  const active = mode === 'walk' ? current ?? selected : selected;
  const rooms = useMemo(() => furnitureByRoom(home), [home]);
  // La estancia en la que estás, la primera.
  const ordered = useMemo(() => [...rooms.filter((r) => r.room === active), ...rooms.filter((r) => r.room !== active)], [rooms, active]);
  const items = rooms.flatMap((r) => r.items);
  const linked = items.filter((i) => shopLink(i.product)).length;
  return (
    <div className="tab-body">
      <p className="hint">
        Pulsa 🔗 para abrir el producto en la tienda. Con enlace: {linked} de {items.length}.
      </p>
      {ordered.map((r) => (
        <section key={r.room} className="shop-room" aria-labelledby={`shop-${r.room}`}>
          <header>
            <h2 id={`shop-${r.room}`}>{r.name}</h2>
            <button type="button" className="chip" onClick={() => selectRoom(r.room)} aria-label={`Ver ${r.name} en el 3D`}>
              Ver en 3D
            </button>
          </header>
          <ul className="shop-list">
            {r.items.map((i) => (
              <FurnitureItem key={i.key} item={i} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function RoomCard({ id }: { id: RoomId }) {
  const home = useHome();
  const room = roomInfo(home, id);
  const showView = useStore((s) => s.showView);
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);
  const isolate = useStore((s) => s.isolate);
  const toggleIsolate = useStore((s) => s.toggleIsolate);
  const openPanel = useStore((s) => s.openPanel);
  const bedOpen = useStore((s) => s.bedOpen);
  const toggleBed = useStore((s) => s.toggleBed);
  if (!room) return null;
  const hasWallBed = home.furniture.some((p) => p.type === 'wallBed' && p.room === id);
  const views = ['Isométrica', 'Cenital', ...room.views.map((v) => v.label)];
  return (
    <article className="room-card" aria-labelledby={`ficha-${id}`}>
      <header>
        <h2 id={`ficha-${id}`}>{room.name}</h2>
        <p className="room-meta">
          {room.dims} · ≈ {room.area.toLocaleString('es-ES')} m²
        </p>
      </header>
      {mode === 'dollhouse' && (
        <div className="view-buttons" role="group" aria-label="Puntos de vista">
          {views.map((v, i) => (
            <button key={v} type="button" className="chip" onClick={() => showView(id, i)}>
              {v}
            </button>
          ))}
        </div>
      )}
      <div className="card-actions">
        {mode === 'dollhouse' ? (
          <button type="button" className="btn btn-primary" onClick={() => setMode('walk')}>
            <IconWalk size={18} /> Recorrer a pie
          </button>
        ) : (
          <button type="button" className="btn" onClick={() => setMode('dollhouse')}>
            Volver a la vista general
          </button>
        )}
        {mode === 'dollhouse' && (
          <button type="button" className="btn" aria-pressed={isolate} onClick={toggleIsolate}>
            {isolate ? 'Mostrar todo' : 'Aislar estancia'}
          </button>
        )}
        {hasWallBed && (
          <button type="button" className="btn" aria-pressed={bedOpen} onClick={toggleBed}>
            {bedOpen ? 'Recoger la cama' : 'Abrir la cama'}
          </button>
        )}
        <button type="button" className="btn" onClick={() => openPanel('furniture')}>
          <IconSofa size={18} /> Lista de muebles
        </button>
      </div>
      <dl className="room-facts">
        <dt>Función</dt>
        <dd>{room.function}</dd>
        <dt>Distribución</dt>
        <dd>{room.layout}</dd>
        <dt>Decisiones de diseño</dt>
        <dd>
          <ul>
            {room.design.map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
        </dd>
        <dt>Iluminación</dt>
        <dd>{room.lighting}</dd>
        <dt>Origen de las medidas</dt>
        <dd className="muted">{room.source}</dd>
      </dl>
    </article>
  );
}

function RoomsTab() {
  const selected = useStore((s) => s.selectedRoom);
  const current = useStore((s) => s.currentRoom);
  const mode = useStore((s) => s.mode);
  const selectRoom = useStore((s) => s.selectRoom);
  const home = useHome();
  const active = mode === 'walk' ? current ?? selected : selected;
  return (
    <div className="tab-body">
      <div className="home-switch">
        <div>
          <strong>{home.name}</strong>
          <p className="hint">{home.subtitle}</p>
        </div>
        <a className="btn" href="plano-acotado.pdf" target="_blank" rel="noopener">
          Plano acotado
        </a>
      </div>
      <ul className="room-list" aria-label="Estancias">
        {home.roomInfo.map((r) => (
          <li key={r.id}>
            <button type="button" className={`room-item${active === r.id ? ' is-active' : ''}`} aria-current={active === r.id ? 'true' : undefined} onClick={() => selectRoom(r.id)}>
              <span className="room-key" aria-hidden>
                {r.key}
              </span>
              <span className="room-name">{r.name}</span>
              <span className="room-area">{r.area.toLocaleString('es-ES')} m²</span>
            </button>
          </li>
        ))}
      </ul>
      {active ? <RoomCard id={active} /> : <p className="hint">Elige una estancia para ver su ficha y sus puntos de vista.</p>}
    </div>
  );
}

function MaterialsTab() {
  // Las miniaturas existen cuando ya se han generado las texturas.
  const ready = useStore((s) => s.loading.done);
  const swatches = useMemo(
    () => Object.fromEntries(FINISHES.map((f) => [f.id, ready && f.texture ? textureSwatch(f.texture, f.color) : null])),
    [ready],
  );
  const groups: { id: 'base' | 'decoracion'; title: string; note: string }[] = [
    { id: 'base', title: 'Acabados de la vivienda', note: 'El plano no indica calidades: son una propuesta que se puede cambiar.' },
    { id: 'decoracion', title: 'Interiorismo', note: 'Nórdico, japandi y mid-century: maderas cálidas, lino, cerámica y acentos negros.' },
  ];
  return (
    <div className="tab-body">
      {groups.map((g) => (
        <section key={g.id} className="mat-group" aria-labelledby={`mg-${g.id}`}>
          <h2 id={`mg-${g.id}`}>{g.title}</h2>
          <p className="hint">{g.note}</p>
          <ul className="mat-list">
            {FINISHES.filter((f) => f.group === g.id).map((f) => (
              <li key={f.id} className="mat-item">
                <span className="swatch" style={swatches[f.id] ? { backgroundImage: `url(${swatches[f.id]})` } : { background: f.color }} aria-hidden />
                <div>
                  <strong>{f.name}</strong>
                  <p>{f.usage}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SettingsTab() {
  const s = useStore();
  const hour = s.sunHour;
  const hh = Math.floor(hour);
  const mm = Math.round((hour - hh) * 60);
  return (
    <div className="tab-body">
      <section className="settings-group">
        <h2>Luz</h2>
        <div className="seg seg-wrap" role="group" aria-label="Ambiente de luz">
          {TIME_PRESETS.map((p) => (
            <button key={p.id} type="button" aria-pressed={presetOf(s.night, s.sunHour, s.season) === p.id} onClick={() => s.setTimePreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        <label className="field">
          <span>
            Hora solar: <strong>{`${hh}:${mm.toString().padStart(2, '0')}`}</strong>
          </span>
          <input type="range" min={7} max={20.5} step={0.25} value={hour} onChange={(e) => s.setSunHour(Number(e.target.value))} aria-valuetext={`${hh} horas ${mm} minutos`} />
        </label>
        <label className="field">
          <span>Época del año</span>
          <select value={s.season} onChange={(e) => s.setSeason(e.target.value as Season)}>
            <option value="invierno">Invierno (21 dic)</option>
            <option value="equinoccio">Primavera / otoño</option>
            <option value="verano">Verano (21 jun)</option>
          </select>
        </label>
        <p className="hint">Sol simulado para la zona de Valencia. Según la flecha del plano, la terraza mira al norte-noreste: el sol de la tarde entra por las habitaciones 2 y 3.</p>
      </section>
      <section className="settings-group">
        <h2>Vista</h2>
        <label className="field">
          <span>Paredes en la vista general</span>
          <select value={s.wallMode} onChange={(e) => s.setWallMode(e.target.value as WallMode)}>
            <option value="auto">Automático (recorta las que tapan)</option>
            <option value="cut">Recortadas a 1 m</option>
            <option value="full">Completas</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={s.showCeiling} onChange={s.toggleCeiling} /> Techo visible
        </label>
        <label className="check">
          <input type="checkbox" checked={s.showFurniture} onChange={s.toggleFurniture} /> Muebles y decoración
        </label>
        <label className="check">
          <input type="checkbox" checked={s.showLabels} onChange={s.toggleLabels} /> Nombres de las estancias
        </label>
        <label className="check">
          <input type="checkbox" checked={s.showMinimap} onChange={s.toggleMinimap} /> Minimapa
        </label>
      </section>
      <section className="settings-group">
        <h2>Rendimiento</h2>
        <label className="field">
          <span>Calidad gráfica</span>
          <select value={s.quality} onChange={(e) => s.setQuality(e.target.value as QualitySetting)}>
            <option value="auto">Automática (ahora: {s.tier === 'high' ? 'alta' : s.tier === 'medium' ? 'media' : 'baja'})</option>
            <option value="high">Alta (sombras suaves)</option>
            <option value="medium">Media</option>
            <option value="low">Baja (sin sombras)</option>
          </select>
        </label>
        <button type="button" className="btn" onClick={() => s.setHelp(true)}>
          Ver la ayuda otra vez
        </button>
      </section>
    </div>
  );
}

export function Panel() {
  const open = useStore((s) => s.panelOpen);
  const tab = useStore((s) => s.panelTab);
  const openPanel = useStore((s) => s.openPanel);
  const close = useStore((s) => s.closePanel);
  if (!open) return null;
  return (
    <aside className="panel" aria-label="Panel de información">
      <div className="tabs" role="tablist" aria-label="Secciones">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls={`panel-${t.id}`} className="tab" onClick={() => openPanel(t.id)}>
            {t.icon}
            <span>{t.label}</span>
          </button>
        ))}
        <button type="button" className="icon-btn panel-close" onClick={close} aria-label="Cerrar panel">
          <IconClose size={18} />
        </button>
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="tab-scroll">
        {tab === 'rooms' && <RoomsTab />}
        {tab === 'furniture' && <FurnitureTab />}
        {tab === 'materials' && <MaterialsTab />}
        {tab === 'settings' && <SettingsTab />}
      </div>
    </aside>
  );
}
