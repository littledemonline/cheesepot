import React, { useState, useEffect, useRef, useCallback } from 'react';
import GomokuBoard from './GomokuBoard';
import { 
  BOARD_SIZE, 
  toCoordString, 
  parseCoordString, 
  checkWin, 
  checkRenjuForbidden 
} from './renjuRules';
import { 
  Play, 
  Pause, 
  RotateCcw, 
  Trophy, 
  Clock, 
  Users, 
  ShieldAlert, 
  Sparkles, 
  Flame, 
  HelpCircle,
  Eye,
  EyeOff
} from 'lucide-react';
import { chatBridge } from '../../../services/chatBridge';
import { sounds } from '../../../utils/soundEffects';
import confetti from 'canvas-confetti';

const STORAGE_KEY = 'cheesepot_gomoku_score';

export default function GomokuStudio() {
  // 1. 게임 진행 상태: 'idle'(대기), 'choosing'(선후공 추첨), 'playing'(진행중), 'ended'(종료)
  const [gameState, setGameState] = useState('idle');
  const [isPaused, setIsPaused] = useState(false);

  // 2. 바둑판 15x15 (null, 'black', 'white')
  const [board, setBoard] = useState(() => 
    Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null))
  );

  // 3. 진영 및 턴
  // 흑돌은 무조건 선공!
  const [streamerColor, setStreamerColor] = useState('black'); // 'black' | 'white'
  const [viewersColor, setViewersColor] = useState('white');
  const [currentTurn, setCurrentTurn] = useState('streamer'); // 'streamer' | 'viewers'
  const [turnColor, setTurnColor] = useState('black'); // 현재 착수할 돌 색상 ('black' | 'white')

  // 4. 타이머 상태
  // 스트리머: 20초 제한 (20초 지나면 패배)
  // 시청자: 20초 투표 (20초 지나면 최다 득표 착수 / 0표 시 패배)
  const [timerSeconds, setTimerSeconds] = useState(20);
  const STREAMER_TIME_LIMIT = 20;
  const VIEWERS_VOTE_TIME = 20;

  // 5. 시청자 투표 집계 (턴마다 초기화)
  // voteStats: { 'H8': 5, 'G7': 2 }
  const [voteStats, setVoteStats] = useState({});
  const [votersSet, setVotersSet] = useState(new Set()); // 턴당 1인 1표
  const votersRef = useRef(votersSet);
  useEffect(() => {
    votersRef.current = votersSet;
  }, [votersSet]);

  const voteStatsRef = useRef(voteStats);
  useEffect(() => {
    voteStatsRef.current = voteStats;
  }, [voteStats]);

  // 6. 착수 기록 및 마지막 착수
  const [moveHistory, setMoveHistory] = useState([]);
  const [lastMove, setLastWinnerMove] = useState(null);
  const [winningLine, setWinningLine] = useState([]);
  const [gameResult, setGameResult] = useState(null); // { winner: 'streamer' | 'viewers', reason: string }
  const [showMoveNumbers, setShowMoveNumbers] = useState(false);

  // 7. 누적 전적 (localStorage 영구 보존)
  const [score, setScore] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error(e);
    }
    return { streamerWins: 0, viewersWins: 0 };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(score));
    } catch (e) {
      console.error(e);
    }
  }, [score]);

  // 알림 토스트 메시지
  const [noticeMessage, setNoticeMessage] = useState(null);
  const showNotice = (msg, duration = 3000) => {
    setNoticeMessage(msg);
    setTimeout(() => setNoticeMessage(null), duration);
  };

  // 선후공 추첨 팝업 연출용
  const [isChoosingRole, setIsChoosingRole] = useState(false);
  const [drawRollColor, setDrawRollColor] = useState('black');

  // Ref로 최신 상태 유지 (타이머 인터벌 내 활용)
  const boardRef = useRef(board);
  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  const currentTurnRef = useRef(currentTurn);
  useEffect(() => {
    currentTurnRef.current = currentTurn;
  }, [currentTurn]);

  const turnColorRef = useRef(turnColor);
  useEffect(() => {
    turnColorRef.current = turnColor;
  }, [turnColor]);

  const streamerColorRef = useRef(streamerColor);
  useEffect(() => {
    streamerColorRef.current = streamerColor;
  }, [streamerColor]);

  // ==============================================================
  // 1. 착수 실행 로직 (공통: 스트리머 & 시청자)
  // ==============================================================
  const executeMove = useCallback((x, y, playerColor, playerRole) => {
    const currentBoard = boardRef.current;
    if (currentBoard[y][x] !== null) return false;

    // 흑돌 렌주룰 금수 검사
    if (playerColor === 'black') {
      const fb = checkRenjuForbidden(currentBoard, x, y);
      if (fb.isForbidden && fb.reason !== 'occupied') {
        return false;
      }
    }

    sounds.playTickDeep();

    // 1) 보드 상태 업데이트
    const newBoard = currentBoard.map(row => [...row]);
    newBoard[y][x] = playerColor;
    setBoard(newBoard);
    boardRef.current = newBoard; // Ref 즉시 최신화

    const coordStr = toCoordString(x, y);
    const newMove = { x, y, color: playerColor, player: playerRole, coordStr };
    setMoveHistory(prev => [...prev, newMove]);
    setLastWinnerMove({ x, y });

    // 2) 승리 판정
    const winResult = checkWin(newBoard, x, y, playerColor);
    if (winResult.isWin) {
      sounds.playWin();
      confetti({ particleCount: 200, spread: 90, origin: { y: 0.6 } });
      setWinningLine(winResult.line);
      setGameState('ended');

      const isStreamerWinner = playerRole === 'streamer';
      setGameResult({
        winner: isStreamerWinner ? 'streamer' : 'viewers',
        type: 'five_in_a_row',
        reason: `${playerRole === 'streamer' ? '스트리머' : '시청자'}(${playerColor === 'black' ? '흑돌' : '백돌'})이 5목을 완성했습니다!`
      });

      setScore(prev => ({
        streamerWins: prev.streamerWins + (isStreamerWinner ? 1 : 0),
        viewersWins: prev.viewersWins + (isStreamerWinner ? 0 : 1)
      }));
      return true;
    }

    // 3) 무승부(판 가득 참) 판정
    const isFull = newBoard.every(row => row.every(cell => cell !== null));
    if (isFull) {
      sounds.playPop();
      setGameState('ended');
      setGameResult({
        winner: 'draw',
        reason: '바둑판이 모두 채워져 무승부로 끝났습니다!'
      });
      return true;
    }

    // 4) 턴 전환
    const nextTurn = playerRole === 'streamer' ? 'viewers' : 'streamer';
    const nextColor = playerColor === 'black' ? 'white' : 'black';

    setCurrentTurn(nextTurn);
    setTurnColor(nextColor);
    currentTurnRef.current = nextTurn;
    turnColorRef.current = nextColor;

    // 다음 턴 타이머 세팅
    if (nextTurn === 'streamer') {
      setTimerSeconds(STREAMER_TIME_LIMIT); // 20초
      showNotice(`스트리머 턴 (${nextColor === 'black' ? '흑돌' : '백돌'}) - 제한시간 20초`);
    } else {
      setTimerSeconds(VIEWERS_VOTE_TIME); // 20초
      setVoteStats({});
      votersRef.current = new Set();
      setVotersSet(new Set());
      showNotice(`시청자 투표 턴 (${nextColor === 'black' ? '흑돌' : '백돌'}) - 20초간 채팅으로 좌표 투표!`);
    }

    return true;
  }, []);

  // ==============================================================
  // 2. 시청자 턴 마감 시 최다 득표 좌표로 자동 착수
  // ==============================================================
  const finishViewerTurn = useCallback(() => {
    const currentStats = voteStatsRef.current;
    const currentBoard = boardRef.current;
    const vColor = streamerColorRef.current === 'black' ? 'white' : 'black';

    // 유효한 투표 후보들 중 최다 득표 찾기
    const sortedVotes = Object.entries(currentStats).sort((a, b) => b[1] - a[1]);
    let targetCoord = null;

    for (const [coordStr] of sortedVotes) {
      const parsed = parseCoordString(coordStr);
      if (parsed && currentBoard[parsed.y][parsed.x] === null) {
        // 흑돌이면 렌주룰 금수 확인
        if (vColor === 'black') {
          const fb = checkRenjuForbidden(currentBoard, parsed.x, parsed.y);
          if (fb.isForbidden && fb.reason !== 'occupied') {
            continue; // 금수 위치는 건너뜀
          }
        }
        targetCoord = parsed;
        break;
      }
    }

    // 투표가 0표이거나 유효한 수가 전혀 없을 경우 -> 시청자 시간초과 패배!
    if (!targetCoord) {
      sounds.playTimeOver();
      setGameState('ended');
      setGameResult({
        winner: 'streamer',
        type: 'viewer_timeout',
        reason: '시청자 투표 제한시간(20초) 동안 투표가 없어 스트리머가 승리했습니다!'
      });
      setScore(s => ({ ...s, streamerWins: s.streamerWins + 1 }));
      showNotice('시청자 투표가 0표로 마감되어 스트리머가 승리했습니다!');
      return;
    }

    showNotice(`시청자 착수 완료: ${toCoordString(targetCoord.x, targetCoord.y)}`);
    executeMove(targetCoord.x, targetCoord.y, vColor, 'viewers');
  }, [executeMove]);

  // ==============================================================
  // 3. 타이머 제어 (인터벌은 1초씩 감소만, 0초 만료 시 처리는 별도 이펙트 분리)
  // ==============================================================
  useEffect(() => {
    let timerId = null;

    if (gameState === 'playing' && !isChoosingRole && !isPaused) {
      timerId = setInterval(() => {
        setTimerSeconds(prev => {
          if (prev > 1) {
            if (prev <= 6) sounds.playCountdown();
            return prev - 1;
          }
          return 0; // 0초 도달!
        });
      }, 1000);
    }

    return () => clearInterval(timerId);
  }, [gameState, isChoosingRole, isPaused]);

  // 3-1. 타이머 0초 만료 시 액션 처리 (레이스 컨디션 완벽 차단)
  useEffect(() => {
    if (gameState !== 'playing' || isChoosingRole || isPaused) return;

    if (timerSeconds === 0) {
      if (currentTurn === 'streamer') {
        // 스트리머 착수 20초 만료 -> 자동 패배!
        sounds.playTimeOver();
        setGameState('ended');
        setGameResult({
          winner: 'viewers',
          type: 'timeout',
          reason: '스트리머 제한시간 20초가 초과되어 시청자가 승리했습니다!'
        });
        setScore(s => ({ ...s, viewersWins: s.viewersWins + 1 }));
      } else if (currentTurn === 'viewers') {
        // 시청자 투표 10초 종료 -> 최다 득표 좌표로 착수
        finishViewerTurn();
      }
    }
  }, [timerSeconds, gameState, isChoosingRole, isPaused, currentTurn, finishViewerTurn]);

  // ==============================================================
  // 4. 시청자 실시간 채팅 투표 수신
  // ==============================================================
  useEffect(() => {
    const handleChat = (chatEvent) => {
      if (gameState !== 'playing' || isPaused) return;
      if (currentTurnRef.current !== 'viewers') return; // 시청자 턴일 때만 투표 받음

      const msg = (chatEvent.message || '').trim().toUpperCase();
      const userKey = (chatEvent.userId || chatEvent.nickname || '').trim().toLowerCase();

      // '!투표 H8', '!투표 A1' 또는 'H8', 'A1' 파싱
      const match = msg.match(/^!?투표\s*([A-O](?:[1-9]|1[0-5]))$/) || msg.match(/^([A-O](?:[1-9]|1[0-5]))$/);
      if (!match) return;

      const coordStr = match[1];
      const parsed = parseCoordString(coordStr);
      if (!parsed) return;

      const currentBoard = boardRef.current;
      // 이미 돌이 놓여진 자리는 투표 불가
      if (currentBoard[parsed.y][parsed.x] !== null) return;

      // 흑돌 렌주룰 금수 확인
      const vColor = streamerColorRef.current === 'black' ? 'white' : 'black';
      if (vColor === 'black') {
        const fb = checkRenjuForbidden(currentBoard, parsed.x, parsed.y);
        if (fb.isForbidden && fb.reason !== 'occupied') {
          // 금수 위치 투표 시도
          return;
        }
      }

      // 1인 1표 체크
      if (votersRef.current.has(userKey)) return;
      votersRef.current.add(userKey);
      setVotersSet(new Set(votersRef.current));

      // 투표수 누적
      sounds.playVote();
      setVoteStats(prev => ({
        ...prev,
        [coordStr]: (prev[coordStr] || 0) + 1
      }));
    };

    const unsubscribe = chatBridge.subscribe(handleChat);
    return () => unsubscribe();
  }, [gameState, isPaused]);

  // ==============================================================
  // 5. 새 게임 시작 (선공/후공 50% 랜덤 추첨 연출)
  // ==============================================================
  const startNewGame = () => {
    sounds.playPop();
    setIsChoosingRole(true);
    setGameState('choosing');
    setIsPaused(false);
    setWinningLine([]);
    setGameResult(null);
    setMoveHistory([]);
    setLastWinnerMove(null);
    setVoteStats({});
    votersRef.current = new Set();
    setVotersSet(new Set());
    setTimerSeconds(STREAMER_TIME_LIMIT); // 타이머 선제 리셋으로 즉시 만료 방지

    // 빈 15x15 보드 초기화
    const emptyBoard = Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(null));
    setBoard(emptyBoard);
    boardRef.current = emptyBoard;

    // 1.5초간 흑/백 번갈아 셔플 연출
    let rolls = 0;
    const shuffleInterval = setInterval(() => {
      setDrawRollColor(r => r === 'black' ? 'white' : 'black');
      sounds.playTick();
      rolls++;
      if (rolls >= 10) {
        clearInterval(shuffleInterval);

        // 50% 확률로 결정
        const isStreamerBlack = Math.random() < 0.5;
        const sColor = isStreamerBlack ? 'black' : 'white';
        const vColor = isStreamerBlack ? 'white' : 'black';

        setStreamerColor(sColor);
        setViewersColor(vColor);
        setDrawRollColor(sColor);
        streamerColorRef.current = sColor;

        // 흑돌이 무조건 선공!
        const startingPlayer = isStreamerBlack ? 'streamer' : 'viewers';
        setCurrentTurn(startingPlayer);
        setTurnColor('black');
        currentTurnRef.current = startingPlayer;
        turnColorRef.current = 'black';

        // 선공 타이머 미리 배정
        if (startingPlayer === 'streamer') {
          setTimerSeconds(STREAMER_TIME_LIMIT);
        } else {
          setTimerSeconds(VIEWERS_VOTE_TIME);
        }

        setTimeout(() => {
          setIsChoosingRole(false);
          setGameState('playing');
          sounds.playJackpot();

          if (startingPlayer === 'streamer') {
            setTimerSeconds(STREAMER_TIME_LIMIT);
            showNotice('스트리머가 흑돌(선공)으로 시작합니다! (20초)', 3500);
          } else {
            setTimerSeconds(VIEWERS_VOTE_TIME);
            showNotice('시청자가 흑돌(선공)으로 시작합니다! (20초간 채팅 투표)', 3500);
          }
        }, 1200);
      }
    }, 120);
  };

  // 스트리머 돌 착수 클릭 핸들러
  const handleStreamerCellClick = (x, y) => {
    if (gameState !== 'playing' || isPaused) return;
    if (currentTurn !== 'streamer') return;

    executeMove(x, y, streamerColor, 'streamer');
  };

  // 타이머 일시정지 / 재개 토글
  const togglePause = () => {
    sounds.playPop();
    setIsPaused(p => !p);
  };

  // 전적 초기화
  const handleResetScore = () => {
    if (!window.confirm('오목 누적 전적을 초기화하시겠습니까?')) return;
    sounds.playTrash();
    setScore({ streamerWins: 0, viewersWins: 0 });
    showNotice('전적이 초기화되었습니다.');
  };

  // 총 시청자 투표수 계산
  const totalVotes = Object.values(voteStats).reduce((sum, v) => sum + (Number(v) || 0), 0);

  // 실시간 투표 랭킹 Top 4
  const sortedVotes = Object.entries(voteStats)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div 
      style={{
        width: '100%',
        maxWidth: '1240px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '10px 16px 40px 16px',
        boxSizing: 'border-box'
      }}
      className="select-none font-sans text-white"
    >
      
      {/* 토스트 알림 메시지 */}
      {noticeMessage && (
        <div 
          style={{
            position: 'fixed',
            top: '84px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            backgroundColor: 'rgba(10, 14, 26, 0.96)',
            border: '2px solid #ffcc00',
            padding: '10px 24px',
            borderRadius: '16px',
            color: '#ffcc00',
            fontWeight: '900',
            fontSize: '14px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.8), 0 0 15px rgba(255,204,0,0.3)',
            backdropFilter: 'blur(10px)'
          }}
          className="animate-in fade-in zoom-in-95 duration-200"
        >
          {noticeMessage}
        </div>
      )}

      {/* ============================================================== */}
      {/* 상단 1줄 다크 글래스모피즘 헤더 */}
      {/* ============================================================== */}
      <div 
        style={{
          width: '100%',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          marginBottom: '20px',
          backgroundColor: '#0a0e1a',
          border: '1px solid rgba(255, 204, 0, 0.3)',
          borderRadius: '20px',
          padding: '14px 24px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.6)',
          boxSizing: 'border-box'
        }}
      >
        
        {/* 좌측: 타이틀 & 렌주룰 안내 배지 */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-[#ffcc00] flex items-center justify-center text-2xl shadow-inner shrink-0">
            ⚫
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-white">오목 (Gomoku) 스튜디오</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#ffcc00] text-black shadow-sm">
                15 x 15 렌주룰 (Renju)
              </span>
              
              {/* 게임 상태 배지 */}
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-black flex items-center gap-1.5 ${
                gameState === 'playing' ? (isPaused ? 'bg-amber-500/20 border border-amber-400 text-amber-300' : 'bg-emerald-500/20 border border-emerald-400 text-emerald-300') : 'bg-slate-800 border border-white/10 text-slate-400'
              }`}>
                <span className={`w-2 h-2 rounded-full ${gameState === 'playing' && !isPaused ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
                <span>
                  {gameState === 'idle' ? '대기 중' : gameState === 'choosing' ? '선후공 추첨 중' : isPaused ? '시간 일시중단' : gameState === 'playing' ? (currentTurn === 'streamer' ? '스트리머 턴' : '시청자 투표 중') : '게임 종료'}
                </span>
              </span>

              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/5 border border-white/10 text-slate-300">
                흑: 3-3, 4-4, 장목 금수 / 백: 금수 없음
              </span>
            </div>

            <p className="text-xs text-amber-300/80 mt-1">
              시청자는 채팅으로 <strong className="text-white underline font-bold">!투표 A1</strong>처럼 참여하며, 투표받은 위치에 실시간 득표율(%)이 표시됩니다!
            </p>
          </div>
        </div>

        {/* 우측 컨트롤: 타이머 + 게임 시작 + 시간 일시중단/재개 + 수순 번호 토글 */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          
          {/* 타이머 배지 (스트리머 20초 / 시청자 10초) */}
          <div 
            style={{
              backgroundColor: currentTurn === 'streamer' ? 'rgba(255, 204, 0, 0.15)' : 'rgba(56, 189, 248, 0.15)',
              border: currentTurn === 'streamer' ? '1px solid #ffcc00' : '1px solid #38bdf8',
              color: '#ffffff',
              backdropFilter: 'blur(8px)'
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl shadow-md"
            title={currentTurn === 'streamer' ? '스트리머 착수 제한시간 20초' : '시청자 투표 제한시간 20초'}
          >
            <Clock size={16} className={gameState === 'playing' && !isPaused ? "text-[#ffcc00] animate-spin" : "text-slate-400"} />
            <span className="font-mono text-base font-black text-white">
              {timerSeconds}s
            </span>
            <span className="text-[11px] font-bold text-amber-300">
              {currentTurn === 'streamer' ? '스트리머' : '시청자 투표'}
            </span>
          </div>

          {/* 수순 번호 표시 토글 버튼 */}
          <button
            onClick={() => setShowMoveNumbers(v => !v)}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
              border: showMoveNumbers ? '1px solid #ffcc00' : '1px solid rgba(255, 255, 255, 0.2)',
              color: showMoveNumbers ? '#ffcc00' : '#cbd5e1'
            }}
            className="px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all hover:bg-white/10 active:scale-95 cursor-pointer shadow-md"
            title="바둑돌 위에 놓인 순서 번호 표시"
          >
            {showMoveNumbers ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>수순 번호</span>
          </button>

          {/* 시간 중단 / 재개 토글 버튼 (요구사항 11) */}
          <button
            onClick={togglePause}
            disabled={gameState !== 'playing'}
            style={{
              backgroundColor: isPaused ? 'rgba(239, 68, 68, 0.25)' : 'rgba(0, 0, 0, 0.65)',
              border: isPaused ? '1px solid #ef4444' : '1px solid rgba(255, 255, 255, 0.2)',
              color: isPaused ? '#fca5a5' : '#ffffff'
            }}
            className="px-3.5 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:bg-white/10 active:scale-95 cursor-pointer shadow-md disabled:opacity-40"
          >
            {isPaused ? (
              <>
                <Play size={14} className="text-emerald-400" />
                <span>시간 재개</span>
              </>
            ) : (
              <>
                <Pause size={14} className="text-amber-400" />
                <span>시간 중단</span>
              </>
            )}
          </button>

          {/* 새 게임 시작 버튼 (요구사항 3, 4: 선후공 랜덤 추첨) */}
          <button
            onClick={startNewGame}
            disabled={isChoosingRole}
            className="btn-cheese px-5 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20 active:scale-95 transition-all"
          >
            <Sparkles size={16} />
            <span>새 게임 시작</span>
          </button>

        </div>
      </div>

      {/* ============================================================== */}
      {/* 메인 2열 레이아웃: 좌측(오목판 15x15) / 우측(게임 컨트롤 & 투표 현황) */}
      {/* ============================================================== */}
      <div 
        style={{
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'flex-start',
          gap: '28px',
          width: '100%',
          boxSizing: 'border-box'
        }}
      >
        
        {/* ================= 왼쪽: 15x15 오목 바둑판 박스 ================= */}
        <div 
          style={{
            flex: '0 0 690px',
            width: '690px',
            backgroundColor: '#0a0e1a',
            border: '2px solid rgba(255, 204, 0, 0.25)',
            borderRadius: '28px',
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            boxShadow: '0 20px 50px rgba(0,0,0,0.8)',
            boxSizing: 'border-box',
            position: 'relative'
          }}
        >
          
          {/* 바둑판 상단 안내바 */}
          <div 
            style={{
              width: '100%',
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '16px',
              padding: '0 8px',
              boxSizing: 'border-box',
              whiteSpace: 'nowrap'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span className="text-sm font-black text-slate-200 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-black border border-white/50 inline-block shadow-sm" />
                스트리머: <strong className="text-white">{streamerColor === 'black' ? '흑돌 (선공)' : '백돌 (후공)'}</strong>
              </span>
              <span className="text-slate-500 font-bold">vs</span>
              <span className="text-sm font-black text-slate-200 flex items-center gap-2">
                <span className="w-4 h-4 rounded-full bg-white border border-slate-400 inline-block shadow-sm" />
                시청자: <strong className="text-amber-300">{viewersColor === 'black' ? '흑돌 (선공)' : '백돌 (후공)'}</strong>
              </span>
            </div>

            <span className="text-sm font-bold text-slate-400">
              총 착수: <strong className="text-white font-mono text-base">{moveHistory.length}</strong>수
            </span>
          </div>

          {/* 15x15 오목 바둑판 본체 */}
          <GomokuBoard
            board={board}
            onCellClick={handleStreamerCellClick}
            disabled={gameState !== 'playing' || isPaused}
            streamerColor={streamerColor}
            isStreamerTurn={currentTurn === 'streamer'}
            lastMove={lastMove}
            winningLine={winningLine}
            voteStats={currentTurn === 'viewers' ? voteStats : {}}
            showMoveNumbers={showMoveNumbers}
            moveHistory={moveHistory}
          />

          {/* 바둑판 하단 현재 턴 상태 알림바 */}
          <div 
            style={{
              width: '100%',
              marginTop: '16px',
              paddingTop: '14px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              boxSizing: 'border-box'
            }}
            className="text-xs text-slate-300 px-2"
          >
            <div className="flex items-center gap-2">
              <span className="font-bold">현재 턴:</span>
              {gameState === 'playing' ? (
                currentTurn === 'streamer' ? (
                  <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-[#ffcc00] text-[#ffcc00] font-black flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-[#ffcc00] animate-ping" />
                    스트리머 차례 (바둑판을 클릭해 돌을 놓으세요!)
                  </span>
                ) : (
                  <span className="px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-black flex items-center gap-1.5 shadow-sm">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                    시청자 투표 차례 (20초 카운트다운 중)
                  </span>
                )
              ) : (
                <span className="text-slate-500 font-bold">상단의 [새 게임 시작]을 눌러주세요</span>
              )}
            </div>

            <span className="text-slate-400 text-xs">
              {streamerColor === 'black' ? '⚠️ 흑돌(스트리머)은 렌주룰 금수가 적용됩니다' : '✨ 백돌(스트리머)은 금수 없이 자유 착수 가능'}
            </span>
          </div>
        </div>

        {/* ================= 오른쪽: 게임 컨트롤 및 실시간 투표 랭킹 ================= */}
        <div 
          style={{
            flex: '0 0 460px',
            width: '460px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
            boxSizing: 'border-box'
          }}
        >
          
          {/* 1. 현재 턴 & 타이머 게이지 카드 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                <Clock size={15} className="text-[#ffcc00]" />
                턴 제한 시간
              </span>
              <span className="text-xs font-mono font-black text-amber-300">
                {currentTurn === 'streamer' ? `스트리머 ${timerSeconds} / ${STREAMER_TIME_LIMIT}s` : `시청자 ${timerSeconds} / ${VIEWERS_VOTE_TIME}s`}
              </span>
            </div>

            {/* 타이머 프로그레스 게이지 바 */}
            <div className="w-full h-3 rounded-full bg-slate-900 overflow-hidden border border-white/10 mb-2">
              <div
                style={{
                  width: `${(timerSeconds / (currentTurn === 'streamer' ? STREAMER_TIME_LIMIT : VIEWERS_VOTE_TIME)) * 100}%`,
                  backgroundColor: currentTurn === 'streamer' ? (timerSeconds <= 5 ? '#f43f5e' : '#ffcc00') : '#38bdf8',
                  boxShadow: currentTurn === 'streamer' ? '0 0 10px rgba(255, 204, 0, 0.6)' : '0 0 10px rgba(56, 189, 248, 0.6)'
                }}
                className="h-full rounded-full transition-all duration-300"
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
              <span>{currentTurn === 'streamer' ? '⏱️ 20초 초과 시 자동 패배' : '🗳️ 20초 종료 시 최다 득표 자동 착수 (0표 시 패배)'}</span>
              <span className="font-bold text-white">{isPaused ? '⏸️ 일시중단 중' : '▶️ 카운트다운 중'}</span>
            </div>
          </div>

          {/* 2. 시청자 실시간 투표 랭킹 카드 (요구사항 8) */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl flex-1 flex flex-col min-h-[300px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Users size={16} className="text-cyan-400" />
                시청자 실시간 투표 현황 ({totalVotes}표)
              </h3>
              <span className="text-[11px] text-slate-400 font-bold">
                명령어: <strong className="text-[#ffcc00]">!투표 [좌표]</strong> (예: !투표 H8)
              </span>
            </div>

            {/* 득표 랭킹 리스트 */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
              {currentTurn !== 'viewers' ? (
                <div className="h-36 flex flex-col items-center justify-center text-xs text-slate-500 font-bold gap-1 text-center">
                  <Clock size={28} className="text-slate-600 mb-1" />
                  <span>현재는 스트리머 턴입니다.</span>
                  <span className="text-[11px] text-slate-600">스트리머가 착수하면 시청자 10초 투표가 시작됩니다.</span>
                </div>
              ) : sortedVotes.length === 0 ? (
                <div className="h-36 flex flex-col items-center justify-center text-xs text-slate-500 font-bold gap-1 text-center">
                  <Flame size={28} className="text-amber-400 animate-bounce mb-1" />
                  <span className="text-amber-300 font-black">시청자 투표를 기다리는 중!</span>
                  <span className="text-[11px] text-slate-400">채팅창에 !투표 H8 처럼 둘 좌표를 입력하세요.</span>
                </div>
              ) : (
                sortedVotes.map(([coordStr, votes], idx) => {
                  const pct = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;
                  const isTop = idx === 0;

                  return (
                    <div
                      key={coordStr}
                      className={`p-3 rounded-2xl border transition-all ${
                        isTop ? 'bg-amber-500/10 border-[#ffcc00]/50' : 'bg-[#060a14] border-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className={`w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center ${
                            isTop ? 'bg-[#ffcc00] text-black shadow-md' : 'bg-white/10 text-slate-300'
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="text-white font-black text-sm font-mono">
                            좌표 {coordStr}
                          </span>
                          {isTop && (
                            <span className="text-[10px] font-black px-1.5 py-0.2 rounded bg-amber-400/20 text-[#ffcc00] border border-amber-400/40">
                              1위 유력
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-white">
                            {votes}표
                          </span>
                          <span className="text-xs font-black text-[#ffcc00] w-12 text-right font-mono">
                            {pct}%
                          </span>
                        </div>
                      </div>

                      {/* 투표율 게이지 바 */}
                      <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                        <div
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isTop ? '#ffcc00' : '#38bdf8'
                          }}
                          className="h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* 하단 투표 가이드 팁 */}
            <div className="mt-3 pt-3 border-t border-white/10 text-xs text-slate-400 flex items-center justify-between">
              <span>1인 1표 제한 (턴마다 1회 투표)</span>
              <span className="text-amber-300 font-bold">20초 마감 시 1위 자동 착수 (0표 시 패배)</span>
            </div>
          </div>

          {/* 3. 누적 전적 및 렌주룰 안내 카드 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                <Trophy size={15} className="text-[#ffcc00]" />
                오목 누적 전적
              </span>
              <button
                type="button"
                onClick={handleResetScore}
                className="text-[11px] text-slate-500 hover:text-rose-400 flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw size={11} />
                <span>전적 리셋</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="p-3 rounded-2xl bg-[#060a14] border border-white/5 text-center">
                <span className="text-xs text-slate-400 block mb-0.5 font-bold">스트리머</span>
                <span className="text-2xl font-black text-[#ffcc00]">
                  {score.streamerWins}승
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-[#060a14] border border-white/5 text-center">
                <span className="text-xs text-slate-400 block mb-0.5 font-bold">시청자 군단</span>
                <span className="text-2xl font-black text-cyan-400">
                  {score.viewersWins}승
                </span>
              </div>
            </div>

            {/* 렌주룰 핵심 요약 안내 */}
            <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-[11px] text-slate-300 space-y-1">
              <div className="font-black text-amber-300 flex items-center gap-1">
                <ShieldAlert size={13} />
                <span>오목 렌주룰 (Renju) 핵심 공식</span>
              </div>
              <p>• <strong>흑돌(선공)</strong>: 3-3, 4-4, 6목 이상 장목 금수 (정확히 5목만 승리)</p>
              <p>• <strong>백돌(후공)</strong>: 3-3, 4-4, 6목 이상 모두 허용되며 승리 인정</p>
            </div>
          </div>

        </div>
      </div>

      {/* ============================================================== */}
      {/* 선공 / 후공 추첨 모달 (가로 너비 슬림화 및 다크 배경 통일) */}
      {/* ============================================================== */}
      {isChoosingRole && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            backgroundColor: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(10px)'
          }}
          className="animate-in fade-in duration-200"
        >
          <div 
            style={{
              maxWidth: '380px',
              width: '90%',
              backgroundColor: '#0a0e1a',
              borderRadius: '28px',
              border: '3px solid #ffcc00',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 35px rgba(255, 204, 0, 0.35)',
              padding: '34px 24px',
              boxSizing: 'border-box'
            }}
            className="text-center relative overflow-hidden animate-in zoom-in-95 duration-200 mx-auto"
          >
            <h3 style={{ fontSize: '20px', fontWeight: '900', color: '#ffffff', marginBottom: '8px', wordBreak: 'keep-all' }}>
              스트리머의 선공 / 후공을 뽑습니다!
            </h3>
            <p style={{ fontSize: '13px', color: '#cbd5e1', marginBottom: '24px', lineHeight: 1.4 }}>
              <span style={{ color: '#ffcc00', fontWeight: 'bold' }}>흑돌</span>이 나오면 <strong style={{ color: '#ffffff' }}>스트리머 선공!</strong><br />
              <span style={{ color: '#94a3b8', fontWeight: 'bold' }}>백돌</span>이 나오면 <strong style={{ color: '#ffffff' }}>시청자 선공!</strong>
            </p>

            {/* 흑/백 셔플 박스 (배경을 어두운색으로 통일하여 눈부심 방지) */}
            <div 
              style={{
                width: '104px',
                height: '104px',
                margin: '0 auto 24px auto',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '52px',
                boxShadow: '0 12px 30px rgba(0, 0, 0, 0.8), 0 0 25px rgba(255, 204, 0, 0.3), inset 0 2px 6px rgba(255, 255, 255, 0.1)',
                border: '4px solid #ffcc00',
                backgroundColor: '#070b14', // 어두운 배경으로 완전 통일!
                transition: 'transform 0.1s ease'
              }}
            >
              {drawRollColor === 'black' ? (
                <span style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.8))' }}>⚫</span>
              ) : (
                <span style={{ filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.7))' }}>⚪</span>
              )}
            </div>

            <div 
              style={{
                fontSize: '13px',
                fontWeight: '900',
                color: '#ffcc00',
                letterSpacing: '0.15em'
              }}
              className="animate-pulse"
            >
              🎲 무작위 추첨 셔플 중...
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 게임 종료 & 승패 결과 모달 (둥근 테두리 및 선 강조 적용) */}
      {/* ============================================================== */}
      {gameState === 'ended' && gameResult && (
        <div 
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            backgroundColor: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(10px)'
          }}
          className="animate-in fade-in duration-200"
        >
          <div 
            style={{ 
              maxWidth: '440px', 
              width: '92%',
              backgroundColor: '#0a0e1a',
              borderRadius: '28px',
              border: gameResult.winner === 'streamer' 
                ? '3px solid #ffcc00' 
                : gameResult.winner === 'viewers' 
                  ? '3px solid #38bdf8' 
                  : '3px solid rgba(255, 255, 255, 0.4)',
              boxShadow: gameResult.winner === 'streamer'
                ? '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 35px rgba(255, 204, 0, 0.35)'
                : '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 35px rgba(56, 189, 248, 0.35)',
              padding: '36px 28px',
              boxSizing: 'border-box'
            }}
            className="text-center relative overflow-hidden animate-in zoom-in-95 duration-200 mx-auto"
          >
            {/* 상단 볼륨감 있는 황금빛/네온 트로피 아이콘 박스 */}
            <div 
              style={{
                width: '84px',
                height: '84px',
                margin: '0 auto 16px auto',
                borderRadius: '24px',
                backgroundColor: gameResult.winner === 'streamer' ? 'rgba(255, 204, 0, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                border: gameResult.winner === 'streamer' ? '2px solid #ffcc00' : '2px solid #38bdf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '44px',
                boxShadow: gameResult.winner === 'streamer' 
                  ? '0 10px 25px rgba(255, 204, 0, 0.3), inset 0 2px 4px rgba(255, 255, 255, 0.2)' 
                  : '0 10px 25px rgba(56, 189, 248, 0.3), inset 0 2px 4px rgba(255, 255, 255, 0.2)'
              }}
            >
              {gameResult.winner === 'streamer' ? '🏆' : gameResult.winner === 'viewers' ? '🎉' : '🤝'}
            </div>

            <p 
              style={{
                fontSize: '12px',
                fontWeight: '900',
                color: gameResult.winner === 'streamer' ? '#ffcc00' : '#38bdf8',
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                marginBottom: '6px'
              }}
            >
              오목 게임 종료
            </p>

            <h2 
              style={{
                fontSize: '28px',
                fontWeight: '900',
                color: '#ffffff',
                marginBottom: '16px',
                letterSpacing: '-0.02em',
                wordBreak: 'keep-all'
              }}
            >
              {gameResult.winner === 'streamer' ? '👑 스트리머 승리!' : gameResult.winner === 'viewers' ? '👥 시청자 군단 승리!' : '무승부!'}
            </h2>

            {/* 승리 / 패배 사유(Reason) 상세 안내 카드 */}
            <div 
              style={{
                backgroundColor: (gameResult.type === 'timeout' || gameResult.type === 'viewer_timeout') ? 'rgba(239, 68, 68, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                border: (gameResult.type === 'timeout' || gameResult.type === 'viewer_timeout') ? '1.5px solid rgba(239, 68, 68, 0.5)' : '1px solid rgba(255, 255, 255, 0.15)',
                borderRadius: '18px',
                padding: '14px 16px',
                marginBottom: '26px'
              }}
            >
              {gameResult.type === 'timeout' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: '900', color: '#f87171', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    ⏰ 스트리머 착수 20초 제한시간 초과!
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#e2e8f0', lineHeight: 1.4 }}>
                    스트리머가 20초 이내에 돌을 놓지 않아 시청자가 승리했습니다.
                  </span>
                </div>
              ) : gameResult.type === 'viewer_timeout' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: '900', color: '#ffcc00', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    🗳️ 시청자 20초 투표 없음 (시간 초과)!
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#e2e8f0', lineHeight: 1.4 }}>
                    시청자 투표가 0표로 마감되어 스트리머가 승리했습니다.
                  </span>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: '900', color: '#ffcc00' }}>
                    🎯 5목 연속 완성!
                  </span>
                  <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#e2e8f0', lineHeight: 1.4 }}>
                    {gameResult.reason}
                  </span>
                </div>
              )}
            </div>

            {/* 하단 모달 액션 버튼 2종 */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                type="button"
                onClick={() => setGameState('idle')}
                style={{
                  flex: '1',
                  padding: '14px 0',
                  borderRadius: '16px',
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#cbd5e1',
                  fontSize: '14px',
                  fontWeight: 'bold',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease'
                }}
                className="hover:bg-white/15 active:scale-95"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={startNewGame}
                style={{
                  flex: '1.3',
                  padding: '14px 0',
                  borderRadius: '16px',
                  backgroundColor: '#ffcc00',
                  border: 'none',
                  color: '#000000',
                  fontSize: '14px',
                  fontWeight: '900',
                  cursor: 'pointer',
                  boxShadow: '0 8px 20px rgba(255, 204, 0, 0.4)',
                  transition: 'all 0.15s ease'
                }}
                className="hover:bg-[#ffd52e] active:scale-95"
              >
                한 판 더 하기!
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
