import React, { useRef, useEffect, useState, useCallback } from 'react';
import { sounds } from '../../utils/soundEffects';
import confetti from 'canvas-confetti';

const SLICE_COLORS = [
  '#3b82f6', '#ec4899', '#10b981', '#f97316', '#8b5cf6',
  '#06b6d4', '#ef4444', '#6366f1', '#14b8a6', '#ffcc00',
  '#a855f7', '#84cc16', '#0ea5e9', '#f59e0b'
];

export default function ViewerWheel({
  items = [],
  isSpinning,
  setIsSpinning,
  onSpinEnd,
  topic = ''
}) {
  const canvasRef = useRef(null);
  const [currentAngle, setCurrentAngle] = useState(0);
  const animFrameRef = useRef(null);
  const lastTickSliceIndex = useRef(-1);
  const logoImgRef = useRef(null);

  // 치즈 로고 이미지 프리로드
  useEffect(() => {
    const img = new Image();
    img.src = '/logo.png';
    img.onload = () => {
      logoImgRef.current = img;
    };
  }, []);

  // 총 가중치 합산
  const totalWeight = items.reduce((sum, item) => sum + (Number(item.weight) || 1), 0);

  // 캔버스에 룰렛 판 그리기
  const drawWheel = useCallback((angle) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = width / 2 - 24;

    ctx.clearRect(0, 0, width, height);

    // 항목이 0개일 때: 비어있는 대기 돌림판 렌더링
    if (items.length === 0) {
      // 외곽 치즈 옐로우 네온 링
      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
      ctx.strokeStyle = '#ffcc00';
      ctx.lineWidth = 6;
      ctx.shadowColor = 'rgba(255, 204, 0, 0.7)';
      ctx.shadowBlur = 20;
      ctx.stroke();
      ctx.restore();

      // 외곽 베젤 링
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      // 돌림판 배경
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fillStyle = '#0d1322';
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 8개의 살(Spoke) 및 핀 렌더링
      const emptySlices = 8;
      for (let i = 0; i < emptySlices; i++) {
        const sliceAngle = (Math.PI * 2 / emptySlices) * i;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        const endX = centerX + radius * Math.cos(sliceAngle);
        const endY = centerY + radius * Math.sin(sliceAngle);
        ctx.lineTo(endX, endY);
        ctx.strokeStyle = 'rgba(255, 204, 0, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 외곽 핀
        const pegX = centerX + (radius - 2) * Math.cos(sliceAngle);
        const pegY = centerY + (radius - 2) * Math.sin(sliceAngle);
        ctx.beginPath();
        ctx.arc(pegX, pegY, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#94a3b8';
        ctx.shadowColor = '#000000';
        ctx.shadowBlur = 3;
        ctx.fill();
      }

      // 대기 안내 텍스트
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      ctx.fillStyle = '#ffcc00';
      ctx.font = 'bold 16px sans-serif';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 5;
      ctx.fillText('항목 접수 대기 중... 🧀', centerX, centerY + 80);

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('채팅으로 참여하거나 항목을 추가해보세요', centerX, centerY + 104);
      ctx.restore();

      // 중앙 원형 주제 뱃지
      ctx.beginPath();
      ctx.arc(centerX, centerY, 42, 0, Math.PI * 2);
      ctx.fillStyle = '#0a0e1a';
      ctx.fill();
      ctx.strokeStyle = '#ffcc00';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = 'rgba(255, 204, 0, 0.4)';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.shadowBlur = 0;

      const trimmedTopic = (topic || '').trim();
      if (trimmedTopic) {
        ctx.save();
        ctx.fillStyle = '#ffcc00';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = trimmedTopic.length <= 3 ? '900 18px sans-serif' : '900 13px sans-serif';
        ctx.fillText(trimmedTopic, centerX, centerY);
        ctx.restore();
      } else if (logoImgRef.current && logoImgRef.current.complete) {
        ctx.drawImage(logoImgRef.current, centerX - 24, centerY - 24, 48, 48);
      } else {
        ctx.fillStyle = '#ffcc00';
        ctx.font = 'bold 24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧀', centerX, centerY);
      }

      // 상단 당첨 인디케이터 바늘
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX - 16, 4);
      ctx.lineTo(centerX + 16, 4);
      ctx.lineTo(centerX, 32);
      ctx.closePath();
      ctx.fillStyle = '#ffcc00';
      ctx.shadowColor = 'rgba(255, 204, 0, 0.9)';
      ctx.shadowBlur = 12;
      ctx.fill();
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      return;
    }

    // 외곽 치즈 옐로우 네온 링
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 6;
    ctx.shadowColor = 'rgba(255, 204, 0, 0.7)';
    ctx.shadowBlur = 20;
    ctx.stroke();
    ctx.restore();

    // 외곽 베젤 링
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    let startAngle = angle;

    // 각 조각 렌더링
    items.forEach((item, index) => {
      const weight = Number(item.weight) || 1;
      const sliceAngle = (weight / totalWeight) * (Math.PI * 2);
      const endAngle = startAngle + sliceAngle;
      const color = SLICE_COLORS[index % SLICE_COLORS.length];

      // 조각 배경
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // 조각 간 구분선
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // 외곽 핀(Peg)
      const pegX = centerX + (radius - 2) * Math.cos(startAngle);
      const pegY = centerY + (radius - 2) * Math.sin(startAngle);
      ctx.beginPath();
      ctx.arc(pegX, pegY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 4;
      ctx.fill();

      // 조각 텍스트 라벨
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#000000';
      ctx.shadowBlur = 5;
      ctx.font = 'bold 15px sans-serif';

      let displayName = item.name || '';
      if (displayName.length > 11) {
        displayName = displayName.substring(0, 10) + '…';
      }
      ctx.fillText(displayName, radius - 20, 5);
      ctx.restore();

      startAngle = endAngle;
    });

    // 중앙 원형 주제 뱃지 (반지름 42px로 시원하게 확대)
    ctx.beginPath();
    ctx.arc(centerX, centerY, 42, 0, Math.PI * 2);
    ctx.fillStyle = '#0a0e1a';
    ctx.fill();
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = 'rgba(255, 204, 0, 0.4)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 주제 텍스트가 있으면 텍스트를 크게 렌더링, 없으면 치즈 로고 렌더링
    const trimmedTopic = (topic || '').trim();
    if (trimmedTopic) {
      ctx.save();
      ctx.fillStyle = '#ffcc00';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
      ctx.shadowBlur = 4;

      // 글자 수에 따른 폰트 크기 동적 조절
      if (trimmedTopic.length <= 3) {
        ctx.font = '900 18px sans-serif';
      } else if (trimmedTopic.length <= 5) {
        ctx.font = '900 14px sans-serif';
      } else {
        ctx.font = '900 12px sans-serif';
      }

      ctx.fillText(trimmedTopic, centerX, centerY);
      ctx.restore();
    } else if (logoImgRef.current && logoImgRef.current.complete) {
      ctx.drawImage(logoImgRef.current, centerX - 24, centerY - 24, 48, 48);
    } else {
      ctx.fillStyle = '#ffcc00';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🧀', centerX, centerY);
    }

    // 상단 당첨 가리키는 바늘 (치즈 옐로우 역삼각형 인디케이터)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(centerX - 16, 4);
    ctx.lineTo(centerX + 16, 4);
    ctx.lineTo(centerX, 32);
    ctx.closePath();
    ctx.fillStyle = '#ffcc00';
    ctx.shadowColor = 'rgba(255, 204, 0, 0.9)';
    ctx.shadowBlur = 12;
    ctx.fill();
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  }, [items, totalWeight, topic]);

  useEffect(() => {
    drawWheel(currentAngle);
  }, [currentAngle, drawWheel]);

  // 상단 바늘(12시 방향, angle = 3*PI/2)이 가리키는 슬라이스 인덱스 계산
  const getSliceIndexAtTop = useCallback((angle) => {
    if (items.length === 0 || totalWeight === 0) return 0;
    const topAngle = (Math.PI * 1.5) % (Math.PI * 2);
    let normalized = (topAngle - angle) % (Math.PI * 2);
    if (normalized < 0) normalized += Math.PI * 2;

    let accumulatedAngle = 0;
    for (let i = 0; i < items.length; i++) {
      const sliceAngle = ((Number(items[i].weight) || 1) / totalWeight) * (Math.PI * 2);
      if (normalized >= accumulatedAngle && normalized < accumulatedAngle + sliceAngle) {
        return i;
      }
      accumulatedAngle += sliceAngle;
    }
    return 0;
  }, [items, totalWeight]);

  // 룰렛 스핀 시작
  const spin = () => {
    if (isSpinning || items.length === 0) return;
    setIsSpinning(true);
    sounds.playSpin();

    // 5~8회전 + 랜덤 각도
    const minSpins = 5;
    const extraSpins = Math.random() * 3;
    const totalRotation = (minSpins + extraSpins) * Math.PI * 2 + Math.random() * Math.PI * 2;
    const startAngle = currentAngle;
    const duration = 5200; // 5.2초 스핀
    const startTime = performance.now();

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // easeOutCubic 완화 곡선
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const angle = startAngle + totalRotation * easeOut;
      setCurrentAngle(angle);

      // 틱(Tick) 효과음
      const currentSlice = getSliceIndexAtTop(angle);
      if (currentSlice !== lastTickSliceIndex.current) {
        sounds.playTick();
        lastTickSliceIndex.current = currentSlice;
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        setIsSpinning(false);
        const finalWinnerIndex = getSliceIndexAtTop(angle);
        const winner = items[finalWinnerIndex];

        sounds.playWin();
        confetti({
          particleCount: 160,
          spread: 80,
          origin: { y: 0.6 }
        });

        if (onSpinEnd) {
          onSpinEnd(winner);
        }
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center relative select-none">
      <div className="relative p-2">
        <canvas
          ref={canvasRef}
          width={470}
          height={470}
          className="max-w-full h-auto drop-shadow-2xl"
        />
      </div>

      <div className="mt-6 flex flex-col items-center gap-2">
        <button
          onClick={spin}
          disabled={isSpinning || items.length === 0}
          className={`px-10 py-3.5 rounded-2xl text-base font-black tracking-wide flex items-center gap-3 shadow-xl transition-all ${
            items.length === 0
              ? 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed shadow-none'
              : 'btn-cheese shadow-amber-500/30 transform hover:scale-105 active:scale-95 cursor-pointer'
          }`}
        >
          <span>
            {isSpinning
              ? '룰렛 회전 중...'
              : items.length === 0
              ? '항목을 먼저 등록해 주세요 🧀'
              : '시청자 룰렛 돌리기!'}
          </span>
        </button>
      </div>
    </div>
  );
}
