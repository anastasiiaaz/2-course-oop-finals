import { RasterImage } from "../core/RasterImage";
import type { RGB } from "../core/Color";

export interface DrawingOptions {
  strokeColor: RGB;
  fillColor: RGB;
  isFilled: boolean;
  lineWidth: number;
}

export interface Tool {
  name: string;
  onMouseDown(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void;
  onMouseMove(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void;
  onMouseUp(
    image: RasterImage,
    x: number,
    y: number,
    options: DrawingOptions,
  ): void;
  setText?(text: string): void;
}
