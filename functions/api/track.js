// 1x1 Transparent GIF Base64
const PIXEL_GIF = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00,
  0x80, 0x00, 0x00, 0xff, 0xff, 0xff, 0x00, 0x00, 0x00, 0x21,
  0xf9, 0x04, 0x01, 0x00, 0x00, 0x00, 0x00, 0x2c, 0x00, 0x00,
  0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00, 0x02, 0x02, 0x44,
  0x01, 0x00, 0x3b
]);

function getKSTDateStr() {
  const now = new Date();
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstDate = new Date(now.getTime() + kstOffset);
  const yyyy = kstDate.getUTCFullYear();
  const mm = String(kstDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(kstDate.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function sha256(text) {
  const enc = new TextEncoder().encode(text);
  const hashBuf = await crypto.subtle.digest('SHA-256', enc);
  const hashArr = Array.from(new Uint8Array(hashBuf));
  return hashArr.map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequest(context) {
  const { request, env } = context;
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  const url = new URL(request.url);
  const site = url.searchParams.get('site') || 'adopter';
  const validSites = [
    'animap', 'wezip', 'colorbob', 'adopter', 'game',
    'jejumodo', 'theandante9', 'lotto', 'care'
  ];

  if (!validSites.includes(site)) {
    return new Response(PIXEL_GIF, {
      status: 200,
      headers: { ...headers, 'Content-Type': 'image/gif' }
    });
  }

  const kv = env.STATS_KV;
  if (kv) {
    try {
      const clientIp = request.headers.get('cf-connecting-ip') || '0.0.0.0';
      const userAgent = request.headers.get('user-agent') || '';
      
      // Ignore common bot / crawler user agents from UV count
      const isBot = /bot|crawl|spider|googlebot|bingbot|yandex|slurp|facebookexternalhit|whatsapp|telegram/i.test(userAgent);
      
      if (!isBot) {
        const todayStr = getKSTDateStr();
        const visitorHash = await sha256(`${site}:${todayStr}:${clientIp}`);
        
        // Check if visitor already counted today
        const uvCheckKey = `uv:${site}:${todayStr}:${visitorHash}`;
        const alreadyVisited = await kv.get(uvCheckKey);

        if (!alreadyVisited) {
          // Mark visitor as counted for 26 hours (auto TTL)
          await kv.put(uvCheckKey, '1', { expirationTtl: 26 * 3600 });

          // Atomic increment UV today & total
          const todayCountKey = `count:${site}:${todayStr}`;
          const totalCountKey = `count:${site}:total`;

          const currentToday = parseInt((await kv.get(todayCountKey)) || '0', 10);
          const currentTotal = parseInt((await kv.get(totalCountKey)) || '0', 10);

          await kv.put(todayCountKey, String(currentToday + 1));
          await kv.put(totalCountKey, String(currentTotal + 1));
        }
      }
    } catch (e) {
      console.warn('Track counter error:', e);
    }
  }

  // Return transparent 1x1 GIF so it can be called via <img src="..."> or fetch()
  return new Response(PIXEL_GIF, {
    status: 200,
    headers: {
      ...headers,
      'Content-Type': 'image/gif'
    }
  });
}
