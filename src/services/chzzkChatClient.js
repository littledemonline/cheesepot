import { chatBridge } from './chatBridge';

/**
 * ChzzkChatClient
 * 치지직 실시간 라이브 채팅 WebSocket 클라이언트
 * 공식 네이버 치지직 채팅 서버(kr-ss1.chat.naver.com)와 연결하여 시청자 채팅을 수신하고 chatBridge로 중계합니다.
 */
class ChzzkChatClient {
  constructor() {
    this.ws = null;
    this.pingTimer = null;
    this.reconnectTimer = null;
    this.status = 'disconnected'; // 'disconnected' | 'connecting' | 'connected' | 'error'
    this.statusListeners = new Set();
    this.currentChatChannelId = null;
    this.currentChannelName = '';
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.isManualDisconnect = false;
  }

  // 상태 변화 구독
  onStatusChange(callback) {
    this.statusListeners.add(callback);
    callback(this.status, {
      chatChannelId: this.currentChatChannelId,
      channelName: this.currentChannelName,
      attempts: this.reconnectAttempts
    });
    return () => this.statusListeners.delete(callback);
  }

  _setStatus(newStatus, extra = {}) {
    this.status = newStatus;
    const info = {
      chatChannelId: this.currentChatChannelId,
      channelName: this.currentChannelName,
      attempts: this.reconnectAttempts,
      ...extra
    };
    this.statusListeners.forEach(cb => {
      try {
        cb(newStatus, info);
      } catch (err) {
        console.error('Error in status listener:', err);
      }
    });
  }

  /**
   * 치지직 채팅 서버 연결
   * @param {string} chatChannelId - 치지직 채팅 채널 ID (예: N2oHuY)
   * @param {string} channelName - 스트리머/채널 닉네임 (표시용)
   */
  async connect(chatChannelId, channelName = '') {
    if (!chatChannelId) {
      console.error('[ChzzkChat] chatChannelId is required');
      this._setStatus('error', { error: '채팅 채널 ID가 없습니다.' });
      return false;
    }

    // 이미 같은 채팅방에 정상 연결 중이거나 연결 시도 중이면 중복 연결 방지
    if (
      this.currentChatChannelId === chatChannelId &&
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return true;
    }

    this.isManualDisconnect = false;
    this.currentChatChannelId = chatChannelId;
    this.currentChannelName = channelName;
    this.disconnect(false); // 기존 연결 정리 (수동 종료 플래그는 유지 안함)

    this._setStatus('connecting');

    try {
      // 1. 프록시를 통해 채팅 토큰 발급 (CORS 방지)
      const tokenResp = await fetch(`/api/chzzk/chat-access-token?chatChannelId=${encodeURIComponent(chatChannelId)}`);
      const tokenData = await tokenResp.json();

      if (!tokenData.success || !tokenData.content?.accessToken) {
        throw new Error(tokenData.error || '치지직 채팅 토큰을 발급받지 못했습니다.');
      }

      const { accessToken, extraToken } = tokenData.content;

      // 2. 웹소켓 서버 접속 (기본 1번 서버, 백업 2번 서버)
      const wsUrl = 'wss://kr-ss1.chat.naver.com/chat';
      console.log(`[ChzzkChat] Connecting to ${wsUrl} for channel: ${channelName || chatChannelId}`);
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('[ChzzkChat] WebSocket connected, sending handshake packet...');
        
        // 치지직 핸드셰이크 패킷 (cmd: 100)
        const connectPacket = {
          ver: '3',
          cmd: 100,
          svcid: 'game',
          cid: chatChannelId,
          bdy: {
            uid: extraToken?.realUid || null,
            devType: 2001,
            accTkn: accessToken,
            auth: 'READ',
            libVer: '4.9.3',
            osVer: 'Windows/10',
            devName: 'CheesePot Studio',
            locale: 'ko',
            timezone: 'Asia/Seoul'
          },
          tid: 1
        };

        this.ws.send(JSON.stringify(connectPacket));
        this._startPing();
      };

      this.ws.onmessage = (event) => {
        try {
          const packet = JSON.parse(event.data);
          this._handlePacket(packet);
        } catch (err) {
          console.error('[ChzzkChat] Failed to parse packet:', err, event.data);
        }
      };

      this.ws.onerror = (err) => {
        console.error('[ChzzkChat] WebSocket error:', err);
        this._setStatus('error', { error: '치지직 채팅 웹소켓 오류' });
      };

      this.ws.onclose = (event) => {
        console.log(`[ChzzkChat] WebSocket closed (code: ${event.code}, reason: ${event.reason})`);
        this._stopPing();

        if (!this.isManualDisconnect) {
          this._handleReconnect();
        } else {
          this._setStatus('disconnected');
        }
      };

      return true;
    } catch (err) {
      console.error('[ChzzkChat] Connection error:', err);
      this._setStatus('error', { error: err.message });
      if (!this.isManualDisconnect) {
        this._handleReconnect();
      }
      return false;
    }
  }

  // 패킷 처리
  _handlePacket(packet) {
    const { cmd, bdy } = packet;

    // 서버 PONG 응답 (cmd: 10000) 제외하고 모든 패킷 디버그 로깅
    if (cmd !== 10000) {
      console.log(`[ChzzkChat] Packet cmd=${cmd}`, packet);
    }

    // 핸드셰이크 완료 승인 (cmd: 10100)
    if (cmd === 10100) {
      console.log(`[ChzzkChat] Handshake successful! sid: ${bdy?.sid}`);
      this.reconnectAttempts = 0;
      this._setStatus('connected', { sid: bdy?.sid });

      // 최근 채팅 요청 (cmd: 5101) 전송 -> 연결 활성화 및 최근 채팅 수신 확인
      if (this.ws && this.ws.readyState === WebSocket.OPEN && bdy?.sid) {
        this.ws.send(JSON.stringify({
          ver: '2',
          cmd: 5101,
          svcid: 'game',
          cid: this.currentChatChannelId,
          sid: bdy.sid,
          bdy: { recentMessageCount: 10 },
          tid: 2
        }));
      }
      return;
    }

    // 서버 PONG 응답 (cmd: 10000)
    if (cmd === 10000) {
      return;
    }

    // 일반 채팅 및 후원 메시지 (cmd: 93101 또는 93102)
    if (cmd === 93101 || cmd === 93102) {
      if (!Array.isArray(bdy)) return;

      bdy.forEach(item => {
        let nickname = '치지직시청자';
        let isDonation = false;
        let donationAmount = 0;

        // 닉네임 파싱
        try {
          if (item.profile) {
            const profile = typeof item.profile === 'string' ? JSON.parse(item.profile) : item.profile;
            nickname = profile.nickname || nickname;
          }
        } catch {}

        // 치즈 후원(도네이션) 파싱
        try {
          if (item.extras) {
            const extras = typeof item.extras === 'string' ? JSON.parse(item.extras) : item.extras;
            if (extras.payAmount || extras.cheeseAmount) {
              isDonation = true;
              donationAmount = extras.payAmount || extras.cheeseAmount || 0;
            }
          }
        } catch {}

        const msgText = item.msg || '';
        console.log(`[ChzzkChat] Recv (${cmd}): ${nickname}: ${msgText}`);

        // chatBridge로 전달 -> 모든 미니게임(틱택토, 오목, 룰렛 등)에 실시간 반영!
        chatBridge.emitMessage(nickname, msgText, isDonation, donationAmount);
      });
    }
  }

  // 20초마다 Ping 유지 패킷 전송
  _startPing() {
    this._stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ ver: '3', cmd: 0 }));
      }
    }, 20000);
  }

  _stopPing() {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  // 연결 종료
  disconnect(manual = true) {
    this.isManualDisconnect = manual;
    this._stopPing();
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      const oldWs = this.ws;
      this.ws = null;
      // 이전 소켓이 닫히며 onclose -> 무한 재연결 루프를 유발하지 않도록 핸들러 제거
      oldWs.onopen = null;
      oldWs.onmessage = null;
      oldWs.onerror = null;
      oldWs.onclose = null;
      try {
        if (oldWs.readyState === WebSocket.OPEN || oldWs.readyState === WebSocket.CONNECTING) {
          oldWs.close();
        }
      } catch {}
    }
    if (manual) {
      this._setStatus('disconnected');
    }
  }

  // 자동 재연결 시도
  _handleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.warn('[ChzzkChat] Max reconnect attempts reached');
      this._setStatus('error', { error: '채팅 서버 재연결 횟수를 초과했습니다.' });
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(3000 * this.reconnectAttempts, 15000);
    this._setStatus('reconnecting', { attempts: this.reconnectAttempts, delay });

    this.reconnectTimer = setTimeout(() => {
      if (!this.isManualDisconnect && this.currentChatChannelId) {
        console.log(`[ChzzkChat] Reconnecting... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        this.connect(this.currentChatChannelId, this.currentChannelName);
      }
    }, delay);
  }
}

export const chzzkChatClient = new ChzzkChatClient();
