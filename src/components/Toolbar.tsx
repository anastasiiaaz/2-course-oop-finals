import React from "react";
import type { Tool } from "../tools/Tool";
import { Tooltip } from "./Tooltip";

interface ToolbarProps {
  tools: Tool[];
  activeTool: Tool;
  onSelectTool: (tool: Tool) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const iconSrc = (name: string) =>
  `${import.meta.env.BASE_URL}${name.toLowerCase()}.png`;

export const Toolbar: React.FC<ToolbarProps> = ({
  tools,
  activeTool,
  onSelectTool,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}) => {
  return (
    <div className="toolbar" role="toolbar" aria-label="Drawing tools">
      {tools.map((tool) => (
        <Tooltip key={tool.name} text={tool.name}>
          <button
            onClick={() => onSelectTool(tool)}
            className={activeTool.name === tool.name ? "active" : ""}
            aria-pressed={activeTool.name === tool.name}
            aria-label={tool.name}
            type="button"
          >
            <img src={iconSrc(tool.name)} alt={tool.name} />
          </button>
        </Tooltip>
      ))}

      <div className="toolbar-separator" aria-hidden />

      <Tooltip text="Undo (Ctrl+Z)">
        <button
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Undo"
          type="button"
        >
          <img src={iconSrc("undo")} alt="Undo" />
        </button>
      </Tooltip>

      <Tooltip text="Redo (Ctrl+Y)">
        <button
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Redo"
          type="button"
        >
          <img src={iconSrc("redo")} alt="Redo" />
        </button>
      </Tooltip>
    </div>
  );
};
