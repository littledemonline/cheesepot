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
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

