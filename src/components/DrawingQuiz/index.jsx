import React, { useState, useEffect, useRef, useCallback } from 'react';
import CanvasBoard from './CanvasBoard';
import SidePanel from './SidePanel';
import BottomBar from './BottomBar';
import { getRandomWord } from '../../utils/wordBank';
import { formatWordHint, isKoreanWord, isAnswerMatch } from '../../utils/hangul';
import { chatBridge } from '../../services/chatBridge';
import { sounds } from '../../utils/soundEffects';
import confetti from 'canvas-confetti';
import { Clock, HelpCircle, Trophy, Sparkles, Award, Settings } from 'lucide-react';

const STORAGE_KEY_QUIZ = 'cheesepot_quiz_state';

const getInitialQuizState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_QUIZ);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to load quiz state', e);
  }
  return null;
};

export default function DrawingQuiz() {
  const initialSaved = getInitialQuizState();

  // Game Settings
  const [gameSettings, setGameSettings] = useState(initialSaved?.gameSettings || {
    totalRounds: 10, // 5, 10, 15, 'unlimited'
    roundDuration: 60, // 30, 60, 90, 120
    enableHints: true, // true, false
    allowAliases: true, // true (약어/동의어 허용) | false (등록된 단어만)
    difficultyMode: 'general', // 'general' | 'expert'
    wordMode: 'system', // 'system' | 'streamer' | 'viewer'
    viewerDuration: 30, // 30 (30초) | 60 (1분) | 180 (3분)
    winCondition: 'single', // 'single' (1명 즉시 통과) | 'top5' (5명 순위전)
    panelPosition: 'left' // 'left' | 'right'
  });

  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Current Game State & Phases
  // quizPhase: 'idle' | 'system_picking' | 'streamer_input' | 'viewer_collecting' | 'drawing'
  const [quizPhase, setQuizPhase] = useState(initialSaved?.quizPhase || 'idle');
  const [systemPickTimer, setSystemPickTimer] = useState(
    typeof initialSaved?.systemPickTimer === 'number' ? initialSaved.systemPickTimer : 10
  );
  const [viewerCollectTimer, setViewerCollectTimer] = useState(
    typeof initialSaved?.viewerCollectTimer === 'number' ? initialSaved.viewerCollectTimer : 30
  );

  const [currentRound, setCurrentRound] = useState(initialSaved?.currentRound || 1);
  const [isQuizActive, setIsQuizActive] = useState(Boolean(initialSaved?.isQuizActive));
  const [currentWord, setCurrentWord] = useState(initialSaved?.currentWord || '');
  const [wordChoices, setWordChoices] = useState(initialSaved?.wordChoices || []);
  const [viewerSuggestions, setViewerSuggestions] = useState(initialSaved?.viewerSuggestions || []);
  const [timeLeft, setTimeLeft] = useState(
    typeof initialSaved?.timeLeft === 'number' ? initialSaved.timeLeft : 60
  );
  const [hintLevel, setHintLevel] = useState(initialSaved?.hintLevel || 0); // 0: None, 1: Length, 2: Choseong, 3: First Char
  const [winners, setWinners] = useState(initialSaved?.winners || []);
  const [cumulativeWinners, setCumulativeWinners] = useState(initialSaved?.cumulativeWinners || []);
  const [lastWinner, setLastWinner] = useState(null);
  const [totalScores, setTotalScores] = useState(initialSaved?.totalScores || {});
  const [isGameOver, setIsGameOver] = useState(Boolean(initialSaved?.isGameOver));

  // 퀴즈 상태 변경 시 localStorage에 저장
  useEffect(() => {
    try {
      const stateToSave = {
        gameSettings,
        quizPhase,
        systemPickTimer,
        viewerCollectTimer,
        currentRound,
        isQuizActive,
        currentWord,
        wordChoices,
        viewerSuggestions,
        timeLeft,
        hintLevel,
        winners,
        totalScores,
        isGameOver
      };
      localStorage.setItem(STORAGE_KEY_QUIZ, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Failed to save quiz state', e);
    }
  }, [gameSettings, quizPhase, systemPickTimer, viewerCollectTimer, currentRound, isQuizActive, currentWord, wordChoices, viewerSuggestions, timeLeft, hintLevel, winners, totalScores, isGameOver]);

  // Drawing Tools State
  const [tool, setTool] = useState('brush'); // 'brush' | 'eraser' | 'fill' | 'shape'
  const [brushType, setBrushType] = useState('smooth'); // 'smooth' | 'pixel'
  const [color, setColor] = useState('#000000');
  const [opacity, setOpacity] = useState(1.0);
  const [lineWidth, setLineWidth] = useState(6);
  const [shapeType, setShapeType] = useState('circle');
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const historyActionsRef = useRef(null);

  // Pick 3 random words for system choices based on difficultyMode
  const pickNewWordChoices = useCallback(() => {
    const mode = gameSettings.difficultyMode || 'general';
    const choices = [];
    let attempts = 0;
    while (choices.length < 3 && attempts < 40) {
      attempts++;
      const word = getRandomWord(mode);
      if (!choices.includes(word)) {
        choices.push(word);
      }
    }
    setWordChoices(choices);
    if (choices.length > 0) {
      setCurrentWord(choices[0]);
    }
    return choices;
  }, [gameSettings.difficultyMode]);

  // Global Keyboard Shortcuts (Ctrl+Z for Undo, Ctrl+Y or Ctrl+Shift+Z for Redo)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' || e.key === 'Z') {
          if (e.shiftKey) {
            e.preventDefault();
            historyActionsRef.current?.redo();
          } else {
            e.preventDefault();
            historyActionsRef.current?.undo();
          }
        } else if (e.key === 'y' || e.key === 'Y') {
          e.preventDefault();
          historyActionsRef.current?.redo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Start Drawing Phase with chosen word
  const startDrawingPhase = useCallback((wordToUse) => {
    sounds.playClick();
    setCurrentWord(wordToUse);
    setTimeLeft(gameSettings.roundDuration);
    setHintLevel(0);
    setWinners([]);
    setLastWinner(null);
    setIsGameOver(false);
    setIsQuizActive(true);
    setQuizPhase('drawing');

    if (historyActionsRef.current?.clearCanvas) {
      historyActionsRef.current.clearCanvas();
    }

    chatBridge.emitMessage('시스템 봇', `🎨 [ROUND ${currentRound}] 그림 퀴즈가 시작되었습니다! 정답을 맞혀보세요!`);
  }, [currentRound, gameSettings.roundDuration]);

  // Trigger Viewer Lottery (when viewer timer expires or streamer clicks instant lottery)
  const triggerViewerLottery = useCallback(() => {
    sounds.playWin();
    if (viewerSuggestions.length > 0) {
      const picked = viewerSuggestions[Math.floor(Math.random() * viewerSuggestions.length)];
      chatBridge.emitMessage('시스템 봇', `🎉 [${picked.user}] 님의 제시어 '${picked.word}'이(가) 이번 문제로 당첨되었습니다!`);
      startDrawingPhase(picked.word);
    } else {
      const fallback = getRandomWord(gameSettings.difficultyMode || 'general');
      chatBridge.emitMessage('시스템 봇', `시청자 제시어가 없어 시스템 단어 '${fallback}'(으)로 퀴즈를 시작합니다!`);
      startDrawingPhase(fallback);
    }
  }, [viewerSuggestions, gameSettings.difficultyMode, startDrawingPhase]);

  // Initiate a round: Enters respective mode flow
  const initiateRound = useCallback((roundNum = 1, isNewGame = false) => {
    if (isNewGame || roundNum === 1) {
      setWinners([]);
      setLastWinner(null);
      setCumulativeWinners([]);
      setTotalScores({});
    } else {
      setWinners([]); // 이번 라운드 정답자만 리셋 (누적 정답자는 유지!)
      setLastWinner(null);
    }
    sounds.playClick();
    setCurrentRound(roundNum);
    setWinners([]);
    setLastWinner(null);
    setCurrentWord('');
    setHintLevel(0);
    setIsGameOver(false);

    if (gameSettings.wordMode === 'system') {
      // 10초 선택 단계
      const mode = gameSettings.difficultyMode || 'general';
      const choices = [];
      let attempts = 0;
      while (choices.length < 3 && attempts < 40) {
        attempts++;
        const word = getRandomWord(mode);
        if (!choices.includes(word)) choices.push(word);
      }
      setWordChoices(choices);
      setCurrentWord('');
      setSystemPickTimer(10);
      setQuizPhase('system_picking');
      chatBridge.emitMessage('시스템 봇', `⏳ [ROUND ${roundNum}] 스트리머가 10초 동안 제시어 3개 중 하나를 선택합니다!`);
    } else if (gameSettings.wordMode === 'streamer') {
      // 스트리머 직접 입력 단계
      setQuizPhase('streamer_input');
    } else if (gameSettings.wordMode === 'viewer') {
      // 시청자 문제 모집 단계
      setViewerSuggestions([]);
      const dur = gameSettings.viewerDuration || 30;
      setViewerCollectTimer(dur);
      setQuizPhase('viewer_collecting');
      const timeStr = dur >= 60 ? `${Math.floor(dur / 60)}분` : `${dur}초`;
      chatBridge.emitMessage('시스템 봇', `📢 [ROUND ${roundNum}] 시청자 퀴즈 문제 모집 시작! 앞으로 ${timeStr} 동안 채팅창에 '!정답 [문제]'를 입력해주세요!`);
    }
  }, [gameSettings.difficultyMode, gameSettings.wordMode, gameSettings.viewerDuration]);

  // Stop / Pause Game
  const stopGame = useCallback(() => {
    sounds.playClick();
    setIsQuizActive(false);
    setQuizPhase('idle');
    setCurrentWord('');
    setHintLevel(0);
    setWinners([]);
    setLastWinner(null);
    setCumulativeWinners([]);
    setTotalScores({});
    setCurrentRound(1);
    setIsGameOver(false);
    try {
      localStorage.removeItem(STORAGE_KEY_QUIZ);
    } catch {}
    chatBridge.emitMessage('시스템 봇', '게임이 종료되었습니다. 점수 및 정답자 기록이 초기화되었습니다.');
  }, []);

  // Advance to next question
  const nextQuestion = useCallback(() => {
    sounds.playPop();
    const nextR = currentRound + 1;
    if (gameSettings.totalRounds !== 'unlimited' && nextR > gameSettings.totalRounds) {
      sounds.playWin();
      setIsQuizActive(false);
      setIsGameOver(true);
      setQuizPhase('idle');
      setLastWinner(null);
      setCurrentWord('');
      setHintLevel(0);
      confetti({ particleCount: 200, spread: 100, origin: { y: 0.5 } });
      return;
    }
    initiateRound(nextR);
  }, [currentRound, gameSettings.totalRounds, initiateRound]);

  // Timer 1: System 10s Pick Timer
  useEffect(() => {
    if (quizPhase !== 'system_picking') return;

    if (systemPickTimer <= 0) {
      // 10초 만료: 3개 중 랜덤 선택 후 즉시 drawing 시작!
      if (wordChoices.length > 0) {
        const randomWord = wordChoices[Math.floor(Math.random() * wordChoices.length)];
        chatBridge.emitMessage('시스템 봇', `⏰ 10초가 지나 '${randomWord}'(으)로 자동 지정되었습니다!`);
        startDrawingPhase(randomWord);
      }
      return;
    }

    const timer = setInterval(() => {
      setSystemPickTimer((prev) => {
        if (prev <= 4 && prev > 1) {
          sounds.playCountdown();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quizPhase, systemPickTimer, wordChoices, startDrawingPhase]);

  // Timer 2: Viewer Collect Timer (30s / 60s / 180s)
  useEffect(() => {
    if (quizPhase !== 'viewer_collecting') return;

    if (viewerCollectTimer <= 0) {
      // 모집 시간 종료: 자동 추첨
      triggerViewerLottery();
      return;
    }

    const timer = setInterval(() => {
      setViewerCollectTimer((prev) => {
        if (prev <= 5 && prev > 1) {
          sounds.playCountdown();
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quizPhase, viewerCollectTimer, triggerViewerLottery]);

  // Timer 3: In-Game Drawing Countdown Logic
  useEffect(() => {
    if (quizPhase !== 'drawing' || !isQuizActive) return;

    if (timeLeft <= 0) {
      sounds.playTimeOver();
      setIsQuizActive(false);
      chatBridge.emitMessage('시스템 봇', `⏰ 시간 초과! 이번 문제의 정답은 '${currentWord}' 였습니다.`);
      const curWinners = stateRef.current.winners || [];
      if (curWinners.length === 0) {
        setLastWinner({ noWinner: true, word: currentWord });
      }
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 6 && prev > 1) {
          sounds.playCountdown();
        }

        if (gameSettings.enableHints && currentWord) {
          const elapsed = gameSettings.roundDuration - (prev - 1);
          const isKor = isKoreanWord(currentWord);

          if (isKor) {
            // 한글 3단계 (30%, 60%, 80%)
            if (elapsed >= Math.floor(gameSettings.roundDuration * 0.8) && hintLevel < 3) {
              setHintLevel(3);
            } else if (elapsed >= Math.floor(gameSettings.roundDuration * 0.6) && hintLevel < 2) {
              setHintLevel(2);
            } else if (elapsed >= Math.floor(gameSettings.roundDuration * 0.3) && hintLevel < 1) {
              setHintLevel(1);
            }
          } else {
            // 영문 2단계 (40%, 70%) - 2단계로 종료
            if (elapsed >= Math.floor(gameSettings.roundDuration * 0.7) && hintLevel < 2) {
              setHintLevel(2);
            } else if (elapsed >= Math.floor(gameSettings.roundDuration * 0.4) && hintLevel < 1) {
              setHintLevel(1);
            }
          }
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [quizPhase, isQuizActive, timeLeft, gameSettings.roundDuration, gameSettings.enableHints, hintLevel, currentWord]);

  
  // 최신 상태를 참조하는 stateRef (클로저 및 타이머 렌더링에 의한 리스너 재등록 끊김 방지!)
  const stateRef = useRef({});
  stateRef.current = {
    quizPhase,
    isQuizActive,
    currentWord,
    winners,
    gameSettings,
    timeLeft,
    currentRound,
    nextQuestion
  };

  // Global Chat Listener for Answers & Viewer Suggestions (Robust 100% Reliability)
  useEffect(() => {
    const unsub = chatBridge.subscribe((chatEvent) => {
      // 시스템 봇이나 시스템 안내 메시지는 퀴즈 정답/제시어 판정에서 원천 제외
      if (
        chatEvent.isSystem ||
        chatEvent.nickname === '시스템 봇' ||
        chatEvent.nickname === '시스템' ||
        !chatEvent.message
      ) {
        return;
      }

      const msg = (chatEvent.message || '').trim();
      const {
        quizPhase: curPhase,
        isQuizActive: curActive,
        currentWord: curWord,
        winners: curWinners,
        gameSettings: curSettings,
        timeLeft: curTimeLeft,
        nextQuestion: doNextQuestion
      } = stateRef.current;

      // Case 1: 시청자 문제 모집 중일 때 (!정답 [단어] 또는 !제시어 [단어] 또는 단어)
      if (curPhase === 'viewer_collecting') {
        let suggestionWord = null;
        if (msg.startsWith('!정답 ') || msg.startsWith('!정답')) {
          suggestionWord = msg.replace(/^!?정답\s*/, '').trim();
        } else if (msg.startsWith('!제시어 ') || msg.startsWith('!단어 ')) {
          suggestionWord = msg.replace(/^!제시어\s*|^!단어\s*/, '').trim();
        }

        if (suggestionWord && suggestionWord.length >= 1 && suggestionWord.length <= 15) {
          sounds.playPop();
          setViewerSuggestions((prev) => [
            { word: suggestionWord, user: chatEvent.nickname || '시청자' },
            ...prev.slice(0, 49)
          ]);
        }
        return;
      }

      // Case 2: 본 게임 진행 중일 때 정답 검사
      if (curPhase === 'drawing' && curActive && curWord) {
        // 시청자가 '!정답 고양이' 또는 그냥 '고양이'로 쳐도 모두 정답으로 인식!
        let submittedAnswer = msg.replace(/^!?정답\s*:?\s*/i, '').replace(/^!/, '').trim();

        if (isAnswerMatch(submittedAnswer, curWord, curSettings.allowAliases)) {
          // 이미 이번 라운드에서 정답을 맞춘 시청자면 중복 통과 방지
          if (curWinners.some((w) => w.nickname === chatEvent.nickname)) {
            return;
          }

          const timeTaken = Math.max(1, (curSettings.roundDuration || 60) - curTimeLeft);
          const currentRank = curWinners.length + 1;
          const pointsAwarded = Math.max(12 - currentRank * 2, 2);

          const newWinner = {
            nickname: chatEvent.nickname || '익명시청자',
            rank: currentRank,
            timeTaken,
            points: pointsAwarded,
            word: curWord
          };

          // 1. 이번 라운드 정답자 목록 업데이트
          setWinners((prev) => {
            if (prev.some((w) => w.nickname === newWinner.nickname)) return prev;
            return [...prev, newWinner];
          });

          // 2. 게임 중 계속 유지되는 누적 정답자 명단 업데이트 (점수 높은 순 정렬)
          setCumulativeWinners((prev) => {
            const existingIdx = prev.findIndex((w) => w.nickname === newWinner.nickname);
            let updatedList = [];
            if (existingIdx !== -1) {
              const old = prev[existingIdx];
              const updatedItem = {
                ...old,
                totalScore: (old.totalScore || 0) + pointsAwarded,
                winCount: (old.winCount || 0) + 1,
                lastWord: curWord
              };
              updatedList = [...prev];
              updatedList[existingIdx] = updatedItem;
            } else {
              updatedList = [
                ...prev,
                {
                  nickname: newWinner.nickname,
                  totalScore: pointsAwarded,
                  winCount: 1,
                  lastWord: curWord
                }
              ];
            }
            return updatedList.sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0));
          });

          // 2. 화면 상단 정답자 배너 노출
          setLastWinner(newWinner);

          // 3. 누적 점수 반영
          setTotalScores((prev) => ({
            ...prev,
            [newWinner.nickname]: (prev[newWinner.nickname] || 0) + pointsAwarded
          }));

          // 4. 축하 사운드 & 폭죽
          sounds.playCorrect();
          confetti({
            particleCount: 120,
            spread: 80,
            origin: { y: 0.55 }
          });

          // 5. 다음 문제 전환 처리
          if (curSettings.winCondition === 'single') {
            // 1명 즉시 통과 모드: 즉시 퀴즈 종료 플래그 후 3.5초 뒤 다음 문제로 자동 전환!
            setIsQuizActive(false);
            setTimeout(() => {
              stateRef.current.nextQuestion?.();
            }, 3500);
          } else if (curSettings.winCondition === 'top5' && (curWinners.length + 1) >= 5) {
            // 5명 순위전: 5명 만석 시 4초 뒤 다음 문제 전환!
            setIsQuizActive(false);
            setTimeout(() => {
              stateRef.current.nextQuestion?.();
            }, 4000);
          }
        }
      }
    });

    return () => unsub();
  }, []); // 의존성 빈 배열로 영구 유지 (stateRef로 최신 상태 100% 읽음!)

  // Simulate Answer during drawing phase
  const simulateAnswer = (targetWord) => {
    if (!targetWord) return;
    const mockUsers = ['눈치빠른치수', '그림마스터', '채팅의신', '새벽러', '행복한치즈'];
    const randomUser = mockUsers[Math.floor(Math.random() * mockUsers.length)];
    chatBridge.emitMessage(randomUser, `!정답 ${targetWord}`);
  };

  // Simulate Viewer Suggestion during collecting phase
  const simulateViewerSuggestion = () => {
    const mockWords = ['마라탕', '치킨', '피자', '포켓몬스터', '원피스', '철권', '마인크래프트', '햄스터', '신라면', '슬램덩크'];
    const randomWord = mockWords[Math.floor(Math.random() * mockWords.length)];
    const randomUser = ['치즈냥이', '도네천사', '트수출신치수', '새벽러'][Math.floor(Math.random() * 4)];
    chatBridge.emitMessage(randomUser, `!정답 ${randomWord}`);
  };

  // Render Hint Text
  const renderHint = () => {
    if (quizPhase !== 'drawing') {
      if (quizPhase === 'system_picking' || quizPhase === 'streamer_input' || quizPhase === 'viewer_collecting') {
        return '제시어 선택 중';
      }
      return '대기 중';
    }
    if (!currentWord) return '대기 중';
    if (!gameSettings.enableHints) return '힌트 꺼짐';
    return formatWordHint(currentWord, hintLevel);
  };

  return (
    <div className={`flex gap-2.5 w-full h-full min-h-0 max-w-[1920px] mx-auto select-none overflow-hidden ${
      gameSettings.panelPosition === 'right' ? 'flex-row-reverse' : 'flex-row'
    }`}>
      {/* LEFT COLUMN: 방송채팅, 정답자, 스트리머정답, 퀴즈설정 (as in user diagram) */}
      <SidePanel
        currentWord={currentWord}
        setCurrentWord={setCurrentWord}
        wordChoices={wordChoices}
        onSelectWordChoice={setCurrentWord}
        onRefreshChoices={pickNewWordChoices}
        onSetDifficulty={(mode) => setGameSettings((prev) => ({ ...prev, difficultyMode: mode }))}
        gameSettings={gameSettings}
        winners={winners}
        cumulativeWinners={cumulativeWinners}
        totalScores={totalScores}
        viewerSuggestions={viewerSuggestions}
        onSelectSuggestion={setCurrentWord}
        isQuizActive={isQuizActive}
        quizPhase={quizPhase}
        systemPickTimer={systemPickTimer}
        viewerCollectTimer={viewerCollectTimer}
        onStartGame={() => initiateRound(1, true)}
        onNextQuestion={nextQuestion}
        onStopGame={stopGame}
        onSelectSystemWord={(word) => startDrawingPhase(word)}
        onConfirmStreamerWord={(word) => startDrawingPhase(word)}
        onTriggerViewerLottery={triggerViewerLottery}
        onSetViewerDuration={(dur) => setGameSettings((prev) => ({ ...prev, viewerDuration: dur }))}
        onSimulateAnswer={simulateAnswer}
        onSimulateViewerSuggestion={simulateViewerSuggestion}
        onOpenSettings={() => setShowSettingsModal(true)}
      />

      {/* RIGHT COLUMN: Top Status Bar + Center Canvas + Bottom Tool Bar (as in user diagram) */}
      <div 
        style={{
          flex: '1 1 0%',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          height: '100%',
          minWidth: 0,
          minHeight: 0,
          overflow: 'hidden'
        }}
      >
        {/* 1. TOP BAR (High Contrast Dark Theme): 라운드, 남은시간, 힌트표시 */}
        <div 
          style={{
            flexShrink: 0,
            height: '52px',
            backgroundColor: '#0a0f1d',
            border: '1.5px solid rgba(255, 255, 255, 0.12)'
          }}
          className="px-4 flex items-center justify-between gap-4 rounded-xl shadow-xl font-bold select-none"
        >
          {/* Round Counter */}
          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-black text-xs border border-amber-500/40 shadow-sm">
              ROUND {currentRound} {gameSettings.totalRounds !== 'unlimited' && `/ ${gameSettings.totalRounds}`}
            </span>
            <span className="text-xs text-slate-300 font-bold hidden sm:inline">
              {gameSettings.winCondition === 'top5' ? '선착순 5명 순위전 🏆' : '1명 즉시 통과 ⚡'}
            </span>
          </div>

          {/* Timer & Hint in Center (High Contrast) */}
          <div className="flex items-center gap-3">
            {/* 남은 시간 */}
            <div 
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg border shadow-sm transition-colors ${
                timeLeft <= 10 && isQuizActive 
                  ? 'bg-red-500/25 border-red-500/50 text-red-300 animate-pulse' 
                  : 'bg-slate-900 border-amber-500/30 text-white'
              }`}
            >
              <Clock size={16} className={timeLeft <= 10 && isQuizActive ? 'text-red-400' : 'text-amber-400'} />
              <span className="text-[11px] text-slate-400 font-bold">시간</span>
              <span className={`font-mono text-base font-black ${
                timeLeft <= 10 && isQuizActive ? 'text-red-300' : 'text-amber-300'
              }`}>
                {timeLeft}초
              </span>
            </div>

            {/* 시청자용 힌트 (배경과 100% 뚜렷하게 대비되는 시안/골드 네온 박스) */}
            <div className="flex items-center gap-2.5 bg-slate-900 px-4 py-1.5 rounded-lg border border-cyan-500/40 shadow-sm">
              <HelpCircle size={15} className="text-cyan-400 shrink-0" />
              <span className="text-xs text-cyan-300 font-bold">힌트:</span>
              <span className="text-base font-black tracking-widest text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">
                {renderHint()}
              </span>
            </div>
          </div>

          {/* Top Leader Score */}
          <div className="flex items-center gap-2 bg-slate-900 px-3 py-1 rounded-lg border border-purple-500/30 shadow-sm">
            <Award size={16} className="text-purple-400 shrink-0" />
            <div className="text-right">
              <span className="text-[10px] text-purple-300 block leading-tight font-bold">현재 1위</span>
              <span className="text-xs font-black text-white">
                {Object.keys(totalScores).length > 0
                  ? Object.entries(totalScores).sort((a, b) => b[1] - a[1])[0][0] + ` (${Object.entries(totalScores).sort((a, b) => b[1] - a[1])[0][1]}점)`
                  : '기록 없음'}
              </span>
            </div>
          </div>
        </div>

        {/* 정답자 탄생 축하 골드 배너 또는 시간 초과 (정답자 없음) 배너 */}
        {lastWinner && (
          lastWinner.noWinner ? (
            <div 
              style={{
                backgroundColor: 'rgba(239, 68, 68, 0.15)',
                border: '2px solid rgba(239, 68, 68, 0.6)',
                boxShadow: '0 0 25px rgba(239, 68, 68, 0.25)'
              }}
              className="flex-shrink-0 px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 animate-fade-in text-white select-none backdrop-blur-md"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-2xl animate-bounce">⏰</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-red-500/80 text-white text-[11px] font-black">
                      시간 초과
                    </span>
                    <span className="text-xs text-red-300 font-bold">
                      제한 시간이 모두 끝났습니다!
                    </span>
                  </div>
                  <div className="text-base font-black text-white mt-0.5">
                    아쉽게도 <strong className="text-red-400 font-black">정답자가 없습니다!</strong> 이번 문제의 정답은 <strong className="text-amber-300 underline underline-offset-4 decoration-amber-400">[{lastWinner.word}]</strong> 였습니다.
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  sounds.playPop();
                  nextQuestion();
                }}
                className="btn-cheese px-4 py-2 text-xs font-black text-[#080c16] flex items-center gap-1.5 shadow-lg shadow-amber-400/40 cursor-pointer"
              >
                <Sparkles size={14} />
                <span>
                  {gameSettings.totalRounds !== 'unlimited' && currentRound >= gameSettings.totalRounds
                    ? '최종 결과 보기 🏆'
                    : '다음 문제 시작 ⚡'}
                </span>
              </button>
            </div>
          ) : (
            <div 
              style={{
                backgroundColor: 'rgba(255, 204, 0, 0.15)',
                border: '2px solid #ffcc00',
                boxShadow: '0 0 25px rgba(255, 204, 0, 0.3)'
              }}
              className="flex-shrink-0 px-4 py-2.5 rounded-xl flex items-center justify-between gap-3 animate-fade-in text-white select-none backdrop-blur-md"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-2xl animate-bounce">🎉</span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-amber-400 text-black text-[11px] font-black">
                      {lastWinner.rank === 1 ? '1등 정답자 탄생!' : `${lastWinner.rank}등 정답!`}
                    </span>
                    <span className="text-xs text-amber-200 font-bold">
                      {lastWinner.timeTaken}초 만에 정답!
                    </span>
                  </div>
                  <div className="text-base font-black text-white mt-0.5">
                    <strong className="text-[#ffcc00]">{lastWinner.nickname}</strong>님이 정답 <strong className="text-amber-300 underline underline-offset-4 decoration-amber-400">[{lastWinner.word}]</strong>을(를) 맞췄습니다! (+{lastWinner.points}점)
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  sounds.playPop();
                  nextQuestion();
                }}
                className="btn-cheese px-4 py-2 text-xs font-black text-[#080c16] flex items-center gap-1.5 shadow-lg shadow-amber-400/40 cursor-pointer"
              >
                <Sparkles size={14} />
                <span>
                  {gameSettings.totalRounds !== 'unlimited' && currentRound >= gameSettings.totalRounds
                    ? '최종 결과 보기 🏆'
                    : '다음 문제 시작 ⚡'}
                </span>
              </button>
            </div>
          )
        )}

        {/* 2. CENTER: 캔버스 (대형 스케치북, 항상 보이고 언제든 드로잉 가능!) */}
        <div 
          style={{
            flex: '1 1 0%',
            minHeight: 0,
            minWidth: 0,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden'
          }}
          className="w-full"
        >
          <CanvasBoard
            tool={tool}
            brushType={brushType}
            color={color}
            opacity={opacity}
            lineWidth={lineWidth}
            shapeType={shapeType}
            setCanUndo={setCanUndo}
            setCanRedo={setCanRedo}
            onRegisterHistoryActions={(actions) => {
              historyActionsRef.current = actions;
            }}
            isQuizActive={isQuizActive}
          />
        </div>

        {/* 3. BOTTOM BAR (Green block): 팔레트 및 도구설정 + 되돌리기/다시실행 */}
        <div style={{ flexShrink: 0 }} className="w-full">
          <BottomBar
            tool={tool}
            setTool={setTool}
            brushType={brushType}
            setBrushType={setBrushType}
            color={color}
            setColor={setColor}
            opacity={opacity}
            setOpacity={setOpacity}
            lineWidth={lineWidth}
            setLineWidth={setLineWidth}
            shapeType={shapeType}
            setShapeType={setShapeType}
            undo={() => historyActionsRef.current?.undo()}
            redo={() => historyActionsRef.current?.redo()}
            canUndo={canUndo}
            canRedo={canRedo}
            clearCanvas={() => historyActionsRef.current?.clearCanvas()}
          />
        </div>
      </div>

      {/* Quiz Game Over Modal (전체 라운드 종료 시 최종 1등 축하 화면) */}
      {isGameOver && (() => {
        const rankedList = cumulativeWinners.length > 0
          ? [...cumulativeWinners].sort((a, b) => (b.totalScore || 0) - (a.totalScore || 0))
          : Object.entries(totalScores)
              .sort((a, b) => b[1] - a[1])
              .map(([nickname, totalScore]) => ({ nickname, totalScore, winCount: null }));
        const champion = rankedList[0] || null;

        return (
          <div
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in select-none"
          >
            <div
              style={{
                maxWidth: '460px',
                width: '100%',
                backgroundColor: '#0b1120',
                border: '3px solid #ffcc00',
                boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95), 0 0 35px rgba(255, 204, 0, 0.35)'
              }}
              className="rounded-3xl p-7 text-center relative overflow-hidden"
            >
              <div
                style={{ backgroundColor: 'rgba(255, 204, 0, 0.15)', border: '2px solid #ffcc00' }}
                className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center text-4xl mb-4 shadow-lg"
              >
                👑
              </div>
              <p className="text-xs font-black text-[#ffcc00] tracking-widest uppercase mb-1">
                그림 퀴즈 전체 라운드 종료!
              </p>

              {champion ? (
                <>
                  <h2 className="text-2xl font-black text-white mt-1 mb-2">
                    최종 우승자는 <span className="text-[#ffcc00]">{champion.nickname}</span> 님! 🎉
                  </h2>
                  <p className="text-sm text-slate-300 mb-5">
                    총 <strong className="text-[#ffcc00] font-black">{champion.totalScore}점</strong>
                    {champion.winCount ? ` (${champion.winCount}문제 정답)` : ''}으로 1등을 차지했습니다! 축하합니다!
                  </p>

                  {rankedList.length > 1 && (
                    <div
                      style={{ backgroundColor: '#060a14', border: '1px solid rgba(255,255,255,0.12)' }}
                      className="rounded-2xl p-3 mb-5 flex flex-col gap-1.5 text-left"
                    >
                      <div className="text-[11px] font-black text-slate-400 mb-0.5 flex items-center gap-1">
                        <Trophy size={12} className="text-[#ffcc00]" />
                        <span>최종 순위 요약</span>
                      </div>
                      {rankedList.slice(0, 5).map((r, idx) => (
                        <div
                          key={r.nickname + idx}
                          className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded-lg bg-white/5"
                        >
                          <div className="flex items-center gap-2">
                            <span
                              style={{
                                backgroundColor: idx === 0 ? '#ffcc00' : idx === 1 ? '#e2e8f0' : idx === 2 ? '#b45309' : '#1e293b',
                                color: idx <= 1 ? '#080c16' : '#ffffff'
                              }}
                              className="w-5 h-5 rounded-full flex items-center justify-center font-black text-[11px]"
                            >
                              {idx + 1}
                            </span>
                            <span className="font-bold text-white">{r.nickname}</span>
                          </div>
                          <span className="font-black text-[#ffcc00]">
                            {r.totalScore}점{r.winCount ? ` (${r.winCount}회)` : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <>
                  <h2 className="text-xl font-black text-white mt-1 mb-2">
                    그림 퀴즈가 종료되었습니다!
                  </h2>
                  <p className="text-sm text-slate-300 mb-6">
                    아쉽게도 이번 게임에서는 정답자가 나오지 않았습니다.
                  </p>
                </>
              )}

              <button
                type="button"
                onClick={() => {
                  sounds.playPop();
                  setIsGameOver(false);
                }}
                className="btn-cheese w-full py-3 rounded-2xl text-sm font-black shadow-xl shadow-amber-500/30 cursor-pointer"
              >
                확인 (대기 화면으로)
              </button>
            </div>
          </div>
        );
      })()}

      {/* Quiz Settings Modal (Opened from Section 4: 퀴즈설정) */}
      {showSettingsModal && (
        <div
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          className="fixed inset-0 z-50 backdrop-blur-md flex items-center justify-center p-4 select-none animate-fade-in"
        >
          <div 
            style={{ 
              maxWidth: '560px', 
              width: '100%', 
              margin: 'auto',
              backgroundColor: '#0d1322',
              border: '2px solid rgba(255, 255, 255, 0.15)',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.9), 0 0 30px rgba(255, 204, 0, 0.1)'
            }}
            className="p-5 flex flex-col gap-3 rounded-2xl text-white max-h-[92vh] overflow-y-auto custom-scrollbar"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Settings size={18} className="text-[#ffcc00]" />
                <span>그림 퀴즈 게임 설정</span>
              </h3>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer text-sm font-bold transition-all"
              >
                ✕
              </button>
            </div>

            {/* 1. Total Rounds */}
            <div>
              <label className="block text-xs text-amber-300 font-bold mb-1.5">한 게임당 문제의 수</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                {[5, 10, 15, 'unlimited'].map((count) => {
                  const isSel = gameSettings.totalRounds === count;
                  return (
                    <button
                      key={count}
                      onClick={() => {
                        setGameSettings((prev) => ({ ...prev, totalRounds: count }));
                        sounds.playClick();
                      }}
                      style={{
                        backgroundColor: isSel ? '#ffcc00' : '#070b14',
                        color: isSel ? '#080c16' : '#ffffff',
                        border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                        fontWeight: isSel ? '900' : '700',
                        boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                      }}
                      className="py-2 rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                    >
                      {count === 'unlimited' ? '무제한 ♾️' : `${count}문제`}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Time per Question */}
            <div>
              <label className="block text-xs text-amber-300 font-bold mb-1.5">문제당 그림 그리는 시간</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                {[30, 60, 90, 120].map((sec) => {
                  const isSel = gameSettings.roundDuration === sec;
                  return (
                    <button
                      key={sec}
                      onClick={() => {
                        setGameSettings((prev) => ({ ...prev, roundDuration: sec }));
                        sounds.playClick();
                      }}
                      style={{
                        backgroundColor: isSel ? '#ffcc00' : '#070b14',
                        color: isSel ? '#080c16' : '#ffffff',
                        border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                        fontWeight: isSel ? '900' : '700',
                        boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                      }}
                      className="py-2 rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                    >
                      {sec}초
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Hints */}
            <div>
              <label className="block text-xs text-amber-300 font-bold mb-1.5">초성 힌트 제공 여부</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {[true, false].map((opt) => {
                  const isSel = gameSettings.enableHints === opt;
                  return (
                    <button
                      key={String(opt)}
                      onClick={() => {
                        setGameSettings((prev) => ({ ...prev, enableHints: opt }));
                        sounds.playClick();
                      }}
                      style={{
                        backgroundColor: isSel ? '#ffcc00' : '#070b14',
                        color: isSel ? '#080c16' : '#ffffff',
                        border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                        fontWeight: isSel ? '900' : '700',
                        boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                      }}
                      className="py-2 px-2 rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                    >
                      {opt ? '힌트 켜기 (글자수 & 초성) 💡' : '힌트 끄기 (하드코어) 🚫'}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4. Aliases & Synonyms */}
            <div>
              <label className="block text-xs text-amber-300 font-bold mb-1.5">약어 및 동의어 정답 인정</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {[
                  { val: true, label: '약어/동의어 허용 (롤, 옵치 등) 🆗' },
                  { val: false, label: '정확한 이름만 인정 (엄격) 🔒' }
                ].map((opt) => {
                  const isSel = gameSettings.allowAliases === opt.val;
                  return (
                    <button
                      key={String(opt.val)}
                      onClick={() => {
                        setGameSettings((prev) => ({ ...prev, allowAliases: opt.val }));
                        sounds.playClick();
                      }}
                      style={{
                        backgroundColor: isSel ? '#ffcc00' : '#070b14',
                        color: isSel ? '#080c16' : '#ffffff',
                        border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                        fontWeight: isSel ? '900' : '700',
                        boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                      }}
                      className="py-2 px-2 rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 5. Word Mode */}
            <div>
              <label className="block text-xs text-amber-300 font-bold mb-1.5">문제 정하기 방식</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                {[
                  { id: 'system', name: '시스템 추천 (3개 중 택1)' },
                  { id: 'streamer', name: '스트리머 직접 지정' },
                  { id: 'viewer', name: '시청자가 정하기 (!제시어)' }
                ].map((mode) => {
                  const isSel = gameSettings.wordMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      onClick={() => {
                        setGameSettings((prev) => ({ ...prev, wordMode: mode.id }));
                        sounds.playClick();
                      }}
                      style={{
                        backgroundColor: isSel ? '#ffcc00' : '#070b14',
                        color: isSel ? '#080c16' : '#ffffff',
                        border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                        fontWeight: isSel ? '900' : '700',
                        boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                      }}
                      className="py-2 px-1 rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                    >
                      {mode.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 6. System Difficulty Mode (시스템 모드일 때만) */}
            {gameSettings.wordMode === 'system' && (
              <div 
                style={{ backgroundColor: '#070b14', border: '1.5px solid rgba(255, 255, 255, 0.15)' }}
                className="p-3 rounded-xl flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs text-amber-300 font-bold flex items-center gap-1.5">
                    <span>⚙️</span>
                    <span>시스템 출제 난이도</span>
                  </label>
                  <span className="text-[10px] text-slate-300 font-medium">
                    {gameSettings.difficultyMode === 'general' ? '대중적인 단어만 출제' : '대중적이지 않은 단어 포함'}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  {[
                    { id: 'general', title: '🟡 일반 모드', sub: '쉬운 대중적 단어' },
                    { id: 'expert', title: '🔴 전문가 모드', sub: '어려운 단어 포함' }
                  ].map((diff) => {
                    const isSel = gameSettings.difficultyMode === diff.id;
                    return (
                      <button
                        key={diff.id}
                        onClick={() => {
                          setGameSettings((prev) => ({ ...prev, difficultyMode: diff.id }));
                          sounds.playClick();
                        }}
                        style={{
                          backgroundColor: isSel ? '#ffcc00' : '#0c1220',
                          color: isSel ? '#080c16' : '#ffffff',
                          border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                          fontWeight: isSel ? '900' : '700',
                          boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                        }}
                        className="py-2 px-2 text-center rounded-xl transition-all cursor-pointer flex flex-col items-center justify-center gap-0.5 hover:border-amber-400"
                      >
                        <span className="text-xs">{diff.title}</span>
                        <span style={{ color: isSel ? '#20293a' : '#94a3b8', fontSize: '10px' }}>
                          {diff.sub}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 7. Viewer Collect Duration (시청자 모드일 때만) */}
            {gameSettings.wordMode === 'viewer' && (
              <div 
                style={{ backgroundColor: '#070b14', border: '1.5px solid rgba(255, 255, 255, 0.15)' }}
                className="p-3 rounded-xl flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <label className="text-xs text-amber-300 font-bold flex items-center gap-1.5">
                    <span>⏱️</span>
                    <span>시청자 문제 모집 시간</span>
                  </label>
                  <span className="text-[10px] text-slate-300">
                    채팅 '!정답 [문제]' 모집 시간
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px' }}>
                  {[
                    { sec: 30, label: '30초 ⚡' },
                    { sec: 60, label: '1분 ⏱️' },
                    { sec: 180, label: '3분 ⏳' }
                  ].map((item) => {
                    const isSel = (gameSettings.viewerDuration || 30) === item.sec;
                    return (
                      <button
                        key={item.sec}
                        onClick={() => {
                          setGameSettings((prev) => ({ ...prev, viewerDuration: item.sec }));
                          sounds.playClick();
                        }}
                        style={{
                          backgroundColor: isSel ? '#ffcc00' : '#0c1220',
                          color: isSel ? '#080c16' : '#ffffff',
                          border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                          fontWeight: isSel ? '900' : '700',
                          boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                        }}
                        className="py-2 text-center rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 8. Win Condition (정답 맞추는 방식) */}
            <div>
              <label className="block text-xs text-amber-300 font-bold mb-1.5">정답 맞추는 방식</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {[
                  { id: 'single', name: '1명 나오면 즉시 통과 ⚡' },
                  { id: 'top5', name: '선착순 순위 랭킹 (최대 5명) 🏆' }
                ].map((cond) => {
                  const isSel = gameSettings.winCondition === cond.id;
                  return (
                    <button
                      key={cond.id}
                      onClick={() => {
                        setGameSettings((prev) => ({ ...prev, winCondition: cond.id }));
                        sounds.playClick();
                      }}
                      style={{
                        backgroundColor: isSel ? '#ffcc00' : '#070b14',
                        color: isSel ? '#080c16' : '#ffffff',
                        border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                        fontWeight: isSel ? '900' : '700',
                        boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                      }}
                      className="py-2 px-2 text-center rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                    >
                      {cond.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 9. Side Panel Position */}
            <div>
              <label className="block text-xs text-amber-300 font-bold mb-1.5">사이드 패널 위치 (채팅/정답자/캠자리)</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px' }}>
                {[
                  { pos: 'left', name: '왼쪽 배치 (기본 권장)' },
                  { pos: 'right', name: '오른쪽 배치' }
                ].map((p) => {
                  const isSel = gameSettings.panelPosition === p.pos;
                  return (
                    <button
                      key={p.pos}
                      onClick={() => {
                        setGameSettings((prev) => ({ ...prev, panelPosition: p.pos }));
                        sounds.playClick();
                      }}
                      style={{
                        backgroundColor: isSel ? '#ffcc00' : '#070b14',
                        color: isSel ? '#080c16' : '#ffffff',
                        border: isSel ? '1.5px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.18)',
                        fontWeight: isSel ? '900' : '700',
                        boxShadow: isSel ? '0 4px 12px rgba(255, 204, 0, 0.3)' : 'none'
                      }}
                      className="py-2 rounded-xl text-xs transition-all cursor-pointer hover:border-amber-400"
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Confirm & Close */}
            <div className="pt-2 border-t border-white/10 mt-1">
              <button
                onClick={() => {
                  setShowSettingsModal(false);
                  sounds.playPop();
                }}
                className="btn-cheese w-full py-2.5 rounded-xl text-xs font-black text-[#080c16] shadow-lg shadow-amber-400/30 cursor-pointer"
              >
                설정 저장하고 닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
