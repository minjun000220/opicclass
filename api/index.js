// Vercel 서버리스 함수 진입점: /api/* 요청은 vercel.json 의 rewrite 로 여기로 온다.
import app from '../server/app.js';

export default app;
