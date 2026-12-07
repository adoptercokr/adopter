const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xaqlbwqy';
const GMAIL_DEST = 'am95a29yZWE3QGdtYWlsLmNvbQ=='; // joykorea7@gmail.com

export async function onRequest(context) {
  const { request } = context;
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Cache-Control': 'no-store'
  };

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers });
  }

  if (request.method !== 'POST') {
    return new Response(JSON.stringify({ success: false, error: 'Method not allowed' }), {
      status: 405,
      headers
    });
  }

  try {
    const body = await request.json();
    const {
      site = 'adopter',
      category = '상담문의',
      name = '',
      phone = '',
      email = '',
      plan = '',
      title = '',
      message = ''
    } = body;

    const isColorBob = site === 'colorbob';
    const siteLabel = isColorBob
      ? '컬러밥 (colorbob.com) - 글로벌 색칠공부 플랫폼'
      : '어댑터 (adopter.co.kr) - 홈페이지 제작 & 솔루션';

    const senderName = isColorBob
      ? `[컬러밥 colorbob.com] ${category}`
      : `[어댑터 adopter.co.kr] ${category}`;

    const mailSubject = isColorBob
      ? `[컬러밥 colorbob.com] ${category}: ${title || '(제목 없음)'}`
      : `[어댑터 adopter.co.kr] 상담문의: ${name || '(미입력)'} (${plan || '플랜 미선택'})`;

    const nowStr = new Date().toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' });
    const replyEmail = (email && email.includes('@')) ? email : (isColorBob ? 'inquiry@colorbob.com' : 'inquiry@adopter.co.kr');

    const payload = isColorBob
      ? {
          name: senderName,
          _subject: mailSubject,
          사이트출처: siteLabel,
          문의유형: category,
          작성자: name || '(미입력)',
          연락처: phone || '(미입력)',
          이메일: email || '(미입력)',
          문의제목: title || '(미입력)',
          문의내용: message || '(미입력)',
          접수일시: nowStr,
          email: replyEmail,
          _replyto: replyEmail
        }
      : {
          name: senderName,
          _subject: mailSubject,
          사이트출처: siteLabel,
          업체명_성함: name || '(미입력)',
          연락처: phone || '(미입력)',
          희망플랜: plan || '(미선택)',
          문의내용: message || '(내용 없음)',
          접수일시: nowStr,
          email: replyEmail,
          _replyto: replyEmail
        };

    const gmailEmail = atob(GMAIL_DEST);

    const results = await Promise.allSettled([
      // 1. Formspree -> ymjcokr@naver.com
      fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(payload)
      }),
      // 2. ShipMyForm -> joykorea7@gmail.com (verified origin relay)
      fetch(`https://shipmyform.com/to/${gmailEmail}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Origin': 'https://animap.co.kr',
          'Referer': 'https://animap.co.kr/'
        },
        body: JSON.stringify(payload)
      })
    ]);

    const formspreeOk = results[0].status === 'fulfilled' && results[0].value && results[0].value.ok;
    const shipmyformOk = results[1].status === 'fulfilled' && results[1].value && results[1].value.ok;

    if (!formspreeOk && !shipmyformOk) {
      return new Response(
        JSON.stringify({
          success: false,
          error: '메일 서버 통신 지연으로 접수되지 않았습니다. 잠시 후 다시 시도해 주세요.'
        }),
        { status: 500, headers }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        formspreeOk,
        shipmyformOk,
        message: '문의가 정상적으로 접수되었습니다.'
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: '문의 처리 중 오류가 발생했습니다.' }),
      { status: 500, headers }
    );
  }
}
