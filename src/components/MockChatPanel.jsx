import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  MessageSquare, 
  Bot, 
  Sparkles, 
  Zap, 
  ChevronRight, 
  ChevronLeft,
  Flame
} from 'lucide-react';
import { chatBridge } from '../services/chatBridge';
import { sounds } from '../utils/soundEffects';

export default function MockChatPanel({ activeTab, currentQuizWord }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [nickname, setNickname] = useState('시청자1');
  const [inputMsg, setInputMsg] = useState('');
  const messagesEndRef = useRef(null);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Subscribe to chat bridge
  useEffect(() => {
    const unsubscribe = chatBridge.subscribe((newMsg) => {
      setMessages(prev => [...prev.slice(-40), newMsg]); // Keep last 40 msgs

      // Route message to quiz or roulette handlers if available
      if (window.__checkQuizAnswer) {
        window.__checkQuizAnswer(newMsg);
      }
      if (window.__handleRouletteChat) {
        window.__handleRouletteChat(newMsg);
      }
    });

    // Send initial greeting message
    chatBridge.emitMessage('시스템 봇', '치지직 방송 스튜디오에 오신 것을 환영합니다! 아래 채팅창이나 퀵 시뮬레이션 버튼으로 테스트해보세요.');

    return unsubscribe;
  }, []);

  const handleSend = (e) => {
    e?.preventDefault();
    if (!inputMsg.trim()) return;
    sounds.playClick();
    chatBridge.emitMessage(nickname, inputMsg);
    setInputMsg('');
  };

  // Quick action: Simulate viewers voting in rush! (!투표 [번호])

  // TicTacToe quick vote action
  const simulateTicTacToeVote = (coord) => {
    sounds.playClick();
    const randomUser = `틱택러_${Math.floor(Math.random() * 900) + 100}`;
    chatBridge.emitMessage(randomUser, `!투표 ${coord}`);
  };

  const simulateTicTacToeStorm = () => {
    sounds.playPop();
    const testCoords = ['B2', 'B2', 'B2', 'A1', 'C3'];
    testCoords.forEach((coord, idx) => {
      setTimeout(() => {
        const uniqueUser = `시청자${Math.floor(Math.random() * 9000) + 1000}`;
        chatBridge.emitMessage(uniqueUser, `!투표 ${coord}`);
      }, idx * 150);
    });
  };

  // Gomoku quick vote action
  const simulateGomokuVote = (coord) => {
    sounds.playClick();
    const randomUser = `시청자_${Math.floor(Math.random() * 900) + 100}`;
    chatBridge.emitMessage(randomUser, `!투표 ${coord}`);
  };

  const simulateGomokuStorm = () => {
    sounds.playPop();
    const testCoords = ['H8', 'H8', 'H8', 'G7', 'H7', 'G8'];
    testCoords.forEach((coord, idx) => {
      setTimeout(() => {
        const uniqueUser = `오목단_${Math.floor(Math.random() * 9000) + 1000}`;
        chatBridge.emitMessage(uniqueUser, `!투표 ${coord}`);
      }, idx * 180);
    });
  };
  const simulateRushVoting = () => {
    sounds.playPop();
    const baseNames = ['김치즈', '감자칩', '치킨매니아', '코딩초보', '새벽러', '행복한치수', '익명시청자', '팬클럽회장'];
    baseNames.forEach((base, idx) => {
      setTimeout(() => {
        const uniqueUser = `${base}_${Math.floor(Math.random() * 900) + 100}`;
        const randomVote = Math.floor(Math.random() * 3) + 1;
        chatBridge.emitMessage(uniqueUser, `!투표 ${randomVote}`);
      }, idx * 220);
    });
  };

  // Quick action: Simulate vote for specific number
  const simulateQuickVote = (num) => {
    sounds.playClick();
    const randomUser = `시청자_${Math.floor(Math.random() * 900) + 100}`;
    chatBridge.emitMessage(randomUser, `!투표 ${num}`);
  };

  // Quick action: Simulate Cheese Donation Vote (amount + candidate number)
  const simulateCheeseDonationVote = (cheese, candidateNum) => {
    sounds.playJackpot();
    const mockDonors = ['큰손치수', '치즈부자', '열혈팬', '치킨단장', '국밥매니아'];
    const randomDonor = mockDonors[Math.floor(Math.random() * mockDonors.length)];
    chatBridge.emitMessage(randomDonor, `${candidateNum}`, true, cheese);
  };

  // Quick action: Simulate correct answer in quiz
  const simulateCorrectAnswer = () => {
    if (!currentQuizWord) return;
    sounds.playPop();
    const mockUsers = ['눈치빠른치수', '정답폭격기', '그림천재'];
    const luckyUser = mockUsers[Math.floor(Math.random() * mockUsers.length)];
    chatBridge.emitMessage(luckyUser, `${currentQuizWord}`);
  };

  // Quick action: Simulate adding roulette item
  const simulateAddItem = () => {
    sounds.playPop();
    const items = ['햄버거 🍔', '족발 🍖', '떡볶이 🥘', '초밥 🍣', '마라탕 🍲', '돈까스 🍱', '삼겹살 🥓'];
    const picked = items[Math.floor(Math.random() * items.length)];
    const randomUser = `시청자_${Math.floor(Math.random() * 900) + 100}`;
    chatBridge.emitMessage(randomUser, `!투표 ${picked}`);
  };

  return (
    <aside
      className={`fixed right-4 bottom-4 top-20 z-40 transition-all duration-300 flex ${
        isOpen ? 'w-80' : 'w-10'
      }`}
    >
      {/* Toggle Button */}
      <button
        onClick={() => {
          setIsOpen(!isOpen);
          sounds.playClick();
        }}
        className="self-center -ml-4 w-9 h-9 rounded-full bg-[#ffcc00] text-[#0a0e1a] font-black flex items-center justify-center shadow-xl shadow-amber-500/20 hover:scale-110 active:scale-95 transition-all z-50 cursor-pointer border-2 border-[#0a0e1a]"
        title={isOpen ? "채팅 패널 접기" : "가상 채팅 패널 열기"}
      >
        {isOpen ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>

      {/* Main Panel Body */}
      {isOpen && (
        <div className="glass-panel flex-1 flex flex-col overflow-hidden border-2 border-[#ffcc00]/40 shadow-2xl bg-[#080c16]/95 backdrop-blur-xl rounded-2xl">
          {/* Header */}
          <div className="p-3 bg-[#0d1322] border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare size={16} className="text-[#ffcc00]" />
              <h3 className="text-sm font-black text-white">가상 시청자 채팅창</h3>
            </div>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-amber-500/20 text-[#ffcc00] font-black border border-[#ffcc00]/30">
              테스트 모드
            </span>
          </div>

          {/* Quick Simulation Action Buttons */}
          <div className="p-2.5 bg-slate-900/50 border-b border-white/5 flex flex-col gap-1.5">
            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Zap size={12} className="text-amber-400" />
              <span>원클릭 시뮬레이터:</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {activeTab === 'quiz' ? (
                <button
                  onClick={simulateCorrectAnswer}
                  className="px-2 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold hover:bg-emerald-500/30 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Sparkles size={13} />
                  <span>정답 맞히기</span>
                </button>
              ) : activeTab === 'vote' ? (
                <>
                  <div className="col-span-2 text-[10px] text-amber-300 font-bold flex items-center gap-1">
                    <span>🧀 치즈 후원 투표 시뮬레이션:</span>
                  </div>
                  <div className="col-span-2 grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => simulateCheeseDonationVote(2000, 1)}
                      className="px-2 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-black hover:bg-amber-500/30 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>🧀 2천치즈 ➔ 1번</span>
                    </button>
                    <button
                      onClick={() => simulateCheeseDonationVote(4000, 1)}
                      className="px-2 py-1.5 rounded-lg bg-amber-500/25 border border-amber-500/50 text-[#ffcc00] text-[11px] font-black hover:bg-amber-500/35 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>🧀 4천치즈 ➔ 1번 (+2표)</span>
                    </button>
                    <button
                      onClick={() => simulateCheeseDonationVote(6000, 2)}
                      className="px-2 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-black hover:bg-amber-500/30 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>🧀 6천치즈 ➔ 2번 (+3표)</span>
                    </button>
                    <button
                      onClick={() => simulateCheeseDonationVote(10000, 3)}
                      className="px-2 py-1.5 rounded-lg bg-amber-500/30 border border-[#ffcc00] text-amber-200 text-[11px] font-black hover:bg-amber-500/40 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>🧀 1만치즈 ➔ 3번 (+5표)</span>
                    </button>
                  </div>
                  <div className="col-span-2 grid grid-cols-3 gap-1 pt-1 border-t border-white/5">
                    <button
                      onClick={() => simulateQuickVote(1)}
                      className="px-1.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      채팅 1번
                    </button>
                    <button
                      onClick={() => simulateQuickVote(2)}
                      className="px-1.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      채팅 2번
                    </button>
                    <button
                      onClick={() => simulateQuickVote(3)}
                      className="px-1.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      채팅 3번
                    </button>
                  </div>
                </>
              ) : activeTab === 'tictactoe' ? (
                <>
                  <div className="col-span-2 text-[10px] text-cyan-300 font-bold flex items-center gap-1">
                    <span>⚔️ 틱택토 시뮬레이션 (!투표 B2 / 5):</span>
                  </div>
                  <button
                    onClick={simulateTicTacToeStorm}
                    className="col-span-2 px-2 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-xs font-black hover:bg-cyan-500/30 flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Flame size={14} className="text-cyan-400" />
                    <span>⚡ 실시간 틱택토 투표 폭풍 (B2, A1 등)</span>
                  </button>

                  <div className="col-span-2 grid grid-cols-4 gap-1">
                    {['B2', 'A1', 'C3', '5'].map((c) => (
                      <button
                        key={c}
                        onClick={() => simulateTicTacToeVote(c)}
                        className="px-1.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-amber-300 border border-white/10 cursor-pointer font-mono"
                        title={`${c} 좌표에 투표`}
                      >
                        !투표 {c}
                      </button>
                    ))}
                  </div>
                </>
              ) : activeTab === 'gomoku' ? (
                <>
                  <div className="col-span-2 text-[10px] text-amber-300 font-bold flex items-center justify-between">
                    <span>⚫⚪ 오목 시청자 투표 (!투표 [좌표]):</span>
                    <span className="text-[9px] text-slate-400">턴당 1인 1표</span>
                  </div>

                  <button
                    onClick={simulateGomokuStorm}
                    className="col-span-2 px-2 py-2 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-xs font-black hover:bg-cyan-500/30 flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Flame size={14} className="text-cyan-400" />
                    <span>⚡ 실시간 6인 오목 투표 폭풍 (H8, G7 등)</span>
                  </button>

                  <div className="col-span-2 grid grid-cols-4 gap-1">
                    {['H8', 'G7', 'H7', 'G8'].map((c) => (
                      <button
                        key={c}
                        onClick={() => simulateGomokuVote(c)}
                        className="px-1.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-amber-300 border border-white/10 cursor-pointer font-mono"
                        title={`${c} 좌표에 투표`}
                      >
                        !투표 {c}
                      </button>
                    ))}
                  </div>
                </>
              ) :  activeTab === 'viewer_roulette' ? (
                <>
                  <div className="col-span-2 text-[10px] text-amber-300 font-bold flex items-center gap-1">
                    <span>🎡 시청자 룰렛 시뮬레이션 (!투표 [항목명]):</span>
                  </div>
                  <button
                    onClick={simulateAddItem}
                    className="col-span-2 px-2 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-200 text-xs font-black hover:bg-amber-500/30 flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Sparkles size={14} className="text-[#ffcc00]" />
                    <span>시청자 항목 즉시 추가 (!투표 [메뉴])</span>
                  </button>
                  <div className="col-span-2 grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => {
                        sounds.playPop();
                        chatBridge.emitMessage('치킨단장', '!투표 치킨 🍗');
                      }}
                      className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      !투표 치킨
                    </button>
                    <button
                      onClick={() => {
                        sounds.playPop();
                        chatBridge.emitMessage('피자왕', '!투표 피자 🍕');
                      }}
                      className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      !투표 피자
                    </button>
                    <button
                      onClick={() => {
                        sounds.playPop();
                        chatBridge.emitMessage('분식러', '!투표 떡볶이 🥘');
                      }}
                      className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      !투표 떡볶이
                    </button>
                    <button
                      onClick={() => {
                        sounds.playPop();
                        chatBridge.emitMessage('면사랑', '!투표 라면 🍜');
                      }}
                      className="px-2 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-slate-300 border border-white/10 cursor-pointer"
                    >
                      !투표 라면
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="col-span-2 text-[10px] text-amber-300 font-bold flex items-center gap-1">
                    <span>🗳️ 투표 룰렛 시뮬레이션 (1, 2, 3번 투표):</span>
                  </div>
                  <button
                    onClick={simulateRushVoting}
                    className="col-span-2 px-2 py-2 rounded-xl bg-purple-500/20 border border-purple-500/40 text-purple-200 text-xs font-black hover:bg-purple-500/30 flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Flame size={14} className="text-amber-400" />
                    <span>⚡ 8명 실시간 폭풍 투표 (룰렛 면적 급상승)</span>
                  </button>
                  <div className="col-span-2 grid grid-cols-3 gap-1">
                    <button
                      onClick={() => simulateQuickVote(1)}
                      className="px-1.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-amber-300 border border-white/10 cursor-pointer"
                      title="1번에 !투표 1 전송"
                    >
                      !투표 1
                    </button>
                    <button
                      onClick={() => simulateQuickVote(2)}
                      className="px-1.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-amber-300 border border-white/10 cursor-pointer"
                      title="2번에 !투표 2 전송"
                    >
                      !투표 2
                    </button>
                    <button
                      onClick={() => simulateQuickVote(3)}
                      className="px-1.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-bold text-amber-300 border border-white/10 cursor-pointer"
                      title="3번에 !투표 3 전송"
                    >
                      !투표 3
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Message List */}
          <div className="flex-1 p-3 overflow-y-auto flex flex-col gap-2 text-xs">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`p-2 rounded-xl border ${
                  m.isDonation
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                    : 'bg-slate-900/60 border-white/5 text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-[#ffcc00]">{m.nickname}</span>
                  <span className="text-[10px] text-slate-500">{m.timestamp}</span>
                </div>
                <div className="text-[13px] break-words">{m.message}</div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Chat Input Box */}
          <form onSubmit={handleSend} className="p-2.5 bg-slate-900/90 border-t border-white/10 flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder="닉네임"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                className="w-20 bg-slate-800 border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-[#ffcc00]"
              />
              <input
                type="text"
                placeholder={activeTab === 'quiz' ? '정답 입력 또는 채팅...' : '1, 2 투표 또는 !항목 [이름]...'}
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                className="flex-1 bg-slate-800 border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-[#ffcc00]"
              />
              <button
                type="submit"
                className="p-1.5 rounded-lg bg-[#ffcc00] text-[#0a0e1a] font-black hover:bg-amber-300 transition-colors"
                title="채팅 전송"
              >
                <Send size={14} />
              </button>
            </div>
          </form>
        </div>
      )}
    </aside>
  );
}
