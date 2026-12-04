// 자체 서버(로컬, Render, Railway 등)로 실행할 때의 진입점.
// Vercel 에서는 api/index.js 가 같은 app 을 서버리스 함수로 내보낸다.
import app from './app.js';
import { getDb } from './db.js';

const PORT = process.env.PORT || 3000;

getDb()
  .then((db) => {
    app.listen(PORT, () => console.log(`OPIcIsGood server on http://localhost:${PORT} (db: ${db.kind})`));
  })
  .catch((e) => {
    console.error('DB 초기화 실패:', e);
    process.exit(1);
  });
