import { RasterImage } from "../core/RasterImage";
import { Brush } from "../core/Brush";
import { AbstractShapeTool } from "./AbstractShapeTool";
import type { DrawingOptions } from "./Tool";

export class RectangleTool extends AbstractShapeTool {
  name = "Rectangle";

  protected drawShape(
    image: RasterImage,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options: DrawingOptions,
  ): void {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);

    if (options.isFilled) {
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          image.setPixel(x, y, options.fillColor);
        }
      }
    }

    const w = options.lineWidth;
    const c = options.strokeColor;
    Brush.line(image, minX, minY, maxX, minY, w, c);
    Brush.line(image, minX, maxY, maxX, maxY, w, c);
    Brush.line(image, minX, minY, minX, maxY, w, c);
    Brush.line(image, maxX, minY, maxX, maxY, w, c);
  }
}
