import { create } from 'zustand';
import type { RoomId } from '../data/types';
import { CASA } from '../data/casa';
import { SEASON_DAY, type Season } from '../data/site';
import { detectTier, type QualitySetting, type Tier } from '../lib/quality';
import { sunPosition } from '../lib/sun';

export type TimePreset = 'manana' | 'mediodia' | 'atardecer' | 'noche';
export const TIME_PRESETS: { id: TimePreset; label: string }[] = [
  { id: 'manana', label: 'Mañana' },
  { id: 'mediodia', label: 'Mediodía' },
  { id: 'atardecer', label: 'Atardecer' },
  { id: 'noche', label: 'Noche' },
];

/** Hora solar de la "hora dorada" (sol a ~7º sobre el horizonte, cayendo) en la época dada. */
export function goldenHour(season: Season): number {
  for (let h = 12; h < 21.5; h += 0.05) if (sunPosition(SEASON_DAY[season], h).elevation < 7) return Math.round(h * 20) / 20;
  return 18;
}

export function presetOf(night: boolean, hour: number, season: Season): TimePreset {
  if (night) return 'noche';
  if (hour < 11.5) return 'manana';
  return sunPosition(SEASON_DAY[season], hour).elevation < 16 ? 'atardecer' : 'mediodia';
}

export type ViewMode = 'dollhouse' | 'walk';
export type WallMode = 'auto' | 'cut' | 'full';
export type PanelTab = 'rooms' | 'furniture' | 'materials' | 'settings';

export type CameraRequest =
  | { kind: 'home'; nonce: number }
  | { kind: 'room'; room: RoomId; nonce: number }
  | { kind: 'view'; room: RoomId; index: number; nonce: number };

export interface WalkPose {
  x: number;
  y: number;
  dirX: number;
  dirY: number;
}

interface State {
  mode: ViewMode;
  selectedRoom: RoomId | null;
  /** Estancia en la que está el visitante durante el recorrido. */
  currentRoom: RoomId | null;
  cameraRequest: CameraRequest;
  showCeiling: boolean;
  wallMode: WallMode;
  showFurniture: boolean;
  isolate: boolean;
  /** Cama abatible abierta (solo en las casas que la tienen). */
  bedOpen: boolean;
  showLabels: boolean;
  showMinimap: boolean;
  night: boolean;
  sunHour: number;
  season: Season;
  quality: QualitySetting;
  tier: Tier;
  panelOpen: boolean;
  panelTab: PanelTab;
  helpOpen: boolean;
  loading: { progress: number; stage: string; done: boolean };
  walkPose: WalkPose | null;
  contextLost: boolean;

  setMode: (m: ViewMode) => void;
  toggleMode: () => void;
  selectRoom: (id: RoomId | null) => void;
  showView: (room: RoomId, index: number) => void;
  resetCamera: () => void;
  setCurrentRoom: (id: RoomId | null) => void;
  toggleCeiling: () => void;
  cycleWallMode: () => void;
  setWallMode: (m: WallMode) => void;
  toggleFurniture: () => void;
  toggleIsolate: () => void;
  toggleBed: () => void;
  toggleLabels: () => void;
  toggleMinimap: () => void;
  toggleNight: () => void;
  setSunHour: (h: number) => void;
  setSeason: (s: Season) => void;
  setTimePreset: (p: TimePreset) => void;
  cycleTime: () => void;
  setQuality: (q: QualitySetting) => void;
  setTier: (t: Tier) => void;
  openPanel: (tab: PanelTab) => void;
  togglePanel: () => void;
  closePanel: () => void;
  setHelp: (open: boolean) => void;
  setLoading: (progress: number, stage: string, done?: boolean) => void;
  setWalkPose: (p: WalkPose | null) => void;
  setContextLost: (v: boolean) => void;
}

const nonce = () => Date.now() + Math.random();

function readUrl() {
  try {
    const p = new URLSearchParams(window.location.search);
    const room = p.get('estancia');
    return {
      room: CASA.roomInfo.some((r) => r.id === room) ? (room as RoomId) : null,
      mode: p.get('modo') === 'recorrido' ? ('walk' as const) : ('dollhouse' as const),
      night: p.get('noche') === '1',
      quality: (['low', 'medium', 'high'] as const).find((q) => q === p.get('calidad')) ?? null,
    };
  } catch {
    return { room: null, mode: 'dollhouse' as const, night: false, quality: null };
  }
}

function readHelpSeen(): boolean {
  try {
    if (new URLSearchParams(window.location.search).get('ayuda') === '0') return true;
    return window.localStorage.getItem('casa3d.ayuda.v1') === '1';
  } catch {
    return false;
  }
}

const initial = typeof window !== 'undefined' ? readUrl() : { room: null, mode: 'dollhouse' as const, night: false, quality: null };
const isWide = typeof window !== 'undefined' && window.innerWidth >= 900;

export const useStore = create<State>()((set, get) => ({
  mode: initial.mode,
  selectedRoom: initial.room,
  currentRoom: null,
  cameraRequest: initial.room ? { kind: 'room', room: initial.room, nonce: nonce() } : { kind: 'home', nonce: nonce() },
  showCeiling: initial.mode === 'walk',
  wallMode: 'auto',
  showFurniture: true,
  isolate: false,
  bedOpen: false,
  showLabels: true,
  showMinimap: isWide,
  night: initial.night,
  // Por defecto: atardecer en primavera/otoño, con las lámparas encendidas.
  sunHour: goldenHour('equinoccio'),
  season: 'equinoccio',
  quality: initial.quality ?? 'auto',
  tier: initial.quality ?? detectTier(),
  panelOpen: isWide,
  panelTab: 'rooms',
  helpOpen: !readHelpSeen(),
  loading: { progress: 0, stage: 'Preparando…', done: false },
  walkPose: null,
  contextLost: false,

  setMode: (m) => {
    const s = get();
    if (s.mode === m) return;
    const room = s.selectedRoom ?? s.currentRoom ?? CASA.startRoom;
    set({
      mode: m,
      showCeiling: m === 'walk',
      selectedRoom: m === 'walk' ? room : s.currentRoom ?? s.selectedRoom,
      cameraRequest: m === 'walk' ? { kind: 'room', room, nonce: nonce() } : s.currentRoom ?? s.selectedRoom ? { kind: 'room', room: (s.currentRoom ?? s.selectedRoom) as RoomId, nonce: nonce() } : { kind: 'home', nonce: nonce() },
      walkPose: m === 'walk' ? s.walkPose : null,
    });
  },
  toggleMode: () => get().setMode(get().mode === 'walk' ? 'dollhouse' : 'walk'),
  selectRoom: (id) =>
    set(id ? { selectedRoom: id, cameraRequest: { kind: 'room', room: id, nonce: nonce() } } : { selectedRoom: null, isolate: false, cameraRequest: { kind: 'home', nonce: nonce() } }),
  showView: (room, index) => set({ selectedRoom: room, cameraRequest: { kind: 'view', room, index, nonce: nonce() } }),
  resetCamera: () => {
    const s = get();
    if (s.mode === 'walk') {
      const room = s.currentRoom ?? s.selectedRoom ?? 'salon';
      set({ cameraRequest: { kind: 'room', room, nonce: nonce() } });
    } else {
      set({ selectedRoom: null, isolate: false, cameraRequest: { kind: 'home', nonce: nonce() } });
    }
  },
  setCurrentRoom: (id) => {
    if (get().currentRoom !== id) set({ currentRoom: id });
  },
  toggleCeiling: () => set((s) => ({ showCeiling: !s.showCeiling })),
  cycleWallMode: () => set((s) => ({ wallMode: s.wallMode === 'auto' ? 'cut' : s.wallMode === 'cut' ? 'full' : 'auto' })),
  setWallMode: (m) => set({ wallMode: m }),
  toggleFurniture: () => set((s) => ({ showFurniture: !s.showFurniture })),
  toggleIsolate: () => {
    const s = get();
    if (!s.isolate && !s.selectedRoom) {
      set({ isolate: true, selectedRoom: 'salon', cameraRequest: { kind: 'room', room: 'salon', nonce: nonce() } });
    } else set({ isolate: !s.isolate });
  },
  toggleBed: () => set((s) => ({ bedOpen: !s.bedOpen })),
  toggleLabels: () => set((s) => ({ showLabels: !s.showLabels })),
  toggleMinimap: () => set((s) => ({ showMinimap: !s.showMinimap })),
  toggleNight: () => set((s) => ({ night: !s.night })),
  setSunHour: (h) => set({ sunHour: h, night: false }),
  setSeason: (season) => {
    const s = get();
    // Si se estaba viendo el atardecer, se mantiene al cambiar de estación.
    const keepGolden = presetOf(s.night, s.sunHour, s.season) === 'atardecer';
    set(keepGolden ? { season, sunHour: goldenHour(season) } : { season });
  },
  setTimePreset: (p) => {
    const s = get();
    if (p === 'noche') set({ night: true });
    else set({ night: false, sunHour: p === 'manana' ? 10 : p === 'mediodia' ? 13.5 : goldenHour(s.season) });
  },
  cycleTime: () => {
    const s = get();
    const order: TimePreset[] = ['atardecer', 'noche', 'manana', 'mediodia'];
    const cur = presetOf(s.night, s.sunHour, s.season);
    s.setTimePreset(order[(order.indexOf(cur) + 1) % order.length]);
  },
  setQuality: (q) => set(q === 'auto' ? { quality: q, tier: detectTier() } : { quality: q, tier: q }),
  setTier: (t) => set({ tier: t }),
  openPanel: (tab) => set({ panelOpen: true, panelTab: tab }),
  togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
  closePanel: () => set({ panelOpen: false }),
  setHelp: (open) => {
    if (!open) {
      try {
        window.localStorage.setItem('casa3d.ayuda.v1', '1');
      } catch {
        /* almacenamiento no disponible: la ayuda volverá a salir */
      }
    }
    set({ helpOpen: open });
  },
  setLoading: (progress, stage, done = false) => set({ loading: { progress, stage, done } }),
  setWalkPose: (p) => set({ walkPose: p }),
  setContextLost: (v) => set({ contextLost: v }),
}));

/** Mantiene la URL sincronizada (estancia, modo y noche) para poder compartir enlaces directos. */
export function syncUrl() {
  let last = '';
  return useStore.subscribe((s) => {
    try {
      const p = new URLSearchParams(window.location.search);
      const room = s.mode === 'walk' ? s.currentRoom ?? s.selectedRoom : s.selectedRoom;
      if (room) p.set('estancia', room);
      else p.delete('estancia');
      if (s.mode === 'walk') p.set('modo', 'recorrido');
      else p.delete('modo');
      if (s.night) p.set('noche', '1');
      else p.delete('noche');
      const q = p.toString();
      if (q === last) return;
      last = q;
      window.history.replaceState(null, '', q ? `?${q}` : window.location.pathname);
    } catch {
      /* sin History API */
    }
  });
}
