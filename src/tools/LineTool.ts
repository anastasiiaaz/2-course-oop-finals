import { RasterImage } from "../core/RasterImage";
import { Brush } from "../core/Brush";
import { AbstractShapeTool } from "./AbstractShapeTool";
import type { DrawingOptions } from "./Tool";

export class LineTool extends AbstractShapeTool {
  name = "Line";

  protected drawShape(
    image: RasterImage,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options: DrawingOptions,
  ): void {
    Brush.line(image, x1, y1, x2, y2, options.lineWidth, options.strokeColor);
  }
}
