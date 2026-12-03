export const roomCharacters = ['amen', 'thanks', 'grow', 'gospel', 'shalom', 'word'] as const
export type RoomCharacter = (typeof roomCharacters)[number]
export const isRoomCharacter = (value: unknown): value is RoomCharacter =>
  typeof value === 'string' && roomCharacters.some(character => character === value)

export const roomBackgrounds = {
  cream: { name: '크림', light: '#f8f7f0', dark: '#151e1a' },
  mint: { name: '민트', light: '#e7f4e9', dark: '#17271f' },
  sky: { name: '하늘', light: '#e5f1fa', dark: '#17242f' },
  lilac: { name: '라벤더', light: '#f0e9f8', dark: '#251e32' },
  rose: { name: '장밋빛', light: '#faecef', dark: '#2e1d27' },
} as const
export type RoomBackground = keyof typeof roomBackgrounds
export const roomBackgroundIds = Object.keys(roomBackgrounds) as RoomBackground[]
