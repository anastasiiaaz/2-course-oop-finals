import { RasterImage } from "./RasterImage";
import { LineRasterizer } from "./LineRasterizer";
import type { RGB } from "./Color";

export class Brush {
  static stamp(
    image: RasterImage,
    cx: number,
    cy: number,
    size: number,
    color: RGB,
  ): void {
    if (size <= 1) {
      image.setPixel(cx, cy, color);
      return;
    }
    const lo = -Math.floor(size / 2);
    const hi = lo + size - 1;
    const center = (size - 1) / 2 + lo; // 0 for odd sizes, -0.5 for even
    const r2 = (size / 2) * (size / 2);
    for (let j = lo; j <= hi; j++) {
      for (let i = lo; i <= hi; i++) {
        const dx = i - center;
        const dy = j - center;
        if (dx * dx + dy * dy <= r2) image.setPixel(cx + i, cy + j, color);
      }
    }
  }

  static line(
    image: RasterImage,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    size: number,
    color: RGB,
  ): void {
    LineRasterizer.forEachPoint(x1, y1, x2, y2, (x, y) =>
      Brush.stamp(image, x, y, size, color),
    );
  }
}
