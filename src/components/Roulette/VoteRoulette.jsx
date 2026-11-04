import React, { useState, useEffect } from 'react';
import RouletteWheel from './RouletteWheel';
import { 
  Play, 
  Plus, 
  Trash2, 
  RotateCcw, 
  Sparkles, 
  History, 
  Check, 
  Users, 
  Vote as VoteIcon, 
  Trophy,
  AlertCircle,
  Clock,
  Settings,
  Flame,
  CheckCircle2
} from 'lucide-react';
import { chatBridge } from '../../services/chatBridge';
import { sounds } from '../../utils/soundEffects';

const STORAGE_KEY_VOTE_ROULETTE = 'cheesepot_vote_roulette_state';

const DEFAULT_CANDIDATES = [
  { id: '1', name: '짜장면 🍜', votes: 0 },
  { id: '2', name: '짬뽕 🍲', votes: 0 },
  { id: '3', name: '탕수육 🥟', votes: 0 },
  { id: '4', name: '볶음밥 🍚', votes: 0 }
];

const getInitialState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_VOTE_ROULETTE);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Failed to load vote roulette state', e);
  }
  return null;
};

export default function VoteRoulette() {
  const initialSaved = getInitialState();

  const [pollTitle, setPollTitle] = useState(initialSaved?.pollTitle || '오늘의 저녁 메뉴 정하기');
  const [candidates, setCandidates] = useState(initialSaved?.candidates || DEFAULT_CANDIDATES);
  const [isVotingActive, setIsVotingActive] = useState(Boolean(initialSaved?.isVotingActive));
  const [votersSet, setVotersSet] = useState(() => new Set(initialSaved?.votersList || []));

  // 룰렛 스핀 상태
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastWinner, setLastWinner] = useState(initialSaved?.lastWinner || null);
  const [history, setHistory] = useState(initialSaved?.history || []);

  // 후보 추가 입력창
  const [newCandidateName, setNewCandidateName] = useState('');
  const [recentVoteNotice, setRecentVoteNotice] = useState(null);

  // 1. 상태 변경 시 localStorage 동기화
  useEffect(() => {
    try {
      const stateToSave = {
        pollTitle,
        candidates,
        isVotingActive,
        votersList: Array.from(votersSet),
        lastWinner,
        history
      };
      localStorage.setItem(STORAGE_KEY_VOTE_ROULETTE, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Failed to save vote roulette state', e);
    }
  }, [pollTitle, candidates, isVotingActive, votersSet, lastWinner, history]);

  // 2. 실시간 채팅 투표 처리 (!투표 [번호/이름] 또는 1, 2, 3 숫자)
  useEffect(() => {
    const handleChat = (chatEvent) => {
      if (!isVotingActive) return;

      const msg = (chatEvent.message || '').trim();
      const userKey = chatEvent.userId || chatEvent.nickname || '익명시청자';

      // 번호 파싱 (예: '1', '1번', '!투표 1', '!투표1')
      let pickedIndex = -1;
      const numMatch = msg.match(/^!?투표\s*(\d+)$/i) || msg.match(/^(\d+)$/);

      if (numMatch) {
        const num = parseInt(numMatch[1], 10);
        if (num >= 1 && num <= candidates.length) {
          pickedIndex = num - 1;
        }
      } else {
        // 이름으로 매칭 시도 (!투표 짜장면 등)
        const nameMatch = msg.match(/^!?투표\s*(.+)$/i);
        if (nameMatch) {
          const targetName = nameMatch[1].trim().toLowerCase();
          pickedIndex = candidates.findIndex(c => c.name.toLowerCase().includes(targetName));
        }
      }

      if (pickedIndex === -1) return;

      // 1인 1표 체크
      if (votersSet.has(userKey)) {
        return;
      }

      // 투표 정상 반영
      sounds.playPop();
      setVotersSet(prev => new Set(prev).add(userKey));

      const targetCandidate = candidates[pickedIndex];
      setRecentVoteNotice({
        voter: chatEvent.nickname || '시청자',
        candidateName: targetCandidate.name,
        num: pickedIndex + 1
      });
      setTimeout(() => setRecentVoteNotice(null), 3000);

      setCandidates(prev => prev.map((item, idx) => {
        if (idx === pickedIndex) {
          return { ...item, votes: (item.votes || 0) + 1 };
        }
        return item;
      }));
    };

    const unsubscribe = chatBridge.subscribe(handleChat);
    return () => unsubscribe();
  }, [isVotingActive, candidates, votersSet]);

  // 투표수를 룰렛의 가중치로 변환 (0표인 경우에도 최소 1의 가중치를 주어 기본 칸 형성, 표를 받으면 가중치가 압도적으로 상승)
  // 예: 기본 weight = 1 + votes * 3 (표를 받으면 급격히 커짐)
  const rouletteItems = candidates.map((cand, idx) => {
    const votes = cand.votes || 0;
    // 기본 가중치 1 + 득표수 당 2씩 추가 (투표수가 올라갈수록 룰렛 면적이 직관적으로 커짐)
    const weight = Math.max(1, 1 + votes * 2);
    return {
      id: cand.id,
      name: `${idx + 1}. ${cand.name} (${votes}표)`,
      rawName: cand.name,
      votes,
      weight
    };
  });

  const totalVotes = candidates.reduce((sum, c) => sum + (c.votes || 0), 0);
  const totalWeight = rouletteItems.reduce((sum, it) => sum + it.weight, 0);

  // 투표 시작 / 마감 토글
  const toggleVoting = () => {
    sounds.playClick();
    setIsVotingActive(!isVotingActive);
  };

  // 표만 0표로 초기화
  const handleResetVotes = () => {
    if (!window.confirm('모든 후보의 투표수(표)를 0으로 초기화하시겠습니까?')) return;
    sounds.playPop();
    setVotersSet(new Set());
    setCandidates(prev => prev.map(c => ({ ...c, votes: 0 })));
    setLastWinner(null);
  };

  // 새 후보 추가
  const handleAddCandidate = (e) => {
    e?.preventDefault();
    const name = newCandidateName.trim();
    if (!name) return;

    sounds.playClick();
    setCandidates(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        name,
        votes: 0
      }
    ]);
    setNewCandidateName('');
  };

  // 후보 삭제
  const handleRemoveCandidate = (id) => {
    if (candidates.length <= 2) {
      alert('룰렛을 위해 최소 2개 이상의 후보가 필요합니다.');
      return;
    }
    sounds.playPop();
    setCandidates(prev => prev.filter(c => c.id !== id));
  };

  // 룰렛 스핀 완료 처리
  const handleSpinEnd = (winner) => {
    setLastWinner(winner);
    setHistory(prev => [
      {
        id: Date.now(),
        name: winner.rawName || winner.name,
        votes: winner.votes || 0,
        time: new Date().toLocaleTimeString('ko-KR')
      },
      ...prev.slice(0, 9)
    ]);
  };

  return (
    <div className="w-full max-w-[1700px] mx-auto px-4 py-2 flex flex-col items-center select-none font-sans">
      {/* 상단 헤더 안내 바 */}
      <div className="w-full flex items-center justify-between mb-4 bg-[#0a0e1a] border border-[#ffcc00]/30 rounded-2xl px-6 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-[#ffcc00] flex items-center justify-center text-xl">
            🗳️
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white">투표 룰렛 스튜디오</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#ffcc00] text-black">
                가중치 반영 룰렛
              </span>
            </div>
            <p className="text-xs text-amber-300/80 mt-0.5">
              시청자 투표가 실시간으로 룰렛 판의 가중치(면적)가 됩니다! 투표가 마감되면 완성된 판을 돌려보세요!
            </p>
          </div>
        </div>

        {/* 투표 시작/중단 및 표 초기화 */}
        <div className="flex items-center gap-3">
          <button
            onClick={handleResetVotes}
            className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 hover:text-white border border-white/10 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RotateCcw size={14} />
            <span>표 초기화</span>
          </button>

          <button
            onClick={toggleVoting}
            style={{
              border: isVotingActive ? '2px solid #ef4444' : '2px solid #ffcc00',
              backgroundColor: isVotingActive ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 204, 0, 0.2)',
              color: isVotingActive ? '#fca5a5' : '#ffcc00'
            }}
            className="px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
          >
            <span className={`w-2.5 h-2.5 rounded-full ${isVotingActive ? 'bg-red-500 animate-ping' : 'bg-amber-400'}`} />
            <span>{isVotingActive ? '투표 마감하기' : '시청자 투표 시작'}</span>
          </button>
        </div>
      </div>

      {/* 메인 2열 그리드: 왼쪽 룰렛 캔버스 / 오른쪽 투표 후보 및 가중치 현황 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        {/* ============================================================== */}
        {/* 왼쪽: 실시간 가중치 반응형 룰렛 (6열) */}
        {/* ============================================================== */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center bg-[#0a0e1a] border border-white/10 rounded-3xl p-6 shadow-2xl relative">
          {/* 실시간 득표 알림 */}
          {recentVoteNotice && (
            <div className="absolute top-4 left-6 z-20 px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-[#ffcc00] text-[#ffcc00] text-xs font-black shadow-lg animate-fade-in flex items-center gap-2">
              <Flame size={14} className="text-amber-400 animate-pulse" />
              <span>[{recentVoteNotice.voter}] 님이 {recentVoteNotice.num}번 '{recentVoteNotice.candidateName}'에 투표! (룰렛 면적 증가)</span>
            </div>
          )}

          <RouletteWheel
            items={rouletteItems}
            isSpinning={isSpinning}
            setIsSpinning={setIsSpinning}
            onSpinEnd={handleSpinEnd}
          />

          {/* 하단 투표 및 가중치 정보 바 */}
          <div className="w-full mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400 font-bold px-2">
            <span>
              총 누적 투표수: <strong className="text-[#ffcc00] text-sm">{totalVotes}표</strong> ({votersSet.size}명 참여)
            </span>
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${isVotingActive ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
              <strong className={isVotingActive ? 'text-emerald-400' : 'text-slate-400'}>
                {isVotingActive ? '실시간 투표 접수 중' : '투표 마감 (룰렛 준비 완료)'}
              </strong>
            </span>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 오른쪽: 투표 후보 목록 및 실시간 득표율 그래프 (6열) */}
        {/* ============================================================== */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* 1. 투표 안건 제목 편집 & 후보 추가 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <div className="mb-3">
              <label className="block text-[11px] font-bold text-slate-400 mb-1">
                투표 안건 제목:
              </label>
              <input
                type="text"
                value={pollTitle}
                onChange={(e) => setPollTitle(e.target.value)}
                placeholder="투표 제목을 입력하세요"
                className="w-full px-4 py-2.5 rounded-xl bg-[#060a14] border border-white/15 text-white font-black text-sm focus:border-[#ffcc00] focus:outline-none"
              />
            </div>

            <form onSubmit={handleAddCandidate} className="flex gap-2 pt-1">
              <input
                type="text"
                value={newCandidateName}
                onChange={(e) => setNewCandidateName(e.target.value)}
                placeholder="새로운 후보 항목 추가 (예: 피자, 치킨)"
                maxLength={20}
                className="flex-1 px-4 py-2 rounded-xl bg-[#060a14] border border-white/15 text-white font-bold text-xs focus:border-[#ffcc00] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newCandidateName.trim()}
                className="btn-cheese px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <Plus size={14} />
                후보 추가
              </button>
            </form>
          </div>

          {/* 2. 후보자별 실시간 득표수 & 룰렛 가중치 바 차트 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl flex-1 flex flex-col min-h-[360px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <VoteIcon size={16} className="text-[#ffcc00]" />
                후보별 득표율 및 룰렛 면적 비율
              </h3>
              <span className="text-xs text-amber-300 font-bold">
                채팅: <strong>1, 2, 3</strong> 또는 <strong>!투표 [번호]</strong>
              </span>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[380px] space-y-3 pr-1 custom-scrollbar">
              {candidates.map((cand, index) => {
                const votes = cand.votes || 0;
                // 투표 득표율 (%)
                const votePercent = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : '0';
                // 룰렛 면적 점유율 (%)
                const itemWeight = Math.max(1, 1 + votes * 2);
                const wheelPercent = totalWeight > 0 ? ((itemWeight / totalWeight) * 100).toFixed(1) : '0';

                return (
                  <div
                    key={cand.id}
                    className="p-3.5 rounded-2xl bg-[#060a14] border border-white/5 hover:border-amber-400/30 transition-all flex flex-col gap-2"
                  >
                    <div className="flex items-center justify-between">
                      {/* 후보 번호 및 이름 */}
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-xl bg-amber-500/20 border border-[#ffcc00] text-[#ffcc00] font-black text-xs flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <span className="text-white font-black text-sm">
                          {cand.name}
                        </span>
                      </div>

                      {/* 득표수 & 룰렛 면적 % */}
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-black text-white">
                          <strong className="text-[#ffcc00] text-sm">{votes}</strong> 표
                          <span className="text-[11px] text-slate-400 font-normal ml-1">({votePercent}%)</span>
                        </span>

                        <span className="px-2 py-0.5 rounded-lg bg-amber-400/10 border border-[#ffcc00]/40 text-[#ffcc00] text-[11px] font-black">
                          룰렛 면적 {wheelPercent}%
                        </span>

                        {/* 후보 삭제 버튼 */}
                        <button
                          onClick={() => handleRemoveCandidate(cand.id)}
                          className="w-7 h-7 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                          title="후보 삭제"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {/* 실시간 게이지 프로그레스 바 */}
                    <div className="w-full h-2.5 bg-slate-900 rounded-full overflow-hidden border border-white/5 relative">
                      <div
                        className="h-full bg-gradient-to-r from-amber-500 to-[#ffcc00] rounded-full transition-all duration-300"
                        style={{ width: `${Math.max(Number(wheelPercent), 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. 최근 당첨 결과 기록 */}
          {history.length > 0 && (
            <div className="bg-[#0a0e1a] border border-white/10 rounded-2xl p-4 shadow-xl">
              <h4 className="text-xs font-black text-slate-300 mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-amber-400">
                  <History size={14} />
                  룰렛 당첨 결과 기록
                </span>
                <button
                  onClick={() => setHistory([])}
                  className="text-[10px] text-slate-500 hover:text-slate-300 underline"
                >
                  기록 비우기
                </button>
              </h4>
              <div className="flex flex-wrap gap-2">
                {history.slice(0, 6).map((h, i) => (
                  <span
                    key={h.id || i}
                    className="px-3 py-1 rounded-xl bg-[#060a14] border border-amber-400/20 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Trophy size={12} className="text-[#ffcc00]" />
                    <strong className="text-[#ffcc00]">{h.name}</strong>
                    <span className="text-[10px] text-slate-400">({h.votes}표 득표)</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
