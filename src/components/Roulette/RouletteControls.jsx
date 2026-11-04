import React, { useState, useEffect } from 'react';
import { 
  Play, 
  Plus, 
  Trash2, 
  Vote, 
  ListPlus, 
  RotateCcw, 
  Sparkles, 
  History,
  Check,
  AlertCircle,
  Users,
  CheckCircle2
} from 'lucide-react';
import { sounds } from '../../utils/soundEffects';

export default function RouletteControls({
  mode,
  setMode,
  items,
  setItems,
  isSpinning,
  lastWinner,
  setLastWinner,
  history,
  setHistory
}) {
  const [newItemName, setNewItemName] = useState('');
  const [isVotingActive, setIsVotingActive] = useState(false);
  const [voters, setVoters] = useState(new Set()); // 1인 1표 방지 (계정당 1회)
  const [recentVote, setRecentVote] = useState(null); // 최근 투표 피드백
  const [duplicateWarning, setDuplicateWarning] = useState(null); // 중복 투표 시도 안내

  // 채팅 메시지로 들어오는 투표 명령어 처리
  const handleChatMessage = (chatEvent) => {
    const msg = (chatEvent.message || '').trim();
    const userIdentifier = chatEvent.userId || chatEvent.nickname || '익명시청자';

    // 1. 항목 추가 모드 (!항목 / !추가)
    if (mode === 'add_item') {
      if (msg.startsWith('!항목 ') || msg.startsWith('!추가 ')) {
        const itemName = msg.replace(/^!항목 |^!추가 /, '').trim();
        if (itemName && itemName.length <= 15) {
          addItem(itemName, 1, chatEvent.nickname);
        }
      }
      return;
    }

    // 2. 투표 모드 (투표 진행 중일 때만 동작)
    if (mode === 'voting') {
      if (!isVotingActive) {
        return; // 투표가 아직 시작되지 않았거나 마감됨
      }

      // '!투표 [번호]' 또는 '!투표[번호]' 또는 단독 숫자 '1', '2' 매칭
      let voteIndex = -1;
      const voteMatch = msg.match(/^!?투표\s*(\d+)$/i) || msg.match(/^(\d+)$/);

      if (voteMatch) {
        const num = parseInt(voteMatch[1], 10);
        if (num >= 1 && num <= items.length) {
          voteIndex = num - 1;
        }
      }

      if (voteIndex !== -1) {
        // [1인 1표 검증]: 이미 투표한 계정인지 확인
        if (voters.has(userIdentifier)) {
          // 중복 투표 불가 안내 (일시적 표시)
          setDuplicateWarning(`${chatEvent.nickname}님은 이미 투표하셨습니다! (1인 1표 제한)`);
          setTimeout(() => setDuplicateWarning(null), 3000);
          return;
        }

        // 정상 투표 집계: 투표자 명단에 추가
        setVoters(prev => new Set(prev).add(userIdentifier));
        sounds.playPop();

        const votedItem = items[voteIndex];
        setRecentVote({
          nickname: chatEvent.nickname,
          itemNum: voteIndex + 1,
          itemName: votedItem.name
        });
        setTimeout(() => setRecentVote(null), 3500);

        // 해당 번호 항목의 투표수(+1) 증가 및 룰렛 가중치 실시간 재계산
        setItems(prevItems => {
          const nextItems = prevItems.map((item, idx) => {
            if (idx === voteIndex) {
              const nextVotes = (item.votes || 0) + 1;
              return { 
                ...item, 
                votes: nextVotes,
                weight: Math.max(nextVotes, 0.2)
              };
            }
            return {
              ...item,
              weight: Math.max(item.votes || 0, 0.2)
            };
          });
          return nextItems;
        });
      }
    }
  };

  // 전역 채팅 브릿지와 연동
  useEffect(() => {
    window.__handleRouletteChat = handleChatMessage;
    return () => {
      delete window.__handleRouletteChat;
    };
  }, [mode, isVotingActive, items, voters]);

  // 스트리머가 직접 항목 추가
  const addItem = (name, weight = 1, addedBy = '스트리머') => {
    if (!name.trim()) return;
    sounds.playClick();
    const newItem = {
      id: Date.now() + Math.random().toString(),
      name: name.trim(),
      weight: Number(weight) || 1,
      votes: 0,
      addedBy
    };
    setItems(prev => [...prev, newItem]);
    setNewItemName('');
  };

  // 항목 삭제
  const removeItem = (id) => {
    sounds.playClick();
    setItems(prev => {
      const filtered = prev.filter(item => item.id !== id);
      return filtered;
    });
  };

  // 투표 초기화 (모든 표 0으로 리셋, 1인 1표 명단 리셋)
  const resetVotes = () => {
    sounds.playClick();
    setVoters(new Set());
    setRecentVote(null);
    setDuplicateWarning(null);
    setItems(prev => prev.map(item => ({ ...item, weight: 1, votes: 0 })));
  };

  // 룰렛 스핀 트리거
  const triggerSpin = () => {
    if (window.__triggerRouletteSpin) {
      window.__triggerRouletteSpin();
    }
  };

  // 총 투표수 계산
  const totalVotesCount = items.reduce((sum, item) => sum + (item.votes || 0), 0);

  // 현재 1위 항목 계산 (동률 처리)
  const maxVotes = Math.max(...items.map(i => i.votes || 0));
  const hasLeading = totalVotesCount > 0 && maxVotes > 0;

  return (
    <div className="flex flex-col gap-4 w-full select-none font-sans">
      {/* 1. 모드 선택 탭 (투표 룰렛 vs 항목 추가 룰렛) */}
      <div className="flex items-center gap-3 p-1.5 bg-[#0a0e1a] rounded-2xl border border-white/10 shadow-lg">
        <button
          onClick={() => {
            setMode('voting');
            sounds.playClick();
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-black text-sm transition-all cursor-pointer ${
            mode === 'voting'
              ? 'bg-[#ffcc00] text-[#0a0e1a] shadow-lg shadow-amber-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Vote size={18} />
          <span>시청자 실시간 투표 룰렛</span>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/20 font-black">1인 1표 ⭐</span>
        </button>

        <button
          onClick={() => {
            setMode('add_item');
            sounds.playClick();
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl font-black text-sm transition-all cursor-pointer ${
            mode === 'add_item'
              ? 'bg-[#ffcc00] text-[#0a0e1a] shadow-lg shadow-amber-500/20'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ListPlus size={18} />
          <span>시청자 항목 추가 룰렛</span>
        </button>
      </div>

      {/* 2. 시청자 안내 전광판 (방송 화면에 잘 보이도록 강조) */}
      <div className="p-3.5 rounded-2xl bg-[#0d1322] border-2 border-[#ffcc00]/40 text-xs text-slate-200 flex flex-col gap-1.5 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-[#ffcc00] text-sm">
            <span>📢</span>
            <span>시청자 채팅 투표 가이드</span>
          </div>
          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30">
            중복투표 불가 (계정당 1회)
          </span>
        </div>
        <p className="leading-relaxed text-slate-300 text-xs">
          시청자가 채팅으로 <strong className="text-[#ffcc00] bg-black/40 px-1.5 py-0.5 rounded border border-[#ffcc00]/30 font-black">!투표 [번호]</strong> (예: <code>!투표 1</code>)를 치면 해당 번호에 투표수가 올라가며, <strong>투표수에 맞춰 룰렛 판 크기가 실시간으로 커집니다!</strong>
        </p>

        {/* 최근 투표 알림 배너 */}
        {recentVote && (
          <div className="mt-1 p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-bold flex items-center justify-between animate-fade-in">
            <span className="flex items-center gap-1.5">
              <span>⚡</span>
              <span><strong>{recentVote.nickname}</strong>님이 <strong>[{recentVote.itemNum}번 {recentVote.itemName}]</strong>에 투표했습니다!</span>
            </span>
            <span className="text-[10px] text-amber-400">집계 완료</span>
          </div>
        )}

        {/* 중복 투표 시도 경고 배너 */}
        {duplicateWarning && (
          <div className="mt-1 p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-1.5 animate-fade-in">
            <AlertCircle size={14} className="text-rose-400 shrink-0" />
            <span>{duplicateWarning}</span>
          </div>
        )}
      </div>

      {/* 3. 투표 컨트롤 패널 (투표 시작/마감, 참여자 통계, 초기화) */}
      {mode === 'voting' && (
        <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-[#ffcc00]">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${isVotingActive ? 'bg-red-500/20 text-red-400 animate-pulse border border-red-500/40' : 'bg-slate-800 text-slate-400'}`}>
              <Vote size={22} />
            </div>
            <div>
              <div className="text-[11px] text-slate-400 font-bold flex items-center gap-2">
                <span>현재 투표 상태</span>
                <span className="text-amber-400 flex items-center gap-1">
                  <Users size={12} />
                  <span>총 {voters.size}명 참여</span>
                </span>
              </div>
              <div className="text-base font-black text-white flex items-center gap-2">
                <span>{isVotingActive ? '🔴 실시간 투표 진행 중' : '⚪ 투표 대기 / 마감'}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 text-[#ffcc00] font-black">
                  총 {totalVotesCount}표
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setIsVotingActive(!isVotingActive);
                sounds.playClick();
              }}
              className={`px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-1.5 shadow-lg ${
                isVotingActive 
                  ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30 animate-pulse' 
                  : 'btn-cheese text-[#080c16]'
              }`}
            >
              {isVotingActive ? (
                <>
                  <span>⏹️</span>
                  <span>투표 마감하기</span>
                </>
              ) : (
                <>
                  <span>▶️</span>
                  <span>시청자 투표 시작</span>
                </>
              )}
            </button>
            <button
              onClick={resetVotes}
              title="득표 수 및 참여자 초기화"
              className="btn-secondary px-3 py-2.5 text-xs text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>초기화</span>
            </button>
          </div>
        </div>
      )}

      {/* 4. 항목 목록 및 실시간 득표율 현황 */}
      <div className="glass-panel p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <h4 className="text-sm font-black text-white flex items-center gap-2">
            <span className="text-[#ffcc00]">📋</span>
            <span>투표 항목 목록 ({items.length}개)</span>
          </h4>

          {/* 간편 프리셋 */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => {
                sounds.playPop();
                setVoters(new Set());
                setItems([
                  { id: '1', name: '치킨 🍗', weight: 1, votes: 0 },
                  { id: '2', name: '피자 🍕', weight: 1, votes: 0 },
                  { id: '3', name: '국밥 🍲', weight: 1, votes: 0 }
                ]);
              }}
              className="text-xs text-slate-400 hover:text-[#ffcc00] px-2 py-1 bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer font-bold"
            >
              치킨/피자/국밥 기본셋
            </button>
            <button
              onClick={() => {
                sounds.playPop();
                setVoters(new Set());
                setItems([
                  { id: '1', name: '팔굽혀펴기 20개', weight: 1, votes: 0 },
                  { id: '2', name: '공포게임 1시간', weight: 1, votes: 0 },
                  { id: '3', name: '애교 3종 세트', weight: 1, votes: 0 },
                  { id: '4', name: '벌칙 면제 🎉', weight: 1, votes: 0 }
                ]);
              }}
              className="text-xs text-slate-400 hover:text-[#ffcc00] px-2 py-1 bg-white/5 hover:bg-white/10 rounded-md transition-colors cursor-pointer font-bold"
            >
              벌칙 4종 셋
            </button>
          </div>
        </div>

        {/* 스트리머 직접 항목 추가 입력창 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addItem(newItemName);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            placeholder={mode === 'voting' ? '새로운 투표 항목 추가 (예: 햄버거, 족발 등)...' : '새 항목 이름 입력...'}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            className="flex-1 bg-slate-900/90 border border-white/10 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#ffcc00] font-bold"
          />
          <button
            type="submit"
            className="btn-cheese px-4 py-2 text-sm flex items-center gap-1 font-black cursor-pointer"
          >
            <Plus size={16} />
            <span>항목 추가</span>
          </button>
        </form>

        {/* 항목별 투표 카드 리스트 (번호 강조 및 실시간 퍼센티지 바) */}
        <div className="flex flex-col gap-2.5 max-h-[280px] overflow-y-auto pr-1">
          {items.map((item, idx) => {
            const votes = item.votes || 0;
            const pct = totalVotesCount > 0 
              ? Math.round((votes / totalVotesCount) * 100) 
              : Math.round(100 / items.length);
            const isLeading = hasLeading && votes === maxVotes;

            return (
              <div
                key={item.id}
                className={`relative overflow-hidden bg-slate-900/90 border rounded-2xl p-3 flex items-center justify-between gap-3 group transition-all ${
                  isLeading 
                    ? 'border-[#ffcc00] shadow-md shadow-amber-500/15' 
                    : 'border-white/10 hover:border-white/25'
                }`}
              >
                {/* 실시간 득표율 프로그레스 바 (배경) */}
                <div
                  className="absolute left-0 top-0 bottom-0 bg-[#ffcc00]/20 transition-all duration-300 pointer-events-none"
                  style={{ width: `${pct}%` }}
                />

                {/* 왼쪽: [번호] + 항목 이름 */}
                <div className="relative z-10 flex items-center gap-3">
                  {/* 시청자가 칠 번호 뱃지 (1, 2, 3...) */}
                  <div className="w-8 h-8 rounded-xl bg-[#ffcc00] text-[#080c16] font-black text-sm flex items-center justify-center shadow-md shrink-0">
                    {idx + 1}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-black text-white">{item.name}</span>
                      {isLeading && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/20 text-[#ffcc00] border border-amber-500/40 font-black">
                          👑 1위
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 font-bold">
                      채팅 명령어: <code className="text-[#ffcc00]">!투표 {idx + 1}</code>
                    </span>
                  </div>
                </div>

                {/* 오른쪽: 득표수 및 비율 + 삭제 버튼 */}
                <div className="relative z-10 flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-base font-black text-[#ffcc00]">
                      {pct}%
                    </div>
                    <div className="text-xs font-bold text-slate-300">
                      {votes}표
                    </div>
                  </div>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="text-slate-500 hover:text-red-400 transition-colors p-1.5 rounded-lg hover:bg-white/5 cursor-pointer"
                    title="항목 삭제"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. 큼직한 룰렛 돌리기 버튼 */}
      <button
        onClick={triggerSpin}
        disabled={isSpinning || items.length === 0}
        className="btn-cheese w-full py-4 text-lg font-black tracking-wide shadow-xl shadow-amber-500/30 disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
      >
        <Sparkles size={22} />
        <span>{isSpinning ? '룰렛 회전 중...' : '🎡 투표 결과로 룰렛 돌리기!'}</span>
      </button>

      {/* 6. 최종 당첨자 발표 카드 */}
      {lastWinner && (
        <div className="glass-panel p-5 border-2 border-[#ffcc00] bg-gradient-to-r from-amber-950/80 to-slate-900/90 flex items-center justify-between gap-4 animate-fade-in shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#ffcc00] text-[#080c16] flex items-center justify-center text-2xl font-black shadow-lg">
              🎯
            </div>
            <div>
              <div className="text-xs font-black text-[#ffcc00]">축하합니다! 룰렛 최종 당첨</div>
              <h3 className="text-2xl font-black text-white mt-0.5">
                [{lastWinner.name}]
              </h3>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
