import { RasterImage } from "../core/RasterImage";
import { Brush } from "../core/Brush";
import { AbstractShapeTool } from "./AbstractShapeTool";
import type { DrawingOptions } from "./Tool";

export class EllipseTool extends AbstractShapeTool {
  name = "Ellipse";

  protected drawShape(
    image: RasterImage,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    options: DrawingOptions,
  ): void {
    if (x1 === x2 || y1 === y2) {
      Brush.line(image, x1, y1, x2, y2, options.lineWidth, options.strokeColor);
      return;
    }

    const xc = Math.floor((x1 + x2) / 2);
    const yc = Math.floor((y1 + y2) / 2);
    const rx = Math.abs(Math.floor((x2 - x1) / 2));
    const ry = Math.abs(Math.floor((y2 - y1) / 2));

    if (options.isFilled) {
      for (let y = -ry; y <= ry; y++) {
        const xLimit = Math.floor(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
        for (let x = -xLimit; x <= xLimit; x++) {
          image.setPixel(xc + x, yc + y, options.fillColor);
        }
      }
    }

    let x = 0;
    let y = ry;

    let d1 = ry * ry - rx * rx * ry + 0.25 * rx * rx;
    let dx = 2 * ry * ry * x;
    let dy = 2 * rx * rx * y;

    while (dx < dy) {
      this.plot4(image, xc, yc, x, y, options);

      if (d1 < 0) {
        x++;
        dx += 2 * ry * ry;
        d1 += dx + ry * ry;
      } else {
        x++;
        y--;
        dx += 2 * ry * ry;
        dy -= 2 * rx * rx;
        d1 += dx - dy + ry * ry;
      }
    }

    let d2 =
      ry * ry * ((x + 0.5) * (x + 0.5)) +
      rx * rx * ((y - 1) * (y - 1)) -
      rx * rx * ry * ry;

    while (y >= 0) {
      this.plot4(image, xc, yc, x, y, options);

      if (d2 > 0) {
        y--;
        dy -= 2 * rx * rx;
        d2 += rx * rx - dy;
      } else {
        y--;
        x++;
        dx += 2 * ry * ry;
        dy -= 2 * rx * rx;
        d2 += dx - dy + rx * rx;
      }
    }
  }

  private plot4(
    image: RasterImage,
    xc: number,
    yc: number,
    x: number,
    y: number,
    options: DrawingOptions,
  ) {
    const w = options.lineWidth;
    const c = options.strokeColor;
    Brush.stamp(image, xc + x, yc + y, w, c);
    Brush.stamp(image, xc - x, yc + y, w, c);
    Brush.stamp(image, xc + x, yc - y, w, c);
    Brush.stamp(image, xc - x, yc - y, w, c);
  }
}
