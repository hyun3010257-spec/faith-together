export const mealMenu = {
  gimbap: { name: '김밥', color: '#c3e3c5', file: 'Gimbap_1.jpg', author: 'Brücke-Osteuropa', license: 'CC0 1.0', licensePath: 'publicdomain/zero/1.0' },
  tteokbokki: { name: '떡볶이', color: '#ffd1c6', file: 'Tteokbokki.JPG', author: 'Popo le Chien', license: 'CC0 1.0', licensePath: 'publicdomain/zero/1.0' },
  bibimbap: { name: '비빔밥', color: '#f6dda6', file: 'Bibimbap_meal.jpg', author: 'Aerous', license: 'CC BY 4.0', licensePath: 'licenses/by/4.0' },
  chicken: { name: '양념치킨', color: '#f6beab', file: 'Yangnyeom-chicken.jpg', author: 'Brandon Oh', license: 'CC0 1.0', licensePath: 'publicdomain/zero/1.0' },
  jajangmyeon: { name: '짜장면', color: '#ddd1ef', file: 'Jajangmyeon_짜장면.jpg', author: '사랑', license: '퍼블릭 도메인', licensePath: '' },
  ramyeon: { name: '라면', color: '#c8e5f2', file: 'Korea_Ramyeon.jpg', author: 'Kgw5360', license: 'CC BY-SA 4.0', licensePath: 'licenses/by-sa/4.0' },
} as const

export type MealId = keyof typeof mealMenu
export const mealIds = Object.keys(mealMenu) as MealId[]
export const outingOptions = { food: { name: '음식', color: '#ffd1a6' }, cafe: { name: '카페', color: '#cce4d0' } } as const
export const rouletteOptions = { ...mealMenu, ...outingOptions }
export type CustomMealId = `custom-${string}`
export type MealChoice = keyof typeof rouletteOptions | CustomMealId
export type MealMode = 'menu' | 'outing'
export const mealSpinMs = 2500
export type MealRound = { result: MealChoice; candidates: Partial<Record<MealChoice, true>>; revision: number; startedAt: number }
export type MealPlan = Partial<Record<MealMode, MealRound>> & {
  date?: string; location?: string; suggestions?: Partial<Record<CustomMealId, string>>
}

const suggestionColors = ['#f6dda6', '#ddd1ef', '#c8e5f2', '#c3e3c5', '#ffd1c6']

export function customMealId(name: string): CustomMealId {
  const bytes = new TextEncoder().encode(name.toLowerCase())
  return `custom-${btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`
}

export function mealOption(id: MealChoice, plan?: MealPlan) {
  if (id in rouletteOptions) return rouletteOptions[id as keyof typeof rouletteOptions]
  const index = Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % suggestionColors.length
  return { name: plan?.suggestions?.[id as CustomMealId] ?? '직접 추가한 메뉴', color: suggestionColors[index] }
}
