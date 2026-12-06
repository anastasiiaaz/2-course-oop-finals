export interface RGB {
  r: number;
  g: number;
  b: number;
}

export const rgbToHex = (c: RGB): string =>
  "#" + [c.r, c.g, c.b].map((x) => x.toString(16).padStart(2, "0")).join("");

export const hexToRgb = (hex: string): RGB => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
};
