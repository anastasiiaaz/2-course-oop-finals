import React, { useRef, useEffect } from "react";
import { RasterImage } from "../core/RasterImage";
import { Renderer } from "../core/Renderer";
import type { Selection } from "../core/Selection";
import { clampScale } from "../core/Zoom";
import type { Tool, DrawingOptions } from "../tools/Tool";

interface CanvasViewProps {
  image: RasterImage;
  tool: Tool;
  options: DrawingOptions;
  selection: Selection;
  scale: number;
  onScaleChange: (update: (scale: number) => number) => void;
  onImageChange: () => void;
  onCommit: () => void;
  version: number;
}

export const CanvasView: React.FC<CanvasViewProps> = ({
  image,
  tool,
  options,
  selection,
  scale,
  onScaleChange,
  onImageChange,
  onCommit,
  version,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    if (canvasRef.current) {
      rendererRef.current = new Renderer(canvasRef.current);
    }
  }, []);

  useEffect(() => {
    rendererRef.current?.render(image, selection);
  }, [image, image.width, image.height, selection, version]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const factor = e.deltaY > 0 ? 0.9 : 1.1;
      onScaleChange((s) => clampScale(s * factor));
    };
    container.addEventListener("wheel", onWheel, { passive: false });
    return () => container.removeEventListener("wheel", onWheel);
  }, [onScaleChange]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const fits =
      image.width * scale <= container.clientWidth &&
      image.height * scale <= container.clientHeight;
    if (fits) {
      container.scrollTop = 0;
      container.scrollLeft = 0;
    }
  }, [image.width, image.height, scale]);

  const getImageCoordinates = (e: React.MouseEvent) => {
    if (!canvasRef.current) return { x: 0, y: 0 };
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: Math.floor((e.clientX - rect.left) / scale),
      y: Math.floor((e.clientY - rect.top) / scale),
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const { x, y } = getImageCoordinates(e);
    isDrawingRef.current = true;
    tool.onMouseDown(image, x, y, options);
    onImageChange();
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawingRef.current) return;
    const { x, y } = getImageCoordinates(e);
    tool.onMouseMove(image, x, y, options);
    onImageChange();
  };

  const finishStroke = (e: React.MouseEvent) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const { x, y } = getImageCoordinates(e);
    tool.onMouseUp(image, x, y, options);
    onImageChange();
    onCommit();
  };

  return (
    <div ref={containerRef} className="editor-canvas-wrapper">
      <div
        className="editor-canvas-area"
        style={{
          minWidth: `${Math.max(image.width * scale + 40, 100)}px`,
          minHeight: `${Math.max(image.height * scale + 40, 100)}px`,
        }}
      >
        <canvas
          ref={canvasRef}
          className="editor-canvas"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={finishStroke}
          onMouseLeave={finishStroke}
          style={{
            transform: `scale(${scale})`,
            transformOrigin: "center",
            imageRendering: "pixelated",
          }}
        />
      </div>
    </div>
  );
};
