import { useMemo, useState } from 'react';
import { api } from '../lib/api.js';
import { splitParagraphs } from '../lib/text.js';
import { useSpeaker } from '../lib/speech.js';

// 번역은 화면 전체에서 캐시한다.
const tcache = new Map();

export default function ScriptReader({ script, isTeacher }) {
  const paragraphs = useMemo(() => splitParagraphs(script), [script]);
  const flat = useMemo(
    () => paragraphs.flatMap((p, pi) => p.map((s, si) => ({ key: `${pi}-${si}`, text: s }))),
    [paragraphs],
  );
  const { current, playing, play, stop } = useSpeaker();
  const [repeat, setRepeat] = useState(false);
  const [open, setOpen] = useState(() => new Set());
  const [showAll, setShowAll] = useState(false);
  const [, force] = useState(0);
  const [tError, setTError] = useState('');
  const [editing, setEditing] = useState(null);

  const fetchTranslations = async (sentences) => {
    const need = sentences.filter((s) => !tcache.has(s));
    if (!need.length) return;
    need.forEach((s) => tcache.set(s, { loading: true }));
    force((n) => n + 1);
    try {
      const d = await api.post('/api/translate', { sentences: need });
      d.translations.forEach((t) => (t.target ? tcache.set(t.source, t) : tcache.delete(t.source)));
      setTError(d.error || '');
    } catch (e) {
      need.forEach((s) => tcache.delete(s));
      setTError(e.message);
    }
    force((n) => n + 1);
  };

  const toggleOne = (item) => {
    const next = new Set(open);
    if (next.has(item.key)) next.delete(item.key);
    else {
      next.add(item.key);
      fetchTranslations([item.text]);
    }
    setOpen(next);
  };
  const toggleAll = () => {
    if (!showAll) fetchTranslations(flat.map((f) => f.text));
    setShowAll(!showAll);
  };

  const saveEdit = async () => {
    await api.put('/api/translate', { source: editing.source, target: editing.target });
    tcache.set(editing.source, { source: editing.source, target: editing.target, edited: true });
    setEditing(null);
  };

  const playFrom = (idx) => play(flat.slice(idx), { repeat: false });

  if (!flat.length) return <p className="muted pad">아직 작성된 스크립트가 없어요.</p>;

  return (
    <div className="reader">
      <div className="reader-tools">
        {playing ? (
          <button className="btn primary sm" onClick={stop}>■ 정지</button>
        ) : (
          <button className="btn primary sm" onClick={() => play(flat, { repeat })}>▶ 전체 듣기</button>
        )}
        <label className="check sm"><input type="checkbox" checked={repeat} onChange={(e) => setRepeat(e.target.checked)} /> 반복</label>
        <span className="grow" />
        <button className={`btn soft sm ${showAll ? 'on' : ''}`} onClick={toggleAll}>{showAll ? '번역 숨기기' : '전체 번역 보기'}</button>
      </div>
      {tError && <p className="warn small">{tError} {isTeacher && '번역 옆 ✎ 버튼으로 직접 입력할 수도 있어요.'}</p>}

      <div className="sentences">
        {paragraphs.map((p, pi) => (
          <div className="para" key={pi}>
            {p.map((s, si) => {
              const key = `${pi}-${si}`;
              const idx = flat.findIndex((f) => f.key === key);
              const visible = showAll || open.has(key);
              const t = tcache.get(s);
              return (
                <div className={`sent ${current === key ? 'speaking' : ''}`} key={key}>
                  <div className="sent-line">
                    <button className="sent-play" title="이 문장 듣기 (더블클릭: 여기서부터 끝까지)" onClick={() => play([{ key, text: s }], { repeat })} onDoubleClick={() => playFrom(idx)}>▶</button>
                    <span className="sent-text" onClick={() => play([{ key, text: s }], { repeat })}>{s}</span>
                    <button className={`sent-tr ${visible ? 'on' : ''}`} title="번역" onClick={() => toggleOne({ key, text: s })}>가</button>
                  </div>
                  {visible && (
                    <div className="sent-ko">
                      {editing?.source === s ? (
                        <span className="tr-edit">
                          <input autoFocus value={editing.target} onChange={(e) => setEditing({ ...editing, target: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && saveEdit()} />
                          <button className="btn primary xs" onClick={saveEdit}>저장</button>
                          <button className="btn ghost xs" onClick={() => setEditing(null)}>취소</button>
                        </span>
                      ) : (
                        <>
                          {t?.loading ? <span className="muted">번역 중…</span> : t?.target || <span className="muted">번역 없음</span>}
                          {isTeacher && !t?.loading && (
                            <button className="tr-pencil" title="번역 직접 수정" onClick={() => setEditing({ source: s, target: t?.target || '' })}>✎</button>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      <p className="muted small">문장을 누르면 그 문장만 읽어 줘요. ▶ 를 더블클릭하면 그 문장부터 끝까지 읽어요.</p>
    </div>
  );
}
