import React, { useState, useEffect, useRef } from 'react';
import { 
  Volume2, 
  VolumeX, 
  Maximize, 
  Minimize, 
  LogOut, 
  User, 
  WifiOff 
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

export default function Header({ 
  activeTab, 
  setActiveTab, 
  userProfile, 
  chatStatus = 'disconnected', 
  chatDetails = {}, 
  onReconnectChat, 
  onLogout 
}) {
  const [volume, setVolumeState] = useState(() => Math.round(sounds.getVolume() * 100));
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isVolumeOpen, setIsVolumeOpen] = useState(false);
  const volumeRef = useRef(null);

  const isMuted = volume === 0;

  // 외부 클릭 시 볼륨 팝오버 닫기
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (volumeRef.current && !volumeRef.current.contains(e.target)) {
        setIsVolumeOpen(false);
      }
    };
    if (isVolumeOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isVolumeOpen]);

  // 볼륨 슬라이더 조절 핸들러 (연속 지지직 소리 방지: 드래그 중에는 무음)
  const handleVolumeChange = (e) => {
    const newVol = parseInt(e.target.value, 10);
    setVolumeState(newVol);
    sounds.setVolume(newVol / 100);
  };

  // 슬라이더 조절을 마쳤을 때만 깔끔한 팝 소리 1회 재생 (크기 확인용)
  const handleVolumeCommit = () => {
    if (volume > 0) {
      sounds.playPop();
    }
  };

  // 음소거 토글
  const toggleMute = () => {
    const unmuted = sounds.toggleMute();
    const currentVol = Math.round(sounds.getVolume() * 100);
    setVolumeState(currentVol);
    if (unmuted) {
      sounds.playPop();
    }
  };

  const toggleFullscreen = () => {
    sounds.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  return (
    <header className="sticky top-0 z-30 w-full bg-[#0a0e1a] border-b border-white/10 px-6 py-3 select-none font-sans">
      <div className="max-w-[1920px] mx-auto flex items-center justify-between">
        {/* Left: Logo & CHEESEPOT Badge */}
        <div 
          onClick={() => {
            sounds.playClick();
            setActiveTab('lobby');
          }}
          className="flex items-center gap-3 cursor-pointer group"
          title="로비(메뉴 선택)로 이동"
        >
          {/* Cheese Icon */}
          <div className="flex items-center justify-center shrink-0">
            <img 
              src="/logo.png" 
              alt="치즈팟 로고" 
              style={{ width: '40px', height: '40px', objectFit: 'contain' }} 
            />
          </div>

          {/* 치즈 팟 Brand Text */}
          <span 
            className="text-2xl font-black tracking-tight"
            style={{ color: '#ffcc00' }}
          >
            치즈 팟
          </span>

          {/* CHEESEPOT Yellow Border Badge */}
          <div 
            className="px-2.5 py-0.5 rounded-lg text-xs font-black tracking-wider uppercase"
            style={{ 
              border: '2px solid #ffcc00', 
              color: '#ffcc00' 
            }}
          >
            CHEESEPOT
          </div>
        </div>

        {/* Center: [ 메뉴 선택 ] Button */}
        <div>
          <button
            onClick={() => {
              sounds.playClick();
              setActiveTab('lobby');
            }}
            style={{
              border: '2px solid #ffffff',
              borderRadius: '10px',
              padding: '6px 24px',
              backgroundColor: 'transparent',
              color: '#ffcc00',
              fontWeight: '900',
              fontSize: '14px',
              cursor: 'pointer'
            }}
            className="hover:bg-white/10 transition-all active:scale-95"
          >
            메뉴 선택
          </button>
        </div>

        {/* Right: Streamer Info Box + Utility Icons */}
        <div className="flex items-center gap-3">
          {/* 치지직 실시간 라이브 채팅 연동 상태 뱃지 */}
          <div 
            onClick={() => {
              sounds.playClick();
              if (chatStatus !== 'connected' && onReconnectChat) {
                onReconnectChat();
              }
            }}
            title={
              chatStatus === 'connected' 
                ? '치지직 실시간 방송 채팅과 연결되었습니다! (시청자 채팅 자동 수신 중)' 
                : chatStatus === 'connecting' || chatStatus === 'reconnecting'
                ? '치지직 채팅 서버에 연결 중입니다...'
                : '치지직 채팅 연결이 끊겼습니다. 클릭하여 재연결을 시도하세요.'
            }
            style={{
              borderRadius: '10px',
              padding: '4px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: chatStatus === 'connected' ? 'default' : 'pointer',
              border: chatStatus === 'connected' 
                ? '1.5px solid #10b981' 
                : chatStatus === 'connecting' || chatStatus === 'reconnecting'
                ? '1.5px solid #f59e0b'
                : '1.5px solid #ef4444',
              backgroundColor: chatStatus === 'connected'
                ? 'rgba(16, 185, 129, 0.12)'
                : chatStatus === 'connecting' || chatStatus === 'reconnecting'
                ? 'rgba(245, 158, 11, 0.12)'
                : 'rgba(239, 68, 68, 0.12)'
            }}
            className="transition-all hover:scale-105 active:scale-95 select-none"
          >
            {chatStatus === 'connected' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping inline-block" />
                <span className="text-[11px] font-black text-emerald-300">
                  치지직 채팅 ON
                </span>
              </>
            ) : chatStatus === 'connecting' || chatStatus === 'reconnecting' ? (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse inline-block" />
                <span className="text-[11px] font-black text-amber-300">
                  채팅 연결 중...
                </span>
              </>
            ) : (
              <>
                <WifiOff size={13} className="text-red-400 shrink-0" />
                <span className="text-[11px] font-black text-red-300">
                  채팅 미연결 (재시도)
                </span>
              </>
            )}
          </div>

          {/* Streamer Profile Box (White Border) */}
          <div 
            style={{
              border: '2px solid #ffffff',
              borderRadius: '10px',
              padding: '4px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            className="bg-transparent"
          >
            <User size={16} className="text-white shrink-0" />
            <span className="text-white font-black text-sm max-w-[140px] truncate">
              {userProfile?.channelName || '스트리머이름'}
            </span>
            <span 
              style={{
                border: '1.5px solid #ffcc00',
                color: '#ffcc00',
                fontSize: '10px',
                fontWeight: '900',
                padding: '1px 5px',
                borderRadius: '4px',
                lineHeight: '1.2'
              }}
            >
              연동됨
            </span>
          </div>

          {/* ============================================================== */}
          {/* 소리 버튼 & 클릭 시 열리는 다크 팝오버 슬라이더 */}
          {/* ============================================================== */}
          <div className="relative" ref={volumeRef}>
            {/* 소리 버튼: 완전 투명 배경 유지 */}
            <button
              onClick={() => {
                sounds.playClick();
                setIsVolumeOpen(!isVolumeOpen);
              }}
              title={isMuted ? "소리 켜기 / 볼륨 조절" : `볼륨 조절 (${volume}%)`}
              style={{
                backgroundColor: 'transparent',
                border: 'none',
                padding: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
              className="hover:opacity-75 transition-opacity active:scale-95"
            >
              <img 
                src={isMuted ? "/sound_off.png" : "/sound_on.png"} 
                alt="소리" 
                style={{ width: '28px', height: '28px', objectFit: 'contain' }}
              />
            </button>

            {/* 클릭 시 아래로 열리는 어두운(다크) 볼륨 조절 팝오버 창 */}
            {isVolumeOpen && (
              <div 
                style={{
                  position: 'absolute',
                  top: '120%',
                  right: '-10px',
                  backgroundColor: '#0c101d',
                  border: '1.5px solid rgba(255, 255, 255, 0.15)',
                  boxShadow: '0 20px 30px -10px rgba(0, 0, 0, 0.8), 0 0 15px rgba(255, 204, 0, 0.15)',
                  borderRadius: '16px',
                  padding: '12px 14px',
                  width: '180px',
                  zIndex: 50
                }}
                className="animate-in fade-in zoom-in-95 duration-150 flex flex-col gap-2.5"
              >
                {/* 상단 라벨 & 음소거 토글 */}
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[11px] font-bold text-slate-400">볼륨 조절</span>
                  <button
                    onClick={toggleMute}
                    className="text-[11px] font-black text-amber-300 hover:text-white cursor-pointer px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10"
                  >
                    {isMuted ? '음소거 해제' : '음소거'}
                  </button>
                </div>

                {/* 슬라이더 바 (드래그 시 무음, 놓으면 깔끔한 1회 팝) */}
                <div className="flex items-center gap-2.5">
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={handleVolumeChange}
                    onMouseUp={handleVolumeCommit}
                    onTouchEnd={handleVolumeCommit}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-[#ffcc00]"
                  />
                  <span className="text-xs font-black text-[#ffcc00] font-mono min-w-[32px] text-right">
                    {isMuted ? 'OFF' : `${volume}%`}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Fullscreen Toggle */}
          <button
            onClick={toggleFullscreen}
            title={isFullscreen ? "전체화면 종료 (ESC)" : "전체화면 (F11)"}
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            className="hover:opacity-75 transition-opacity active:scale-95"
          >
            <img 
              src={isFullscreen ? "/zoom_out.png" : "/zoom_in.png"} 
              alt="전체화면" 
              style={{ width: '28px', height: '28px', objectFit: 'contain' }}
            />
          </button>

          {/* Logout Button */}
          <button
            onClick={() => {
              sounds.playClick();
              onLogout();
            }}
            title="로그아웃 (첫 화면으로)"
            style={{
              backgroundColor: 'transparent',
              border: 'none',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer'
            }}
            className="hover:opacity-75 transition-opacity active:scale-95"
          >
            <img 
              src="/log_out.png" 
              alt="로그아웃" 
              style={{ width: '28px', height: '28px', objectFit: 'contain', mixBlendMode: 'screen' }}
            />
          </button>
        </div>
      </div>
    </header>
  );
}
