// 음성 인식 방식 바꾸기 (브라우저 인식 ↔ 기기 내장 인식)
export default function SttSwitch({ stt }) {
  if (!stt.canSwitch) {
    return stt.mode === 'local'
      ? <p className="stt-note muted small">🎙 기기 내장 인식: 다 말하고 버튼을 누르면 휴대폰이 직접 받아 적어요. (무료 · 처음 한 번 모델 내려받기)</p>
      : null;
  }
  return (
    <div className="stt-switch">
      <span className="muted small">음성 인식</span>
      <div className="seg mini">
        <button className={stt.mode === 'browser' ? 'on' : ''} onClick={() => stt.setMode('browser')}>브라우저</button>
        <button className={stt.mode === 'local' ? 'on' : ''} onClick={() => stt.setMode('local')}>기기 내장</button>
      </div>
      <span className="muted small">{stt.mode === 'local' ? '휴대폰이 직접 받아 적어요 (무료, 처음 한 번 약 60MB 내려받기)' : '인식이 잘 안 되거나 같은 말이 반복되면 "기기 내장"으로 바꿔 보세요'}</span>
    </div>
  );
}
