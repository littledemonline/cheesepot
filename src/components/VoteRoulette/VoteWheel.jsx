import React, { useRef, useEffect, useState, useCallback } from 'react';
import { sounds } from '../../utils/soundEffects';
import confetti from 'canvas-confetti';

const VOTE_SLICE_COLORS = [
  '#ff7a29', '#ff2d78', '#22e53e', '#29b6f6',
  '#a855f7', '#ffd000', '#ec4899', '#14b8a6',
  '#f59e0b', '#3b82f6', '#10b981', '#6366f1'
];

export default function VoteWheel({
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

  // 치즈 로고 프리로드
  useEffect(() => {
    const img = new Image();
    img.src = '/logo.png';
    img.onload = () => {
      logoImgRef.current = img;
    };
  }, []);

  // 각 후보의 유효 가중치 계산 (모두 0표일 땐 균등 1, 투표 시작 시 0표도 최소 0.2 슬롯 유지하여 역전 기회 제공)
  const totalRawVotes = items.reduce((sum, item) => sum + (Number(item.votes) || 0), 0);

  const getEffectiveWeight = (item) => {
    const votes = Number(item.votes) || 0;
    if (totalRawVotes === 0) return 1; // 아무도 투표 안했을 때는 균등
    return votes > 0 ? votes : 0.2; // 0표인 항목도 실낱같은 바늘 꽂힘 가능
  };

  const totalEffectiveWeight = items.reduce((sum, item) => sum + getEffectiveWeight(item), 0);

  // 캔버스에 룰렛 판 그리기
  const drawWheel = useCallback((angle) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = width / 2 - 25;

    ctx.clearRect(0, 0, width, height);

    // 항목이 0개일 때: 비어있는 대기 룰렛판 렌더링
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
        const spokeAngle = (i * 2 * Math.PI) / emptySlices;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(
          centerX + radius * Math.cos(spokeAngle),
          centerY + radius * Math.sin(spokeAngle)
        );
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // 외곽 핀
        const pinX = centerX + (radius - 2) * Math.cos(spokeAngle);
        const pinY = centerY + (radius - 2) * Math.sin(spokeAngle);
        ctx.beginPath();
        ctx.arc(pinX, pinY, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#f8fafc';
        ctx.fill();
      }

      // 중앙 대기 안내 문구
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fde047';
      ctx.font = '900 15px sans-serif';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 8;
      ctx.fillText('후보 항목 대기 중... 🗳️', centerX, centerY + 80);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 11px sans-serif';
      ctx.fillText('우측에서 후보를 등록하면 룰렛이 완성됩니다', centerX, centerY + 104);
      ctx.restore();

      // 중앙 원형 뱃지 (주제 표시)
      drawCenterBadge(ctx, centerX, centerY, topic);

      // 상단 지침 바늘
      drawPointer(ctx, centerX, centerY, radius);
      return;
    }

    // 외곽 치즈 옐로우 네온 글로우 링
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 8, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 6;
    ctx.shadowColor = 'rgba(255, 204, 0, 0.7)';
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.restore();

    // 외곽 베젤 링
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius + 3, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();

    // 부채꼴 슬라이스 그리기 (가중치 % 기반)
    let startAngle = angle;
    items.forEach((item, index) => {
      const weight = getEffectiveWeight(item);
      const sliceAngle = (weight / totalEffectiveWeight) * (Math.PI * 2);
      const endAngle = startAngle + sliceAngle;
      const color = VOTE_SLICE_COLORS[index % VOTE_SLICE_COLORS.length];

      // 슬라이스 배경
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      // 슬라이스 구분선
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 3;
      ctx.stroke();

      // 텍스트 & 점유율 % 렌더링
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(startAngle + sliceAngle / 2);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      // 텍스트 가독성 그림자
      ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 1;

      // 점유율 % 계산
      const percentStr = totalRawVotes > 0 
        ? `${(((Number(item.votes) || 0) / totalRawVotes) * 100).toFixed(1)}%` 
        : `${(100 / items.length).toFixed(1)}%`;

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';

      let displayName = item.name || `후보 ${index + 1}`;
      if (displayName.length > 9) {
        displayName = displayName.substring(0, 8) + '...';
      }

      ctx.fillText(`${index + 1}. ${displayName} (${percentStr})`, radius - 18, 0);
      ctx.restore();

      // 외곽 핀(Pin)
      const pinX = centerX + radius * Math.cos(startAngle);
      const pinY = centerY + radius * Math.sin(startAngle);
      ctx.beginPath();
      ctx.arc(pinX, pinY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#f8fafc';
      ctx.fill();

      startAngle = endAngle;
    });

    // 중앙 원형 뱃지 (주제 텍스트 렌더링)
    drawCenterBadge(ctx, centerX, centerY, topic);

    // 상단 지침 바늘
    drawPointer(ctx, centerX, centerY, radius);
  }, [items, totalEffectiveWeight, totalRawVotes, topic]);

  // 중앙 원형 뱃지 (스트리머 입력 주제 텍스트)
  const drawCenterBadge = (ctx, centerX, centerY, currentTopic) => {
    ctx.save();

    // 외부 그림자 & 베젤
    ctx.beginPath();
    ctx.arc(centerX, centerY, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#080c16';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 12;
    ctx.fill();

    // 골드 보더
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 4;
    ctx.stroke();

    // 내부 어두운 그라데이션
    const innerGrad = ctx.createRadialGradient(centerX, centerY, 5, centerX, centerY, 40);
    innerGrad.addColorStop(0, '#1a233a');
    innerGrad.addColorStop(1, '#060a14');
    ctx.beginPath();
    ctx.arc(centerX, centerY, 40, 0, Math.PI * 2);
    ctx.fillStyle = innerGrad;
    ctx.fill();

    // 중앙 텍스트 (스트리머 주제)
    const topicText = (currentTopic || '투표').trim();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 204, 0, 0.5)';
    ctx.shadowBlur = 8;
    ctx.fillStyle = '#ffcc00';

    if (topicText.length <= 4) {
      ctx.font = '900 15px sans-serif';
      ctx.fillText(topicText, centerX, centerY);
    } else if (topicText.length <= 8) {
      ctx.font = '900 12px sans-serif';
      ctx.fillText(topicText, centerX, centerY);
    } else {
      ctx.font = '900 11px sans-serif';
      ctx.fillText(topicText.substring(0, 7) + '..', centerX, centerY);
    }

    ctx.restore();
  };

  // 상단 바늘 그리기
  const drawPointer = (ctx, centerX, centerY, radius) => {
    ctx.save();
    const pointerSize = 22;
    const pointerY = centerY - radius + 2;

    ctx.beginPath();
    ctx.moveTo(centerX - pointerSize / 2, pointerY - pointerSize);
    ctx.lineTo(centerX + pointerSize / 2, pointerY - pointerSize);
    ctx.lineTo(centerX, pointerY + 6);
    ctx.closePath();

    ctx.fillStyle = '#ffcc00';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 8;
    ctx.fill();

    ctx.strokeStyle = '#080c16';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.restore();
  };

  // 초기 캔버스 렌더링 및 각도 변경 시 리드로우
  useEffect(() => {
    drawWheel(currentAngle);
  }, [currentAngle, drawWheel]);

  // 룰렛 스핀 애니메이션
  const spin = () => {
    if (isSpinning || items.length === 0) return;

    sounds.playSpin();
    setIsSpinning(true);

    const spinRotations = 6 + Math.random() * 4; // 6 ~ 10바퀴
    const randomStopOffset = Math.random() * Math.PI * 2;
    const targetAngle = currentAngle + spinRotations * Math.PI * 2 + randomStopOffset;

    const duration = 7500; // 7.5초
    const startTime = performance.now();
    const startAngle = currentAngle;

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // 감속 커브 (Cubic Ease Out)
      const easeOut = 1 - Math.pow(1 - progress, 3);
      const angle = startAngle + (targetAngle - startAngle) * easeOut;

      setCurrentAngle(angle);

      // 바늘 틱 효과음 (슬라이스를 지날 때마다 소리)
      const normalizedAngle = (Math.PI * 1.5 - (angle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      let cumulative = 0;
      let currentSlice = 0;
      for (let i = 0; i < items.length; i++) {
        const weight = getEffectiveWeight(items[i]);
        const sliceSize = (weight / totalEffectiveWeight) * (Math.PI * 2);
        cumulative += sliceSize;
        if (normalizedAngle <= cumulative) {
          currentSlice = i;
          break;
        }
      }

      if (currentSlice !== lastTickSliceIndex.current) {
        sounds.playClick();
        lastTickSliceIndex.current = currentSlice;
      }

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        // 스핀 종료
        setIsSpinning(false);
        const winner = items[currentSlice];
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
          className="btn-cheese px-10 py-3.5 rounded-2xl text-base font-black tracking-wide flex items-center gap-3 shadow-xl shadow-amber-500/30 transform hover:scale-105 active:scale-95 transition-all cursor-pointer disabled:opacity-40"
        >
          <span>{isSpinning ? '룰렛 회전 중...' : '투표 룰렛 돌리기!'}</span>
        </button>
      </div>
    </div>
  );
}
