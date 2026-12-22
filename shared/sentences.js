// 문장 연습용 문장 은행
// - 문장 유형별(좋아하는 것 말하기, 장소 묘사 …)과 OPIc 주제별로 나눈다.
// - 난이도는 IL / IM1 / IM3 / IH. 여러 주제에 돌려 쓸 수 있는 범용 문장 위주.
// - 문장 id 는 `${그룹}.${등급}.${번호}` 로, 순서를 바꾸지 않는 한 그대로 유지된다 (연습 기록 저장용).

export const SENTENCE_LEVELS = ['IL', 'IM1', 'IM3', 'IH'];
export const LEVEL_HINT = {
  IL: '짧고 쉬운 기본 문장',
  IM1: '이유·연결어가 들어간 문장',
  IM3: '시제·세부 묘사가 풍부한 문장',
  IH: '복문·고급 표현이 들어간 문장',
};

const S = (en, ko) => ({ en, ko });

// ---------- 문장 유형별 ----------
export const SENTENCE_TYPES = [
  {
    key: 'like', title: '좋아하는 것 말하기', icon: '❤️',
    tip: '좋아하는 대상 → 이유 → 구체적인 예 순서로 말해요.',
    levels: {
      IL: [
        S('I really like watching movies.', '나는 영화 보는 것을 정말 좋아해요.'),
        S('My favorite food is kimchi stew.', '내가 제일 좋아하는 음식은 김치찌개예요.'),
        S('I like it because it is fun.', '재미있어서 좋아해요.'),
      ],
      IM1: [
        S('I enjoy listening to music because it helps me relax.', '음악은 마음을 편하게 해 줘서 즐겨 들어요.'),
        S('One of my favorite things to do is walking in the park.', '내가 제일 좋아하는 일 중 하나는 공원을 걷는 거예요.'),
        S("I'm really into cooking these days, especially Korean food.", '요즘 요리, 특히 한식에 푹 빠져 있어요.'),
      ],
      IM3: [
        S("To be honest, I've always loved traveling, so I try to go somewhere new every year.", '솔직히 늘 여행을 좋아해서, 매년 새로운 곳에 가 보려고 해요.'),
        S('What I like most about it is that I can do it anytime, anywhere.', '제일 좋은 점은 언제 어디서나 할 수 있다는 거예요.'),
        S("I got into it a few years ago, and it's been a big part of my life ever since.", '몇 년 전에 빠지게 됐는데, 그 뒤로 내 삶의 큰 부분이 됐어요.'),
      ],
      IH: [
        S("It's not just a hobby for me; it's actually the way I deal with stress after a long day.", '나한테는 그냥 취미가 아니라, 긴 하루 끝에 스트레스를 푸는 방법이에요.'),
        S("The reason I'm so into it is that it lets me forget about everything else for a while.", '내가 이렇게 빠진 이유는 잠시나마 다른 모든 걸 잊게 해 주기 때문이에요.'),
        S("If I had more free time, I would definitely spend most of it doing this.", '시간이 더 있다면 분명 그 대부분을 이걸 하는 데 쓸 거예요.'),
      ],
    },
  },
  {
    key: 'place', title: '장소 묘사하기', icon: '📍',
    tip: '위치 → 생김새 → 분위기 → 내 느낌 순서로 묘사해요.',
    levels: {
      IL: [
        S('It is near my house.', '우리 집 근처에 있어요.'),
        S('The place is very big and clean.', '그곳은 아주 크고 깨끗해요.'),
        S('There are many trees and benches.', '나무와 벤치가 많이 있어요.'),
      ],
      IM1: [
        S("It's about ten minutes away from my place on foot.", '우리 집에서 걸어서 10분 정도 걸려요.'),
        S('When you walk in, the first thing you see is a big window.', '들어가면 제일 먼저 큰 창문이 보여요.'),
        S("It's always quiet and peaceful, so I like to go there alone.", '늘 조용하고 평화로워서 혼자 가는 걸 좋아해요.'),
      ],
      IM3: [
        S("It's located right in the middle of the city, so it's really easy to get to.", '도시 한가운데에 있어서 가기가 정말 쉬워요.'),
        S('On the left side, there is a small café where people usually sit and chat.', '왼쪽에는 사람들이 보통 앉아서 이야기하는 작은 카페가 있어요.'),
        S('The atmosphere is so cozy that I always end up staying longer than I planned.', '분위기가 너무 아늑해서 늘 계획보다 오래 있게 돼요.'),
      ],
      IH: [
        S("What makes this place special is that it feels completely different depending on the season.", '이곳이 특별한 건 계절에 따라 완전히 다른 느낌이 든다는 거예요.'),
        S("Even though it's in a busy area, once you step inside, it feels like a whole different world.", '번화한 곳에 있지만, 안에 들어서면 완전히 다른 세상 같아요.'),
        S("It's the kind of place where you can just sit back and let time pass without worrying about anything.", '아무 걱정 없이 그냥 앉아서 시간을 보낼 수 있는 그런 곳이에요.'),
      ],
    },
  },
  {
    key: 'person', title: '사람 묘사하기', icon: '🙂',
    tip: '관계 → 외모 → 성격 → 함께한 일 순서로 말해요.',
    levels: {
      IL: [
        S('He is my best friend.', '그는 내 가장 친한 친구예요.'),
        S('She is tall and has long hair.', '그녀는 키가 크고 머리가 길어요.'),
        S('He is very kind and funny.', '그는 아주 친절하고 재미있어요.'),
      ],
      IM1: [
        S("We've known each other since middle school.", '우리는 중학교 때부터 알고 지냈어요.'),
        S('She always listens to me when I have a problem.', '내가 문제가 있을 때 그녀는 늘 내 말을 들어줘요.'),
        S("He's the kind of person who makes everyone around him smile.", '그는 주변 사람 모두를 웃게 만드는 그런 사람이에요.'),
      ],
      IM3: [
        S("At first, he seemed a little shy, but once you get to know him, he's really outgoing.", '처음에는 좀 수줍어 보였지만, 알고 나면 정말 외향적이에요.'),
        S('We usually meet up on weekends to grab a coffee and talk about our lives.', '보통 주말에 만나서 커피 마시며 사는 얘기를 해요.'),
        S("I really look up to her because she's so hardworking and positive.", '정말 성실하고 긍정적이라서 그녀를 존경해요.'),
      ],
      IH: [
        S("What I admire most about him is that he never gives up, no matter how hard things get.", '그에게서 가장 존경하는 점은 아무리 힘들어도 절대 포기하지 않는다는 거예요.'),
        S("She's someone I can count on, and honestly, I don't know what I'd do without her.", '그녀는 내가 믿고 기댈 수 있는 사람이고, 솔직히 그녀가 없으면 어떻게 할지 모르겠어요.'),
        S("Looking back, I think meeting him was one of the luckiest things that ever happened to me.", '돌아보면 그를 만난 건 내게 일어난 가장 운 좋은 일 중 하나예요.'),
      ],
    },
  },
  {
    key: 'routine', title: '루틴·습관 말하기', icon: '🔁',
    tip: '언제 → 순서(First, Then, After that, Finally) → 얼마나 자주를 말해요.',
    levels: {
      IL: [
        S('I usually get up at seven.', '나는 보통 7시에 일어나요.'),
        S('I go there twice a week.', '나는 일주일에 두 번 거기 가요.'),
        S('After that, I take a shower.', '그다음에 샤워를 해요.'),
      ],
      IM1: [
        S('First, I check my phone, and then I make some coffee.', '먼저 휴대폰을 확인하고, 그다음에 커피를 만들어요.'),
        S('I try to do it at least three times a week.', '적어도 일주일에 세 번은 하려고 해요.'),
        S('On weekends, I usually sleep in and have a late breakfast.', '주말에는 보통 늦잠을 자고 늦은 아침을 먹어요.'),
      ],
      IM3: [
        S("Once I get home from work, the first thing I do is change into comfortable clothes.", '퇴근하고 집에 오면 제일 먼저 편한 옷으로 갈아입어요.'),
        S("It's become a habit, so I feel weird if I skip it even for a day.", '습관이 돼서 하루만 빼먹어도 이상한 기분이 들어요.'),
        S('Depending on my mood, I sometimes go alone and sometimes with my friends.', '기분에 따라 혼자 가기도 하고 친구들과 가기도 해요.'),
      ],
      IH: [
        S("I've been following the same routine for years, and it really helps me stay focused during the day.", '몇 년째 같은 루틴을 지키고 있는데, 하루 동안 집중하는 데 정말 도움이 돼요.'),
        S("Unless something urgent comes up, I never miss it, because it's the only time I have for myself.", '급한 일이 생기지 않는 한 절대 빼먹지 않아요. 나만을 위한 유일한 시간이거든요.'),
        S("The whole thing usually takes about an hour, but it's definitely worth it.", '전부 보통 한 시간쯤 걸리지만 그럴 만한 가치가 충분히 있어요.'),
      ],
    },
  },
  {
    key: 'past', title: '과거 경험 말하기', icon: '🕰️',
    tip: '언제·어디서·누구와 → 무슨 일 → 결과·느낀 점. 과거 시제를 일관되게!',
    levels: {
      IL: [
        S('I went there last year.', '나는 작년에 거기 갔어요.'),
        S('It was a lot of fun.', '정말 재미있었어요.'),
        S('I went with my family.', '가족과 함께 갔어요.'),
      ],
      IM1: [
        S('I remember the first time I went there with my friends.', '친구들과 처음 거기 갔던 때가 기억나요.'),
        S('Something unexpected happened while we were walking around.', '우리가 돌아다니던 중에 예상치 못한 일이 일어났어요.'),
        S('We had a great time, so we promised to go back again.', '너무 즐거워서 또 가자고 약속했어요.'),
      ],
      IM3: [
        S("It was about two years ago, and I still remember it like it was yesterday.", '2년쯤 전 일인데, 아직도 어제 일처럼 기억나요.'),
        S('Right after we arrived, it suddenly started raining, so we had to find a place to stay.', '도착하자마자 갑자기 비가 와서 머물 곳을 찾아야 했어요.'),
        S("In the end, everything worked out, and it turned out to be one of my best memories.", '결국 다 잘 풀렸고, 가장 좋은 추억 중 하나가 됐어요.'),
      ],
      IH: [
        S("I'll never forget that day, because it was the first time I'd ever done something like that on my own.", '그날을 절대 잊지 못할 거예요. 그런 일을 혼자 해 본 게 처음이었거든요.'),
        S("If I hadn't checked the schedule that morning, we would have missed the whole thing.", '그날 아침 일정을 확인하지 않았다면 우리는 전부 놓쳤을 거예요.'),
        S("Looking back on it now, I realize that experience taught me how to stay calm in tough situations.", '지금 돌아보면, 그 경험이 힘든 상황에서 침착함을 유지하는 법을 가르쳐 줬어요.'),
      ],
    },
  },
  {
    key: 'compare', title: '과거와 현재 비교하기', icon: '⚖️',
    tip: '예전에는 → 지금은 → 바뀐 이유 → 내 생각 순서로 말해요.',
    levels: {
      IL: [
        S('It was different in the past.', '예전에는 달랐어요.'),
        S('Now it is much better.', '지금은 훨씬 나아요.'),
        S('I used to go there a lot.', '예전에는 거기 자주 갔어요.'),
      ],
      IM1: [
        S("When I was young, there weren't many cafés in my neighborhood.", '내가 어렸을 때는 우리 동네에 카페가 많지 않았어요.'),
        S('These days, people use their phones for almost everything.', '요즘 사람들은 거의 모든 일에 휴대폰을 써요.'),
        S("Compared to ten years ago, things have changed a lot.", '10년 전과 비교하면 많은 것이 변했어요.'),
      ],
      IM3: [
        S("Back then, we had to wait a long time, but now we can do it in just a few minutes.", '그때는 오래 기다려야 했지만 지금은 몇 분이면 할 수 있어요.'),
        S("The biggest difference I've noticed is that people care more about their health now.", '내가 느낀 가장 큰 차이는 요즘 사람들이 건강에 더 신경 쓴다는 거예요.'),
        S("I think it's mainly because of technology that everything has become so convenient.", '모든 게 이렇게 편리해진 건 주로 기술 덕분이라고 생각해요.'),
      ],
      IH: [
        S("While it's definitely more convenient than before, I sometimes miss the way things used to be.", '예전보다 확실히 편리해졌지만, 가끔은 옛날 모습이 그리워요.'),
        S("It's hard to believe how much it has changed in such a short period of time.", '이렇게 짧은 기간에 얼마나 많이 변했는지 믿기 힘들어요.'),
        S("Not everything has changed for the better, though; people seem to be busier and more stressed than ever.", '하지만 모든 게 좋아진 건 아니에요. 사람들은 그 어느 때보다 바쁘고 스트레스를 받는 것 같아요.'),
      ],
    },
  },
  {
    key: 'opinion', title: '의견·이유 말하기', icon: '💬',
    tip: '내 의견 → 이유 1~2개 → 예시 → 정리 순서로 말해요.',
    levels: {
      IL: [
        S('I think it is a good idea.', '좋은 생각이라고 생각해요.'),
        S('It is important for everyone.', '모두에게 중요해요.'),
        S('I agree with that.', '나는 그것에 동의해요.'),
      ],
      IM1: [
        S('In my opinion, it has both good points and bad points.', '내 생각에는 장점과 단점이 모두 있어요.'),
        S('The main reason is that it saves a lot of time.', '가장 큰 이유는 시간을 많이 아껴 준다는 거예요.'),
        S("For example, I don't have to go to the bank anymore.", '예를 들어 이제 은행에 갈 필요가 없어요.'),
      ],
      IM3: [
        S("Personally, I believe it's a big problem that we need to solve as soon as possible.", '개인적으로 가능한 한 빨리 해결해야 할 큰 문제라고 생각해요.'),
        S("On the one hand, it's very useful, but on the other hand, it can cause some serious issues.", '한편으로는 아주 유용하지만, 다른 한편으로는 심각한 문제를 일으킬 수 있어요.'),
        S("That's why I think the government should pay more attention to this issue.", '그래서 정부가 이 문제에 더 관심을 가져야 한다고 생각해요.'),
      ],
      IH: [
        S("As far as I'm concerned, the benefits clearly outweigh the drawbacks.", '내가 보기에는 장점이 단점보다 확실히 커요.'),
        S("It's not that I'm against it; I just think we need to be more careful about how we use it.", '반대하는 게 아니라, 어떻게 쓰는지 더 신중해야 한다고 생각할 뿐이에요.'),
        S("Unless people change their habits, I'm afraid the situation will only get worse.", '사람들이 습관을 바꾸지 않으면 상황은 더 나빠지기만 할 것 같아 걱정돼요.'),
      ],
    },
  },
  {
    key: 'feeling', title: '감정·느낌 표현하기', icon: '😊',
    tip: '느낌을 말하고, 왜 그렇게 느꼈는지 덧붙여요.',
    levels: {
      IL: [
        S('I was very happy.', '나는 정말 행복했어요.'),
        S('I felt a little nervous.', '조금 긴장됐어요.'),
        S('It makes me feel good.', '기분이 좋아져요.'),
      ],
      IM1: [
        S('I was so excited that I could not sleep that night.', '너무 신나서 그날 밤 잠을 못 잤어요.'),
        S('It was really embarrassing, but now I can laugh about it.', '정말 창피했지만 지금은 웃으며 얘기할 수 있어요.'),
        S('Whenever I go there, I feel relaxed and comfortable.', '거기 갈 때마다 편안하고 마음이 놓여요.'),
      ],
      IM3: [
        S("I was totally shocked, because I had never seen anything like that before.", '완전히 충격받았어요. 그런 걸 전에 본 적이 없었거든요.'),
        S('I felt a huge sense of relief when everything was finally over.', '모든 게 마침내 끝났을 때 엄청난 안도감을 느꼈어요.'),
        S("It was kind of disappointing, but I tried to look on the bright side.", '좀 실망스러웠지만 좋은 쪽으로 생각하려고 했어요.'),
      ],
      IH: [
        S("I can't even describe how grateful I was; it honestly meant the world to me.", '얼마나 고마웠는지 말로 다 못 해요. 솔직히 나한테는 정말 큰 의미였어요.'),
        S("At that moment, I was so overwhelmed that I didn't know what to say.", '그 순간 너무 벅차서 뭐라고 말해야 할지 몰랐어요.'),
        S("It's one of those moments that still gives me goosebumps whenever I think about it.", '생각할 때마다 아직도 소름이 돋는 그런 순간 중 하나예요.'),
      ],
    },
  },
  {
    key: 'open_close', title: '답변 시작·마무리', icon: '🎬',
    tip: '어떤 질문에도 쓸 수 있는 시작·연결·마무리 표현이에요. 통째로 외워 두세요.',
    levels: {
      IL: [
        S('Okay, let me tell you about it.', '좋아요, 그것에 대해 말해 볼게요.'),
        S("That's all I can say.", '이게 내가 말할 수 있는 전부예요.'),
        S('Thank you for asking.', '물어봐 줘서 고마워요.'),
      ],
      IM1: [
        S("Oh, that's a good question. Let me think about it for a second.", '아, 좋은 질문이에요. 잠깐 생각해 볼게요.'),
        S("Well, there are a few things I'd like to talk about.", '음, 몇 가지 얘기하고 싶은 게 있어요.'),
        S("Anyway, that's pretty much it. Thanks for listening.", '아무튼 대충 이 정도예요. 들어 줘서 고마워요.'),
      ],
      IM3: [
        S("Honestly, I've never really thought about it before, but I'll do my best to explain.", '솔직히 전에 깊이 생각해 본 적은 없지만 최선을 다해 설명해 볼게요.'),
        S('What I mean is that it really depends on the situation.', '내 말은 상황에 따라 정말 다르다는 거예요.'),
        S("So, all in all, it was a great experience that I'll never forget.", '그러니까 결국 절대 잊지 못할 멋진 경험이었어요.'),
      ],
      IH: [
        S("That's actually a tricky question, so let me start with the most important part.", '사실 까다로운 질문이라 가장 중요한 부분부터 시작할게요.'),
        S("To put it simply, it's been a huge part of who I am today.", '간단히 말하면, 그건 지금의 나를 만든 큰 부분이에요.'),
        S("I guess I could go on and on about it, but I think that sums it up pretty well.", '계속 얘기할 수도 있지만, 이 정도면 잘 정리된 것 같아요.'),
      ],
    },
  },
  {
    key: 'rp_ask', title: '질문하기 (롤플레이)', icon: '❓',
    tip: '인사 → 상황 설명 → 질문 3~4개 → 감사 인사. 의문사를 다양하게!',
    levels: {
      IL: [
        S('Hi, I have some questions.', '안녕하세요, 몇 가지 물어볼 게 있어요.'),
        S('How much is it?', '얼마예요?'),
        S('What time do you open?', '몇 시에 문을 열어요?'),
      ],
      IM1: [
        S("Hello, I'm calling because I'd like to ask you a few questions.", '안녕하세요, 몇 가지 여쭤보고 싶어서 전화드렸어요.'),
        S('Do you have any rooms available this weekend?', '이번 주말에 빈방이 있나요?'),
        S('Is there a discount if I pay in cash?', '현금으로 내면 할인이 되나요?'),
      ],
      IM3: [
        S("I was wondering if you could tell me how long it takes to get there from the station.", '역에서 거기까지 얼마나 걸리는지 알려 주실 수 있을까요?'),
        S("Could you let me know what kind of options you have for beginners?", '초보자를 위한 선택지가 어떤 게 있는지 알려 주실 수 있나요?'),
        S("Thank you so much for your help. I'll call you back if I have any other questions.", '도와주셔서 정말 감사해요. 다른 질문이 생기면 다시 전화드릴게요.'),
      ],
      IH: [
        S("Before I make a decision, I'd like to know whether there are any extra fees I should be aware of.", '결정하기 전에 따로 알아 둬야 할 추가 요금이 있는지 알고 싶어요.'),
        S("Would it be possible to change the date later if something comes up?", '혹시 일이 생기면 나중에 날짜를 바꿀 수 있을까요?'),
        S("I'd really appreciate it if you could send me the details by email.", '자세한 내용을 이메일로 보내 주시면 정말 감사하겠어요.'),
      ],
    },
  },
  {
    key: 'rp_solve', title: '문제 해결·사과 (롤플레이)', icon: '🛠️',
    tip: '상황 설명 → 사과 → 대안 2~3개 제시 → 마무리 인사.',
    levels: {
      IL: [
        S("I'm sorry, but I have a problem.", '죄송하지만 문제가 생겼어요.'),
        S('Can you help me, please?', '저 좀 도와주실 수 있나요?'),
        S('I lost my ticket.', '표를 잃어버렸어요.'),
      ],
      IM1: [
        S("I'm really sorry, but I don't think I can make it tomorrow.", '정말 죄송하지만 내일 못 갈 것 같아요.'),
        S('I bought this yesterday, but it is not working properly.', '어제 이걸 샀는데 제대로 작동하지 않아요.'),
        S('Would it be okay if we met next week instead?', '대신 다음 주에 만나도 괜찮을까요?'),
      ],
      IM3: [
        S("Something urgent came up at work, so I'm afraid I'll have to cancel our plans.", '회사에 급한 일이 생겨서 아쉽지만 약속을 취소해야 할 것 같아요.'),
        S('I have a couple of suggestions. First, we could change the date, or we could go somewhere else.', '몇 가지 제안이 있어요. 먼저 날짜를 바꾸거나, 다른 곳으로 갈 수도 있어요.'),
        S("Could I get a refund, or would it be possible to exchange it for a new one?", '환불받을 수 있을까요, 아니면 새것으로 교환할 수 있을까요?'),
      ],
      IH: [
        S("I feel terrible about this, and I completely understand if you're upset.", '이 일로 정말 마음이 안 좋고, 화가 나셨다면 충분히 이해해요.'),
        S("If neither of those options works for you, just let me know what you'd prefer and I'll do my best.", '두 방법 다 안 맞으시면 원하시는 걸 말씀해 주세요. 최선을 다할게요.'),
        S("I'll make sure this doesn't happen again, and I'll make it up to you somehow.", '다시는 이런 일이 없도록 하고, 어떻게든 보답할게요.'),
      ],
    },
  },
  {
    key: 'plan', title: '계획·바람 말하기', icon: '🎯',
    tip: '앞으로 하고 싶은 것 → 이유 → 구체적인 계획을 말해요.',
    levels: {
      IL: [
        S('I want to go there again.', '거기에 다시 가고 싶어요.'),
        S('I am going to try it next month.', '다음 달에 해 볼 거예요.'),
        S('I hope to learn more.', '더 배우고 싶어요.'),
      ],
      IM1: [
        S("I'm planning to travel to Japan with my friends this summer.", '이번 여름에 친구들과 일본 여행을 갈 계획이에요.'),
        S('Someday, I would like to live in a house with a big garden.', '언젠가 큰 정원이 있는 집에서 살고 싶어요.'),
        S("I'm thinking about taking a cooking class next year.", '내년에 요리 수업을 들을까 생각 중이에요.'),
      ],
      IM3: [
        S("If everything goes well, I'm hoping to start my own business in a few years.", '모든 게 잘되면 몇 년 안에 내 사업을 시작하고 싶어요.'),
        S("I've been saving money for a while so that I can finally buy a new car.", '드디어 새 차를 살 수 있도록 한동안 돈을 모아 왔어요.'),
        S('My goal for this year is to exercise regularly and eat healthier.', '올해 목표는 규칙적으로 운동하고 더 건강하게 먹는 거예요.'),
      ],
      IH: [
        S("Ideally, I'd like to find a job that allows me to balance my work and personal life.", '이상적으로는 일과 개인 생활의 균형을 맞출 수 있는 직업을 찾고 싶어요.'),
        S("It might take some time, but I'm determined to make it happen no matter what.", '시간이 좀 걸릴 수도 있지만 무슨 일이 있어도 꼭 이룰 거예요.'),
        S("Once I've achieved that, I'm going to treat myself to a long vacation somewhere warm.", '그걸 이루고 나면 따뜻한 곳으로 긴 휴가를 떠나 나 자신에게 선물을 줄 거예요.'),
      ],
    },
  },
];

// ---------- OPIc 주제별 ----------
export const SENTENCE_TOPICS = [
  {
    key: 'home', title: '집·거주지', icon: '🏠',
    levels: {
      IL: [
        S('I live in an apartment.', '나는 아파트에 살아요.'),
        S('My room is small but nice.', '내 방은 작지만 좋아요.'),
        S('I live with my parents.', '부모님과 함께 살아요.'),
      ],
      IM1: [
        S('My apartment has three bedrooms and two bathrooms.', '우리 아파트에는 침실 세 개와 욕실 두 개가 있어요.'),
        S('My favorite room is the living room because it is bright and spacious.', '거실이 밝고 넓어서 제일 좋아하는 방이에요.'),
        S('I usually spend my free time at home watching TV.', '나는 보통 집에서 TV를 보며 여가를 보내요.'),
      ],
      IM3: [
        S("I moved into this place about three years ago, and I've been really happy here.", '3년쯤 전에 이 집으로 이사 왔는데 정말 만족하며 살고 있어요.'),
        S('Since I started working from home, I changed the layout to make a small office.', '재택근무를 시작한 뒤로 작은 사무 공간을 만들려고 배치를 바꿨어요.'),
        S('The best part about my neighborhood is that everything I need is within walking distance.', '우리 동네의 가장 좋은 점은 필요한 모든 게 걸어갈 거리에 있다는 거예요.'),
      ],
      IH: [
        S("Even though it's not very big, it's the one place where I can truly relax and be myself.", '아주 크지는 않지만, 진짜로 쉬고 나다울 수 있는 유일한 곳이에요.'),
        S("If I could change one thing about my home, I would add a balcony with lots of plants.", '집에서 한 가지를 바꿀 수 있다면 식물이 가득한 발코니를 만들 거예요.'),
        S("Compared to the house I grew up in, my current place is much more modern and convenient.", '내가 자란 집에 비하면 지금 집은 훨씬 현대적이고 편리해요.'),
      ],
    },
  },
  {
    key: 'park', title: '공원 가기', icon: '🌳',
    levels: {
      IL: [
        S('I go to the park on weekends.', '주말마다 공원에 가요.'),
        S('The park is very green.', '공원은 아주 푸르러요.'),
        S('I walk my dog there.', '거기서 개를 산책시켜요.'),
      ],
      IM1: [
        S('There is a big lake in the middle of the park.', '공원 한가운데에 큰 호수가 있어요.'),
        S('Many people go there to jog or ride bikes.', '많은 사람들이 조깅하거나 자전거를 타러 거기 가요.'),
        S('I like to sit on a bench and read a book there.', '거기 벤치에 앉아 책 읽는 걸 좋아해요.'),
      ],
      IM3: [
        S("In spring, the whole park is covered with cherry blossoms, so it gets really crowded.", '봄에는 공원 전체가 벚꽃으로 덮여서 정말 붐벼요.'),
        S('Last time I went there, I ran into an old friend I had not seen in years.', '지난번에 거기 갔을 때 몇 년 동안 못 본 옛 친구를 우연히 만났어요.'),
        S('Going to the park helps me clear my head after a stressful week.', '공원에 가면 힘든 한 주를 보낸 뒤 머리가 맑아져요.'),
      ],
      IH: [
        S("What I love most is walking along the river at sunset, when the sky turns orange and pink.", '가장 좋아하는 건 하늘이 주황빛과 분홍빛으로 물드는 해 질 녘에 강을 따라 걷는 거예요.'),
        S("Parks like this are really important in big cities, because they give people a chance to escape the noise.", '이런 공원은 대도시에서 정말 중요해요. 사람들이 소음에서 벗어날 기회를 주니까요.'),
        S("It used to be just an empty lot, but now it's one of the most popular spots in the city.", '예전에는 그냥 빈터였는데 지금은 도시에서 가장 인기 있는 곳 중 하나예요.'),
      ],
    },
  },
  {
    key: 'cafe', title: '카페 가기', icon: '☕',
    levels: {
      IL: [
        S('I go to a café every day.', '나는 매일 카페에 가요.'),
        S('I usually drink an iced americano.', '보통 아이스 아메리카노를 마셔요.'),
        S('The coffee there is very good.', '거기 커피가 아주 맛있어요.'),
      ],
      IM1: [
        S('My favorite café is right next to my office.', '내가 제일 좋아하는 카페는 회사 바로 옆에 있어요.'),
        S('I often go there to study or meet my friends.', '공부하거나 친구를 만나러 자주 가요.'),
        S('It has big windows and comfortable sofas.', '그곳엔 큰 창문과 편한 소파가 있어요.'),
      ],
      IM3: [
        S("These days, there are so many cafés that it's hard to choose where to go.", '요즘 카페가 너무 많아서 어디 갈지 고르기 어려워요.'),
        S("The barista there remembers my order, so I don't even have to say anything.", '거기 바리스타가 내 주문을 기억해서 아무 말 안 해도 돼요.'),
        S('I once spilled coffee all over my laptop there, which was a total disaster.', '한번은 거기서 노트북에 커피를 다 쏟았는데 완전 재앙이었어요.'),
      ],
      IH: [
        S("For me, cafés aren't just places to drink coffee; they're where I go to recharge and think.", '나한테 카페는 그냥 커피 마시는 곳이 아니라 충전하고 생각하러 가는 곳이에요.'),
        S("I think café culture has become so popular in Korea because people need a space between home and work.", '한국에서 카페 문화가 이렇게 인기가 많아진 건 사람들이 집과 직장 사이의 공간이 필요해서라고 생각해요.'),
        S("If the music is too loud or it's too crowded, I usually end up leaving and finding a quieter place.", '음악이 너무 시끄럽거나 너무 붐비면 결국 나와서 더 조용한 곳을 찾아요.'),
      ],
    },
  },
  {
    key: 'movie', title: '영화 보기', icon: '🎬',
    levels: {
      IL: [
        S('I like action movies.', '나는 액션 영화를 좋아해요.'),
        S('I watch movies at home.', '집에서 영화를 봐요.'),
        S('I go to the theater once a month.', '한 달에 한 번 영화관에 가요.'),
      ],
      IM1: [
        S('I usually watch movies with my friends on Friday nights.', '보통 금요일 밤에 친구들과 영화를 봐요.'),
        S('Before I watch a movie, I always check the reviews online.', '영화를 보기 전에 항상 인터넷으로 후기를 확인해요.'),
        S('I prefer comedies because they make me laugh.', '웃게 해 줘서 코미디를 더 좋아해요.'),
      ],
      IM3: [
        S('The last movie I saw was so touching that I cried at the end.', '마지막으로 본 영화는 너무 감동적이어서 마지막에 울었어요.'),
        S("Since streaming services became popular, I don't go to the theater as often as I used to.", '스트리밍 서비스가 인기를 끈 뒤로 예전만큼 영화관에 자주 가지 않아요.'),
        S('I always buy popcorn and a soda, even though they are pretty expensive.', '꽤 비싸지만 늘 팝콘과 탄산음료를 사요.'),
      ],
      IH: [
        S("What makes a movie great for me is a story that keeps me thinking long after it's over.", '나에게 좋은 영화란 끝나고 한참 뒤에도 계속 생각하게 만드는 이야기가 있는 영화예요.'),
        S("Watching a movie on a big screen is a completely different experience from watching it on my phone.", '큰 화면으로 영화를 보는 건 휴대폰으로 보는 것과 완전히 다른 경험이에요.'),
        S("I've seen that movie at least five times, and I still notice something new every time.", '그 영화를 적어도 다섯 번은 봤는데 볼 때마다 새로운 걸 발견해요.'),
      ],
    },
  },
  {
    key: 'music', title: '음악 감상', icon: '🎧',
    levels: {
      IL: [
        S('I listen to music every day.', '매일 음악을 들어요.'),
        S('I like K-pop the most.', 'K팝을 제일 좋아해요.'),
        S('I use my earphones on the bus.', '버스에서 이어폰을 써요.'),
      ],
      IM1: [
        S('I usually listen to music when I commute to work.', '보통 출퇴근할 때 음악을 들어요.'),
        S('My favorite singer is IU because her voice is so beautiful.', '목소리가 너무 아름다워서 아이유를 제일 좋아해요.'),
        S('I listen to calm music when I want to relax.', '쉬고 싶을 때 잔잔한 음악을 들어요.'),
      ],
      IM3: [
        S('My taste in music has changed a lot since I was in high school.', '고등학교 때 이후로 음악 취향이 많이 바뀌었어요.'),
        S('I went to a live concert last year, and the atmosphere was absolutely amazing.', '작년에 라이브 콘서트에 갔는데 분위기가 정말 대단했어요.'),
        S("Depending on my mood, I listen to anything from hip-hop to classical music.", '기분에 따라 힙합부터 클래식까지 뭐든 들어요.'),
      ],
      IH: [
        S("Music has a way of bringing back memories that I didn't even know I still had.", '음악은 아직 남아 있는지도 몰랐던 추억을 되살려 주는 힘이 있어요.'),
        S("Thanks to streaming apps, it's become so easy to discover new artists from all over the world.", '스트리밍 앱 덕분에 전 세계의 새로운 아티스트를 찾기가 정말 쉬워졌어요.'),
        S("If I'm having a bad day, all I need is my favorite playlist and a long walk.", '기분 나쁜 날에는 좋아하는 플레이리스트와 긴 산책만 있으면 돼요.'),
      ],
    },
  },
  {
    key: 'travel', title: '여행', icon: '✈️',
    levels: {
      IL: [
        S('I like to travel with my family.', '가족과 여행하는 걸 좋아해요.'),
        S('I went to Jeju Island last summer.', '지난여름 제주도에 갔어요.'),
        S('The food there was delicious.', '거기 음식이 맛있었어요.'),
      ],
      IM1: [
        S('Before I travel, I always search for good restaurants online.', '여행 전에 항상 인터넷으로 맛집을 찾아봐요.'),
        S('I prefer traveling abroad because I can experience a new culture.', '새로운 문화를 경험할 수 있어서 해외여행을 더 좋아해요.'),
        S('We stayed at a small hotel near the beach.', '우리는 해변 근처의 작은 호텔에 묵었어요.'),
      ],
      IM3: [
        S("On my last trip, my flight was delayed for five hours, so I had to wait at the airport.", '지난 여행 때 비행기가 다섯 시간 지연돼서 공항에서 기다려야 했어요.'),
        S("I usually pack light, because carrying a heavy bag around is really tiring.", '무거운 가방을 들고 다니는 게 정말 힘들어서 보통 짐을 가볍게 싸요.'),
        S('The most memorable part of the trip was watching the sunrise from the top of the mountain.', '여행에서 가장 기억에 남는 건 산꼭대기에서 일출을 본 거예요.'),
      ],
      IH: [
        S("Traveling alone was a bit scary at first, but it turned out to be the best decision I've ever made.", '혼자 여행하는 게 처음엔 좀 무서웠지만 결국 내가 내린 최고의 결정이 됐어요.'),
        S("Whenever I travel, I try to live like a local instead of just visiting famous tourist spots.", '여행할 때마다 유명 관광지만 가는 대신 현지인처럼 지내 보려고 해요.'),
        S("If I had the chance, I would love to spend a whole month traveling around Europe by train.", '기회가 있다면 기차로 한 달 내내 유럽을 여행하고 싶어요.'),
      ],
    },
  },
  {
    key: 'walking', title: '걷기·조깅', icon: '🏃',
    levels: {
      IL: [
        S('I jog in the morning.', '아침에 조깅을 해요.'),
        S('I walk for thirty minutes.', '30분 동안 걸어요.'),
        S('It is good for my health.', '건강에 좋아요.'),
      ],
      IM1: [
        S('I usually go jogging along the river near my house.', '보통 집 근처 강을 따라 조깅해요.'),
        S('Before I start, I always stretch for about five minutes.', '시작하기 전에 항상 5분 정도 스트레칭을 해요.'),
        S('I listen to music while I walk, so it never gets boring.', '걸으면서 음악을 들어서 절대 지루하지 않아요.'),
      ],
      IM3: [
        S("I started jogging last year to lose weight, and now it's become my favorite hobby.", '살을 빼려고 작년에 조깅을 시작했는데 지금은 제일 좋아하는 취미가 됐어요.'),
        S('One day, I twisted my ankle while running, so I had to take a break for a few weeks.', '어느 날 달리다가 발목을 삐어서 몇 주 쉬어야 했어요.'),
        S('I use an app to track how far and how fast I run every day.', '매일 얼마나 멀리, 얼마나 빨리 달리는지 앱으로 기록해요.'),
      ],
      IH: [
        S("Running early in the morning, before the city wakes up, gives me a sense of calm that lasts all day.", '도시가 깨어나기 전 이른 아침에 달리면 하루 종일 가는 평온함을 느껴요.'),
        S("What started as a way to stay in shape has become something I genuinely look forward to.", '몸매 관리를 위해 시작한 게 지금은 진심으로 기다려지는 일이 됐어요.'),
        S("I'm aiming to run a half marathon next year, so I've been gradually increasing my distance.", '내년에 하프 마라톤을 뛰는 게 목표라서 거리를 조금씩 늘리고 있어요.'),
      ],
    },
  },
  {
    key: 'shopping', title: '쇼핑', icon: '🛍️',
    levels: {
      IL: [
        S('I like shopping for clothes.', '옷 쇼핑을 좋아해요.'),
        S('I shop online a lot.', '온라인으로 쇼핑을 많이 해요.'),
        S('The mall is very big.', '쇼핑몰이 아주 커요.'),
      ],
      IM1: [
        S('I usually go shopping at the mall with my sister.', '보통 언니(누나)와 쇼핑몰에 쇼핑하러 가요.'),
        S('Online shopping is convenient because it saves time.', '시간을 아껴 줘서 온라인 쇼핑이 편리해요.'),
        S('I always compare prices before I buy something.', '뭔가 사기 전에 항상 가격을 비교해요.'),
      ],
      IM3: [
        S("Once, I ordered a jacket online, but it was way too small, so I had to return it.", '한번은 온라인으로 재킷을 주문했는데 너무 작아서 반품해야 했어요.'),
        S('I try not to buy things on impulse, but sales always get me.', '충동구매를 안 하려고 하지만 세일에는 늘 넘어가요.'),
        S('These days, I mostly shop on my phone, even for groceries.', '요즘은 장보기까지 대부분 휴대폰으로 해요.'),
      ],
      IH: [
        S("Although online shopping is convenient, I still prefer trying things on in person before I buy them.", '온라인 쇼핑이 편리하긴 하지만 사기 전에 직접 입어 보는 걸 여전히 더 좋아해요.'),
        S("Shopping habits have changed so much that many small stores in my neighborhood have closed down.", '쇼핑 습관이 너무 많이 바뀌어서 우리 동네 작은 가게들이 많이 문을 닫았어요.'),
        S("I've learned the hard way that cheap things often end up costing more in the long run.", '싼 게 결국 길게 보면 더 비싸게 먹힌다는 걸 힘들게 배웠어요.'),
      ],
    },
  },
  {
    key: 'food', title: '음식·요리', icon: '🍳',
    levels: {
      IL: [
        S('I like spicy food.', '매운 음식을 좋아해요.'),
        S('I cook dinner at home.', '집에서 저녁을 요리해요.'),
        S('My mom is a great cook.', '엄마는 요리를 정말 잘해요.'),
      ],
      IM1: [
        S('My favorite dish to cook is pasta because it is easy and quick.', '쉽고 빨라서 제일 좋아하는 요리는 파스타예요.'),
        S('I usually go grocery shopping on Sunday afternoons.', '보통 일요일 오후에 장을 봐요.'),
        S('When I cook, I always follow a recipe on YouTube.', '요리할 때는 항상 유튜브 레시피를 따라 해요.'),
      ],
      IM3: [
        S("The first time I tried to cook for my family, I burned everything and we ordered pizza instead.", '처음 가족을 위해 요리했을 때 다 태워서 대신 피자를 시켰어요.'),
        S('I try to eat healthy, but I can never say no to fried chicken.', '건강하게 먹으려 하지만 치킨은 절대 거절 못 해요.'),
        S('Korean food has become really popular around the world over the past few years.', '지난 몇 년 동안 한국 음식이 전 세계적으로 정말 인기가 많아졌어요.'),
      ],
      IH: [
        S("Cooking for other people is one of the ways I show that I care about them.", '다른 사람을 위해 요리하는 건 내가 그들을 아낀다는 걸 보여 주는 방법 중 하나예요.'),
        S("If I'd known how relaxing cooking could be, I would have started much earlier.", '요리가 이렇게 마음을 편하게 해 주는 줄 알았다면 훨씬 일찍 시작했을 거예요.'),
        S("What I find interesting is how a simple dish can taste completely different depending on who makes it.", '흥미로운 건 간단한 요리도 누가 만드느냐에 따라 맛이 완전히 다르다는 거예요.'),
      ],
    },
  },
  {
    key: 'tech', title: '휴대폰·기술', icon: '📱',
    levels: {
      IL: [
        S('I use my phone every day.', '매일 휴대폰을 써요.'),
        S('My phone is very fast.', '내 휴대폰은 아주 빨라요.'),
        S('I use it to talk to my friends.', '친구들과 이야기할 때 써요.'),
      ],
      IM1: [
        S('I use my smartphone for almost everything, like banking and shopping.', '은행 업무나 쇼핑처럼 거의 모든 일에 스마트폰을 써요.'),
        S('I bought a new phone last month because my old one was too slow.', '예전 폰이 너무 느려서 지난달에 새 폰을 샀어요.'),
        S('My favorite app is a map app because it helps me find places.', '장소 찾는 걸 도와줘서 지도 앱을 제일 좋아해요.'),
      ],
      IM3: [
        S("When I was a kid, phones could only make calls, but now they're like small computers.", '내가 어릴 때 휴대폰은 전화만 됐는데 지금은 작은 컴퓨터 같아요.'),
        S('I once left my phone on the subway, and I felt completely lost without it.', '한번은 지하철에 휴대폰을 두고 내렸는데 그게 없으니 완전히 막막했어요.'),
        S("I try to limit my screen time, but it's harder than I expected.", '휴대폰 사용 시간을 줄이려고 하는데 생각보다 어려워요.'),
      ],
      IH: [
        S("While technology has made our lives much easier, it has also made it harder for people to focus.", '기술 덕분에 삶이 훨씬 편해졌지만 사람들이 집중하기는 더 어려워졌어요.'),
        S("I'm a bit worried about privacy, since apps seem to know more about me than I do.", '앱들이 나보다 나를 더 잘 아는 것 같아서 개인정보가 좀 걱정돼요.'),
        S("It's hard to imagine what our lives would look like if smartphones had never been invented.", '스마트폰이 발명되지 않았다면 우리 삶이 어땠을지 상상하기 어려워요.'),
      ],
    },
  },
  {
    key: 'weather', title: '날씨·계절', icon: '🌦️',
    levels: {
      IL: [
        S('It is very hot in summer.', '여름에는 아주 더워요.'),
        S('I like spring the most.', '봄을 제일 좋아해요.'),
        S('It rains a lot in July.', '7월에는 비가 많이 와요.'),
      ],
      IM1: [
        S('Korea has four seasons, and each one is very different.', '한국에는 사계절이 있고 각각 아주 달라요.'),
        S('I like fall because the weather is cool and the leaves are beautiful.', '날씨가 선선하고 단풍이 예뻐서 가을을 좋아해요.'),
        S('When it snows, I like to stay home and drink hot chocolate.', '눈이 오면 집에서 핫초코 마시는 걸 좋아해요.'),
      ],
      IM3: [
        S("These days, the summers are getting hotter and the winters are getting shorter.", '요즘 여름은 점점 더워지고 겨울은 점점 짧아지고 있어요.'),
        S('I always check the weather forecast before I leave the house.', '집을 나서기 전에 항상 일기예보를 확인해요.'),
        S('Last winter, it snowed so much that all the roads were closed.', '지난겨울에는 눈이 너무 많이 와서 길이 전부 막혔어요.'),
      ],
      IH: [
        S("The weather has become so unpredictable that I carry an umbrella with me no matter what.", '날씨가 너무 예측 불가능해져서 무슨 일이 있어도 우산을 들고 다녀요.'),
        S("I think climate change is the main reason why we're seeing such extreme weather these days.", '요즘 이렇게 극단적인 날씨가 나타나는 주된 이유는 기후 변화라고 생각해요.'),
        S("There's something about the first snow of the year that makes everyone feel a little excited.", '그해 첫눈에는 모두를 조금 설레게 하는 무언가가 있어요.'),
      ],
    },
  },
  {
    key: 'recycling', title: '재활용', icon: '♻️',
    levels: {
      IL: [
        S('I recycle every week.', '매주 재활용을 해요.'),
        S('We separate plastic and paper.', '플라스틱과 종이를 분리해요.'),
        S('It is good for the earth.', '지구에 좋아요.'),
      ],
      IM1: [
        S('In my apartment, we recycle every Tuesday night.', '우리 아파트에서는 매주 화요일 밤에 재활용을 해요.'),
        S('I always wash the bottles before I throw them away.', '버리기 전에 항상 병을 씻어요.'),
        S('There are different bins for cans, glass, and plastic.', '캔, 유리, 플라스틱을 위한 통이 따로 있어요.'),
      ],
      IM3: [
        S("Recycling rules in Korea are pretty strict, so it took me a while to get used to them.", '한국의 재활용 규칙이 꽤 엄격해서 익숙해지는 데 시간이 좀 걸렸어요.'),
        S('I try to use a tumbler instead of paper cups to reduce waste.', '쓰레기를 줄이려고 종이컵 대신 텀블러를 쓰려고 해요.'),
        S("When I was young, people didn't really care about recycling, but now everyone does it.", '내가 어릴 때는 사람들이 재활용에 별로 신경 쓰지 않았지만 지금은 모두 해요.'),
      ],
      IH: [
        S("Recycling alone isn't enough; we really need to reduce the amount of waste we produce in the first place.", '재활용만으로는 부족해요. 애초에 만들어 내는 쓰레기의 양을 줄여야 해요.'),
        S("If companies used less plastic packaging, it would make a huge difference for the environment.", '기업들이 플라스틱 포장을 덜 쓴다면 환경에 큰 차이가 생길 거예요.'),
        S("It might seem like a small thing, but I believe every little effort adds up over time.", '작은 일처럼 보일 수 있지만 작은 노력 하나하나가 시간이 지나면 쌓인다고 믿어요.'),
      ],
    },
  },
];

// id 붙이기: `${그룹 key}.${등급}.${번호}`
function withIds(groups, kind) {
  return groups.map((g) => ({
    ...g,
    kind,
    levels: Object.fromEntries(SENTENCE_LEVELS.map((lv) => [lv, (g.levels[lv] || []).map((s, i) => ({ ...s, id: `${g.key}.${lv}.${i + 1}` }))])),
  }));
}
export const TYPE_GROUPS = withIds(SENTENCE_TYPES, 'type');
export const TOPIC_GROUPS = withIds(SENTENCE_TOPICS, 'topic');
export const ALL_SENTENCE_IDS = new Set([...TYPE_GROUPS, ...TOPIC_GROUPS].flatMap((g) => SENTENCE_LEVELS.flatMap((lv) => g.levels[lv].map((s) => s.id))));
export const findSentence = (id) => {
  for (const g of [...TYPE_GROUPS, ...TOPIC_GROUPS]) {
    for (const lv of SENTENCE_LEVELS) {
      const s = g.levels[lv].find((x) => x.id === id);
      if (s) return { ...s, level: lv, group: g };
    }
  }
  return null;
};
