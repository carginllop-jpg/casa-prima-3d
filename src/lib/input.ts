/**
 * Estado de entrada del recorrido a pie (mutable, sin re-render de React).
 * Lo escriben el teclado y el joystick táctil y lo lee el bucle de animación.
 */
export const walkInput = {
  keys: new Set<string>(),
  /** Joystick: x = lateral (−1..1), y = avance (−1..1). */
  joyX: 0,
  joyY: 0,
  /** Giro con el joystick secundario o botones (−1..1). */
  turn: 0,
};

const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight']);

export function isTypingTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  const tag = t.tagName;
  return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || t.isContentEditable;
}

export function isMoveKey(code: string): boolean {
  return MOVE_KEYS.has(code);
}
