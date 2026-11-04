export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  body = body || {};

  const clientId = body.clientId || process.env.VITE_CHZZK_CLIENT_ID || process.env.CHZZK_CLIENT_ID;
  const clientSecret = body.clientSecret || process.env.CHZZK_CLIENT_SECRET || process.env.VITE_CHZZK_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return res.status(400).json({
      success: false,
      error: 'Client ID 또는 Client Secret이 Vercel 환경 변수에 설정되어 있지 않습니다.'
    });
  }

  try {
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
        error: tokenData.message || '치지직 토큰 발급에 실패했습니다.',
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
        error: '치지직 프로필 조회에 실패했습니다.',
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
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}
