import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Lobby from './components/Lobby';
import DrawingQuiz from './components/DrawingQuiz';
import GomokuStudio from './components/MiniGames/Gomoku';
import TicTacToeStudio from './components/MiniGames/TicTacToe';
import ViewerRoulette from './components/ViewerRoulette';
import VoteRoulette from './components/VoteRoulette';
import VoteStudio from './components/Vote';
// import MockChatPanel from './components/MockChatPanel'; // 실전 방송 모드: 가상 채팅 제거
import LoginGate from './components/Auth/LoginGate';
import { chzzkAuth } from './services/chzzkAuth';
import { chzzkChatClient } from './services/chzzkChatClient';
import { sounds } from './utils/soundEffects';

const VALID_TABS = ['lobby', 'vote', 'viewer_roulette', 'vote_roulette', 'quiz', 'roulette', 'gomoku', 'tictactoe'];

const normalizeTab = (tab) => {
  if (!tab) return 'lobby';
  const clean = tab.replace(/^#\/?/, '').trim().replace(/-/g, '_');
  if (clean === 'roulette') return 'viewer_roulette';
  return VALID_TABS.includes(clean) ? clean : 'lobby';
};

const getInitialTab = () => {
  if (typeof window !== 'undefined') {
    const hash = window.location.hash;
    if (hash) {
      const normalized = normalizeTab(hash);
      if (normalized !== 'lobby') return normalized;
    }
    try {
      const saved = localStorage.getItem('cheesepot_active_tab');
      if (saved) {
        const normalized = normalizeTab(saved);
        if (normalized !== 'lobby') return normalized;
      }
    } catch (e) {}
  }
  return 'lobby';
};

export default function App() {
  const [userProfile, setUserProfile] = useState(() => chzzkAuth.getUser());
  const [activeTab, setActiveTab] = useState(getInitialTab);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [chatStatus, setChatStatus] = useState('disconnected');
  const [chatDetails, setChatDetails] = useState({});

  // 치지직 실시간 채팅 웹소켓 자동 연결 및 상태 모니터링
  useEffect(() => {
    const unsub = chzzkChatClient.onStatusChange((status, details) => {
      setChatStatus(status);
      setChatDetails(details || {});
    });

    if (userProfile?.channelId) {
      // 항상 최신 방송의 chatChannelId를 조회하여 연결 (방송 재시작 시 chatChannelId 변경 대응)
      fetch('/api/chzzk/channel-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: userProfile.channelId })
      })
        .then(res => res.json())
        .then(data => {
          console.log('[App] channel-info result:', data);
          const latestChatId = data?.success && data?.content?.chatChannelId
            ? data.content.chatChannelId
            : userProfile.chatChannelId;

          if (latestChatId) {
            if (latestChatId !== userProfile.chatChannelId) {
              const updatedUser = { ...userProfile, chatChannelId: latestChatId };
              chzzkAuth.setUser(updatedUser);
              setUserProfile(updatedUser);
            }
            chzzkChatClient.connect(latestChatId, userProfile.channelName);
          }
        })
        .catch(err => {
          console.error('[App] Failed to fetch latest chatChannelId:', err);
          if (userProfile.chatChannelId) {
            chzzkChatClient.connect(userProfile.chatChannelId, userProfile.channelName);
          }
        });
    } else {
      chzzkChatClient.disconnect();
    }

    return () => {
      unsub();
    };
  }, [userProfile?.channelId, userProfile?.chatChannelId]);


  // activeTab 변경 시 localStorage 및 URL Hash 동기화
  useEffect(() => {
    try {
      localStorage.setItem('cheesepot_active_tab', activeTab);
    } catch (e) {}

    const targetHash = activeTab === 'lobby' ? '' : `#${activeTab}`;
    if (window.location.hash !== targetHash && !(activeTab === 'lobby' && !window.location.hash)) {
      window.history.replaceState(null, document.title, targetHash || window.location.pathname);
    }
  }, [activeTab]);

  // 브라우저 뒤로가기 / 앞으로가기 해시 변경 감지
  useEffect(() => {
    const handleHashChange = () => {
      const normalized = normalizeTab(window.location.hash);
      setActiveTab(normalized);
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // 치지직 OAuth 리다이렉트 콜백 파라미터 확인 (?code=...&state=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');

    if (code) {
      setIsLoggingIn(true);
      // 치지직 인증 코드로 토큰 교환 및 실제 스트리머 닉네임/프로필 사진 조회
      chzzkAuth.exchangeCodeForProfile(code, state).then((result) => {
        setIsLoggingIn(false);
        if (result.success && result.user) {
          sounds.playWin();
          setUserProfile(result.user);
          setActiveTab(getInitialTab());
        } else {
          // 키 미설정 또는 실패 시
          setLoginError(result.error || '치지직 로그인 정보를 가져오지 못했습니다.');
        }
        // URL의 파라미터 정리 (?code= 제거)
        window.history.replaceState({}, document.title, window.location.pathname + (window.location.hash || ''));
      }).catch((err) => {
        setIsLoggingIn(false);
        setLoginError('로그인 처리 중 오류가 발생했습니다: ' + err.message);
        window.history.replaceState({}, document.title, window.location.pathname + (window.location.hash || ''));
      });
    }
  }, []);

  const handleLogout = () => {
    chzzkAuth.logout();
    setUserProfile(null);
    setActiveTab('lobby');
    try {
      localStorage.removeItem('cheesepot_active_tab');
    } catch (e) {}
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const handleLoginSuccess = (user) => {
    chzzkAuth.setUser(user);
    setUserProfile(user);
    setActiveTab(getInitialTab());
  };

  // 치지직 로그인 진행 중 로딩 화면
  if (isLoggingIn) {
    return (
      <div className="h-screen w-screen bg-[#060a14] text-white flex flex-col items-center justify-center p-6 select-none font-sans">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-[#fb8500] via-[#ffb703] to-[#ffe66d] flex items-center justify-center text-4xl mb-6 shadow-2xl shadow-amber-500/30 border-2 border-amber-300/40 animate-bounce">
          🧀
        </div>
        <h2 className="text-2xl font-black text-white mb-2">
          치지직 계정 확인 중...
        </h2>
        <p className="text-xs text-amber-300 font-bold mb-4">
          스트리머님의 닉네임과 프로필 정보를 안전하게 불러오고 있습니다.
        </p>
        <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden">
          <div className="w-full h-full bg-gradient-to-r from-amber-400 to-[#ffcc00] animate-pulse" />
        </div>
      </div>
    );
  }

  // 1. 로그인되지 않은 상태: 메인화면 (치지직 로그인 버튼)
  if (!userProfile) {
    return (
      <LoginGate 
        onLoginSuccess={handleLoginSuccess} 
        loginError={loginError}
        clearError={() => setLoginError('')}
      />
    );
  }

  // 2. 로그인된 상태: 로비 및 각 기능 화면
  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#070b14] text-white">
      {/* Top Header */}
      <Header 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        userProfile={userProfile}
        chatStatus={chatStatus}
        chatDetails={chatDetails}
        onReconnectChat={() => {
          if (userProfile?.chatChannelId) {
            chzzkChatClient.connect(userProfile.chatChannelId, userProfile.channelName);
          }
        }}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1920px] w-full mx-auto px-3 py-1.5 flex flex-col min-h-0 overflow-hidden">
        {/* Lobby View: 룰렛과 미니게임(그림퀴즈) 버튼이 크게 뜨는 화면 */}
        {activeTab === 'lobby' && (
          <Lobby 
            onSelectFeature={(feature) => setActiveTab(feature)} 
            userProfile={userProfile} 
          />
        )}

        {/* Viewer Vote Feature (시청자 투표 / 치즈 후원 투표) */}
        {activeTab === 'vote' && (
          <div className="flex-1 min-h-0 overflow-hidden">
            <VoteStudio />
          </div>
        )}

        {/* Viewer Roulette Feature (시청자 채팅 항목 추가 룰렛) */}
        {(activeTab === 'viewer_roulette' || activeTab === 'roulette') && (
          <div className="flex-1 overflow-y-auto min-h-0">
            <ViewerRoulette />
            <footer className="w-full py-4 text-center border-t border-white/5 text-xs text-slate-500">
              🧀 치즈팟 (CheesePot) | 시청자 참여형 룰렛 스튜디오
            </footer>
          </div>
        )}

        {/* Vote Roulette Feature (투표 가중치 룰렛) */}
        {activeTab === 'vote_roulette' && (
          <div className="flex-1 overflow-y-auto min-h-0">
            <VoteRoulette />
            <footer className="w-full py-4 text-center border-t border-white/5 text-xs text-slate-500">
              🧀 치즈팟 (CheesePot) | 투표 가중치 룰렛 스튜디오
            </footer>
          </div>
        )}

        {/* Drawing Quiz Mini Game Feature */}
        {activeTab === 'quiz' && (
          <div className="flex-1 min-h-0 overflow-hidden">
            <DrawingQuiz />
          </div>
        )}

        {/* Gomoku (오목) Mini Game Feature */}
        {activeTab === 'gomoku' && (
          <div className="flex-1 min-h-0 overflow-y-auto w-full custom-scrollbar">
            <GomokuStudio />
          </div>
        )}

        {/* Tic-Tac-Toe (틱택토) Mini Game Feature */}
        {activeTab === 'tictactoe' && (
          <div className="flex-1 min-h-0 overflow-y-auto w-full custom-scrollbar">
            <TicTacToeStudio />
          </div>
        )}
      </main>

{/* 실전 방송 모드: 가상 채팅 패널 비활성화 (실제 치지직 방송 채팅으로만 100% 작동) */}
    </div>
  );
}
