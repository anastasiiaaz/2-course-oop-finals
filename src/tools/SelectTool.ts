import { RasterImage } from "../core/RasterImage";
import { Selection } from "../core/Selection";
import { clampRect, normalizeRect } from "../core/Rect";
import type { Tool } from "./Tool";

export class SelectTool implements Tool {
  name = "Select";
  private selection: Selection;
  private mode: "none" | "selecting" | "moving" = "none";
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private moved = false;

  constructor(selection: Selection) {
    this.selection = selection;
  }

  onMouseDown(image: RasterImage, x: number, y: number): void {
    this.moved = false;
    if (this.selection.contains(x, y)) {
      this.mode = "moving";
      this.lastX = x;
      this.lastY = y;
      return;
    }
    this.selection.stamp(image);
    this.selection.clear();
    this.mode = "selecting";
    this.startX = x;
    this.startY = y;
  }

  onMouseMove(image: RasterImage, x: number, y: number): void {
    if (this.mode === "selecting") {
      if (x === this.startX && y === this.startY && !this.moved) return;
      this.moved = true;
      const px = Math.min(image.width - 1, Math.max(0, x));
      const py = Math.min(image.height - 1, Math.max(0, y));
      const sx = Math.min(image.width - 1, Math.max(0, this.startX));
      const sy = Math.min(image.height - 1, Math.max(0, this.startY));
      this.selection.rect = clampRect(
        normalizeRect(sx, sy, px, py),
        image.width,
        image.height,
      );
    } else if (this.mode === "moving") {
      const dx = x - this.lastX;
      const dy = y - this.lastY;
      if (dx !== 0 || dy !== 0) {
        this.selection.lift(image);
        this.selection.moveBy(dx, dy);
        this.lastX = x;
        this.lastY = y;
        this.moved = true;
      }
    }
  }

  onMouseUp(image: RasterImage, x: number, y: number): void {
    this.onMouseMove(image, x, y);
    if (this.mode === "selecting" && !this.moved) {
      this.selection.clear();
    }
    this.mode = "none";
  }
}
