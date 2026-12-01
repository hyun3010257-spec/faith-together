export const balanceQuestions = [
  { id: 'mountain-sea', prompt: '하루 여행을 떠난다면?', a: '산', b: '바다' },
  { id: 'sunset-sunrise', prompt: '한 장면만 골라 사진을 찍는다면?', a: '일출', b: '노을' },
  { id: 'summer-winter', prompt: '한 계절을 더 길게 즐길 수 있다면?', a: '여름', b: '겨울' },
  { id: 'praise-alone', prompt: '마음이 분주할 때 먼저 하고 싶은 건?', a: '찬양 한 곡 듣기', b: '조용히 기도하기' },
  { id: 'walk-table', prompt: '친구와 이야기를 나누기 더 편한 곳은?', a: '걸으면서', b: '밥상 앞에서' },
  { id: 'sun-rain', prompt: '쉬는 날 창밖으로 보고 싶은 풍경은?', a: '햇살 가득', b: '조용히 내리는 비' },
  { id: 'note-call', prompt: '오랜만에 친구에게 마음을 전한다면?', a: '손글씨 편지', b: '목소리로 전화' },
  { id: 'song-words', prompt: '오늘 하나만 마음에 담아 간다면?', a: '마음에 남은 찬양 한 줄', b: '마음에 남은 말씀 한 줄' },
  { id: 'practice-plan', prompt: '작은 결심을 지키는 데 무엇이 더 힘이 될까요?', a: '나만의 계획 세우기', b: '함께할 사람 찾기' },
  { id: 'early-late', prompt: '한 시간을 보너스로 받는다면?', a: '일찍 일어난 아침', b: '늦게 자도 되는 밤' },
  { id: 'book-song', prompt: '지친 친구와 잠깐 쉰다면?', a: '음악을 함께 듣기', b: '산책을 함께 하기' },
  { id: 'food-trip', prompt: '다음 모임에서 하나만 먼저 한다면?', a: '맛있는 것 먹기', b: '새로운 장소 가기' },
  { id: 'thanks-action', prompt: '고마운 마음을 표현하는 내 방식은?', a: '말로 전하기', b: '작은 행동으로 보여 주기' },
  { id: 'welcome-listen', prompt: '낯선 모임에 처음 온 사람에게 어떻게 다가갈까요?', a: '먼저 인사하기', b: '곁에서 이야기 들어 주기' },
  { id: 'verse-story', prompt: '친구와 믿음 이야기를 시작한다면?', a: '내가 겪은 이야기', b: '친구의 질문 듣기' },
  { id: 'park-movie', prompt: '혼자만의 오후가 생긴다면?', a: '공원에서 쉬기', b: '영화 한 편 보기' },
] as const

export type BalanceChoice = 'a' | 'b'
export type BalanceRound = {
  id: string; questionId: string; used: Record<string, true>; open: boolean
  voters?: Record<string, true>; previousId?: string
}
export const findBalanceQuestion = (id?: string) => balanceQuestions.find(question => question.id === id)

export function nextBalanceRound(previous: BalanceRound | undefined, id: string, seed: number, voters: Record<string, true>): BalanceRound {
  const remaining = balanceQuestions.filter(question => !previous?.used[question.id])
  const candidates = remaining.length ? remaining : balanceQuestions.filter(question => question.id !== previous?.questionId)
  const question = previous ? candidates[Math.floor(seed * candidates.length)] : balanceQuestions[0]
  return {
    id, questionId: question.id, used: { ...(remaining.length ? previous?.used : {}), [question.id]: true },
    open: true, voters, ...(previous ? { previousId: previous.id } : {}),
  }
}
