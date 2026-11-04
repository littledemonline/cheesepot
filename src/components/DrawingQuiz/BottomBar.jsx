import React, { useState, useEffect } from 'react';
import { 
  Pen, 
  Paintbrush, 
  Eraser, 
  PaintBucket, 
  Circle, 
  Triangle, 
  Star, 
  Square,
  RotateCcw, 
  RotateCw, 
  Trash2, 
  Plus
} from 'lucide-react';
import { sounds } from '../../utils/soundEffects';

const PRESET_PALETTES = {
  standard: {
    name: '기본 🎨',
    colors: ['#000000', '#ffffff', '#ef4444', '#f97316', '#eab308', '#00ffa3', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#78350f']
  },
  neon: {
    name: '네온 ⚡',
    colors: ['#00ff66', '#00ffff', '#ff007f', '#ffff00', '#ff00ff', '#7928ca', '#0070f3', '#50e3c2', '#f5a623', '#000000', '#ffffff', '#222222']
  },
  pastel: {
    name: '파스텔 🌸',
    colors: ['#ffb3ba', '#ffdfba', '#ffffba', '#baffc9', '#bae1ff', '#e8c5ff', '#ffd1dc', '#d4f0f0', '#8fc1b5', '#58857e', '#333333', '#ffffff']
  }
};

const DEFAULT_CUSTOM_COLORS = ['#000000', '#ffffff', '#ef4444', '#00ffa3', '#3b82f6', '#f59e0b', '#ec4899'];

export default function BottomBar({
  tool,
  setTool,
  brushType,
  setBrushType, // 'smooth' | 'pixel'
  color,
  setColor,
  opacity,
  setOpacity,
  lineWidth,
  setLineWidth,
  shapeType,
  setShapeType, // 'circle' | 'polygon_3' | 'polygon_4' | 'star_5'
  undo,
  redo,
  canUndo,
  canRedo,
  clearCanvas
}) {
  const [activePaletteKey, setActivePaletteKey] = useState('standard');
  const [customPalettes, setCustomPalettes] = useState(() => {
    try {
      const saved = localStorage.getItem('chzzk_custom_palette');
      return saved ? JSON.parse(saved) : DEFAULT_CUSTOM_COLORS;
    } catch {
      return DEFAULT_CUSTOM_COLORS;
    }
  });

  // Persist custom palette to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('chzzk_custom_palette', JSON.stringify(customPalettes));
    } catch (err) {
      console.warn('Could not save custom palette', err);
    }
  }, [customPalettes]);

  // Add current color to custom palette
  const addColorToCustom = () => {
    sounds.playPop();
    setCustomPalettes((prev) => {
      if (!prev.includes(color)) {
        return [...prev, color];
      }
      return prev;
    });
    setActivePaletteKey('custom');
  };

  // Delete color from custom palette
  const deleteColorFromCustom = (colorToDelete, e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    sounds.playPop();
    setCustomPalettes((prev) => {
      const filtered = prev.filter((c) => c !== colorToDelete);
      return filtered.length > 0 ? filtered : ['#000000'];
    });
  };

  const currentColors = activePaletteKey === 'custom' 
    ? (customPalettes.length > 0 ? customPalettes : DEFAULT_CUSTOM_COLORS)
    : PRESET_PALETTES[activePaletteKey].colors;

  return (
    <div className="glass-panel p-2 px-3 flex items-center justify-between gap-3 border-2 border-[#ffcc00]/50 bg-slate-950/95 shadow-xl select-none flex-nowrap min-w-0">
      {/* 1. Tools: Brush, Pixel Pencil, Fill, Eraser, Shapes */}
      <div className="flex items-center gap-1.5 pr-3 border-r border-white/10 flex-shrink-0">
        <button
          title="안티앨리어싱 부드러운 붓"
          onClick={() => {
            setTool('brush');
            setBrushType('smooth');
            sounds.playClick();
          }}
          className={`btn-icon w-8 h-8 ${tool === 'brush' && brushType === 'smooth' ? 'active' : ''}`}
        >
          <Paintbrush size={16} />
        </button>

        <button
          title="픽셀 레트로 연필 (계단 현상)"
          onClick={() => {
            setTool('brush');
            setBrushType('pixel');
            sounds.playClick();
          }}
          className={`btn-icon w-8 h-8 ${tool === 'brush' && brushType === 'pixel' ? 'active' : ''}`}
        >
          <Pen size={16} />
        </button>

        <button
          title="페인트 통 (채우기 - Flood Fill)"
          onClick={() => {
            setTool('fill');
            sounds.playClick();
          }}
          className={`btn-icon w-8 h-8 ${tool === 'fill' ? 'active' : ''}`}
        >
          <PaintBucket size={16} />
        </button>

        <button
          title="지우개"
          onClick={() => {
            setTool('eraser');
            sounds.playClick();
          }}
          className={`btn-icon w-8 h-8 ${tool === 'eraser' ? 'active' : ''}`}
        >
          <Eraser size={16} />
        </button>

        {/* Shapes */}
        <div className="flex items-center gap-1 pl-1.5 ml-1 border-l border-white/10">
          <button
            title="원형 / 타원"
            onClick={() => {
              setTool('shape');
              setShapeType('circle');
              sounds.playClick();
            }}
            className={`btn-icon w-8 h-8 ${tool === 'shape' && shapeType === 'circle' ? 'active' : ''}`}
          >
            <Circle size={15} />
          </button>
          <button
            title="다각형 (삼각형 / 사각형)"
            onClick={() => {
              setTool('shape');
              setShapeType(shapeType === 'polygon_3' ? 'polygon_4' : 'polygon_3');
              sounds.playClick();
            }}
            className={`btn-icon w-8 h-8 ${tool === 'shape' && shapeType.startsWith('polygon') ? 'active' : ''}`}
          >
            {shapeType === 'polygon_4' ? <Square size={15} /> : <Triangle size={15} />}
          </button>
          <button
            title="다각별 (5각별)"
            onClick={() => {
              setTool('shape');
              setShapeType('star_5');
              sounds.playClick();
            }}
            className={`btn-icon w-8 h-8 ${tool === 'shape' && shapeType === 'star_5' ? 'active' : ''}`}
          >
            <Star size={15} />
          </button>
        </div>
      </div>

      {/* 2. Stroke & Opacity Sliders */}
      <div className="flex items-center gap-3 pr-3 border-r border-white/10 flex-shrink-0">
        <div className="flex items-center gap-1.5" title="붓 두께 조절">
          <span className="text-[11px] text-slate-300 font-bold min-w-[30px] text-right">{lineWidth}px</span>
          <input
            type="range"
            min="1"
            max="60"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="w-16 accent-[#ffcc00] cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-1.5" title="투명도 조절">
          <span className="text-[11px] text-slate-300 font-bold min-w-[34px] text-right">{Math.round(opacity * 100)}%</span>
          <input
            type="range"
            min="0.05"
            max="1.0"
            step="0.05"
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-16 accent-[#ffcc00] cursor-pointer"
          />
        </div>
      </div>

      {/* 3. Palette, Custom Colors & Color Picker */}
      <div className="flex items-center gap-2 pr-3 border-r border-white/10 flex-shrink-0">
        {/* Preset Selector */}
        <select
          value={activePaletteKey}
          onChange={(e) => {
            setActivePaletteKey(e.target.value);
            sounds.playClick();
          }}
          className="bg-slate-900 border border-white/20 text-white rounded px-2 py-1 text-xs font-bold focus:outline-none focus:border-[#ffcc00] cursor-pointer flex-shrink-0"
        >
          <option value="standard">기본 🎨</option>
          <option value="neon">네온 ⚡</option>
          <option value="pastel">파스텔 🌸</option>
          <option value="custom">커스텀 ⭐</option>
        </select>

        {/* Color Swatches */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {currentColors.map((c, i) => (
            <div key={`${c}-${i}`} className="relative group flex-shrink-0">
              <button
                onClick={() => {
                  setColor(c);
                  if (tool === 'eraser') setTool('brush');
                  sounds.playClick();
                }}
                onContextMenu={(e) => {
                  if (activePaletteKey === 'custom') {
                    deleteColorFromCustom(c, e);
                  }
                }}
                style={{ 
                  backgroundColor: c,
                  width: '26px',
                  height: '26px'
                }}
                title={activePaletteKey === 'custom' ? `${c} (클릭: 선택 / 우클릭 또는 ✕: 삭제)` : c}
                className={`rounded-full border-2 flex-shrink-0 transition-transform ${
                  color === c && tool !== 'eraser'
                    ? 'border-white scale-125 shadow-md shadow-amber-400/50 ring-2 ring-[#ffcc00] z-10'
                    : 'border-white/30 hover:scale-115 hover:border-white'
                }`}
              />

              {/* Delete Badge for Custom Palette Colors */}
              {activePaletteKey === 'custom' && (
                <button
                  onClick={(e) => deleteColorFromCustom(c, e)}
                  title="이 색상 삭제"
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-600 hover:bg-red-500 text-white rounded-full text-[9px] font-black leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md z-20"
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Prominent Free Color Picker Button (무지개 자유 색상 선택기) */}
        <label 
          title="자유 색상 선택 (클릭하여 컬러 스펙트럼 열기)" 
          className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/20 bg-slate-900 hover:border-[#ffcc00] hover:bg-slate-800 cursor-pointer text-xs font-bold text-slate-200 transition-all shadow-sm flex-shrink-0"
        >
          <div 
            className="w-4 h-4 rounded-full border border-white/60 shadow-sm flex-shrink-0"
            style={{ background: 'conic-gradient(from 90deg, #ff0000, #ff8800, #ffff00, #00ff00, #00ffff, #0000ff, #ff00ff, #ff0000)' }}
          />
          <span className="text-[11px] text-white font-bold">자유 색상</span>
          <div 
            className="w-4 h-4 rounded border border-white/50 flex-shrink-0 shadow-inner"
            style={{ backgroundColor: color }}
          />
          <input
            type="color"
            value={color}
            onChange={(e) => {
              setColor(e.target.value);
              if (tool === 'eraser') setTool('brush');
            }}
            style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
          />
        </label>

        {/* Add Color to Custom Palette Button */}
        <button
          onClick={addColorToCustom}
          title="현재 선택된 색상을 커스텀 팔레트에 추가 (+)"
          className="btn-icon w-7 h-7 flex-shrink-0 hover:text-[#ffcc00] hover:border-[#ffcc00]"
        >
          <Plus size={15} />
        </button>

        {/* Delete Selected Color from Custom Palette Button (Only in Custom mode) */}
        {activePaletteKey === 'custom' && (
          <button
            onClick={() => deleteColorFromCustom(color)}
            title="현재 선택된 색상을 커스텀 팔레트에서 삭제 (-)"
            className="btn-icon w-7 h-7 flex-shrink-0 text-red-400 hover:text-red-300 hover:border-red-400"
          >
            <Trash2 size={13} />
          </button>
        )}
      </div>

      {/* 4. 되돌리기 (Undo, Ctrl+Z) / 다시실행 (Redo, Ctrl+Y) / 지우기 */}
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          title="되돌리기 (Ctrl + Z)"
          disabled={!canUndo}
          onClick={undo}
          className="btn-secondary px-2.5 py-1 text-xs font-bold flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed hover:text-[#ffcc00]"
        >
          <RotateCcw size={14} />
          <span>되돌리기</span>
          <span className="text-[9px] text-slate-400 font-normal">^Z</span>
        </button>

        <button
          title="다시실행 (Ctrl + Y)"
          disabled={!canRedo}
          onClick={redo}
          className="btn-secondary px-2.5 py-1 text-xs font-bold flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed hover:text-[#ffcc00]"
        >
          <RotateCw size={14} />
          <span>다시실행</span>
          <span className="text-[9px] text-slate-400 font-normal">^Y</span>
        </button>

        <button
          title="캔버스 전체 지우기"
          onClick={clearCanvas}
          className="btn-icon w-8 h-8 flex-shrink-0 hover:text-red-400 hover:border-red-400"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}
