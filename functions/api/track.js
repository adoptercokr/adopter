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

function pruneOldDates(obj, keepDays = 60) {
  const keys = Object.keys(obj).sort();
  if (keys.length > keepDays) {
    const toRemove = keys.slice(0, keys.length - keepDays);
    for (const k of toRemove) delete obj[k];
  }
}

export async function onRequest(context) {
  const { request, env } = context;
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'Pragma': 'no-cache',
    'Expires': '0'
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
      const isBot = /bot|crawl|spider|googlebot|bingbot|yandex|slurp|facebookexternalhit|whatsapp|telegram|headless|lighthouse/i.test(userAgent);

      if (!isBot) {
        const todayStr = getKSTDateStr();
        const visitorHash = await sha256(`${site}:${todayStr}:${clientIp}`);
        const uvCheckKey = `uv:${site}:${todayStr}:${visitorHash}`;
        const summaryKey = `summary:${site}`;

        const [alreadyVisited, rawSummary] = await Promise.all([
          kv.get(uvCheckKey),
          kv.get(summaryKey)
        ]);

        let summary;
        if (rawSummary) {
          summary = JSON.parse(rawSummary);
        } else {
          // One-time migration from legacy keys if present
          const legacyDates = ['2026-11-29', '2026-11-30', '2026-12-01'];
          const [legacyTotal, ...legacyDaily] = await Promise.all([
            kv.get(`count:${site}:total`),
            ...legacyDates.map(d => kv.get(`count:${site}:${d}`))
          ]);
          const dailyUv = {};
          legacyDates.forEach((d, idx) => {
            if (legacyDaily[idx] !== null) {
              dailyUv[d] = parseInt(legacyDaily[idx], 10) || 0;
            }
          });
          summary = {
            totalPv: 0,
            totalUv: parseInt(legacyTotal || '0', 10) || 0,
            dailyPv: {},
            dailyUv
          };
        }

        // 1. Always increment PV (total & today)
        summary.totalPv = (summary.totalPv || 0) + 1;
        summary.dailyPv = summary.dailyPv || {};
        summary.dailyPv[todayStr] = (summary.dailyPv[todayStr] || 0) + 1;
        pruneOldDates(summary.dailyPv, 60);

        const writes = [];

        // 2. Increment UV once per IP per day
        if (!alreadyVisited) {
          summary.totalUv = (summary.totalUv || 0) + 1;
          summary.dailyUv = summary.dailyUv || {};
          summary.dailyUv[todayStr] = (summary.dailyUv[todayStr] || 0) + 1;
          pruneOldDates(summary.dailyUv, 60);

          writes.push(kv.put(uvCheckKey, '1', { expirationTtl: 26 * 3600 }));
        }

        writes.push(kv.put(summaryKey, JSON.stringify(summary)));
        await Promise.all(writes);
      }
    } catch (e) {
      console.warn('Track counter error:', e);
    }
  }

  return new Response(PIXEL_GIF, {
    status: 200,
    headers: {
      ...headers,
      'Content-Type': 'image/gif'
    }
  });
}
