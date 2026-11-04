import React, { useState } from 'react';
import { Key, ArrowRight, CheckCircle2, Tv, Radio, Sparkles, AlertCircle, ExternalLink } from 'lucide-react';
import { chzzkAuth } from '../../services/chzzkAuth';
import { sounds } from '../../utils/soundEffects';

export default function LoginGate({ onLoginSuccess, loginError, clearError }) {
  // 위플랩 / 치즈스케치 방식의 채널 연동 모달 상태
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [channelInput, setChannelInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [channelError, setChannelError] = useState('');
  
  // 개발자 키 고급 설정 모달 토글
  const [showAdvancedKeyModal, setShowAdvancedKeyModal] = useState(false);
  const [clientId, setClientId] = useState(chzzkAuth.getClientId());
  const [clientSecret, setClientSecret] = useState(chzzkAuth.getClientSecret());

  // 로그인 버튼 클릭 시: Client ID가 설정되어 있으면 곧바로 치지직 공식 로그인 화면으로 이동!
  const handleLogin = () => {
    sounds.playPop();
    const clientId = chzzkAuth.getClientId();
    if (clientId) {
      // .env에 등록된 Client ID로 치지직 공식 계정 연동 화면 즉시 호출 (컴퓨터 로그인 계정 원클릭 자동 연동!)
      window.location.href = chzzkAuth.getLoginUrl(clientId);
      return;
    }
    // 키가 설정되지 않은 경우에만 수동 입력창 열기
    setChannelError('');
    setShowChannelModal(true);
  };

  // 치지직 방송 채널 연동 처리
  const handleConnectChannel = async (e) => {
    e?.preventDefault();
    if (!channelInput.trim()) {
      setChannelError('치지직 채널 주소나 채널 ID를 입력해주세요.');
      return;
    }

    sounds.playClick();
    setIsLoading(true);
    setChannelError('');

    try {
      const result = await chzzkAuth.fetchChannelProfile(channelInput.trim());
      setIsLoading(false);

      if (result.success && result.user) {
        sounds.playJackpot();
        setShowChannelModal(false);
        onLoginSuccess(result.user);
      } else {
        sounds.playPop();
        setChannelError(result.error || '채널 정보를 찾을 수 없습니다. 주소를 다시 확인해주세요.');
      }
    } catch (err) {
      setIsLoading(false);
      setChannelError('연동 중 오류가 발생했습니다: ' + err.message);
    }
  };

  // 데모/테스트 모드로 바로 진입
  const handleDemoLogin = (streamerName = '치즈스트리머') => {
    sounds.playJackpot();
    setShowChannelModal(false);
    const demoUser = {
      channelId: 'cheesepot_demo',
      channelName: streamerName,
      channelImageUrl: '',
      isChzzkAuth: true,
      authType: 'demo'
    };
    chzzkAuth.setUser(demoUser);
    onLoginSuccess(demoUser);
  };

  // (선택) 개발자 키 저장 후 OAuth 로그인
  const handleSaveDeveloperKeys = (e) => {
    e.preventDefault();
    sounds.playClick();
    chzzkAuth.setClientId(clientId);
    chzzkAuth.setClientSecret(clientSecret);
    setShowAdvancedKeyModal(false);
    setShowChannelModal(false);
    if (clientId) {
      window.location.href = chzzkAuth.getLoginUrl(clientId);
    }
  };

  return (
    <div className="h-screen w-screen bg-[#080c16] text-white flex flex-col items-center justify-center p-6 relative overflow-hidden select-none font-sans">
      {/* Center Stack matching mockup (Shifted upward) */}
      <div className="relative z-10 flex flex-col items-center text-center -mt-10">
        {/* 1. 상단 큼직한 치즈 일러스트 (클릭 시 데모 빠른 진입) */}
        <div 
          onClick={() => handleDemoLogin('치즈스트리머')}
          className="mb-4 flex items-center justify-center cursor-pointer"
          title="클릭하여 즉시 테스트 모드로 로비 입장"
        >
          <img 
            src="/logo.png" 
            alt="치즈팟 로고" 
            className="max-w-[85vw] h-auto object-contain select-none transform hover:scale-105 active:scale-95 transition-transform duration-200"
            style={{ width: '330px' }}
          />
        </div>

        {/* 2. 시청자와 함께 즐기는 */}
        <p className="text-white text-base sm:text-lg font-bold tracking-tight mb-1 opacity-95">
          시청자와 함께 즐기는
        </p>

        {/* 3. 치즈(노란색) + 팟(흰색) 타이틀 */}
        <h1 
          className="text-5xl sm:text-6xl font-black tracking-tight flex items-center justify-center"
          style={{ marginBottom: '76px' }}
        >
          <span style={{ color: '#ffd000' }}>치즈</span>
          <span className="text-white">팟</span>
        </h1>

        {/* 에러 발생 시 알림 */}
        {loginError && (
          <div className="mb-6 p-2.5 px-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold flex items-center gap-2">
            <span>{loginError}</span>
            <button onClick={clearError} className="text-rose-400 hover:text-white ml-2">✕</button>
          </div>
        )}

        {/* 4. 흰색 테두리 + 투명 배경 치지직으로 로그인 버튼 */}
        <div>
          <button
            onClick={handleLogin}
            style={{
              display: 'inline-flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              padding: '10px 24px',
              backgroundColor: 'transparent',
              border: '1.5px solid #ffffff',
              borderRadius: '14px',
              color: '#ffffff',
              cursor: 'pointer'
            }}
            className="hover:bg-white/10 transition-all transform hover:-translate-y-0.5 active:translate-y-0 shadow-md font-bold text-sm"
          >
            {/* 왼쪽: 치지직 번개 아이콘 */}
            <img 
              src="/chzz_icon.png" 
              alt="치지직" 
              style={{
                width: '24px',
                height: '24px',
                objectFit: 'contain',
                flexShrink: 0,
                display: 'block'
              }}
            />
            {/* 오른쪽: 치지직으로 로그인 텍스트 */}
            <span style={{ color: '#ffffff', fontWeight: 'bold', fontSize: '15px', lineHeight: '1' }}>
              치지직으로 로그인
            </span>
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 위플랩 / 치즈스케치 방식: 스트리머 치지직 채널 연동 모달 */}
      {/* ============================================================== */}
      {showChannelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 animate-fade-in">
          <div className="bg-[#0d1322] border-2 border-[#ffcc00] rounded-3xl p-6 max-w-md w-full shadow-2xl relative text-left">
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">🧀</span>
                <div>
                  <h3 className="text-base font-black text-white">치지직 방송 채널 연동</h3>
                  <span className="text-[10px] text-amber-400 font-bold">위플랩 / 치즈스케치 간편 연동 방식</span>
                </div>
              </div>
              <button
                onClick={() => setShowChannelModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* 안내 문구 */}
            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              스트리머님의 <strong className="text-[#ffcc00]">치지직 방송 채널 링크</strong> 또는 <strong className="text-[#ffcc00]">채널 고유 번호(ID)</strong>를 입력하시면, 실시간 방송 채팅과 후원이 바로 연동됩니다!
            </p>

            {/* 채널 연동 폼 */}
            <form onSubmit={handleConnectChannel} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5 flex items-center justify-between">
                  <span>치지직 채널 링크 또는 ID</span>
                  <span className="text-[10px] text-slate-400 font-normal">chzzk.naver.com/live/xxx</span>
                </label>
                <div className="relative">
                  <input
                    type="text"
                    value={channelInput}
                    onChange={(e) => {
                      setChannelInput(e.target.value);
                      if (channelError) setChannelError('');
                    }}
                    placeholder="예: https://chzzk.naver.com/live/4e89... 또는 ID"
                    autoFocus
                    className="w-full px-3.5 py-3 rounded-xl bg-[#060a14] border border-[#ffcc00]/40 text-[#ffcc00] font-bold text-xs focus:border-[#ffcc00] focus:ring-1 focus:ring-[#ffcc00] focus:outline-none"
                  />
                </div>
              </div>

              {/* 에러 메시지 */}
              {channelError && (
                <div className="p-2.5 rounded-xl bg-red-950/50 border border-red-500/40 text-red-300 text-xs font-bold flex items-center gap-2">
                  <AlertCircle size={14} className="text-red-400 shrink-0" />
                  <span>{channelError}</span>
                </div>
              )}

              {/* 연동 버튼 */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="btn-cheese w-full py-3 rounded-xl text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <span>치지직 채널 확인 중...</span>
                  ) : (
                    <>
                      <Tv size={16} />
                      <span>치지직 방송 연동하기</span>
                    </>
                  )}
                </button>

                {/* 데모/테스트 모드 버튼 */}
                <button
                  type="button"
                  onClick={() => handleDemoLogin('치즈스트리머')}
                  className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-slate-300 hover:text-white transition-all border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles size={14} className="text-amber-400" />
                  <span>방송 전 테스트 데모 모드로 바로 시작</span>
                </button>
              </div>

              {/* 하단 개발자 OAuth 옵션 (선택 사항) */}
              <div className="pt-3 border-t border-white/10 text-center">
                <button
                  type="button"
                  onClick={() => setShowAdvancedKeyModal(!showAdvancedKeyModal)}
                  className="text-[11px] text-slate-500 hover:text-slate-300 underline cursor-pointer"
                >
                  치지직 개발자 센터 공식 OAuth 키로 연결하시겠습니까? (선택)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* 개발자 센터 OAuth 키 직접 연동 서브 모달 (선택 사항) */}
      {/* ============================================================== */}
      {showAdvancedKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-[#121826] border border-white/20 rounded-3xl p-6 max-w-md w-full shadow-2xl relative text-left">
            <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Key size={18} className="text-amber-400" />
                <h3 className="text-base font-black text-white">치지직 개발자 키 직접 연동</h3>
              </div>
              <button
                onClick={() => setShowAdvancedKeyModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 mb-4 leading-relaxed">
              치지직 개발자 센터에서 발급받은 <strong className="text-amber-300">Client ID</strong>와 <strong className="text-amber-300">Client Secret</strong>을 등록합니다.
            </p>

            <form onSubmit={handleSaveDeveloperKeys} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Client ID</label>
                <input
                  type="text"
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="클라이언트 아이디"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080d1a] border border-white/15 text-white text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Client Secret</label>
                <input
                  type="password"
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                  placeholder="클라이언트 시크릿"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#080d1a] border border-white/15 text-white text-xs focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdvancedKeyModal(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-bold text-slate-300 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="btn-cheese flex-1 py-2.5 text-xs font-black cursor-pointer"
                >
                  저장하고 OAuth 로그인
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
