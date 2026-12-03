export const chanbitTrack = {
  title: '우리의 걸음',
  file: 'chanbit-our-steps-v1.wav',
  bpm: 96,
  // This chart describes the bundled recording, including its repeated drum pattern.
  meter: '4/4',
  chords: ['D♯m', 'C♯', 'B', 'F♯', 'D♯m', 'C♯', 'B', 'F♯'],
  drumParts: [
    { name: '하이햇', steps: [0, 2, 4, 6, 8, 10, 12, 14] },
    { name: '스네어', steps: [4, 12] },
    { name: '킥', steps: [0, 3, 7, 10, 14] },
  ],
  verses: [
    '작은 한 걸음, 골목 끝을 돌아. 네가 건넨 안부, 하루에 불이 올라.',
    '복음은 내게 먼저 온 사랑. 그 사랑을 들고 네 곁으로 가.',
    '말이 막히면 잠깐, 네 얘길 들어. 웃음 한 번에 닫힌 마음이 열려.',
    '오늘의 이 박자, 서로의 걸음에 맞춰. 주님 안에서 우리 믿음으로 이어.',
  ],
} as const
