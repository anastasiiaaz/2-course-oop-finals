import { RasterImage, hideFromInspection } from "./RasterImage";
import { rectContains } from "./Rect";
import type { Rect } from "./Rect";

export interface ClipData {
  width: number;
  height: number;
  data: Uint8Array;
}

const WHITE = { r: 255, g: 255, b: 255 };

export class Selection {
  rect: Rect | null = null;
  floating: Uint8Array | null = null;

  constructor() {
    hideFromInspection(this, "floating");
  }

  get isActive(): boolean {
    return this.rect !== null;
  }

  get isFloating(): boolean {
    return this.floating !== null;
  }

  contains(x: number, y: number): boolean {
    return this.rect !== null && rectContains(this.rect, x, y);
  }

  clear(): void {
    this.rect = null;
    this.floating = null;
  }

  lift(image: RasterImage): void {
    if (!this.rect || this.floating) return;
    this.floating = image.getRegion(this.rect);
    image.fillRect(this.rect, WHITE);
  }

  selectAll(width: number, height: number): void {
    this.rect = { x: 0, y: 0, width, height };
  }

  moveBy(dx: number, dy: number): void {
    if (!this.rect) return;
    this.rect = { ...this.rect, x: this.rect.x + dx, y: this.rect.y + dy };
  }

  stamp(image: RasterImage): boolean {
    if (!this.rect || !this.floating) return false;
    image.putRegion(
      this.rect.x,
      this.rect.y,
      this.rect.width,
      this.rect.height,
      this.floating,
    );
    this.floating = null;
    return true;
  }

  copy(image: RasterImage): ClipData | null {
    if (!this.rect) return null;
    return {
      width: this.rect.width,
      height: this.rect.height,
      data: this.floating ? this.floating.slice() : image.getRegion(this.rect),
    };
  }

  deleteContents(image: RasterImage): void {
    if (!this.rect) return;
    if (!this.floating) image.fillRect(this.rect, WHITE);
    this.clear();
  }

  paste(clip: ClipData, x: number, y: number): void {
    this.rect = { x, y, width: clip.width, height: clip.height };
    this.floating = clip.data.slice();
  }
}
