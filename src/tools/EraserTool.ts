import { RasterImage } from "../core/RasterImage";
import { LineRasterizer } from "../core/LineRasterizer";
import type { Tool, DrawingOptions } from "./Tool";

export class EraserTool implements Tool {
  name = "Eraser";
  private isErasing = false;
  private lastX = 0;
  private lastY = 0;

  onMouseDown(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    this.isErasing = true;
    this.lastX = x;
    this.lastY = y;
    this.erase(image, x, y, options);
  }

  onMouseMove(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    if (!this.isErasing) return;
    LineRasterizer.forEachPoint(this.lastX, this.lastY, x, y, (px, py) =>
      this.erase(image, px, py, options),
    );
    this.lastX = x;
    this.lastY = y;
  }

  onMouseUp(): void {
    this.isErasing = false;
  }

  private erase(
    image: RasterImage,
    cx: number,
    cy: number,
    options: DrawingOptions,
  ) {
    const size = Math.max(2, Math.round(options.lineWidth * 5));
    const half = Math.floor(size / 2);
    for (let y = cy - half; y < cy - half + size; y++) {
      for (let x = cx - half; x < cx - half + size; x++) {
        image.setPixel(x, y, { r: 255, g: 255, b: 255 });
      }
    }
  }
}
