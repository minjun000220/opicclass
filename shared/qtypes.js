// 문제 유형. 주제 안에서 문제를 유형별로 표시/필터링할 때 사용한다.
export const QTYPES = [
  { id: 'describe', ko: '묘사', hint: '장소·사람·사물을 설명' },
  { id: 'routine', ko: '루틴', hint: '평소 습관·하는 일' },
  { id: 'experience', ko: '경험', hint: '과거의 특별한 경험' },
  { id: 'compare', ko: '비교', hint: '과거 vs 현재, 변화' },
  { id: 'issue', ko: '이슈', hint: '사회적 이슈·의견' },
  { id: 'rp_ask', ko: '롤플 질문', hint: '정보 요청하기' },
  { id: 'rp_solve', ko: '롤플 해결', hint: '문제 상황·대안 제시' },
  { id: 'etc', ko: '기타', hint: '' },
];

export const QTYPE_MAP = Object.fromEntries(QTYPES.map((t) => [t.id, t]));
export const QTYPE_IDS = QTYPES.map((t) => t.id);
