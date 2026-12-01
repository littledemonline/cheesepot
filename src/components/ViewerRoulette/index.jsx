import React, { useState, useEffect, useRef } from 'react';
import ViewerWheel from './ViewerWheel';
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
  ListPlus, 
  Trophy,
  AlertCircle,
  HelpCircle,
  Clock,
  Settings,
  Coins,
  X,
  Flame,
  CheckCircle2,
  FolderOpen,
  Save,
  Bookmark,
  ChevronDown
} from 'lucide-react';
import { chatBridge } from '../../services/chatBridge';
import { sounds } from '../../utils/soundEffects';

const STORAGE_KEY = 'cheesepot_viewer_roulette_state';
const PRESETS_STORAGE_KEY = 'cheesepot_viewer_roulette_presets';

const DEFAULT_ITEMS = [];

const isDummyDefault = (arr) => {
  return Array.isArray(arr) && (
    arr.length === 0 || 
    (arr.length === 3 && arr[0]?.name === '치킨 🍗' && arr[1]?.name === '피자 🍕') ||
    arr.some(item => (item.name === '치킨 🍗' || item.name === '피자 🍕' || item.name === '햄버거 🍔') && item.creator === '스트리머')
  );
};

const DEFAULT_PRESETS = [];

const isDefaultPresetDummy = (arr) => {
  return Array.isArray(arr) && arr.some(p => 
    p.id === 'preset_food' || 
    p.id === 'preset_penalty' || 
    p.id === 'preset_gift' ||
    p.name === '야식 추천' ||
    p.name === '방송 벌칙' ||
    p.name === '시청자 선물'
  );
};

const getInitialState = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
  } catch (e) {
    console.error('Failed to load viewer roulette state', e);
  }
  return null;
};

export default function ViewerRoulette() {
  const initialSaved = getInitialState();

  // 1. 룰렛 기본 상태 및 주제 (초기 진입 시 비어있는 돌림판 상태)
  const [topic, setTopic] = useState(initialSaved?.topic || '음식');
  const [items, setItems] = useState(() => {
    if (initialSaved?.items && Array.isArray(initialSaved.items)) {
      if (isDummyDefault(initialSaved.items)) return [];
      return initialSaved.items;
    }
    return [];
  });
  const [isSpinning, setIsSpinning] = useState(false);
  const isSpinningRef = useRef(isSpinning);
  useEffect(() => {
    isSpinningRef.current = isSpinning;
  }, [isSpinning]);
  const [lastWinner, setLastWinner] = useState(initialSaved?.lastWinner || null);
  const [history, setHistory] = useState(initialSaved?.history || []);

  // 2. 시청자 항목 접수 상태 (진입 시 무조건 상시 접수 활성화 ON!)
  const [isCollectingActive, setIsCollectingActive] = useState(true);
  const [initialTimerSetting, setInitialTimerSetting] = useState(
    typeof initialSaved?.initialTimerSetting === 'number' ? initialSaved.initialTimerSetting : 0
  ); // 0 = 무제한
  const [timerSeconds, setTimerSeconds] = useState(
    typeof initialSaved?.timerSeconds === 'number' && initialSaved.timerSeconds > 0 ? initialSaved.timerSeconds : 0
  );

  // 3. 룰렛 규칙 설정 (후원 전용 모드 등)
  const [isDonationOnly, setIsDonationOnly] = useState(Boolean(initialSaved?.isDonationOnly));
  const [cheesePerItem, setCheesePerItem] = useState(initialSaved?.cheesePerItem || 1000);
  const [duplicatePolicy, setDuplicatePolicy] = useState(initialSaved?.duplicatePolicy || 'add_weight'); 
  const [removeWinnerOnSpin, setRemoveWinnerOnSpin] = useState(Boolean(initialSaved?.removeWinnerOnSpin));
  const [maxItems, setMaxItems] = useState(initialSaved?.maxItems || 30);

  // 4. 모달 상태
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
  const [newPresetNameInput, setNewPresetNameInput] = useState('');

  // 5. 룰렛 보관함 및 임시저장 프리셋 (기본 빈 배열, 기존 더미 프리셋 존재 시 자동 비움)
  const [presets, setPresets] = useState(() => {
    try {
      const saved = localStorage.getItem(PRESETS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          if (isDefaultPresetDummy(parsed)) {
            localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify([]));
            return [];
          }
          return parsed.slice(0, 3);
        }
      }
    } catch (e) {
      console.error('Failed to load presets', e);
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(PRESETS_STORAGE_KEY, JSON.stringify(presets));
    } catch (e) {
      console.error('Failed to save presets', e);
    }
  }, [presets]);

  // 모달 내부 편집용 임시 상태
  const [tempTopic, setTempTopic] = useState(topic);
  const [tempTimerSetting, setTempTimerSetting] = useState(initialTimerSetting);
  const [tempTimerMinutes, setTempTimerMinutes] = useState(Math.floor(initialTimerSetting / 60));
  const [tempTimerSecondsInput, setTempTimerSecondsInput] = useState(initialTimerSetting % 60);
  const [tempDonationOnly, setTempDonationOnly] = useState(isDonationOnly);
  const [tempCheesePerItem, setTempCheesePerItem] = useState(cheesePerItem);
  const [tempCheeseInput, setTempCheeseInput] = useState(cheesePerItem.toString());
  const [tempDuplicatePolicy, setTempDuplicatePolicy] = useState(duplicatePolicy);
  const [tempRemoveWinnerOnSpin, setTempRemoveWinnerOnSpin] = useState(removeWinnerOnSpin);
  const [tempMaxItems, setTempMaxItems] = useState(maxItems);

  // 알림 피드백
  const [recentAdded, setRecentAdded] = useState(null);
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

    setIsCollectingActive(true);
    setNoticeMessage(`⏱️ 항목 접수 시간이 ${label} 연장되었습니다!`);
    setTimeout(() => setNoticeMessage(null), 3000);
  };

  // 직접 추가 입력창
  const [customItemInput, setCustomItemInput] = useState('');

  // 1인 1투표(참여) 제한용 투표자 목록 (F5 새로고침 복원)
  const [votersSet, setVotersSet] = useState(() => {
    if (Array.isArray(initialSaved?.voters)) {
      return new Set(initialSaved.voters);
    }
    return new Set();
  });

  // 실시간 동기 처리를 위한 Ref (채팅 폭주 시에도 즉각 1인 1회 보장)
  const votersRef = useRef(votersSet);
  useEffect(() => {
    votersRef.current = votersSet;
  }, [votersSet]);

  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  // 1. 상태 변경 시 localStorage 자동 동기화 (F5 새로고침 유지)
  useEffect(() => {
    try {
      const stateToSave = {
        topic,
        items,
        lastWinner,
        history,
        isCollectingActive,
        timerSeconds,
        initialTimerSetting,
        isDonationOnly,
        cheesePerItem,
        duplicatePolicy,
        removeWinnerOnSpin,
        maxItems,
        voters: Array.from(votersSet)
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch (e) {
      console.error('Failed to save viewer roulette state', e);
    }
  }, [topic, items, lastWinner, history, isCollectingActive, timerSeconds, initialTimerSetting, isDonationOnly, cheesePerItem, duplicatePolicy, removeWinnerOnSpin, maxItems, votersSet]);

  // 2. 타이머 인터벌 카운트다운 (접수 중일 때 동작)
  useEffect(() => {
    let timerId = null;
    if (isCollectingActive) {
      timerId = setInterval(() => {
        setTimerSeconds((prev) => {
          if (initialTimerSetting > 0) {
            // 카운트다운 모드
            if (prev <= 1) {
              clearInterval(timerId);
              setIsCollectingActive(false);
              sounds.playWin();
              setNoticeMessage('⏰ 항목 접수 시간이 종료되었습니다! 이제 룰렛을 돌려보세요!');
              setTimeout(() => setNoticeMessage(null), 4000);
              return 0;
            }
            if (prev <= 5) {
              sounds.playCountdown();
            }
            return prev - 1;
          } else {
            // 무제한 경과 시간 모드
            return prev + 1;
          }
        });
      }, 1000);
    }
    return () => clearInterval(timerId);
  }, [isCollectingActive, initialTimerSetting]);

  // 3. 실시간 채팅 & 치즈 후원 항목 접수 처리
  useEffect(() => {
    const handleChat = (chatEvent) => {
      if (chatEvent.isSystem || chatEvent.nickname === '시스템 봇' || chatEvent.nickname === '시스템') {
        return;
      }

      const msg = (chatEvent.message || '').trim();
      const nickname = chatEvent.nickname || '익명시청자';
      const isDonation = Boolean(chatEvent.isDonation);
      const donationAmount = Number(chatEvent.donationAmount) || 0;

      // '!투표 [항목]', '!룰렛 [항목]', '!추가 [항목]' 또는 공백없는 '!투표항목', 대괄호 감싼 '!투표 [항목]' 모두 파싱
      let itemName = '';
      const match = msg.match(/^!?(?:투표|룰렛|추가)\s*(.+)$/i);

      if (match) {
        let rawItem = match[1].trim();
        // 시청자가 '!투표 [치킨]'처럼 대괄호를 적은 경우 대괄호 자동 제거
        itemName = rawItem.replace(/^\[\s*|\s*\]$/g, '').trim();
      } else if (isDonation && msg) {
        // 후원 메시지 자체를 항목명으로 처리
        itemName = msg.replace(/^!?(?:투표|룰렛|추가)\s*/i, '').replace(/^\[\s*|\s*\]$/g, '').trim();
      }

      if (!itemName || itemName.length > 20) return;

      const userKey = (chatEvent.userId || chatEvent.nickname || '').trim().toLowerCase();
      if (!userKey) return;

      // 0) 룰렛이 돌아가는 중에는 항목 추가 및 가중치 증가 차단
      if (isSpinningRef.current) {
        setNoticeMessage('🎡 룰렛이 돌아가는 중에는 항목을 추가할 수 없습니다! (회전 종료 후 가능)');
        setTimeout(() => setNoticeMessage(null), 2500);
        return;
      }

      // 1) 항목 접수가 비활성화(중단/마감)된 상태일 때 피드백
      if (!isCollectingActive) {
        sounds.playPop();
        setNoticeMessage('📢 현재는 룰렛 접수 시간이 아닙니다. 상단의 [항목 접수 시작]을 켜주세요!');
        chatBridge.emitMessage('시스템 봇', `📢 현재는 룰렛 접수 시간이 아닙니다. 스트리머가 [항목 접수 시작]을 켜면 '${itemName}'이(가) 등록됩니다!`);
        setTimeout(() => setNoticeMessage(null), 4000);
        return;
      }

      // 2) 1인 1투표(참여) 제한 검증 - 동일 시청자 중복 참여 차단
      if (votersRef.current.has(userKey)) {
        sounds.playPop();
        const warningMsg = `⚠️ [${nickname}] 님은 이미 룰렛에 참여하셨습니다! (1인 1회 제한)`;
        setNoticeMessage(warningMsg);
        chatBridge.emitMessage('시스템 봇', warningMsg);
        setTimeout(() => setNoticeMessage(null), 3500);
        return;
      }

      // 3) 후원 전용 모드 검증
      if (isDonationOnly && (!isDonation || donationAmount < cheesePerItem)) {
        sounds.playPop();
        setNoticeMessage(`📢 현재는 ${cheesePerItem}치즈 후원 전용 룰렛 모드입니다!`);
        chatBridge.emitMessage('시스템 봇', `📢 현재는 [${cheesePerItem}치즈 후원 전용] 룰렛입니다. 후원 시 '${itemName}'이(가) 룰렛에 등록됩니다!`);
        setTimeout(() => setNoticeMessage(null), 4000);
        return;
      }

      // 4) 정상 항목 룰렛 판 등록 처리 (동기적 검증)
      const currentItems = itemsRef.current;
      const existingIndex = currentItems.findIndex(
        (it) => it.name.toLowerCase() === itemName.toLowerCase()
      );

      if (existingIndex !== -1) {
        if (duplicatePolicy === 'reject') {
          // 중복 거부 정책: 기존 항목이 있으면 등록 실패 (투표권 미소모)
          setNoticeMessage(`'${itemName}'은(는) 이미 등록된 항목입니다! 다른 항목을 입력해 주세요.`);
          chatBridge.emitMessage('시스템 봇', `⚠️ [${nickname}] 님, '${itemName}'은(는) 이미 등록되어 있습니다! 다른 항목으로 입력해 주세요.`);
          setTimeout(() => setNoticeMessage(null), 3000);
          return;
        }

        if (duplicatePolicy === 'add_weight') {
          // 가중치 증가 정책: 즉시 참여자 등록 및 가중치 +1
          votersRef.current.add(userKey);
          setVotersSet(new Set(votersRef.current));

          sounds.playPop();
          setRecentAdded({ name: itemName, creator: nickname, action: '가중치 +1' });
          chatBridge.emitMessage('시스템 봇', `🎡 [${nickname}] 님의 참여로 '${itemName}'의 룰렛 당첨 확률이 올라갔습니다! (+1)`);
          setTimeout(() => setRecentAdded(null), 3000);

          setItems((prevItems) =>
            prevItems.map((it, idx) => {
              if (idx === existingIndex) {
                return { ...it, weight: (Number(it.weight) || 1) + 1 };
              }
              return it;
            })
          );
          return;
        }
      }

      if (currentItems.length >= maxItems) {
        setNoticeMessage(`최대 항목 수(${maxItems}개)에 도달했습니다!`);
        chatBridge.emitMessage('시스템 봇', `⚠️ 룰렛 최대 조각 수(${maxItems}개)가 모두 찼습니다!`);
        setTimeout(() => setNoticeMessage(null), 3000);
        return;
      }

      // 새로운 별도 조각 추가: 즉시 참여자 등록 및 항목 추가
      votersRef.current.add(userKey);
      setVotersSet(new Set(votersRef.current));

      sounds.playPop();
      setRecentAdded({ name: itemName, creator: nickname, action: '새 항목 추가' });
      chatBridge.emitMessage('시스템 봇', `🎉 [${nickname}] 님의 '${itemName}'이(가) 룰렛 조각으로 추가되었습니다!`);
      setTimeout(() => setRecentAdded(null), 3000);

      setItems((prevItems) => [
        ...prevItems,
        {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 4),
          name: itemName,
          weight: 1,
          creator: nickname
        }
      ]);
    };

    const unsubscribe = chatBridge.subscribe(handleChat);
    return () => unsubscribe();
  }, [isCollectingActive, isDonationOnly, cheesePerItem, duplicatePolicy, maxItems, votersSet]);

  // 접수 시작 / 중단 / 재개 토글
  const toggleCollecting = () => {
    sounds.playClick();
    if (!isCollectingActive) {
      if (initialTimerSetting > 0 && timerSeconds === 0) {
        setTimerSeconds(initialTimerSetting);
      }
      setIsCollectingActive(true);
    } else {
      setIsCollectingActive(false);
    }
  };

  // 타이머 시간 초기화
  const handleResetTimer = () => {
    sounds.playClick();
    setTimerSeconds(initialTimerSetting);
  };

  // 스트리머가 직접 항목 추가
  const handleAddDirectItem = (e) => {
    e?.preventDefault();
    if (isSpinning) {
      setNoticeMessage('🎡 룰렛이 돌아가는 중에는 항목을 추가할 수 없습니다!');
      setTimeout(() => setNoticeMessage(null), 2500);
      return;
    }
    const name = customItemInput.trim();
    if (!name) return;

    sounds.playClick();
    setItems((prev) => [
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
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  // 가중치 조절 (+ / -)
  const handleUpdateWeight = (id, delta) => {
    sounds.playClick();
    setItems((prev) =>
      prev.map((it) => {
        if (it.id === id) {
          const nextW = Math.max(1, (Number(it.weight) || 1) + delta);
          return { ...it, weight: nextW };
        }
        return it;
      })
    );
  };

  // 참여자 명단만 초기화 (새 라운드 시작)
  const handleResetVoters = () => {
    sounds.playPop();
    votersRef.current.clear();
    setVotersSet(new Set());
    setNoticeMessage('🔄 참여자 명단이 초기화되었습니다! 이제 시청자들이 다시 투표할 수 있습니다.');
    chatBridge.emitMessage('시스템 봇', '🔄 [새 라운드] 참여자 명단이 초기화되었습니다! 이제 시청자분들은 다시 1회씩 투표/등록할 수 있습니다.');
    setTimeout(() => setNoticeMessage(null), 3500);
  };

  // 항목 전체 비우기 (항목 + 명단 동시 초기화)
  const handleClearAll = () => {
    sounds.playPop();
    setItems([]);
    votersRef.current.clear();
    setVotersSet(new Set());
    setLastWinner(null);
    setNoticeMessage('🗑️ 룰렛 항목과 시청자 참여 명단이 모두 초기화되었습니다.');
    chatBridge.emitMessage('시스템 봇', '🔄 [룰렛 초기화] 룰렛 항목과 시청자 참여 명단이 모두 초기화되었습니다.');
    setTimeout(() => setNoticeMessage(null), 3000);
  };

  // 기본값으로 복원
  const handleResetDefault = () => {
    sounds.playClick();
    setItems(DEFAULT_ITEMS);
    votersRef.current.clear();
    setVotersSet(new Set());
    setLastWinner(null);
    setNoticeMessage('🔄 기본 예시 항목으로 복원되었습니다.');
    setTimeout(() => setNoticeMessage(null), 3000);
  };


  // 룰렛 보관함에 저장 (최대 3개 제한)
  const handleSaveNamedPreset = (e) => {
    if (e) e.preventDefault();
    if (items.length === 0) return;
    if (presets.length >= 3) {
      setNoticeMessage('⚠️ 룰렛은 최대 3개까지만 저장할 수 있습니다. 기존 룰렛을 삭제 후 저장해주세요.');
      setTimeout(() => setNoticeMessage(null), 3500);
      return;
    }
    const name = newPresetNameInput.trim() || `${topic || '룰렛'} (${items.length}개 항목)`;
    sounds.playWin();
    const nowStr = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    const newPreset = {
      id: 'preset_' + Date.now(),
      name,
      topic: topic || '룰렛',
      duplicatePolicy,
      date: new Date().toLocaleDateString('ko-KR') + ' ' + nowStr,
      items: JSON.parse(JSON.stringify(items))
    };
    setPresets((prev) => [newPreset, ...prev].slice(0, 3));
    setNewPresetNameInput('');
    setNoticeMessage(`💾 '${name}' 룰렛이 저장되었습니다! (${Math.min(3, presets.length + 1)}/3개)`);
    setTimeout(() => setNoticeMessage(null), 3500);
  };

  // 프리셋 불러오기
  const handleLoadPreset = (preset) => {
    sounds.playWin();
    setTopic(preset.topic || '룰렛');
    if (preset.duplicatePolicy) setDuplicatePolicy(preset.duplicatePolicy);
    setItems(preset.items || []);
    votersRef.current.clear();
    setVotersSet(new Set());
    setLastWinner(null);
    setIsPresetModalOpen(false);
    setNoticeMessage(`📂 '${preset.name}' 룰렛을 불러왔습니다! (${preset.items?.length || 0}개 항목)`);
    chatBridge.emitMessage('시스템 봇', `📢 [룰렛 교체] '${preset.name}' 룰렛으로 변경되었습니다.`);
    setTimeout(() => setNoticeMessage(null), 3500);
  };

  // 프리셋 삭제
  const handleDeletePreset = (id) => {
    sounds.playPop();
    setPresets((prev) => prev.filter((p) => p.id !== id));
  };

  // 설정 모달 열기
  const openSettings = () => {
    sounds.playClick();
    setTempTopic(topic);
    setTempTimerSetting(initialTimerSetting);
    setTempTimerMinutes(Math.floor(initialTimerSetting / 60));
    setTempTimerSecondsInput(initialTimerSetting % 60);
    setTempDonationOnly(isDonationOnly);
    setTempCheesePerItem(cheesePerItem);
    setTempCheeseInput(cheesePerItem.toString());
    setTempDuplicatePolicy(duplicatePolicy);
    setTempRemoveWinnerOnSpin(removeWinnerOnSpin);
    setTempMaxItems(maxItems);
    setIsSettingsOpen(true);
  };

  // 설정 모달 저장
  const saveSettings = () => {
    sounds.playWin();
    const finalTopic = tempTopic.trim() || '음식';
    setTopic(finalTopic);

    const totalSeconds = (tempTimerMinutes || 0) * 60 + (tempTimerSecondsInput || 0);
    setInitialTimerSetting(totalSeconds);
    if (!isCollectingActive) {
      setTimerSeconds(totalSeconds);
    }

    setIsDonationOnly(tempDonationOnly);
    const parsedCheese = parseInt(tempCheeseInput, 10);
    setCheesePerItem(parsedCheese > 0 ? parsedCheese : 1000);

    setDuplicatePolicy(tempDuplicatePolicy);
    setRemoveWinnerOnSpin(tempRemoveWinnerOnSpin);
    setMaxItems(tempMaxItems > 0 ? tempMaxItems : 30);

    setIsSettingsOpen(false);
  };

  // 룰렛 스핀 종료 시
  const handleSpinEnd = (winner) => {
    setLastWinner(winner);
    setShowWinnerModal(true);
    setHistory((prev) => [
      {
        id: Date.now(),
        name: winner.name,
        creator: winner.creator || '스트리머',
        time: new Date().toLocaleTimeString('ko-KR')
      },
      ...prev.slice(0, 9)
    ]);

    if (removeWinnerOnSpin && items.length > 1) {
      setTimeout(() => {
        setItems((prev) => prev.filter((it) => it.id !== winner.id));
      }, 1500);
    }
  };

  const totalWeight = items.reduce((sum, it) => sum + (Number(it.weight) || 1), 0);

  // 시간 포맷 (MM:SS)
  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-[1700px] mx-auto px-4 py-2 flex flex-col items-center select-none font-sans">
      {/* 알림 토스트 배너 */}
      {noticeMessage && (
        <div
          style={{
            position: 'fixed',
            top: '84px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100
          }}
        >
          <div
            style={{
              backgroundColor: '#0a0e1a',
              border: '2px solid #ffcc00',
              color: '#ffffff',
              boxShadow: '0 10px 35px rgba(0, 0, 0, 0.9), 0 0 18px rgba(255, 204, 0, 0.35)'
            }}
            className="px-5 py-2.5 rounded-2xl font-black text-sm animate-bounce flex items-center gap-2 whitespace-nowrap"
          >
            <AlertCircle size={18} style={{ color: '#ffcc00', flexShrink: 0 }} />
            <span style={{ color: '#ffffff' }}>{noticeMessage}</span>
          </div>
        </div>
      )}

      {/* 당첨 결과 축하 모달 */}
      {showWinnerModal && lastWinner && (
        <div
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm p-4 animate-fade-in"
        >
          <div
            style={{ backgroundColor: '#0b1120', border: '3px solid #ffcc00' }}
            className="rounded-3xl p-8 max-w-md w-full shadow-2xl text-center relative animate-bounce"
          >
            <button
              onClick={() => setShowWinnerModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
            >
              ✕
            </button>
            <div className="text-5xl mb-3">🎉</div>
            <span className="text-xs font-black text-amber-400 uppercase tracking-widest">
              [{topic}] 룰렛 최종 당첨!
            </span>
            <h2 className="text-3xl font-black text-white mt-1 mb-2">
              {lastWinner.name}
            </h2>
            <p className="text-sm text-slate-300 mb-6">
              제안자: <strong className="text-[#ffcc00]">{lastWinner.creator || '스트리머'}</strong>
            </p>
            <button
              onClick={() => setShowWinnerModal(false)}
              className="btn-cheese px-8 py-3 rounded-2xl text-sm font-black w-full"
            >
              확인
            </button>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ⚙️ 시청자 룰렛 상세 설정 모달 (주제, 시간, 후원 여부 등) */}
      {/* ============================================================== */}
      {isSettingsOpen && (
        <div
          style={{ backgroundColor: 'rgba(0, 0, 0, 0.85)' }}
          className="fixed inset-0 z-50 flex items-center justify-center backdrop-blur-md p-4 animate-fade-in"
        >
          <div
            style={{ backgroundColor: '#0b1120', border: '2px solid #ffcc00' }}
            className="rounded-3xl p-6 max-w-lg w-full shadow-2xl relative text-left"
          >
            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <Settings size={20} className="text-[#ffcc00]" />
                <h3 className="text-base font-black text-white">시청자 룰렛 환경 설정</h3>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1 custom-scrollbar">
              {/* 1. 룰렛 주제(중앙 텍스트) 입력 */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 flex items-center justify-between">
                  <span>룰렛 주제 (룰렛 정가운데 표시)</span>
                  <span className="text-[10px] text-amber-400 font-normal">예: 음식, 벌칙, 게임 등</span>
                </label>
                <input
                  type="text"
                  value={tempTopic}
                  onChange={(e) => setTempTopic(e.target.value)}
                  placeholder="예: 음식, 벌칙, 야식추천"
                  maxLength={10}
                  style={{ backgroundColor: '#060a14', color: '#ffcc00' }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#ffcc00]/40 font-black text-sm focus:border-[#ffcc00] focus:outline-none"
                />
              </div>

              {/* 2. 항목 추가 시간 (타이머) 설정 */}
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 flex items-center justify-between">
                  <span>항목 접수 제한 시간</span>
                  <span className="text-[10px] text-slate-400 font-normal">0분 0초 = 무제한</span>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <div style={{ backgroundColor: '#060a14' }} className="flex items-center gap-2 border border-white/15 rounded-xl px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={tempTimerMinutes}
                      onChange={(e) => setTempTimerMinutes(Math.max(0, parseInt(e.target.value) || 0))}
                      className="w-full bg-transparent text-white font-bold text-sm focus:outline-none"
                    />
                    <span className="text-xs text-slate-400">분</span>
                  </div>
                  <div style={{ backgroundColor: '#060a14' }} className="flex items-center gap-2 border border-white/15 rounded-xl px-3 py-2">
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

                {/* 빠른 시간 프리셋 버튼 */}
                <div className="flex gap-1.5 mt-2">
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
                      style={{ backgroundColor: '#131b2e', color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.15)' }}
                      className="px-2.5 py-1 rounded-lg hover:bg-white/10 text-[11px] font-bold cursor-pointer"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 3. 후원만 가능 여부 (치즈 후원 전용 룰렛) */}
              <div style={{ backgroundColor: '#060a14' }} className="p-3.5 rounded-2xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-black text-white flex items-center gap-1.5">
                      <Coins size={14} className="text-[#ffcc00]" />
                      치즈 후원 전용 룰렛 모드
                    </span>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      치즈 후원을 통해서만 룰렛 항목을 등록할 수 있습니다.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempDonationOnly}
                      onChange={(e) => setTempDonationOnly(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#ffcc00]"></div>
                  </label>
                </div>

                {tempDonationOnly && (
                  <div className="pt-2 border-t border-white/10">
                    <label className="block text-[11px] font-bold text-amber-300 mb-1">
                      1항목 등록당 최소 필요 치즈
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={100}
                        step={500}
                        value={tempCheeseInput}
                        onChange={(e) => setTempCheeseInput(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-[#ffcc00]/40 text-[#ffcc00] font-black text-xs focus:outline-none"
                      />
                      <span className="text-xs font-bold text-white shrink-0">치즈</span>
                    </div>
                  </div>
                )}
              </div>

              {/* 4. 중복 항목 처리 정책 */}
              <div>
                <label 
                  style={{ 
                    display: 'block', 
                    fontSize: '13px', 
                    fontWeight: '900', 
                    color: '#ffcc00', 
                    marginBottom: '8px' 
                  }}
                >
                  동일 항목 중복 입력 처리
                </label>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    { 
                      id: 'add_weight', 
                      title: '가중치 증가 (추천)', 
                      desc: '이미 있는 항목 입력 시 해당 항목의 표수/당첨 확률 +1 증가',
                      badge: '추천'
                    },
                    { 
                      id: 'allow_duplicate', 
                      title: '별도 조각 추가', 
                      desc: '같은 이름이어도 룰렛에 별개의 새 조각으로 각각 등록' 
                    },
                    { 
                      id: 'reject', 
                      title: '중복 거부 (1회만 등록)', 
                      desc: '이미 등록된 항목은 더 이상 추가되지 않고 무시됨' 
                    }
                  ].map((opt) => {
                    const isSelected = tempDuplicatePolicy === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setTempDuplicatePolicy(opt.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 14px',
                          borderRadius: '14px',
                          border: isSelected ? '2px solid #ffcc00' : '1px solid rgba(255, 255, 255, 0.15)',
                          backgroundColor: isSelected ? 'rgba(255, 204, 0, 0.15)' : '#070b16',
                          color: '#ffffff',
                          textAlign: 'left',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                        className="hover:border-[#ffcc00]/60 active:scale-[0.99]"
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '13px', fontWeight: '900', color: isSelected ? '#ffcc00' : '#ffffff' }}>
                              {opt.title}
                            </span>
                            {opt.badge && (
                              <span style={{ fontSize: '10px', fontWeight: '900', padding: '1px 6px', borderRadius: '4px', backgroundColor: '#ffcc00', color: '#000000' }}>
                                {opt.badge}
                              </span>
                            )}
                          </div>
                          <p style={{ fontSize: '11px', color: isSelected ? '#e2e8f0' : '#94a3b8', marginTop: '3px', fontWeight: '500' }}>
                            {opt.desc}
                          </p>
                        </div>
                        <div 
                          style={{
                            width: '18px',
                            height: '18px',
                            borderRadius: '50%',
                            border: isSelected ? '5px solid #ffcc00' : '2px solid rgba(255,255,255,0.3)',
                            backgroundColor: isSelected ? '#ffffff' : 'transparent',
                            flexShrink: 0
                          }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. 당첨 후 처리 & 최대 항목수 */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div style={{ backgroundColor: '#070b16', padding: '10px 12px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#94a3b8', marginBottom: '6px' }}>
                    당첨 후 처리
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tempRemoveWinnerOnSpin}
                      onChange={(e) => setTempRemoveWinnerOnSpin(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-500 accent-[#ffcc00] cursor-pointer"
                    />
                    <span style={{ fontSize: '12px', color: '#ffffff', fontWeight: '800' }}>당첨 항목 자동 제외</span>
                  </label>
                </div>

                <div style={{ backgroundColor: '#070b16', padding: '10px 12px', borderRadius: '14px', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: '800', color: '#94a3b8', marginBottom: '6px' }}>
                    최대 항목 제한
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={100}
                    value={tempMaxItems}
                    onChange={(e) => setTempMaxItems(parseInt(e.target.value) || 30)}
                    style={{
                      width: '100%',
                      padding: '4px 8px',
                      borderRadius: '8px',
                      backgroundColor: '#0e1424',
                      border: '1px solid rgba(255, 255, 255, 0.2)',
                      color: '#ffffff',
                      fontWeight: '800',
                      fontSize: '12px'
                    }}
                    className="focus:outline-none focus:border-[#ffcc00]"
                  />
                </div>
              </div>
            </div>

            {/* 모달 하단 버튼 */}
            <div className="flex gap-2 pt-5 border-t border-white/10 mt-4">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                style={{ backgroundColor: '#1e293b', color: '#ffffff', border: '1px solid rgba(255,255,255,0.2)' }}
                className="flex-1 py-2.5 rounded-xl hover:bg-slate-700 text-xs font-bold cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={saveSettings}
                className="btn-cheese flex-1 py-2.5 rounded-xl text-xs font-black cursor-pointer shadow-lg shadow-amber-500/20"
              >
                설정 저장하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 룰렛 보관함 (임시저장 & 프리셋 관리) 모달 */}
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
            {/* 헤더 (왼쪽 X버튼 제거 및 글자 가림 해결) */}
            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-white/10">
              <div 
                style={{ backgroundColor: 'rgba(255, 204, 0, 0.15)', border: '1px solid rgba(255, 204, 0, 0.4)' }}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-[#ffcc00] shrink-0"
              >
                <FolderOpen size={20} />
              </div>
              <div>
                <h2 className="text-base font-black text-white flex items-center gap-2">
                  룰렛 보관함
                </h2>
                <p className="text-xs text-slate-400">
                  자주 쓰는 룰렛을 저장해 두거나, 언제든 이전 룰렛을 다시 불러올 수 있습니다. (최대 3개)
                </p>
              </div>
            </div>

            {/* 현재 룰렛 저장하기 폼 */}
            <div 
              style={{ backgroundColor: 'rgba(6, 10, 20, 0.85)', border: '1px solid rgba(255, 255, 255, 0.1)' }}
              className="rounded-2xl p-3.5 mb-4 shrink-0"
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#ffcc00] mb-2">
                <span>현재 룰렛 저장</span>
                <span className={presets.length >= 3 ? "text-amber-400 font-bold text-[11px]" : "text-slate-400 font-normal text-[11px]"}>
                  {presets.length >= 3 ? '⚠️ 최대 3개 저장됨 (기존 룰렛 삭제 필요)' : `현재 ${items.length}개 항목 (${presets.length}/3개)`}
                </span>
              </div>
              <form onSubmit={handleSaveNamedPreset} className="flex gap-2">
                <input
                  type="text"
                  value={newPresetNameInput}
                  onChange={(e) => setNewPresetNameInput(e.target.value)}
                  placeholder={items.length === 0 ? '항목을 먼저 추가하세요' : presets.length >= 3 ? '보관함이 가득 찼습니다 (최대 3개)' : `${topic || '룰렛'} (${items.length}개 항목)`}
                  maxLength={25}
                  disabled={items.length === 0 || presets.length >= 3}
                  style={{
                    backgroundColor: 'rgba(10, 14, 26, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff'
                  }}
                  className="flex-1 px-3 py-2 rounded-xl font-bold text-xs focus:border-[#ffcc00] focus:outline-none disabled:opacity-40"
                />
                <button
                  type="submit"
                  disabled={items.length === 0 || presets.length >= 3}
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

            {/* 저장된 프리셋 리스트 */}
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
                  <p className="text-sm font-bold text-slate-300">저장된 룰렛이 없습니다</p>
                  <p className="text-xs text-slate-500 max-w-[280px]">
                    원하는 룰렛을 구성한 후 상단의 &apos;룰렛 저장&apos;을 눌러 최대 3개까지 보관할 수 있습니다.
                  </p>
                </div>
              ) : (
                presets.map((preset) => {
                const count = preset.items?.length || 0;
                return (
                  <div
                    key={preset.id}
                    style={{
                      backgroundColor: 'rgba(6, 10, 20, 0.85)',
                      border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}
                    className="p-3 rounded-2xl hover:border-[#ffcc00]/40 transition-all flex flex-col gap-2 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-white truncate">
                            {preset.name}
                          </h4>
                          <span 
                            style={{ backgroundColor: 'rgba(255, 204, 0, 0.15)', color: '#ffcc00' }}
                            className="px-2 py-0.5 rounded-md font-black text-[10px]"
                          >
                            {preset.topic || '룰렛'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold">
                            {count}개 항목
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {preset.date}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {/* 불러오기 버튼 (어두운 계열 배경 + 노란색 글자) */}
                        <button
                          type="button"
                          onClick={() => handleLoadPreset(preset)}
                          style={{
                            backgroundColor: 'rgba(0, 0, 0, 0.65)',
                            border: '1px solid rgba(255, 204, 0, 0.6)',
                            color: '#ffcc00'
                          }}
                          className="px-3.5 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer shadow-md active:scale-95 transition-all hover:bg-amber-950/40"
                        >
                          <FolderOpen size={13} className="text-[#ffcc00]" />
                          <span>불러오기</span>
                        </button>

                        {/* 모서리가 둥근 네모 삭제 버튼 */}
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

                    {/* 항목 미리보기 칩들 */}
                    {preset.items && preset.items.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/5">
                        {preset.items.slice(0, 6).map((it, idx) => (
                          <span
                            key={it.id || idx}
                            style={{
                              backgroundColor: 'rgba(10, 14, 26, 0.9)',
                              border: '1px solid rgba(255, 255, 255, 0.1)',
                              color: '#cbd5e1'
                            }}
                            className="px-2 py-0.5 rounded-md text-[10px] font-medium truncate max-w-[120px]"
                          >
                            {it.name}
                          </span>
                        ))}
                        {preset.items.length > 6 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-slate-500 font-bold">
                            +{preset.items.length - 6}개 더보기
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            </div>

            {/* 모달 하단 닫기 (하단 닫기 버튼 단독 유지, 어두운 계열 배경) */}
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
      {/* 상단 글로벌 헤더 안내 바 (주제, 타이머, 접수 버튼, 보관함, 설정) */}
      {/* ============================================================== */}
      <div className="w-full flex flex-wrap items-center justify-between gap-4 mb-4 bg-[#0a0e1a] border border-[#ffcc00]/30 rounded-2xl px-6 py-3.5 shadow-lg relative z-10">
        {/* 좌측: 타이틀 및 현재 주제 */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-[#ffcc00] flex items-center justify-center text-2xl shadow-inner shrink-0">
            🎡
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-white">시청자 룰렛 스튜디오</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-[#ffcc00] text-black shadow-sm">
                주제: {topic}
              </span>
              {/* 실시간 접수 상태 인디케이터 배지 */}
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-black flex items-center gap-1.5 ${
                isCollectingActive ? 'bg-emerald-500/20 border border-emerald-400 text-emerald-300' : 'bg-red-500/20 border border-red-400 text-red-300'
              }`}>
                <span className={`w-2 h-2 rounded-full ${isCollectingActive ? 'bg-emerald-400 animate-ping' : 'bg-red-400'}`} />
                <span>{isCollectingActive ? '실시간 접수 중' : '접수 마감'}</span>
              </span>
              {isDonationOnly && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-purple-500/20 border border-purple-400 text-purple-300">
                  🧀 {cheesePerItem}치즈 전용
                </span>
              )}
            </div>
            <p className="text-xs text-amber-300/80 mt-1">
              {isDonationOnly ? (
                <span>시청자가 <strong className="text-white underline">{cheesePerItem}치즈 후원</strong> 메시지로 항목을 등록합니다!</span>
              ) : (
                <span>시청자가 채팅창에 <strong className="text-white underline font-bold">!투표 김밥</strong>처럼 입력하면 룰렛 판에 즉시 추가됩니다!</span>
              )}
            </p>
          </div>
        </div>

        {/* 우측 컨트롤: 타이머 + 접수 버튼 + 항목 초기화 + 룰렛 보관함 + 설정 (한 줄로 깔끔하게 통합) */}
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
            title="남은 접수 시간"
          >
            <Clock size={15} className={isCollectingActive ? "text-[#ffcc00] animate-spin" : "text-slate-400"} />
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
                setIsExtendMenuOpen((prev) => !prev);
              }}
              style={{
                backgroundColor: 'rgba(0, 0, 0, 0.65)',
                border: isExtendMenuOpen ? '1px solid #ffcc00' : '1px solid rgba(255, 204, 0, 0.5)',
                color: '#ffcc00',
                backdropFilter: 'blur(8px)',
                boxShadow: isExtendMenuOpen ? '0 0 10px rgba(255, 204, 0, 0.25)' : 'none'
              }}
              className="px-3 py-2 rounded-xl text-xs font-black flex items-center gap-1.5 transition-all hover:bg-amber-950/40 hover:border-[#ffcc00] active:scale-95 cursor-pointer shadow-md"
              title="접수 시간 연장하기"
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

          {/* 접수 시작 / 중단 / 재개 토글 버튼 */}
          <button
            onClick={toggleCollecting}
            style={{
              border: isCollectingActive ? '1px solid #ef4444' : '1px solid #ffcc00',
              backgroundColor: isCollectingActive ? 'rgba(239, 68, 68, 0.2)' : 'rgba(255, 204, 0, 0.2)',
              color: isCollectingActive ? '#fca5a5' : '#ffcc00',
              backdropFilter: 'blur(8px)'
            }}
            className="px-3.5 py-2 rounded-xl font-black text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:scale-105 active:scale-95 cursor-pointer shadow-lg"
          >
            {isCollectingActive ? (
              <>
                <Pause size={14} />
                <span>접수 중단</span>
              </>
            ) : timerSeconds < initialTimerSetting && timerSeconds > 0 ? (
              <>
                <Play size={14} />
                <span>접수 재개</span>
              </>
            ) : (
              <>
                <Play size={14} />
                <span>접수 시작</span>
              </>
            )}
          </button>

          {/* 🗑️ 항목 초기화 (명단도 함께 100% 자동 초기화!) */}
          <button
            type="button"
            onClick={handleClearAll}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              border: '1px solid rgba(244, 63, 94, 0.6)',
              color: '#f43f5e',
              backdropFilter: 'blur(8px)'
            }}
            className="px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:bg-rose-950/40 hover:border-rose-400 cursor-pointer shadow-md active:scale-95"
            title="룰렛 항목과 시청자 참여 명단을 모두 비우고 초기화합니다"
          >
            <Trash2 size={14} className="text-rose-400" />
            <span>항목 초기화</span>
          </button>

          {/* 📁 룰렛 보관함 (하나로 통합된 보관함 & 임시저장 관리) */}
          <button
            type="button"
            onClick={() => setIsPresetModalOpen(true)}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              border: '1px solid rgba(255, 204, 0, 0.5)',
              color: '#ffcc00',
              backdropFilter: 'blur(8px)'
            }}
            className="px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:bg-amber-950/40 hover:border-[#ffcc00] cursor-pointer shadow-md active:scale-95"
            title="룰렛 임시저장 및 보관함 열기"
          >
            <FolderOpen size={14} className="text-[#ffcc00]" />
            <span>룰렛 보관함</span>
            <span 
              style={{ backgroundColor: 'rgba(255, 204, 0, 0.25)', color: '#ffcc00' }}
              className="px-1.5 py-0.2 rounded-md text-[10px] font-black"
            >
              {presets.length}
            </span>
          </button>

          {/* ⚙️ 환경 설정 버튼 */}
          <button
            type="button"
            onClick={openSettings}
            style={{
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#ffffff',
              backdropFilter: 'blur(8px)'
            }}
            className="px-3 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all hover:bg-white/10 hover:border-white/40 cursor-pointer shadow-md active:scale-95"
            title="룰렛 주제 및 접수 시간 설정"
          >
            <Settings size={14} className="hover:rotate-45 transition-transform duration-200 text-[#ffcc00]" />
            <span>설정</span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 메인 2열 그리드: 왼쪽 룰렛 캔버스 / 오른쪽 컨트롤 패널 */}
      {/* ============================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 w-full items-start">
        {/* ================= 왼쪽: 캔버스 룰렛 (6열) ================= */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center bg-[#0a0e1a] border border-white/10 rounded-3xl p-6 shadow-2xl relative">
          {recentAdded && (
            <div
              style={{
                backgroundColor: 'rgba(10, 14, 26, 0.96)',
                border: '2px solid #ffcc00',
                color: '#ffffff',
                boxShadow: '0 8px 28px rgba(0, 0, 0, 0.9), 0 0 14px rgba(255, 204, 0, 0.35)'
              }}
              className="absolute top-4 left-6 z-20 px-4 py-2 rounded-xl text-xs font-black animate-fade-in flex items-center gap-2"
            >
              <Sparkles size={14} style={{ color: '#ffcc00', flexShrink: 0 }} />
              <span>
                <strong style={{ color: '#ffcc00' }}>[{recentAdded.creator}]</strong> 님이 &apos;{recentAdded.name}&apos; {recentAdded.action}!
              </span>
            </div>
          )}

          {/* 항상 룰렛 캔버스 렌더링 (항목이 0개일 때도 비어있는 대기 돌림판 유지) */}
          <ViewerWheel
            items={items}
            isSpinning={isSpinning}
            setIsSpinning={setIsSpinning}
            onSpinEnd={handleSpinEnd}
            topic={topic}
          />

          <div className="w-full mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400 font-bold px-2">
            <span>
              총 등록 조각: <strong className="text-[#ffcc00] text-sm">{items.length}개</strong> (최대 {maxItems}개)
            </span>
            <span className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isCollectingActive ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
              <strong className={isCollectingActive ? 'text-emerald-400' : 'text-slate-400'}>
                {isCollectingActive ? '시청자 실시간 접수 중' : '접수 마감 (룰렛 준비 완료)'}
              </strong>
            </span>
          </div>
        </div>

        {/* ================= 오른쪽: 항목 관리 및 설정 (6열) ================= */}
        <div className="lg:col-span-6 flex flex-col gap-4">
          {/* 스트리머 직접 추가 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <h3 className="text-sm font-black text-white mb-3 flex items-center gap-2">
              <ListPlus size={16} className="text-[#ffcc00]" />
              스트리머 직접 추가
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
                className="px-5 py-2.5 rounded-xl bg-[#060a14] hover:bg-amber-500/25 text-[#ffcc00] border border-[#ffcc00]/60 hover:border-[#ffcc00] text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-30 transition-all active:scale-95"
              >
                <Plus size={14} />
                추가
              </button>
            </form>
          </div>

          {/* 등록된 룰렛 항목 리스트 */}
          <div className="bg-[#0a0e1a] border border-white/10 rounded-3xl p-5 shadow-2xl flex-1 flex flex-col min-h-[340px]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <Users size={16} className="text-cyan-400" />
                등록된 룰렛 조각 목록 ({items.length})
              </h3>
              <span className="text-[11px] text-amber-300 font-bold">
                중앙 주제: <strong className="text-white underline">{topic}</strong>
              </span>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[360px] space-y-2 pr-1 custom-scrollbar">
              {items.length === 0 ? (
                <div className="h-40 flex items-center justify-center text-xs text-slate-500 font-bold">
                  등록된 조각이 없습니다. 상단의 '항목 접수 시작'을 눌러 시청자 참여를 받아보세요!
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
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-lg bg-white/5 text-[#ffcc00] font-black text-xs flex items-center justify-center shrink-0">
                          {index + 1}
                        </span>
                        <div className="truncate">
                          <span className="text-white font-bold text-sm block truncate">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            제안자: <strong className="text-amber-300">{item.creator || '스트리머'}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-black text-[#ffcc00] w-14 text-right">
                          {percent}%
                        </span>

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

            {/* 하단 요약 안내 */}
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
                중복 처리:&nbsp;
                <strong style={{ color: '#ffcc00', fontWeight: '900' }}>
                  {duplicatePolicy === 'add_weight' ? '가중치 증가' : duplicatePolicy === 'allow_duplicate' ? '별도 조각 추가' : '중복 거부'}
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
                <span>주제 / 규칙 변경</span>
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
                  title="당첨 히스토리 기록을 비웁니다"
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
