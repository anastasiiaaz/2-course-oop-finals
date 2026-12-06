export const MIN_SCALE = 0.1;
export const MAX_SCALE = 50;

export const clampScale = (scale: number): number =>
  Math.max(MIN_SCALE, Math.min(MAX_SCALE, scale));
