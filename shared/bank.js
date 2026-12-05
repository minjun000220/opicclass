// 주제별 기출 문제 은행. 강사가 주제를 만들 때 함께 넣을 수 있다.
// 각 문제: [유형, 영어 문제, 한국어 요약]
// 유형: D 묘사, R 루틴, E 경험, C 비교, I 이슈, A 롤플 질문, S 롤플 해결
// 같은 주제에서 같은 문제가 여러 세트에 나오면 한 번만 넣는다.

import { findOption } from './survey.js';

const T = { D: 'describe', R: 'routine', E: 'experience', C: 'compare', I: 'issue', A: 'rp_ask', S: 'rp_solve' };

const AVA_APARTMENT = ['A', 'I live in an apartment building in America. Please ask me 3 questions about how my apartment is.', '제가 사는 미국 아파트에 대해 질문 3가지 하기'];
const HOME_COMPARE = ['C', 'In the past 5 or 10 years, discuss how family homes in your area have changed. Describe the differences between family homes today and homes from the time when you were growing up. In detail, what are some of the changing trends in homes you have seen?', '집의 현재와 과거 비교. 트렌드는 어떠한가?'];
const HOME_ISSUE = ['I', 'Housing has become a prevalent topic in the news. Discuss some of the issues that the people in your area are discussing in regard to homes and housing. Identify what some of the greatest challenges or problems have been. What are individuals and different organizations doing to address these concerns and meet these challenges?', '거주지에 대한 사회적 이슈와 그 문제들이 어떻게 다루어지고 있는지'];
const FURNITURE_ASK = ['A', 'Pretend that you want to buy new furniture for your house. Explain to a salesperson what you are looking for.', '가구 구매 관련 점원에게 질문하기'];
const FURNITURE_SOLVE = ['S', 'You discover a problem with the furniture that you bought. Call the store and explain the problem.', '구매한 가구에 문제 있음. 상점에 전화해 상황 설명 후 대안 제시'];

const TOPICS = [
  {
    key: 'intro',
    title: '자기소개',
    category: '기본',
    questions: [
      ['D', "Let's start the interview now. Tell me a little bit about yourself.", '자기소개'],
    ],
  },
  {
    key: 'home',
    title: '집/거주지',
    category: '설문',
    questions: [
      // Set 1 – 집 묘사
      ['D', 'Describe what your home looks like. Explain the floor plan and the number of rooms your home has. Please discuss what your home is like for me.', '[Set 1] 집 묘사'],
      ['R', 'While at home, what is your typical routine? During the week and on the weekends, what types of things do you do?', '[Set 1] 집에서 주로 하는 활동'],
      ['E', 'Problems often happen in homes - unfinished projects, plumbing issues, etc. Discuss some of the issues that have occurred in your home.', '[Set 1] 집에서 생겼던 문제들'],
      ['E', 'Select one of the above mentioned problems and describe to me everything that occurred. When did this happen and what types of things created this problem? Then in detail discuss all of the steps that you did in order to solve this issue.', '[Set 1] 언급한 문제 중 하나를 골라 자세히 설명'],
      AVA_APARTMENT,
      FURNITURE_ASK,
      FURNITURE_SOLVE,
      ['E', 'Have you ever had a problem with something you purchased for your house? Talk about what the problem was and how you solved the problem.', '[Set 1] 집에 필요한 물건을 샀는데 문제가 있었던 경험과 해결'],
      HOME_COMPARE,
      HOME_ISSUE,
      // Set 2 – 집안일
      ['D', 'What are the various responsibilities in your home? Identify who is responsible for what tasks. Explain how things get accomplished.', '[Set 2] 집에서 해야 하는 일 묘사'],
      ['R', 'How do you traditionally handle your responsibilities?', '[Set 2] 집안일 처리 방법'],
      ['E', 'As a child, discuss what responsibilities you had while you were at home. What specific responsibilities were assigned to you and how did you handle them?', '[Set 2] 어릴 때 집에서 맡았던 일'],
      ['E', 'Do you recall a specific instance as a child when you were asked to do a task and you did not do it? Provide details as to what you were supposed to do, what happened in regard to this situation, and why you could not complete it.', '[Set 2] 어릴 때 부탁받은 일을 못 했던 경험'],
      ['A', 'You want to have another family come to your house for lunch. Please ask the other members of your family several questions, so that you can decide the best date and time for your acquaintances to visit.', '[Set 2] 지인 초대를 위해 가족에게 정보 요청'],
      ['S', "Unfortunately, on the morning of the day you were going to have lunch with your friend's family, one member of your family becomes sick. Leave a message on your friend's voicemail, and tell them the problem. Then give them a few suggestions for meeting up in the future.", '[Set 2] 가족이 아파서 초대가 불가능 → 상황 설명 후 대안 제시'],
      ['E', "Can you remember a time when something similar occurred in your life? Has it ever been necessary for you to alter your plans because you needed to help one of your family members? I'd like you to describe for me what happened, with as many details as you can.", '[Set 2] 가족을 돕기 위해 계획을 바꿨던 경험'],
      // Set 3 – 방 + 가족
      ['D', 'Which room in your house do you spend the most time in? Describe it to me.', '[Set 3] 가장 많은 시간을 보내는 방 묘사'],
      ['R', 'How do you spend time with your family in your house? Describe how you spend time with your family in your house.', '[Set 3] 집에서 가족과 보내는 일상'],
      ['C', 'Talk about your childhood home. Describe how it has changed over the years.', '[Set 3] 어린 시절 집과 그 이후 변한 점'],
      ['E', 'Talk about a memorable experience you have had with family members in your house. What made this experience special or unique?', '[Set 3] 집에서 가족과 겪은 인상적인 경험'],
      ['A', 'One of your relatives is going on a trip. You have told the family member that you will take care of his or her duties at his/her home. Make a telephone call to your relative. Ask several questions so that you can find out all the information you need.', '[Set 3] 여행 가는 친척 집을 봐주기 위한 정보 요청'],
      ['S', "When you arrive at your family member's home, you discover that the house is locked and the key is not where you were told it would be. Make a telephone call to your family member's hotel. Leave a message telling him/her what has occurred. Offer several ways you can clear up the situation.", '[Set 3] 친척 집이 잠겨 못 들어감 → 상황 설명 후 대안 제시'],
      ['E', "Can you remember a time when you told an acquaintance or relative that you would do something for them, and then were unable to do it? I'd like to hear about what happened, from start to finish. Describe for me what you told them you'd do, what occurred, and how the problem was fixed.", '[Set 3] 가족·지인을 돕기로 했는데 못 했던 경험'],
    ],
  },
];

// 설문 항목별 기출 (key 는 shared/survey.js 의 항목 id)
const SURVEY_BANK = {
  l_movies: [
    ['D', 'What types of movies do you enjoy seeing?', '즐겨 보는 영화 종류'],
    ['R', 'What do you typically do when going to see a movie? Discuss what you can do before and after going to the movie. Who do you typically go to movies with?', '영화 보기 전후에 주로 하는 일'],
    ['E', 'Reflect back to the last movie that you recently went to. Discuss all of the things that happened on that particular day - before, during, and after the movie.', '최근 영화 본 경험'],
    ['E', 'Who is your favorite actor or actress? Describe a particular story about something this person did which you heard about in the news. Begin with some details about the actor or actress and then describe all the details of what occurred - in particular, tell me about the things that made this experience so memorable to people who like movies.', '좋아하는 배우 관련 에피소드'],
    ['A', 'I also enjoy watching movies. Ask me 3-4 questions about the type of movies I like to watch.', 'Ava가 좋아하는 영화에 대해 질문하기'],
    FURNITURE_ASK,
    FURNITURE_SOLVE,
    ['E', 'Have you ever experienced something similar? Have you had reservations or bought tickets and had something go wrong? Discuss this experience. Provide background as to where and when this experience occurred and who was there with you. Most importantly, discuss the details of this incident and what you did to resolve this.', '예매·티켓 구매 관련 문제 경험'],
    ['C', 'How do the movies today compare to those that you saw while you were growing up? Discuss how movies have changed. Identify the similarities and differences between them.', '영화의 과거와 현재 비교'],
    ['I', 'What topics or issues regarding movies do you discuss when talking with your friends or family members? Why are these issues interesting to your friends? And why are they so important?', '영화 관련 사회적 이슈'],
  ],
  l_parks: [
    ['D', 'Do you have a favorite park? Describe this park by telling me what it looks like.', '좋아하는 공원 묘사'],
    ['R', 'Discuss some of the things that you do when going to the park. What does a typical visit to the park consist of?', '공원에서 주로 하는 활동'],
    ['E', 'Describe your experience the last time you went to the park. In detail, explain which park you went to, what you did while there, and who went there with you. What went on during your visit?', '최근 공원에 갔던 경험'],
    ['E', 'Explain to me the story of an experience you had while going to a park. Maybe something comical, unexpected or interesting happened. Tell me all about that memory. Begin with some background about when and where this occurred, who you were with and what you were doing. And then describe to me the story of what happened that day to make that trip so unforgettable.', '공원에서 생긴 에피소드'],
    ['A', 'I enjoy going to the park as well. Please ask me 4 questions to learn more about the park I go to.', 'Ava가 가는 공원에 대해 질문하기'],
    ['A', "I would like to give you a situation and ask you to act it out. Imagine that your friend left a message asking you to go with her to the park. Call her back and ask her 3 or 4 questions to get more information.", '공원 가자는 친구에게 정보 요청'],
    ['S', "I'm sorry but there is a problem which I need you to resolve. Your friend tells you that she would like you to come and pick her up in an hour. But you already have a commitment at that time. Explain in detail why you can't go in an hour, and offer 2 or 3 alternatives.", '한 시간 후 데리러 갈 수 없음 → 상황 설명 후 대안 제시'],
    ['E', 'Discuss one of your memorable experiences while visiting a park. Perhaps something wonderful, unexpected, or humorous happened. Explain this experience in detail. Who were you with, when and where did this situation take place, and what types of things did you do while there? Explain what things went on that day that made it particularly memorable.', '공원에서 생긴 인상적인 에피소드'],
    ['C', 'Compare the activities that children do at the park as opposed to what the adults do while at parks. Discuss the many facilities at parks that are intended to accommodate both children and adults alike.', '아이와 어른의 공원 활동·시설 비교'],
    ['I', "Take a minute to discuss issues facing today's parks. What are the largest challenges faced by public parks these days? Discuss what has caused these concerns. Explain some of the steps that are being taken to address these issues and to protect the parks or the people who enjoy them.", '공원이 겪는 문제, 원인과 해결 방안'],
  ],
  l_beach: [
    ['D', 'Do you have a favorite beach? Describe this beach by telling me what it looks like.', '좋아하는 해변 묘사'],
    ['R', 'Discuss some of the things that you do when going to the beach. What does a typical visit to the beach consist of?', '해변에서 주로 하는 활동'],
    ['E', 'Describe your experience the last time you went to the beach. In detail, explain which beach you went to, what you did while there, and who went there with you. What went on during your visit?', '최근 해변에 갔던 경험'],
    ['E', 'Explain to me the story of an experience you had while going to a beach. Maybe something comical, unexpected or interesting happened. Tell me all about that memory. Begin with some background about when and where this occurred, who you were with and what you were doing. And then describe to me the story of what happened that day to make that trip so unforgettable.', '해변에서 있었던 에피소드'],
    ['A', 'I enjoy going to the beach as well. Please ask me 3 questions to learn more about the beach that I go to.', 'Ava가 좋아하는 해변에 대해 질문하기'],
    ['A', "You and your friend are planning to go on a trip to the beach this weekend. Call your friend and ask 3 to 4 questions regarding the trip you're planning.", '해변 여행을 위해 친구에게 정보 요청'],
    ['S', "You have just found out that the weather at the beach you're planning to go to is not going to be good this coming weekend. Call your friend and tell him/her about the weather and give 2 to 3 alternatives.", '날씨 때문에 해변에 갈 수 없음 → 대안 제시'],
    ['E', 'Discuss one of your memorable experiences while visiting a beach. Perhaps something wonderful, unexpected, or humorous happened. Explain this experience in detail. Who were you with, when and where did this situation take place, and what types of things did you do while there? Explain what things went on that day that made it particularly memorable.', '해변 관련 인상적인 에피소드'],
    ['C', 'Compare two different beaches that you have gone to. Provide several details regarding each beach. Discuss some of the similarities and differences between them.', '가 본 두 해변 비교'],
    ['I', 'Currently, what are some of the concerns that people are talking about related to the preservation and enjoyment of beaches? Discuss some of these concerns. What is the cause of these problems? How are these problems being addressed?', '해변 보호 관련 이슈, 원인과 해결'],
  ],
  l_cafe: [
    ['D', 'Do you have a favorite coffee shop? Describe this coffee shop by telling me what it looks like and where it is located. Please discuss this coffee shop for me.', '좋아하는 커피숍 묘사'],
    ['R', 'Discuss some of the things that you do when going to a coffee shop. What does a typical visit to the coffee shop consist of?', '커피숍에서 주로 하는 활동'],
    ['E', 'Reflect upon the first time you went to your favorite coffee shop. How did you find out about this coffee shop initially? When did you go? Did you go alone or with friends? Why did you go to the coffee shop? Discuss your first visit in detail.', '좋아하는 커피숍 첫 방문 경험'],
    ['E', 'Please describe to me an experience that you had at a coffee shop that stands out in your mind because something exciting or surprising occurred. I would like to know everything about that experience. Explain to me everything about what occurred and what made the memory so memorable.', '커피숍에서 있었던 에피소드'],
    ['A', 'I also enjoy going to a coffee shop. Ask me 3 to 4 questions about the coffee shop I prefer in order to gain as much information as you can.', 'Ava가 좋아하는 커피숍에 대해 질문하기'],
    ['A', "You'd like to get coffee from a new coffee shop that has opened nearby. Call the coffee shop and ask 3 to 4 questions about their menu and how to order your coffee.", '새로 연 커피숍에 정보 요청'],
    ['S', 'You have had your coffee delivered to your house. When you got your coffee, you find out that you got the wrong order. Call the manager of the coffee shop, explain your situation and give 2 to 3 alternatives to solve the problem.', '잘못 배달된 주문 → 상황 설명 후 대안 제시'],
    ['E', "Tell me about an unsatisfactory experience you've had at a coffee shop. When and where was it? Who were you with? What were you not happy with? Tell me about the experience in detail and explain why it was unsatisfactory.", '커피숍에서 만족스럽지 못했던 경험'],
    ['C', 'Over the last few years, what types of changes or developments have you observed in coffee shops? Explain what types of things have brought about these changes.', '커피숍의 과거와 현재 비교'],
    ['I', 'When friends and family evaluate coffee shops as far as what they like and dislike, what are some of the issues that they discuss most frequently? How do some of these issues influence their experience at a coffee shop?', '커피숍 관련 이슈'],
  ],
  h_music: [
    ['D', 'Explain the types of music you enjoy listening to. Discuss some of your favorite composers and or musicians.', '즐겨 듣는 음악 종류, 좋아하는 음악가'],
    ['R', 'Explain where and when you typically go to listen to music. Do you attend concerts or do you enjoy music by listening to the radio? Explain the many diverse ways that you enjoy music.', '언제 어디서 어떻게 음악을 듣는지'],
    ['E', 'Explain when you initially gained an interest in music. What types of music did you initially enjoy? Trace and discuss your musical interest from childhood until now.', '음악에 관심을 갖게 된 계기, 취향 변화'],
    ['E', 'Could you think back to a particularly memorable time when you heard live music? Describe that experience in detail. When was it, where were you, who were you with, who did you hear, what happened, and specifically what made that performance so unforgettable or unique.', '라이브 음악 관련 인상적인 경험'],
    ['A', "I'm a violinist in an orchestra. In order to learn more about my violin playing, ask me 3 to 4 questions.", 'Ava의 바이올린 연주에 대해 질문하기'],
    ['A', 'You have decided that you want to buy an MP3 player. A friend of yours is particularly knowledgeable about them. Contact this friend and ask three to four questions to gain more information about purchasing an MP3 player.', 'MP3 구입을 위해 친구에게 정보 요청'],
    ['S', 'You borrowed an MP3 player from this friend, but you unfortunately broke it. Contact your friend and describe how it broke and its current condition. Then suggest two or three ways that you can get another working MP3 player for your friend as quickly as possible.', '빌린 MP3를 망가뜨림 → 상황 설명 후 대안 제시'],
    ['E', 'Discuss an experience where you have had some sort of equipment that broke or was not working properly. Provide the background surrounding this situation and describe what happened. And how did this situation become resolved?', '장비가 고장 났던 경험과 해결'],
    ['C', 'Select two different composers or types of music. Explain both of these in as much detail as possible. Compare these in regard to their similarities and differences.', '두 음악가/음악 장르 비교'],
    ['I', 'Identify and explain some of the new technological advancements, electronic gadgets, or equipment that people who enjoy music are currently interested in. What types of things are they discussing? Describe some of the new products that they are excited about and why.', '음악 관련 신기술·기기 이슈'],
  ],
  h_cooking: [
    ['D', 'Discuss several of the things you like to cook and explain why you enjoy cooking such things.', '즐겨 하는 요리와 이유'],
    ['R', 'Summarize the steps involved in preparing a meal.', '요리하는 과정'],
    ['E', 'Reflect upon the last special meal that you prepared. Provide an explanation about this dinner. When and where did you prepare this meal? Who were you preparing this meal for? Discuss this meal from the beginning to the end.', '최근 특별한 요리를 했던 경험'],
    ['E', 'Cooking is something you become good at slowly with experience. Describe to me one memory you have about when you attempted to cook or fry something, and it did not turn out exactly as you had wanted! Explain the whole story to me from start to finish, and then tell me why it is so unforgettable to you and what you gained from learning how to cook.', '요리가 뜻대로 안 됐던 기억'],
    ['A', 'I enjoy cooking Italian food. Ask me three to four questions so that you can learn more about the Italian food.', 'Ava의 이탈리아 요리에 대해 질문하기'],
    ['A', 'A friend of yours is having a dinner party and asks that you bring something. Pose three to four questions to this person about what you need to bring.', '디너 파티에 가져갈 음식에 대해 정보 요청'],
    ['S', 'While putting the food together that you made to bring to the dinner party, you accidentally drop the dish. Contact your friend to leave a detailed message that explains what occurred and provide two or three possible solutions for this particular mishap.', '음식을 떨어뜨림 → 상황 설명 후 대안 제시'],
    ['E', 'Identify a time when you have been asked to cook for a friend or relative. Discuss one of those experiences. Include the details that made this experience memorable, humorous, or unusual.', '친구·가족을 위해 요리했던 에피소드'],
    ['C', 'Discuss in detail how the dishes from your country are unique or different in comparison to those from other countries. Compare the two by discussing the similarities and differences between them.', '한국 음식과 다른 나라 음식 비교'],
    ['I', 'Fresh water and food are vital for people throughout the world. Reflect upon a news story that you can recall that dealt with poor water or food. Discuss the problem and cause of either of these. What steps were taken to address the issue? Provide details regarding this situation.', '물·음식 관련 사회적 이슈'],
  ],
  h_sing: [
    ['D', 'What types of music or songs do you enjoy singing?', '즐겨 부르는 노래 종류'],
    ['R', 'Describe your singing routines. Do you sing often? When and where do you typically find yourself singing? Provide several details about the things you do when singing.', '노래 부르기 루틴'],
    ['E', 'How did you become involved with singing? Was there something in particular that sparked your interest in it? Who taught you how to do this? When and where did you sing? Describe your initial as well as current interest and development in the area of singing.', '노래를 시작한 계기'],
    ['E', "Please tell me a story about one experience that you've had while singing - perhaps this was a time when you sang or performed in front of an audience, or when something comical, embarrassing, or surprising happened? Describe to me all the details of your memory and then tell me why it was such an extraordinary experience.", '노래 관련 에피소드'],
    ['A', 'I also enjoy singing. Ask me three or four questions to learn more about my singing.', 'Ava의 노래 부르기에 대해 질문하기'],
    ['A', 'You hope to take some singing lessons. Contact the music school in order to ask three to four questions to determine what you need to know about them.', '노래 강습에 대해 음악 학원에 정보 요청'],
    ['S', 'You have determined that you will have to miss your next few singing lessons. Contact the singing coach, provide details as to why you will have to miss them, and suggest two to three options in order to make up these classes.', '강습에 결석하게 됨 → 이유 설명 후 보충 대안 제시'],
    ['E', 'Reflect upon a singing experience that you have had - perhaps a time when you performed or sang in front of others or when something humorous, unexpected, or embarrassing occurred. Discuss the details of the experience and explain why it was unforgettable.', '노래 관련 인상적인 에피소드'],
    ['C', 'Identify and describe two different singers you are familiar with. Compare the similarities and differences between them.', '두 가수 비교'],
    ['I', 'Singers are considered celebrities today and are often recognized in the news or on TV. Reflect upon a story you have recently heard about regarding a singer involving his/her work, personal life, experience, or some other event that happened to him/her. Provide a detailed account of the story you read or heard.', '최근 들은 가수 관련 뉴스'],
  ],
  s_jogging: [
    ['D', 'Where do you normally jog? Where do you go jogging and what does this area look like? Provide several details.', '주로 조깅하는 장소 묘사'],
    ['R', 'Discuss the things you do when jogging. What steps do you take in preparation? Do you jog alone or with others? What do you do while jogging? (Listen to music, etc.)', '조깅 준비와 조깅할 때 하는 일'],
    ['E', 'When did you initially become interested in jogging? Did someone or something in particular get you interested in jogging? Is there anything that you need to do in preparation to start jogging? Explain how your jogging style has changed or developed through the years.', '조깅을 시작한 계기, 스타일 변화'],
    ['E', 'Tell me about one experience you had while jogging that stands out in your mind, maybe a time when something funny or unexpected happened, or simply a very enjoyable or recent experience. First give me some background about when and where this took place, and then tell me what happened to make the experience so memorable or enjoyable for you.', '조깅 관련 에피소드'],
    ['A', 'I personally go jogging every morning. Ask me 3 to 4 questions about the place where I go jogging.', 'Ava가 조깅하는 곳에 대해 질문하기'],
    ['A', 'A friend asked you to go for a jog. Ask your friend three to four questions about these plans.', '조깅 가자는 친구에게 정보 요청'],
    ['S', 'Unfortunately, you just found out that you will be unable to join your friend as planned. Contact your friend and explain why you will not be able to join him/her. Finally, offer two to three options to solve this issue.', '조깅에 못 가게 됨 → 상황 설명 후 대안 제시'],
    ['E', 'Is there a particular jogging experience that stands out? Perhaps it was something unusual, enjoyable, or humorous. When and where did this experience take place and what made it particularly memorable?', '조깅 관련 특별했던 에피소드'],
    ['C', 'Compare jogging to other types of sporting activities like volleyball, basketball, or golf. What are some of the similarities between them? The differences? Provide a detailed comparison of these two activities.', '조깅과 다른 운동 비교'],
    ['I', 'Is jogging dangerous to joggers in any way? Explain some of the injuries that joggers can sustain. What are some of the steps that can be taken to avoid such injuries?', '조깅 부상과 예방'],
  ],
  s_walking: [
    ['D', 'Describe the locations where you usually take a walk. Explain what the places look like where you walk.', '주로 걷는 장소 묘사'],
    ['R', 'Explain how far you usually walk. How long does it usually take you to go for a walk? Do you walk daily, weekly, etc.? Discuss your walking routine.', '걷기 루틴 (거리, 시간, 빈도)'],
    ['E', 'Explain when you started walking consistently on a regular basis. Why did you start walking?', '규칙적으로 걷기 시작한 시기와 이유'],
    ['E', 'Have you ever had a particularly memorable experience while walking? Where and when did this happen? Who were you with? What happened during this walk? What particular things did you see? Discuss this experience from start to finish.', '걷기 중 인상적인 경험'],
    ['A', 'Ask me 4 questions about the specific locations where I enjoy walking.', 'Ava가 걷는 장소에 대해 질문하기'],
    ['A', 'Your friend tells you he/she is going walking. He/She asks you to come walking too. Make several inquiries to learn more about the walk.', '같이 걷자는 친구에게 정보 요청'],
    ['S', 'As you are walking, your friend tells you he/she wants to walk further, but you cannot. Tell your friend why you are unable to walk more. Give him/her some suggestions as to what you can do next.', '더 걸을 수 없는 이유 설명 후 대안 제시'],
    ['E', "Do you remember a time when you were out for a walk and something occurred that made you turn around or change your course? I'd like to hear about a walk like this. Tell me all about it, from start to finish. Who were you with? Where were you, and when was the walk? Why did you need to change your route or reverse your walk?", '걷다가 돌아오거나 경로를 바꿨던 경험'],
    ['C', 'In comparison to past times, are people in your country walking more or less frequently? Why have people decided to walk more or less often than they did previously?', '과거와 비교해 사람들이 더/덜 걷는지'],
    ['I', 'Walking is considered to be a healthy activity. Examine the social, physical, and mental benefits of walking. In comparison to other sports, what are the advantages of walking?', '걷기의 사회적·신체적·정신적 이점'],
    // 추가 세트 (역할극)
    ['A', 'You decide to buy some shoes for walking. You make a telephone call to a shop that sells sport shoes. Ask several questions, so that you can learn whether they have the sort of shoes you need.', '[추가] 걷기용 신발 구입 정보 요청'],
    ['S', 'When you go for a walk with your new shoes, you are dissatisfied. Bring the shoes back to the shop, and tell the salesperson what has happened. Provide several options for fixing the problem.', '[추가] 새 신발이 불만족 → 점원에게 설명 후 대안 제시'],
    ['E', "I'd like to hear about a time when you needed to return a product with which you were unsatisfied. Please describe for me that experience, with as much detail as possible. What did you purchase? Why were you not happy with it? What did you do to satisfactorily resolve the problem?", '[추가] 불만족스러운 물건을 반품했던 경험'],
  ],
  s_hiking: [
    ['D', 'Describe one of your favorite hiking or trekking courses. Where is it? What do you like so much about it?', '좋아하는 하이킹 코스 묘사'],
    ['R', 'How long does it usually take to hike your favorite course? How do you get there? What types of things do you typically do while on this course?', '코스 소요 시간, 가는 방법, 하는 일'],
    ['E', 'What sparked your interest in hiking or trekking? When did you start participating in this activity? Discuss what you particularly liked about hiking. Explain how you initially became interested in this sport and how this interest has grown further over the years.', '하이킹을 시작한 계기'],
    ['E', 'Discuss one of the most unforgettable hikes you have ever been on. Why was it particularly memorable? Where and when did you go? Who did you go with? What went on during the hike? Discuss the details of this hiking trip from start to finish.', '가장 인상적이었던 하이킹'],
    ['A', 'You have never gone hiking before, but you have friends who love hiking. They want to take you on a hike. Ask them several questions, so that you can thoroughly prepare for the adventure.', '하이킹 가자는 친구에게 정보 요청'],
    ['S', 'You take a break on the hiking trail. When you do so, you realize that you have lost your cell phone. Tell your friends what has happened, and suggest a few ways to straighten out the situation.', '하이킹 중 휴대폰 분실 → 상황 설명 후 대안 제시'],
    ['E', 'Can you think back to a time when something similar happened to you? Have you ever misplaced something quite significant or costly? Please tell me all about what happened. First tell me the surrounding circumstances - when and where did it occur? Who was involved? Please describe to me the situation of what happened and what was lost. What did you do to try to find the missing item? Please explain to me what eventually happened.', '중요한 물건을 잃어버린 경험'],
    ['C', 'Discuss whether hiking trails have become more crowded than they were before. Are some of the more popular ones overused? Over the years, have there been any changes that you have noticed in regard to hiking and trekking?', '하이킹의 과거와 현재 변화'],
    ['C', 'Doctors are constantly suggesting that people exercise more frequently. In detail, discuss the reasons why hiking and trekking are effective forms of exercise for adults. Compare and contrast hiking and trekking to other forms of exercise.', '하이킹이 효과적인 이유, 다른 운동과 비교'],
  ],
  s_gym: [
    ['D', 'In detail, discuss what your gym or health club is like. Where is the facility located? What does it look like? What types of things does the club have to offer its patrons?', '다니는 헬스장 묘사'],
    ['R', 'Discuss your usual routine when you go to the gym or health club. What do you typically do when you go there, and when do you go, how do you prepare before and once you get there?', '헬스장 루틴'],
    ['E', 'What sparked your interest in working out and going to health clubs? Reflect upon and discuss in detail your first experience when attending a health club.', '운동을 시작한 계기, 첫 헬스장 경험'],
    ['E', 'Please describe to me an experience you had when you went to a health club or to a gym that you remember quite well. This might be a very recent or exciting experience, or perhaps it was when something surprising or interesting happened. Explain the whole experience to me from start to finish.', '헬스장에서 있었던 에피소드'],
    ['A', 'I go to a really fun gym. Please ask me 3 questions about my gym to find out if you would like to go to my gym as well.', 'Ava의 헬스장에 대해 질문하기'],
    ['A', 'You are interested in joining a new gym or health club that has recently opened in the area. Contact the manager in order to ask three to four questions that will allow you to become more familiar with this gym or health club.', '새로 생긴 헬스장에 정보 요청'],
    ['S', 'You made an appointment with a friend in order to visit a new gym or health club this afternoon. However, you realized that you will be unable to go there with your friend today. Leave a voicemail message for him/her in order to explain the situation and propose two to three possible alternatives so that you can reschedule this appointment.', '친구와 헬스장 약속을 못 지킴 → 대안 제시'],
    ['E', 'Have you ever needed to adjust plans that you had with a friend for some reason? What were you initially planning to do, and what were the reasons why you needed to change these plans? Discuss this situation in detail and describe what the outcome was in the end.', '친구와의 계획을 바꿨던 경험'],
    ['C', 'Compare two different gyms or health clubs that you have attended. Discuss both the similarities and differences between these two facilities. Which did you prefer and why?', '다녀 본 두 헬스장 비교'],
    ['I', 'In discussing gyms or health clubs, what types of issues are talked about? Select one of these issues. Provide some information on the issue and explain why it is of particular interest or concern to people.', '헬스장 관련 이슈'],
  ],
  t_home_vacation: [
    ['D', 'Identify the people you enjoy seeing and spending time with while on vacation.', '휴가 때 함께 시간을 보내는 사람들'],
    ['R', 'What are some of the activities you enjoy doing with the people you visit or see while on vacation?', '휴가 때 그 사람들과 즐겨 하는 활동'],
    ['E', 'Specifically discuss the things that you did while on the last vacation that you spent at home. Give me a detailed description of what you did from the beginning to the end of the day, of all the activities you participated in, and all of the people you saw that day.', '최근 집에서 보낸 휴가'],
    ['E', 'While on vacation, would you discuss an unexpected, unusual, or satisfying experience you had? Explain all of the details of that experience. Discuss what occurred. Who was involved? Why was this experience so unforgettable?', '휴가 중 에피소드'],
    ['A', 'Now ask me 4 questions about the people I enjoy spending time with while on vacation.', 'Ava가 휴가 때 함께하는 사람들에 대해 질문하기'],
    ['A', 'You are on vacation, and you want to go to see a performance. You need two tickets. Call the ticket office. Make several inquiries, so that you can get all the information necessary for buying tickets.', '공연 티켓 구매를 위해 매표소에 정보 요청'],
    ['S', 'Unfortunately, you realize that you are ill on the day of the performance. Make a telephone call to your friend, and tell him/her what has happened. Offer two other solutions for this situation.', '공연 당일 아픔 → 친구에게 상황 설명 후 대안 제시'],
    ['E', 'Was there ever a time when you bought a ticket or made plans and then realized that you could not go to the event? When did this occur, and what were the circumstances? Please describe to me everything you can about the situation, and tell me how you tried to fix it.', '티켓을 샀는데 못 갔던 경험'],
    ['C', 'Explain how most people choose to spend vacation time in your country. Compare this to the ways in which people spent their vacations while you were growing up. Are people vacationing in different ways? How and why have things changed in regard to vacationing these ways?', '휴가 방법의 과거와 현재 비교'],
    ['I', "Experts believe that vacations are vital for everybody. Discuss the benefits and importance of vacationing to relationships, personal growth, and one's health.", '휴가의 장점과 중요성'],
  ],
  t_domestic: [
    ['D', 'Discuss a few of the places you enjoy travelling to and the reasons why you like going there.', '즐겨 가는 여행지와 이유'],
    ['R', 'Explain some of the steps that you take in preparation for a trip.', '여행 준비 과정'],
    ['E', 'Reflect upon some of the trips that you went on during your younger years. Explain where you went, who went on the trips with you, and the things that you saw while on the trip.', '어렸을 때 갔던 여행'],
    ['E', 'Traveling to different places can lead to different kinds of interesting, comical, or surprising experiences. Please describe to me one travel experience that you had which was rather memorable. Begin by explaining to me when this happened, where you were, and who accompanied you. Next tell me about the things that occurred which made that experience so memorable.', '국내 여행 중 에피소드'],
    ['A', 'I like to travel around my own country as well. Please ask me three questions about why I like traveling in America so much.', 'Ava가 미국 여행을 좋아하는 이유에 대해 질문하기'],
    ['A', 'You hope to go on a trip within your own country. Contact the travel agent and ask three to four questions in order to gather the information that you need.', '국내 여행을 위해 여행사에 정보 요청'],
    ['S', 'You have purchased and booked a non-refundable airline ticket. Unfortunately, however, something has come up which will prevent you from traveling the following week. Contact your travel agent, explain what has occurred, and suggest two to three resolutions to this problem.', '환불 불가 티켓인데 여행을 못 감 → 대안 제시'],
    ['S', 'The travel agent states that the vacation plans you desire are not available for the dates you specified. Contact your friend, explain the situation by leaving a message, and present two or three alternatives.', '[추가] 원하는 날짜에 여행 불가 → 친구에게 대안 제시'],
    ['E', 'Can you recall a difficulty you had in making plans for a vacation? Discuss the details of this experience and explain what you had to do to resolve the situation.', '휴가 계획을 세울 때 겪었던 어려움'],
    ['C', 'Many believe that travelling has become more of a struggle in the last 5 years. Discuss the changes you have noted while travelling. How are travelers and the travel experience in general affected by these changes?', '여행의 과거와 현재 비교'],
    ['I', 'When people discuss travel, what are the main concerns that they present or focus on? What has caused such concerns? How are these concerns being addressed for the future?', '여행 관련 우려와 해결 방향'],
  ],
  t_overseas: [
    ['D', 'Discuss a city or country that you have visited on vacation. What does this place look like, where is it located, what are the people like, and what else is unique about it?', '휴가 때 가 본 도시·나라 묘사'],
    ['R', 'When on vacation in another country, discuss the activities you like to do.', '해외에서 즐겨 하는 활동'],
    ['E', 'Describe for me your first trip to another country. When was the trip? Where did you go? Who did you go with and what did you do? Describe that experience for me in as much detail as possible.', '첫 해외여행'],
    ['E', 'Sometimes an extraordinary event happens while one is traveling. I am interested to see if you have ever experienced anything eventful or surprising during a trip of yours. Please tell me the details of that experience. Begin by describing to me when and where you were traveling. Then explain to me all the particular details of that memory, especially about what exactly happened that made the trip so memorable.', '해외여행 중 에피소드'],
    ['A', 'I like to visit Canada sometimes. Please ask me 3 questions about why I like to go to Canada.', 'Ava가 캐나다를 좋아하는 이유에 대해 질문하기'],
    ['A', 'You will be going on a trip next month, so you will need to make some travel arrangements. Contact the travel agency in order to ask three to four questions to gather the information necessary in order to plan your trip.', '여행 준비를 위해 여행사에 정보 요청'],
    ['S', 'Upon arrival at the airport, you are informed that your flight has been canceled and that there are no other flights available because they are booked. Contact your travel agency, discuss this situation, and suggest some possible resolutions for this predicament.', '항공편 취소 → 여행사에 상황 설명 후 해결책 제시'],
    ['E', 'Has a similar situation ever happened to you when you have been placed in the position of dealing with the problems associated with a canceled flight? Discuss this situation in detail by explaining where and when it took place and what happened during the course of the experience.', '항공편 취소 문제를 해결했던 경험'],
    ['C', 'Over the years, discuss the ways that travelling to other countries has changed. Has it become easier or more difficult to do so? Discuss this experience in the past and the changes you have seen nowadays in detail.', '해외여행의 과거와 현재 비교'],
    ['I', 'In traveling to different countries, discuss some of the things that travelers are most interested in experiencing or seeing. What is the relevance of these things to the travelers?', '여행객들이 해외에서 경험하고 싶어 하는 것'],
    // 추가 세트 (역할극)
    ['A', 'Imagine that you are taking a vacation to New York City. Right now you are at a car rental company because you need to rent a car. Imagine that you are speaking to the person who works at the car rental company. Please ask him 3 or 4 questions about renting a car for a week.', '[추가] 뉴욕 렌터카 회사에 일주일 대여 관련 질문'],
    ['S', "Well, I am not sure if you are allowed to rent a car because you do not have an international driver's license or American driver's license. You only have a driver's license from your own country. Explain the situation and suggest a couple of alternatives to resolve this issue.", '[추가] 국제면허증이 없어 렌트 불가 → 상황 설명 후 대안 제시'],
    ['E', 'Can you please tell me a story about one of your travels when something crazy happened? It can be a really great experience, or a really terrible experience. Begin by telling me the events of the story. Then tell me about the people with whom you traveled. Finally, tell me about why the experience was so memorable.', '[추가] 여행 중 생긴 인상적인 경험'],
  ],
};

// 돌발 주제
const UNEXPECTED = [
  ['holiday', '명절/휴일', [
    ['D', 'Identify some of the holidays that are celebrated within your country. When are they celebrated? What is the purpose of each holiday? Are some of the holidays considered cultural events? Provide details regarding several of the holidays to familiarize others with them.', '우리나라 명절 묘사'],
    ['D', 'Focus on a particular holiday and discuss all of the people, events, customs, etc. associated with it. When is this holiday celebrated? Are particular foods or meals prepared for this event? What type of family involvement is associated with this holiday? Are there specific events or traditions that occur at this holiday celebration every year? Detail the events associated with the holiday.', '특정 명절 자세히 묘사'],
    ['E', 'Discuss a special childhood memory you had involving a holiday. What specific holiday was memorable for you? What particular details made it so relevant and special? Was there a specific event that made it particularly memorable for you? Provide several details to explain your choice.', '어린 시절 명절 경험'],
    ['A', 'I would like to give you a situation and ask you to act it out. A friend has invited you for a holiday meal. Call your friend and ask 3 or 4 questions to find out when you should come, what you should bring, and any other information about the event.', '명절 식사에 초대한 친구에게 정보 요청'],
    ['S', "I'm sorry, there is a problem which I need you to resolve. On your way to your friend's house, your car breaks down. You realize you will be very late. Call your friend and explain what happened in detail. Then make some suggestions as to how and when you'll get to the holiday meal.", '가는 길에 차 고장 → 상황 설명 후 대안 제시'],
    ['E', "That's the end of the situation. Did you ever have holiday plans that did not go as expected? Maybe people had trouble with travel. Maybe there was unusual weather that complicated your holiday plans. Tell me about a holiday that did not go the way you had planned. Tell me everything that happened, and what you did to deal with the situation.", '명절 계획이 예정대로 안 됐던 경험'],
  ]],
  ['appointment', '약속', [
    ['D', 'Appointments are made by people for a variety of reasons. Some of these include scheduling a time to go see a doctor, dentist, teacher, friend, or someone else. What types of appointments do you usually schedule? Who do you typically schedule appointments with? Do you find it difficult to schedule these appointments?', '주로 잡는 약속'],
    ['R', 'What types of steps are taken when making an appointment? What things do you need to consider when scheduling an appointment? What sequence do you follow when making an appointment?', '약속을 잡는 절차'],
    ['E', 'Discuss the last appointment that you had and the circumstances surrounding it. What was the reason for this appointment? Who were the people involved in this appointment? What was the outcome of this appointment? Was it what you expected?', '최근 약속 경험'],
  ]],
  ['bank', '은행', [
    ['D', 'Can you tell me about the banks in your country? How do the banks look as far as the interior and exterior structures? Where are they traditionally located? What are their hours of operation? How often do you go to the bank? What are the employees like at these banks?', '우리나라 은행 묘사'],
    ['R', 'What types of transactions traditionally take place at a bank? What things do clients request of the employees? What are some of the responsibilities of bank employees?', '은행에서 주로 하는 업무'],
    ['E', 'Discuss your last banking experience. When and where did this experience take place? Do you remember specifically what banks you went to? Were the bank employees helpful, and did you accomplish what you went to the bank for in the first place? Please discuss everything that you experienced during your last trip to the bank.', '최근 은행에 갔던 경험'],
  ]],
  ['reading', '독서', [
    ['D', 'What types of books do you like to read and what authors do you particularly like?', '좋아하는 책과 작가'],
    ['R', 'Discuss your reading habits: With what frequency do you read, when and where do you prefer to read and what do you particularly like about reading?', '독서 습관'],
    ['E', 'Discuss how you initially became interested in reading. Was there any experience or person that was particularly instrumental in your childhood or teenage years that encouraged you to become the reader you now are today?', '독서에 관심을 갖게 된 계기'],
  ]],
  ['recycling', '재활용', [
    ['D', 'Discuss a few things about the recycling system in your country. When do you usually recycle? What are the requirements when doing the recycling?', '우리나라 재활용 묘사'],
    ['R', 'Explain some of the steps that you take when you do the recycling. How do you recycle? Explain what you do first, second, third. Tell me about the normal routine that is usually followed.', '재활용 방법과 순서'],
    ['E', 'Have you ever had a particularly memorable experience while doing the recycling? Where and when did this happen? Provide a detailed summary of this experience from the beginning to the end of it. What made this experience unique or memorable for you?', '재활용 관련 인상적인 경험'],
    ['A', 'Imagine that you just moved into a new apartment. Contact the building manager and ask three to four questions to find out the necessary information about recycling.', '새로 이사한 곳의 재활용 방법 정보 요청'],
    ['S', 'After having a party, you usually take out the recyclable waste the next day. However, other people living in the same building often complain to you. Call the maintenance office, explain the situation and suggest two or three resolutions for this issue.', '[Set 1] 재활용 관련 이웃 불만 → 대안 제시'],
    ['S', 'After a new resident moved in the apartment building where you live, you find out that he is not throwing away garbage properly. Many residents are not happy about it. Make a telephone call to the new resident and tell him what has happened and suggest several ways of resolving the situation.', '[Set 2] 새 입주자의 잘못된 분리배출 → 대안 제시'],
    ['E', 'Reflect back to an experience when you had difficulties with recycling. Maybe you did not know the recycling rules or you took out the garbage to the wrong place. Discuss the details of this experience and explain what you had to do to resolve the situation.', '재활용에 어려움이 있었던 경험과 해결'],
  ]],
  ['geography', '지형', [
    ['D', 'Describe the geography in your country. Are there mountains there? Is the seashore part of the geography? Are there lakes? Discuss all the details you can about the geography and landscape in your country.', '우리나라 지형 묘사'],
    ['R', 'What types of activities do the people in your country do for entertainment? Are they interested in different types of things than people from other countries? Provide a detailed description of the things that people enjoy doing in your country.', '우리나라 사람들이 즐겨 하는 활동'],
    ['E', 'Discuss something memorable that you experienced during your childhood. For instance, it could have been a special event or an experience you had with your parents. Describe the event and everything that happened.', '어렸을 때의 인상적인 경험'],
  ]],
  ['hotel', '호텔', [
    ['D', 'Tell me about the hotels in your country. What are these places like?', '우리나라 호텔 묘사'],
    ['D', 'People often have memories about specially beautiful or interesting hotels. Tell me about a hotel you remember for some reason. Where was it? What did it look like? Describe for me in as much detail as possible.', '기억에 남는 호텔'],
    ['E', 'When was the last time you stayed at a hotel? Tell me the whole story of where you were and why you were there, and what you did there. Tell me through the whole hotel stay from start to finish.', '최근 호텔에서 지낸 경험'],
  ]],
  ['furniture', '가구', [
    ['D', 'Tell me about the furniture you have in your home. Is there a piece that is your favorite?', '가구 묘사'],
    ['C', 'Tell me about the furniture that you had in your childhood home. Was there anything different from the furniture you have today? Describe for me what your home looked like at that time.', '어렸을 때 가구와 지금 가구 비교'],
    ['E', 'Sometimes problems arise when it comes to furniture. Things might break; fabric might get stained or ripped. Tell me about a time when you had a problem with a piece of furniture. Tell me everything that happened and how you fixed the problem.', '가구에 문제가 생겼던 경험과 해결'],
    ['E', 'Have you ever been alarmed to discover that your furniture at home was broken or damaged for some reason? What was it that you found, how did it get broken, and what steps did you follow in order to solve the problem?', '가구가 망가졌던 경험'],
  ]],
  ['fashion', '패션', [
    ['D', 'What kinds of clothes do people in your country typically wear? Are there different clothes for work and for play? Tell me about the clothes in your country.', '우리나라 사람들이 입는 옷'],
    ['D', 'What are you wearing right now? Do you traditionally wear this type of thing? Do you follow a particular style? What types of clothing items do you favor the most and why?', '지금 입은 옷과 좋아하는 스타일'],
    ['E', 'Identify a time when you decided to get very dressed up for a particular event. Discuss the event itself. Did you decide to go or were you required to do so? What specific outfit did you wear and why? Did anyone comment on your choice of clothing? How did this make you feel?', '특별한 행사를 위해 차려입었던 경험'],
    ['A', "I wear different clothes when I'm at work and when I'm at home. Ask me 3 or 4 questions about the clothes I typically wear.", 'Ava가 입는 옷에 대해 질문하기'],
  ]],
  ['gathering', '모임', [
    ['D', 'Discuss some of the gatherings or celebrations in your country. What are the things people usually do when they get together? Provide several details regarding your gatherings.', '우리나라 모임·축하 행사'],
    ['R', 'Focus on a particular gathering or celebration and discuss all of the things people do in preparation for it. Are special foods prepared for this event? Are there specific events or traditions that occur at this particular celebration?', '특정 모임의 준비와 전통'],
    ['E', 'Reflect upon the last gathering or celebration that you attended. Explain the activities that went on and what you did during this occasion. Talk about this event from the start to finish.', '최근 참여한 모임'],
    ['E', 'Could you think back to a particularly memorable experience at a gathering or celebration? Perhaps it was a very enjoyable experience when something humorous or surprising occurred. Describe this experience and clarify what made this experience so unforgettable.', '모임에서 있었던 인상적인 경험'],
    ['A', 'A friend of yours invites you to attend a celebration in an area in which she lives. Ask your friend 3 or 4 questions to learn more about this celebration.', '기념행사에 초대한 친구에게 정보 요청'],
    ['S', "On the day of the celebration, a water pipe breaks in your home and you have to stay there until it's repaired. Call your friend, explain what has happened, and propose some alternative plans to see your friend at another time.", '행사 당일 수도관이 터짐 → 상황 설명 후 대안 제시'],
    ['E', 'Has anything interesting or unusual ever happened in the area in which you live? Tell me in detail about one memorable event that has happened in your area. Be sure to tell me what happened from beginning to end.', '사는 곳에서 있었던 에피소드'],
  ]],
  ['library', '도서관 (롤플레이)', [
    ['A', 'You have an academic or work assignment, and you need to go to the library to find a particular book for it. You ask the librarian several questions, so that you can learn everything necessary for using the library.', '도서관 이용 정보 요청'],
    ['S', "The librarian tells you that the books you require are already checked out. Make a telephone call to your professor or employer. Explain to him/her that the library doesn't have the books, and suggest a few other ways to solve the problem.", '필요한 책이 대출 중 → 교수/상사에게 상황 설명 후 대안 제시'],
    ['E', "I'd like you to describe for me a situation in which you needed supplies or information, but were unable to find it. What did you need, and what was the problem? Tell me all about the circumstances, and about how you resolved the difficulty.", '필요한 물품·정보를 못 찾았던 경험과 해결'],
  ]],
  ['neighbors', '이웃', [
    ['D', 'Tell me about where you live. Explain how this place looks, what the people there are like, and the environment that is created by living there.', '동네 묘사'],
    ['R', 'Explain typical events that your neighbors participate in each day. How do the children, adults, and older people in the neighborhood spend their time?', '이웃들의 일상 활동'],
    ['E', 'Reflect upon the last time you had an encounter with one of your neighbors. Discuss who the neighbor was and how you met him or her. Provide several details regarding this encounter.', '최근 이웃을 만났던 경험'],
    ['E', 'Can you recall an unforgettable event that happened in the area where you live? This could have been something surprising, comical, or noteworthy for any reason. Tell me many details about that event from start to finish, in particular the elements that made the memory so unforgettable.', '동네에서 생긴 인상적인 일'],
    ['A', 'Pose several questions to me to determine everything you can about the place where I live.', 'Ava가 사는 곳에 대해 질문하기'],
    ['A', 'You get a phone call from a relative asking you to assist in preparing for a large party. Contact this relative and pose three to four questions to determine all that you can about this party.', '친척의 파티 준비를 돕기 위한 정보 요청'],
    ['S', 'You discovered that you will have to work on the day of the party. Contact your relative to leave a message which explains the problem. Then offer two to three alternatives on the way that you might still be able to prepare for the party even though you will not be attending.', '파티 날 일해야 함 → 상황 설명 후 대안 제시'],
    ['E', 'At times, we are given the chance to help a friend or neighbor. Reflect back to a time when you were able to help a friend or neighbor. Identify what the problem was, what you did to provide assistance, what the outcome of the situation was, and any other pertinent details.', '친구나 이웃을 도왔던 경험'],
  ]],
  ['freetime', '자유시간', [
    ['D', 'Do you have much free time in Korea? When you need to take personal days from work, what do you have to do?', '한국인의 자유시간'],
    ['R', 'When Koreans have some free time, what do they typically do? What are the things you enjoy doing? What are the differences between different age groups? Do young people spend their free time differently from older people?', '자유시간 활동, 세대별 차이'],
    ['E', 'What did you do when you had some free time lately? Was it something you did over the weekend, or during a vacation? Please tell me as many details as possible about what you did the last time you had free time.', '최근 자유시간을 보낸 경험'],
  ]],
  ['technology', '기술', [
    ['D', 'Please tell me about some of the technologies people usually use in your country. What are some common forms of technology that people use? And why do they use them?', '우리나라 사람들이 쓰는 기술'],
    ['R', 'Discuss how you typically use technology. What types of activities does technology help you with on a daily basis?', '내가 기술을 쓰는 방식'],
    ['C', 'Technology has rapidly advanced in the modern era. Describe to me one memory you have about a piece of technology. How has that technology changed in the past 10 years?', '특정 기술의 변화와 발전'],
    ['E', "Sometimes problems arise when technology doesn't work properly. Tell me a story about an experience you've had when your technology was not working. What exactly was the problem? How did it affect your work? What did you do to resolve the problem? Tell me that story in a detailed fashion.", '기술 사용 중 문제가 있었던 경험'],
  ]],
  ['phone', '휴대폰', [
    ['D', 'Describe your phone for me. What type of phone is it? What do you particularly like about this phone? Aside from talking, what other things do you typically do with your phone? Please provide as many details as possible.', '내 휴대폰 묘사'],
    ['R', 'Discuss your typical routine while talking on the phone. Who do you talk to? What time of the day do you typically talk and for how long? While on the phone, do you do other things at the same time?', '전화 통화 루틴'],
    ['E', 'Explain the reasons why talking on the phone became important to you. At what age did you first start communicating with your friends on the telephone? Discuss everything that you can remember when you first started talking on the phone.', '처음 전화를 쓰게 된 경험'],
    ['E', 'Think about whether you have ever experienced a problem with your cell phone. Describe the situation including the specific problems you were having, why the problem was memorable, and how it became resolved.', '휴대폰에 문제가 생겼던 경험'],
  ]],
  ['internet', '인터넷', [
    ['D', 'Discuss some of the things that people do on the internet. What do they usually do online? Provide several details.', '사람들이 인터넷으로 하는 일'],
    ['R', 'Discuss your experiences with surfing the Internet. Which websites do you prefer? With what frequency do you visit these sites? What type of information do you find there? What do you find particularly appealing about these sites? Provide several details for me.', '좋아하는 사이트와 이용 습관'],
    ['E', 'How and when did you decide to begin surfing the Internet? In detail, discuss the first time that you surfed the Internet. How did you feel about it initially? What particular details do you remember about this experience?', '처음 인터넷을 쓴 경험'],
    ['E', 'Please tell me about a project that you completed that involved research on the Internet. Begin by providing me with some background details about the assignment, when and what it was exactly, and then tell me how you used the Internet to help you get the project done.', '인터넷으로 프로젝트를 완성한 경험'],
  ]],
  ['industry', '산업', [
    ['D', 'Tell me about the main industries or companies in your country. What kinds of industries are there in your country? Why are people interested in those industries? Describe them in as much detail as possible.', '우리나라 주요 산업'],
    ['D', "I'd like to hear about one particular company that is famous in the industry. What is the name of it and how has it become successful? Please tell me everything you know about the company.", '특정 유명 회사 묘사'],
    ['I', 'Think about some of the challenges you have seen in a specific industry or company. What were the problems and how did people in the company work together to overcome those challenges? Explain how the company changed over the years.', '산업·회사가 어려움을 극복한 과정'],
  ]],
  ['transport', '교통수단', [
    ['D', 'Discuss how people in your country get around every day. What forms of transportation do they use? Do they drive their own cars or use public transportation?', '우리나라 교통수단'],
    ['R', 'What forms of transportation are available where you live? What types of transportation do you usually use during the week? What types of transportation do you use on the weekend?', '내가 자주 이용하는 교통수단'],
    ['E', 'Give a detailed description of the last time you used a form of transportation that was different than usual. Was this the first time you used this form of transportation? If so, did you enjoy the change? How long ago was this? Where were you going, and what did you do once you got there?', '평소와 다른 교통수단을 이용한 경험'],
    ['E', 'What kinds of difficulties or problems have you faced related to transportation? What exactly was the problem? How did it affect your day? What did you do to resolve the problem? Tell this story in detail from start to finish.', '교통 관련 어려움을 겪었던 경험'],
  ]],
  ['restaurant', '식당/음식점', [
    ['D', 'What is your favorite restaurant? What things do you like about it, what do they serve, what makes it superior to other restaurants?', '좋아하는 식당 묘사'],
    ['R', 'Discuss the experience of going to your favorite restaurant. When do you usually go? Who do you dine with? How do you get to the restaurant?', '좋아하는 식당에 가는 루틴'],
    ['E', 'Please tell me about one experience when you went to a restaurant that was really unforgettable. Perhaps you were celebrating a special event or something exciting or comical happened during the meal? Explain to me why it was such a memorable experience. I would be interested to hear about everything that occurred from start to finish.', '식당에서의 인상적인 경험'],
    ['A', 'A friend invited you to dinner at a restaurant where you have never been before. Leave a message for your friend that enables you to ask three to four additional questions about this restaurant.', '처음 가는 식당에 대해 친구에게 정보 요청'],
    ['S', 'Unfortunately, your arrival to the restaurant has been delayed due to an accident on the road. You need to call your friend. Leave a voicemail for this person, discuss the reasons for your delay, and provide two to three solutions for the problem.', '교통사고로 늦음 → 상황 설명 후 대안 제시'],
    ['E', 'While going to a restaurant, have you ever had some sort of unique or memorable experience? Maybe an unusual event occurred during the meal, someone got lost on the way, or someone found him/herself in a delay due to an accident. Discuss this situation from beginning to end.', '식당 관련 인상적인 경험'],
  ]],
  ['food', '음식', [
    ['D', 'Discuss some of the traditional foods eaten in your country. What are some of the most popular types of food eaten in your country? What are some of the most popular traditional dishes? Identify your favorite dish and explain your choice.', '한국 전통 음식'],
    ['R', 'Discuss mealtime in your country. What is the most important meal of the day? What roles do people play during mealtime? Are there any particular traditions or events that happen before and after mealtime? Provide several details about mealtimes in your country.', '한국의 식사 시간'],
    ['E', 'Can you describe a memorable meal that you had recently? Who were you with? What did you eat? Give me a detailed description of this meal.', '최근 인상적인 식사'],
  ]],
  ['health', '건강', [
    ['D', 'Define what a "healthy" person means to you. Does he/she look a certain way? Explain what a healthy person eats.', '건강한 사람의 기준'],
    ['R', 'In addition to diet, what other things contribute to one staying healthy? What activities and exercises do people do to stay healthy? What things do they do in their free time? Explain how people stay healthy.', '건강을 위해 하는 활동'],
    ['E', 'Describe someone you knew who was a healthy person. Who was the person and how did you meet him/her? What were the most memorable things about that person? Were you impressed by this person in any way? If so, explain why.', '건강한 지인과 인상적인 경험'],
  ]],
  ['weather', '날씨', [
    ['D', 'What is the weather like in your country? Are there distinct changes in the seasons? Describe what the weather is like in the summer. What is the weather like in the winter? Provide a detailed description of each of the four seasons.', '한국의 날씨와 사계절'],
    ['R', 'Identify your favorite season and describe some of the activities that you do during this time of year. What types of activities do people in your country participate in during the summer? What types of things do these people do during the winter?', '좋아하는 계절과 계절별 활동'],
    ['E', 'Discuss a memorable event in your life that you either heard about or experienced firsthand that was associated with weather in some way. For instance, it may have been a drought that affected the people in your town or a flood that you read about that caused many to lose their homes. Describe the event, when it occurred and all of the details you remember about it.', '날씨 관련 인상적인 경험'],
  ]],
  ['party', '파티 (롤플레이)', [
    ['A', 'An old friend asks you to attend a party. Contact this friend and ask three to four questions to determine everything that you need to know about this particular event.', '파티에 초대한 친구에게 정보 요청'],
    ['S', 'On the evening of the party, you have already made plans. Discuss this situation with your friend and suggest two to three alternatives that will enable you to get together.', '선약 때문에 파티에 못 감 → 대안 제시'],
    ['E', 'Discuss a memorable visit you had with friends or family. Perhaps you traveled to see someone you do not see very often or it might have been some sort of special occasion. Select one of those "special" visits and discuss it in detail. When and where did this visit take place, who was there, what types of things went on during the visit, specifically the things that made it so memorable.', '친구·가족을 방문했던 인상적인 경험'],
  ]],
];

export const PRESET_TOPICS = [
  ...TOPICS,
  ...UNEXPECTED.map(([key, title, questions]) => ({ key: `u_${key}`, title, category: '돌발', questions })),
].map((t) => ({ ...t, questions: normalize(t.questions) }));

function normalize(list) {
  const seen = new Set();
  return list
    .filter(([, en]) => (seen.has(en) ? false : seen.add(en)))
    .map(([type, text, ko]) => ({ qtype: T[type] || 'etc', text, ko: ko || '' }));
}

// 기출이 없는 설문 항목은 일반 템플릿으로 문제를 만든다.
const FALLBACK = [
  ['D', (x) => `You indicated in the survey that you enjoy ${x}. Tell me about ${x}. Why do you like it?`, '좋아하는 이유와 묘사'],
  ['R', (x) => `Describe your routine when it comes to ${x}. When, where, and with whom do you usually do it?`, '평소 루틴'],
  ['E', (x) => `When did you first become interested in ${x}? Tell me how it all started.`, '처음 관심을 갖게 된 계기'],
  ['E', (x) => `Tell me about the most memorable experience you have had while ${x}. What happened, and why was it so memorable?`, '인상적인 경험'],
  ['C', (x) => `How has ${x} changed over the years? Compare what it was like in the past with what it is like now.`, '과거와 현재 비교'],
  ['I', (x) => `What are some issues or concerns that people have related to ${x} these days? Give me your opinion in detail.`, '관련 이슈'],
];

export function hasPastQuestions(optionId) {
  return !!SURVEY_BANK[optionId];
}

export function surveyTopic(optionId) {
  const opt = findOption(optionId);
  if (!opt || !opt.en) return null;
  const raw = SURVEY_BANK[optionId] || FALLBACK.map(([t, f, ko]) => [t, f(opt.en), ko]);
  return { key: optionId, title: opt.ko.replace(/\s*\(.*\)$/, ''), category: '설문', questions: normalize(raw) };
}

export function getTopicTemplate(key) {
  return PRESET_TOPICS.find((t) => t.key === key) || surveyTopic(key);
}

// 모의고사용: 기출이 있는 설문 항목 id 목록
export const PAST_SURVEY_KEYS = Object.keys(SURVEY_BANK);
