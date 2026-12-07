function getKSTDates(daysCount = 30) {
  const now = new Date();
  const kstOffset = 9 * 60 * 60 * 1000;
  const kstNowMs = now.getTime() + kstOffset;

  const dates = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const d = new Date(kstNowMs - i * 24 * 60 * 60 * 1000);
    const yyyy = d.getUTCFullYear();
    const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    dates.push(`${yyyy}-${mm}-${dd}`);
  }
  return dates;
}

// Baseline PV totals (verified hits.sh snapshot as of 2026-12-01 22:10 KST)
const BASE_PV_TOTAL = {
  animap: 5137,
  wezip: 4377,
  colorbob: 263,
  lotto: 210,
  adopter: 154,
  care: 142,
  game: 100,
  jejumodo: 65,
  theandante9: 64
};

// Today (2026-12-01) PV seed already counted by hits.sh before unified KV PV rollout
const SEED_PV_2026_12_01 = {
  animap: 102,
  wezip: 21,
  colorbob: 12,
  lotto: 1,
  adopter: 9,
  care: 1,
  game: 1,
  jejumodo: 1,
  theandante9: 1
};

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

  const sites = [
    'animap', 'wezip', 'colorbob', 'adopter', 'game',
    'jejumodo', 'theandante9', 'lotto', 'care'
  ];

  const dates = getKSTDates(31);
  const todayStr = dates[dates.length - 1];
  const trendDates = dates.slice(0, 30); // Exclude today so chart only shows completed days up to yesterday
  const monthPrefix = todayStr.slice(0, 7) + '-'; // e.g., "2026-12-"

  const results = {
    timestamp: new Date().toISOString(),
    date: todayStr
  };

  const kv = env.STATS_KV;

  await Promise.all(
    sites.map(async (site) => {
      const baseTotal = BASE_PV_TOTAL[site] || 0;
      const seedToday = todayStr === '2026-12-01' ? (SEED_PV_2026_12_01[site] || 0) : 0;

      let summary = null;
      if (kv) {
        try {
          const rawSummary = await kv.get(`summary:${site}`);
          if (rawSummary) {
            summary = JSON.parse(rawSummary);
          } else {
            // Fallback to legacy UV keys until first hit after deployment
            const [rawUvToday, rawUvTotal] = await Promise.all([
              kv.get(`count:${site}:${todayStr}`),
              kv.get(`count:${site}:total`)
            ]);
            const uvTodayLegacy = rawUvToday !== null ? (parseInt(rawUvToday, 10) || 0) : 0;
            const uvTotalLegacy = rawUvTotal !== null ? (parseInt(rawUvTotal, 10) || 0) : 0;
            summary = {
              totalPv: 0,
              totalUv: uvTotalLegacy,
              dailyPv: {},
              dailyUv: uvTodayLegacy > 0 ? { [todayStr]: uvTodayLegacy } : {}
            };
          }
        } catch (e) {
          summary = null;
        }
      }

      const dailyPv = (summary && summary.dailyPv) ? summary.dailyPv : {};
      const dailyUv = (summary && summary.dailyUv) ? summary.dailyUv : {};

      const kvPvToday = dailyPv[todayStr] || 0;
      const kvPvTotal = (summary && summary.totalPv) ? summary.totalPv : 0;
      const kvUvToday = dailyUv[todayStr] || 0;
      const kvUvTotal = (summary && summary.totalUv) ? summary.totalUv : 0;

      const pvToday = seedToday + kvPvToday;
      const pvTotal = baseTotal + kvPvTotal;
      const uvToday = kvUvToday;
      const uvTotal = kvUvTotal;

      // Monthly sum
      let pvMonth = (monthPrefix === '2026-12-' ? (SEED_PV_2026_12_01[site] || 0) : 0);
      for (const [d, v] of Object.entries(dailyPv)) {
        if (d.startsWith(monthPrefix)) pvMonth += (v || 0);
      }

      let uvMonth = 0;
      for (const [d, v] of Object.entries(dailyUv)) {
        if (d.startsWith(monthPrefix)) uvMonth += (v || 0);
      }

      // 30-day real UV trend (excluding today, ending yesterday)
      const trend = trendDates.map(d => dailyUv[d] || 0);

      results[site] = {
        pvToday,
        pvMonth,
        pvTotal,
        uvToday,
        uvMonth,
        uvTotal,
        trend
      };
    })
  );

  return new Response(JSON.stringify(results), { status: 200, headers });
}
