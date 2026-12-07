import React, { useState } from "react";
import { FORMATS } from "../core/ImageIO";
import type { FormatId } from "../core/ImageIO";

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (format: FormatId, quality: number) => void;
}

interface FormProps {
  onClose: () => void;
  onSubmit: (format: FormatId, quality: number) => void;
}

const ExportForm: React.FC<FormProps> = ({ onClose, onSubmit }) => {
  const [format, setFormat] = useState<FormatId>("png");
  const [quality, setQuality] = useState(90);

  const handleExport = () => {
    onSubmit(format, quality / 100);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="export-title"
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="modal-header">
          <h3 id="export-title">Export Image</h3>
        </div>
        <div className="form-group">
          <label htmlFor="export-format">Format</label>
          <select
            id="export-format"
            value={format}
            onChange={(e) => setFormat(e.target.value as FormatId)}
            autoFocus
          >
            {FORMATS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
        {format === "jpeg" && (
          <div className="form-group">
            <label htmlFor="export-quality">JPEG quality: {quality}%</label>
            <input
              id="export-quality"
              type="range"
              min={1}
              max={100}
              value={quality}
              onChange={(e) => setQuality(Number(e.target.value))}
            />
          </div>
        )}
        <div className="modal-actions">
          <button className="button" type="button" onClick={onClose}>
            Cancel
          </button>
          <button
            className="button primary"
            type="button"
            onClick={handleExport}
          >
            Export...
          </button>
        </div>
      </div>
    </div>
  );
};

export const ExportDialog: React.FC<ExportDialogProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => (isOpen ? <ExportForm onClose={onClose} onSubmit={onSubmit} /> : null);
