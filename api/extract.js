const PROMPT = `이 이메일 스크린샷에서 다음 4가지 정보를 정확하게 추출해주세요.

1. date: 메일이 온 날짜와 시간 (예: "2026년 5월 11일 오전 7:33")
2. licenseDate: 인허가일자 (예: "2026-04-28")
3. hospital: 병원명 (예: "고덕삼성본재활의학과의원")
4. address: 주소 전체 (예: "서울특별시 강동구 고덕로 266, 고덕역 대명벨리온 2층 212~216호 (명일동)")

반드시 아래의 순수 JSON 형식만 응답하세요. 마크다운 코드 블록이나 다른 설명을 절대 포함하지 마세요.

{
  "date": "...",
  "licenseDate": "...",
  "hospital": "...",
  "address": "..."
}

특정 필드를 찾을 수 없을 때만 해당 값에 "정보 없음"을 입력하세요.`;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'GEMINI_API_KEY 환경변수가 설정되지 않았습니다.' });
    return;
  }

  try {
    const { base64, mimeType } = req.body || {};
    if (!base64) {
      res.status(400).json({ error: '이미지 데이터가 없습니다.' });
      return;
    }

    const model = 'gemini-2.5-flash-lite';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

    const geminiRes = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inline_data: { mime_type: mimeType || 'image/png', data: base64 } },
              { text: PROMPT },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      res.status(geminiRes.status).json({ error: errText });
      return;
    }

    const data = await geminiRes.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim() || '';

    const clean = text.replace(/```json|```/g, '').trim();

    let parsed;
    try {
      parsed = JSON.parse(clean);
    } catch (e) {
      res.status(502).json({ error: 'AI 응답을 해석하지 못했습니다: ' + clean.slice(0, 200) });
      return;
    }

    res.status(200).json({
      date: parsed.date || '정보 없음',
      licenseDate: parsed.licenseDate || '정보 없음',
      hospital: parsed.hospital || '정보 없음',
      address: parsed.address || '정보 없음',
    });
  } catch (err) {
    res.status(500).json({ error: String(err && err.message ? err.message : err) });
  }
}
