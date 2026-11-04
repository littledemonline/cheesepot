import React, { useState } from 'react';
import { sounds } from '../../utils/soundEffects';

export default function Lobby({ onSelectFeature, userProfile }) {
  const [toastMessage, setToastMessage] = useState('');

  const showComingSoon = (gameName) => {
    sounds.playPop();
    setToastMessage(`${gameName} 게임은 곧 오픈 예정입니다! 🧀`);
    setTimeout(() => {
      setToastMessage('');
    }, 2200);
  };

  return (
    <div className="flex-1 w-full h-full flex flex-col items-center justify-center p-6 relative overflow-hidden select-none font-sans bg-[#080c16]">
      {/* Toast Notification for coming soon games */}
      {toastMessage && (
        <div className="fixed top-20 z-50 px-6 py-3 rounded-2xl bg-amber-500/20 border-2 border-[#ffcc00] text-[#ffcc00] font-black text-sm shadow-2xl backdrop-blur-md animate-bounce">
          {toastMessage}
        </div>
      )}

      {/* Center Background Watermark (50% Opacity + Soft Blur as requested) */}
      <div 
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
          opacity: 0.55,
          filter: 'blur(0.5px)',
          zIndex: 0
        }}
      >
        <img 
          src="/logo.png" 
          alt="Cheese Watermark" 
          style={{
            width: '260px',
            height: 'auto',
            objectFit: 'contain'
          }}
        />
        <span 
          style={{
            color: '#ffffff',
            fontWeight: '900',
            fontSize: '26px',
            letterSpacing: '0.25em',
            marginTop: '14px',
            textTransform: 'uppercase',
            opacity: 0.8
          }}
        >
          CHEESE POT
        </span>
      </div>

      {/* Main 2-Column Panels: Left (투표 & 룰렛) and Right (미니게임) with wide gap to reveal center watermark */}
      <div 
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'row',
          justifyContent: 'center',
          alignItems: 'stretch',
          gap: '240px',
          width: '100%',
          maxWidth: '1600px',
          margin: 'auto 0',
          padding: '0 32px'
        }}
      >
        
        {/* ================= LEFT PANEL: 투표 & 룰렛 ================= */}
        <div 
          style={{
            flex: '1 1 0px',
            maxWidth: '620px',
            border: '4px solid #ffcc00',
            borderRadius: '32px',
            backgroundColor: '#0a0e1a',
            padding: '48px 40px'
          }}
          className="flex flex-col shadow-2xl shadow-black/80"
        >
          {/* Panel Header (여백을 52px로 대폭 늘려 첫 버튼과 충분한 거리 확보) */}
          <h2 
            style={{
              fontSize: '32px',
              fontWeight: '900',
              color: '#ffffff',
              textAlign: 'center',
              marginBottom: '52px',
              letterSpacing: '-0.02em'
            }}
          >
            투표 & 룰렛
          </h2>

          {/* Buttons List */}
          <div 
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '32px'
            }}
            className="flex-1 justify-between"
          >
            {/* Button 1: 시청자 투표 (vote.png) */}
            <button
              onClick={() => {
                sounds.playClick();
                onSelectFeature('vote');
              }}
              style={{
                border: '3px solid #ffcc00',
                borderRadius: '24px',
                backgroundColor: '#0d1222',
                padding: '22px 28px'
              }}
              className="w-full flex items-center gap-6 hover:bg-[#161f38] hover:shadow-2xl hover:shadow-amber-500/25 transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer group shadow-lg"
            >
              <div className="w-12 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
                <img 
                  src="/vote.png" 
                  alt="투표" 
                  style={{ width: '40px', height: '40px', objectFit: 'contain' }}
                />
              </div>
              <span className="text-white group-hover:text-[#ffcc00] transition-colors duration-200 font-black text-2xl sm:text-3xl tracking-tight flex-1 text-center pr-10">
                시청자 투표
              </span>
            </button>

            {/* Button 2: 시청자 룰렛 (roulette.png) */}
            <button
              onClick={() => {
                sounds.playClick();
                onSelectFeature('viewer_roulette');
              }}
              style={{
                border: '3px solid #ffcc00',
                borderRadius: '24px',
                backgroundColor: '#0d1222',
                padding: '22px 28px'
              }}
              className="w-full flex items-center gap-6 hover:bg-[#161f38] hover:shadow-2xl hover:shadow-amber-500/25 transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer group shadow-lg"
            >
              <div className="w-12 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
                <img 
                  src="/roulette.png" 
                  alt="시청자 룰렛" 
                  style={{ width: '40px', height: '40px', objectFit: 'contain' }}
                />
              </div>
              <span className="text-white group-hover:text-[#ffcc00] transition-colors duration-200 font-black text-2xl sm:text-3xl tracking-tight flex-1 text-center pr-10">
                시청자 룰렛
              </span>
            </button>

            {/* Button 3: 투표 룰렛 (roulette.png) */}
            <button
              onClick={() => {
                sounds.playClick();
                onSelectFeature('vote_roulette');
              }}
              style={{
                border: '3px solid #ffcc00',
                borderRadius: '24px',
                backgroundColor: '#0d1222',
                padding: '22px 28px'
              }}
              className="w-full flex items-center gap-6 hover:bg-[#161f38] hover:shadow-2xl hover:shadow-amber-500/25 transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer group shadow-lg"
            >
              <div className="w-12 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
                <img 
                  src="/roulette.png" 
                  alt="투표 룰렛" 
                  style={{ width: '40px', height: '40px', objectFit: 'contain' }}
                />
              </div>
              <span className="text-white group-hover:text-[#ffcc00] transition-colors duration-200 font-black text-2xl sm:text-3xl tracking-tight flex-1 text-center pr-10">
                투표 룰렛
              </span>
            </button>
          </div>
        </div>


        {/* ================= RIGHT PANEL: 미니게임 ================= */}
        <div 
          style={{
            flex: '1 1 0px',
            maxWidth: '620px',
            border: '4px solid #ffcc00',
            borderRadius: '32px',
            backgroundColor: '#0a0e1a',
            padding: '48px 40px'
          }}
          className="flex flex-col shadow-2xl shadow-black/80"
        >
          {/* Panel Header (여백을 52px로 대폭 늘려 첫 버튼과 충분한 거리 확보) */}
          <h2 
            style={{
              fontSize: '32px',
              fontWeight: '900',
              color: '#ffffff',
              textAlign: 'center',
              marginBottom: '52px',
              letterSpacing: '-0.02em'
            }}
          >
            미니게임
          </h2>

          {/* Buttons List */}
          <div 
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '32px'
            }}
            className="flex-1 justify-between"
          >
            {/* Button 1: 그림퀴즈 (paint.png) */}
            <button
              onClick={() => {
                sounds.playClick();
                onSelectFeature('quiz');
              }}
              style={{
                border: '3px solid #ffcc00',
                borderRadius: '24px',
                backgroundColor: '#0d1222',
                padding: '22px 28px'
              }}
              className="w-full flex items-center gap-6 hover:bg-[#161f38] hover:shadow-2xl hover:shadow-amber-500/25 transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer group shadow-lg"
            >
              <div className="w-12 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
                <img 
                  src="/paint.png" 
                  alt="그림퀴즈" 
                  style={{ width: '40px', height: '40px', objectFit: 'contain' }}
                />
              </div>
              <span className="text-white group-hover:text-[#ffcc00] transition-colors duration-200 font-black text-2xl sm:text-3xl tracking-tight flex-1 text-center pr-10">
                그림퀴즈
              </span>
            </button>

            {/* Button 2: 오목 (Gomoku.png) */}
            <button
              onClick={() => {
                sounds.playClick();
                onSelectFeature('gomoku');
              }}
              style={{
                border: '3px solid #ffcc00',
                borderRadius: '24px',
                backgroundColor: '#0d1222',
                padding: '22px 28px'
              }}
              className="w-full flex items-center gap-6 hover:bg-[#161f38] hover:shadow-2xl hover:shadow-amber-500/25 transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer group shadow-lg"
            >
              <div className="w-12 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
                <img 
                  src="/Gomoku.png" 
                  alt="오목" 
                  style={{ width: '40px', height: '40px', objectFit: 'contain' }}
                />
              </div>
              <span className="text-white group-hover:text-[#ffcc00] transition-colors duration-200 font-black text-2xl sm:text-3xl tracking-tight flex-1 text-center pr-10">
                오목
              </span>
            </button>

            {/* Button 3: 틱택토 (Tic_Tac_Toe.png) */}
            <button
              onClick={() => {
                sounds.playClick();
                onSelectFeature('tictactoe');
              }}
              style={{
                border: '3px solid #ffcc00',
                borderRadius: '24px',
                backgroundColor: '#0d1222',
                padding: '22px 28px'
              }}
              className="w-full flex items-center gap-6 hover:bg-[#161f38] hover:shadow-2xl hover:shadow-amber-500/25 transition-all duration-200 transform hover:-translate-y-1 active:translate-y-0 cursor-pointer group shadow-lg"
            >
              <div className="w-12 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-110">
                <img 
                  src="/Tic_Tac_Toe.png" 
                  alt="틱택토" 
                  style={{ width: '40px', height: '40px', objectFit: 'contain' }}
                />
              </div>
              <span className="text-white group-hover:text-[#ffcc00] transition-colors duration-200 font-black text-2xl sm:text-3xl tracking-tight flex-1 text-center pr-10">
                틱택토
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
