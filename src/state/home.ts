import { CASA } from '../data/casa';
import type { HomeData } from '../data/types';

/** Vivienda activa (para componentes React). */
export const useHome = (): HomeData => CASA;

/** Vivienda activa fuera de React (bucles de animación, atajos de teclado). */
export const getHome = (): HomeData => CASA;
