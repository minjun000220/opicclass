// 기기 내장 음성 인식 (Whisper tiny.en, 휴대폰·PC 안에서 직접 받아 적기)
// 서버나 API 키가 필요 없고, 녹음은 기기 밖으로 나가지 않는다.
// 모델(약 40MB)은 처음 한 번만 내려받고 브라우저에 저장해 둔다.
import { pipeline, env } from '@huggingface/transformers';

env.allowLocalModels = false;
env.useBrowserCache = true;
// 음성 인식 엔진(wasm)은 우리 사이트에서 직접 내려준다 (/ort/).
env.backends.onnx.wasm.wasmPaths = `${self.location.origin}/ort/`;
env.backends.onnx.wasm.numThreads = 1;

const MODEL = 'onnx-community/whisper-tiny.en';
let asr = null;

function load() {
  if (!asr) {
    const files = new Map();
    asr = pipeline('automatic-speech-recognition', MODEL, {
      dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' },
      device: 'wasm',
      progress_callback: (p) => {
        if (p.status === 'progress' && p.total) {
          files.set(p.file, [p.loaded, p.total]);
          let loaded = 0, total = 0;
          files.forEach(([l, t]) => { loaded += l; total += t; });
          self.postMessage({ type: 'progress', loaded, total });
        }
      },
    }).catch((e) => { asr = null; throw e; });
  }
  return asr;
}

self.onmessage = async ({ data }) => {
  const { id, type } = data;
  try {
    if (type === 'load') {
      await load();
      self.postMessage({ id, type: 'ready' });
    } else if (type === 'run') {
      const p = await load();
      self.postMessage({ type: 'working' });
      const out = await p(data.audio, { chunk_length_s: 30, stride_length_s: 5 });
      self.postMessage({ id, type: 'result', text: (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text || '').trim() });
    }
  } catch (e) {
    self.postMessage({ id, type: 'error', message: String(e?.message || e) });
  }
};
