import { RasterImage, hideFromInspection } from "./RasterImage";

export interface HistoryState {
  id: number;
  width: number;
  height: number;
  data: Uint8Array;
}

export class HistoryManager {
  private static readonly MAX_STATES = 100;
  private static readonly MAX_BYTES = 256 * 1024 * 1024;

  private states: HistoryState[] = [];
  private index = -1;
  private nextId = 1;

  constructor() {
    hideFromInspection(this, "states");
  }

  reset(image: RasterImage): void {
    this.states = [this.snapshot(image)];
    this.index = 0;
  }

  push(image: RasterImage): boolean {
    const current = this.states[this.index];
    if (current && HistoryManager.same(current, image)) {
      return false;
    }
    this.states.length = this.index + 1;
    this.states.push(this.snapshot(image));
    this.index = this.states.length - 1;
    this.trim();
    return true;
  }

  undo(): HistoryState | null {
    if (!this.canUndo) return null;
    this.index--;
    return this.states[this.index];
  }

  redo(): HistoryState | null {
    if (!this.canRedo) return null;
    this.index++;
    return this.states[this.index];
  }

  get canUndo(): boolean {
    return this.index > 0;
  }

  get canRedo(): boolean {
    return this.index >= 0 && this.index < this.states.length - 1;
  }

  get currentId(): number {
    return this.states[this.index]?.id ?? 0;
  }

  private snapshot(image: RasterImage): HistoryState {
    return {
      id: this.nextId++,
      width: image.width,
      height: image.height,
      data: new Uint8Array(image.data),
    };
  }

  private trim(): void {
    let bytes = this.states.reduce((sum, s) => sum + s.data.length, 0);
    while (
      this.states.length > 2 &&
      (this.states.length > HistoryManager.MAX_STATES ||
        bytes > HistoryManager.MAX_BYTES)
    ) {
      bytes -= this.states[0].data.length;
      this.states.shift();
      this.index--;
    }
  }

  private static same(state: HistoryState, image: RasterImage): boolean {
    if (state.width !== image.width || state.height !== image.height) {
      return false;
    }
    const a = state.data;
    const b = image.data;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }
}
