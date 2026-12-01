# 신바람 현황 — 공모전 데모

신규 개원처 관리 웹앱의 공모전 출품용 데모입니다.
- 가상 담당자·병원 예시 데이터로 시작하며, 입력 데이터는 각 브라우저(localStorage)에만 저장됩니다.
- 메일 스크린샷 AI 추출(OCR)은 Vercel 서버리스 함수 `api/extract.js`(Gemini)로 동작합니다.
- Vercel 환경변수 `GEMINI_API_KEY` 필요.
