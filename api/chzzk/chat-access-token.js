export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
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
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

