import React, { useState } from 'react';
import { Palette, Gamepad2, Sparkles, ChevronRight, Trophy, Flame } from 'lucide-react';
import DrawingQuiz from '../DrawingQuiz';
import { sounds } from '../../utils/soundEffects';

export default function MiniGameHub() {
  const [selectedGame, setSelectedGame] = useState('quiz'); // 기본은 'quiz' (그림 퀴즈)

  if (selectedGame === 'quiz') {
    return (
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Sub Navigation Bar for Mini Games */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#101726]/60 rounded-xl border border-white/5 mb-1.5 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-black text-amber-300 flex items-center gap-1.5">
              <span>🎮 미니게임</span>
              <span className="text-slate-500 font-normal">/</span>
              <span className="text-white font-bold">🎨 그림 퀴즈 (캐치마인드)</span>
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                sounds.playClick();
                setSelectedGame('menu');
              }}
              className="text-xs px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-all border border-white/10"
            >
              미니게임 목록
            </button>
          </div>
        </div>

        {/* The Drawing Quiz Component */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <DrawingQuiz />
        </div>
      </div>
    );
  }

  // Mini Games Menu / Hub Screen
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 overflow-y-auto">
      <div className="max-w-3xl w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-300 text-xs font-bold mb-3">
            <span>🧀 치즈팟 미니게임 천국</span>
          </div>
          <h2 className="text-3xl font-black text-white mb-2">방송 미니게임을 골라보세요</h2>
          <p className="text-xs text-slate-400">시청자들과 함께 채팅으로 즐길 수 있는 다양한 게임이 준비되어 있습니다.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Active Game: Drawing Quiz */}
          <div
            onClick={() => {
              sounds.playClick();
              setSelectedGame('quiz');
            }}
            className="p-6 rounded-2xl bg-gradient-to-br from-[#192236] to-[#0e1524] border-2 border-[#ffcc00]/50 hover:border-[#ffcc00] cursor-pointer transition-all transform hover:-translate-y-1 shadow-xl shadow-black/40 group relative overflow-hidden"
          >
            <div className="absolute top-3 right-3 text-[10px] font-black px-2 py-0.5 rounded-full bg-[#ffcc00] text-[#080c16]">
              PLAY NOW
            </div>
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#ffcc00] to-amber-500 flex items-center justify-center text-3xl mb-4 shadow-lg shadow-amber-500/20">
              🎨
            </div>
            <h3 className="text-xl font-black text-white group-hover:text-[#ffcc00] transition-colors mb-2">
              그림 퀴즈 (캐치마인드)
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              스트리머가 캔버스에 그림을 그리고, 시청자가 채팅창으로 가장 먼저 맞추는 실시간 대결 게임!
            </p>
            <div className="flex items-center text-xs font-bold text-[#ffcc00] gap-1">
              <span>게임 시작하기</span>
              <ChevronRight size={14} />
            </div>
          </div>

          {/* Coming Soon Game 1 */}
          <div className="p-6 rounded-2xl bg-[#121927]/60 border border-white/5 opacity-60 flex flex-col justify-between">
            <div>
              <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-3xl mb-4">
                💣
              </div>
              <h3 className="text-xl font-black text-slate-400 mb-2 flex items-center gap-2">
                폭탄 돌리기 <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-slate-400">준비 중</span>
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                채팅을 치는 순간 폭탄이 다음 시청자에게 넘어가는 스릴 넘치는 랜덤 폭탄 게임!
              </p>
            </div>
            <div className="text-xs font-semibold text-slate-600 mt-4">
              곧 추가 예정
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
