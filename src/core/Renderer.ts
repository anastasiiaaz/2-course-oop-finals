import { RasterImage } from "./RasterImage";
import { ImageIO } from "./ImageIO";
import type { Selection } from "./Selection";

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private imageData: ImageData | null = null;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Could not get 2D context");
    }
    this.ctx = ctx;
  }

  render(image: RasterImage, selection?: Selection): void {
    if (
      this.canvas.width !== image.width ||
      this.canvas.height !== image.height
    ) {
      this.canvas.width = image.width;
      this.canvas.height = image.height;
    }

    if (
      !this.imageData ||
      this.imageData.width !== image.width ||
      this.imageData.height !== image.height
    ) {
      this.imageData = this.ctx.createImageData(image.width, image.height);
    }

    const pixels = this.imageData.data;
    const raster = image.data;
    for (let i = 0, j = 0; i < raster.length; i += 3, j += 4) {
      pixels[j] = raster[i];
      pixels[j + 1] = raster[i + 1];
      pixels[j + 2] = raster[i + 2];
      pixels[j + 3] = 255;
    }

    this.ctx.putImageData(this.imageData, 0, 0);

    if (selection?.rect) {
      this.drawSelection(selection);
    }
  }

  private drawSelection(selection: Selection): void {
    const rect = selection.rect;
    if (!rect) return;
    const ctx = this.ctx;

    if (selection.floating) {
      const layer = ImageIO.toCanvas({
        width: rect.width,
        height: rect.height,
        data: selection.floating,
      });
      ctx.drawImage(layer, rect.x, rect.y);
    }

    ctx.save();
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#000";
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#fff";
    ctx.strokeRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1);
    ctx.restore();
  }
}
