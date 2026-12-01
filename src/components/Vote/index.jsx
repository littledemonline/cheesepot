import React, { useState, useEffect, useRef } from 'react';
import { 
  Settings, 
  Plus, 
  Trash2, 
  X, 
  RotateCcw, 
  Clock, 
  Coins, 
  Check, 
  AlertCircle,
  HelpCircle,
  Vote as VoteIcon,
  ChevronDown
} from 'lucide-react';
import { chatBridge } from '../../services/chatBridge';
import { sounds } from '../../utils/soundEffects';

// 각 항목별 시그니처 네온 컬러 팔레트 (사용자 캡처 이미지와 100% 일치)
const ITEM_COLORS = [
  '#ff7a29', // 1번: 주황색
  '#ff2d78', // 2번: 핫핑크
  '#22e53e', // 3번: 네온 그린
  '#29b6f6', // 4번: 스카이 블루
  '#a855f7', // 5번: 퍼플
  '#ffd000', // 6번: 옐로우
  '#ec4899', // 7번: 로즈핑크
  '#14b8a6'  // 8번: 청록
];

const STORAGE_KEY_VOTE = 'cheesepot_vote_state';

const getInitialVoteState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_VOTE);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Failed to load vote state', e);
  }
  return null;
};

export default function VoteStudio() {
  const initialSaved = getInitialVoteState();

  // 1. 투표 기본 상태
  const [pollTitle, setPollTitle] = useState(initialSaved?.pollTitle || '대충 투표 제목');
  const [candidates, setCandidates] = useState(initialSaved?.candidates || [
    { id: '1', name: '1번항목', votes: 0, totalCheese: 0 },
    { id: '2', name: '2번항목', votes: 0, totalCheese: 0 },
    { id: '3', name: '3번항목', votes: 0, totalCheese: 0 },
    { id: '4', name: '4번항목', votes: 0, totalCheese: 0 }
  ]);

  // 2. 투표 진행 및 타이머 상태
  const [isVotingActive, setIsVotingActive] = useState(Boolean(initialSaved?.isVotingActive));
  const [timerSeconds, setTimerSeconds] = useState(
    typeof initialSaved?.timerSeconds === 'number' ? initialSaved.timerSeconds : 0
  );
  const [initialTimerSetting, setInitialTimerSetting] = useState(
    typeof initialSaved?.initialTimerSetting === 'number' ? initialSaved.initialTimerSetting : 0
  );
  const [isTimerRunning, setIsTimerRunning] = useState(Boolean(initialSaved?.isVotingActive));

  // 3. 투표 규칙 설정 (후원 투표 모드 등)
  const [isDonationOnly, setIsDonationOnly] = useState(Boolean(initialSaved?.isDonationOnly));
  const [cheesePerVote, setCheesePerVote] = useState(initialSaved?.cheesePerVote || 2000);
  const [allowDuplicateVote, setAllowDuplicateVote] = useState(
    initialSaved?.allowDuplicateVote !== undefined ? initialSaved.allowDuplicateVote : true
  );

  // 1인 1표 기록 (일반 채팅 투표 모드일 때 사용)
  const [votersSet, setVotersSet] = useState(
    () => new Set(initialSaved?.votersList || [])
  );
  const votersRef = useRef(votersSet);
  useEffect(() => {
    votersRef.current = votersSet;
  }, [votersSet]);

  // 투표 상태 변경 시 localStorage에 자동 동기화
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
        allowDuplicateVote,
        votersList: Array.from(votersSet)
      };
      localStorage.setItem(STORAGE_KEY_VOTE, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Failed to save vote state', e);
    }
  }, [pollTitle, candidates, isVotingActive, timerSeconds, initialTimerSetting, isDonationOnly, cheesePerVote, allowDuplicateVote, votersSet]);

  // 4. 투표 설정 모달 상태
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  const [noticeMessage, setNoticeMessage] = useState(null);

  // 시간 연장 드롭다운 상태
  const [isExtendMenuOpen, setIsExtendMenuOpen] = useState(false);
  const extendMenuRef = useRef(null);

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
    setIsTimerRunning(true);
    setNoticeMessage(`⏱️ 투표 시간이 ${label} 연장되었습니다!`);
    setTimeout(() => setNoticeMessage(null), 3000);
  };

  // 모달 내부 편집용 임시 상태
  const [tempTitle, setTempTitle] = useState(pollTitle);
  const [tempTimerSetting, setTempTimerSetting] = useState(initialTimerSetting);
  const [tempTimerMinutes, setTempTimerMinutes] = useState(0);
  const [tempTimerSecondsInput, setTempTimerSecondsInput] = useState(0);
  const [tempDonationOnly, setTempDonationOnly] = useState(isDonationOnly);
  const [tempCheesePerVote, setTempCheesePerVote] = useState(cheesePerVote);
  const [tempCheeseInput, setTempCheeseInput] = useState('2000');
  const [tempCandidates, setTempCandidates] = useState([...candidates]);
  const [newCandidateInput, setNewCandidateInput] = useState('');

  // 타이머 인터벌
  useEffect(() => {
    let timerId = null;
    if (isVotingActive) {
      timerId = setInterval(() => {
        setTimerSeconds(prev => {
          if (initialTimerSetting > 0) {
            // 카운트다운 모드
            if (prev <= 1) {
              clearInterval(timerId);
              setIsVotingActive(false);
              sounds.playWin();
              return 0;
            }
            return prev - 1;
          } else {
            // 무제한 모드 (경과 시간)
            return prev + 1;
          }
        });
      }, 1000);
    }
    return () => clearInterval(timerId);
  }, [isVotingActive, initialTimerSetting]);

  // 실시간 채팅 및 치즈 후원 처리
  useEffect(() => {
    const handleChat = (chatEvent) => {
      if (!isVotingActive) return;

      const msg = (chatEvent.message || '').trim();
      const isDonation = Boolean(chatEvent.isDonation);
      const donationAmount = Number(chatEvent.donationAmount) || 0;
      const userKey = chatEvent.userId || chatEvent.nickname || '익명';

      // 번호 파싱 (예: '1', '1번', '!투표 1', '1번항목')
      let pickedIndex = -1;
      const match = msg.match(/^!?투표\s*(\d+)/i) || msg.match(/^(\d+)/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num >= 1 && num <= candidates.length) {
          pickedIndex = num - 1;
        }
      }

      if (pickedIndex === -1) return;

      // 1인 1투표 제한 검증 (중복 투표 차단)
      if (votersRef.current.has(userKey)) {
        sounds.playPop();
        const warningMsg = `⚠️ [${chatEvent.nickname || '시청자'}] 님은 이미 투표에 참여하셨습니다! (1인 1표 제한)`;
        chatBridge.emitMessage('시스템 봇', warningMsg);
        return;
      }

      // ==========================================
      // [케이스 1] 후원 투표 ON (후원으로만 투표 가능)
      // ==========================================
      if (isDonationOnly) {
        if (!isDonation || donationAmount <= 0) return; // 후원 아니면 무시

        // 1표당 단가 기준으로 표 수 계산
        const earnedVotes = Math.floor(donationAmount / cheesePerVote);
        if (earnedVotes <= 0) return;

        sounds.playPop();
        votersRef.current.add(userKey);
        setVotersSet(new Set(votersRef.current));

        setCandidates(prev => prev.map((item, idx) => {
          if (idx === pickedIndex) {
            return {
              ...item,
              votes: (item.votes || 0) + earnedVotes,
              totalCheese: (item.totalCheese || 0) + donationAmount
            };
          }
          return item;
        }));

        return;
      }

      // ==========================================
      // [케이스 2] 일반 채팅 투표 (1인 1표)
      // ==========================================
      votersRef.current.add(userKey);
      setVotersSet(new Set(votersRef.current));
      sounds.playPop();

      setCandidates(prev => prev.map((item, idx) => {
        if (idx === pickedIndex) {
          return { ...item, votes: (item.votes || 0) + 1 };
        }
        return item;
      }));
    };

    const unsubscribe = chatBridge.subscribe(handleChat);
    return () => unsubscribe();
  }, [isVotingActive, isDonationOnly, cheesePerVote, candidates, votersSet]);

  // 투표 중단 / 재개 토글
  const toggleVoting = () => {
    sounds.playClick();
    if (!isVotingActive) {
      // 시작 시
      if (initialTimerSetting > 0 && timerSeconds === 0) {
        setTimerSeconds(initialTimerSetting);
      }
      setIsVotingActive(true);
    } else {
      // 중단 시
      setIsVotingActive(false);
    }
  };

  // 투표 설정 모달 열기
  const openSettings = () => {
    sounds.playClick();
    setTempTitle(pollTitle);
    setTempTimerSetting(initialTimerSetting);
    setTempTimerMinutes(Math.floor(initialTimerSetting / 60));
    setTempTimerSecondsInput(initialTimerSetting % 60);
    setTempDonationOnly(isDonationOnly);
    setTempCheesePerVote(cheesePerVote);
    setTempCheeseInput(cheesePerVote.toString());
    setTempCandidates([...candidates]);
    setNewCandidateInput('');
    setIsSettingsOpen(true);
  };

  // 투표 설정 저장하고 닫기
  const saveSettings = () => {
    sounds.playWin();
    setPollTitle(tempTitle.trim() || '대충 투표 제목');
    setInitialTimerSetting(tempTimerSetting);
    if (!isVotingActive) {
      setTimerSeconds(tempTimerSetting);
    }
    setIsDonationOnly(tempDonationOnly);
    
    // 치즈 단가 파싱 및 저장
    const parsedCheese = parseInt(tempCheeseInput, 10);
    const finalCheese = parsedCheese > 0 ? parsedCheese : (tempCheesePerVote > 0 ? tempCheesePerVote : 2000);
    setCheesePerVote(finalCheese);

    setCandidates(tempCandidates);
    setIsSettingsOpen(false);
  };

  // 표 초기화
  const handleResetVotes = () => {
    sounds.playClick();
    votersRef.current.clear();
    setVotersSet(new Set());
    setCandidates(prev => prev.map(c => ({ ...c, votes: 0, totalCheese: 0 })));
    setTimerSeconds(initialTimerSetting);
  };

  // 타이머 표시 포맷팅 (00:00)
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')} : ${String(s).padStart(2, '0')}`;
  };

  // 총 투표수 계산
  const totalVotes = candidates.reduce((sum, c) => sum + (c.votes || 0), 0);

  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-6 relative overflow-hidden select-none font-sans bg-[#080c16] text-white">
      {noticeMessage && (
        <div style={{ position: 'fixed', top: '90px', left: '50%', transform: 'translateX(-50%)', zIndex: 100, backgroundColor: '#0a0e1a', border: '2px solid #ffcc00', padding: '10px 24px', borderRadius: '16px', color: '#ffcc00', fontWeight: '900', fontSize: '14px', boxShadow: '0 8px 30px rgba(0,0,0,0.8)' }}>
          {noticeMessage}
        </div>
      )}
      
      {/* ============================================================== */}
      {/* 우측 상단 컨트롤 버튼 그룹 (사용자 캡처 이미지 우측 상단 박스 3개) */}
      {/* ============================================================== */}
      <div 
        style={{
          position: 'absolute',
          top: '24px',
          right: '32px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          zIndex: 20
        }}
      >
        {/* 1. 총 투표수 박스 */}
        <div
          style={{
            border: '2px solid #ffcc00',
            borderRadius: '12px',
            padding: '8px 24px',
            backgroundColor: '#0a0e1a',
            color: '#ffffff',
            fontWeight: '900',
            fontSize: '15px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            letterSpacing: '0.02em',
            boxShadow: '0 4px 14px rgba(0,0,0,0.5)'
          }}
        >
          총 투표수 : {totalVotes}
        </div>

        {/* 2. 투표 중단/재개 버튼 */}
        <button
          onClick={toggleVoting}
          style={{
            border: '2px solid #ffcc00',
            borderRadius: '12px',
            padding: '8px 22px',
            backgroundColor: isVotingActive ? '#161d30' : '#0a0e1a',
            color: isVotingActive ? '#ffcc00' : '#ffffff',
            fontWeight: '900',
            fontSize: '15px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: '0 4px 14px rgba(0,0,0,0.5)'
          }}
          className="hover:bg-white/10 active:scale-95"
        >
          {isVotingActive ? '투표 중단' : '투표 중단/재개'}
        </button>

        {/* 3. 투표 설정 버튼 */}
        <button
          onClick={openSettings}
          style={{
            border: '2px solid #ffcc00',
            borderRadius: '12px',
            padding: '8px 22px',
            backgroundColor: '#0a0e1a',
            color: '#ffffff',
            fontWeight: '900',
            fontSize: '15px',
            cursor: 'pointer',
            transition: 'all 0.2s',
            boxShadow: '0 4px 14px rgba(0,0,0,0.5)'
          }}
          className="hover:bg-white/10 active:scale-95"
        >
          투표 설정
        </button>
      </div>

      {/* ============================================================== */}
      {/* 중앙 메인 투표 보드 (사용자 캡처 이미지의 대형 둥근 보드 카드) */}
      {/* ============================================================== */}
      <div
        style={{
          width: '100%',
          maxWidth: '680px',
          border: '3.5px solid #ffcc00',
          borderRadius: '32px',
          backgroundColor: '#070b14',
          padding: '36px 32px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.8), 0 0 25px rgba(255, 204, 0, 0.1)',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px',
          position: 'relative',
          zIndex: 10
        }}
      >
        {/* 상단: [ 투표 제목 ] + [ 투표 시작 버튼 ] + [ 00:00 ] 타이머 */}
        <div style={{ display: 'flex', gap: '12px', alignItems: 'stretch' }}>
          {/* 좌측: 대충 투표 제목 */}
          <div
            style={{
              flex: '1',
              border: '2px solid #ffcc00',
              borderRadius: '14px',
              padding: '12px 18px',
              backgroundColor: '#090d18',
              color: '#ffffff',
              fontWeight: '900',
              fontSize: '18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              letterSpacing: '0.02em',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.5)'
            }}
          >
            {pollTitle}
          </div>

          {/* 중앙: 투표 시작 버튼 (시작만을 위한 전용 버튼) */}
          <button
            onClick={() => {
              if (!isVotingActive) {
                sounds.playClick();
                if (initialTimerSetting > 0 && timerSeconds === 0) {
                  setTimerSeconds(initialTimerSetting);
                }
                setIsVotingActive(true);
              }
            }}
            disabled={isVotingActive}
            style={{
              border: '2px solid #ffcc00',
              borderRadius: '14px',
              padding: '12px 24px',
              backgroundColor: isVotingActive ? '#121b2d' : '#ffcc00',
              color: isVotingActive ? '#ffcc00' : '#080c16',
              fontWeight: '900',
              fontSize: '17px',
              cursor: isVotingActive ? 'default' : 'pointer',
              transition: 'all 0.2s',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              whiteSpace: 'nowrap',
              boxShadow: isVotingActive ? 'none' : '0 4px 14px rgba(255, 204, 0, 0.4)'
            }}
            className={isVotingActive ? 'opacity-80' : 'hover:scale-105 active:scale-95'}
          >
            {isVotingActive ? '투표 중...' : '투표 시작'}
          </button>

          {/* 우측: 타이머 박스 (00:00) */}
          <div
            style={{
              width: '140px',
              border: '2px solid #ffcc00',
              borderRadius: '14px',
              padding: '12px 14px',
              backgroundColor: '#090d18',
              color: isVotingActive ? '#ffcc00' : '#ffffff',
              fontWeight: '900',
              fontSize: '19px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              letterSpacing: '0.12em',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.5)'
            }}
          >
            {formatTime(timerSeconds)}
          </div>

          {/* 투표 시간 연장 드롭다운 버튼 */}
          <div style={{ position: 'relative' }} ref={extendMenuRef}>
            <button
              type="button"
              onClick={() => {
                sounds.playPop();
                setIsExtendMenuOpen((prev) => !prev);
              }}
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.65)',
                border: isExtendMenuOpen ? '1px solid #ffcc00' : '1px solid rgba(255, 204, 0, 0.5)',
                color: '#ffcc00',
                padding: '6px 14px',
                borderRadius: '12px',
                fontSize: '12px',
                fontWeight: '900',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                backdropFilter: 'blur(8px)',
                boxShadow: isExtendMenuOpen ? '0 0 10px rgba(255, 204, 0, 0.25)' : 'none'
              }}
              title="투표 시간 연장하기"
            >
              <Clock size={13} color="#ffcc00" />
              <span>시간 연장</span>
              <ChevronDown 
                size={12} 
                style={{
                  transition: 'transform 0.2s ease',
                  transform: isExtendMenuOpen ? 'rotate(180deg)' : 'none',
                  color: isExtendMenuOpen ? '#ffffff' : '#ffcc00'
                }}
              />
            </button>

            {isExtendMenuOpen && (
              <div 
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  backgroundColor: 'rgba(10, 14, 26, 0.96)',
                  border: '1px solid rgba(255, 204, 0, 0.6)',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.8), 0 0 15px rgba(255, 204, 0, 0.2)',
                  backdropFilter: 'blur(12px)',
                  borderRadius: '14px',
                  padding: '6px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  zIndex: 40,
                  minWidth: '120px'
                }}
              >
                <div style={{ padding: '4px 8px', fontSize: '10px', fontWeight: '900', color: '#94a3b8', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                  연장 시간 선택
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
                      width: '100%',
                      textAlign: 'left',
                      padding: '6px 10px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: '800',
                      color: '#ffffff',
                      backgroundColor: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      transition: 'all 0.15s ease'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 204, 0, 0.2)';
                      e.currentTarget.style.color = '#ffcc00';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = 'transparent';
                      e.currentTarget.style.color = '#ffffff';
                    }}
                  >
                    <span>+{opt.label}</span>
                    <span style={{ fontSize: '10px', color: '#fde047', fontFamily: 'monospace' }}>연장</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ============================================================== */}
        {/* 중앙 후보 항목 카드 리스트 (1. 치킨, 2. 피자, 3. 국밥...) */}
        {/* ============================================================== */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {candidates.map((candidate, idx) => {
            const votes = candidate.votes || 0;
            const pct = totalVotes > 0 
              ? Math.round((votes / totalVotes) * 100) 
              : (candidates.length > 0 ? Math.round(100 / candidates.length) : 0);
            const color = ITEM_COLORS[idx % ITEM_COLORS.length];

            // 항목 이름 앞에 번호 붙이기: 1. 치킨, 2. 피자 형식
            const displayName = candidate.name.startsWith(`${idx + 1}.`) || candidate.name.startsWith(`${idx + 1} `)
              ? candidate.name 
              : `${idx + 1}. ${candidate.name}`;

            return (
              <div
                key={candidate.id}
                style={{
                  position: 'relative',
                  height: '80px',
                  borderRadius: '18px',
                  border: `2.5px solid ${color}`,
                  backgroundColor: '#0a0e1c',
                  overflow: 'hidden',
                  display: 'flex',
                  alignItems: 'center',
                  boxShadow: `0 6px 18px rgba(0,0,0,0.6)`
                }}
              >
                {/* 득표율에 따라 왼쪽에서 채워지는 프로그레스 채움 면적 */}
                <div
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    left: 0,
                    width: `${pct}%`,
                    backgroundColor: color,
                    transition: 'width 0.4s ease-out',
                    zIndex: 1
                  }}
                />

                {/* 텍스트 내용: [1. 치킨]    [투표수 n]    [25%] */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 10,
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 32px',
                    color: '#ffffff',
                    fontWeight: '900',
                    fontSize: '20px',
                    letterSpacing: '-0.01em',
                    textShadow: '0 2px 8px rgba(0,0,0,0.8)'
                  }}
                >
                  {/* 왼쪽: 번호 + 항목 이름 (예: 1. 치킨) */}
                  <span style={{ flex: '1', textAlign: 'left' }}>
                    {displayName}
                  </span>

                  {/* 중앙: 투표수 n */}
                  <span style={{ flex: '1', textAlign: 'center' }}>
                    투표수 {votes}
                  </span>

                  {/* 오른쪽: 득표율 % */}
                  <span style={{ flex: '0 0 80px', textAlign: 'right' }}>
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ============================================================== */}
      {/* 투표 박스 아래 중앙 안내 문구 (!투표 [번호] 를 입력해서 투표참여) */}
      {/* ============================================================== */}
      <div 
        style={{
          marginTop: '22px',
          textAlign: 'center',
          color: '#ffffff',
          fontSize: '18px',
          fontWeight: '900',
          letterSpacing: '-0.01em',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          textShadow: '0 2px 10px rgba(0,0,0,0.8)'
        }}
      >
        <span style={{ color: '#ffcc00' }}>📢</span>
        <span>
          <strong style={{ color: '#ffcc00', borderBottom: '2px solid #ffcc00', paddingBottom: '2px' }}>
            !투표 [번호]
          </strong> 를 입력해서 투표참여
        </span>
      </div>

      {/* ============================================================== */}
      {/* [ 투표 설정 ] 모달 팝업 (그림 퀴즈 설정창 스타일) */}
      {/* ============================================================== */}
      {isSettingsOpen && (
        <div
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md p-4 animate-fade-in select-none"
        >
          <div
            style={{
              backgroundColor: '#0b101d',
              border: '2px solid #ffcc00',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95)'
            }}
            className="rounded-3xl p-6 max-w-lg w-full relative text-left flex flex-col gap-5 max-h-[90vh] overflow-hidden"
          >
            
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">⚙️</span>
                <h3 className="text-lg font-black text-white">투표 설정</h3>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                style={{ backgroundColor: 'rgba(255, 255, 255, 0.1)', color: '#cbd5e1' }}
                className="w-8 h-8 rounded-full hover:text-white flex items-center justify-center cursor-pointer transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* 설정 본문 스크롤 영역 */}
            <div className="flex-1 overflow-y-auto pr-1 flex flex-col gap-4 text-xs">
              
              {/* 1. 투표 제목 설정 */}
              <div style={{ backgroundColor: '#111827' }} className="p-3.5 rounded-2xl border border-white/10 flex flex-col gap-2">
                <label className="font-bold text-white flex items-center gap-1.5">
                  <span className="text-[#ffcc00]">📝</span>
                  <span>투표 제목 설정</span>
                </label>
                <input
                  type="text"
                  value={tempTitle}
                  onChange={(e) => setTempTitle(e.target.value)}
                  placeholder="예: 오늘의 야식 메뉴 투표"
                  style={{ backgroundColor: '#060a14', color: '#ffffff' }}
                  className="w-full border border-[#ffcc00]/40 rounded-xl px-3.5 py-2.5 font-bold text-sm focus:border-[#ffcc00] focus:outline-none"
                />
              </div>

              {/* 2. 투표 시간 설정 */}
              <div style={{ backgroundColor: '#111827' }} className="p-3.5 rounded-2xl border border-white/10 flex flex-col gap-2.5">
                <label className="font-bold text-white flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[#ffcc00]">⏱️</span>
                    <span>투표 시간 설정</span>
                  </span>
                  <span className="text-[#ffcc00] font-black">
                    {tempTimerSetting === 0 ? '무제한 (경과 시간)' : `${Math.floor(tempTimerSetting / 60)}분 ${tempTimerSetting % 60 ? (tempTimerSetting % 60) + '초' : ''}`}
                  </span>
                </label>

                {/* 시간 간편 프리셋 버튼 */}
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { sec: 0, label: '무제한' },
                    { sec: 60, label: '1분' },
                    { sec: 180, label: '3분' },
                    { sec: 300, label: '5분' }
                  ].map((t) => {
                    const isSelected = tempTimerSetting === t.sec;
                    return (
                      <button
                        key={t.sec}
                        type="button"
                        onClick={() => {
                          sounds.playClick();
                          setTempTimerSetting(t.sec);
                          setTempTimerMinutes(Math.floor(t.sec / 60));
                          setTempTimerSecondsInput(t.sec % 60);
                        }}
                        style={{
                          backgroundColor: isSelected ? '#ffcc00' : '#090e1a',
                          color: isSelected ? '#080c16' : '#ffffff',
                          border: isSelected ? '2px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.25)',
                          fontWeight: '900',
                          fontSize: '13px',
                          borderRadius: '12px',
                          padding: '10px 0',
                          cursor: 'pointer',
                          transition: 'all 0.15s',
                          boxShadow: isSelected ? '0 2px 10px rgba(255, 204, 0, 0.3)' : 'none'
                        }}
                        className="hover:border-[#ffcc00] hover:text-[#ffcc00]"
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {/* 시간 직접 입력 (분 / 초) */}
                <div 
                  style={{
                    backgroundColor: '#060913',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: '14px',
                    padding: '10px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    marginTop: '4px'
                  }}
                >
                  <span style={{ fontSize: '12px', fontWeight: '800', color: '#ffffff' }}>
                    직접 시간 입력:
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="number"
                        min="0"
                        max="180"
                        value={tempTimerMinutes}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Math.max(0, parseInt(e.target.value, 10) || 0);
                          setTempTimerMinutes(val);
                          const m = parseInt(val, 10) || 0;
                          const s = parseInt(tempTimerSecondsInput, 10) || 0;
                          setTempTimerSetting(m * 60 + s);
                        }}
                        style={{
                          width: '58px',
                          backgroundColor: '#090e1a',
                          border: '1.5px solid rgba(255, 255, 255, 0.25)',
                          borderRadius: '8px',
                          padding: '6px 4px',
                          textAlign: 'center',
                          color: '#ffffff',
                          fontWeight: '900',
                          fontSize: '13px',
                          outline: 'none'
                        }}
                      />
                      <span style={{ color: '#ffffff', fontSize: '12px', fontWeight: '800' }}>분</span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={tempTimerSecondsInput}
                        onChange={(e) => {
                          const val = e.target.value === '' ? '' : Math.max(0, Math.min(59, parseInt(e.target.value, 10) || 0));
                          setTempTimerSecondsInput(val);
                          const s = parseInt(val, 10) || 0;
                          const m = parseInt(tempTimerMinutes, 10) || 0;
                          setTempTimerSetting(m * 60 + s);
                        }}
                        style={{
                          width: '58px',
                          backgroundColor: '#090e1a',
                          border: '1.5px solid rgba(255, 255, 255, 0.25)',
                          borderRadius: '8px',
                          padding: '6px 4px',
                          textAlign: 'center',
                          color: '#ffffff',
                          fontWeight: '900',
                          fontSize: '13px',
                          outline: 'none'
                        }}
                      />
                      <span style={{ color: '#ffffff', fontSize: '12px', fontWeight: '800' }}>초</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. 후원 투표 ON/OFF 및 단가/중복 설정 */}
              <div style={{ backgroundColor: '#111827' }} className="p-3.5 rounded-2xl border border-white/10 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-white flex items-center gap-1.5">
                    <span className="text-[#ffcc00]">🧀</span>
                    <span>후원 투표 모드 (후원으로만 투표 가능)</span>
                  </label>
                  {/* 토글 스위치 */}
                  <button
                    type="button"
                    onClick={() => {
                      sounds.playClick();
                      setTempDonationOnly(!tempDonationOnly);
                    }}
                    style={{
                      width: '48px',
                      height: '26px',
                      borderRadius: '13px',
                      backgroundColor: tempDonationOnly ? '#ffcc00' : '#334155',
                      padding: '2px',
                      transition: 'background-color 0.2s',
                      cursor: 'pointer',
                      border: 'none',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <div
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '50%',
                        backgroundColor: tempDonationOnly ? '#080c16' : '#ffffff',
                        transform: tempDonationOnly ? 'translateX(22px)' : 'translateX(0px)',
                        transition: 'transform 0.2s'
                      }}
                    />
                  </button>
                </div>

                <div className="text-[11px] text-slate-400 leading-relaxed">
                  {tempDonationOnly ? (
                    <span className="text-amber-300 font-bold">
                      • ON 상태: 치즈 후원을 보낼 때만 투표가 가능합니다. 후원 금액에 따라 돈을 넣은 만큼 투표수가 늘어나며, 중복 투표가 무제한 가능합니다!
                    </span>
                  ) : (
                    <span>
                      • OFF 상태: 일반 채팅창에 <code>!투표 1</code> 또는 <code>1</code>을 입력하여 투표합니다 (1인 1표 계정당 1회).
                    </span>
                  )}
                </div>

                {/* 후원 투표가 켜졌을 때 단가 설정 (1000원, 2000원, 5000원, 10000원 및 직접입력) */}
                {tempDonationOnly && (
                  <div className="pt-2 border-t border-white/10 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-200">
                      <span>1표당 후원 단가 설정:</span>
                      <span className="text-[#ffcc00] font-black">
                        {(parseInt(tempCheeseInput, 10) || tempCheesePerVote).toLocaleString()} 치즈(원)
                      </span>
                    </div>

                    {/* 프리셋 버튼 4개 + 직접입력 버튼 */}
                    <div className="grid grid-cols-5 gap-2">
                      {[1000, 2000, 5000, 10000].map((amt) => {
                        const isSelected = parseInt(tempCheeseInput, 10) === amt;
                        return (
                          <button
                            key={amt}
                            type="button"
                            onClick={() => {
                              sounds.playClick();
                              setTempCheesePerVote(amt);
                              setTempCheeseInput(amt.toString());
                            }}
                            style={{
                              backgroundColor: isSelected ? '#ffcc00' : '#090e1a',
                              color: isSelected ? '#080c16' : '#ffffff',
                              border: isSelected ? '2px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.25)',
                              fontWeight: '900',
                              fontSize: '12px',
                              borderRadius: '12px',
                              padding: '10px 0',
                              cursor: 'pointer',
                              transition: 'all 0.15s',
                              boxShadow: isSelected ? '0 2px 10px rgba(255, 204, 0, 0.3)' : 'none'
                            }}
                            className="hover:border-[#ffcc00] hover:text-[#ffcc00]"
                          >
                            {amt.toLocaleString()}원
                          </button>
                        );
                      })}

                      {/* 직접입력 버튼 */}
                      {(() => {
                        const isCustomSelected = ![1000, 2000, 5000, 10000].includes(parseInt(tempCheeseInput, 10));
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              sounds.playClick();
                              const inputEl = document.getElementById('custom-cheese-input');
                              inputEl?.focus();
                            }}
                            style={{
                              backgroundColor: isCustomSelected ? '#ffcc00' : '#090e1a',
                              color: isCustomSelected ? '#080c16' : '#ffffff',
                              border: isCustomSelected ? '2px solid #ffcc00' : '1.5px solid rgba(255, 255, 255, 0.25)',
                              fontWeight: '900',
                              fontSize: '12px',
                              borderRadius: '12px',
                              padding: '10px 0',
                              cursor: 'pointer',
                              transition: 'all 0.15s',
                              boxShadow: isCustomSelected ? '0 2px 10px rgba(255, 204, 0, 0.3)' : 'none'
                            }}
                            className="hover:border-[#ffcc00] hover:text-[#ffcc00]"
                          >
                            직접입력
                          </button>
                        );
                      })()}
                    </div>

                    {/* 단가 직접 입력창 */}
                    <div 
                      style={{
                        backgroundColor: '#060913',
                        border: '1px solid rgba(255, 255, 255, 0.12)',
                        borderRadius: '14px',
                        padding: '10px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        marginTop: '4px'
                      }}
                    >
                      <span style={{ fontSize: '12px', fontWeight: '800', color: '#ffffff', flexShrink: 0 }}>
                        단가 직접 입력:
                      </span>
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <input
                          id="custom-cheese-input"
                          type="number"
                          step="100"
                          min="100"
                          value={tempCheeseInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTempCheeseInput(val);
                            const parsed = parseInt(val, 10);
                            if (parsed > 0) setTempCheesePerVote(parsed);
                          }}
                          placeholder="원하는 치즈 금액 입력"
                          style={{
                            flex: 1,
                            backgroundColor: '#090e1a',
                            border: '1.5px solid rgba(255, 255, 255, 0.25)',
                            borderRadius: '10px',
                            padding: '6px 12px',
                            color: '#ffcc00',
                            fontWeight: '900',
                            fontSize: '14px',
                            outline: 'none'
                          }}
                        />
                        <span style={{ fontSize: '12px', color: '#ffffff', fontWeight: '800', flexShrink: 0 }}>
                          치즈(원) / 1표
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. 투표 항목 추가 및 제거 */}
              <div style={{ backgroundColor: '#111827' }} className="p-3.5 rounded-2xl border border-white/10 flex flex-col gap-2.5">
                <label className="font-bold text-white flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[#ffcc00]">📋</span>
                    <span>투표 항목 관리 ({tempCandidates.length}개)</span>
                  </span>
                </label>

                {/* 현재 등록된 항목 리스트 */}
                <div className="flex flex-col gap-1.5 max-h-[160px] overflow-y-auto pr-1">
                  {tempCandidates.map((c, i) => (
                    <div
                      key={c.id}
                      style={{ backgroundColor: '#060a14' }}
                      className="flex items-center gap-2 p-2 rounded-xl border border-white/10"
                    >
                      <span 
                        className="w-6 h-6 rounded-lg font-black text-xs flex items-center justify-center shrink-0"
                        style={{ backgroundColor: ITEM_COLORS[i % ITEM_COLORS.length], color: '#080c16' }}
                      >
                        {i + 1}
                      </span>
                      <input
                        type="text"
                        value={c.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTempCandidates(prev => prev.map((item, idx) => idx === i ? { ...item, name: val } : item));
                        }}
                        className="flex-1 bg-transparent text-white font-bold text-xs focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (tempCandidates.length <= 2) {
                            alert('최소 2개 이상의 항목이 필요합니다.');
                            return;
                          }
                          setTempCandidates(prev => prev.filter((_, idx) => idx !== i));
                        }}
                        className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer"
                        title="항목 제거"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>

                {/* 새 항목 추가 입력 */}
                <div className="flex gap-2 pt-1 border-t border-white/10">
                  <input
                    type="text"
                    value={newCandidateInput}
                    onChange={(e) => setNewCandidateInput(e.target.value)}
                    placeholder="새 항목 이름 입력 (예: 5번항목)"
                    style={{ backgroundColor: '#060a14', color: '#ffffff' }}
                    className="flex-1 border border-white/10 rounded-xl px-3 py-2 text-xs font-bold focus:border-[#ffcc00] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newCandidateInput.trim()) return;
                      const nextNum = tempCandidates.length + 1;
                      setTempCandidates(prev => [
                        ...prev,
                        {
                          id: Date.now().toString(),
                          name: newCandidateInput.trim(),
                          votes: 0,
                          totalCheese: 0
                        }
                      ]);
                      setNewCandidateInput('');
                    }}
                    className="btn-cheese px-3.5 py-2 text-xs font-black shrink-0 cursor-pointer flex items-center gap-1"
                  >
                    <Plus size={14} />
                    <span>추가</span>
                  </button>
                </div>
              </div>

            </div>

            {/* 하단 버튼 (초기화 & 저장) */}
            <div className="flex items-center gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={handleResetVotes}
                style={{
                  backgroundColor: '#0a0e1a',
                  color: '#ffffff',
                  border: '1.5px solid rgba(255, 255, 255, 0.25)',
                  fontWeight: '800',
                  fontSize: '12px',
                  borderRadius: '12px',
                  padding: '10px 16px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
                className="hover:border-white hover:bg-white/10"
              >
                <RotateCcw size={14} />
                <span>표 초기화</span>
              </button>

              <button
                type="button"
                onClick={saveSettings}
                className="btn-cheese flex-1 py-2.5 rounded-xl font-black text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow-lg shadow-amber-500/20"
              >
                <Check size={16} />
                <span>설정 저장하고 닫기</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
