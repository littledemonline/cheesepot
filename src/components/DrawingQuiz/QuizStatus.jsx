import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Square, 
  RotateCw, 
  Eye, 
  EyeOff, 
  Sparkles, 
  Clock, 
  Award,
  HelpCircle,
  CheckCircle2
} from 'lucide-react';
import { getRandomWord, WORD_CATEGORIES } from '../../utils/wordBank';
import { getChoseong, isAnswerMatch } from '../../utils/hangul';
import { sounds } from '../../utils/soundEffects';
import confetti from 'canvas-confetti';

export default function QuizStatus({
  isQuizActive,
  setIsQuizActive,
  currentWord,
  setCurrentWord,
  onGameReset
}) {
  const [category, setCategory] = useState('all');
  const [hideWord, setHideWord] = useState(false); // 스트리머 화면 공유 시 가리기
  const [timeLeft, setTimeLeft] = useState(60);
  const [roundDuration, setRoundDuration] = useState(60);
  const [hintLevel, setHintLevel] = useState(0); // 0: None, 1: Length, 2: Choseong, 3: First Char
  const [lastWinner, setLastWinner] = useState(null);
  const [scores, setScores] = useState({});

  // Trigger next random word
  const nextWord = () => {
    sounds.playPop();
    const word = getRandomWord(category);
    setCurrentWord(word);
    setHintLevel(0);
    setTimeLeft(roundDuration);
    setLastWinner(null);
  };

  // Start game
  const startGame = () => {
    if (!currentWord) {
      nextWord();
    }
    sounds.playClick();
    setIsQuizActive(true);
    setTimeLeft(roundDuration);
    setHintLevel(0);
    setLastWinner(null);
  };

  // Stop game
  const stopGame = () => {
    sounds.playClick();
    setIsQuizActive(false);
  };

  // Timer countdown
  useEffect(() => {
    if (!isQuizActive || lastWinner) return;

    if (timeLeft <= 0) {
      sounds.playTimeOver();
      setIsQuizActive(false);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 6 && prev > 1) {
          sounds.playCountdown();
        }
        // Auto hints at certain elapsed thresholds
        const elapsed = roundDuration - (prev - 1);
        if (elapsed === Math.floor(roundDuration * 0.3) && hintLevel < 1) {
          setHintLevel(1);
        } else if (elapsed === Math.floor(roundDuration * 0.6) && hintLevel < 2) {
          setHintLevel(2);
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isQuizActive, timeLeft, lastWinner, roundDuration, hintLevel]);

  // Handle incoming chat answer check
  const checkAnswer = (chatEvent) => {
    if (!isQuizActive || lastWinner || !currentWord) return;

    if (isAnswerMatch(chatEvent.message, currentWord)) {
      // Winner detected!
      sounds.playCorrect();
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 }
      });

      const winnerData = {
        nickname: chatEvent.nickname,
        word: currentWord,
        timeTaken: roundDuration - timeLeft
      };
      setLastWinner(winnerData);
      setIsQuizActive(false);

      // Update scores
      setScores(prev => ({
        ...prev,
        [chatEvent.nickname]: (prev[chatEvent.nickname] || 0) + 10
      }));
    }
  };

  // Expose checkAnswer to window for global chat bridge
  useEffect(() => {
    window.__checkQuizAnswer = checkAnswer;
    return () => {
      delete window.__checkQuizAnswer;
    };
  }, [isQuizActive, lastWinner, currentWord, roundDuration, timeLeft]);

  // Render Hint Display
  const renderHint = () => {
    if (!currentWord) return '대기 중';
    if (hintLevel === 0) {
      return `${currentWord.length}글자 힌트 대기 중...`;
    }
    if (hintLevel === 1) {
      return Array(currentWord.length).fill('⬜').join(' ');
    }
    if (hintLevel === 2) {
      return getChoseong(currentWord).split('').join(' ');
    }
    if (hintLevel >= 3) {
      return `${currentWord[0]} ` + getChoseong(currentWord).slice(1).split('').join(' ');
    }
  };

  return (
    <div className="flex flex-col gap-4 w-full max-w-4xl mx-auto">
      {/* Top Controls Bar */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        {/* Category & Word Info */}
        <div className="flex items-center gap-3">
          <div>
            <label className="block text-xs text-slate-400 font-medium mb-1">카테고리</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                sounds.playClick();
              }}
              className="bg-slate-900 border border-white/10 text-white rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-[#ffcc00]"
            >
              <option value="all">전체 랜덤 🎲</option>
              {Object.entries(WORD_CATEGORIES).map(([key, cat]) => (
                <option key={key} value={key}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-slate-400 font-medium mb-1">제한 시간</label>
            <select
              value={roundDuration}
              onChange={(e) => {
                const dur = Number(e.target.value);
                setRoundDuration(dur);
                setTimeLeft(dur);
                sounds.playClick();
              }}
              disabled={isQuizActive}
              className="bg-slate-900 border border-white/10 text-white rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-[#ffcc00] disabled:opacity-50"
            >
              <option value={30}>30초 (스피드)</option>
              <option value={60}>60초 (표준)</option>
              <option value={90}>90초 (여유)</option>
            </select>
          </div>
        </div>

        {/* Word Display with privacy toggle for Streamers */}
        <div className="flex items-center gap-3 bg-slate-900/80 px-4 py-2 rounded-xl border border-white/10">
          <div className="text-right">
            <div className="text-xs text-slate-400 flex items-center justify-end gap-1">
              <span>제시어</span>
              <button
                onClick={() => setHideWord(!hideWord)}
                className="hover:text-[#ffcc00] transition-colors"
                title={hideWord ? "제시어 보이기" : "제시어 가리기 (화면 공유 시)"}
              >
                {hideWord ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
            <div className="text-lg font-black tracking-wide text-[#ffcc00]">
              {hideWord ? '● ● ● ●' : (currentWord || '단어 뽑기 필요')}
            </div>
          </div>

          <button
            onClick={nextWord}
            disabled={isQuizActive}
            title="다른 단어 뽑기"
            className="btn-icon hover:rotate-180 transition-all duration-300 disabled:opacity-40"
          >
            <RotateCw size={18} />
          </button>
        </div>

        {/* Start / Stop Game Actions */}
        <div className="flex items-center gap-2">
          {!isQuizActive ? (
            <button
              onClick={startGame}
              className="btn-cheese px-5 py-2.5"
            >
              <Play size={18} fill="currentColor" />
              <span>게임 시작</span>
            </button>
          ) : (
            <button
              onClick={stopGame}
              className="btn-secondary px-5 py-2.5 text-red-400 border-red-500/30 hover:bg-red-500/10"
            >
              <Square size={18} fill="currentColor" />
              <span>게임 중단</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Status Bar (Timer & Hints) */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-4 border-l-4 border-l-[#ffcc00]">
        {/* Timer Display */}
        <div className="flex items-center gap-3 min-w-[150px]">
          <div className={`p-2.5 rounded-xl flex items-center justify-center ${
            timeLeft <= 10 && isQuizActive 
              ? 'bg-red-500/20 text-red-400 animate-pulse' 
              : 'bg-white/5 text-[#ffcc00]'
          }`}>
            <Clock size={24} />
          </div>
          <div>
            <div className="text-xs text-slate-400 font-medium">남은 시간</div>
            <div className={`text-2xl font-black font-mono ${
              timeLeft <= 10 && isQuizActive ? 'text-red-400' : 'text-white'
            }`}>
              {timeLeft}초
            </div>
          </div>
        </div>

        {/* Hint Box */}
        <div className="flex-1 flex flex-col items-center justify-center bg-slate-900/60 py-2 px-4 rounded-xl border border-white/5">
          <div className="flex items-center gap-2 text-xs text-slate-400 font-medium mb-1">
            <HelpCircle size={14} className="text-amber-400" />
            <span>시청자용 힌트 (단계: {hintLevel}/3)</span>
            <button
              onClick={() => {
                setHintLevel(prev => Math.min(3, prev + 1));
                sounds.playPop();
              }}
              disabled={!isQuizActive || hintLevel >= 3}
              className="ml-2 text-xs text-emerald-400 underline hover:text-emerald-300 disabled:opacity-30 cursor-pointer"
            >
              +수동 힌트 오픈
            </button>
          </div>
          <div className="text-xl font-bold tracking-widest text-amber-300">
            {renderHint()}
          </div>
        </div>

        {/* Score Leaderboard Quick Widget */}
        <div className="flex items-center gap-2">
          <div className="p-2 bg-purple-500/10 rounded-xl text-purple-400">
            <Award size={20} />
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">현재 1위</div>
            <div className="text-sm font-bold text-white">
              {Object.keys(scores).length > 0 
                ? Object.entries(scores).sort((a, b) => b[1] - a[1])[0][0] + ` (${Object.entries(scores).sort((a, b) => b[1] - a[1])[0][1]}점)`
                : '아직 없음'}
            </div>
          </div>
        </div>
      </div>

      {/* Winner Celebration Banner */}
      {lastWinner && (
        <div className="glass-panel p-5 border-2 border-[#ffcc00] bg-gradient-to-r from-amber-950/80 via-slate-900/90 to-purple-950/80 flex flex-wrap items-center justify-between gap-4 animate-fade-in shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#ffcc00] text-[#080c16] flex items-center justify-center text-2xl font-black shadow-lg shadow-amber-400/30">
              🎉
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs bg-amber-400/20 text-[#ffcc00] px-2 py-0.5 rounded font-black border border-amber-400/30">정답자 탄생!</span>
                <span className="text-xs text-slate-300">{lastWinner.timeTaken}초 만에 정답!</span>
              </div>
              <h3 className="text-xl font-black text-white mt-0.5">
                <span className="text-[#ffcc00]">{lastWinner.nickname}</span>님이 정답 <span className="underline decoration-amber-400">[{lastWinner.word}]</span>을(를) 맞췄습니다! (+10점)
              </h3>
            </div>
          </div>

          <button
            onClick={() => {
              nextWord();
              startGame();
            }}
            className="btn-cheese px-6 py-3 text-base shadow-amber-400/50"
          >
            <Sparkles size={18} />
            <span>다음 라운드 시작</span>
          </button>
        </div>
      )}
    </div>
  );
}
