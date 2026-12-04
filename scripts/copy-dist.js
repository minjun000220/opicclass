// client/dist 를 저장소 최상위 dist/ 로 복사한다.
// Vercel 이 루트 기준으로 dist 를 찾든, client 기준으로 찾든 모두 동작하게 하기 위함.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const from = path.join(root, 'client', 'dist');
const to = path.join(root, 'dist');
if (!fs.existsSync(path.join(from, 'index.html'))) {
  console.error('client/dist/index.html 이 없습니다. 프론트엔드 빌드가 실패했습니다.');
  process.exit(1);
}
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
console.log(`복사 완료: ${from} -> ${to}`);
