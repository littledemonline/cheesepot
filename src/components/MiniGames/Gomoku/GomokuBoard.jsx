import React, { useState } from 'react';
import { BOARD_SIZE, toCoordString, checkRenjuForbidden } from './renjuRules';

// 5개 화점 좌표 (3,3 / 3,11 / 7,7 천원 / 11,3 / 11,11)
const STAR_POINTS = [
  { x: 3, y: 3 },
  { x: 11, y: 3 },
  { x: 7, y: 7 },
  { x: 3, y: 11 },
  { x: 11, y: 11 }
];

export default function GomokuBoard({
  board = [],
  onCellClick,
  disabled = false,
  streamerColor = 'black',
  isStreamerTurn = false,
  lastMove = null,
  winningLine = [],
  voteStats = {}, // { 'H8': 5, 'G7': 2 }
  showMoveNumbers = false,
  moveHistory = []
}) {
  const [hoverCoord, setHoverCoord] = useState(null);

  // 셀 간격 및 패딩 설정 (600x600 캔버스 크기)
  const CELL_SIZE = 38;
  const PADDING = 38; // 외곽 좌표 축 여백
  const BOARD_DIMENSION = PADDING * 2 + CELL_SIZE * (BOARD_SIZE - 1); // 38*2 + 38*14 = 76 + 532 = 608px

  // 총 시청자 투표수 계산
  const totalVotes = Object.values(voteStats).reduce((sum, v) => sum + (Number(v) || 0), 0);

  // 최고 득표 좌표 찾기
  let topVoteCoord = null;
  let maxVoteCount = 0;
  Object.entries(voteStats).forEach(([coord, count]) => {
    if (count > maxVoteCount) {
      maxVoteCount = count;
      topVoteCoord = coord;
    }
  });

  // 착수 수순 매핑 (좌표 -> 수순 번호)
  const moveNumberMap = {};
  if (showMoveNumbers && Array.isArray(moveHistory)) {
    moveHistory.forEach((m, idx) => {
      moveNumberMap[`${m.x}_${m.y}`] = idx + 1;
    });
  }

  // 스트리머가 흑돌일 때 호버한 자리가 금수인지 확인
  let hoverForbidden = null;
  if (isStreamerTurn && streamerColor === 'black' && hoverCoord && board[hoverCoord.y]?.[hoverCoord.x] === null) {
    const forbiddenCheck = checkRenjuForbidden(board, hoverCoord.x, hoverCoord.y);
    if (forbiddenCheck.isForbidden && forbiddenCheck.reason !== 'occupied') {
      hoverForbidden = forbiddenCheck.reason;
    }
  }

  const handleCellClick = (x, y) => {
    if (disabled || !isStreamerTurn) return;
    if (board[y][x] !== null) return;

    // 흑돌 렌주룰 금수 착수 방지
    if (streamerColor === 'black') {
      const fb = checkRenjuForbidden(board, x, y);
      if (fb.isForbidden && fb.reason !== 'occupied') {
        alert(`🚫 렌주룰 금수 위치입니다! (${fb.reason})\n흑돌은 3-3, 4-4, 장목(6목 이상) 자리에 둘 수 없습니다.`);
        return;
      }
    }

    if (onCellClick) {
      onCellClick(x, y);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center select-none relative">
      
      {/* 바둑판 본체 (SVG 벡터 렌더링) */}
      <div 
        style={{
          width: `${BOARD_DIMENSION}px`,
          height: `${BOARD_DIMENSION}px`,
          backgroundColor: '#c89b65',
          backgroundImage: 'radial-gradient(circle at 50% 50%, #deb887 0%, #c4965c 75%, #a67c48 100%)',
          boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.7), inset 0 2px 4px rgba(255, 255, 255, 0.3), inset 0 -3px 6px rgba(0, 0, 0, 0.4)',
          border: '4px solid #5c3e1e',
          borderRadius: '16px'
        }}
        className="relative overflow-visible cursor-pointer"
      >
        <svg
          width={BOARD_DIMENSION}
          height={BOARD_DIMENSION}
          className="w-full h-full"
        >
          {/* 1. 상단 X축 알파벳 좌표 (A ~ O) */}
          {Array.from({ length: BOARD_SIZE }).map((_, col) => {
            const letter = String.fromCharCode(65 + col);
            const x = PADDING + col * CELL_SIZE;
            return (
              <text
                key={`top-axis-${col}`}
                x={x}
                y={PADDING - 14}
                textAnchor="middle"
                fontSize="12"
                fontWeight="900"
                fill="#4a3118"
                className="font-mono"
              >
                {letter}
              </text>
            );
          })}

          {/* 2. 좌측 Y축 숫자 좌표 (1 ~ 15) */}
          {Array.from({ length: BOARD_SIZE }).map((_, row) => {
            const number = row + 1;
            const y = PADDING + row * CELL_SIZE + 4;
            return (
              <text
                key={`left-axis-${row}`}
                x={PADDING - 16}
                y={y}
                textAnchor="middle"
                fontSize="12"
                fontWeight="900"
                fill="#4a3118"
                className="font-mono"
              >
                {number}
              </text>
            );
          })}

          {/* 3. 15x15 오목 격자선 */}
          {/* 가로선 15줄 */}
          {Array.from({ length: BOARD_SIZE }).map((_, row) => {
            const y = PADDING + row * CELL_SIZE;
            const x1 = PADDING;
            const x2 = PADDING + (BOARD_SIZE - 1) * CELL_SIZE;
            const isBorder = row === 0 || row === BOARD_SIZE - 1;
            return (
              <line
                key={`h-line-${row}`}
                x1={x1}
                y1={y}
                x2={x2}
                y2={y}
                stroke="#4a3118"
                strokeWidth={isBorder ? 2 : 1}
              />
            );
          })}

          {/* 세로선 15줄 */}
          {Array.from({ length: BOARD_SIZE }).map((_, col) => {
            const x = PADDING + col * CELL_SIZE;
            const y1 = PADDING;
            const y2 = PADDING + (BOARD_SIZE - 1) * CELL_SIZE;
            const isBorder = col === 0 || col === BOARD_SIZE - 1;
            return (
              <line
                key={`v-line-${col}`}
                x1={x}
                y1={y1}
                x2={x}
                y2={y2}
                stroke="#4a3118"
                strokeWidth={isBorder ? 2 : 1}
              />
            );
          })}

          {/* 4. 5개 화점 (별점 Star Points) */}
          {STAR_POINTS.map((sp, idx) => {
            const cx = PADDING + sp.x * CELL_SIZE;
            const cy = PADDING + sp.y * CELL_SIZE;
            return (
              <circle
                key={`star-${idx}`}
                cx={cx}
                cy={cy}
                r={3.5}
                fill="#3a2512"
              />
            );
          })}

          {/* 5. 시청자 실시간 투표율(%) 시각화 링 & 뱃지 */}
          {Object.entries(voteStats).map(([coordStr, votes]) => {
            if (votes <= 0) return null;
            const col = coordStr.charCodeAt(0) - 65;
            const row = parseInt(coordStr.substring(1), 10) - 1;
            if (col < 0 || col >= BOARD_SIZE || row < 0 || row >= BOARD_SIZE) return null;
            if (board[row]?.[col] !== null) return null; // 이미 돌이 놓인 곳 제외

            const cx = PADDING + col * CELL_SIZE;
            const cy = PADDING + row * CELL_SIZE;
            const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
            const isTop = coordStr === topVoteCoord && totalVotes > 0;

            return (
              <g key={`vote-${coordStr}`} className="pointer-events-none animate-pulse">
                {/* 투표 히트맵 오라 링 */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isTop ? 18 : 15}
                  fill={isTop ? 'rgba(255, 204, 0, 0.35)' : 'rgba(56, 189, 248, 0.25)'}
                  stroke={isTop ? '#ffcc00' : '#38bdf8'}
                  strokeWidth={isTop ? 2.5 : 1.5}
                  strokeDasharray={isTop ? 'none' : '3 2'}
                />
                {/* 투표율 텍스트 뱃지 */}
                <rect
                  x={cx - 18}
                  y={cy - 22}
                  width={36}
                  height={14}
                  rx={7}
                  fill="#0a0e1a"
                  stroke={isTop ? '#ffcc00' : '#38bdf8'}
                  strokeWidth={1}
                />
                <text
                  x={cx}
                  y={cy - 12}
                  textAnchor="middle"
                  fontSize="9"
                  fontWeight="900"
                  fill={isTop ? '#ffcc00' : '#ffffff'}
                  className="font-mono"
                >
                  {pct}%
                </text>
              </g>
            );
          })}

          {/* 6. 착수된 흑돌 / 백돌 렌더링 */}
          {board.map((rowArr, row) =>
            rowArr.map((cell, col) => {
              if (cell === null) return null;
              const cx = PADDING + col * CELL_SIZE;
              const cy = PADDING + row * CELL_SIZE;
              const isLast = lastMove && lastMove.x === col && lastMove.y === row;
              const isWinStone = winningLine.some(p => p.x === col && p.y === row);
              const moveNum = moveNumberMap[`${col}_${row}`];

              return (
                <g key={`stone-${col}-${row}`}>
                  {/* 입체 바닥 그림자 */}
                  <ellipse
                    cx={cx + 2}
                    cy={cy + 3}
                    rx={14}
                    ry={13}
                    fill="rgba(0, 0, 0, 0.4)"
                  />

                  {/* 흑돌 (Black Stone) */}
                  {cell === 'black' ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={15}
                      fill="url(#blackStoneGrad)"
                      stroke={isWinStone ? '#ffcc00' : '#1e293b'}
                      strokeWidth={isWinStone ? 3 : 1}
                    />
                  ) : (
                    /* 백돌 (White Stone) */
                    <circle
                      cx={cx}
                      cy={cy}
                      r={15}
                      fill="url(#whiteStoneGrad)"
                      stroke={isWinStone ? '#ffcc00' : '#cbd5e1'}
                      strokeWidth={isWinStone ? 3 : 1}
                    />
                  )}

                  {/* 마지막 착수점 하이라이트 마커 (작은 점) */}
                  {isLast && !showMoveNumbers && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={4}
                      fill={cell === 'black' ? '#ffcc00' : '#f43f5e'}
                    />
                  )}

                  {/* 수순 번호 표시 */}
                  {showMoveNumbers && moveNum && (
                    <text
                      x={cx}
                      y={cy + 4}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="900"
                      fill={cell === 'black' ? '#ffffff' : '#080c16'}
                      className="font-mono pointer-events-none"
                    >
                      {moveNum}
                    </text>
                  )}
                </g>
              );
            })
          )}

          {/* 7. 5목 승리 라인 강조 연결선 */}
          {winningLine.length >= 2 && (
            <line
              x1={PADDING + winningLine[0].x * CELL_SIZE}
              y1={PADDING + winningLine[0].y * CELL_SIZE}
              x2={PADDING + winningLine[winningLine.length - 1].x * CELL_SIZE}
              y2={PADDING + winningLine[winningLine.length - 1].y * CELL_SIZE}
              stroke="#ffcc00"
              strokeWidth={5}
              strokeLinecap="round"
              className="drop-shadow-[0_0_8px_rgba(255,204,0,0.8)]"
            />
          )}

          {/* 8. 스트리머 호버 가이드 (착수 미리보기 or 금수 표시) */}
          {hoverCoord && isStreamerTurn && board[hoverCoord.y]?.[hoverCoord.x] === null && (
            <g className="pointer-events-none">
              {hoverForbidden ? (
                /* 금수 위치 경고 (빨간 X) */
                <g>
                  <circle
                    cx={PADDING + hoverCoord.x * CELL_SIZE}
                    cy={PADDING + hoverCoord.y * CELL_SIZE}
                    r={14}
                    fill="rgba(239, 68, 68, 0.25)"
                    stroke="#ef4444"
                    strokeWidth={2}
                  />
                  <line
                    x1={PADDING + hoverCoord.x * CELL_SIZE - 7}
                    y1={PADDING + hoverCoord.y * CELL_SIZE - 7}
                    x2={PADDING + hoverCoord.x * CELL_SIZE + 7}
                    y2={PADDING + hoverCoord.y * CELL_SIZE + 7}
                    stroke="#ef4444"
                    strokeWidth={2.5}
                  />
                  <line
                    x1={PADDING + hoverCoord.x * CELL_SIZE + 7}
                    y1={PADDING + hoverCoord.y * CELL_SIZE - 7}
                    x2={PADDING + hoverCoord.x * CELL_SIZE - 7}
                    y2={PADDING + hoverCoord.y * CELL_SIZE + 7}
                    stroke="#ef4444"
                    strokeWidth={2.5}
                  />
                </g>
              ) : (
                /* 착수 가능 미리보기 반투명 돌 */
                <circle
                  cx={PADDING + hoverCoord.x * CELL_SIZE}
                  cy={PADDING + hoverCoord.y * CELL_SIZE}
                  r={15}
                  fill={streamerColor === 'black' ? 'rgba(0, 0, 0, 0.55)' : 'rgba(255, 255, 255, 0.65)'}
                  stroke="#ffcc00"
                  strokeWidth={2}
                  strokeDasharray="3 2"
                />
              )}
            </g>
          )}

          {/* 9. 클릭 감지용 투명 오버레이 그리드 (225개 셀) */}
          {Array.from({ length: BOARD_SIZE }).map((_, row) =>
            Array.from({ length: BOARD_SIZE }).map((__, col) => {
              const x = PADDING + col * CELL_SIZE - CELL_SIZE / 2;
              const y = PADDING + row * CELL_SIZE - CELL_SIZE / 2;

              return (
                <rect
                  key={`hitbox-${col}-${row}`}
                  x={x}
                  y={y}
                  width={CELL_SIZE}
                  height={CELL_SIZE}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverCoord({ x: col, y: row })}
                  onMouseLeave={() => setHoverCoord(null)}
                  onClick={() => handleCellClick(col, row)}
                />
              );
            })
          )}

          {/* 돌 3D 입체 그라데이션 정의 */}
          <defs>
            {/* 흑돌 그라데이션 */}
            <radialGradient id="blackStoneGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="40%" stopColor="#1e293b" />
              <stop offset="90%" stopColor="#090d16" />
              <stop offset="100%" stopColor="#020617" />
            </radialGradient>

            {/* 백돌 그라데이션 */}
            <radialGradient id="whiteStoneGrad" cx="30%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="45%" stopColor="#f8fafc" />
              <stop offset="85%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </radialGradient>
          </defs>
        </svg>

        {/* 렌주룰 금수 툴팁 안내 (마우스 호버 시) */}
        {hoverForbidden && hoverCoord && (
          <div 
            style={{
              position: 'absolute',
              left: `${PADDING + hoverCoord.x * CELL_SIZE}px`,
              top: `${PADDING + hoverCoord.y * CELL_SIZE - 32}px`,
              transform: 'translateX(-50%)',
              zIndex: 30
            }}
            className="px-2 py-0.5 rounded-md bg-rose-950/90 border border-rose-500 text-rose-200 text-[10px] font-black pointer-events-none whitespace-nowrap shadow-lg"
          >
            🚫 렌주룰 금수 ({hoverForbidden})
          </div>
        )}
      </div>

    </div>
  );
}
