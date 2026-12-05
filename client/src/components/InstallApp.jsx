import { useEffect, useState } from 'react';

// "앱 설치" 버튼
//  - Android / PC Chrome·Edge: 브라우저 설치 창을 바로 띄운다.
//  - iPhone / iPad Safari: 설치 창이 없어서 "공유 → 홈 화면에 추가" 안내를 보여 준다.
//  - 이미 앱으로 실행 중이면 숨긴다.
let deferred = null;
const subs = new Set();
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    subs.forEach((f) => f());
  });
  window.addEventListener('appinstalled', () => { deferred = null; subs.forEach((f) => f()); });
}

const standalone = () =>
  typeof window !== 'undefined' && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true);
const isIOS = () =>
  typeof navigator !== 'undefined' && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

export default function InstallApp({ className = 'btn soft sm' }) {
  const [, force] = useState(0);
  const [guide, setGuide] = useState(false);
  useEffect(() => {
    const f = () => force((n) => n + 1);
    subs.add(f);
    return () => subs.delete(f);
  }, []);

  if (standalone()) return null;
  const ios = isIOS();
  if (!deferred && !ios) return null;

  const click = async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      force((n) => n + 1);
    } else setGuide(true);
  };

  return (
    <>
      <button className={className} onClick={click}>📲 앱 설치</button>
      {guide && (
        <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && setGuide(false)}>
          <div className="modal install-guide">
            <div className="modal-head">
              <h3>아이폰에 앱으로 설치하기</h3>
              <button className="icon-btn" onClick={() => setGuide(false)}>✕</button>
            </div>
            <ol>
              <li><b>Safari</b>로 이 페이지를 열어 주세요. (카카오톡·네이버 앱 안에서는 안 돼요)</li>
              <li>아래쪽(아이패드는 위쪽)의 <b>공유 버튼</b> <span className="ios-share">⬆︎</span> 을 누르세요.</li>
              <li><b>홈 화면에 추가</b>를 누르고 <b>추가</b>를 누르면 끝!</li>
            </ol>
            <p className="muted small">홈 화면의 OPIcIsGood 아이콘으로 열면 주소창 없이 앱처럼 열려요.</p>
            <div className="modal-foot"><button className="btn primary" onClick={() => setGuide(false)}>알겠어요</button></div>
          </div>
        </div>
      )}
    </>
  );
}
