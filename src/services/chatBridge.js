// Universal Chat Bridge (Mock Chat & Future Chzzk WebSocket Hub)

class ChatBridge {
  constructor() {
    this.listeners = new Set();
    this.mockUsers = [
      '치즈냥이', '김스트리머', '민초파', '치킨러버', '코딩하는팬더',
      '잠만보', '새벽시청자', '도네천사', '트수출신치수', '채팅봇99'
    ];
  }

  // Subscribe to all incoming chat messages
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  // Emit a chat message
  emitMessage(nickname, message, isDonation = false, donationAmount = 0) {
    const chatEvent = {
      id: Date.now() + Math.random().toString(36).substr(2, 9),
      nickname: nickname.trim() || '익명시청자',
      message: message.trim(),
      isDonation,
      donationAmount,
      timestamp: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      badge: isDonation ? '🧀 후원' : '시청자'
    };

    this.listeners.forEach(cb => {
      try {
        cb(chatEvent);
      } catch (err) {
        console.error('Error in chat listener:', err);
      }
    });

    return chatEvent;
  }

  // Helper for random mock viewer chat
  simulateRandomViewer(message, isDonation = false, donationAmount = 0) {
    const randomUser = this.mockUsers[Math.floor(Math.random() * this.mockUsers.length)];
    return this.emitMessage(randomUser, message, isDonation, donationAmount);
  }
}

export const chatBridge = new ChatBridge();
