import React from "react";
import { hexToRgb, rgbToHex } from "../core/Color";
import type { RGB } from "../core/Color";

interface ColorPickerProps {
  label: string;
  color: RGB;
  onChange: (color: RGB) => void;
}

export const ColorPicker: React.FC<ColorPickerProps> = ({
  label,
  color,
  onChange,
}) => (
  <label className="color-picker-item">
    <span>{label}</span>
    <input
      type="color"
      value={rgbToHex(color)}
      onChange={(e) => onChange(hexToRgb(e.target.value))}
    />
  </label>
);
