import React, { useState, useEffect, useRef } from 'react';
import VoteWheel from './VoteWheel';
import { 
  Play, 
  Pause,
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
  Coins,
  X,
  FolderOpen,
  Save,
  Bookmark,
  ChevronDown,
  CheckCircle2
} from 'lucide-react';
import { chatBridge } from '../../services/chatBridge';
import { sounds } from '../../utils/soundEffects';

const STORAGE_KEY = 'cheesepot_vote_roulette_state';
const PRESETS_STORAGE_KEY = 'cheesepot_vote_roulette_presets';

// 초기 진입 시 기본 룰렛은 100% 비어있는 상태
const DEFAULT_CANDIDATES = [];

// 구버전 더미 데이터 체크
const isDummyDefault = (candList) => {
  if (!candList || candList.length === 0) return false;
  const names = candList.map(c => (c.name || '').trim());
  return names.some(n => n.includes('짜장면') || n.includes('짬뽕'));
};

const getInitialState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed?.candidates && isDummyDefault(parsed.candidates)) {
        parsed.candidates = [];
      }
      return parsed;
    }
  } catch (e) {
    console.error('Failed to load vote roulette state', e);
  }
  return null;
};

export default function VoteRoulette() {
  const initialSaved = getInitialState();

  // 1. 투표 룰렛 기본 상태 및 주제
  const [pollTitle, setPollTitle] = useState(initialSaved?.pollTitle || '투표');
  const [candidates, setCandidates] = useState(() => {
    if (initialSaved?.candidates && Array.isArray(initialSaved.candidates)) {
      if (isDummyDefault(initialSaved.candidates)) return [];
      return initialSaved.candidates;
    }
    return DEFAULT_CANDIDATES;
  });

  // 2. 투표 진행 및 타이머 상태 (상시 투표 접수 ON)
  const [isVotingActive, setIsVotingActive] = useState(true);
  const [initialTimerSetting, setInitialTimerSetting] = useState(
    typeof initialSaved?.initialTimerSetting === 'number' ? initialSaved.initialTimerSetting : 0
  );
  const [timerSeconds, setTimerSeconds] = useState(
    typeof initialSaved?.timerSeconds === 'number' && initialSaved.timerSeconds > 0 ? initialSaved.timerSeconds : 0
  );

  // 3. 후원 투표 및 중복 투표 규칙
  const [isDonationOnly, setIsDonationOnly] = useState(Boolean(initialSaved?.isDonationOnly));
  const [cheesePerVote, setCheesePerVote] = useState(initialSaved?.cheesePerVote || 1000);
  // 0표 항목 룰렛 포함 여부 (기본값 true: 0표도 포함)
  const [includeZeroVotes, setIncludeZeroVotes] = useState(
    initialSaved?.includeZeroVotes !== undefined ? Boolean(initialSaved.includeZeroVotes) : true
  );
  
  // 1인 1표 참여자 명단
  const [votersSet, setVotersSet] = useState(() => new Set(initialSaved?.votersList || []));
  const votersRef = useRef(votersSet);
  useEffect(() => {
    votersRef.current = votersSet;
  }, [votersSet]);

  const candidatesRef = useRef(candidates);
  useEffect(() => {
    candidatesRef.current = candidates;
  }, [candidates]);

  // 4. 룰렛 스핀 상태
  const [isSpinning, setIsSpinning] = useState(false);
  const isSpinningRef = useRef(isSpinning);
  useEffect(() => {
    isSpinningRef.current = isSpinning;
  }, [isSpinning]);
  const [lastWinner, setLastWinner] = useState(initialSaved?.lastWinner || null);
  const [history, setHistory] = useState(initialSaved?.history || []);
  const [showWinnerModal, setShowWinnerModal] = useState(false);

  // 5. 모달 및 드롭다운 상태
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
  const [newPresetNameInput, setNewPresetNameInput] = useState('');
  const [isExtendMenuOpen, setIsExtendMenuOpen] = useState(false);
  const extendMenuRef = useRef(null);

  // 6. 보관함 상태
  const [presets, setPresets] = useState(() => {
    try {
      const saved = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.slice(0, 3);
      }
    } catch (e) {
      console.error('Failed to load vote roulette presets', e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch (e) {
      console.error('Failed to save vote roulette presets', e);
    }
  }, [presets]);

  // 후보 추가 입력창 & 알림 메시지
  const [newCandidateInput, setNewCandidateInput] = useState('');
  const [noticeMessage, setNoticeMessage] = useState(null);

  // 모달 임시 편집 상태
  const [tempTitle, setTempTitle] = useState(pollTitle);
  const [tempTimerMinutes, setTempTimerMinutes] = useState(Math.floor(initialTimerSetting / 60));
  const [tempTimerSecondsInput, setTempTimerSecondsInput] = useState(initialTimerSetting % 60);
  const [tempDonationOnly, setTempDonationOnly] = useState(isDonationOnly);
  const [tempCheeseInput, setTempCheeseInput] = useState(cheesePerVote.toString());
  const [tempIncludeZeroVotes, setTempIncludeZeroVotes] = useState(
    initialSaved?.includeZeroVotes !== undefined ? Boolean(initialSaved.includeZeroVotes) : true
  );
  const [tempCandidates, setTempCandidates] = useState([...candidates]);
  const [modalNewCandidate, setModalNewCandidate] = useState('');

  // 시간 연장 드롭다운 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (extendMenuRef.current && !extendMenuRef.current.contains(e.target)) {
        setIsExtendMenuOpen(false);
      }
    };
    if (isExtendMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isExtendMenuOpen]);

  // 시간 연장 함수 (+30초, +1분, +3분)
  const handleExtendTimer = (additionalSeconds, label) => {
    sounds.playPop();
    setIsExtendMenuOpen(false);

    setTimerSeconds((prev) => {
      const base = prev > 0 ? prev : 0;
      return base + additionalSeconds;
    });

    setInitialTimerSetting((prev) => {
      const base = prev > 0 ? prev : 0;
      return base + additionalSeconds;
    });

    setIsVotingActive(true);
    setNoticeMessage(`⏱️ 투표 시간이 ${label} 연장되었습니다!`);
    setTimeout(() => setNoticeMessage(null), 3000);
  };

  // 1. 상태 변경 시 localStorage 동기화
  useEffect(() => {
    try {
      const stateToSave = {
        pollTitle,
        candidates,
        isVotingActive,
        timerSeconds,
        initialTimerSetting,
        isDonationOnly,
        cheesePerVote,
        includeZeroVotes,
        votersList: Array.from(votersSet),
        lastWinner,
        history
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Failed to save vote roulette state', e);
    }
  }, [pollTitle, candidates, isVotingActive, timerSeconds, initialTimerSetting, isDonationOnly, cheesePerVote, includeZeroVotes, votersSet, lastWinner, history]);

  // 2. 타이머 인터벌 카운트다운/경과
  useEffect(() => {
    let timerId = null;
    if (isVotingActive) {
      timerId = setInterval(() => {
        setTimerSeconds((prev) => {
          if (initialTimerSetting > 0) {
            if (prev <= 1) {
              clearInterval(timerId);
              setIsVotingActive(false);
              sounds.playWin();
              setNoticeMessage('🔔 투표 시간이 종료되었습니다! 이제 룰렛을 돌려보세요!');
              setTimeout(() => setNoticeMessage(null), 4000);
              return 0;
            }
            if (prev <= 5) {
              sounds.playCountdown();
            }
            return prev - 1;
          } else {
            return prev + 1;
          }
        });
      }, 1000);
    }
    return () => clearInterval(timerId);
  }, [isVotingActive, initialTimerSetting]);

  // 3. 실시간 채팅 & 치즈 후원 투표 처리
  useEffect(() => {
    const handleChat = (chatEvent) => {
      if (chatEvent.isSystem || chatEvent.nickname === '시스템 봇' || chatEvent.nickname === '시스템') {
        return;
      }

      const msg = (chatEvent.message || '').trim();
      const nickname = chatEvent.nickname || '익명시청자';
      const userKey = (chatEvent.userId || chatEvent.nickname || '').trim().toLowerCase();
      const isDonation = Boolean(chatEvent.isDonation);
      const donationAmount = Number(chatEvent.donationAmount) || 0;

      const currentList = candidatesRef.current;
      if (currentList.length === 0) return;

      // 번호 파싱 ('1', '1번', '!투표 1', '!1', '!투표 [1]') 또는 후보 이름 매칭
      let pickedIndex = -1;

      // 1. 숫자 번호 매칭 ('!투표 1', '!투표1', '1', '1번', '!1', '[1]')
      const numMatch = msg.match(/^!?투표\s*\[?(\d+)\]?/i) || msg.match(/^!?(\d+)\s*번?$/);
      if (numMatch) {
        const num = parseInt(numMatch[1], 10);
        if (num >= 1 && num <= currentList.length) {
          pickedIndex = num - 1;
        }
      }

      // 2. 후보 이름 매칭 (예: '!투표 치킨', '치킨', '!투표 [피자]')
      if (pickedIndex === -1) {
        const cleanMsg = msg
          .replace(/^!?투표\s*/i, '')
          .replace(/^\[|\]$/g, '')
          .trim()
          .toLowerCase();

        if (cleanMsg) {
          // 정확 일치 우선
          pickedIndex = currentList.findIndex(c => (c.name || '').trim().toLowerCase() === cleanMsg);
          // 포함 일치 (예: 후보명이 '황금올리브 치킨'인데 '치킨'으로 투표한 경우)
          if (pickedIndex === -1 && cleanMsg.length >= 2) {
            pickedIndex = currentList.findIndex(c => (c.name || '').trim().toLowerCase().includes(cleanMsg));
          }
        }
      }

      if (pickedIndex === -1) return;

      // 룰렛이 돌아가는 동안에는 채팅/후원 투표 차단 (회전 종료 후 가능)
      if (isSpinningRef.current) {
        setNoticeMessage('🎡 룰렛이 돌아가는 중에는 투표할 수 없습니다! (회전 종료 후 가능)');
        setTimeout(() => setNoticeMessage(null), 2500);
        return;
      }

      const targetCandidate = currentList[pickedIndex];

      // 투표가 중단/마감 상태인 경우 피드백
      if (!isVotingActive) {
        sounds.playPop();
        setNoticeMessage('⚠️ 현재는 투표 마감 상태입니다. 상단의 [투표 시작]을 눌러주세요!');
        return;
      }

      // [규칙 A: 치즈 후원 투표인 경우] -> 중복 투표 무제한 가능! (치즈 금액 / 1표당 가격만큼 누적)
      if (isDonation && donationAmount > 0) {
        const votesToAdd = Math.max(1, Math.floor(donationAmount / cheesePerVote));
        
        sounds.playDonation();
        setCandidates((prev) => {
          const next = [...prev];
          if (next[pickedIndex]) {
            next[pickedIndex] = {
              ...next[pickedIndex],
              votes: (Number(next[pickedIndex].votes) || 0) + votesToAdd,
              totalCheese: (Number(next[pickedIndex].totalCheese) || 0) + donationAmount
            };
          }
          return next;
        });

        setNoticeMessage(`🧀 [${nickname}] 님이 ${donationAmount.toLocaleString()}치즈로 [${targetCandidate.name}]에 ${votesToAdd}표 투표! (룰렛 면적 급상승)`);
        setTimeout(() => setNoticeMessage(null), 3500);
        return;
      }

      // [규칙 B: 후원 전용 모드인데 일반 채팅으로 투표한 경우]
      if (isDonationOnly && !isDonation) {
        sounds.playPop();
        setNoticeMessage(`🧀 현재는 치즈 후원 투표 전용 모드입니다. (${cheesePerVote}치즈당 1표)`);
        setTimeout(() => setNoticeMessage(null), 3000);
        return;
      }

      // [규칙 C: 일반 채팅 투표] -> 1인 1표 엄격 제한
      if (votersRef.current.has(userKey)) {
        sounds.playPop();
        setNoticeMessage(`⚠️ [${nickname}] 님은 이미 투표하셨습니다! (일반 투표는 1인 1표 제한)`);
        setTimeout(() => setNoticeMessage(null), 2500);
        return;
      }

      // 1인 1표 등록
      votersRef.current.add(userKey);
      setVotersSet(new Set(votersRef.current));

      sounds.playVote();
      const targetId = targetCandidate.id;
      setCandidates((prev) => {
        return prev.map((c, i) => {
          if (c.id === targetId || i === pickedIndex) {
            return {
              ...c,
              votes: (Number(c.votes) || 0) + 1
            };
          }
          return c;
        });
      });

      setNoticeMessage(`🗳️ [${nickname}] 님이 [${targetCandidate.name}]에 투표하셨습니다!`);
      setTimeout(() => setNoticeMessage(null), 2500);
    };

    const unsubscribe = chatBridge.subscribe(handleChat);
    return () => unsubscribe();
  }, [isVotingActive, isDonationOnly, cheesePerVote]);

  // 총 득표수 계산
  const totalVotes = candidates.reduce((sum, c) => sum + (Number(c.votes) || 0), 0);
  const totalCheese = candidates.reduce((sum, c) => sum + (Number(c.totalCheese) || 0), 0);

  // 투표 시작 / 중단 토글
  const toggleVoting = () => {
    sounds.playPop();
    setIsVotingActive(prev => !prev);
  };

  // 표 초기화
  const handleResetVotes = () => {
    sounds.playTrash();
    setCandidates(prev => prev.map(c => ({ ...c, votes: 0, totalCheese: 0 })));
    votersRef.current = new Set();
    setVotersSet(new Set());
    setNoticeMessage('🗑️ 모든 득표수와 참여자 명단이 초기화되었습니다.');
    setTimeout(() => setNoticeMessage(null), 2500);
  };

  // 후보 추가 (스트리머 직접 입력)
  const handleAddCandidate = (e) => {
    e?.preventDefault();
    if (isSpinning) {
      setNoticeMessage('🎡 룰렛이 돌아가는 중에는 후보를 추가할 수 없습니다!');
      setTimeout(() => setNoticeMessage(null), 2500);
      return;
    }
    const name = newCandidateInput.trim();
    if (!name) return;
    if (candidates.length >= 20) {
      alert('후보는 최대 20개까지만 등록할 수 있습니다.');
      return;
    }

    sounds.playPop();
    const newCand = {
      id: Date.now().toString(),
      name,
      votes: 0,
      totalCheese: 0
    };
    setCandidates(prev => [...prev, newCand]);
    setNewCandidateInput('');
  };

  // 후보 삭제
  const handleRemoveCandidate = (id) => {
    sounds.playTrash();
    setCandidates(prev => prev.filter(c => c.id !== id));
  };

  // 설정 모달 열기
  const openSettings = () => {
    sounds.playPop();
    setTempTitle(pollTitle);
    setTempTimerMinutes(Math.floor(initialTimerSetting / 60));
    setTempTimerSecondsInput(initialTimerSetting % 60);
    setTempDonationOnly(isDonationOnly);
    setTempCheeseInput(cheesePerVote.toString());
    setTempIncludeZeroVotes(includeZeroVotes);
    setTempCandidates([...candidates]);
    setModalNewCandidate('');
    setIsSettingsOpen(true);
  };

  // 설정 저장
  const saveSettings = () => {
    sounds.playWin();
    const newTimerTotal = Math.max(0, (tempTimerMinutes * 60) + tempTimerSecondsInput);

    setPollTitle(tempTitle.trim() || '투표');
    setInitialTimerSetting(newTimerTotal);
    setTimerSeconds(newTimerTotal);
    setIsDonationOnly(tempDonationOnly);
    setCheesePerVote(Math.max(100, parseInt(tempCheeseInput) || 1000));
    setIncludeZeroVotes(tempIncludeZeroVotes);
    setCandidates(tempCandidates);

    setIsSettingsOpen(false);
    setNoticeMessage('⚙️ 투표 룰렛 설정이 성공적으로 저장되었습니다!');
    setTimeout(() => setNoticeMessage(null), 3000);
  };

  // 룰렛 보관함 저장
  const handleSavePreset = (e) => {
    e?.preventDefault();
    if (candidates.length === 0) {
      alert('저장할 후보 항목이 없습니다.');
      return;
    }
    if (presets.length >= 3) {
      alert('룰렛은 최대 3개까지만 저장할 수 있습니다. 기존 룰렛을 먼저 삭제해 주세요.');
      return;
    }

    sounds.playWin();
    const name = newPresetNameInput.trim() || `${pollTitle || '투표 룰렛'} (${candidates.length}개 후보)`;
    const newPreset = {
      id: Date.now().toString(),
      name,
      pollTitle,
      candidates: JSON.parse(JSON.stringify(candidates)),
      createdAt: new Date().toLocaleDateString('ko-KR')
    };

    setPresets(prev => [newPreset, ...prev].slice(0, 3));
    setNewPresetNameInput('');
    setNoticeMessage(`💾 '${name}' 룰렛이 보관함에 저장되었습니다.`);
    setTimeout(() => setNoticeMessage(null), 3000);
  };

  // 룰렛 보관함 불러오기
  const handleLoadPreset = (preset) => {
    if (!window.confirm(`'${preset.name}' 룰렛을 불러오시겠습니까? 현재 구성된 후보 목록이 대체됩니다.`)) return;
    sounds.playPop();
    setPollTitle(preset.pollTitle || '투표');
    setCandidates(preset.candidates.map(c => ({ ...c, votes: 0, totalCheese: 0 })));
    votersRef.current = new Set();
    setVotersSet(new Set());
    setIsPresetModalOpen(false);
    setNoticeMessage(`📁 '${preset.name}' 룰렛을 성공적으로 불러왔습니다!`);
    setTimeout(() => setNoticeMessage(null), 3000);
  };

  // 룰렛 보관함 삭제
  const handleDeletePreset = (id) => {
    sounds.playTrash();
    setPresets(prev => prev.filter(p => p.id !== id));
  };

  // 스핀 완료 핸들러
  const handleSpinEnd = (winner) => {
    setLastWinner(winner);
    setHistory(prev => [
      { id: Date.now().toString(), name: winner.name, votes: winner.votes, time: new Date().toLocaleTimeString('ko-KR') },
      ...prev
    ].slice(0, 20));
    setShowWinnerModal(true);
  };

  // 시간 포맷 (00:00)
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // 0표 제외 필터링: includeZeroVotes가 false이고 1표 이상 득표한 후보가 1개 이상 있을 때 0표 후보 제외
  const hasVotedCandidate = candidates.some(c => (Number(c.votes) || 0) > 0);
  const wheelItems = (!includeZeroVotes && hasVotedCandidate)
    ? candidates.filter(c => (Number(c.votes) || 0) > 0)
    : candidates;

  return (
    <div className="w-full max-w-[1700px] mx-auto px-4 py-2 flex flex-col items-center select-none font-sans text-white">
      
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
      <div className="w-full flex flex-wrap items-center justify-between gap-4 mb-4 bg-[#0a0e1a] border border-[#ffcc00]/30 rounded-2xl px-6 py-3.5 shadow-lg relative z-10">
        
        {/* 좌측: 타이틀 & 주제 & 실시간 상태 배지 */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-[#ffcc00] flex items-center justify-center text-2xl shadow-inner shrink-0">
            🗳️
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-white">투표 룰렛 스튜디오</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#ffcc00] text-black shadow-sm">
                주제: {pollTitle}
              </span>
              
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-black flex items-center gap-1.5 ${
                isVotingActive ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300' : 'bg-red-500/20 border border-red-400 text-red-300'
              }`}>
                <span className={`w-2 h-2 rounded-full ${isVotingActive ? 'bg-emerald-400 animate-ping' : 'bg-red-400'}`} />
                <span>{isVotingActive ? '실시간 투표 중' : '투표 마감'}</span>
              </span>

              {isDonationOnly ? (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-purple-500/20 border border-purple-400 text-purple-300">
                  🧀 {cheesePerVote.toLocaleString()}치즈 전용
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/10 border border-amber-400/40 text-amber-300">
                  1인 1표 일반투표 + 후원 중복투표
                </span>
              )}
            </div>

            <p className="text-xs text-amber-300/80 mt-1">
              시청자 투표수에 비례해 룰렛의 <strong className="text-white underline">부채꼴 면적(가중치 %)</strong>이 실시간으로 커집니다! (표가 적어도 당첨 가능)
            </p>
          </div>
        </div>

        {/* 우측 컨트롤: 타이머 + 시간 연장 + 투표 시작/중단 + 표 초기화 + 보관함 + 설정 */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          
          {/* 타이머 배지 */}
          <div 
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#ffffff',
              backdropFilter: 'blur(8px)'
            }}
            className="flex items-center gap-2 px-3 py-2 rounded-xl"
            title="남은 투표 시간"
          >
            <Clock size={15} className={isVotingActive ? "text-[#ffcc00] animate-spin" : "text-slate-400"} />
            <span className="font-mono text-sm font-black text-white">
              {formatTime(timerSeconds)}
            </span>
            <span className="text-[10px] text-slate-400 font-bold">
              {initialTimerSetting > 0 ? '남음' : '경과'}
            </span>
          </div>

          {/* 시간 연장 드롭다운 버튼 */}
          <div className="relative" ref={extendMenuRef}>
            <button
              type="button"
              onClick={() => {
                sounds.playPop();
                setIsExtendMenuOpen(prev => !prev);
              }}
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.65)',
                border: isExtendMenuOpen ? '1px solid #ffcc00' : '1px solid rgba(255, 204, 0, 0.5)',
                color: '#ffcc00',
                backdropFilter: 'blur(8px)',
                boxShadow: isExtendMenuOpen ? '0 0 10px rgba(255, 204, 0, 0.25)' : 'none'
              }}
              className="px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all hover:bg-amber-950/40 hover:border-[#ffcc00] active:scale-95 cursor-pointer shadow-md"
              title="투표 시간 연장하기"
            >
              <Clock size={14} className="text-[#ffcc00]" />
              <span>시간 연장</span>
              <ChevronDown 
                size={13} 
                className={`transition-transform duration-200 ${isExtendMenuOpen ? 'rotate-180 text-white' : 'text-[#ffcc00]'}`} 
              />
            </button>

            {/* 30초 / 1분 / 3분 드롭다운 메뉴 */}
            {isExtendMenuOpen && (
              <div 
                style={{
                  backgroundColor: 'rgba(10, 14, 26, 0.96)',
                  border: '1px solid rgba(255, 204, 0, 0.6)',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.8), 0 0 15px rgba(255, 204, 0, 0.2)',
                  backdropFilter: 'blur(12px)',
                  minWidth: '130px'
                }}
                className="absolute top-full left-0 mt-1.5 z-40 rounded-2xl p-1.5 flex flex-col gap-1 shadow-2xl animate-fade-in"
              >
                <div className="px-2.5 py-1 text-[10px] font-black text-slate-400 border-b border-white/10 mb-0.5 flex items-center justify-between">
                  <span>시간 연장</span>
                  <span className="text-[#ffcc00] text-[9px] font-mono">SELECT</span>
                </div>
                {[
                  { seconds: 30, label: '30초' },
                  { seconds: 60, label: '1분' },
                  { seconds: 180, label: '3분' }
                ].map((opt) => (
                  <button
                    key={opt.seconds}
                    type="button"
                    onClick={() => handleExtendTimer(opt.seconds, opt.label)}
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      cursor: 'pointer'
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold hover:bg-amber-400/20 hover:text-[#ffcc00] hover:border-amber-400/40 flex items-center justify-between transition-all group active:scale-95"
                  >
                    <span className="font-extrabold group-hover:translate-x-0.5 transition-transform">+{opt.label}</span>
                    <span className="text-[10px] text-amber-300/80 font-mono">연장</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 투표 시작 / 중단 토글 버튼 */}
          <button
            onClick={toggleVoting}
            style={{
              border: isVotingActive ? '1px solid #ef4444' : '1px solid #ffcc00',
              backgroundColor: isVotingActive ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 204, 0, 0.2)',
              color: isVotingActive ? '#fca5a5' : '#ffcc00',
              backdropFilter: 'blur(8px)'
            }}
            className="px-3.5 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
          >
            {isVotingActive ? (
              <>
                <Pause size={14} />
                <span>투표 중단</span>
              </>
            ) : (
              <>
                <Play size={14} />
                <span>투표 시작</span>
              </>
            )}
          </button>

          {/* 표 초기화 버튼 */}
          <button
            onClick={handleResetVotes}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
              border: '1px solid rgba(244, 63, 94, 0.4)',
              color: '#fca5a5'
            }}
            className="px-3 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:bg-rose-950/40 hover:border-rose-400 active:scale-95 cursor-pointer shadow-md"
            title="모든 득표수와 1인 1표 참여자 명단을 초기화합니다"
          >
            <Trash2 size={14} />
            <span>표 초기화</span>
          </button>

          {/* 룰렛 보관함 버튼 */}
          <button
            onClick={() => {
              sounds.playPop();
              setIsPresetModalOpen(true);
            }}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
              border: '1px solid rgba(255, 204, 0, 0.4)',
              color: '#ffcc00'
            }}
            className="px-3 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:bg-amber-950/40 hover:border-[#ffcc00] active:scale-95 cursor-pointer shadow-md"
            title="투표 룰렛 저장 및 불러오기"
          >
            <FolderOpen size={14} />
            <span>룰렛 보관함</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-[#ffcc00]/20 font-mono">
              {presets.length}/3
            </span>
          </button>

          {/* 투표 설정 모달 버튼 */}
          <button
            onClick={openSettings}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.65)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#ffffff'
            }}
            className="px-3 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:bg-white/10 hover:border-white/50 active:scale-95 cursor-pointer shadow-md"
            title="투표 안건, 타이머, 후원 설정"
          >
            <Settings size={14} />
            <span>설정</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 메인 2열 그리드: 왼쪽 룰렛 캔버스 (6열) / 오른쪽 컨트롤 패널 (6열) */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        
        {/* ================= 왼쪽: 캔버스 룰렛 (6열) ================= */}
        <div className="lg:col-span-6 flex flex-col items-center justify-between bg-[#0a0e1a] border border-white/10 rounded-3xl p-6 shadow-2xl relative min-h-[580px]">
          <div className="w-full flex items-center justify-between mb-2">
            <span className="text-xs font-black text-slate-400 flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#ffcc00]" />
              투표 가중치 반응형 휠
            </span>
            <span className="text-xs font-bold text-amber-300">
              {!includeZeroVotes && hasVotedCandidate
                ? `룰렛 참여 ${wheelItems.length}개 / 전체 ${candidates.length}개 (0표 제외 ON)`
                : `총 ${candidates.length}개 후보`}
            </span>
          </div>

          {/* 캔버스 휠 */}
          <div className="my-auto py-2">
            <VoteWheel
              items={wheelItems}
              isSpinning={isSpinning}
              setIsSpinning={setIsSpinning}
              onSpinEnd={handleSpinEnd}
              topic={pollTitle}
            />
          </div>

          {/* 하단 투표 참여 요약 */}
          <div className="w-full pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>
              총 누적 득표수: <strong className="text-[#ffcc00] font-black">{totalVotes}표</strong>
              {totalCheese > 0 && <span className="text-purple-300 ml-1 font-bold">({totalCheese.toLocaleString()} 치즈)</span>}
            </span>
            <span>
              참여 시청자: <strong className="text-white font-bold">{votersSet.size}명</strong>
            </span>
          </div>
        </div>

        {/* ================= 오른쪽: 후보자 목록 및 실시간 득표율 (6열) ================= */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          
          {/* 1. 스트리머 직접 후보 추가 입력창 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-slate-300 flex items-center gap-1.5">
                <Plus size={14} className="text-[#ffcc00]" />
                스트리머 직접 후보 추가
              </span>
              <span className="text-[11px] text-slate-400">
                후보 번호는 등록 순서대로 자동 부여됩니다 (1, 2, 3...)
              </span>
            </div>
            <form onSubmit={handleAddCandidate} className="flex gap-2">
              <input
                type="text"
                value={newCandidateInput}
                onChange={(e) => setNewCandidateInput(e.target.value)}
                placeholder="추가할 후보 이름을 입력하세요 (예: 피자, 치킨, 햄버거)"
                maxLength={25}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#060a14] border border-white/10 text-white font-bold text-xs focus:border-[#ffcc00] focus:outline-none transition-colors"
              />
              <button
                type="submit"
                disabled={!newCandidateInput.trim()}
                className="px-5 py-2.5 rounded-xl bg-[#060a14] hover:bg-amber-500/25 text-[#ffcc00] border border-[#ffcc00]/60 hover:border-[#ffcc00] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-30 transition-all active:scale-95"
              >
                <Plus size={14} />
                후보 추가
              </button>
            </form>
          </div>

          {/* 2. 등록된 후보자 목록 & 실시간 룰렛 면적 점유율 게이지 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl flex-1 flex flex-col min-h-[360px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Users size={16} className="text-cyan-400" />
                등록된 투표 후보 목록 ({candidates.length})
              </h3>
              <span className="text-[11px] text-amber-300 font-bold">
                투표 주제: <strong className="text-white underline">{pollTitle}</strong>
              </span>
            </div>

            {/* 후보 카드 리스트 */}
            <div className="flex-1 overflow-y-auto max-h-[380px] space-y-2.5 pr-1 custom-scrollbar">
              {candidates.length === 0 ? (
                <div className="h-44 flex flex-col items-center justify-center text-xs text-slate-500 font-bold gap-2">
                  <VoteIcon size={32} className="text-slate-600 mb-1" />
                  <span>등록된 후보가 없습니다.</span>
                  <span className="text-[11px] text-slate-600">위의 입력창에서 후보를 등록하면 룰렛 판이 생성됩니다.</span>
                </div>
              ) : (
                candidates.map((c, index) => {
                  const votes = Number(c.votes) || 0;
                  const percent = totalVotes > 0 ? ((votes / totalVotes) * 100).toFixed(1) : (100 / candidates.length).toFixed(1);

                  return (
                    <div
                      key={c.id || index}
                      className="p-3.5 rounded-2xl bg-[#060a14] border border-white/5 hover:border-amber-400/30 transition-all"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-lg bg-white/5 text-[#ffcc00] font-black text-xs flex items-center justify-center shrink-0 border border-white/10">
                            {index + 1}
                          </span>
                          <span className="text-white font-black text-sm truncate">
                            {c.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-black text-white">
                            <strong className="text-[#ffcc00] text-sm">{votes}표</strong>
                            {c.totalCheese > 0 && (
                              <span className="text-purple-300 text-[11px] ml-1">({c.totalCheese.toLocaleString()} 치즈)</span>
                            )}
                          </span>
                          <span className="text-xs font-black text-[#ffcc00] w-14 text-right font-mono">
                            {percent}%
                          </span>
                          <button
                            onClick={() => handleRemoveCandidate(c.id)}
                            className="w-7 h-7 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 flex items-center justify-center transition-colors cursor-pointer"
                            title="후보 삭제"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* 룰렛 면적 점유율 게이지 바 */}
                      <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-white/5">
                        <div
                          style={{
                            width: `${Math.max(2, parseFloat(percent))}%`,
                            backgroundColor: '#ffcc00',
                            boxShadow: '0 0 8px rgba(255, 204, 0, 0.6)'
                          }}
                          className="h-full rounded-full transition-all duration-300"
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* 하단 채팅 투표 안내 가이드 */}
            <div 
              style={{
                marginTop: '16px',
                paddingTop: '12px',
                borderTop: '1px solid rgba(255, 255, 255, 0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12px',
                color: '#cbd5e1'
              }}
            >
              <span>
                시청자 투표 방법:&nbsp;
                <strong style={{ color: '#ffcc00', fontWeight: '900' }}>
                  채팅창에 숫자 번호(1, 2) 또는 !투표 [번호/이름]
                </strong>
              </span>
              <button
                onClick={openSettings}
                style={{
                  color: '#ffcc00',
                  fontWeight: '800',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer'
                }}
                className="hover:underline"
              >
                <Settings size={13} />
                <span>주제 / 후원 규칙 변경</span>
              </button>
            </div>
          </div>

          {/* 최근 당첨 기록 */}
          {history.length > 0 && (
            <div className="bg-[#0a0e1a] border border-white/10 rounded-2xl p-4 shadow-xl">
              <div className="text-xs font-black text-slate-300 mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-amber-400">
                  <History size={14} />
                  최근 당첨 기록 ({history.length})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sounds.playPop();
                    setHistory([]);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-700 bg-white/5 hover:bg-rose-500/15 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-sm active:scale-95"
                >
                  <Trash2 size={12} />
                  <span>기록 초기화</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {history.slice(0, 6).map((h, i) => (
                  <span
                    key={h.id || i}
                    className="px-3 py-1 rounded-xl bg-[#060a14] border border-amber-400/20 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Trophy size={12} className="text-[#ffcc00]" />
                    <strong className="text-[#ffcc00]">{h.name}</strong>
                    <span className="text-[10px] text-slate-400">({h.votes}표)</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* 1. 투표 룰렛 설정 모달 */}
      {/* ============================================================== */}
      {isSettingsOpen && (
        <div
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in"
        >
          <div
            style={{ backgroundColor: '#0b1120', border: '2px solid rgba(255, 204, 0, 0.5)' }}
            className="rounded-3xl p-6 max-w-lg w-full shadow-2xl relative max-h-[90vh] overflow-y-auto custom-scrollbar"
          >
            
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-[#ffcc00] flex items-center justify-center font-black">
                  <Settings size={18} />
                </div>
                <h2 className="text-base font-black text-white">투표 룰렛 설정</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="w-8 h-8 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-left">
              
              {/* 1. 투표 안건/주제 입력 */}
              <div>
                <label className="block text-xs font-black text-amber-300 mb-1.5">
                  투표 안건 / 룰렛 주제 (룰렛 정가운데 표시)
                </label>
                <input
                  type="text"
                  value={tempTitle}
                  onChange={(e) => setTempTitle(e.target.value)}
                  placeholder="예: 오늘의 저녁 메뉴, 이번 주말 게임"
                  maxLength={25}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#060a14] border border-white/20 text-white font-bold text-xs focus:border-[#ffcc00] focus:outline-none"
                />
              </div>

              {/* 2. 투표 제한 시간 (타이머) */}
              <div className="p-3.5 rounded-2xl bg-[#060a14] border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-white flex items-center gap-1.5">
                    <Clock size={14} className="text-[#ffcc00]" />
                    투표 제한 시간 (타이머)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    0분 0초 = 무제한 경과 모드
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-white/10">
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={tempTimerMinutes}
                      onChange={(e) => setTempTimerMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-transparent text-white font-bold text-sm focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">분</span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-white/10">
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={tempTimerSecondsInput}
                      onChange={(e) => setTempTimerSecondsInput(Math.min(59, Math.max(0, parseInt(e.target.value) || 0)))}
                      className="w-full bg-transparent text-white font-bold text-sm focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">초</span>
                  </div>
                </div>

                {/* 퀵 타이머 버튼 */}
                <div className="flex gap-1.5 pt-1">
                  {[
                    { label: '30초', m: 0, s: 30 },
                    { label: '1분', m: 1, s: 0 },
                    { label: '2분', m: 2, s: 0 },
                    { label: '3분', m: 3, s: 0 },
                    { label: '무제한', m: 0, s: 0 }
                  ].map((p, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setTempTimerMinutes(p.m);
                        setTempTimerSecondsInput(p.s);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. 치즈 후원 투표 설정 */}
              <div className="p-3.5 rounded-2xl bg-[#060a14] border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-white flex items-center gap-1.5">
                      <Coins size={14} className="text-[#ffcc00]" />
                      치즈 후원 투표 규칙
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      일반채팅은 1인 1표, 후원은 치즈 금액 비례 중복 투표가 가능합니다.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-amber-300">
                      후원 1표당 가격
                    </label>
                    <div className="flex items-center gap-2 w-40">
                      <input
                        type="number"
                        min={100}
                        step={500}
                        value={tempCheeseInput}
                        onChange={(e) => setTempCheeseInput(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-xl bg-slate-900 border border-[#ffcc00]/40 text-[#ffcc00] font-black text-xs text-right focus:outline-none"
                      />
                      <span className="text-xs font-bold text-white shrink-0">치즈</span>
                    </div>
                  </div>

                  {/* 후원 전용 모드 토글 */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-slate-300 font-bold">
                      치즈 후원 전용 모드 (일반채팅 투표 차단)
                    </span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tempDonationOnly}
                        onChange={(e) => setTempDonationOnly(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-10 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#ffcc00]"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* 4. 0표 항목 룰렛 포함 설정 (ON/OFF) */}
              <div className="p-3.5 rounded-2xl bg-[#060a14] border border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="pr-4">
                    <span className="text-xs font-black text-white flex items-center gap-1.5">
                      <Sparkles size={14} className="text-[#ffcc00]" />
                      0표 항목 룰렛 포함 (ON/OFF)
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {tempIncludeZeroVotes
                        ? 'ON: 0표인 후보도 룰렛 조각에 포함되어 최소 확률로 역전 기회가 주어집니다.'
                        : 'OFF: 1표 이상 득표한 후보만 룰렛에 올라가며, 0표인 후보는 룰렛에서 제외됩니다.'}
                    </p>
                  </div>

                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={tempIncludeZeroVotes}
                      onChange={(e) => setTempIncludeZeroVotes(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#ffcc00]"></div>
                  </label>
                </div>

                {!tempIncludeZeroVotes && (
                  <div className="text-[10px] text-amber-300/90 bg-amber-400/10 px-2.5 py-1.5 rounded-lg border border-amber-400/20 leading-relaxed">
                    💡 1표 이상 득표한 후보가 생기면 0표 후보는 룰렛 판에서 자동으로 제외됩니다. (전원 0표일 때는 모두 균등하게 표시됩니다)
                  </div>
                )}
              </div>

              {/* 5. 후보 일괄 편집 */}
              <div>
                <label className="block text-xs font-black text-slate-300 mb-1.5">
                  후보 항목 편집 ({tempCandidates.length}개)
                </label>
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar mb-2">
                  {tempCandidates.map((c, idx) => (
                    <div key={c.id || idx} className="flex items-center gap-2 p-2 rounded-xl bg-[#060a14] border border-white/5">
                      <span className="w-5 h-5 rounded bg-white/5 text-[#ffcc00] text-xs font-black flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTempCandidates(prev => {
                            const next = [...prev];
                            next[idx] = { ...next[idx], name: val };
                            return next;
                          });
                        }}
                        className="flex-1 bg-transparent text-white font-bold text-xs focus:outline-none border-b border-transparent focus:border-[#ffcc00]"
                      />
                      <button
                        type="button"
                        onClick={() => setTempCandidates(prev => prev.filter((_, i) => i !== idx))}
                        className="text-slate-500 hover:text-rose-400 p-1"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* 모달 내 후보 추가 */}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={modalNewCandidate}
                    onChange={(e) => setModalNewCandidate(e.target.value)}
                    placeholder="새 후보 이름"
                    className="flex-1 px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-white text-xs font-bold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!modalNewCandidate.trim()) return;
                      setTempCandidates(prev => [
                        ...prev,
                        { id: Date.now().toString(), name: modalNewCandidate.trim(), votes: 0, totalCheese: 0 }
                      ]);
                      setModalNewCandidate('');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[#ffcc00]/20 border border-[#ffcc00] text-[#ffcc00] font-black text-xs cursor-pointer hover:bg-[#ffcc00]/30"
                  >
                    + 추가
                  </button>
                </div>
              </div>
            </div>

            {/* 모달 하단 버튼 */}
            <div className="flex gap-2 pt-5 border-t border-white/10 mt-4">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-300 cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={saveSettings}
                className="btn-cheese flex-1 py-2.5 rounded-xl text-xs font-black cursor-pointer shadow-lg shadow-amber-500/20"
              >
                설정 적용하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 2. 룰렛 보관함 모달 */}
      {/* ============================================================== */}
      {isPresetModalOpen && (
        <div
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in"
        >
          <div
            style={{ backgroundColor: '#0b1120', border: '2px solid rgba(255, 204, 0, 0.5)' }}
            className="rounded-3xl p-6 max-w-lg w-full shadow-2xl relative max-h-[85vh] flex flex-col"
          >
            
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-white/10">
              <div 
                style={{ backgroundColor: 'rgba(255, 204, 0, 0.15)', border: '1px solid rgba(255, 204, 0, 0.4)' }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#ffcc00] shrink-0"
              >
                <FolderOpen size={20} />
              </div>
              <div>
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  투표 룰렛 보관함
                </h2>
                <p className="text-xs text-slate-400">
                  자주 진행하는 투표 룰렛 후보 세트를 저장하고 불러올 수 있습니다. (최대 3개)
                </p>
              </div>
            </div>

            {/* 현재 룰렛 저장하기 폼 */}
            <div 
              style={{ backgroundColor: 'rgba(6, 10, 20, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
              className="rounded-2xl p-3.5 mb-4 shrink-0"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#ffcc00] mb-2">
                <span>현재 투표 룰렛 저장</span>
                <span className={presets.length >= 3 ? "text-amber-400 font-bold text-[11px]" : "text-slate-400 font-normal text-[11px]"}>
                  {presets.length >= 3 ? '⚠️ 최대 3개 저장됨 (기존 룰렛 삭제 필요)' : `현재 ${candidates.length}개 후보 (${presets.length}/3개)`}
                </span>
              </div>
              <form onSubmit={handleSavePreset} className="flex gap-2">
                <input
                  type="text"
                  value={newPresetNameInput}
                  onChange={(e) => setNewPresetNameInput(e.target.value)}
                  placeholder={candidates.length === 0 ? '후보를 먼저 등록하세요' : presets.length >= 3 ? '보관함이 가득 찼습니다 (최대 3개)' : `${pollTitle || '투표 룰렛'} (${candidates.length}개 후보)`}
                  maxLength={25}
                  disabled={candidates.length === 0 || presets.length >= 3}
                  style={{
                    backgroundColor: 'rgba(10, 14, 26, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff'
                  }}
                  className="flex-1 px-3 py-2 rounded-xl font-bold text-xs focus:border-[#ffcc00] focus:outline-none disabled:opacity-40"
                />
                <button
                  type="submit"
                  disabled={candidates.length === 0 || presets.length >= 3}
                  style={{
                    backgroundColor: 'rgba(0, 0, 0, 0.65)',
                    border: '1px solid rgba(255, 204, 0, 0.6)',
                    color: '#ffcc00'
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-30 transition-all hover:bg-amber-950/40 active:scale-95 shrink-0"
                >
                  <Save size={14} />
                  <span>룰렛 저장</span>
                </button>
              </form>
            </div>

            {/* 저장된 룰렛 리스트 */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1 mb-1">
                <span>저장된 룰렛 목록 ({presets.length}/3개)</span>
                <span className="text-[11px] text-slate-500 font-medium">최대 3개까지 보관</span>
              </div>

              {presets.length === 0 ? (
                <div 
                  style={{
                    backgroundColor: 'rgba(6, 10, 20, 0.6)',
                    border: '1px dashed rgba(255, 255, 255, 0.15)'
                  }}
                  className="py-8 px-4 rounded-2xl text-center flex flex-col items-center justify-center gap-2"
                >
                  <FolderOpen size={32} className="text-slate-600 mb-1" />
                  <p className="text-sm font-bold text-slate-300">저장된 투표 룰렛이 없습니다</p>
                  <p className="text-xs text-slate-500 max-w-[280px]">
                    원하는 후보들을 등록한 뒤 상단의 &apos;룰렛 저장&apos;을 눌러 최대 3개까지 보관할 수 있습니다.
                  </p>
                </div>
              ) : (
                presets.map((preset) => (
                  <div
                    key={preset.id}
                    style={{
                      backgroundColor: 'rgba(6, 10, 20, 0.85)',
                      border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                    className="p-3.5 rounded-2xl flex flex-col gap-2 hover:border-[#ffcc00]/40 transition-all"
                  >
                    <div className="flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <span className="text-sm font-black text-white block truncate">
                          {preset.name}
                        </span>
                        <span className="text-[11px] text-amber-300/80 font-bold">
                          후보 {preset.candidates?.length || 0}개 • {preset.createdAt || '최근 저장'}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleLoadPreset(preset)}
                          style={{
                            backgroundColor: 'rgba(0, 0, 0, 0.65)',
                            border: '1px solid rgba(255, 204, 0, 0.6)',
                            color: '#ffcc00'
                          }}
                          className="px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer transition-all hover:bg-amber-950/40 active:scale-95 shadow-sm"
                        >
                          <FolderOpen size={13} />
                          <span>불러오기</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeletePreset(preset.id)}
                          style={{
                            backgroundColor: 'rgba(0, 0, 0, 0.65)',
                            border: '1px solid rgba(244, 63, 94, 0.45)',
                            color: '#f87171'
                          }}
                          className="w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-all hover:bg-rose-950/50 hover:border-rose-400 active:scale-95 shadow-sm"
                          title="룰렛 삭제"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* 후보 미리보기 칩 */}
                    {preset.candidates && preset.candidates.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/5">
                        {preset.candidates.slice(0, 6).map((c, idx) => (
                          <span
                            key={c.id || idx}
                            style={{
                              backgroundColor: 'rgba(10, 14, 26, 0.9)',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              color: '#cbd5e1'
                            }}
                            className="px-2 py-0.5 rounded-md text-[10px] font-medium truncate max-w-[120px]"
                          >
                            {c.name}
                          </span>
                        ))}
                        {preset.candidates.length > 6 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-slate-500 font-bold">
                            +{preset.candidates.length - 6}개 더보기
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* 모달 닫기 */}
            <div className="pt-3 border-t border-white/10 mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setIsPresetModalOpen(false)}
                style={{
                  backgroundColor: 'rgba(0, 0, 0, 0.65)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  color: '#ffffff'
                }}
                className="px-6 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all hover:bg-white/10 active:scale-95 shadow-sm"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 3. 당첨 축하 골드 모달 */}
      {/* ============================================================== */}
      {showWinnerModal && lastWinner && (
        <div
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in"
        >
          <div style={{ maxWidth: '380px', width: '90%', backgroundColor: '#0b1120', border: '4px solid #ffcc00' }}
            className="rounded-3xl p-7 shadow-2xl text-center relative overflow-hidden animate-bounce-in mx-auto">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-500/20 border-2 border-[#ffcc00] flex items-center justify-center text-4xl mb-4 shadow-lg shadow-amber-500/30">
              🏆
            </div>
            <p className="text-xs font-black text-amber-400 tracking-widest uppercase mb-1">
              투표 룰렛 최종 당첨!
            </p>
            <h2 className="text-2xl font-black text-white mb-2 break-keep">
              {lastWinner.name}
            </h2>
            <p className="text-xs text-slate-300 mb-6">
              누적 <strong className="text-[#ffcc00] font-black">{lastWinner.votes || 0}표</strong>의 확률을 뚫고 룰렛 바늘이 꽂혔습니다!
            </p>
            <button
              onClick={() => setShowWinnerModal(false)}
              className="btn-cheese w-full py-3 rounded-2xl text-sm font-black shadow-xl shadow-amber-500/30 cursor-pointer"
            >
              확인
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
