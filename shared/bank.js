// 주제별 기본 문제 은행. 강사가 주제를 만들 때 자동으로 채워 넣을 수 있다.
// 각 문제: [레벨(1~6), 유형, 문제 텍스트]
// 레벨은 OPIc 난이도(Self Assessment)에 맞춘 대략적인 구분이다.
// 모든 문제는 수업용 예시 문항이며 강사가 자유롭게 수정할 수 있다.

import { findOption } from './survey.js';

export const PRESET_TOPICS = [
  {
    key: 'intro',
    title: '자기소개',
    category: '기본',
    questions: [
      [1, 'describe', "Let's start the interview now. Tell me a little bit about yourself."],
      [2, 'describe', 'Tell me about yourself. Where are you from, and what do you do these days?'],
      [3, 'describe', 'Please introduce yourself. Talk about your family, your personality, and what you like to do.'],
      [4, 'routine', 'Tell me about yourself in detail. What kind of person are you, and how do you usually spend your days?'],
      [5, 'compare', 'Introduce yourself, and tell me how your life has changed over the last few years.'],
      [6, 'issue', 'Tell me about yourself and about the goals you have for the future. What are you doing to achieve them?'],
    ],
  },
  {
    key: 'home',
    title: '집/거주지',
    category: '설문',
    questions: [
      [1, 'describe', 'You indicated that you live in a house or an apartment. Tell me about your home.'],
      [2, 'describe', 'Describe your home. What does it look like, and how many rooms does it have?'],
      [3, 'routine', 'What do you usually do at home on weekdays and on weekends?'],
      [4, 'experience', 'Tell me about the changes that have been made to your home since you first moved in.'],
      [5, 'compare', 'Compare the home you lived in as a child with the home you live in now. What are the differences?'],
      [6, 'issue', 'Housing prices have become a big issue in many countries. Talk about the housing problems in your country and what you think should be done about them.'],
    ],
  },
  {
    key: 'neighborhood',
    title: '동네/이웃',
    category: '기본',
    questions: [
      [1, 'describe', 'Tell me about your neighborhood. What is it like?'],
      [2, 'describe', 'Describe the people who live in your neighborhood.'],
      [3, 'routine', 'What do people in your neighborhood usually do on weekends?'],
      [4, 'experience', 'Tell me about a memorable experience you had in your neighborhood.'],
      [5, 'compare', 'How has your neighborhood changed since you first moved there?'],
      [6, 'issue', 'What are some problems in your neighborhood, and how do you think they could be solved?'],
    ],
  },
  {
    key: 'roleplay',
    title: '롤플레이',
    category: '롤플레이',
    questions: [
      // 질문하기 (11번 유형)
      [3, 'rp_ask', "I'd like to give you a situation and ask you to act it out. You want to buy a ticket for a concert. Call the box office and ask three or four questions about the concert."],
      [3, 'rp_ask', "I'd like you to act out a situation. A new cafe has opened in your neighborhood. Call the cafe and ask three or four questions to get information."],
      [3, 'rp_ask', 'You want to join a gym near your home. Call the gym and ask three or four questions about its facilities and membership.'],
      [3, 'rp_ask', 'You are planning a trip and want to book a hotel. Call the hotel and ask three or four questions about the rooms and services.'],
      [4, 'rp_ask', 'Your friend has just moved into a new house. Call your friend and ask three or four questions about the new place.'],
      [4, 'rp_ask', 'You want to rent a car for a weekend trip. Call a car rental company and ask three or four questions to get the information you need.'],
      // 문제 해결 (12번 유형)
      [4, 'rp_solve', "I'm sorry, but there is a problem I need you to resolve. You bought a ticket, but you can't go because of an emergency. Call your friend, explain the situation, and suggest two or three alternatives."],
      [4, 'rp_solve', 'There is a problem. You ordered something online, but the wrong item was delivered. Call the store, explain the situation, and suggest two or three ways to solve it.'],
      [5, 'rp_solve', 'When you arrive at the hotel, they tell you your reservation has been canceled by mistake. Explain the situation to the front desk and offer two or three alternatives.'],
      [5, 'rp_solve', 'You borrowed a camera from your friend, but you broke it while traveling. Call your friend, explain what happened, and suggest two or three ways to make up for it.'],
      [5, 'rp_solve', "You made an appointment with your friend, but you can't make it because something urgent came up at work. Leave a message explaining the situation and suggest other options."],
      [6, 'rp_solve', 'The product you bought last week stopped working, and the store says the warranty does not cover it. Explain the problem to the manager and persuade them to offer a solution.'],
      // 관련 경험 (13번 유형)
      [5, 'experience', 'That is the end of the situation. Have you ever had a similar experience where you had a problem and had to solve it? Tell me what happened and how you dealt with it.'],
      [6, 'experience', 'Have you ever had a situation where your plans were canceled at the last minute? Tell me what happened in detail and how the situation was resolved.'],
      [6, 'experience', 'Tell me about a time when something you bought turned out to be broken or different from what you expected. What did you do about it?'],
    ],
  },
  {
    key: 'social',
    title: '사회적 이슈',
    category: '이슈',
    questions: [
      [4, 'compare', 'How has the way people shop changed compared to ten years ago? Talk about the differences.'],
      [4, 'compare', 'How are the ways young people spend their free time different from how their parents did?'],
      [5, 'compare', 'How has technology changed the way people work? Compare working life in the past and today.'],
      [5, 'issue', 'People in your country seem to be very concerned about their health these days. What kinds of things do they do to stay healthy, and why has this become so important?'],
      [5, 'issue', 'Many people say they do not have enough time for themselves because of work. Talk about work-life balance in your country.'],
      [6, 'issue', 'Smartphones have become a necessity for most people. Discuss both the positive and negative effects they have on society.'],
      [6, 'issue', 'Housing has become very expensive for young people. What are the causes of this problem, and what can be done about it?'],
      [6, 'issue', 'People are increasingly concerned about the environment. What are the biggest environmental issues in your country, and what can individuals do about them?'],
      [6, 'issue', 'Personal information is often leaked online. Why do you think this happens, and how can people protect their privacy?'],
      [6, 'issue', 'Artificial intelligence is being used in more and more areas of life. What are the benefits, and what concerns do people have about it?'],
      [6, 'issue', 'Talk about a recent news story that people in your country were concerned about. Why was it an issue, and what do you think about it?'],
    ],
  },
  {
    key: 'unexpected',
    title: '돌발 주제',
    category: '돌발',
    questions: [
      [2, 'routine', 'Tell me about the recycling system in your country. What do people usually recycle?'],
      [2, 'describe', 'Describe the furniture in your home. What is your favorite piece of furniture, and why?'],
      [3, 'describe', 'Describe the weather in your country. How is it different in each season?'],
      [3, 'describe', 'Tell me about the bank you usually go to. What does it look like, and what do you usually do there?'],
      [3, 'routine', 'How do people in your country usually get around? Tell me about the public transportation.'],
      [3, 'routine', 'What do you usually do to stay healthy? Tell me about your habits.'],
      [4, 'routine', 'Tell me about a holiday that is special in your country. What do people do on that day?'],
      [4, 'experience', 'Tell me about a time you had a problem with a piece of technology. What happened, and how did you solve it?'],
      [4, 'experience', 'Tell me about a memorable meal you had at a restaurant. Where was it, and what made it special?'],
      [5, 'compare', 'How has technology changed the way people communicate? Compare the past and the present.'],
      [5, 'compare', 'How have the appliances people use at home changed over the years?'],
      [6, 'issue', 'What industry is growing fast in your country these days? Why is it growing, and what challenges does it face?'],
    ],
  },
];

// 설문 항목으로부터 기본 문제를 만들어 주는 템플릿.
const SURVEY_TEMPLATES = [
  [1, 'describe', (x) => `You indicated in the survey that you enjoy ${x}. Tell me about ${x}. Why do you like it?`],
  [2, 'routine', (x) => `Describe your routine when it comes to ${x}. When, where, and with whom do you usually do it?`],
  [3, 'experience', (x) => `When did you first become interested in ${x}? Tell me how it all started.`],
  [4, 'experience', (x) => `Tell me about the most memorable experience you have had while ${x}. What happened, and why was it so memorable?`],
  [5, 'compare', (x) => `How has ${x} changed over the years? Compare what it was like in the past with what it is like now.`],
  [6, 'issue', (x) => `What are some issues or concerns that people have related to ${x} these days? Give me your opinion in detail.`],
];

// 몇몇 인기 설문 항목은 템플릿 대신 자연스러운 전용 문항을 쓴다.
const SURVEY_OVERRIDES = {
  l_movies: [
    [1, 'describe', 'You indicated in the survey that you like to watch movies. What kinds of movies do you like? Why?'],
    [2, 'describe', 'Tell me about the movie theater you usually go to. What does it look like?'],
    [3, 'routine', 'What do you usually do before and after you watch a movie? Tell me about your routine.'],
    [4, 'experience', 'Tell me about a memorable movie you saw recently. What was it about, and why was it memorable?'],
    [5, 'compare', 'How have movies changed since you were young? Compare movies from the past with movies today.'],
    [6, 'issue', 'Many people now watch movies on streaming services instead of going to theaters. What do you think about this trend, and how will it affect the movie industry?'],
  ],
  l_parks: [
    [1, 'describe', 'You said you like going to parks. Tell me about a park you often go to.'],
    [2, 'describe', 'Describe the park you like to visit. What does it look like, and what can people do there?'],
    [3, 'routine', 'What do you usually do when you go to the park? Who do you go with?'],
    [4, 'experience', 'Tell me about a memorable experience you had at a park.'],
    [5, 'compare', 'How have parks in your country changed over the years?'],
    [6, 'issue', 'Some people say cities need more green spaces. Do you agree? Explain the benefits and challenges of creating more parks.'],
  ],
  h_music: [
    [1, 'describe', 'You indicated that you enjoy listening to music. What kind of music do you like?'],
    [2, 'describe', 'Who is your favorite singer or composer? Tell me about them.'],
    [3, 'routine', 'When and where do you usually listen to music? What device do you use?'],
    [4, 'experience', 'Tell me how you first became interested in music. How have your tastes changed over time?'],
    [5, 'experience', 'Tell me about a memorable live performance you went to. What happened?'],
    [6, 'issue', 'How has technology changed the way people listen to music? Discuss the positive and negative effects.'],
  ],
  t_home_vacation: [
    [1, 'routine', 'You indicated that you like to spend your vacations at home. Tell me what you usually do.'],
    [2, 'describe', 'Who do you like to see when you have a vacation at home? What do you do together?'],
    [3, 'experience', 'Tell me about your last vacation at home from beginning to end.'],
    [4, 'experience', 'Tell me about a memorable vacation you spent at home. What made it special?'],
    [5, 'compare', 'Compare the vacations you had as a child with the vacations you have now.'],
    [6, 'issue', 'Many people say they feel more tired after a vacation. Why do you think that is, and how can people have a truly relaxing vacation?'],
  ],
  t_overseas: [
    [1, 'describe', 'You indicated that you have traveled abroad. Tell me about a country you have visited.'],
    [2, 'routine', 'What do you usually do to prepare for an overseas trip?'],
    [3, 'experience', 'Tell me about the first time you traveled to another country.'],
    [4, 'experience', 'Tell me about an unexpected or memorable thing that happened while you were traveling abroad.'],
    [5, 'compare', 'How has the way people travel changed compared to the past?'],
    [6, 'issue', 'Some say tourism harms local communities and the environment. What is your opinion, and what can travelers do to reduce the negative effects?'],
  ],
};

export function surveyTopic(optionId) {
  const opt = findOption(optionId);
  if (!opt || !opt.en) return null;
  const questions = SURVEY_OVERRIDES[optionId] || SURVEY_TEMPLATES.map(([lv, type, f]) => [lv, type, f(opt.en)]);
  return { key: optionId, title: opt.ko.replace(/\s*\(.*\)$/, ''), category: '설문', questions };
}

export function getTopicTemplate(key) {
  return PRESET_TOPICS.find((t) => t.key === key) || surveyTopic(key);
}
