import { RasterImage } from "../core/RasterImage";
import type { Tool, DrawingOptions } from "./Tool";

export abstract class AbstractShapeTool implements Tool {
  abstract name: string;
  protected startX: number = 0;
  protected startY: number = 0;
  protected isDrawing: boolean = false;
  protected savedData: Uint8Array | null = null;

  onMouseDown(
    image: RasterImage,
    x: number,
    y: number,
    _options: DrawingOptions,
  ): void {
    this.startX = x;
    this.startY = y;
    this.isDrawing = true;
    this.savedData = new Uint8Array(image.data);
  }

  onMouseMove(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    if (!this.isDrawing || !this.savedData) return;
    image.data.set(this.savedData);
    this.drawShape(image, this.startX, this.startY, x, y, options);
  }

  onMouseUp(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    if (!this.isDrawing || !this.savedData) return;
    image.data.set(this.savedData);
    this.drawShape(image, this.startX, this.startY, x, y, options);

    this.isDrawing = false;
    this.savedData = null;
  }

  protected abstract drawShape(
    image: RasterImage,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options: DrawingOptions,
  ): void;
}
