export const stageActs = {
  yechan: { title: '랩', button: '랩 듣기' },
  dancer: { title: '댄스', button: '워십 공연 재생' },
  dj: { title: '무대', button: '비트 틀기' },
} as const
export type StageAct = keyof typeof stageActs
export type Groove = 'house' | 'funk' | 'pop' | 'garage' | 'disco' | 'bounce' | 'breaks' | 'anthem'

type Song = {
  id: string
  title: string
  bpm: number
  root: number
  groove: Groove
  chords: readonly number[]
  melody: readonly number[]
  chorus: readonly string[]
  rap: readonly string[]
}
const catalogue: Song[] = [
  { id: 'light', title: '빛을 따라', bpm: 126, root: 62, groove: 'house', chords: [0, 7, 9, 5], melody: [4, 7, 9, 7, 4, 2, 4, 7], chorus: ['빛을 따라 걸어요', '주님 함께 하세요', '두 손 들어 찬양해', '오늘도 기뻐해요'], rap: ['마음에 불이 켜져, 한 걸음 더', '혼자 걷던 길이 이제 우리 걸음', '한마디의 다정함, 오늘의 방향', '빛을 따라 두 발로 나아가'] },
  { id: 'joy', title: '기쁨이 번져', bpm: 118, root: 60, groove: 'funk', chords: [0, 5, 7, 0], melody: [2, 4, 7, 9, 7, 5, 4, 2], chorus: ['기쁨이 번져 가요', '손뼉을 같이 쳐요', '주님 사랑 그 안에', '오늘을 감사해요'], rap: ['손뼉이 닿는 순간, 어색함은 쉼표', '작은 웃음 하나가 오늘의 신호', '옆자리 이야기에도 귀를 기울여', '받은 기쁨 한 조각을 나눠'] },
  { id: 'steps', title: '한 걸음 더', bpm: 132, root: 63, groove: 'pop', chords: [9, 5, 0, 7], melody: [9, 7, 4, 5, 7, 9, 11, 7], chorus: ['한 걸음 더 나아가', '주님 손을 붙들고', '두려움은 내려놔', '우리 함께 걸어요'], rap: ['한 걸음 더, 아주 작아도 돼', '느린 발에도 길은 생기기에', '넘어진 친구 옆에 손을 내밀어', '같이 걷는 오늘을 기억해'] },
  { id: 'peace', title: '평안의 파도', bpm: 130, root: 57, groove: 'garage', chords: [5, 0, 7, 9], melody: [7, 9, 12, 9, 7, 4, 2, 4], chorus: ['평안이 밀려와요', '주님 곁에 머물러', '마음의 문을 열어', '사랑을 나눠요'], rap: ['급한 마음 잠깐 내려놓고 숨', '작은 기도 한 줄도 귀하게 품어', '파도 소리 속에 발맞춰 걸어', '곁에 있는 사람에게 평안을 전해'] },
  { id: 'thanks', title: '감사의 리듬', bpm: 124, root: 65, groove: 'disco', chords: [0, 9, 5, 7], melody: [4, 4, 7, 12, 9, 7, 5, 4], chorus: ['감사로 하루 열어', '주님께 노래해요', '작은 것 하나까지', '사랑으로 기억해'], rap: ['커다란 박수보다 안부 문자 한 줄', '별일 없는 하루에도 고마움이 숨어', '받은 친절 하나, 이름을 불러 줘', '감사의 박자에 걸음을 맞춰'] },
  { id: 'bloom', title: '작은 믿음 활짝', bpm: 112, root: 60, groove: 'bounce', chords: [0, 2, 5, 7], melody: [0, 2, 4, 7, 7, 9, 7, 4], chorus: ['작은 믿음 자라요', '주님 빛을 비춰요', '서로를 응원해요', '사랑으로 피어요'], rap: ['작은 씨앗 하나, 속도는 천천히', '오늘의 한마디가 서로에게 햇빛', '먼저 손 내밀고, 웃으며 기다려', '서로의 좋은 소식을 함께 기뻐해'] },
  { id: 'voice', title: '한 목소리', bpm: 136, root: 62, groove: 'breaks', chords: [9, 7, 5, 0], melody: [7, 9, 12, 14, 12, 9, 7, 4], chorus: ['한 목소리 모아서', '기쁨으로 찬양해', '낯선 친구 곁에도', '주님 사랑 전해요'], rap: ['다른 음색 같은 박자, 난 네 이야길 들어', '말문이 막히면 잠깐 멈춰도 괜찮아', '주고받은 한마디가 오늘의 후렴', '한 목소리로 기쁨을 전해'] },
  { id: 'praise', title: '두 손 들어', bpm: 140, root: 64, groove: 'anthem', chords: [0, 5, 9, 7], melody: [4, 7, 12, 16, 14, 12, 9, 7], chorus: ['두 손 들어 찬양해', '주님 이름 높여요', '온 마음으로 기뻐', '함께 노래해요'], rap: ['두 손 들어, 가벼운 마음으로', '오늘의 걱정은 한 박자 뒤로', '힘이 필요한 친구의 이름을 불러', '같이 부르는 후렴이 우리를 이어'] },
]

const mixNames = ['클럽 믹스', '펑크 믹스', '팝 리믹스', 'UK 개러지', '디스코 믹스', '바운스 믹스', '브레이크비트', '피날레 믹스']
export type Performance = { id: string; act: StageAct; title: string; song: Song; bpm: number; palette: number }
export const performances: Performance[] = (Object.keys(stageActs) as StageAct[]).flatMap((act, i) =>
  catalogue.map((song, n) => ({
    id: act + '-' + song.id, act, song, title: act === 'dj' ? song.title + ' · ' + mixNames[n] : song.title,
    bpm: song.bpm + (act === 'dj' ? 10 : act === 'yechan' ? -8 : 0),
    palette: (n + i * 2) % 8,
  })),
)

export function drawPerformance(act?: StageAct, except?: Performance) {
  const choices = performances.filter(performance => (!act || performance.act === act) && performance !== except)
  return choices[Math.floor(Math.random() * choices.length)]
}
