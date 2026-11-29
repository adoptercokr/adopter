function getKSTDateStr() {
  const now = new Date();
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstDate = new Date(now.getTime() + kstOffset);
  const yyyy = kstDate.getUTCFullYear();
  const mm = String(kstDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(kstDate.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export async function onRequest(context) {
  const { env } = context;
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
  };

  if (context.request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  const targets = [
    { key: 'animap', hitUrl: 'https://hits.sh/animap.co.kr.svg?view=today-total' },
    { key: 'wezip', hitUrl: 'https://hits.sh/wezip.co.kr.svg?view=today-total' },
    { key: 'colorbob', hitUrl: 'https://hits.sh/colorbob.com.svg?view=today-total' },
    { key: 'adopter', hitUrl: 'https://hits.sh/adopter.co.kr.svg?view=today-total' },
    { key: 'game', hitUrl: 'https://hits.sh/game.adopter.co.kr.svg?view=today-total' },
    { key: 'jejumodo', hitUrl: 'https://hits.sh/jejumodo.com.svg?view=today-total' },
    { key: 'theandante9', hitUrl: 'https://hits.sh/theandante9.com.svg?view=today-total' },
    { key: 'lotto', hitUrl: 'https://hits.sh/lotto.animap.co.kr.svg?view=today-total' },
    { key: 'care', hitUrl: 'https://hits.sh/care.animap.co.kr.svg?view=today-total' },
  ];

  const results = {
    timestamp: new Date().toISOString()
  };

  const kv = env.STATS_KV;
  const todayStr = getKSTDateStr();

  // 1. Fetch real hits.sh PV stats
  await Promise.all(
    targets.map(async ({ key, hitUrl }) => {
      let pvToday = null;
      let pvTotal = null;

      try {
        const resp = await fetch(`${hitUrl}&_t=${Date.now()}`, {
          headers: { 'User-Agent': 'Mozilla/5.0 (AdopterShowcase/1.0)' },
          cf: { cacheTtl: 0 }
        });
        if (resp.ok) {
          const svg = await resp.text();
          const match = svg.match(/hits:\s*([0-9,]+)\s*\/\s*([0-9,]+)/i);
          if (match) {
            pvToday = parseInt(match[1].replace(/,/g, ''), 10) || 0;
            pvTotal = parseInt(match[2].replace(/,/g, ''), 10) || 0;
          }
        }
      } catch (e) {
        // ignore
      }

      // 2. Fetch real KV UV stats
      let uvToday = null;
      let uvTotal = null;

      if (kv) {
        try {
          const rawToday = await kv.get(`count:${key}:${todayStr}`);
          const rawTotal = await kv.get(`count:${key}:total`);
          if (rawToday !== null) uvToday = parseInt(rawToday, 10);
          if (rawTotal !== null) uvTotal = parseInt(rawTotal, 10);
        } catch (e) {
          // ignore
        }
      }

      results[key] = {
        pvToday,
        pvTotal,
        uvToday,
        uvTotal
      };
    })
  );

  return new Response(JSON.stringify(results), { status: 200, headers });
}
