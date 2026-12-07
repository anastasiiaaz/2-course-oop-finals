import React, { useEffect, useRef, useState } from "react";
import type { RGB } from "../core/Color";
import type { Tool } from "../tools/Tool";
import { TextTool } from "../tools/TextTool";
import { ColorPicker } from "./ColorPicker";

interface MenuBarProps {
  fileName: string;
  isDirty: boolean;
  imageWidth: number;
  imageHeight: number;
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onExport: () => void;
  onExit: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  hasSelection: boolean;
  onCut: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onDelete: () => void;
  onSelectAll: () => void;
  onClear: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onActualSize: () => void;
  lineWidth: number;
  onLineWidthChange: (width: number) => void;
  strokeColor: RGB;
  onStrokeColorChange: (color: RGB) => void;
  fillColor: RGB;
  onFillColorChange: (color: RGB) => void;
  isFilled: boolean;
  onFilledChange: (filled: boolean) => void;
  activeTool: Tool;
}

interface MenuAction {
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onSelect: () => void;
}

type MenuEntry = MenuAction | "separator";

interface MenuDefinition {
  title: string;
  entries: MenuEntry[];
}

const TextOptions: React.FC<{ tool: TextTool }> = ({ tool }) => (
  <div className="text-options">
    <label>
      Text:
      <input
        type="text"
        defaultValue={tool.getText()}
        onChange={(e) => tool.setText(e.target.value)}
        placeholder="Enter text"
      />
    </label>
    <label>
      Font size:
      <input
        type="number"
        className="font-size-input"
        min={TextTool.MIN_FONT_SIZE}
        max={TextTool.MAX_FONT_SIZE}
        defaultValue={tool.getFontSize()}
        onChange={(e) => tool.setFontSize(Number(e.target.value))}
      />
    </label>
  </div>
);

export const MenuBar: React.FC<MenuBarProps> = ({
  fileName,
  isDirty,
  imageWidth,
  imageHeight,
  onNew,
  onOpen,
  onSave,
  onSaveAs,
  onExport,
  onExit,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  hasSelection,
  onCut,
  onCopy,
  onPaste,
  onDelete,
  onSelectAll,
  onClear,
  onZoomIn,
  onZoomOut,
  onActualSize,
  lineWidth,
  onLineWidthChange,
  strokeColor,
  onStrokeColorChange,
  fillColor,
  onFillColorChange,
  isFilled,
  onFilledChange,
  activeTool,
}) => {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    const onMouseDown = (e: MouseEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const menus: MenuDefinition[] = [
    {
      title: "File",
      entries: [
        { label: "New...", onSelect: onNew },
        { label: "Open...", shortcut: "Ctrl+O", onSelect: onOpen },
        { label: "Save", shortcut: "Ctrl+S", onSelect: onSave },
        { label: "Save As...", onSelect: onSaveAs },
        { label: "Export...", onSelect: onExport },
        "separator",
        { label: "Exit", onSelect: onExit },
      ],
    },
    {
      title: "Edit",
      entries: [
        { label: "Undo", shortcut: "Ctrl+Z", disabled: !canUndo, onSelect: onUndo },
        { label: "Redo", shortcut: "Ctrl+Y", disabled: !canRedo, onSelect: onRedo },
        "separator",
        { label: "Cut", shortcut: "Ctrl+X", disabled: !hasSelection, onSelect: onCut },
        { label: "Copy", shortcut: "Ctrl+C", disabled: !hasSelection, onSelect: onCopy },
        { label: "Paste", shortcut: "Ctrl+V", onSelect: onPaste },
        { label: "Delete", shortcut: "Del", disabled: !hasSelection, onSelect: onDelete },
        { label: "Select All", shortcut: "Ctrl+A", onSelect: onSelectAll },
        "separator",
        { label: "Clear image", onSelect: onClear },
      ],
    },
    {
      title: "View",
      entries: [
        { label: "Zoom In", onSelect: onZoomIn },
        { label: "Zoom Out", onSelect: onZoomOut },
        { label: "Actual Size", onSelect: onActualSize },
      ],
    },
  ];

  const sizeKb = ((imageWidth * imageHeight * 3) / 1024).toFixed(1);

  return (
    <div className="menu-bar" ref={barRef}>
      {menus.map((menu) => (
        <div className="menu" key={menu.title}>
          <button
            type="button"
            className={`menu-button${openMenu === menu.title ? " open" : ""}`}
            aria-haspopup="menu"
            aria-expanded={openMenu === menu.title}
            onClick={() =>
              setOpenMenu(openMenu === menu.title ? null : menu.title)
            }
            onMouseEnter={() => {
              if (openMenu && openMenu !== menu.title) setOpenMenu(menu.title);
            }}
          >
            {menu.title}
          </button>
          {openMenu === menu.title && (
            <div className="menu-dropdown" role="menu">
              {menu.entries.map((entry, i) =>
                entry === "separator" ? (
                  <div key={i} className="menu-separator" role="separator" />
                ) : (
                  <button
                    key={entry.label}
                    type="button"
                    role="menuitem"
                    className="menu-item"
                    disabled={entry.disabled}
                    onClick={() => {
                      setOpenMenu(null);
                      entry.onSelect();
                    }}
                  >
                    <span>{entry.label}</span>
                    {entry.shortcut && (
                      <span className="menu-shortcut">{entry.shortcut}</span>
                    )}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      ))}

      <div className="color-controls">
        <ColorPicker
          label="Stroke:"
          color={strokeColor}
          onChange={onStrokeColorChange}
        />
        <ColorPicker
          label="Fill:"
          color={fillColor}
          onChange={onFillColorChange}
        />
        <label className="color-picker-item">
          Size:
          <input
            type="range"
            className="line-width-input"
            min={1}
            max={40}
            value={lineWidth}
            onChange={(e) => onLineWidthChange(Number(e.target.value))}
            aria-label="Line width"
          />
          <span className="line-width-value">{lineWidth}</span>
        </label>
        <label className="color-picker-item">
          <input
            type="checkbox"
            checked={isFilled}
            onChange={(e) => onFilledChange(e.target.checked)}
          />
          Filled
        </label>
      </div>

      {activeTool instanceof TextTool && <TextOptions tool={activeTool} />}

      <div className="menu-status">
        <span className="menu-status-file">
          {fileName}
          {isDirty ? " *" : ""}
        </span>
        <span>
          {imageWidth}x{imageHeight}px ({sizeKb} KB)
        </span>
      </div>
    </div>
  );
};
