import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { QTYPES } from '@shared/qtypes.js';
import { splitParagraphs } from '../lib/text.js';
import { TypeBadge } from '../components/Badges.jsx';
import { useAuth } from '../App.jsx';
import Logo from '../components/Logo.jsx';

export default function PrintPage() {
  const { linkId } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [opt, setOpt] = useState({
    topics: null,
    onlyVisible: true,
    types: QTYPES.map((t) => t.id),
    onlyScripted: true,
    translation: false,
    memo: true,
    pageBreak: true,
  });
  const [tr, setTr] = useState({});
  const [trState, setTrState] = useState('');

  useEffect(() => {
    api.get(`/api/spaces/${linkId}/export`)
      .then((d) => { setData(d); setOpt((o) => ({ ...o, topics: d.topics.map((t) => t.id) })); })
      .catch((e) => setError(e.message));
  }, [linkId]);

  const sections = useMemo(() => {
    if (!data || !opt.topics) return [];
    return data.topics
      .filter((t) => opt.topics.includes(t.id))
      .map((t) => ({
        topic: t,
        questions: data.questions.filter(
          (q) => q.topic_id === t.id && opt.types.includes(q.qtype) && (!opt.onlyScripted || q.script.trim()) && (!opt.onlyVisible || q.visible),
        ),
      }))
      .filter((s) => s.questions.length);
  }, [data, opt]);

  // 번역 포함 시 모든 문장을 한 번에 가져온다.
  useEffect(() => {
    if (!opt.translation) return;
    const sentences = [...new Set(sections.flatMap((s) => s.questions.flatMap((q) => splitParagraphs(q.script).flat())))].filter((s) => !tr[s]);
    if (!sentences.length) return;
    setTrState('번역 불러오는 중…');
    (async () => {
      const next = {};
      let err = '';
      for (let i = 0; i < sentences.length; i += 100) {
        const d = await api.post('/api/translate', { sentences: sentences.slice(i, i + 100) }).catch((e) => ({ error: e.message, translations: [] }));
        d.translations.forEach((t) => t.target && (next[t.source] = t.target));
        if (d.error) err = d.error;
      }
      setTr((p) => ({ ...p, ...next }));
      setTrState(err);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opt.translation, sections]);

  if (error) return <div className="page"><p className="error">{error}</p></div>;
  if (!data || !opt.topics) return <div className="loading">불러오는 중…</div>;

  const toggle = (k, v) => setOpt({ ...opt, [k]: opt[k].includes(v) ? opt[k].filter((x) => x !== v) : [...opt[k], v] });
  const total = sections.reduce((n, s) => n + s.questions.length, 0);
  const today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="print-wrap">
      <aside className="print-opts no-print">
        <Link to={`/space/${linkId}`} className="back">← 돌아가기</Link>
        <h2>PDF로 정리하기</h2>
        <p className="muted small">옵션을 고르고 “PDF로 저장”을 누른 뒤, 인쇄 창에서 대상을 <b>PDF로 저장</b>으로 선택하세요.</p>

        <h4>주제 <button className="link-btn" onClick={() => setOpt({ ...opt, topics: opt.topics.length ? [] : data.topics.map((t) => t.id) })}>{opt.topics.length ? '모두 해제' : '모두 선택'}</button></h4>
        <div className="opt-list">
          {data.topics.map((t) => (
            <label className="check sm" key={t.id}>
              <input type="checkbox" checked={opt.topics.includes(t.id)} onChange={() => toggle('topics', t.id)} /> {t.title}
              <span className="muted"> ({t.script_count})</span>
            </label>
          ))}
        </div>

        <h4>유형</h4>
        <div className="chips">
          {QTYPES.map((t) => <button key={t.id} className={opt.types.includes(t.id) ? 'on' : ''} onClick={() => toggle('types', t.id)}>{t.ko}</button>)}
        </div>

        <h4>구성</h4>
        {data.teacher.id === user.id && (
          <label className="check sm"><input type="checkbox" checked={opt.onlyVisible} onChange={(e) => setOpt({ ...opt, onlyVisible: e.target.checked })} /> 학생에게 공개한 문제만</label>
        )}
        <label className="check sm"><input type="checkbox" checked={opt.onlyScripted} onChange={(e) => setOpt({ ...opt, onlyScripted: e.target.checked })} /> 스크립트 있는 문제만</label>
        <label className="check sm"><input type="checkbox" checked={opt.translation} onChange={(e) => setOpt({ ...opt, translation: e.target.checked })} /> 문장별 한국어 번역 포함</label>
        <label className="check sm"><input type="checkbox" checked={opt.memo} onChange={(e) => setOpt({ ...opt, memo: e.target.checked })} /> 메모 · 핵심 표현 포함</label>
        <label className="check sm"><input type="checkbox" checked={opt.pageBreak} onChange={(e) => setOpt({ ...opt, pageBreak: e.target.checked })} /> 주제마다 새 페이지</label>
        {trState && <p className="warn small">{trState}</p>}

        <button className="btn primary block" onClick={() => window.print()} disabled={!total}>PDF로 저장 ({total}문제)</button>
      </aside>

      <div className="paper">
        <div className="cover">
          <Logo size={40} />
          <h1>OPIc 스크립트북</h1>
          <p className="cover-name">{data.student.name}</p>
          <p className="muted">담당 강사 {data.teacher.name} · {today}</p>
          <ol className="toc">
            {sections.map((s, i) => (
              <li key={s.topic.id}><span>{String(i + 1).padStart(2, '0')}</span>{s.topic.title}<em>{s.questions.length}문제</em></li>
            ))}
          </ol>
        </div>

        {sections.length === 0 && <p className="muted pad no-print">선택한 조건에 맞는 스크립트가 없어요.</p>}

        {sections.map((s, i) => (
          <section className={`p-topic ${opt.pageBreak ? 'break' : ''}`} key={s.topic.id}>
            <h2><span>{String(i + 1).padStart(2, '0')}</span>{s.topic.title}{s.topic.category && <small>{s.topic.category}</small>}</h2>
            {s.questions.map((q, qi) => (
              <article className="p-q" key={q.id}>
                <div className="p-q-head">
                  <b>Q{qi + 1}</b>
                  <TypeBadge type={q.qtype} />
                </div>
                <p className="p-q-text">{q.text}</p>
                {q.ko && <p className="p-q-ko">{q.ko}</p>}
                {q.script.trim() ? (
                  <div className="p-script">
                    {splitParagraphs(q.script).map((p, pi) =>
                      opt.translation ? (
                        <div className="p-para" key={pi}>
                          {p.map((sent, si) => (
                            <div className="p-sent" key={si}>
                              <span>{sent}</span>
                              {tr[sent] && <small>{tr[sent]}</small>}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p key={pi}>{p.join(' ')}</p>
                      ),
                    )}
                  </div>
                ) : (
                  <p className="muted p-empty">(스크립트 미작성)</p>
                )}
                {opt.memo && q.memo.trim() && <div className="p-memo"><b>메모</b> {q.memo}</div>}
              </article>
            ))}
          </section>
        ))}
        <footer className="p-foot">OPIcIsGood</footer>
      </div>
    </div>
  );
}
