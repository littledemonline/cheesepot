/**
 * 치즈팟 (CheesePot) - 치지직 OAuth 연동 & 프로필 서비스
 */

const STORAGE_KEY_CLIENT_ID = 'cheesepot_chzzk_client_id';
const STORAGE_KEY_CLIENT_SECRET = 'cheesepot_chzzk_client_secret';
const STORAGE_KEY_USER = 'cheesepot_user';

export const chzzkAuth = {
  getClientId() {
    return localStorage.getItem(STORAGE_KEY_CLIENT_ID) || import.meta.env.VITE_CHZZK_CLIENT_ID || '';
  },

  setClientId(clientId) {
    if (clientId) {
      localStorage.setItem(STORAGE_KEY_CLIENT_ID, clientId.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY_CLIENT_ID);
    }
  },

  getClientSecret() {
    return localStorage.getItem(STORAGE_KEY_CLIENT_SECRET) || '';
  },

  setClientSecret(secret) {
    if (secret) {
      localStorage.setItem(STORAGE_KEY_CLIENT_SECRET, secret.trim());
    } else {
      localStorage.removeItem(STORAGE_KEY_CLIENT_SECRET);
    }
  },

  getUser() {
    try {
      const data = localStorage.getItem(STORAGE_KEY_USER);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  setUser(user) {
    if (user) {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEY_USER);
    }
  },

  logout() {
    localStorage.removeItem(STORAGE_KEY_USER);
  },

  /**
   * 치지직 공식 계정 연동 URL 생성
   * https://chzzk.naver.com/account-interlock?clientId={clientId}&redirectUri={redirectUri}&state={state}
   */
  getLoginUrl(clientId, redirectUri = window.location.origin + '/') {
    const state = Math.random().toString(36).substring(2, 15);
    sessionStorage.setItem('chzzk_oauth_state', state);
    return `https://chzzk.naver.com/account-interlock?clientId=${encodeURIComponent(clientId)}&redirectUri=${encodeURIComponent(redirectUri)}&state=${encodeURIComponent(state)}`;
  },

  /**
   * 치지직 인증 code로 토큰 발급 및 실제 스트리머 닉네임/프로필 사진 가져오기
   */
  async exchangeCodeForProfile(code, state) {
    const clientId = this.getClientId();
    const clientSecret = this.getClientSecret();

    try {
      const resp = await fetch('/api/chzzk/oauth-callback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          state,
          clientId,
          clientSecret
        })
      });

      const data = await resp.json();

      if (data.success && data.content) {
        const user = {
          channelId: data.content.channelId,
          channelName: data.content.channelName, // 실제 치지직 닉네임!
          channelImageUrl: data.content.channelImageUrl, // 실제 치지직 프로필 사진!
          accessToken: data.content.accessToken,
          isChzzkAuth: true,
          loggedAt: new Date().toISOString()
        };
        this.setUser(user);
        return { success: true, user };
      } else {
        return { 
          success: false, 
          error: data.error || '치지직 연동에 실패했습니다.',
          details: data 
        };
      }
    } catch (err) {
      return { success: false, error: err.message };
    }
  },

  /**
   * 위플랩/치즈스케치 방식: 스트리머 채널 주소나 ID로 치지직 계정 즉시 연동 (개발자 키 불필요)
   */
  async fetchChannelProfile(channelInput) {
    try {
      const resp = await fetch('/api/chzzk/channel-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channelId: channelInput })
      });

      const data = await resp.json();

      if (data.success && data.content) {
        const user = {
          channelId: data.content.channelId,
          channelName: data.content.channelName, // 실제 치지직 스트리머 닉네임!
          channelImageUrl: data.content.channelImageUrl, // 실제 프로필 사진!
          chatChannelId: data.content.chatChannelId, // 실시간 방송 채팅 채널 ID!
          isChzzkAuth: true,
          authType: 'channel',
          loggedAt: new Date().toISOString()
        };
        this.setUser(user);
        return { success: true, user };
      } else {
        return {
          success: false,
          error: data.error || '치지직 채널 정보를 가져오지 못했습니다.'
        };
      }
    } catch (err) {
      return { success: false, error: err.message };
    }
  }
};
