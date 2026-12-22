// 모의고사 AI 평가표 (공식 성적표처럼 한 장으로). 인쇄·PDF 저장 가능.
const LEVEL_NAME = {
  NL: 'Novice Low', NM: 'Novice Mid', NH: 'Novice High',
  IL: 'Intermediate Low', IM1: 'Intermediate Mid 1', IM2: 'Intermediate Mid 2', IM3: 'Intermediate Mid 3',
  IH: 'Intermediate High', AL: 'Advanced Low',
};
const SKILLS = [['fluency', 'Fluency'], ['grammar', 'Grammar'], ['vocabulary', 'Vocabulary'], ['coherence', 'Coherence']];
const ERRORS = [['tense', 'Tense'], ['sv', 'S-V agreement'], ['plural', 'Use of plurals'], ['prep', 'Use of prepositions'], ['article', 'Use of articles', '(a / the / Ø)']];

const dateOf = (d) => {
  const x = d ? new Date(String(d).replace(' ', 'T') + (/[Z+]/.test(String(d)) ? '' : 'Z')) : new Date();
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

const Bullets = ({ items }) => <ul>{items.filter(Boolean).map((x, i) => <li key={i}>{x}</li>)}</ul>;

export function printReport(el) {
  if (!el) return;
  el.classList.add('printing');
  document.body.classList.add('print-report');
  const done = () => {
    el.classList.remove('printing');
    document.body.classList.remove('print-report');
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  window.print();
  setTimeout(done, 1000);
}

export default function ProfReport({ ai, name, date, mode, reportRef }) {
  const overall = ai.overall?.length ? ai.overall : [ai.summary].filter(Boolean);
  const comp = ai.competency;
  const errs = ai.errors;
  const hasComp = comp && SKILLS.some(([k]) => comp[k]?.good || comp[k]?.improve);
  const hasErr = errs && ERRORS.some(([k]) => errs[k]);
  return (
    <div className="prof-report" ref={reportRef}>
      <div className="pr-bar">
        <b>Proficiency Report (English)</b>
        <span>{mode === 'practice' ? '모의시험 · 연습' : '모의시험'}</span>
      </div>

      <div className="pr-top">
        <div className="pr-level">
          <div className="pr-badge"><span>{ai.grade}</span></div>
          <small>Expected Level</small>
          <strong>{LEVEL_NAME[ai.grade] || ai.grade}</strong>
          {typeof ai.score === 'number' && <small>종합 점수 {ai.score.toFixed(1)} / 9</small>}
        </div>
        <div className="pr-who">
          <div><b>{name || '-'}</b><small>Recipient Name</small></div>
          <div><b>{dateOf(date)}</b><small>Test Date</small></div>
        </div>
        <div className="pr-overall">
          <h4>Overall Analysis</h4>
          <Bullets items={overall} />
        </div>
      </div>

      {!!ai.strengths?.length && (
        <div className="pr-box">
          <div className="pr-tag">Strength</div>
          <Bullets items={ai.strengths} />
        </div>
      )}
      {!!ai.improvements?.length && (
        <div className="pr-box">
          <div className="pr-tag">Weakness</div>
          <Bullets items={ai.improvements} />
        </div>
      )}

      {hasComp && (
        <>
          <h3 className="pr-h">Language Competency Analysis <small>※ 등급을 올리기 위한 핵심 언어 능력 분석</small></h3>
          <div className="pr-comp">
            {SKILLS.map(([k, label]) => (
              <div className="pr-comp-row" key={k}>
                <div className="pr-tag light">{label}</div>
                <Bullets items={[comp[k]?.good, comp[k]?.improve]} />
              </div>
            ))}
          </div>
        </>
      )}

      {hasErr && (
        <>
          <h3 className="pr-h">Error Analysis</h3>
          <table className="pr-err">
            <thead><tr><th>Error Type</th><th>Analysis</th></tr></thead>
            <tbody>
              {ERRORS.map(([k, label, sub]) => (
                <tr key={k}>
                  <td>{label}{sub && <><br />{sub}</>}</td>
                  <td><Bullets items={[errs[k]]} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="pr-foot">이 등급은 AI가 답변 내용을 보고 낸 예상 등급으로, 실제 OPIc(ACTFL) 등급과 다를 수 있어요. 참고용으로만 활용해 주세요.</p>
    </div>
  );
}
