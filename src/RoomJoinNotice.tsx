import { useEffect, useRef, useState } from 'react'
import type { Member } from './game'
import { RoomAvatar } from './RoomAppearance'

export function RoomJoinNotice({ members, uid }: { members: Record<string, Member>; uid: string }) {
  const known = useRef<Set<string> | undefined>(undefined)
  const popup = useRef<HTMLDivElement>(null)
  const [pending, setPending] = useState<(Member & { id: string })[]>([])
  const current = pending[0]

  useEffect(() => {
    if (!known.current) { known.current = new Set(Object.keys(members)); return }
    const newcomers = Object.entries(members).filter(([id]) => id !== uid && !known.current?.has(id))
    for (const [id] of newcomers) known.current.add(id)
    if (newcomers.length) setPending(list => [...list, ...newcomers.map(([id, member]) => ({ ...member, id }))])
  }, [members, uid])

  useEffect(() => {
    if (!current) return
    const panel = popup.current
    panel?.showPopover?.()
    const timer = window.setTimeout(() => setPending(list => list.slice(1)), 4400)
    return () => { window.clearTimeout(timer); panel?.hidePopover?.() }
  }, [current])

  return <div ref={popup} popover="manual" className="room-join-notice" role="status" hidden={!current}>
    {current && <><RoomAvatar {...current}/><span><strong>{current.name}</strong> 님이 초대받아 들어왔어요.</span></>}
  </div>
}
