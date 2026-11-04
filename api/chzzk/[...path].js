export default async function handler(req, res) {
  // CORS 헤더 설정
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const { path } = req.query;
  const endpoint = Array.isArray(path) ? path.join('/') : (path || '');

  try {
    // 1. 치지직 OAuth 토큰 교환 & 프로필 조회
    if (endpoint === 'oauth-callback' && req.method === 'POST') {
      const body = req.body || {};
      const clientId = body.clientId || process.env.VITE_CHZZK_CLIENT_ID || process.env.CHZZK_CLIENT_ID;
      const clientSecret = body.clientSecret || process.env.CHZZK_CLIENT_SECRET || process.env.VITE_CHZZK_CLIENT_SECRET;

      if (!clientId || !clientSecret) {
        return res.status(400).json({
          success: false,
          error: 'Client ID 또는 Client Secret이 설정되어 있지 않습니다.'
        });
      }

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
          code: body.code,
          state: body.state
        })
      });

      const tokenData = await tokenResp.json();
      if (!tokenResp.ok || tokenData.code !== 200) {
        return res.status(400).json({
          success: false,
          error: tokenData.message || '토큰 발급에 실패했습니다.',
          details: tokenData
        });
      }

      const { accessToken, refreshToken } = tokenData.content;
      const userResp = await fetch('https://openapi.chzzk.naver.com/open/v1/users/me', {
        headers: { 'Authorization': `Bearer ${accessToken}` }
      });
      const userData = await userResp.json();

      if (!userResp.ok || userData.code !== 200) {
        return res.status(400).json({
          success: false,
          error: '사용자 프로필 조회에 실패했습니다.',
          details: userData
        });
      }

      return res.status(200).json({
        success: true,
        content: {
          channelId: userData.content.channelId,
          channelName: userData.content.channelName,
          channelImageUrl: userData.content.channelImageUrl || '',
          accessToken: accessToken,
          refreshToken: refreshToken
        }
      });
    }

    // 2. 채널 정보 및 라이브 채팅 ID 조회
    if (endpoint === 'channel-info' && req.method === 'POST') {
      let { channelId } = req.body || {};
      if (!channelId) {
        return res.status(400).json({ success: false, error: '채널 ID 또는 URL을 입력해주세요.' });
      }

      channelId = channelId.trim();
      const urlMatch = channelId.match(/(?:live|channel)\/([a-zA-Z0-9_-]+)/);
      if (urlMatch) {
        channelId = urlMatch[1];
      }

      const chResp = await fetch(`https://api.chzzk.naver.com/service/v1/channels/${channelId}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const chData = await chResp.json();

      if (chData.code !== 200 || !chData.content) {
        return res.status(404).json({
          success: false,
          error: '치지직 채널을 찾을 수 없습니다. 채널 주소를 다시 확인해주세요.'
        });
      }

      const channel = chData.content;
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
      } catch (e) {}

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

      return res.status(200).json({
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
      });
    }

    // 3. 채팅 Access Token 발급
    if (endpoint === 'chat-access-token' && req.method === 'GET') {
      const { chatChannelId } = req.query;
      if (!chatChannelId) {
        return res.status(400).json({ success: false, error: 'chatChannelId가 필요합니다.' });
      }

      const tokenResp = await fetch(`https://comm-api.game.naver.com/nng_main/v1/chats/access-token?channelId=${chatChannelId}&chatType=STREAMING`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }
      });
      const tokenData = await tokenResp.json();

      return res.status(200).json({
        success: tokenData.code === 200,
        content: tokenData.content,
        raw: tokenData
      });
    }

    // 4. Config 확인
    if (endpoint === 'config' && req.method === 'GET') {
      const clientId = process.env.VITE_CHZZK_CLIENT_ID || process.env.CHZZK_CLIENT_ID || '';
      const clientSecret = process.env.CHZZK_CLIENT_SECRET || process.env.VITE_CHZZK_CLIENT_SECRET || '';
      return res.status(200).json({
        hasServerKeys: Boolean(clientId && clientSecret),
        clientId: clientId
      });
    }

    return res.status(404).json({ error: 'Endpoint not found' });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

