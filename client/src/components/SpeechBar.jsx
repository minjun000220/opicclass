import { speechSupported, useSpeechSettings } from '../lib/speech.js';

const PRESETS = [0.6, 0.8, 1, 1.2];

export default function SpeechBar() {
  const { rate, setRate, voices, voiceURI, setVoice } = useSpeechSettings();
  if (!speechSupported) return <p className="muted small">이 브라우저는 음성 읽기를 지원하지 않아요. Chrome, Edge, Safari 최신 버전을 사용해 주세요.</p>;
  return (
    <div className="speechbar">
      <span className="sb-label">속도</span>
      <input type="range" min="0.5" max="1.5" step="0.05" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
      <b className="rate">{rate.toFixed(2)}x</b>
      <div className="chips tight">
        {PRESETS.map((p) => (
          <button key={p} className={Math.abs(rate - p) < 0.01 ? 'on' : ''} onClick={() => setRate(p)}>{p}x</button>
        ))}
      </div>
      {voices.length > 1 && (
        <select className="voice" value={voiceURI} onChange={(e) => setVoice(e.target.value)} title="목소리">
          <option value="">기본 목소리</option>
          {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
        </select>
      )}
    </div>
  );
}
