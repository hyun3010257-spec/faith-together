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

const photoLimit = 12000
export const isRoomPhoto = (value: unknown): value is string => typeof value === 'string' &&
  value.length <= photoLimit && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)

export async function prepareRoomPhoto(file: File): Promise<string> {
  if (file.size > 24 * 1024 * 1024) throw new Error('24MB 이하 사진을 골라 주세요.')
  const url = URL.createObjectURL(file)
  try {
    const photo = new Image()
    photo.src = url
    await photo.decode().catch(() => { throw new Error('사진을 열 수 없어요. JPG, PNG 또는 WebP 사진을 골라 주세요.') })
    const size = Math.min(photo.naturalWidth, photo.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = Math.min(size, 144)
    const context = canvas.getContext('2d', { alpha: false })
    if (!context || !size) throw new Error('사진을 처리하지 못했어요.')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(photo, (photo.naturalWidth - size) / 2, (photo.naturalHeight - size) / 2, size, size, 0, 0, canvas.width, canvas.height)
    for (const quality of [.78, .6, .4, .23]) {
      const result = canvas.toDataURL('image/jpeg', quality)
      if (isRoomPhoto(result)) return result
    }
    throw new Error('사진을 줄이지 못했어요. 다른 사진으로 시도해 주세요.')
  } finally { URL.revokeObjectURL(url) }
}
