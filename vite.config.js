import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      // 치지직 OAuth 토큰 교환 & 프로필 조회 개발 미들웨어
      {
        name: 'chzzk-oauth-middleware',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.method === 'POST' && req.url === '/api/chzzk/oauth-callback') {
              let body = '';
              req.on('data', chunk => { body += chunk; });
              req.on('end', async () => {
                try {
                  const { code, state, clientId: customClientId, clientSecret: customClientSecret } = JSON.parse(body || '{}');
                  const clientId = customClientId || env.VITE_CHZZK_CLIENT_ID || env.CHZZK_CLIENT_ID;
                  const clientSecret = customClientSecret || env.CHZZK_CLIENT_SECRET || env.VITE_CHZZK_CLIENT_SECRET;

                  if (!clientId || !clientSecret) {
                    res.statusCode = 400;
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({ 
                      success: false, 
                      error: 'Client ID 또는 Client Secret이 설정되어 있지 않습니다.' 
                    }));
                  }

                  // 1. 치지직 오픈 API로 Access Token 발급 요청
                  const tokenResp = await fetch('https://openapi.chzzk.naver.com/auth/v1/token', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Client-Id': clientId,
                      'Client-Secret': clientSecret
                    },
                    body: JSON.stringify({
                      grantType: 'authorization_code',
                      clientId: clientId,
                      clientSecret: clientSecret,
                      code: code,
                      state: state
                    })
                  });

                  const tokenData = await tokenResp.json();

                  if (!tokenResp.ok || tokenData.code !== 200) {
                    res.statusCode = 400;
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({
                      success: false,
                      error: tokenData.message || '토큰 발급에 실패했습니다.',
                      details: tokenData
                    }));
                  }

                  const { accessToken, refreshToken, expiresIn } = tokenData.content;

                  // 2. 발급받은 Token으로 실제 치지직 스트리머 프로필 조회
                  const userResp = await fetch('https://openapi.chzzk.naver.com/open/v1/users/me', {
                    headers: {
                      'Authorization': `Bearer ${accessToken}`
                    }
                  });

                  const userData = await userResp.json();

                  if (!userResp.ok || userData.code !== 200) {
                    res.statusCode = 400;
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({
                      success: false,
                      error: '사용자 프로필 조회에 실패했습니다.',
                      details: userData
                    }));
                  }

                  // 3. 닉네임, 프로필 이미지, 채널 ID 반환
                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  return res.end(JSON.stringify({
                    success: true,
                    content: {
                      channelId: userData.content.channelId,
                      channelName: userData.content.channelName,
                      channelImageUrl: userData.content.channelImageUrl || '',
                      accessToken: accessToken,
                      refreshToken: refreshToken
                    }
                  }));
                } catch (err) {
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  return res.end(JSON.stringify({ success: false, error: err.message }));
                }
              });
              return;
            }

                        // 치지직 공개 채널 정보 및 라이브 채팅 ID 조회 프록시 (위플랩/치즈스케치 방식)
            if (req.method === 'POST' && req.url === '/api/chzzk/channel-info') {
              let body = '';
              req.on('data', chunk => { body += chunk; });
              req.on('end', async () => {
                try {
                  let { channelId } = JSON.parse(body || '{}');
                  if (!channelId) {
                    res.statusCode = 400;
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({ success: false, error: '채널 ID 또는 URL을 입력해주세요.' }));
                  }

                  // URL에서 channelId 추출 (예: chzzk.naver.com/live/abc 또는 channel/abc)
                  channelId = channelId.trim();
                  const urlMatch = channelId.match(/(?:live|channel)\/([a-zA-Z0-9_-]+)/);
                  if (urlMatch) {
                    channelId = urlMatch[1];
                  }

                  // 1. 치지직 채널 기본 정보 조회
                  const chResp = await fetch(`https://api.chzzk.naver.com/service/v1/channels/${channelId}`, {
                    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
                  });
                  const chData = await chResp.json();

                  if (chData.code !== 200 || !chData.content) {
                    res.statusCode = 404;
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({ 
                      success: false, 
                      error: '치지직 채널을 찾을 수 없습니다. 채널 주소를 다시 확인해주세요.' 
                    }));
                  }

                  const channel = chData.content;

                  // 2. 라이브 디테일 및 채팅 채널 ID 조회
                  let chatChannelId = null;
                  let liveStatus = 'CLOSE';
                  let liveTitle = '';

                  try {
                    const detailResp = await fetch(`https://api.chzzk.naver.com/service/v2/channels/${channel.channelId}/live-detail`, {
                      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
                    });
                    const detailData = await detailResp.json();
                    if (detailData?.code === 200 && detailData?.content) {
                      chatChannelId = detailData.content.chatChannelId || null;
                      liveStatus = detailData.content.status || 'CLOSE';
                      liveTitle = detailData.content.liveTitle || '';
                    }
                  } catch (e) {
                    console.error('live-detail fetch error:', e);
                  }

                  // 만약 live-detail에서 chatChannelId를 못 찾았을 경우 polling v2 시도
                  if (!chatChannelId) {
                    try {
                      const liveResp = await fetch(`https://api.chzzk.naver.com/polling/v2/channels/${channel.channelId}/live-status`, {
                        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
                      });
                      const liveData = await liveResp.json();
                      if (liveData?.content?.chatChannelId) {
                        chatChannelId = liveData.content.chatChannelId;
                      }
                    } catch {}
                  }

                  res.statusCode = 200;
                  res.setHeader('Content-Type', 'application/json');
                  return res.end(JSON.stringify({
                    success: true,
                    content: {
                      channelId: channel.channelId,
                      channelName: channel.channelName,
                      channelImageUrl: channel.channelImageUrl || '',
                      verifiedMark: channel.verifiedMark || false,
                      chatChannelId: chatChannelId,
                      liveStatus: liveStatus,
                      liveTitle: liveTitle
                    }
                  }));
                } catch (err) {
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  return res.end(JSON.stringify({ success: false, error: err.message }));
                }
              });
              return;
            }

            // 2. 치지직 채팅 Access Token 발급 프록시 (CORS 방지)
            if (req.method === 'GET' && req.url.startsWith('/api/chzzk/chat-access-token')) {
              try {
                const u = new URL(req.url, 'http://localhost');
                const chatChannelId = u.searchParams.get('chatChannelId');

                if (!chatChannelId) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  return res.end(JSON.stringify({ success: false, error: 'chatChannelId가 필요합니다.' }));
                }

                const tokenResp = await fetch(`https://comm-api.game.naver.com/nng_main/v1/chats/access-token?channelId=${chatChannelId}&chatType=STREAMING`, {
                  headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
                });
                const tokenData = await tokenResp.json();

                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({
                  success: tokenData.code === 200,
                  content: tokenData.content,
                  raw: tokenData
                }));
              } catch (err) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({ success: false, error: err.message }));
              }
            }

            // Client ID 확인용 엔드포인트
            if (req.method === 'GET' && req.url === '/api/chzzk/config') {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/json');
              return res.end(JSON.stringify({
                hasServerKeys: Boolean(env.VITE_CHZZK_CLIENT_ID && env.CHZZK_CLIENT_SECRET),
                clientId: env.VITE_CHZZK_CLIENT_ID || ''
              }));
            }

            next();
          });
        }
      }
    ],
    server: {
      port: 5173,
      host: true
    }
  };
});
