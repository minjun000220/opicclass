// OPIc Background Survey 구조.
// en 은 문제 템플릿에 들어가는 영어 표현이다.

export const SURVEY_PARTS = [
  {
    id: 'job',
    title: '1. 현재 어느 분야에 종사하고 계십니까?',
    type: 'single',
    options: [
      { id: 'job_company', ko: '사업/회사', en: 'your job' },
      { id: 'job_home', ko: '재택근무/재택사업', en: 'working from home' },
      { id: 'job_teacher', ko: '교사/교육자', en: 'teaching' },
      { id: 'job_military', ko: '군 복무', en: 'military service' },
      { id: 'job_none', ko: '일 경험 없음', en: 'your daily life' },
    ],
  },
  {
    id: 'student',
    title: '2. 현재 학생이십니까?',
    type: 'single',
    options: [
      { id: 'student_yes', ko: '예', en: 'your school' },
      { id: 'student_no', ko: '아니오', en: '' },
    ],
  },
  {
    id: 'residence',
    title: '3. 현재 어디에 살고 계십니까?',
    type: 'single',
    options: [
      { id: 'res_alone', ko: '개인주택이나 아파트에 홀로 거주', en: 'your home' },
      { id: 'res_friends', ko: '친구나 룸메이트와 함께 주택이나 아파트에 거주', en: 'your home' },
      { id: 'res_family', ko: '가족(배우자/자녀/기타 가족)과 함께 주택이나 아파트에 거주', en: 'your home' },
      { id: 'res_dorm', ko: '학교 기숙사', en: 'your dormitory' },
      { id: 'res_barracks', ko: '군대 막사', en: 'your barracks' },
    ],
  },
  {
    id: 'leisure',
    title: '4. 여가 활동으로 주로 무엇을 하십니까?',
    type: 'multi',
    min: 2,
    options: [
      { id: 'l_movies', ko: '영화 보기', en: 'watching movies' },
      { id: 'l_club', ko: '클럽/나이트클럽 가기', en: 'going to clubs' },
      { id: 'l_shows', ko: '공연 보기', en: 'going to performances' },
      { id: 'l_concerts', ko: '콘서트 보기', en: 'going to concerts' },
      { id: 'l_museums', ko: '박물관 가기', en: 'visiting museums' },
      { id: 'l_parks', ko: '공원 가기', en: 'going to parks' },
      { id: 'l_camping', ko: '캠핑하기', en: 'going camping' },
      { id: 'l_beach', ko: '해변 가기', en: 'going to the beach' },
      { id: 'l_sports_watch', ko: '스포츠 관람', en: 'watching sports' },
      { id: 'l_home_improve', ko: '주거 개선', en: 'improving your home' },
      { id: 'l_bars', ko: '술집/바에 가기', en: 'going to bars' },
      { id: 'l_cafe', ko: '카페/커피전문점 가기', en: 'going to cafes' },
      { id: 'l_games', ko: '게임하기 (비디오, 카드, 보드, 휴대폰 등)', en: 'playing games' },
      { id: 'l_sns', ko: 'SNS에 글 올리기', en: 'posting on social media' },
      { id: 'l_texting', ko: '친구들과 문자 대화하기', en: 'texting with friends' },
      { id: 'l_exam_class', ko: '시험 대비 과정 수강하기', en: 'taking test preparation courses' },
      { id: 'l_news', ko: '뉴스를 보거나 듣기', en: 'watching or listening to the news' },
      { id: 'l_tv', ko: 'TV 보기', en: 'watching TV' },
      { id: 'l_reality', ko: '리얼리티 쇼 시청하기', en: 'watching reality shows' },
      { id: 'l_shopping', ko: '쇼핑하기', en: 'going shopping' },
      { id: 'l_drive', ko: '차로 드라이브하기', en: 'going for a drive' },
      { id: 'l_spa', ko: '스파/마사지샵 가기', en: 'going to spas' },
      { id: 'l_job_hunt', ko: '구직 활동하기', en: 'looking for a job' },
      { id: 'l_volunteer', ko: '자원봉사하기', en: 'volunteering' },
    ],
  },
  {
    id: 'hobby',
    title: '5. 취미나 관심사는 무엇입니까?',
    type: 'multi',
    min: 1,
    options: [
      { id: 'h_read_kids', ko: '아이에게 책 읽어주기', en: 'reading to children' },
      { id: 'h_music', ko: '음악 감상하기', en: 'listening to music' },
      { id: 'h_instrument', ko: '악기 연주하기', en: 'playing a musical instrument' },
      { id: 'h_sing', ko: '혼자 노래 부르거나 합창하기', en: 'singing' },
      { id: 'h_dance', ko: '춤추기', en: 'dancing' },
      { id: 'h_writing', ko: '글쓰기 (편지, 단문, 시 등)', en: 'writing' },
      { id: 'h_drawing', ko: '그림 그리기', en: 'drawing' },
      { id: 'h_cooking', ko: '요리하기', en: 'cooking' },
      { id: 'h_pets', ko: '애완동물 기르기', en: 'raising pets' },
      { id: 'h_reading', ko: '독서', en: 'reading' },
      { id: 'h_stocks', ko: '주식 투자하기', en: 'investing in stocks' },
      { id: 'h_newspaper', ko: '신문 읽기', en: 'reading newspapers' },
      { id: 'h_travel_blog', ko: '여행 관련 잡지나 블로그 읽기', en: 'reading travel blogs and magazines' },
      { id: 'h_photo', ko: '사진 촬영하기', en: 'taking pictures' },
    ],
  },
  {
    id: 'sport',
    title: '6. 주로 즐기는 운동은 무엇입니까?',
    type: 'multi',
    min: 1,
    options: [
      { id: 's_basketball', ko: '농구', en: 'playing basketball' },
      { id: 's_baseball', ko: '야구/소프트볼', en: 'playing baseball' },
      { id: 's_soccer', ko: '축구', en: 'playing soccer' },
      { id: 's_football', ko: '미식축구', en: 'playing football' },
      { id: 's_hockey', ko: '하키', en: 'playing hockey' },
      { id: 's_cricket', ko: '크리켓', en: 'playing cricket' },
      { id: 's_golf', ko: '골프', en: 'playing golf' },
      { id: 's_volleyball', ko: '배구', en: 'playing volleyball' },
      { id: 's_tennis', ko: '테니스', en: 'playing tennis' },
      { id: 's_badminton', ko: '배드민턴', en: 'playing badminton' },
      { id: 's_pingpong', ko: '탁구', en: 'playing table tennis' },
      { id: 's_swimming', ko: '수영', en: 'swimming' },
      { id: 's_cycling', ko: '자전거', en: 'riding a bike' },
      { id: 's_ski', ko: '스키/스노보드', en: 'skiing and snowboarding' },
      { id: 's_skate', ko: '아이스 스케이트', en: 'ice skating' },
      { id: 's_jogging', ko: '조깅', en: 'jogging' },
      { id: 's_walking', ko: '걷기', en: 'walking' },
      { id: 's_yoga', ko: '요가', en: 'doing yoga' },
      { id: 's_hiking', ko: '하이킹/트레킹', en: 'hiking' },
      { id: 's_fishing', ko: '낚시', en: 'fishing' },
      { id: 's_gym', ko: '헬스', en: 'working out at the gym' },
      { id: 's_taekwondo', ko: '태권도', en: 'doing taekwondo' },
      { id: 's_class', ko: '운동 수업 수강하기', en: 'taking exercise classes' },
      { id: 's_none', ko: '운동을 전혀 하지 않음', en: '' },
    ],
  },
  {
    id: 'travel',
    title: '7. 휴가나 출장으로 다녀온 경험이 있습니까?',
    type: 'multi',
    min: 1,
    options: [
      { id: 't_biz_domestic', ko: '국내 출장', en: 'domestic business trips' },
      { id: 't_biz_overseas', ko: '해외 출장', en: 'overseas business trips' },
      { id: 't_home_vacation', ko: '집에서 보내는 휴가', en: 'spending vacations at home' },
      { id: 't_domestic', ko: '국내 여행', en: 'traveling domestically' },
      { id: 't_overseas', ko: '해외 여행', en: 'traveling abroad' },
    ],
  },
];

// 4~7번 선택 항목 합계가 12개 이상이어야 한다.
export const MULTI_PART_IDS = ['leisure', 'hobby', 'sport', 'travel'];
export const REQUIRED_MULTI_COUNT = 12;

export const SELF_ASSESSMENT = [
  { level: 1, desc: '10단어 이하의 단어로 말할 수 있습니다.' },
  { level: 2, desc: '기본적인 물건, 색깔, 요일, 음식, 의류, 숫자 등을 말할 수 있습니다. 완벽한 문장은 아니며 간단한 질문도 어렵습니다.' },
  { level: 3, desc: '나 자신, 직장, 친한 사람과 장소, 일상에 대한 기본 정보를 간단한 문장으로 전달할 수 있고 간단한 질문을 할 수 있습니다.' },
  { level: 4, desc: '나 자신, 일상, 일/학교, 취미에 대해 간단한 대화를 할 수 있습니다. 친숙한 주제는 쉽게 문장으로 만들고, 필요한 것을 얻기 위한 질문도 할 수 있습니다.' },
  { level: 5, desc: '친숙한 주제와 가정, 일/학교, 개인·사회적 관심사에 대해 자신 있게 말할 수 있습니다. 과거·현재·미래의 일을 자세히 말하고, 예기치 못한 상황에도 대처할 수 있습니다.' },
  { level: 6, desc: '개인적, 사회적, 전문적 주제에 대해 의견을 제시하며 토론할 수 있고, 어렵고 다양한 주제도 정확하고 자세하게 설명할 수 있습니다.' },
];

// 묶어서 준비하기 쉬운 "추천 조합" (서로 답변 소재를 공유할 수 있는 항목들)
export const RECOMMENDED_PRESETS = [
  {
    id: 'basic',
    name: '기본 추천 (가장 무난한 조합)',
    note: '영화·공연·콘서트·TV는 "관람" 소재로, 공원·걷기·조깅은 "야외 활동" 소재로, 여행 3종은 "여행/휴가" 소재로 묶어 답변을 돌려 쓸 수 있습니다.',
    answers: {
      job: 'job_none',
      student: 'student_no',
      residence: 'res_alone',
      leisure: ['l_movies', 'l_shows', 'l_concerts', 'l_parks', 'l_cafe', 'l_tv'],
      hobby: ['h_music'],
      sport: ['s_walking', 's_jogging'],
      travel: ['t_home_vacation', 't_domestic', 't_overseas'],
    },
  },
  {
    id: 'indoor',
    name: '실내형 조합',
    note: '카페·TV·리얼리티 쇼·음악·요리 등 집과 동네 중심 소재로 준비합니다.',
    answers: {
      job: 'job_none',
      student: 'student_no',
      residence: 'res_family',
      leisure: ['l_movies', 'l_cafe', 'l_tv', 'l_reality', 'l_shopping'],
      hobby: ['h_music', 'h_cooking'],
      sport: ['s_walking', 's_yoga'],
      travel: ['t_home_vacation', 't_domestic', 't_overseas'],
    },
  },
];

export function allOptions() {
  return SURVEY_PARTS.flatMap((p) => p.options.map((o) => ({ ...o, part: p.id })));
}

export function findOption(id) {
  return allOptions().find((o) => o.id === id);
}
