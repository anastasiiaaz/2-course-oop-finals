import React, { useState } from "react";
import { RasterImage } from "../core/RasterImage";

interface ResizeDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (width: number, height: number) => void;
  initialWidth?: number;
  initialHeight?: number;
}

const parseSize = (text: string): number =>
  /^\d+$/.test(text.trim()) ? Number(text) : NaN;

const isValidSize = (n: number): boolean =>
  Number.isInteger(n) && n >= 1 && n <= RasterImage.MAX_SIZE;

interface FormProps {
  onClose: () => void;
  onSubmit: (width: number, height: number) => void;
  initialWidth: number;
  initialHeight: number;
}

const ResizeForm: React.FC<FormProps> = ({
  onClose,
  onSubmit,
  initialWidth,
  initialHeight,
}) => {
  const [width, setWidth] = useState(String(initialWidth));
  const [height, setHeight] = useState(String(initialHeight));
  const [error, setError] = useState<string | null>(null);

  const handleCreate = () => {
    const w = parseSize(width);
    const h = parseSize(height);
    if (!isValidSize(w) || !isValidSize(h)) {
      setError(
        `Width and height must be whole numbers from 1 to ${RasterImage.MAX_SIZE}.`,
      );
      return;
    }
    setError(null);
    onSubmit(w, h);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleCreate();
    if (e.key === "Escape") onClose();
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-image-title"
        onKeyDown={handleKeyDown}
      >
        <div className="modal-header">
          <h3 id="new-image-title">Create New Image</h3>
        </div>
        {error && <div className="form-error">{error}</div>}
        <div className="form-group">
          <label htmlFor="new-image-width">Width (px)</label>
          <input
            id="new-image-width"
            type="number"
            min={1}
            max={RasterImage.MAX_SIZE}
            step={1}
            value={width}
            onChange={(e) => setWidth(e.target.value)}
            autoFocus
          />
        </div>
        <div className="form-group">
          <label htmlFor="new-image-height">Height (px)</label>
          <input
            id="new-image-height"
            type="number"
            min={1}
            max={RasterImage.MAX_SIZE}
            step={1}
            value={height}
            onChange={(e) => setHeight(e.target.value)}
          />
        </div>
        <div className="modal-actions">
          <button className="button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button primary"
            type="button"
            onClick={handleCreate}
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

export const ResizeDialog: React.FC<ResizeDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialWidth = 800,
  initialHeight = 600,
}) =>
  isOpen ? (
    <ResizeForm
      onClose={onClose}
      onSubmit={onSubmit}
      initialWidth={initialWidth}
      initialHeight={initialHeight}
    />
  ) : null;
