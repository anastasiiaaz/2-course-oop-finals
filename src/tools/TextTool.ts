import { RasterImage } from "../core/RasterImage";
import type { Tool, DrawingOptions } from "./Tool";

export class TextTool implements Tool {
  static readonly MIN_FONT_SIZE = 6;
  static readonly MAX_FONT_SIZE = 200;

  name = "Text";
  private text: string;
  private fontSize = 20;

  constructor(initialText: string = "Text") {
    this.text = initialText;
  }

  setText(text: string) {
    this.text = text;
  }

  getText(): string {
    return this.text;
  }

  setFontSize(size: number) {
    if (!Number.isFinite(size)) return;
    this.fontSize = Math.min(
      TextTool.MAX_FONT_SIZE,
      Math.max(TextTool.MIN_FONT_SIZE, Math.round(size)),
    );
  }

  getFontSize(): number {
    return this.fontSize;
  }

  onMouseDown(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    if (this.text.length === 0) return;

    const tempCanvas = document.createElement("canvas");
    const ctx = tempCanvas.getContext("2d");
    if (!ctx) return;

    const font = `${this.fontSize}px sans-serif`;
    ctx.font = font;
    const width = Math.ceil(ctx.measureText(this.text).width);
    const height = Math.ceil(this.fontSize * 1.3);
    if (width === 0) return;

    tempCanvas.width = width;
    tempCanvas.height = height;
    ctx.font = font;
    ctx.fillStyle = "#000";
    ctx.textBaseline = "top";
    ctx.fillText(this.text, 0, 0);

    const { data } = ctx.getImageData(0, 0, width, height);
    const color = options.strokeColor;

    for (let py = 0; py < height; py++) {
      for (let px = 0; px < width; px++) {
        const alpha = data[(py * width + px) * 4 + 3];
        if (alpha === 0) continue;

        const ix = x + px;
        const iy = y + py;
        if (ix < 0 || ix >= image.width || iy < 0 || iy >= image.height) {
          continue;
        }
        const k = alpha / 255;
        const bg = image.getPixel(ix, iy);
        image.setPixel(ix, iy, {
          r: Math.round(bg.r + (color.r - bg.r) * k),
          g: Math.round(bg.g + (color.g - bg.g) * k),
          b: Math.round(bg.b + (color.b - bg.b) * k),
        });
      }
    }
  }

  onMouseMove(): void {}

  onMouseUp(): void {}
}
