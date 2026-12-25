/** Registro de viviendas. Esta app solo tiene una. */
import type { HomeData, HomeId, RoomInfo } from './types';
import { CASA } from './casa';

export const HOMES: Record<HomeId, HomeData> = { casa: CASA };

export function roomInfo(home: HomeData, id: string): RoomInfo | undefined {
  return home.roomInfo.find((r) => r.id === id);
}
