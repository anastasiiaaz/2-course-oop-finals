import { RasterImage } from "./RasterImage";

const FILE_HEADER_SIZE = 14;
const INFO_HEADER_SIZE = 40;
const HEADERS_SIZE = FILE_HEADER_SIZE + INFO_HEADER_SIZE;

export type BmpDepth = 24 | 8 | 1;

const luminance = (r: number, g: number, b: number): number =>
  Math.round(0.299 * r + 0.587 * g + 0.114 * b);

const maskInfo = (mask: number): { shift: number; max: number } => {
  if (mask === 0) return { shift: 0, max: 0 };
  let shift = 0;
  while (((mask >>> shift) & 1) === 0) shift++;
  let bits = 0;
  while (((mask >>> (shift + bits)) & 1) === 1 && shift + bits < 32) bits++;
  return { shift, max: Math.pow(2, bits) - 1 };
};

export class BMPCodec {
  static encode(image: RasterImage, bitsPerPixel: BmpDepth = 24): ArrayBuffer {
    const { width, height, data } = image;
    const rowSize = Math.floor((bitsPerPixel * width + 31) / 32) * 4;
    const paletteEntries = bitsPerPixel === 24 ? 0 : 1 << bitsPerPixel;
    const dataOffset = HEADERS_SIZE + paletteEntries * 4;
    const fileSize = dataOffset + rowSize * height;

    const buffer = new ArrayBuffer(fileSize);
    const view = new DataView(buffer);

    view.setUint8(0, 0x42); // 'B'
    view.setUint8(1, 0x4d); // 'M'
    view.setUint32(2, fileSize, true);
    view.setUint32(10, dataOffset, true); // offset of pixel data

    view.setUint32(14, INFO_HEADER_SIZE, true);
    view.setInt32(18, width, true);
    view.setInt32(22, height, true); // positive = rows stored bottom-up
    view.setUint16(26, 1, true); // colour planes
    view.setUint16(28, bitsPerPixel, true);
    view.setUint32(30, 0, true); // compression: BI_RGB
    view.setUint32(34, rowSize * height, true);
    view.setInt32(38, 2835, true); // x pixels per metre
    view.setInt32(42, 2835, true); // y pixels per metre
    view.setUint32(46, paletteEntries, true); // colours used
    view.setUint32(50, 0, true); // important colours

    const bytes = new Uint8Array(buffer);

    if (bitsPerPixel === 8) {
      for (let i = 0; i < 256; i++) {
        bytes.set([i, i, i, 0], HEADERS_SIZE + i * 4); // grayscale palette
      }
    } else if (bitsPerPixel === 1) {
      bytes.set([0, 0, 0, 0, 255, 255, 255, 0], HEADERS_SIZE); // black, white
    }

    for (let row = 0; row < height; row++) {
      let src = (height - 1 - row) * width * 3;
      const start = dataOffset + row * rowSize;
      for (let x = 0; x < width; x++) {
        const r = data[src],
          g = data[src + 1],
          b = data[src + 2];
        if (bitsPerPixel === 24) {
          const dst = start + x * 3;
          bytes[dst] = b;
          bytes[dst + 1] = g;
          bytes[dst + 2] = r;
        } else if (bitsPerPixel === 8) {
          bytes[start + x] = luminance(r, g, b);
        } else if (luminance(r, g, b) >= 128) {
          bytes[start + (x >> 3)] |= 0x80 >> (x & 7);
        }
        src += 3;
      }
    }

    return buffer;
  }

  static decode(buffer: ArrayBuffer): RasterImage {
    if (buffer.byteLength < HEADERS_SIZE) {
      throw new Error("The file is too small to be a BMP image.");
    }
    const view = new DataView(buffer);

    if (view.getUint8(0) !== 0x42 || view.getUint8(1) !== 0x4d) {
      throw new Error("Not a valid BMP file.");
    }

    const pixelOffset = view.getUint32(10, true);
    const headerSize = view.getUint32(14, true);
    const width = view.getInt32(18, true);
    const rawHeight = view.getInt32(22, true);
    const bpp = view.getUint16(28, true);
    const compression = view.getUint32(30, true);
    const colorsUsed = view.getUint32(46, true);

    if (headerSize < INFO_HEADER_SIZE) {
      throw new Error("Unsupported BMP header version.");
    }
    if (![1, 4, 8, 16, 24, 32].includes(bpp)) {
      throw new Error(`Unsupported BMP colour depth: ${bpp} bits per pixel.`);
    }
    const hasBitfields = compression === 3 && (bpp === 16 || bpp === 32);
    if (compression !== 0 && !hasBitfields) {
      throw new Error("Compressed BMP files are not supported.");
    }

    const height = Math.abs(rawHeight);
    const isBottomUp = rawHeight > 0;
    const image = new RasterImage(width, height);

    const rowSize = Math.floor((bpp * width + 31) / 32) * 4;
    if (pixelOffset + rowSize * height > buffer.byteLength) {
      throw new Error("The BMP file is truncated or corrupted.");
    }

    const paletteOffset = FILE_HEADER_SIZE + headerSize;
    const paletteEntries = bpp <= 8 ? colorsUsed || 1 << bpp : 0;
    if (paletteOffset + paletteEntries * 4 > buffer.byteLength) {
      throw new Error("The BMP file is truncated or corrupted.");
    }

    let masks =
      bpp === 16 ? [0x7c00, 0x03e0, 0x001f] : [0xff0000, 0xff00, 0xff];
    if (hasBitfields && paletteOffset + 12 <= buffer.byteLength) {
      masks = [
        view.getUint32(FILE_HEADER_SIZE + INFO_HEADER_SIZE, true),
        view.getUint32(FILE_HEADER_SIZE + INFO_HEADER_SIZE + 4, true),
        view.getUint32(FILE_HEADER_SIZE + INFO_HEADER_SIZE + 8, true),
      ];
    }
    const [mr, mg, mb] = masks.map(maskInfo);
    const scale = (v: number, m: { shift: number; max: number }) =>
      m.max === 0 ? 0 : Math.round((((v >>> m.shift) & m.max) * 255) / m.max);

    const bytes = new Uint8Array(buffer);
    const out = image.data;
    for (let row = 0; row < height; row++) {
      const y = isBottomUp ? height - 1 - row : row;
      const src = pixelOffset + row * rowSize;
      let dst = y * width * 3;
      for (let x = 0; x < width; x++) {
        let r = 0,
          g = 0,
          b = 0;
        if (bpp === 24) {
          b = bytes[src + x * 3];
          g = bytes[src + x * 3 + 1];
          r = bytes[src + x * 3 + 2];
        } else if (bpp === 32 || bpp === 16) {
          const v =
            bpp === 32
              ? view.getUint32(src + x * 4, true)
              : view.getUint16(src + x * 2, true);
          r = scale(v, mr);
          g = scale(v, mg);
          b = scale(v, mb);
        } else {
          let index: number;
          if (bpp === 8) index = bytes[src + x];
          else if (bpp === 4)
            index =
              x & 1 ? bytes[src + (x >> 1)] & 15 : bytes[src + (x >> 1)] >> 4;
          else index = (bytes[src + (x >> 3)] >> (7 - (x & 7))) & 1;
          if (index < paletteEntries) {
            const p = paletteOffset + index * 4;
            b = bytes[p];
            g = bytes[p + 1];
            r = bytes[p + 2];
          }
        }
        out[dst++] = r;
        out[dst++] = g;
        out[dst++] = b;
      }
    }

    return image;
  }
}
