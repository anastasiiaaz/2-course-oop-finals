import { RasterImage } from "../core/RasterImage";
import { Brush } from "../core/Brush";
import type { Tool, DrawingOptions } from "./Tool";

export class PencilTool implements Tool {
  name = "Pencil";
  private isDrawing = false;
  private lastX = 0;
  private lastY = 0;

  onMouseDown(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    this.isDrawing = true;
    this.lastX = x;
    this.lastY = y;
    Brush.stamp(image, x, y, options.lineWidth, options.strokeColor);
  }

  onMouseMove(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    if (!this.isDrawing) return;
    Brush.line(image, this.lastX, this.lastY, x, y, options.lineWidth, options.strokeColor);
    this.lastX = x;
    this.lastY = y;
  }

  onMouseUp(): void {
    this.isDrawing = false;
  }
}
