import type { RGB } from "./Color";
import type { Rect } from "./Rect";

export const hideFromInspection = (target: object, key: string): void => {
  Object.defineProperty(target, key, {
    value: (target as Record<string, unknown>)[key],
    writable: true,
    configurable: true,
    enumerable: false,
  });
};

export class RasterImage {
  static readonly MAX_SIZE = 4096;

  public width: number;
  public height: number;
  public data: Uint8Array;

  constructor(width: number, height: number) {
    RasterImage.validateSize(width, height);
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * 3);
    hideFromInspection(this, "data");
    this.clear({ r: 255, g: 255, b: 255 });
  }

  static validateSize(width: number, height: number): void {
    if (
      !Number.isInteger(width) ||
      !Number.isInteger(height) ||
      width <= 0 ||
      height <= 0
    ) {
      throw new Error("Width and height must be positive integers.");
    }
    if (width > RasterImage.MAX_SIZE || height > RasterImage.MAX_SIZE) {
      throw new Error(
        `Maximum image size is ${RasterImage.MAX_SIZE}x${RasterImage.MAX_SIZE} pixels.`,
      );
    }
  }

  static fromRGBA(
    width: number,
    height: number,
    rgba: Uint8ClampedArray | Uint8Array,
  ): RasterImage {
    const image = new RasterImage(width, height);
    for (let i = 0, j = 0; i < image.data.length; i += 3, j += 4) {
      const a = rgba[j + 3];
      if (a === 255) {
        image.data[i] = rgba[j];
        image.data[i + 1] = rgba[j + 1];
        image.data[i + 2] = rgba[j + 2];
      } else {
        const inv = 255 - a;
        image.data[i] = Math.round((rgba[j] * a + 255 * inv) / 255);
        image.data[i + 1] = Math.round((rgba[j + 1] * a + 255 * inv) / 255);
        image.data[i + 2] = Math.round((rgba[j + 2] * a + 255 * inv) / 255);
      }
    }
    return image;
  }

  getPixel(x: number, y: number): RGB {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return { r: 0, g: 0, b: 0 };
    }
    const index = (y * this.width + x) * 3;
    return {
      r: this.data[index],
      g: this.data[index + 1],
      b: this.data[index + 2],
    };
  }

  setPixel(x: number, y: number, color: RGB): void {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
      return;
    }
    const index = (y * this.width + x) * 3;
    this.data[index] = color.r;
    this.data[index + 1] = color.g;
    this.data[index + 2] = color.b;
  }

  clear(color: RGB): void {
    if (color.r === color.g && color.g === color.b) {
      this.data.fill(color.r);
    } else {
      for (let i = 0; i < this.data.length; i += 3) {
        this.data[i] = color.r;
        this.data[i + 1] = color.g;
        this.data[i + 2] = color.b;
      }
    }
  }

  /** Copies a rectangle out of the image (parts outside the image are white). */
  getRegion(rect: Rect): Uint8Array {
    const out = new Uint8Array(rect.width * rect.height * 3).fill(255);
    const x0 = Math.max(0, rect.x);
    const x1 = Math.min(this.width, rect.x + rect.width);
    if (x1 <= x0) return out;
    for (let row = 0; row < rect.height; row++) {
      const y = rect.y + row;
      if (y < 0 || y >= this.height) continue;
      const src = (y * this.width + x0) * 3;
      const dst = (row * rect.width + (x0 - rect.x)) * 3;
      out.set(this.data.subarray(src, src + (x1 - x0) * 3), dst);
    }
    return out;
  }

  putRegion(
    x: number,
    y: number,
    width: number,
    height: number,
    pixels: Uint8Array,
  ): void {
    const x0 = Math.max(0, x);
    const x1 = Math.min(this.width, x + width);
    if (x1 <= x0) return;
    for (let row = 0; row < height; row++) {
      const iy = y + row;
      if (iy < 0 || iy >= this.height) continue;
      const src = (row * width + (x0 - x)) * 3;
      const dst = (iy * this.width + x0) * 3;
      this.data.set(pixels.subarray(src, src + (x1 - x0) * 3), dst);
    }
  }

  fillRect(rect: Rect, color: RGB): void {
    for (
      let y = Math.max(0, rect.y);
      y < Math.min(this.height, rect.y + rect.height);
      y++
    ) {
      for (
        let x = Math.max(0, rect.x);
        x < Math.min(this.width, rect.x + rect.width);
        x++
      ) {
        this.setPixel(x, y, color);
      }
    }
  }

  assign(width: number, height: number, data: Uint8Array): void {
    RasterImage.validateSize(width, height);
    if (data.length !== width * height * 3) {
      throw new Error("Pixel data does not match the image size.");
    }
    if (this.data.length === data.length) {
      this.data.set(data);
    } else {
      this.data = data.slice();
    }
    this.width = width;
    this.height = height;
  }

  resize(newWidth: number, newHeight: number): void {
    const newImage = new RasterImage(newWidth, newHeight);
    const minWidth = Math.min(this.width, newWidth);
    const minHeight = Math.min(this.height, newHeight);

    for (let y = 0; y < minHeight; y++) {
      for (let x = 0; x < minWidth; x++) {
        newImage.setPixel(x, y, this.getPixel(x, y));
      }
    }
    this.width = newWidth;
    this.height = newHeight;
    this.data = newImage.data;
  }
}
