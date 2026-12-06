import { RasterImage } from "../core/RasterImage";
import type { RGB } from "../core/Color";
import type { Tool, DrawingOptions } from "./Tool";

export class FillTool implements Tool {
  name = "Fill";

  onMouseDown(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void {
    if (x < 0 || x >= image.width || y < 0 || y >= image.height) return;

    const targetColor = image.getPixel(x, y);
    if (this.colorsMatch(targetColor, options.fillColor)) {
      return;
    }
    this.floodFill(image, x, y, targetColor, options.fillColor);
  }

  onMouseMove(): void {}

  onMouseUp(): void {}

  private colorsMatch(c1: RGB, c2: RGB): boolean {
    return c1.r === c2.r && c1.g === c2.g && c1.b === c2.b;
  }

  private floodFill(
    image: RasterImage,
    startX: number,
    startY: number,
    target: RGB,
    replacement: RGB,
  ): void {
    const { width, height, data } = image;
    const matches = (i: number) =>
      data[i] === target.r &&
      data[i + 1] === target.g &&
      data[i + 2] === target.b;

    const stack: number[] = [startX, startY];
    while (stack.length > 0) {
      const y = stack.pop()!;
      const x = stack.pop()!;
      const i = (y * width + x) * 3;
      if (!matches(i)) continue;

      data[i] = replacement.r;
      data[i + 1] = replacement.g;
      data[i + 2] = replacement.b;

      if (x + 1 < width) stack.push(x + 1, y);
      if (x > 0) stack.push(x - 1, y);
      if (y + 1 < height) stack.push(x, y + 1);
      if (y > 0) stack.push(x, y - 1);
    }
  }
}
