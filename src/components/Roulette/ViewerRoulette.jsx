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
  ListPlus, 
  Trophy,
  AlertCircle,
  HelpCircle,
  Clock,
  Settings
} from 'lucide-react';
import { chatBridge } from '../../services/chatBridge';
import { sounds } from '../../utils/soundEffects';

const STORAGE_KEY_VIEWER_ROULETTE = 'cheesepot_viewer_roulette_state';

const DEFAULT_VIEWER_ITEMS = [];

const getInitialState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_VIEWER_ROULETTE);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Failed to load viewer roulette state', e);
  }
  return null;
};

export default function ViewerRoulette() {
  const initialSaved = getInitialState();

  const [items, setItems] = useState(initialSaved?.items || DEFAULT_VIEWER_ITEMS);
  const [isSpinning, setIsSpinning] = useState(false);
  const [lastWinner, setLastWinner] = useState(initialSaved?.lastWinner || null);
  const [history, setHistory] = useState(initialSaved?.history || []);
  
  // 항목 모집 상태
  const [isCollectingActive, setIsCollectingActive] = useState(Boolean(initialSaved?.isCollectingActive));
  const [duplicatePolicy, setDuplicatePolicy] = useState(initialSaved?.duplicatePolicy || 'add_weight'); // 'add_weight' (표수증가) | 'allow_duplicate' (새조각추가) | 'reject' (거부)
  const [removeWinnerOnSpin, setRemoveWinnerOnSpin] = useState(Boolean(initialSaved?.removeWinnerOnSpin));
  const [maxItems, setMaxItems] = useState(initialSaved?.maxItems || 30);

  // 시청자 등록 알림 피드백
  const [recentAdded, setRecentAdded] = useState(null);
  const [noticeMessage, setNoticeMessage] = useState(null);

  // 직접 추가 입력창
  const [customItemInput, setCustomItemInput] = useState('');

  // 1. 상태 변경 시 localStorage 동기화
  useEffect(() => {
    try {
      const stateToSave = {
        items,
        lastWinner,
        history,
        isCollectingActive,
        duplicatePolicy,
        removeWinnerOnSpin,
        maxItems
      };
      localStorage.setItem(STORAGE_KEY_VIEWER_ROULETTE, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Failed to save viewer roulette state', e);
    }
  }, [items, lastWinner, history, isCollectingActive, duplicatePolicy, removeWinnerOnSpin, maxItems]);

  // 2. 실시간 채팅으로 시청자 항목 추가 처리 (!투표 [항목] 또는 !룰렛 [항목])
  useEffect(() => {
    const handleChat = (chatEvent) => {
      if (!isCollectingActive) return;

      const msg = (chatEvent.message || '').trim();
      const nickname = chatEvent.nickname || '익명시청자';

      // '!투표 [항목]' 또는 '!룰렛 [항목]' 또는 '!추가 [항목]' 파싱
      const match = msg.match(/^!(?:투표|룰렛|추가)\s+(.+)$/i);
      if (!match) return;

      const itemName = match[1].trim();
      if (!itemName || itemName.length > 20) return;

      setItems(prevItems => {
        // 이미 등록된 항목인지 확인
        const existingIndex = prevItems.findIndex(it => it.name.toLowerCase() === itemName.toLowerCase());

        if (existingIndex !== -1) {
          // 중복 항목 처리 정책
          if (duplicatePolicy === 'reject') {
            setNoticeMessage(`'${itemName}'은(는) 이미 등록된 항목입니다!`);
            setTimeout(() => setNoticeMessage(null), 3000);
            return prevItems;
          }

          if (duplicatePolicy === 'add_weight') {
            sounds.playPop();
            setRecentAdded({ name: itemName, creator: nickname, action: '가중치 +1' });
            setTimeout(() => setRecentAdded(null), 3000);

            return prevItems.map((it, idx) => {
              if (idx === existingIndex) {
                return { ...it, weight: (Number(it.weight) || 1) + 1 };
              }
              return it;
            });
          }
        }

        // 최대 항목 수 제한 확인
        if (prevItems.length >= maxItems) {
          setNoticeMessage(`최대 항목 수(${maxItems}개)에 도달했습니다!`);
          setTimeout(() => setNoticeMessage(null), 3000);
          return prevItems;
        }

        // 새 항목 추가
        sounds.playPop();
        setRecentAdded({ name: itemName, creator: nickname, action: '새 항목 추가' });
        setTimeout(() => setRecentAdded(null), 3000);

        return [
          ...prevItems,
          {
            id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
            name: itemName,
            weight: 1,
            creator: nickname
          }
        ];
      });
    };

    const unsubscribe = chatBridge.subscribe(handleChat);
    return () => unsubscribe();
  }, [isCollectingActive, duplicatePolicy, maxItems]);

  // 스트리머가 직접 항목 추가
  const handleAddDirectItem = (e) => {
    e?.preventDefault();
    const name = customItemInput.trim();
    if (!name) return;

    sounds.playClick();
    setItems(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        name,
        weight: 1,
        creator: '스트리머'
      }
    ]);
    setCustomItemInput('');
  };

  // 항목 삭제
  const handleRemoveItem = (id) => {
    sounds.playPop();
    setItems(prev => prev.filter(it => it.id !== id));
  };

  // 가중치 조절 (+ / -)
  const handleUpdateWeight = (id, delta) => {
    sounds.playClick();
    setItems(prev => prev.map(it => {
      if (it.id === id) {
        const nextW = Math.max(1, (Number(it.weight) || 1) + delta);
        return { ...it, weight: nextW };
      }
      return it;
    }));
  };

  // 항목 전체 비우기
  const handleClearAll = () => {
    if (!window.confirm('룰렛의 모든 항목을 비우시겠습니까?')) return;
    sounds.playPop();
    setItems([]);
    setLastWinner(null);
  };

  // 기본값으로 복원
  const handleResetDefault = () => {
    sounds.playClick();
    setItems(DEFAULT_VIEWER_ITEMS);
    setLastWinner(null);
  };

  // 룰렛 스핀 종료 시
  const handleSpinEnd = (winner) => {
    setLastWinner(winner);
    setHistory(prev => [
      {
        id: Date.now(),
        name: winner.name,
        creator: winner.creator || '스트리머',
        time: new Date().toLocaleTimeString('ko-KR')
      },
      ...prev.slice(0, 9)
    ]);

    // 당첨 항목 자동 제외 옵션
    if (removeWinnerOnSpin && items.length > 1) {
      setTimeout(() => {
        setItems(prev => prev.filter(it => it.id !== winner.id));
      }, 1500);
    }
  };

  const totalWeight = items.reduce((sum, it) => sum + (Number(it.weight) || 1), 0);

  return (
    <div className="w-full max-w-[1700px] mx-auto px-4 py-2 flex flex-col items-center select-none font-sans">
      {/* 알림 배너 */}
      {noticeMessage && (
        <div className="fixed top-20 z-50 px-5 py-2.5 rounded-2xl bg-rose-500/20 border-2 border-rose-400 text-rose-300 font-black text-sm shadow-2xl backdrop-blur-md animate-bounce flex items-center gap-2">
          <AlertCircle size={18} />
          <span>{noticeMessage}</span>
        </div>
      )}

      {/* 헤더 안내 바 */}
      <div className="w-full flex items-center justify-between mb-4 bg-[#0a0e1a] border border-[#ffcc00]/30 rounded-2xl px-6 py-3 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-[#ffcc00] flex items-center justify-center text-xl">
            🎡
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-black text-white">시청자 룰렛 스튜디오</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#ffcc00] text-black">
                채팅 참여형
              </span>
            </div>
            <p className="text-xs text-amber-300/80 mt-0.5">
              시청자가 채팅창에 <strong className="text-white underline">!투표 [항목이름]</strong>을 입력하면 실시간으로 룰렛 판에 추가됩니다!
            </p>
          </div>
        </div>

        {/* 모집 토글 버튼 */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              sounds.playClick();
              setIsCollectingActive(!isCollectingActive);
            }}
            style={{
              border: isCollectingActive ? '2px solid #ef4444' : '2px solid #ffcc00',
              backgroundColor: isCollectingActive ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 204, 0, 0.2)',
              color: isCollectingActive ? '#fca5a5' : '#ffcc00'
            }}
            className="px-5 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
          >
            <span className={`w-2.5 h-2.5 rounded-full ${isCollectingActive ? 'bg-red-500 animate-ping' : 'bg-amber-400'}`} />
            <span>{isCollectingActive ? '시청자 모집 중단' : '시청자 모집 시작'}</span>
          </button>
        </div>
      </div>

      {/* 메인 2열 그리드: 왼쪽 룰렛 캔버스 / 오른쪽 컨트롤 패널 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        {/* ============================================================== */}
        {/* 왼쪽: 인터랙티브 캔버스 룰렛 (6열) */}
        {/* ============================================================== */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center bg-[#0a0e1a] border border-white/10 rounded-3xl p-6 shadow-2xl relative">
          {/* 실시간 추가 피드백 뱃지 */}
          {recentAdded && (
            <div className="absolute top-4 left-6 z-20 px-3.5 py-1.5 rounded-xl bg-amber-500/20 border border-[#ffcc00] text-[#ffcc00] text-xs font-black shadow-lg animate-fade-in flex items-center gap-2">
              <Sparkles size={14} />
              <span>[{recentAdded.creator}] 님이 '{recentAdded.name}' {recentAdded.action}!</span>
            </div>
          )}

          {items.length === 0 ? (
            <div className="h-[460px] flex flex-col items-center justify-center text-center p-8">
              <div className="text-5xl mb-4">🎯</div>
              <h3 className="text-lg font-black text-white mb-1">등록된 항목이 없습니다</h3>
              <p className="text-xs text-slate-400 mb-4">
                우측 패널에서 직접 항목을 추가하거나 시청자 모집을 시작해보세요!
              </p>
              <button
                onClick={handleResetDefault}
                className="btn-cheese px-4 py-2 rounded-xl text-xs font-black"
              >
                기본 예시 항목 불러오기
              </button>
            </div>
          ) : (
            <RouletteWheel
              items={items}
              isSpinning={isSpinning}
              setIsSpinning={setIsSpinning}
              onSpinEnd={handleSpinEnd}
            />
          )}

          {/* 하단 총 항목 수 & 확률 안내 */}
          <div className="w-full mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400 font-bold px-2">
            <span>총 등록 항목: <strong className="text-[#ffcc00]">{items.length}개</strong> (최대 {maxItems}개)</span>
            <span>총 가중치 합: <strong className="text-white">{totalWeight}</strong></span>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 오른쪽: 항목 관리 및 설정 컨트롤 (6열) */}
        {/* ============================================================== */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* 1. 직접 항목 추가 & 일괄 버튼 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <h3 className="text-sm font-black text-white mb-3 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <ListPlus size={16} className="text-[#ffcc00]" />
                스트리머 직접 추가
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleClearAll}
                  className="text-xs text-rose-400 hover:text-rose-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 size={12} />
                  전체 비우기
                </button>
              </div>
            </h3>

            <form onSubmit={handleAddDirectItem} className="flex gap-2">
              <input
                type="text"
                value={customItemInput}
                onChange={(e) => setCustomItemInput(e.target.value)}
                placeholder="항목 이름을 입력하세요 (예: 삼겹살, 벌칙노래)"
                maxLength={20}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#060a14] border border-white/15 text-white font-bold text-xs focus:border-[#ffcc00] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!customItemInput.trim()}
                className="btn-cheese px-5 py-2.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Plus size={14} />
                추가
              </button>
            </form>
          </div>

          {/* 2. 등록된 룰렛 항목 리스트 (스크롤) */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl flex-1 flex flex-col min-h-[340px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Users size={16} className="text-cyan-400" />
                등록된 룰렛 조각 목록 ({items.length})
              </h3>
              <span className="text-[11px] text-slate-400 font-bold">
                확률 = 가중치 / 총합
              </span>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[360px] space-y-2 pr-1 custom-scrollbar">
              {items.length === 0 ? (
                <div className="h-40 flex items-center justify-center text-xs text-slate-500 font-bold">
                  등록된 조각이 없습니다. 채팅으로 !투표 [항목]을 받아보세요!
                </div>
              ) : (
                items.map((item, index) => {
                  const weight = Number(item.weight) || 1;
                  const percent = totalWeight > 0 ? ((weight / totalWeight) * 100).toFixed(1) : '0';

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[#060a14] border border-white/5 hover:border-amber-400/30 transition-all group"
                    >
                      {/* 항목명 및 제안자 */}
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-lg bg-white/5 text-[#ffcc00] font-black text-xs flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <div className="truncate">
                          <span className="text-white font-bold text-sm block truncate">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            제안: <strong className="text-amber-300">{item.creator || '스트리머'}</strong>
                          </span>
                        </div>
                      </div>

                      {/* 가중치 조절 및 확률 */}
                      <div className="flex items-center gap-3 shrink-0">
                        {/* 확률 퍼센트 */}
                        <span className="text-xs font-black text-[#ffcc00] w-14 text-right">
                          {percent}%
                        </span>

                        {/* 가중치 +/- 조절기 */}
                        <div className="flex items-center gap-1 bg-white/5 rounded-xl p-1 border border-white/10">
                          <button
                            onClick={() => handleUpdateWeight(item.id, -1)}
                            disabled={weight <= 1}
                            className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black text-xs flex items-center justify-center cursor-pointer disabled:opacity-30"
                          >
                            -
                          </button>
                          <span className="w-7 text-center font-black text-xs text-white">
                            {weight}
                          </span>
                          <button
                            onClick={() => handleUpdateWeight(item.id, 1)}
                            className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 text-white font-black text-xs flex items-center justify-center cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        {/* 개별 삭제 버튼 */}
                        <button
                          onClick={() => handleRemoveItem(item.id)}
                          className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                          title="삭제"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* 규칙 설정 옵션 (중복 정책 & 당첨자 자동 제외) */}
            <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#ffcc00', marginBottom: '4px' }}>
                  동일 항목 중복 입력 시:
                </label>
                <select
                  value={duplicatePolicy}
                  onChange={(e) => setDuplicatePolicy(e.target.value)}
                  style={{
                    backgroundColor: '#070b16',
                    color: '#ffffff',
                    border: '1.5px solid rgba(255, 204, 0, 0.4)',
                    borderRadius: '10px',
                    padding: '6px 10px',
                    fontSize: '12px',
                    fontWeight: '800',
                    width: '100%',
                    cursor: 'pointer'
                  }}
                  className="focus:outline-none focus:border-[#ffcc00]"
                >
                  <option value="add_weight" style={{ backgroundColor: '#070b16', color: '#ffffff' }}>표수/가중치 +1 증가 (추천)</option>
                  <option value="allow_duplicate" style={{ backgroundColor: '#070b16', color: '#ffffff' }}>새로운 별도 조각 추가</option>
                  <option value="reject" style={{ backgroundColor: '#070b16', color: '#ffffff' }}>중복 입력 무시(거부)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">
                  당첨 후 처리:
                </label>
                <label className="flex items-center gap-2 cursor-pointer mt-1.5">
                  <input
                    type="checkbox"
                    checked={removeWinnerOnSpin}
                    onChange={(e) => setRemoveWinnerOnSpin(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 accent-[#ffcc00] cursor-pointer"
                  />
                  <span className="text-xs text-white font-bold">당첨된 항목 자동 제외</span>
                </label>
              </div>
            </div>
          </div>

          {/* 3. 최근 당첨 히스토리 */}
          {history.length > 0 && (
            <div className="bg-[#0a0e1a] border border-white/10 rounded-2xl p-4 shadow-xl">
              <h4 className="text-xs font-black text-slate-300 mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-amber-400">
                  <History size={14} />
                  최근 당첨 기록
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
                    <span className="text-[10px] text-slate-400">({h.creator})</span>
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
