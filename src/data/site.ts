/**
 * Emplazamiento (para simular el sol). Ubicación aproximada a nivel de municipio.
 * No se incluye la dirección exacta.
 */
export const SITE = {
  place: 'Área metropolitana de Valencia',
  latitude: 39.48,
  longitude: -0.44,
  /**
   * Acimut (grados desde el norte, en sentido horario) hacia el que mira la fachada principal
   * (terraza y ventanal del salón). Sale de la flecha del norte del plano: norte-noreste.
   */
  mainFacadeAzimuth: 30,
};

export type Season = 'invierno' | 'equinoccio' | 'verano';

/** Día del año representativo de cada estación. */
export const SEASON_DAY: Record<Season, number> = {
  invierno: 355,
  equinoccio: 80,
  verano: 172,
};
