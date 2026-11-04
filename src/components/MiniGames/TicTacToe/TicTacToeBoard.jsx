import React, { useState } from 'react';
import { BOARD_SIZE, toCoordString } from './tictactoeRules';

export default function TicTacToeBoard({
  board = [],
  onCellClick,
  disabled = false,
  streamerMark = 'O',
  isStreamerTurn = false,
  lastMove = null,
  winningLine = [],
  voteStats = {}, // { 'B2': 5, 'A1': 2 }
}) {
  const [hoverCoord, setHoverCoord] = useState(null);

  // 총 시청자 투표수 계산
  const totalVotes = Object.values(voteStats).reduce((sum, v) => sum + (Number(v) || 0), 0);

  // 셀이 승리 라인에 포함되어 있는지 확인
  const isWinningCell = (x, y) => {
    return winningLine.some(p => p.x === x && p.y === y);
  };

  // 해당 셀의 투표 정보 조회
  const getCellVoteInfo = (x, y) => {
    const coordStr = toCoordString(x, y);
    const votes = voteStats[coordStr] || 0;
    if (votes === 0 || totalVotes === 0) return null;
    const pct = Math.round((votes / totalVotes) * 100);
    return { votes, pct, coordStr };
  };

  const colLabels = ['A', 'B', 'C'];
  const rowLabels = ['1', '2', '3'];

  return (
    <div 
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        userSelect: 'none',
        position: 'relative'
      }}
    >
      {/* 3x3 바둑판/보드 외곽 컨테이너 */}
      <div 
        style={{
          backgroundColor: '#0a0e1a',
          border: '3px solid rgba(255, 204, 0, 0.4)',
          borderRadius: '32px',
          padding: '24px 28px 28px 24px',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9), inset 0 2px 4px rgba(255, 255, 255, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}
      >
        {/* 상단 X축 알파벳 라벨 (A, B, C) */}
        <div 
          style={{
            display: 'flex',
            flexDirection: 'row',
            marginLeft: '44px', // 좌측 Y축 숫자 너비만큼 오프셋
            marginBottom: '12px',
            gap: '16px'
          }}
        >
          {colLabels.map((col, idx) => (
            <div 
              key={`col-${idx}`}
              style={{
                width: '140px',
                textAlign: 'center',
                color: '#ffcc00',
                fontWeight: '900',
                fontSize: '20px',
                fontFamily: 'monospace',
                textShadow: '0 2px 8px rgba(255, 204, 0, 0.4)'
              }}
            >
              {col}
            </div>
          ))}
        </div>

        {/* 3개 행 격자 */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {Array.from({ length: BOARD_SIZE }).map((_, y) => (
            <div 
              key={`row-${y}`}
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                gap: '16px'
              }}
            >
              {/* 좌측 Y축 숫자 라벨 (1, 2, 3) */}
              <div 
                style={{
                  width: '28px',
                  textAlign: 'center',
                  color: '#ffcc00',
                  fontWeight: '900',
                  fontSize: '20px',
                  fontFamily: 'monospace',
                  textShadow: '0 2px 8px rgba(255, 204, 0, 0.4)'
                }}
              >
                {rowLabels[y]}
              </div>

              {/* 가로 3개 셀 타일 */}
              {Array.from({ length: BOARD_SIZE }).map((_, x) => {
                const cellValue = board[y]?.[x];
                const isHovered = hoverCoord?.x === x && hoverCoord?.y === y;
                const isWin = isWinningCell(x, y);
                const isLast = lastMove?.x === x && lastMove?.y === y;
                const voteInfo = getCellVoteInfo(x, y);
                const coordStr = toCoordString(x, y);

                return (
                  <button
                    key={`cell-${x}-${y}`}
                    type="button"
                    onClick={() => onCellClick(x, y)}
                    onMouseEnter={() => setHoverCoord({ x, y })}
                    onMouseLeave={() => setHoverCoord(null)}
                    disabled={disabled || cellValue !== null}
                    style={{
                      width: '140px',
                      height: '140px',
                      borderRadius: '24px',
                      backgroundColor: isWin 
                        ? 'rgba(255, 204, 0, 0.22)' 
                        : isHovered && !cellValue && !disabled
                          ? '#151d36'
                          : '#0d1326',
                      border: isWin
                        ? '3.5px solid #ffcc00'
                        : isLast
                          ? '2.5px solid #38bdf8'
                          : isHovered && !cellValue && !disabled
                            ? '2px solid rgba(255, 204, 0, 0.6)'
                            : '2px solid rgba(255, 255, 255, 0.1)',
                      boxShadow: isWin
                        ? '0 0 30px rgba(255, 204, 0, 0.6), inset 0 0 15px rgba(255, 204, 0, 0.3)'
                        : isLast
                          ? '0 0 20px rgba(56, 189, 248, 0.4)'
                          : '0 8px 20px rgba(0, 0, 0, 0.6)',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      position: 'relative',
                      cursor: disabled || cellValue !== null ? 'default' : 'pointer',
                      transition: 'all 0.15s ease',
                      transform: isHovered && !cellValue && !disabled ? 'scale(1.03)' : 'scale(1)',
                      outline: 'none'
                    }}
                  >
                    {/* 셀 좌측 상단 좌표 워터마크 (예: A1) */}
                    <span 
                      style={{
                        position: 'absolute',
                        top: '8px',
                        left: '12px',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        color: 'rgba(255, 255, 255, 0.25)',
                        fontFamily: 'monospace'
                      }}
                    >
                      {coordStr}
                    </span>

                    {/* 실시간 시청자 투표율 뱃지 (예: 67%) */}
                    {voteInfo && !cellValue && (
                      <div 
                        style={{
                          position: 'absolute',
                          top: '8px',
                          right: '8px',
                          backgroundColor: 'rgba(56, 189, 248, 0.25)',
                          border: '1.5px solid #38bdf8',
                          color: '#38bdf8',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: '900',
                          boxShadow: '0 0 12px rgba(56, 189, 248, 0.5)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                        className="animate-bounce"
                      >
                        <span>{voteInfo.pct}%</span>
                        <span style={{ fontSize: '9px', opacity: 0.8 }}>({voteInfo.votes}표)</span>
                      </div>
                    )}

                    {/* 셀 내부 표식: 'O' or 'X' */}
                    {cellValue === 'O' && (
                      <svg width="80" height="80" viewBox="0 0 80 80">
                        <circle
                          cx="40"
                          cy="40"
                          r="30"
                          stroke="#ffcc00"
                          strokeWidth="10"
                          fill="none"
                          strokeLinecap="round"
                          style={{
                            filter: 'drop-shadow(0 0 8px rgba(255, 204, 0, 0.6))'
                          }}
                        />
                      </svg>
                    )}

                    {cellValue === 'X' && (
                      <svg width="80" height="80" viewBox="0 0 80 80">
                        <line
                          x1="18"
                          y1="18"
                          x2="62"
                          y2="62"
                          stroke="#f43f5e"
                          strokeWidth="10"
                          strokeLinecap="round"
                          style={{
                            filter: 'drop-shadow(0 0 8px rgba(244, 63, 94, 0.6))'
                          }}
                        />
                        <line
                          x1="62"
                          y1="18"
                          x2="18"
                          y2="62"
                          stroke="#f43f5e"
                          strokeWidth="10"
                          strokeLinecap="round"
                          style={{
                            filter: 'drop-shadow(0 0 8px rgba(244, 63, 94, 0.6))'
                          }}
                        />
                      </svg>
                    )}

                    {/* 마우스 호버 시 스트리머 마크 반투명 고스트 미리보기 */}
                    {!cellValue && isHovered && isStreamerTurn && !disabled && (
                      <div style={{ opacity: 0.35, pointerEvents: 'none' }}>
                        {streamerMark === 'O' ? (
                          <svg width="80" height="80" viewBox="0 0 80 80">
                            <circle cx="40" cy="40" r="30" stroke="#ffcc00" strokeWidth="8" fill="none" />
                          </svg>
                        ) : (
                          <svg width="80" height="80" viewBox="0 0 80 80">
                            <line x1="18" y1="18" x2="62" y2="62" stroke="#f43f5e" strokeWidth="8" strokeLinecap="round" />
                            <line x1="62" y1="18" x2="18" y2="62" stroke="#f43f5e" strokeWidth="8" strokeLinecap="round" />
                          </svg>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
