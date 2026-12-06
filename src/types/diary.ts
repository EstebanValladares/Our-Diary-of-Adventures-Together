export interface CityRegion {
  id: string;
  name: string;
  isPuebloMagico: boolean;
  /** Relative X position (0..1) inside the state's bounding box */
  rx: number;
  /** Relative Y position (0..1) inside the state's bounding box */
  ry: number;
  /** Relative size multiplier (default 1) */
  scale?: number;
  /** Index into CITY_SILHOUETTES (0..11) for unique organic city shape */
  shapeIndex: number;
  /** True if added by the user */
  isCustom?: boolean;
}

export interface CityMemory {
  cityId: string;
  stateId: string;
  photoUri: string;
  note?: string;
  visitedAt: string;
  /** Marcado con estrella para aparecer en las 3 tarjetas destacadas del estado */
  isFavorite?: boolean;
  /** Kilómetros recorridos hacia ese destino */
  distanceKm?: string;
  /** Tiempo de duración del viaje (ej. "3h 20m") */
  durationText?: string;
  /** Temperatura en esas vacaciones (ej. "24°C") */
  weatherTemp?: string;
  /** Clima en esas vacaciones (ej. "Soleado") */
  weatherCondition?: string;
}

export interface MexicoStateLocation {
  id: string;
  name: string;
  path: string;
}
