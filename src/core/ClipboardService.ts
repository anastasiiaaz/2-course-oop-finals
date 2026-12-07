import { ImageIO } from "./ImageIO";
import type { ClipData } from "./Selection";

export class ClipboardService {
  private internal: ClipData | null = null;

  async copy(clip: ClipData): Promise<void> {
    this.internal = clip;
    try {
      const blob = await ImageIO.encode(clip, "png");
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
    } catch {
      // The system clipboard is not available; the internal one still works.
    }
  }

  async fromPasteEvent(data: DataTransfer | null): Promise<ClipData | null> {
    const file = Array.from(data?.files ?? []).find((f) =>
      f.type.startsWith("image/"),
    );
    if (file) return this.fromBlob(file);
    return this.internal;
  }

  async read(): Promise<ClipData | null> {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (type) return await this.fromBlob(await item.getType(type));
      }
    } catch {
      // No permission or no image: fall back to the internal clipboard.
    }
    return this.internal;
  }

  private async fromBlob(blob: Blob): Promise<ClipData> {
    const { image } = await ImageIO.decode(blob);
    return { width: image.width, height: image.height, data: image.data };
  }
}
