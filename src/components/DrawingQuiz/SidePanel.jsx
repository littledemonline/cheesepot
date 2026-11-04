import React, { useState } from 'react';
import { 
  MessageSquare, 
  Trophy, 
  Eye, 
  EyeOff, 
  Sparkles, 
  Video,
  Settings,
  RotateCw,
  Play,
  Square,
  SkipForward,
  Clock
} from 'lucide-react';
import { sounds } from '../../utils/soundEffects';

export default function SidePanel({
  currentWord,
  setCurrentWord,
  wordChoices = [],
  onSelectWordChoice,
  onRefreshChoices,
  onSetDifficulty,
  gameSettings,
  winners = [],
  cumulativeWinners = [], // 게임 중 계속 유지되는 누적 정답자 명단
  totalScores = {},
  viewerSuggestions = [],
  onSelectSuggestion,
  isQuizActive,
  quizPhase = 'idle',
  systemPickTimer = 10,
  viewerCollectTimer = 30,
  onStartGame,
  onNextQuestion,
  onStopGame,
  onSelectSystemWord,
  onConfirmStreamerWord,
  onTriggerViewerLottery,
  onSetViewerDuration,
  onSimulateAnswer,
  onSimulateViewerSuggestion,
  onOpenSettings
}) {
  const [customWordInput, setCustomWordInput] = useState('');
  const [hideSecretWord, setHideSecretWord] = useState(false);

  // 표시할 정답자 목록 (누적 정답자 목록 우선)
  const displayWinners = cumulativeWinners.length > 0 ? cumulativeWinners : winners;

  return (
    <div 
      style={{
        height: '100%',
        width: '340px',
        minWidth: '310px',
        maxWidth: '360px',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        overflow: 'hidden'
      }}
      className="select-none"
    >
      {/* 1. 방송채팅 (OBS 채팅 오버레이 구역: 안내글씨 없이 투명/다크 빈 박스로 처리) */}
      <div 
        style={{ 
          height: '46%', 
          minHeight: '340px', 
          flexShrink: 0, 
          display: 'flex', 
          flexDirection: 'column' 
        }}
        className="glass-panel overflow-hidden border border-white/10 bg-slate-950/85 rounded-xl shadow-md"
      >
        {/* 상단 라벨 바 */}
        <div className="p-1 px-2.5 bg-slate-900/90 border-b border-white/10 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <MessageSquare size={13} className="text-[#ffcc00]" />
            <span className="text-xs font-black text-white tracking-wide">방송 채팅</span>
          </div>
          <span className="text-[9px] text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded font-bold border border-amber-400/20">
            !정답 [단어]
          </span>
        </div>

        {/* OBS 브라우저 소스를 얹을 수 있는 완전 깨끗한 다크 단색 빈 공간 (뒤에 글자 비침 0%) */}
        <div 
          style={{ backgroundColor: '#050914' }}
          className="flex-1 w-full h-full"
        />
      </div>

      {/* 2. 정답자 명단 (사이드바 중앙 위치 & 게임 중 계속 유지되는 누적 점수 순위) */}
      <div 
        style={{ 
          flex: '1 1 0%', 
          minHeight: '200px', 
          display: 'flex', 
          flexDirection: 'column' 
        }}
        className="glass-panel p-2.5 border border-white/10 bg-slate-950/85 rounded-xl gap-2 shadow-md overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-1.5 flex-shrink-0">
          <div className="flex items-center gap-1.5">
            <Trophy size={15} className="text-amber-400" />
            <h4 className="text-xs font-black text-white">정답자 명단 (누적 순위)</h4>
          </div>
          <span className="text-[10px] text-[#ffcc00] font-black bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
            {displayWinners.length > 0 ? `${displayWinners.length}명 참여` : '정답 대기'}
          </span>
        </div>

        {displayWinners.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-3 text-xs text-slate-400">
            <div className="w-8 h-8 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-1.5">
              <Trophy size={16} />
            </div>
            <div className="font-bold text-slate-300 text-xs mb-0.5">아직 정답자가 없습니다</div>
            <div className="text-[11px] text-slate-500">
              문제를 맞추면 순위와 누적 점수가<br />
              게임 중에 계속 여기에 유지됩니다!
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-0.5 min-h-0 custom-scrollbar">
            {displayWinners.map((w, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-2 px-2.5 rounded-lg bg-amber-950/20 border border-[#ffcc00]/30 text-xs animate-fade-in shadow-sm hover:border-[#ffcc00]/60 transition-all"
              >
                <div className="flex items-center gap-2">
                  <span className={`w-5 h-5 rounded-full flex items-center justify-center font-black text-[11px] shadow-sm ${
                    idx === 0 
                      ? 'bg-amber-400 text-black shadow-amber-400/40' 
                      : idx === 1 
                      ? 'bg-slate-200 text-black shadow-slate-300/30' 
                      : idx === 2 
                      ? 'bg-amber-700 text-white shadow-amber-700/30' 
                      : 'bg-slate-800 text-slate-300'
                  }`}>
                    {idx + 1}
                  </span>
                  <span className="font-black text-white text-xs">{w.nickname}</span>
                </div>
                <div className="flex items-center gap-2 text-[11px]">
                  {w.winCount && (
                    <span className="text-slate-400 text-[10px]">
                      {w.winCount}문제
                    </span>
                  )}
                  <span className="text-[#ffcc00] font-black bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/20">
                    {w.totalScore || w.points}점
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3 & 4. 하단 고정 영역 (스트리머 정답 고르는 곳 + 퀴즈 설정) */}
      <div 
        style={{ marginTop: 'auto', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}
      >
        {/* 3. 스트리머의 정답고르는곳 */}
        <div className="glass-panel p-2 border-2 border-dashed border-amber-500/40 bg-slate-950/90 flex flex-col gap-1.5 relative">
          <div className="flex items-center justify-between text-[11px] text-amber-300 font-bold pb-0.5 border-b border-amber-500/20">
            <div className="flex items-center gap-1.5">
              <Video size={13} className="text-amber-400" />
              <span>스트리머 정답 고르는 곳 (캠 위치)</span>
            </div>
            {quizPhase === 'drawing' && (
              <button
                onClick={() => setHideSecretWord(!hideSecretWord)}
                className="hover:text-white transition-colors cursor-pointer"
                title={hideSecretWord ? "단어 보기" : "단어 가리기"}
              >
                {hideSecretWord ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            )}
          </div>

          {/* === PHASE 1: IDLE (게임 시작 전) === */}
          {quizPhase === 'idle' && (
            <div className="flex flex-col gap-2 select-none">
              <div className="py-2 px-3 bg-slate-900/80 rounded-xl border border-dashed border-amber-500/30 flex flex-col items-center justify-center text-center gap-1">
                <div className="w-6 h-6 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Video size={14} />
                </div>
                <div className="text-[11px] font-black text-amber-300">
                  여기를 캠이나 그림으로 가려주세요
                </div>
                <div className="text-[10px] text-slate-400 leading-tight">
                  문제 출제 시 정답이 표시되는 영역입니다.
                </div>
              </div>

              {/* 게임 시작 버튼 */}
              <button
                onClick={onStartGame}
                className="btn-cheese w-full py-2.5 text-xs font-black text-[#080c16] flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 active:scale-98 transition-all cursor-pointer"
              >
                <Play size={14} fill="currentColor" />
                <span>그림 퀴즈 시작</span>
              </button>
            </div>
          )}

          {/* === PHASE 2: SYSTEM PICKING (10초 카운트다운 동안 3개 중 1개 선택) === */}
          {quizPhase === 'system_picking' && (
            <div className="flex flex-col gap-1.5 select-none">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <span className="flex items-center gap-1">
                  <Clock size={13} className="text-amber-400 animate-spin-slow" />
                  <span>제시어 선택 시간</span>
                </span>
                <span className="text-base font-black text-red-400 font-mono">
                  {systemPickTimer}초
                </span>
              </div>

              {/* 3개 선택 버튼 */}
              <div className="grid grid-cols-3 gap-1.5">
                {wordChoices.map((choice, i) => {
                  const isLong = (choice || '').length >= 7;
                  const isVeryLong = (choice || '').length >= 10;
                  const fontSize = isVeryLong ? '10.5px' : isLong ? '11.5px' : '13px';

                  return (
                    <button
                      key={i}
                      onClick={() => {
                        sounds.playPop();
                        onSelectSystemWord?.(choice);
                      }}
                      className="word-choice-card active:scale-95 border-amber-400/40 hover:border-[#ffcc00] cursor-pointer min-w-0 overflow-hidden h-full min-h-[64px]"
                      title={`'${choice}'(으)로 출제하기`}
                    >
                      <span style={{ fontSize: '10px', color: '#ffcc00', fontWeight: '800', flexShrink: 0 }}>
                        선택 {i + 1}
                      </span>
                      <span 
                        style={{ 
                          color: '#ffffff', 
                          fontSize, 
                          fontWeight: '900', 
                          wordBreak: 'break-all',
                          overflowWrap: 'anywhere',
                          lineHeight: '1.25',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          textAlign: 'center',
                          width: '100%',
                          padding: '0 2px'
                        }}
                      >
                        {choice}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="text-[10px] text-center text-slate-400">
                10초가 지나면 3개 중 1개가 무작위로 자동 지정됩니다.
              </div>

              {/* 주제 선택 중 게임 종료 버튼 */}
              <button
                type="button"
                onClick={onStopGame}
                className="btn-secondary w-full py-1 text-xs font-bold text-red-400 border-red-500/30 hover:bg-red-500/10 flex items-center justify-center gap-1 shadow-sm cursor-pointer mt-0.5"
              >
                <Square size={13} fill="currentColor" />
                <span>게임 종료</span>
              </button>
            </div>
          )}

          {/* === PHASE 3: STREAMER INPUT (스트리머 직접 지정 입력 후 시작) === */}
          {quizPhase === 'streamer_input' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customWordInput.trim()) {
                  sounds.playClick();
                  onConfirmStreamerWord?.(customWordInput.trim());
                  setCustomWordInput('');
                }
              }}
              className="flex flex-col gap-2 p-1.5 bg-slate-900/90 rounded-xl border border-amber-500/40"
            >
              <div className="text-[11px] font-bold text-amber-300">
                ✍️ 출제할 정답 단어를 입력하세요
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  placeholder="예: 피자, 포켓몬스터..."
                  value={customWordInput}
                  autoFocus
                  onChange={(e) => setCustomWordInput(e.target.value)}
                  style={{
                    backgroundColor: '#050b14',
                    color: '#ffcc00',
                    border: '1.5px solid #ffcc00',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: '800',
                    outline: 'none',
                    letterSpacing: '0.03em'
                  }}
                  className="flex-1"
                />
                <button
                  type="submit"
                  disabled={!customWordInput.trim()}
                  className="btn-cheese px-3 py-1.5 text-xs font-black text-[#080c16] disabled:opacity-40 cursor-pointer"
                >
                  확인 & 시작
                </button>
              </div>

              {/* 스트리머 입력 중 게임 종료 버튼 */}
              <button
                type="button"
                onClick={onStopGame}
                className="btn-secondary w-full py-1 text-xs font-bold text-red-400 border-red-500/30 hover:bg-red-500/10 flex items-center justify-center gap-1 shadow-sm cursor-pointer"
              >
                <Square size={13} fill="currentColor" />
                <span>게임 종료</span>
              </button>
            </form>
          )}

          {/* === PHASE 4: VIEWER COLLECTING (시청자 문제 모집 진행 중) === */}
          {quizPhase === 'viewer_collecting' && (
            <div className="flex flex-col gap-1.5 p-2 bg-slate-900/90 rounded-xl border border-amber-500/40 select-none">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                <span className="flex items-center gap-1">
                  <Sparkles size={13} className="text-amber-400 animate-spin-slow" />
                  <span>시청자 문제 모집 중 📢</span>
                </span>
                <span className="font-mono font-black text-amber-400 text-sm">
                  {Math.floor(viewerCollectTimer / 60)}분 {viewerCollectTimer % 60}초
                </span>
              </div>

              <div className="text-[10px] text-slate-300 bg-black/40 p-1.5 rounded-lg border border-white/5">
                채팅창에 <strong className="text-[#ffcc00]">!정답 [문제]</strong> 를 치면 자동 등록됩니다!
                <div className="text-slate-400 mt-0.5">
                  현재 등록된 문제: <span className="text-[#ffcc00] font-bold">{viewerSuggestions.length}개</span>
                </div>
              </div>

              {/* 수집된 목록 미리보기 */}
              <div className="max-h-[50px] overflow-y-auto flex flex-wrap gap-1 bg-slate-950/60 p-1 rounded-lg border border-white/5">
                {viewerSuggestions.length === 0 ? (
                  <div className="text-[10px] text-slate-500 py-1 px-1">
                    시청자 정답 제출을 기다리는 중...
                  </div>
                ) : (
                  viewerSuggestions.map((s, idx) => (
                    <span
                      key={idx}
                      className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-bold text-slate-200 border border-white/10"
                    >
                      {s.word} <span className="text-slate-400 font-normal">({s.user})</span>
                    </span>
                  ))
                )}
              </div>

              {/* 즉시 추첨 & 게임 종료 버튼 */}
              <div className="grid grid-cols-2 gap-1.5 mt-0.5">
                <button
                  type="button"
                  onClick={onTriggerViewerLottery}
                  className="btn-neon py-1 text-xs font-black cursor-pointer"
                >
                  ⚡ 즉시 추첨 & 시작
                </button>
                <button
                  type="button"
                  onClick={onStopGame}
                  className="btn-secondary py-1 text-xs font-bold text-red-400 border-red-500/30 hover:bg-red-500/10 flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                >
                  <Square size={13} fill="currentColor" />
                  <span>게임 종료</span>
                </button>
              </div>
            </div>
          )}

          {/* === PHASE 5: DRAWING (본 게임 진행 중) === */}
          {quizPhase === 'drawing' && (
            <div className="flex flex-col gap-1.5">
              {/* 이번 문제 정답 박스 */}
              <div className="bg-slate-900/90 p-1.5 rounded-xl border border-white/10 text-center">
                <div className="text-[10px] text-slate-400 mb-0.5">이번 문제 정답</div>
                <div className="text-base font-black text-[#ffcc00] tracking-wider">
                  {hideSecretWord ? '● ● ● ●' : (currentWord || '단어를 선택하세요')}
                </div>
              </div>

              {/* 다음 문제 / 게임 종료 버튼 */}
              <div className="grid grid-cols-2 gap-1.5 mt-0.5">
                <button
                  onClick={onNextQuestion}
                  className="btn-secondary py-1 text-xs font-bold text-amber-300 border-amber-400/30 hover:bg-amber-400/10 flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                >
                  <SkipForward size={13} />
                  <span>다음 문제</span>
                </button>
                <button
                  onClick={onStopGame}
                  className="btn-secondary py-1 text-xs font-bold text-red-400 border-red-500/30 hover:bg-red-500/10 flex items-center justify-center gap-1 shadow-sm cursor-pointer"
                >
                  <Square size={13} fill="currentColor" />
                  <span>게임 종료</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 4. 퀴즈설정 */}
        <div className="glass-panel p-1.5 border border-white/10 bg-slate-950/85 flex items-center justify-center rounded-xl shadow-sm">
          <button
            onClick={() => {
              if (onOpenSettings) onOpenSettings();
              sounds.playClick();
            }}
            className="btn-secondary w-full py-1.5 text-xs font-black text-white flex items-center justify-center gap-2 hover:border-[#ffcc00] hover:text-[#ffcc00] transition-all cursor-pointer shadow-sm"
          >
            <Settings size={14} className="text-[#ffcc00]" />
            <span>퀴즈 설정</span>
          </button>
        </div>
      </div>
    </div>
  );
}
