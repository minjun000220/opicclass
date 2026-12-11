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
// 기기 내장 음성 인식 엔진(onnxruntime wasm)을 우리 사이트에서 직접 내려준다 (/ort/).
const ortFrom = path.join(root, 'client', 'node_modules', '@huggingface', 'transformers', 'dist');
fs.mkdirSync(path.join(from, 'ort'), { recursive: true });
for (const f of ['ort-wasm-simd-threaded.jsep.wasm', 'ort-wasm-simd-threaded.jsep.mjs']) {
  if (fs.existsSync(path.join(ortFrom, f))) fs.copyFileSync(path.join(ortFrom, f), path.join(from, 'ort', f));
  else console.warn(`경고: ${f} 가 없습니다. 기기 내장 음성 인식이 동작하지 않을 수 있어요.`);
}
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true });
console.log(`복사 완료: ${from} -> ${to}`);
