import { ImageIO, FORMATS, formatFromName, formatInfo } from "./ImageIO";
import type { FormatId } from "./ImageIO";
import { RasterImage } from "./RasterImage";

interface WritableLike {
  write(data: BlobPart): Promise<void>;
  close(): Promise<void>;
  abort?(): Promise<void>;
}

export interface NativeFileHandle {
  readonly name: string;
  getFile(): Promise<File>;
  createWritable(): Promise<WritableLike>;
}

interface PickerType {
  description: string;
  accept: Record<string, string[]>;
}

interface PickerOptions {
  suggestedName?: string;
  multiple?: boolean;
  types?: PickerType[];
}

interface PickerWindow {
  showOpenFilePicker?: (options?: PickerOptions) => Promise<NativeFileHandle[]>;
  showSaveFilePicker?: (options?: PickerOptions) => Promise<NativeFileHandle>;
}

export interface FileTarget {
  name: string;
  handle: NativeFileHandle | null;
}

export interface OpenResult {
  image: RasterImage;
  target: FileTarget;
  note?: string;
}

const OPEN_TYPES: PickerType[] = [
  {
    description: "Images (BMP, PNG, JPEG, GIF, WebP)",
    accept: {
      "image/bmp": [".bmp"],
      "image/png": [".png"],
      "image/jpeg": [".jpg", ".jpeg"],
      "image/gif": [".gif"],
      "image/webp": [".webp"],
    },
  },
];

const saveTypes = (ids: FormatId[]): PickerType[] => {
  const seen = new Set<string>();
  const types: PickerType[] = [];
  for (const id of ids) {
    const info = formatInfo(id);
    if (seen.has(info.mime)) continue;
    seen.add(info.mime);
    const ext = info.id === "jpeg" ? [".jpg", ".jpeg"] : [info.extension];
    types.push({
      description: info.id === "jpeg" ? "JPEG image" : `${info.label.split(",")[0]} image`,
      accept: { [info.mime]: ext },
    });
  }
  return types;
};

const DEFAULT_NAME = "image.bmp";

const isAbort = (e: unknown): boolean =>
  e instanceof DOMException && e.name === "AbortError";

const baseName = (name: string): string => name.replace(/\.[^./\\]+$/, "");

export class FileService {
  private get picker(): PickerWindow {
    return window as unknown as PickerWindow;
  }

  async open(): Promise<OpenResult | null> {
    if (this.picker.showOpenFilePicker) {
      let handle: NativeFileHandle | undefined;
      try {
        [handle] = await this.picker.showOpenFilePicker({
          types: OPEN_TYPES,
          multiple: false,
        });
      } catch (e) {
        if (isAbort(e)) return null;
        throw e;
      }
      if (!handle) return null;
      return this.load(await handle.getFile(), handle);
    }

    const picked = await this.pickWithInput();
    return picked ? this.load(picked, null) : null;
  }

  openFile(file: File): Promise<OpenResult> {
    return this.load(file, null);
  }


  async save(
    image: RasterImage,
    target: FileTarget | null,
  ): Promise<FileTarget | null> {
    if (target?.handle) {
      await this.write(target.handle, await ImageIO.encode(image, formatFromName(target.handle.name)));
      return target;
    }
    return this.saveAs(image, target?.name);
  }

  async saveAs(
    image: RasterImage,
    suggestedName: string = DEFAULT_NAME,
  ): Promise<FileTarget | null> {
    const picked = await this.pickSaveTarget(
      suggestedName,
      FORMATS.map((f) => f.id),
    );
    if (!picked) return null;
    const blob = await ImageIO.encode(image, formatFromName(picked.name));
    if (picked.handle) await this.write(picked.handle, blob);
    else this.download(blob, picked.name);
    return picked;
  }

  async exportAs(
    image: RasterImage,
    format: FormatId,
    jpegQuality: number,
    documentName: string,
  ): Promise<boolean> {
    const info = formatInfo(format);
    const picked = await this.pickSaveTarget(baseName(documentName) + info.extension, [format]);
    if (!picked) return false;
    const blob = await ImageIO.encode(image, format, jpegQuality);
    if (picked.handle) await this.write(picked.handle, blob);
    else this.download(blob, picked.name);
    return true;
  }

  private async load(file: File, handle: NativeFileHandle | null): Promise<OpenResult> {
    const { image, note } = await ImageIO.decode(file);
    return { image, target: { name: file.name, handle }, note };
  }

  private async pickSaveTarget(
    suggestedName: string,
    formats: FormatId[],
  ): Promise<FileTarget | null> {
    if (this.picker.showSaveFilePicker) {
      try {
        const handle = await this.picker.showSaveFilePicker({
          suggestedName,
          types: saveTypes(formats),
        });
        return { name: handle.name, handle };
      } catch (e) {
        if (isAbort(e)) return null;
        throw e;
      }
    }
    return { name: suggestedName, handle: null };
  }

  private async write(handle: NativeFileHandle, blob: Blob): Promise<void> {
    const writable = await handle.createWritable();
    try {
      await writable.write(blob);
    } catch (e) {
      await writable.abort?.();
      throw e;
    }
    await writable.close();
  }

  private download(blob: Blob, name: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    // Revoking immediately can cancel the download in some browsers.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private pickWithInput(): Promise<File | null> {
    return new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".bmp,.png,.jpg,.jpeg,.gif,.webp,image/*";
      input.onchange = () => resolve(input.files?.[0] ?? null);
      input.oncancel = () => resolve(null);
      input.click();
    });
  }
}
