import React, { useRef, useEffect, useState, useCallback } from 'react';
import { sounds } from '../../utils/soundEffects';
import confetti from 'canvas-confetti';

const SLICE_COLORS = [
  '#ffcc00', '#3b82f6', '#ec4899', '#f59e0b', '#8b5cf6',
  '#06b6d4', '#10b981', '#ef4444', '#6366f1', '#14b8a6',
  '#f97316', '#a855f7'
];

export default function RouletteWheel({
  items = [],
  isSpinning,
  setIsSpinning,
  onSpinEnd,
  targetWinnerIndex = null
}) {
  const canvasRef = useRef(null);
  const [currentAngle, setCurrentAngle] = useState(0);
  const animFrameRef = useRef(null);
  const lastTickSliceIndex = useRef(-1);
  const logoImgRef = useRef(null);

  // Preload custom cheese logo for wheel center
  useEffect(() => {
    const img = new Image();
    img.src = '/logo.png';
    img.onload = () => {
      logoImgRef.current = img;
    };
  }, []);

  // Total weight calculation
  const totalWeight = items.reduce((sum, item) => sum + (Number(item.weight) || 1), 0);

  // Draw the roulette wheel on canvas
  const drawWheel = useCallback((angle) => {
    const canvas = canvasRef.current;
    if (!canvas || items.length === 0) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = width / 2 - 24;

    ctx.clearRect(0, 0, width, height);

    // Outer Neon Glow Ring (Cheese Yellow)
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 6;
    ctx.shadowColor = 'rgba(255, 204, 0, 0.7)';
    ctx.shadowBlur = 20;
    ctx.stroke();
    ctx.restore();

    // Outer border ring
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    let startAngle = angle;

    // Draw each slice according to its weight
    items.forEach((item, index) => {
      const weight = Number(item.weight) || 1;
      const sliceAngle = (weight / totalWeight) * (Math.PI * 2);
      const endAngle = startAngle + sliceAngle;
      const color = SLICE_COLORS[index % SLICE_COLORS.length];

      // Slice background
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // Subtle border between slices
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Peg (outer pin) at slice division
      const pegX = centerX + (radius - 2) * Math.cos(startAngle);
      const pegY = centerY + (radius - 2) * Math.sin(startAngle);
      ctx.beginPath();
      ctx.arc(pegX, pegY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fill();

      // Slice Text Label
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#090d16'; // Dark contrast on vibrant slice
      ctx.font = 'bold 15px Pretendard, sans-serif';

      // Truncate text if too long
      const maxTextLength = 10;
      let label = item.name;
      if (label.length > maxTextLength) {
        label = label.slice(0, maxTextLength) + '..';
      }

      // Percentage or vote count text with candidate number prefix
      const pct = Math.round((weight / totalWeight) * 100);
      ctx.fillText(`[${index + 1}] ${label} (${pct}%)`, radius - 24, 0);
      ctx.restore();

      startAngle = endAngle;
    });

    // Center Hub with Cheese Logo
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, 38, 0, Math.PI * 2);
    const grad = ctx.createRadialGradient(centerX - 10, centerY - 10, 5, centerX, centerY, 38);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#1e293b');
    grad.addColorStop(1, '#090d16');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.strokeStyle = '#ffb703';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw uploaded logo.png if loaded, else fallback to text
    if (logoImgRef.current && logoImgRef.current.complete) {
      const logoSize = 42;
      ctx.drawImage(
        logoImgRef.current, 
        centerX - logoSize / 2, 
        centerY - logoSize / 2, 
        logoSize, 
        logoSize
      );
    } else {
      ctx.fillStyle = '#ffb703';
      ctx.font = 'bold 12px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CHEESE', centerX, centerY);
    }
    ctx.restore();

  }, [items, totalWeight]);

  // Redraw when items change or angle changes
  useEffect(() => {
    drawWheel(currentAngle);
  }, [currentAngle, drawWheel]);

  // Spin animation function
  const spin = () => {
    if (isSpinning || items.length === 0) return;
    setIsSpinning(true);
    sounds.playPop();

    const spinDuration = 5500; // 5.5 seconds
    const startTimestamp = performance.now();
    const initialAngle = currentAngle % (Math.PI * 2);
    
    // Choose random extra rotations (between 6 and 9 full turns)
    const extraTurns = Math.PI * 2 * (6 + Math.random() * 3);
    const targetAngle = initialAngle + extraTurns;

    let lastTickTime = 0;

    const animate = (now) => {
      const elapsed = now - startTimestamp;
      const progress = Math.min(elapsed / spinDuration, 1);

      // Ease-out cubic calculation
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const newAngle = initialAngle + (targetAngle - initialAngle) * easeOut;

      // Play tick sound when passing slices
      if (now - lastTickTime > 45) {
        sounds.playTick();
        lastTickTime = now;
      }

      setCurrentAngle(newAngle);
      drawWheel(newAngle);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        // Spin finished! Calculate winning slice
        // Pointer is at the top: angle 270 deg (1.5 * PI)
        setIsSpinning(false);
        const normalizedAngle = (newAngle % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
        const pointerAngle = (Math.PI * 1.5 - normalizedAngle + Math.PI * 2) % (Math.PI * 2);

        let accumulated = 0;
        let winnerIndex = 0;

        for (let i = 0; i < items.length; i++) {
          const sliceAngle = ((Number(items[i].weight) || 1) / totalWeight) * (Math.PI * 2);
          if (pointerAngle >= accumulated && pointerAngle < accumulated + sliceAngle) {
            winnerIndex = i;
            break;
          }
          accumulated += sliceAngle;
        }

        const winningItem = items[winnerIndex];
        sounds.playWin();
        confetti({
          particleCount: 140,
          spread: 90,
          origin: { y: 0.5 }
        });

        if (onSpinEnd) {
          onSpinEnd(winningItem);
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  // Expose spin trigger to parent through props or window
  useEffect(() => {
    window.__triggerRouletteSpin = spin;
    return () => {
      delete window.__triggerRouletteSpin;
    };
  });

  return (
    <div className="relative flex flex-col items-center justify-center p-4">
      {/* Top Pointer Needle (Indicator) */}
      <div className="absolute top-1 z-20 flex flex-col items-center drop-shadow-[0_4px_10px_rgba(0,0,0,0.9)]">
        <div className="w-0 h-0 border-l-[16px] border-l-transparent border-r-[16px] border-r-transparent border-t-[34px] border-t-red-500 filter drop-shadow-[0_2px_4px_rgba(239,68,68,0.8)]" />
        <div className="w-4 h-4 rounded-full bg-white border-2 border-red-500 -mt-8" />
      </div>

      {/* Main Roulette Canvas */}
      <div className="relative p-2 rounded-full bg-slate-900/60 backdrop-blur-md shadow-2xl border border-white/10">
        <canvas
          ref={canvasRef}
          width={500}
          height={500}
          className="w-[360px] h-[360px] sm:w-[460px] sm:h-[460px] max-w-full block"
        />
      </div>
    </div>
  );
}
