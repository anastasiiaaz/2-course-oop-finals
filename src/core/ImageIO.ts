import { BMPCodec } from "./BMPCodec";
import type { BmpDepth } from "./BMPCodec";
import { RasterImage } from "./RasterImage";

export type FormatId = "bmp24" | "bmp8" | "bmp1" | "png" | "jpeg";

export interface FormatInfo {
  id: FormatId;
  label: string;
  extension: string;
  mime: string;
}

export const FORMATS: FormatInfo[] = [
  { id: "png", label: "PNG", extension: ".png", mime: "image/png" },
  { id: "jpeg", label: "JPEG", extension: ".jpg", mime: "image/jpeg" },
  { id: "bmp24", label: "BMP, 24-bit colour", extension: ".bmp", mime: "image/bmp" },
  { id: "bmp8", label: "BMP, 8-bit grayscale", extension: ".bmp", mime: "image/bmp" },
  { id: "bmp1", label: "BMP, 1-bit black & white", extension: ".bmp", mime: "image/bmp" },
];

export const formatInfo = (id: FormatId): FormatInfo =>
  FORMATS.find((f) => f.id === id) ?? FORMATS[2];

export const formatFromName = (name: string): FormatId => {
  if (/\.png$/i.test(name)) return "png";
  if (/\.jpe?g$/i.test(name)) return "jpeg";
  return "bmp24";
};

export interface PixelBuffer {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface DecodeResult {
  image: RasterImage;
  note?: string;
}

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not encode the image."))),
      mime,
      quality,
    ),
  );

export class ImageIO {
  static async decode(file: Blob): Promise<DecodeResult> {
    const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
    if (head[0] === 0x42 && head[1] === 0x4d) {
      return { image: BMPCodec.decode(await file.arrayBuffer()) };
    }
    return ImageIO.decodeWithBrowser(file);
  }

  static async encode(
    image: PixelBuffer,
    format: FormatId,
    jpegQuality = 0.92,
  ): Promise<Blob> {
    const info = formatInfo(format);
    if (format === "bmp24" || format === "bmp8" || format === "bmp1") {
      const depth = Number(format.slice(3)) as BmpDepth;
      const raster = new RasterImage(image.width, image.height);
      raster.data.set(image.data);
      return new Blob([BMPCodec.encode(raster, depth)], { type: info.mime });
    }
    const canvas = ImageIO.toCanvas(image);
    return canvasToBlob(canvas, info.mime, format === "jpeg" ? jpegQuality : undefined);
  }

  static toCanvas(image: PixelBuffer): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not get 2D context");
    const imageData = ctx.createImageData(image.width, image.height);
    for (let i = 0, j = 0; i < image.data.length; i += 3, j += 4) {
      imageData.data[j] = image.data[i];
      imageData.data[j + 1] = image.data[i + 1];
      imageData.data[j + 2] = image.data[i + 2];
      imageData.data[j + 3] = 255;
    }
    ctx.putImageData(imageData, 0, 0);
    return canvas;
  }

  private static async decodeWithBrowser(file: Blob): Promise<DecodeResult> {
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(file);
    } catch {
      throw new Error("Unsupported or damaged image file.");
    }

    let width = bitmap.width;
    let height = bitmap.height;
    let note: string | undefined;
    const largest = Math.max(width, height);
    if (largest > RasterImage.MAX_SIZE) {
      const k = RasterImage.MAX_SIZE / largest;
      note = `The image (${width}x${height}) was scaled down to fit the maximum size of ${RasterImage.MAX_SIZE} pixels.`;
      width = Math.max(1, Math.round(width * k));
      height = Math.max(1, Math.round(height * k));
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Could not get 2D context");
    ctx.fillStyle = "#fff"; 
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const rgba = ctx.getImageData(0, 0, width, height).data;
    return { image: RasterImage.fromRGBA(width, height, rgba), note };
  }
}
