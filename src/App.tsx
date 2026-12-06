import { useEffect, useMemo, useState } from "react";
import { RasterImage } from "./core/RasterImage";
import { HistoryManager } from "./core/HistoryManager";
import type { HistoryState } from "./core/HistoryManager";
import { FileService } from "./core/FileService";
import type { FileTarget } from "./core/FileService";
import { ClipboardService } from "./core/ClipboardService";
import { Selection } from "./core/Selection";
import type { ClipData } from "./core/Selection";
import type { FormatId } from "./core/ImageIO";
import type { RGB } from "./core/Color";
import { clampScale } from "./core/Zoom";
import { CanvasView } from "./components/CanvasView";
import { Toolbar } from "./components/Toolbar";
import { MenuBar } from "./components/MenuBar";
import { ResizeDialog } from "./components/ResizeDialog";
import { ExportDialog } from "./components/ExportDialog";
import type { Tool } from "./tools/Tool";
import { PencilTool } from "./tools/PencilTool";
import { EraserTool } from "./tools/EraserTool";
import { FillTool } from "./tools/FillTool";
import { TextTool } from "./tools/TextTool";
import { LineTool } from "./tools/LineTool";
import { RectangleTool } from "./tools/RectangleTool";
import { EllipseTool } from "./tools/EllipseTool";
import { SelectTool } from "./tools/SelectTool";

const DEFAULT_WIDTH = 800;
const DEFAULT_HEIGHT = 600;
const WHITE: RGB = { r: 255, g: 255, b: 255 };

const errorMessage = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);

const isTextField = (target: EventTarget | null): boolean =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLTextAreaElement ||
  target instanceof HTMLSelectElement;

function App() {
  const [session] = useState(() => {
    const image = new RasterImage(DEFAULT_WIDTH, DEFAULT_HEIGHT);
    const history = new HistoryManager();
    history.reset(image);
    return {
      image,
      history,
      fileService: new FileService(),
      clipboard: new ClipboardService(),
      selection: new Selection(),
    };
  });
  const { history, fileService, clipboard, selection } = session;

  const [image, setImage] = useState(session.image);
  const [target, setTarget] = useState<FileTarget | null>(null);
  const [savedId, setSavedId] = useState(history.currentId);
  const [version, setVersion] = useState(0);
  const refresh = () => setVersion((v) => v + 1);

  const [strokeColor, setStrokeColor] = useState<RGB>({ r: 0, g: 0, b: 0 });
  const [fillColor, setFillColor] = useState<RGB>({ r: 255, g: 0, b: 0 });
  const [isFilled, setIsFilled] = useState(false);
  const [lineWidth, setLineWidth] = useState(2);

  const [scale, setScale] = useState(1);

  const [isNewDialogOpen, setIsNewDialogOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isClosed, setIsClosed] = useState(false);

  const tools = useMemo<Tool[]>(
    () => [
      new PencilTool(),
      new EraserTool(),
      new FillTool(),
      new TextTool(),
      new LineTool(),
      new RectangleTool(),
      new EllipseTool(),
      new SelectTool(selection),
    ],
    [selection],
  );
  const selectTool = tools[tools.length - 1];
  const [activeTool, setActiveTool] = useState<Tool>(tools[0]);

  const isDirty = history.currentId !== savedId || selection.isFloating;

  const confirmDiscard = (action: string) =>
    !isDirty || window.confirm(`You have unsaved changes. ${action} anyway?`);

  const replaceImage = (
    newImage: RasterImage,
    newTarget: FileTarget | null,
  ) => {
    selection.clear();
    history.reset(newImage);
    setImage(newImage);
    setTarget(newTarget);
    setSavedId(history.currentId);
    refresh();
  };

  const finalizeSelection = (clear: boolean) => {
    selection.stamp(image);
    if (clear) selection.clear();
    history.push(image);
    refresh();
  };

  const handleCommit = () => {
    if (!selection.isFloating) history.push(image);
    refresh();
  };

  const restore = (state: HistoryState | null) => {
    if (!state) return;
    image.assign(state.width, state.height, state.data);
    selection.clear();
    refresh();
  };

  const handleUndo = () => {
    finalizeSelection(true);
    restore(history.undo());
  };

  const handleRedo = () => {
    finalizeSelection(true);
    restore(history.redo());
  };

  const handleClear = () => {
    finalizeSelection(true);
    image.clear(WHITE);
    handleCommit();
  };

  const handleSelectTool = (tool: Tool) => {
    if (tool === activeTool) return;
    finalizeSelection(true);
    setActiveTool(tool);
  };

  const handleCopy = () => {
    const clip = selection.copy(image);
    if (clip) void clipboard.copy(clip);
  };

  const handleDelete = () => {
    if (!selection.isActive) return;
    selection.deleteContents(image);
    history.push(image);
    refresh();
  };

  const handleCut = () => {
    const clip = selection.copy(image);
    if (!clip) return;
    void clipboard.copy(clip);
    handleDelete();
  };

  const pasteClip = (clip: ClipData) => {
    finalizeSelection(true);
    selection.paste(clip, 0, 0);
    setActiveTool(selectTool);
    refresh();
  };

  const handlePaste = async () => {
    try {
      const clip = await clipboard.read();
      if (clip) pasteClip(clip);
    } catch (err) {
      alert(`Failed to paste: ${errorMessage(err)}`);
    }
  };

  const handleSelectAll = () => {
    finalizeSelection(true);
    selection.selectAll(image.width, image.height);
    setActiveTool(selectTool);
    refresh();
  };

  const handleNew = () => {
    if (confirmDiscard("Create a new image")) setIsNewDialogOpen(true);
  };

  const handleCreate = (width: number, height: number) => {
    try {
      replaceImage(new RasterImage(width, height), null);
    } catch (err) {
      alert(`Failed to create image: ${errorMessage(err)}`);
    }
  };

  const loadOpened = (result: {
    image: RasterImage;
    target: FileTarget;
    note?: string;
  }) => {
    replaceImage(result.image, result.target);
    if (result.note) alert(result.note);
  };

  const handleOpen = async () => {
    if (!confirmDiscard("Open another file")) return;
    try {
      const result = await fileService.open();
      if (result) loadOpened(result);
    } catch (err) {
      alert(`Failed to open file: ${errorMessage(err)}`);
    }
  };

  const handleSave = async () => {
    finalizeSelection(false);
    try {
      const saved = await fileService.save(image, target);
      if (saved) {
        setTarget(saved);
        setSavedId(history.currentId);
      }
    } catch (err) {
      alert(`Failed to save file: ${errorMessage(err)}`);
    }
  };

  const handleSaveAs = async () => {
    finalizeSelection(false);
    try {
      const saved = await fileService.saveAs(image, target?.name);
      if (saved) {
        setTarget(saved);
        setSavedId(history.currentId);
      }
    } catch (err) {
      alert(`Failed to save file: ${errorMessage(err)}`);
    }
  };

  const handleExport = async (format: FormatId, quality: number) => {
    finalizeSelection(false);
    try {
      await fileService.exportAs(
        image,
        format,
        quality,
        target?.name ?? "Untitled",
      );
    } catch (err) {
      alert(`Failed to export image: ${errorMessage(err)}`);
    }
  };

  const handleExit = () => {
    if (!confirmDiscard("Exit")) return;

    window.close();
    setIsClosed(true);
  };

  useEffect(() => {
    document.title = `${isDirty ? "*" : ""}${target?.name ?? "Untitled"} - Graphic Editor`;
  }, [isDirty, target]);

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isClosed) return;
      const inTextField = isTextField(e.target);

      if (e.key === "Escape" && selection.isActive && !inTextField) {
        finalizeSelection(true);
        return;
      }
      if (e.key === "Delete" && !inTextField) {
        e.preventDefault();
        handleDelete();
        return;
      }
      if ((!e.ctrlKey && !e.metaKey) || e.altKey) return;

      const key = e.key.toLowerCase();
      if (key === "z" && !inTextField) {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if (key === "y" && !inTextField) {
        e.preventDefault();
        handleRedo();
      } else if (key === "c" && !inTextField) {
        e.preventDefault();
        handleCopy();
      } else if (key === "x" && !inTextField) {
        e.preventDefault();
        handleCut();
      } else if (key === "a" && !inTextField) {
        e.preventDefault();
        handleSelectAll();
      } else if (key === "s") {
        e.preventDefault();
        void handleSave();
      } else if (key === "o") {
        e.preventDefault();
        void handleOpen();
      }
    };

    const onPaste = (e: ClipboardEvent) => {
      if (isClosed || isTextField(e.target)) return;
      e.preventDefault();
      clipboard
        .fromPasteEvent(e.clipboardData)
        .then((clip) => {
          if (clip) pasteClip(clip);
        })
        .catch((err) => alert(`Failed to paste: ${errorMessage(err)}`));
    };

    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
    };
    const onDrop = (e: DragEvent) => {
      const file = e.dataTransfer?.files?.[0];
      if (!file || isClosed) return;
      e.preventDefault();
      if (!confirmDiscard("Open another file")) return;
      fileService
        .openFile(file)
        .then(loadOpened)
        .catch((err) => alert(`Failed to open file: ${errorMessage(err)}`));
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("paste", onPaste);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("drop", onDrop);
    };
  });

  if (isClosed) {
    return (
      <div className="closed-screen">
        <h2>The editor was closed</h2>
        <p>You can close this browser tab now.</p>
        <button
          type="button"
          className="button primary"
          onClick={() => setIsClosed(false)}
        >
          Reopen editor
        </button>
      </div>
    );
  }

  return (
    <div className="editor-container">
      <MenuBar
        fileName={target?.name ?? "Untitled"}
        isDirty={isDirty}
        imageWidth={image.width}
        imageHeight={image.height}
        onNew={handleNew}
        onOpen={() => void handleOpen()}
        onSave={() => void handleSave()}
        onSaveAs={() => void handleSaveAs()}
        onExport={() => setIsExportOpen(true)}
        onExit={handleExit}
        onUndo={handleUndo}
        onRedo={handleRedo}
        canUndo={history.canUndo}
        canRedo={history.canRedo}
        hasSelection={selection.isActive}
        onCut={handleCut}
        onCopy={handleCopy}
        onPaste={() => void handlePaste()}
        onDelete={handleDelete}
        onSelectAll={handleSelectAll}
        onClear={handleClear}
        onZoomIn={() => setScale((s) => clampScale(s * 1.25))}
        onZoomOut={() => setScale((s) => clampScale(s / 1.25))}
        onActualSize={() => setScale(1)}
        lineWidth={lineWidth}
        onLineWidthChange={setLineWidth}
        strokeColor={strokeColor}
        onStrokeColorChange={setStrokeColor}
        fillColor={fillColor}
        onFillColorChange={setFillColor}
        isFilled={isFilled}
        onFilledChange={setIsFilled}
        activeTool={activeTool}
      />

      <div className="editor-main-container">
        <Toolbar
          tools={tools}
          activeTool={activeTool}
          onSelectTool={handleSelectTool}
          onUndo={handleUndo}
          onRedo={handleRedo}
          canUndo={history.canUndo}
          canRedo={history.canRedo}
        />

        <div className="editor-canvas-container">
          <CanvasView
            image={image}
            tool={activeTool}
            options={{ strokeColor, fillColor, isFilled, lineWidth }}
            selection={selection}
            scale={scale}
            onScaleChange={setScale}
            onImageChange={refresh}
            onCommit={handleCommit}
            version={version}
          />
        </div>
      </div>

      <ResizeDialog
        isOpen={isNewDialogOpen}
        onClose={() => setIsNewDialogOpen(false)}
        onSubmit={handleCreate}
        initialWidth={image.width}
        initialHeight={image.height}
      />

      <ExportDialog
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        onSubmit={(format, quality) => void handleExport(format, quality)}
      />
    </div>
  );
}

export default App;
