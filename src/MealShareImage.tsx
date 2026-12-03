import { useEffect, useState } from 'react'
import { Download, ImagePlus, Share2 } from 'lucide-react'

type ShareDetails = { roomName: string; date: string; menu?: string; outing?: string; location?: string }
const koreanDate = new Intl.DateTimeFormat('ko-KR', {
  year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC',
})

async function makeShareFile({ roomName, date, menu, outing, location }: ShareDetails) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 860
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image generation unavailable')
  const ctx = context
  const glow = ctx.createLinearGradient(0, 0, 1080, 860)
  glow.addColorStop(0, '#f9efda')
  glow.addColorStop(1, '#dbe9dc')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1080, 860)

  for (const [x, y, radius, color] of [[55, 48, 160, '#e8bd8d'], [1030, 785, 205, '#b4cfbd']] as const) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fillStyle = '#fffaf0'
  ctx.beginPath()
  ctx.roundRect(68, 70, 944, 720, 42)
  ctx.fill()

  function line(value: string, y: number, size: number, weight: number, color: string) {
    ctx.fillStyle = color
    ctx.font = `${weight} ${size}px "Malgun Gothic", "Noto Sans KR", sans-serif`
    ctx.fillText(value, 134, y, 812)
  }

  line('일용한 양식 정하기', 169, 37, 700, '#516956')
  line(roomName, 246, 53, 800, '#21362a')
  ctx.strokeStyle = '#d9ddd0'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(134, 295)
  ctx.lineTo(946, 295)
  ctx.stroke()
  line('함께 갈 날짜', 373, 36, 700, '#516956')
  line(koreanDate.format(new Date(`${date}T12:00:00Z`)), 470, 57, 800, '#21362a')
  if (location) line(`장소  ${location}`, 546, 40, 700, '#21362a')
  if (outing || menu) line([outing && `음식·카페  ${outing}`, menu && `뽑힌 메뉴  ${menu}`].filter(Boolean).join('   ·   '), location ? 620 : 594, 38, 700, '#51442e')
  line('우리, 믿음으로 잇다', 704, 34, 700, '#516956')

  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => {
    if (value) resolve(value)
    else reject(new Error('Could not render PNG'))
  }, 'image/png'))
  return new File([blob], `셀-모임-${date}.png`, { type: 'image/png' })
}

export function MealShareImage(details: ShareDetails) {
  const [output, setOutput] = useState<{ file: File; url: string }>()
  const [creating, setCreating] = useState(false)
  const [feedback, setFeedback] = useState('')
  useEffect(() => () => { if (output) URL.revokeObjectURL(output.url) }, [output])

  async function create() {
    setCreating(true)
    setFeedback('')
    try {
      const file = await makeShareFile(details)
      setOutput({ file, url: URL.createObjectURL(file) })
    } catch {
      setFeedback('공유 이미지를 만들지 못했어요. 다시 시도해 주세요.')
    } finally { setCreating(false) }
  }

  async function share() {
    if (!output) return
    setFeedback('')
    if (navigator.canShare?.({ files: [output.file] })) {
      try {
        await navigator.share({ title: `${details.roomName} 모임 날짜`, files: [output.file] })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    setFeedback('이미지를 저장한 뒤 카카오톡 대화방에 첨부해 주세요.')
  }

  return <div className="meal-share">
    {!output ? <button type="button" className="secondary" disabled={creating} onClick={create}>
      <ImagePlus size={17}/> {creating ? '이미지 만드는 중…' : '공유 이미지 만들기'}
    </button> : <>
      <img src={output.url} alt={`${details.roomName}, 함께 갈 날짜 ${details.date}${details.location ? `, 장소 ${details.location}` : ''} 공유 이미지`} width="1080" height="860"/>
      <div className="button-row">
        <button type="button" className="primary" onClick={share}><Share2 size={17}/> 카카오톡으로 공유</button>
        <a className="secondary meal-image-download" href={output.url} download={output.file.name}><Download size={17}/> 이미지 저장</a>
      </div>
      <p className="muted">기기의 공유 메뉴가 열리면 카카오톡을 선택해요.</p>
    </>}
    {feedback && <p role="status">{feedback}</p>}
  </div>
}
