export const bibleLines = [
  { text: '항상 기뻐하라', reference: '데살로니가전서 5장 16절' },
  { text: '쉬지 말고 기도하라', reference: '데살로니가전서 5장 17절' },
  { text: '예수께서 눈물을 흘리시더라', reference: '요한복음 11장 35절' },
  { text: '여호와는 나의 목자시니 내게 부족함이 없으리로다', reference: '시편 23편 1절' },
  { text: '너희 모든 일을 사랑으로 행하라', reference: '고린도전서 16장 14절' },
] as const
export const amenGroups = {
  welcome: ['귀한 지체가 또 왔네!', '새로운 모임이 시작됐어요!', '오늘도 함께해서 반가워요!', '앗, 기다리고 있었양!', '오늘 만나서 반가워요.', '여기 한 자리를 비워 두었어요.', '어색함도 같이 앉아도 돼요.', '천천히 오세요. 다들 반가워할 거예요.', '서로 이름부터 불러 볼까요?', '들어오는 발걸음마다 반가워요.', '함께할 시간이 생겼네요!', '고개만 끄덕여도 반가운 인사예요.', '낯설어도 함께하면 괜찮아요.', '누군가 먼저 와 주니 마음이 따뜻해요.'],
  ready: ['카드가 가만히 기다리고 있어요.', '어떤 이야기를 나눠볼까양?', '카드 한 장에 이야기가 한 줌!', '무슨 색에 먼저 마음이 가나요?', '정답 대신 이야기를 나눠요.', '잠깐, 저도 색을 고르고 있었어요.', '긴 이야기와 짧은 이야기 모두 환영해요.', '마음이 가는 카드를 골라 봐요.', '한 번 숨 쉬고 시작해도 좋아요.', '오늘의 이야기는 무슨 색일까요?', '궁금한 마음을 가볍게 꺼내 봐요.', '제가 셋까지 세기 전에 골라도 돼요!', '먼저 듣고 싶은 마음도 소중해요.'],
  picked: ['편한 만큼 이야기해요.', '서로의 말을 끝까지 들어 봐요.', '짧은 한마디도 함께 기억할 수 있어요.', '생각할 시간이 필요해도 괜찮아요.', '공감하는 고개 한 번도 따뜻해요.', '이야기를 맡겨 주셔서 고마워요.', '마음이 편한 말부터 시작해 봐요.', '이 자리에 함께 앉아 있다는 것부터 감사해요.', '예수님은 당신을 사랑하십니다.', '오늘 들은 이야기를 마음에 담아요.', '상대가 원하면 이야기를 더 들어 주세요.', '말없이 함께 있어 주는 것도 사랑이에요.'],
  changed: ['새 질문으로 천천히 이어가요.', '다른 질문으로 가볼까요?', '지금 마음에 맞는 이야기를 찾아봐요.', '넘어가도 괜찮아요.', '말하고 싶은 만큼만 나눠요.', '한 번 방향을 바꾸면 새로운 이야기가 보여요.', '아멘이도 생각을 바꿀 때가 많아요.', '다른 질문이 조용히 기다리고 있었네요.', '우리에게는 고를 여유가 있어요.'],
  exhausted: ['남은 변경권이 없어도 건너뛸 수 있어요.', '인내도 성령의 열매라구~', '오늘 말하기 편한 이야기만 나눠요.', '듣는 시간으로 보내도 괜찮아요.', '다음 카드에서 다시 만나도 좋아요.'],
  finished: ['들려주셔서 고마워요.', '귀한 이야기 나눠줘서 감사해요!', '감사는 무료입니다!', '작은 이야기가 큰 위로를 주기도 해요.', '은혜 충전 완료!', '서로의 마음을 기억해 주세요.', '오늘 들은 감사 한 가지를 기억해 봐요.', '이야기를 들어 준 친구에게 고마움을 전해요.', '한 차례를 함께 보내서 좋았어요.', '따뜻한 이야기는 마음에 남아양.', '서로를 위해 잠깐 마음을 모아 봐요.'],
  idle: ['묵상 중이신가요...?', '인내도 성령의 열매라구!', '잠깐! 기도했나요?', '조용한 시간도 선물이에요.', '작은 숨을 고르고 다시 시작해요.', '오늘 감사한 일을 한 가지 떠올려 봐요.', '저는 여기에서 숨을 고르고 있어양.', '우리 함께 복음을 전하는 사람으로 살아가요!', '곁에 있는 사람에게 먼저 안부를 물어봐요.', '친구 이름을 마음에 담아 기도해 봐요.', '말을 서두르지 않아도 괜찮아요.', '이웃에게 건넬 따뜻한 말을 생각해 봐요.'],
  miniStart: ['앗, 준비 운동을 깜빡했어요!', '준비됐나양?', '룰렛보다 제 눈이 먼저 빙글빙글!', '제가 양이라서 양보는 잘해요.', '선물 상자에 건초는 없겠죠?', '주사위는 굴리고 저는 넘어지지 않을게요.', '누가 먼저 이야기를 나눌까요?', '차례를 정하고 우리 이야기로 돌아와요.', '모예? 벌써 시작해요?'],
  miniEnd: ['순서가 정해졌어요!', '오늘의 순서가 정해졌어요!', '언제 말해도 내 이야기는 소중해요.', '먼저 하는 친구에게 박수를!', '다음 차례에도 귀를 쫑긋!', '걷듯 천천히 나눠도 좋아요.', '우리 이야기를 들을 준비 됐어요.'],
  closing: ['우리 다음에 또 만나양~', '서로의 한 주를 위해 기도할게요.', '오늘 함께해서 감사했어요.', '들었던 이야기를 따뜻하게 간직해요.', '사랑받은 마음으로 이웃을 만나 봐요.', '다음에 만날 때도 반갑게 인사해요.', '오늘의 작은 실천을 함께 기억해요.', '복음을 나누고 싶은 친구에게 안부를 전해요.', '예수님의 사랑이 한 주의 걸음마다 생각나기를 바라요.', '다시 모일 때까지 서로를 기억해요.', '잘 가요, 오늘도 함께라서 반가웠어요.', '다음에 만날 때 나누고 싶은 감사가 벌써 궁금해요.'],
} as const

export const castByEvent = {
  welcome: 'amen', ready: 'amen', picked: 'shalom', changed: 'grow', exhausted: 'word',
  finished: 'thanks', idle: 'shalom', miniStart: 'amen', miniEnd: 'gospel', closing: 'thanks',
} as const
export const dialogues = Object.entries(amenGroups).flatMap(([event, lines]) => lines.map((text, index) => ({
  id: `${event}-${index + 1}`, text, event: event as keyof typeof amenGroups,
  category: /구원|복음|전도|이웃/.test(text) ? 'gospel' : /예수|사랑/.test(text) ? 'love' : /기도/.test(text) ? 'prayer' : /감사|고마/.test(text) ? 'gratitude' : event.startsWith('mini') ? 'fun' : event,
  character: castByEvent[event as keyof typeof castByEvent],
  mood: event === 'idle' ? 'sleepy' as const : 'smile' as const,
  animation: event === 'idle' ? 'hide' as const : 'wave' as const,
  durationMs: 3500 + 250 * (index % 6),
})))
export const jokes = [
  {
    "id": "joke-001",
    "question": "성경에서 가장 뜨거운 책은?",
    "answer": "열왕기!",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-002",
    "question": "성경에서 가장 빨리 갔다 오는 책은?",
    "answer": "빌레몬서. 빌리면 어서 돌려줘야 하니까요!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-003",
    "question": "노아가 방주에서 동물들한테 가장 자주 한 말은?",
    "answer": "둘씩 줄 서 주세요!",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-004",
    "question": "요나가 바다에서 발견한 가장 뜻밖의 숙소는?",
    "answer": "물고기 배 속!",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-005",
    "question": "성경에서 반 전체가 활짝 벌어지는 곳은?",
    "answer": "홍해!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-006",
    "question": "다윗이 짐을 가볍게 챙긴 날 주머니에 넣은 것은?",
    "answer": "돌 다섯 개!",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-007",
    "question": "오병이어 이야기를 들은 빵이 가장 놀란 부분은?",
    "answer": "나누고도 남았다는 것!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-008",
    "question": "모세가 광야에서 아침 메뉴를 묻는다면?",
    "answer": "오늘도 만나!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-009",
    "question": "이스라엘 백성이 광야에서 매일 반갑게 한 인사는?",
    "answer": "만나!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-010",
    "question": "성경 속에서 문을 열어도 방이 안 나오는 문은?",
    "answer": "잠언의 한 문장!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-011",
    "question": "창세기에서 처음 나오는 출근 인사는?",
    "answer": "아담의 첫 출근지, 에덴동산으로 갑니다!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-012",
    "question": "야곱이 밤에 꿈꾼 가장 높은 교통수단은?",
    "answer": "하늘까지 닿는 사닥다리!",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-013",
    "question": "요셉의 옷장에 검정 옷만 걸기 어려운 이유는?",
    "answer": "채색옷이 눈에 확 띄니까요.",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-014",
    "question": "성경에서 이름만 들어도 기다려야 할 것 같은 사람은?",
    "answer": "아브라함. 약속을 오래 기다린 사람이니까요.",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-015",
    "question": "모세가 길을 묻는 팀에 가져온 것은?",
    "answer": "지도 대신 지팡이!",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-016",
    "question": "여리고 이야기를 들은 트럼펫이 뽐내는 말은?",
    "answer": "제 소리에는 벽도 귀를 기울여요.",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-017",
    "question": "성경에서 이름이 작아 보여도 큰 용기를 낸 나무 위 사람은?",
    "answer": "삭개오!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-018",
    "question": "베드로가 낚시 수업의 첫날 알려줄 것은?",
    "answer": "그물을 어디에 내려야 할지 잘 듣기!",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-019",
    "question": "갈릴리 배에서 가장 간절했던 일기예보는?",
    "answer": "바람이 잠잠해진다는 소식!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-020",
    "question": "오병이어를 들은 도시락통이 한 말은?",
    "answer": "나도 나눔에 한 칸 보탤게요!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-021",
    "question": "세 친구가 한 집으로 찾아오는 이야기는?",
    "answer": "아브라함이 손님을 맞이한 이야기!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-022",
    "question": "포도나무가 인사하며 꼭 붙이는 말은?",
    "answer": "가지, 떨어지지 말고 같이 있자!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-023",
    "question": "성경 속 참새가 가장 듣고 싶은 말은?",
    "answer": "너도 기억되고 있어!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-024",
    "question": "겨자씨가 운동회에서 받는 상은?",
    "answer": "크게 자라기 부문 참가상!",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-025",
    "question": "시편을 읽던 악기가 가장 먼저 하는 일은?",
    "answer": "찬양할 준비로 조율하기!",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-026",
    "question": "‘사랑은 오래 참고’를 배운 줄의 특징은?",
    "answer": "새치기 없이 오래 기다려요.",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-027",
    "question": "선한 사마리아인 이야기를 듣고 구급상자가 한 말은?",
    "answer": "필요할 때 저를 열어 주세요!",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-028",
    "question": "광야의 만나가 소풍 도시락에 붙인 안내는?",
    "answer": "오늘 먹을 만큼 챙겨 주세요!",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-029",
    "question": "‘쉬지 말고 기도하라’를 읽은 알람의 반응은?",
    "answer": "오늘은 제가 깨우기 전에 기도했네요!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-030",
    "question": "떡과 물고기가 다른 반에 전학 가고 남긴 인사는?",
    "answer": "나눌수록 반가웠어요!",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-031",
    "question": "성경에서 날개를 기다리는 독수리가 읽을 책은?",
    "answer": "새 힘을 얻는 이야기가 있는 이사야서!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-032",
    "question": "열왕기를 겨울에 펼쳐 보려는 친구에게 할 말은?",
    "answer": "제목은 뜨거워도 장갑은 챙겨요!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "bible",
    "durationMs": 6000
  },
  {
    "id": "joke-033",
    "question": "양이 가장 잘하는 것은?",
    "answer": "양보!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-034",
    "question": "아멘이가 가장 좋아하는 라면은?",
    "answer": "기도하라면!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-035",
    "question": "양이 시험지에 정답을 쓰고 하는 말은?",
    "answer": "맞았어양!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-036",
    "question": "양 두 마리가 함께 자면 무슨 소리가 날까요?",
    "answer": "양쪽에서 쿨쿨!",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-037",
    "question": "아멘이가 축구장에서 늘 확인하는 것은?",
    "answer": "잔디가 맛있어 보이는지!",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-038",
    "question": "양이 빵집에서 주문하는 빵은?",
    "answer": "양이 많은 빵!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-039",
    "question": "아멘이가 사진을 찍을 때 하는 말은?",
    "answer": "치즈 먹어도 돼양?",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-040",
    "question": "가장 착한 사자는?",
    "answer": "자원봉사자!",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-041",
    "question": "가장 긴 음식은?",
    "answer": "참기름. 참 길음!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-042",
    "question": "왕이 넘어지면?",
    "answer": "킹콩!",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-043",
    "question": "왕이 작별 인사를 하면?",
    "answer": "바이킹!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-044",
    "question": "왕이 헤어질 때 듣는 음악은?",
    "answer": "바이킹의 배웅곡!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-045",
    "question": "가장 예쁜 숫자는?",
    "answer": "십. 예쁘십니다!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-046",
    "question": "가장 바쁜 벌은?",
    "answer": "일벌!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-047",
    "question": "세상에서 제일 뜨거운 과일은?",
    "answer": "천도복숭아!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-048",
    "question": "바나나가 웃으면?",
    "answer": "바나나킥!",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-049",
    "question": "사과가 웃으면?",
    "answer": "풋사과!",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-050",
    "question": "딸기가 퇴근하면?",
    "answer": "딸기잼. 이제 쉬면서 재미있게!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-051",
    "question": "오리가 얼면?",
    "answer": "언덕!",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-052",
    "question": "소가 계단을 오르면?",
    "answer": "소오름!",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-053",
    "question": "소가 웃으면?",
    "answer": "우하하!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-054",
    "question": "소가 사과할 때 하는 말은?",
    "answer": "미안하소.",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-055",
    "question": "소가 공부하면?",
    "answer": "우등생!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-056",
    "question": "가장 짧은 소는?",
    "answer": "쇼트카우가 아니라 한 음절 소!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-057",
    "question": "곰이 사과할 때 가장 오래 하는 것은?",
    "answer": "곰곰이 생각하기!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-058",
    "question": "고양이가 거절할 때 하는 말은?",
    "answer": "안 되겠냥.",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-059",
    "question": "고양이가 좋아하는 색은?",
    "answer": "야옹색!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-060",
    "question": "개가 오랫동안 고민하면?",
    "answer": "생각이 개~속 납니다.",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-061",
    "question": "물고기가 어디 갔는지 묻는 말은?",
    "answer": "어디로 헤엄쳤어?",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-062",
    "question": "물고기가 제일 싫어하는 문장은?",
    "answer": "물 밖에서 만나!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-063",
    "question": "고래가 좋아하는 인사는?",
    "answer": "오래오래 만나자!",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-064",
    "question": "비가 자기소개를 하면?",
    "answer": "나비!",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-065",
    "question": "눈사람이 싫어하는 간식은?",
    "answer": "녹아 버리는 뜨거운 호빵!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-066",
    "question": "신발이 화를 내면?",
    "answer": "발끈!",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-067",
    "question": "운동화가 공부하면?",
    "answer": "발전!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-068",
    "question": "모자가 인사하면?",
    "answer": "모두 안녕!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-069",
    "question": "시계가 넘어질 때 하는 말은?",
    "answer": "아, 시간이 좀 필요해!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-070",
    "question": "달력에서 제일 설레는 칸은?",
    "answer": "약속을 적은 칸!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-071",
    "question": "책이 가장 좋아하는 간식은?",
    "answer": "책갈피에 끼운 작은 쪽지!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-072",
    "question": "콩이 점프하면?",
    "answer": "콩콩!",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-073",
    "question": "우유가 웃으면?",
    "answer": "빙그레!",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-074",
    "question": "땅콩이 운동장 한 바퀴를 돌면?",
    "answer": "땅콩 한 바퀴요. 아직 두 바퀴는 안 돌았어요!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-075",
    "question": "빵이 길을 비켜 주며 하는 말은?",
    "answer": "빵빵! 먼저 가세요.",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-076",
    "question": "붕어빵에 붕어가 없는 이유는?",
    "answer": "붕어는 수영하러 갔어요.",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-077",
    "question": "연필이 잘못했을 때 제일 먼저 찾는 친구는?",
    "answer": "지우개!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-078",
    "question": "냉장고가 가장 듣기 싫어하는 말은?",
    "answer": "문 열어 두고 다시 올게!",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-079",
    "question": "양이 가장 좋아하는 음악은?",
    "answer": "찬양!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-080",
    "question": "자동차가 놀라면?",
    "answer": "카놀라유!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-081",
    "question": "세상에서 가장 억울한 도형은?",
    "answer": "원통!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-082",
    "question": "가장 지켜보기 좋은 문은?",
    "answer": "전망문보다 전망이 좋은 창문!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-083",
    "question": "고양이가 좋아하는 음료는?",
    "answer": "야옹유. 한 모금만 달라냥!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-084",
    "question": "매일 일찍 출근하는 꽃은?",
    "answer": "아침에 피는 나팔꽃!",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-085",
    "question": "북극곰이 긴 여행을 떠나면?",
    "answer": "곰곰이 챙겨요, 두꺼운 옷은 이미 입었으니까요.",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-086",
    "question": "포도가 자기소개할 때 하는 말은?",
    "answer": "저희는 한 송이로 왔어요.",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-087",
    "question": "초콜릿이 화해를 청하면?",
    "answer": "우리 사이를 살살 녹여 볼래?",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-088",
    "question": "귤이 단체 사진을 찍으면?",
    "answer": "귤껍질까지 꼭 붙어 서세요!",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-089",
    "question": "딸기가 숙제할 때 고르는 연필은?",
    "answer": "잘 써지는 빨간 연필!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-090",
    "question": "당근이 대답을 자신 있게 하면?",
    "answer": "당근이지!",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-091",
    "question": "배가 가장 좋아하는 여행은?",
    "answer": "배 타고 가는 여행!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-092",
    "question": "무가 놀라면?",
    "answer": "무슨 일이야?",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-093",
    "question": "가장 조용한 운동은?",
    "answer": "밤에 옆 사람 깨우지 않고 하는 스트레칭!",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-094",
    "question": "베개가 가장 좋아하는 대화는?",
    "answer": "누워서 나누는 이야기!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-095",
    "question": "산이 아침에 하는 인사는?",
    "answer": "산뜻한 아침이에요!",
    "character": "shalom",
    "mood": "awkward",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-096",
    "question": "책상과 의자가 항상 붙어 다니는 이유는?",
    "answer": "함께해야 일이 잘 풀리니까요.",
    "character": "word",
    "mood": "surprise",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-097",
    "question": "가방이 출근길에 제일 바라는 것은?",
    "answer": "오늘 짐은 조금만!",
    "character": "amen",
    "mood": "smile",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-098",
    "question": "종이가 길을 잃으면?",
    "answer": "지도를 펼쳐요. 같은 종이라도 도움이 돼요!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-099",
    "question": "가위가 대화 중 가장 잘하는 일은?",
    "answer": "말의 중간을 싹둑 자르기!",
    "character": "grow",
    "mood": "surprise",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-100",
    "question": "실이 길을 건널 때 하는 일은?",
    "answer": "차가 오는지 좌우를 꿰뚫어 봐요.",
    "character": "gospel",
    "mood": "smile",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-101",
    "question": "이불이 아침마다 듣는 말은?",
    "answer": "오늘도 조금만 더 같이 있어 줘.",
    "character": "shalom",
    "mood": "awkward",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-102",
    "question": "달이 편지를 쓸 때 가장 먼저 적는 글자는?",
    "answer": "달에게, 오늘 밤에도 만나.",
    "character": "word",
    "mood": "surprise",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-103",
    "question": "모래시계가 운동하면?",
    "answer": "뒤집기 운동!",
    "character": "amen",
    "mood": "smile",
    "pose": "jump",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-104",
    "question": "빗자루가 가장 좋아하는 노래는?",
    "answer": "먼지를 털어 내는 신나는 노래!",
    "character": "thanks",
    "mood": "awkward",
    "pose": "wave",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-105",
    "question": "말이 길어질 때 가장 먼저 떠나는 말은?",
    "answer": "‘한마디만 할게요.’",
    "character": "grow",
    "mood": "surprise",
    "pose": "peek",
    "category": "general",
    "durationMs": 6000
  },
  {
    "id": "joke-106",
    "question": "팝콘이 영화관에서 신나는 이유는?",
    "answer": "벌써 한 번 제대로 튀었으니까요!",
    "character": "gospel",
    "mood": "smile",
    "pose": "tilt",
    "category": "general",
    "durationMs": 6000
  }
] as const
