import React, { useRef, useState, useEffect, useCallback } from 'react';
import { floodFill } from '../../utils/floodFill';
import { drawCircle, drawPolygon, drawStar } from '../../utils/shapeDrawer';
import { sounds } from '../../utils/soundEffects';

export default function CanvasBoard({
  tool,
  brushType,
  color,
  opacity,
  lineWidth,
  shapeType,
  setCanUndo,
  setCanRedo,
  onRegisterHistoryActions,
  isQuizActive
}) {
  const canvasRef = useRef(null);
  const tempCanvasRef = useRef(null);
  const containerRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const startPosRef = useRef({ x: 0, y: 0 });

  // Sync canUndo and canRedo to parent via effect
  useEffect(() => {
    if (setCanUndo) setCanUndo(historyIndex > 0);
    if (setCanRedo) setCanRedo(historyIndex < history.length - 1 && history.length > 0);
  }, [historyIndex, history.length, setCanUndo, setCanRedo]);

  // Initialize canvas with clean white background or restore saved drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    try {
      const savedDrawing = sessionStorage.getItem('cheesepot_canvas_image');
      if (savedDrawing) {
        const img = new Image();
        img.onload = () => {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0);
          setHistory([savedDrawing]);
          setHistoryIndex(0);
        };
        img.src = savedDrawing;
        return;
      }
    } catch (e) {
      console.error('Failed to load canvas image', e);
    }
    
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    const initialData = canvas.toDataURL();
    setHistory([initialData]);
    setHistoryIndex(0);
  }, []);

  const MAX_HISTORY = 30;

  const saveState = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();

    try {
      sessionStorage.setItem('cheesepot_canvas_image', dataUrl);
    } catch (e) {}

    setHistory((prev) => {
      let next = prev.slice(0, historyIndex + 1);
      next.push(dataUrl);
      // Limit history to MAX_HISTORY + 1 states (initial state + 30 action states)
      if (next.length > MAX_HISTORY + 1) {
        next = next.slice(next.length - (MAX_HISTORY + 1));
      }
      return next;
    });
    setHistoryIndex((prev) => {
      const nextIndex = prev + 1;
      return nextIndex > MAX_HISTORY ? MAX_HISTORY : nextIndex;
    });
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex <= 0) return;
    sounds.playClick();
    const prevIndex = historyIndex - 1;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = new Image();
    img.src = history[prevIndex];
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setHistoryIndex(prevIndex);
    };
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    sounds.playClick();
    const nextIndex = historyIndex + 1;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = new Image();
    img.src = history[nextIndex];
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      setHistoryIndex(nextIndex);
    };
  }, [history, historyIndex]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    sounds.playPop();
    try {
      sessionStorage.removeItem('cheesepot_canvas_image');
    } catch (e) {}
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    saveState();
  }, [saveState]);

  // Register undo/redo/clear triggers to parent
  useEffect(() => {
    if (onRegisterHistoryActions) {
      onRegisterHistoryActions({ undo, redo, clearCanvas });
    }
  }, [onRegisterHistoryActions, undo, redo, clearCanvas]);

  const getCoordinates = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clientX = e.touches && e.touches.length > 0 ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches && e.touches.length > 0 ? e.touches[0].clientY : e.clientY;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e) => {
    const canvas = canvasRef.current;
    const tempCanvas = tempCanvasRef.current;
    if (!canvas) return;
    const { x, y } = getCoordinates(e);

    // Flood Fill tool
    if (tool === 'fill') {
      sounds.playPop();
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      floodFill(ctx, x, y, color, opacity);
      saveState();
      return;
    }

    setIsDrawing(true);
    startPosRef.current = { x, y };

    // 1. Eraser Mode (Directly erases on main canvas with pure white)
    if (tool === 'eraser') {
      const mainCtx = canvas.getContext('2d', { willReadFrequently: true });
      const eraserSize = lineWidth * 2.5;
      mainCtx.save();
      mainCtx.fillStyle = '#ffffff';
      mainCtx.strokeStyle = '#ffffff';
      mainCtx.lineWidth = eraserSize;
      mainCtx.lineCap = 'round';
      mainCtx.lineJoin = 'round';
      
      // Paint initial dot for instant click erase
      mainCtx.beginPath();
      mainCtx.arc(x, y, eraserSize / 2, 0, Math.PI * 2);
      mainCtx.fill();
      
      mainCtx.beginPath();
      mainCtx.moveTo(x, y);
      mainCtx.restore();
      return;
    }

    // 2. Brush & Shapes: Use scratch tempCanvas so opacity is uniform during the stroke
    if (!tempCanvas) return;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);

    if (tool === 'shape') {
      return;
    }

    // Brush Tool: draw initial dot immediately for click painting!
    tempCtx.strokeStyle = color;
    tempCtx.fillStyle = color;
    tempCtx.lineWidth = lineWidth;

    if (brushType === 'pixel') {
      tempCtx.imageSmoothingEnabled = false;
      tempCtx.lineCap = 'square';
      tempCtx.lineJoin = 'miter';
      tempCtx.fillRect(
        Math.round(x - lineWidth / 2),
        Math.round(y - lineWidth / 2),
        lineWidth,
        lineWidth
      );
    } else {
      tempCtx.imageSmoothingEnabled = true;
      tempCtx.lineCap = 'round';
      tempCtx.lineJoin = 'round';
      tempCtx.beginPath();
      tempCtx.arc(x, y, lineWidth / 2, 0, Math.PI * 2);
      tempCtx.fill();
    }

    tempCtx.beginPath();
    tempCtx.moveTo(x, y);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const tempCanvas = tempCanvasRef.current;
    if (!canvas) return;
    const { x, y } = getCoordinates(e);

    // Eraser on main canvas
    if (tool === 'eraser') {
      const mainCtx = canvas.getContext('2d', { willReadFrequently: true });
      mainCtx.save();
      mainCtx.strokeStyle = '#ffffff';
      mainCtx.lineWidth = lineWidth * 2.5;
      mainCtx.lineCap = 'round';
      mainCtx.lineJoin = 'round';
      mainCtx.lineTo(x, y);
      mainCtx.stroke();
      mainCtx.restore();
      return;
    }

    if (!tempCanvas) return;
    const tempCtx = tempCanvas.getContext('2d');

    if (tool === 'shape') {
      tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
      tempCtx.strokeStyle = color;
      tempCtx.lineWidth = lineWidth;
      tempCtx.lineCap = 'round';
      tempCtx.lineJoin = 'round';

      if (shapeType === 'circle') {
        drawCircle(tempCtx, startPosRef.current.x, startPosRef.current.y, x, y, false);
      } else if (shapeType === 'polygon_3') {
        drawPolygon(tempCtx, startPosRef.current.x, startPosRef.current.y, x, y, 3, false);
      } else if (shapeType === 'polygon_4') {
        drawPolygon(tempCtx, startPosRef.current.x, startPosRef.current.y, x, y, 4, false);
      } else if (shapeType === 'star_5') {
        drawStar(tempCtx, startPosRef.current.x, startPosRef.current.y, x, y, 5, false);
      }
      return;
    }

    // Brush Stroke: drawn at 1.0 opacity on tempCanvas so repeated segments never darken!
    tempCtx.lineTo(x, y);
    tempCtx.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);

    const canvas = canvasRef.current;
    const tempCanvas = tempCanvasRef.current;
    if (!canvas) return;

    if (tool === 'eraser') {
      const mainCtx = canvas.getContext('2d', { willReadFrequently: true });
      mainCtx.closePath();
      saveState();
      return;
    }

    if (tempCanvas) {
      const mainCtx = canvas.getContext('2d', { willReadFrequently: true });
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.closePath();

      // Stamp active stroke onto main canvas with the chosen opacity
      mainCtx.save();
      mainCtx.globalAlpha = opacity;
      mainCtx.drawImage(tempCanvas, 0, 0);
      mainCtx.restore();

      // Clear tempCanvas for subsequent strokes
      tempCtx.clearRect(0, 0, tempCanvas.width, tempCanvas.height);
    }

    saveState();
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full h-full min-h-0 min-w-0 flex items-center justify-center rounded-xl overflow-hidden border-2 border-white/20 shadow-2xl bg-[#ffffff] select-none cursor-crosshair"
    >
      <div
        className="relative flex items-center justify-center"
        style={{
          maxWidth: '100%',
          maxHeight: '100%',
          width: 'auto',
          height: 'auto',
          aspectRatio: '1400 / 850'
        }}
      >
        <canvas
          ref={canvasRef}
          width={1400}
          height={850}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            display: 'block'
          }}
          className="touch-none shadow-xl rounded-lg"
        />
        {/* Overlay scratch canvas with CSS opacity for live preview without segment overlap */}
        <canvas
          ref={tempCanvasRef}
          width={1400}
          height={850}
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            display: 'block',
            opacity: tool === 'eraser' ? 1.0 : opacity
          }}
          className="touch-none rounded-lg"
        />
      </div>

      {/* Subtle Status Watermark (non-blocking) */}
      {!isQuizActive && (
        <div className="absolute top-3 right-3 bg-slate-900/80 backdrop-blur-sm border border-white/10 px-3 py-1 rounded-lg text-xs font-bold text-amber-400 pointer-events-none select-none z-10 flex items-center gap-1.5 shadow-md">
          <span>🎨 연습 드로잉 모드 (게임 시작 대기 중)</span>
        </div>
      )}
    </div>
  );
}
