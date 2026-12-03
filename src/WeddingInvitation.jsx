import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { invitationFonts } from './lib/invitationFonts.js'
import { backgroundMotifs } from './lib/backgroundMotifs.js'
import { getGuestGreeting } from './lib/invitationText.js'

function formatDate(value) {
  if (!value) return ''
  return new Date(`${value}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

function makeMapsSearchLink(location, city) {
  const query = [location, city].filter(Boolean).join(', ')
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : ''
}

function WeddingCountdown({ date, time }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  if (!date) return null
  const timeMatch = /^(\d{1,2}):(\d{2})/.exec(time || '')
  const clock = timeMatch ? `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}` : '00:00'
  const target = new Date(`${date}T${clock}:00`)
  if (Number.isNaN(target.getTime())) return null
  const remaining = target.getTime() - now
  const eventDay = new Date(`${date}T00:00:00`)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  if (remaining <= 0) {
    return eventDay.getTime() === today.getTime()
      ? <p className="wedding-sheet-countdown">Hari ini</p>
      : null
  }
  const totalSeconds = Math.floor(remaining / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (value) => String(value).padStart(2, '0')
  return <div className="wedding-sheet-timer" role="timer" aria-label={`Hitung mundur ${days} hari ${hours} jam ${minutes} menit ${seconds} detik`}>
    {[[days, 'Hari'], [pad(hours), 'Jam'], [pad(minutes), 'Menit'], [pad(seconds), 'Detik']].map(([value, label]) => <span key={label}>
      <strong>{value}</strong>
      <small>{label}</small>
    </span>)}
  </div>
}

function WeddingEventIcon({ reception }) {
  return <svg className="wedding-sheet-event-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    {reception ? <>
      <path d="M32 8v8m0 32v8M8 32h8m32 0h8M15 15l6 6m22 22 6 6m0-34-6 6m-22 22-6 6" />
      <path d="M32 18c2.8 4.7 5.2 7.1 9.9 9.9-4.7 2.8-7.1 5.2-9.9 9.9-2.8-4.7-5.2-7.1-9.9-9.9 4.7-2.8 7.1-5.2 9.9-9.9Z" />
      <circle cx="32" cy="32" r="4" />
      <path d="M23 51c3.4-2.4 6.4-3.6 9-3.6s5.6 1.2 9 3.6" />
    </> : <>
      <circle cx="25" cy="36" r="13" />
      <circle cx="39" cy="36" r="13" />
      <path d="m32 12 5 6-5 6-5-6 5-6ZM13 20c4-5 8-7 13-7m25 7c-4-5-8-7-13-7" />
      <path d="M17 16v8m30-8v8" />
    </>}
  </svg>
}

function WeddingFamilyIcon({ bride }) {
  return <svg className="wedding-sheet-event-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true">
    {bride ? <>
      <path d="M22 27c0-9 4.5-14 10-14s10 5 10 14v4c0 8-4.5 14-10 14s-10-6-10-14v-4Z" />
      <path d="m22 25-5-7 9 2 6-7 6 7 9-2-5 7m-20 1c3 2 7 3 10 3s7-1 10-3" />
      <path d="M12 54c2-9 9-14 20-14s18 5 20 14H12Z" />
      <path d="M27 42l5 6 5-6m-5 6v6" />
      <circle cx="32" cy="8" r="2" />
    </> : <>
      <path d="M21 27c0-9 4.5-14 11-14s11 5 11 14v5c0 8-5 13-11 13s-11-5-11-13v-5Z" />
      <path d="M19 27c1-10 5-17 13-17s12 7 13 17l-5-5-8-3-8 3-5 5Z" />
      <path d="M11 54c2-9 9-14 21-14s19 5 21 14H11Z" />
      <path d="m25 42 7 7 7-7m-7 7v5m-8-12-5 4 5 5m18-9 5 4-5 5" />
      <path d="m28 30 4 3 4-3" />
    </>}
  </svg>
}

function WeddingMapIllustration({ label }) {
  return <div className="wedding-location-map" role="img" aria-label={`Ilustrasi peta untuk ${label}; buka Google Maps untuk petunjuk lokasi`}>
    <svg viewBox="0 0 720 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="720" height="420" fill="var(--invite-map-base)" />
      <path className="wedding-location-road" d="M-35 106H755M-30 327 755 175M240-28l99 478M565-26l-74 474" />
      <path className="wedding-location-road wedding-location-road-minor" d="m-20 235 220-38 75 29 155-28 68-46 238-44M90-18l32 126-44 66 40 95-35 178m486-474-42 121 32 67-35 91 44 156" />
      <path className="wedding-location-route" d="M360 210c52 0 80 20 80 66" />
      <path className="wedding-location-pin" d="M360 109c-27.6 0-50 22.4-50 50 0 37.5 50 84 50 84s50-46.5 50-84c0-27.6-22.4-50-50-50Z" />
      <circle className="wedding-location-pin-center" cx="360" cy="158" r="13" />
    </svg>
    <span className="wedding-location-map-caption">Peta {label}</span>
  </div>
}

function ResizeArrow() {
  return <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M4 4 12 12M6 12h6V6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
}

const animationParticles = Array.from({ length: 18 }, (_, index) => ({
  x: `${(index * 47 + 11) % 100}%`,
  y: `${10 + ((index * 29) % 78)}%`,
  delay: `${-((index * 173) % 950) / 100}s`,
  duration: `${9 + ((index * 7) % 7)}s`,
  size: `${10 + ((index * 13) % 10)}px`,
  drift: `${((index * 31) % 100) - 50}px`,
}))

export default function WeddingInvitation({ couple, draft, opened, onMusicSettings, onPhotoTransform, editableCover = false, allowCoverCardMove = true, fixedCanvas = false, coverTextSettings, coverCardSettings, selectedCoverText, onSelectCoverText, onFocusCoverText, onSelectMenuGroup, onClearCoverSelection, onUpdateCoverTextSetting, onUpdateCoverCardSetting, onUpdateMenuGroupSetting, showPinchHint = false, onDismissPinchHint, rsvp, onRsvp }) {
  const musicPlayer = useRef(null)
  const sectionTrigger = useRef(null)
  const sectionBackButton = useRef(null)
  const sectionCloseTimer = useRef(null)
  const photoGesture = useRef(null)
  const photoResizeGesture = useRef(null)
  const textGesture = useRef(null)
  const textResizeGesture = useRef(null)
  const textElementRefs = useRef(new Map())
  const coverCardRefs = useRef(new Map())
  const coverCardGesture = useRef(null)
  const menuGroupGesture = useRef(null)
  const menuResizeGesture = useRef(null)
  const menuWasDragged = useRef(false)
  const textWasDragged = useRef(false)
  const [musicPlaying, setMusicPlaying] = useState(false)
  const [musicPlaybackError, setMusicPlaybackError] = useState('')
  const [centerSnapped, setCenterSnapped] = useState(false)
  const [selectedTextSize, setSelectedTextSize] = useState(null)
  const centerSnapActive = useRef(false)
  const centerSnapTimer = useRef(null)
  const previousCoverLayout = useRef(draft?.layout)
  useEffect(() => {
    if (!opened || editableCover || !draft?.musicData || !musicPlayer.current) return undefined
    const player = musicPlayer.current
    player.play().catch((error) => {
      if (error?.name !== 'NotAllowedError' && error?.name !== 'AbortError') {
        console.error('Gagal memulai musik otomatis:', error)
        setMusicPlaybackError('Musik tidak dapat dimuat. Periksa koneksi atau file musik.')
      }
    })
    return () => player.pause()
  }, [draft?.musicData, editableCover, opened])
  useEffect(() => () => {
    window.clearTimeout(centerSnapTimer.current)
    window.clearTimeout(sectionCloseTimer.current)
  }, [])
  const palettes = {
    forest: ['#f3eddf', '#263c30', '#b8935b'],
    ivory: ['#f7f4ec', '#544b3e', '#a7895e'],
    sage: ['#e8eee5', '#3e5a48', '#b08b58'],
    rose: ['#f2e8e5', '#694d52', '#b78477'],
  }
  const [paper, ink, accent] = palettes[draft?.palette] || palettes.forest
  const [activeSection, setActiveSection] = useState(null)
  const [sectionClosing, setSectionClosing] = useState(false)
  const style = {
    '--invite-paper': paper,
    '--invite-ink': ink,
    '--invite-accent': accent,
    '--invite-background-color': draft?.backgroundColor || ink,
    '--invite-motif-image': `url("${backgroundMotifs.find((motif) => motif.id === draft?.backgroundMotif)?.image || backgroundMotifs[0].image}")`,
    ...(draft?.fontColor ? { '--invite-font-color': draft.fontColor } : {}),
  }
  const hasReception = Boolean(draft?.receptionDate || draft?.receptionTime || draft?.receptionVenue || draft?.receptionAddress)
  const events = [
    { title: 'Akad Nikah', date: draft?.eventDate, time: draft?.akadTime, venue: draft?.venue, address: draft?.address, mapLink: draft?.mapLink || makeMapsSearchLink(draft?.address || draft?.venue, draft?.city) },
    ...(hasReception ? [{ title: 'Resepsi', date: draft?.receptionDate, time: draft?.receptionTime, venue: draft?.receptionVenue || draft?.venue, address: draft?.receptionAddress || draft?.address, mapLink: makeMapsSearchLink(draft?.receptionAddress || draft?.receptionVenue || draft?.address || draft?.venue, draft?.city) }] : []),
  ]
  const firstName = draft?.groomNickname || draft?.groom?.split(/\s+/)[0] || 'M'
  const secondName = draft?.brideNickname || draft?.bride?.split(/\s+/)[0] || 'M'
  const initials = `${firstName[0] || 'M'} & ${secondName[0] || 'M'}`
  const menu = Array.isArray(draft?.menuOrder) ? draft.menuOrder : ['acara', 'keluarga', 'peta', 'doa']
  const menuLabels = { acara: 'Acara', keluarga: 'Keluarga', peta: 'Peta', doa: 'Doa' }
  const editableText = editableCover && onSelectCoverText && onUpdateCoverTextSetting
  const textSettings = coverTextSettings || draft?.coverTextSettings || {}
  const cardSettings = coverCardSettings || draft?.coverCardSettings || {}
  const selectedCoverCard = ['initials', 'couple', 'date'].includes(selectedCoverText)
    ? 'names'
    : selectedCoverText === 'greeting' ? 'greeting' : null
  const getCanvasScale = () => {
    if (!fixedCanvas) return { x: 1, y: 1 }
    const cover = textElementRefs.current.get('couple')?.closest('.wedding-cover')
    const bounds = cover?.getBoundingClientRect()
    return bounds?.width && bounds?.height
      ? { x: bounds.width / 390, y: bounds.height / 845 }
      : { x: 1, y: 1 }
  }
  useEffect(() => {
    if (!selectedCoverText || selectedCoverText === 'menu-group' || selectedCoverText === 'photo') return
    const element = textElementRefs.current.get(selectedCoverText)
    if (element) {
      const { y } = getCanvasScale()
      setSelectedTextSize(Math.round(Number.parseFloat(window.getComputedStyle(element).fontSize) / y))
    }
  }, [selectedCoverText, textSettings])
  useLayoutEffect(() => {
    previousCoverLayout.current = draft?.layout
    const greetingSettings = textSettings.greeting || {}
    if (Number.isFinite(greetingSettings.x) || Number.isFinite(greetingSettings.y)) return
    const greeting = textElementRefs.current.get('greeting')
    const greetingContainer = greeting?.closest('.wedding-cover-greeting')
    const menu = greeting?.closest('.wedding-cover')?.querySelector('.wedding-cover-menu')
    if (!greetingContainer || !greeting || !menu) return

    const { x, y } = getCanvasScale()
    const containerRect = greetingContainer.getBoundingClientRect()
    const textRect = greeting.getBoundingClientRect()
    const menuRect = menu.getBoundingClientRect()
    const safeInset = 4
    let shiftX = textRect.left < containerRect.left + safeInset
      ? containerRect.left + safeInset - textRect.left
      : textRect.right > containerRect.right - safeInset
        ? containerRect.right - safeInset - textRect.right
        : 0

    const overlapsMenuHorizontally = textRect.right > menuRect.left && textRect.left < menuRect.right
    let shiftY = textRect.top < containerRect.top + safeInset
      ? containerRect.top + safeInset - textRect.top
      : textRect.bottom > containerRect.bottom - safeInset
        ? containerRect.bottom - safeInset - textRect.bottom
        : 0

    if (overlapsMenuHorizontally && textRect.bottom > menuRect.top - 8) {
      const targetTop = menuRect.top - textRect.height - 8
      shiftY = targetTop - textRect.top
    }

    if (Math.abs(shiftX) >= 0.5 || Math.abs(shiftY) >= 0.5) {
      const nextX = (textSettings.greeting?.x || 0) + shiftX / x
      const nextY = (textSettings.greeting?.y || 0) + shiftY / y
      if (onUpdateCoverTextSetting) {
        onUpdateCoverTextSetting('greeting', { x: nextX, y: nextY })
      } else {
        greeting.style.transform = fixedCanvas
          ? `translate(${nextX * 100 / 390}cqw, ${nextY * 100 / 845}cqh)`
          : `translate(${nextX}px, ${nextY}px)`
      }
    }
  }, [draft?.layout, draft?.buttonStyle, draft?.menuGroupSettings?.x, draft?.menuGroupSettings?.y, draft?.menuGroupSettings?.scale])
  const showCenterSnap = () => {
    window.clearTimeout(centerSnapTimer.current)
    centerSnapActive.current = true
    setCenterSnapped(true)
  }
  const clearCenterSnap = () => {
    window.clearTimeout(centerSnapTimer.current)
    centerSnapActive.current = false
    setCenterSnapped(false)
  }
  const finishCenterSnap = () => {
    if (!centerSnapActive.current) return clearCenterSnap()
    window.clearTimeout(centerSnapTimer.current)
    centerSnapTimer.current = window.setTimeout(() => {
      centerSnapActive.current = false
      setCenterSnapped(false)
    }, 550)
  }
  const resizeCoverText = (id, deltaX, initialSize) => {
    const size = Math.min(96, Math.max(8, Math.round(initialSize + deltaX / 2)))
    setSelectedTextSize(size)
    const selectedElement = textElementRefs.current.get(id)
    if (selectedElement) {
      const { y } = getCanvasScale()
      const gesture = textResizeGesture.current?.id === id ? textResizeGesture.current : null
      selectedElement.style.fontSize = fixedCanvas ? `${size * 100 / 845}cqh` : `${size}px`
      const selectedRect = selectedElement.getBoundingClientRect()
      const neighbors = gesture?.neighbors || [...textElementRefs.current.entries()]
        .filter(([otherId, element]) => {
          if (otherId === id || otherId.startsWith('menu-')) return false
          return element.getBoundingClientRect().top >= selectedRect.bottom
        })
        .map(([otherId, element]) => {
          const rect = element.getBoundingClientRect()
          return { id: otherId, top: rect.top, left: rect.left, right: rect.right, height: rect.height, baseY: textSettings[otherId]?.y || 0 }
        })

    const placedNeighbors = []
    for (const neighbor of neighbors) {
      const element = textElementRefs.current.get(neighbor.id)
      if (!element) continue
      const currentRect = element.getBoundingClientRect()
      const appliedY = gesture?.appliedY.get(neighbor.id) ?? neighbor.baseY
      const naturalTop = currentRect.top - (appliedY - neighbor.baseY) * y
        const overlapsHorizontally = selectedRect.left < neighbor.right && selectedRect.right > neighbor.left
        let targetTop = overlapsHorizontally
          ? Math.max(neighbor.top, selectedRect.bottom + 4)
          : neighbor.top
        for (const placed of placedNeighbors) {
          if (neighbor.left < placed.right && neighbor.right > placed.left) {
            targetTop = Math.max(targetTop, placed.bottom + 4)
          }
        }
        const nextY = Math.round((neighbor.baseY + (targetTop - naturalTop) / y) * 10) / 10
        if (Math.abs(nextY - appliedY) >= 0.1) {
          gesture?.appliedY.set(neighbor.id, nextY)
          onUpdateCoverTextSetting(neighbor.id, { y: nextY })
        }
        placedNeighbors.push({
          left: neighbor.left,
          right: neighbor.right,
          bottom: targetTop + currentRect.height,
        })
      }
    }
    onUpdateCoverTextSetting(id, { size })
  }
  const handleTextPointerDown = (event, id) => {
    if (!selectedCoverText || selectedCoverText !== id) onFocusCoverText?.(id)
    event.preventDefault()
    event.stopPropagation()
    clearCenterSnap()
    const currentSettings = textSettings[id] || {}
    const cover = event.currentTarget.closest('.wedding-cover')
    const coverBounds = cover?.getBoundingClientRect()
    const textBounds = textElementRefs.current.get(id)?.getBoundingClientRect()
    if (!coverBounds || !textBounds) return
    const scaleX = coverBounds.width / 390 || 1
    const scaleY = coverBounds.height / 845 || 1
    const blockers = id === 'greeting'
      ? [...cover.querySelectorAll('.wedding-cover-heading, .wedding-cover-names, .wedding-cover-menu a')]
        .map((element) => {
          const rect = element.getBoundingClientRect()
          return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right }
        })
      : []
    const currentY = currentSettings.y || 0
    textGesture.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scaleX,
      scaleY,
      x: currentSettings.x || 0,
      y: currentY,
      minY: coverBounds.top + 12 - textBounds.top,
      maxY: coverBounds.bottom - 12 - textBounds.bottom,
      bounds: { top: textBounds.top, bottom: textBounds.bottom, left: textBounds.left, right: textBounds.right },
      blockers,
      moved: false,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handleTextPointerMove = (event, id) => {
    const gesture = textGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId || gesture.id !== id) return
    const deltaX = event.clientX - gesture.startX
    const deltaY = event.clientY - gesture.startY
    if (Math.hypot(deltaX, deltaY) > 3) gesture.moved = true
    if (!gesture.moved) return
    const nextX = Math.min(120, Math.max(-120, Math.round(gesture.x + deltaX / gesture.scaleX)))
    const snappedX = Math.abs(nextX) <= 10 ? 0 : nextX
    const appliedDeltaX = (snappedX - gesture.x) * gesture.scaleX
    let minDeltaY = gesture.minY
    let maxDeltaY = gesture.maxY
    for (const blocker of gesture.blockers) {
      const nextLeft = gesture.bounds.left + appliedDeltaX
      const nextRight = gesture.bounds.right + appliedDeltaX
      if (nextLeft >= blocker.right || nextRight <= blocker.left) continue
      if (gesture.bounds.bottom <= blocker.top) {
        maxDeltaY = Math.min(maxDeltaY, blocker.top - gesture.bounds.bottom - 8)
      } else if (gesture.bounds.top >= blocker.bottom) {
        minDeltaY = Math.max(minDeltaY, blocker.bottom - gesture.bounds.top + 8)
      } else if ((gesture.bounds.top + gesture.bounds.bottom) / 2 < (blocker.top + blocker.bottom) / 2) {
        maxDeltaY = Math.min(maxDeltaY, 0)
      } else {
        minDeltaY = Math.max(minDeltaY, 0)
      }
    }
    const boundedDeltaY = Math.min(maxDeltaY, Math.max(minDeltaY, deltaY))
    if (snappedX === 0) showCenterSnap()
    else clearCenterSnap()
    onUpdateCoverTextSetting(id, {
      x: snappedX,
      y: Math.round(gesture.y + boundedDeltaY / gesture.scaleY),
    })
  }
  const handleTextPointerEnd = (event, id) => {
    const gesture = textGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId || gesture.id !== id) return
    textWasDragged.current = gesture.moved
    textGesture.current = null
    finishCenterSnap()
  }
  const handleTextResizeDown = (event, id) => {
    event.preventDefault()
    event.stopPropagation()
    const element = textElementRefs.current.get(id)
    const { y } = getCanvasScale()
    const initialSize = Number.parseFloat(window.getComputedStyle(element).fontSize) / y
    const selectedRect = element.getBoundingClientRect()
    const neighbors = [...textElementRefs.current.entries()]
      .filter(([otherId, otherElement]) => {
        if (otherId === id || otherId.startsWith('menu-')) return false
        return otherElement.getBoundingClientRect().top >= selectedRect.bottom
      })
      .map(([otherId, otherElement]) => {
        const rect = otherElement.getBoundingClientRect()
        return {
          id: otherId,
          top: rect.top,
          left: rect.left,
          right: rect.right,
          height: rect.height,
          baseY: textSettings[otherId]?.y || 0,
        }
      })
      .sort((first, second) => first.top - second.top)
    textResizeGesture.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      scaleX: getCanvasScale().x,
      initialSize,
      neighbors,
      appliedY: new Map(neighbors.map((neighbor) => [neighbor.id, neighbor.baseY])),
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handleTextResizeMove = (event, id) => {
    const gesture = textResizeGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId || gesture.id !== id) return
    event.preventDefault()
    event.stopPropagation()
    resizeCoverText(id, (event.clientX - gesture.startX) / gesture.scaleX, gesture.initialSize)
  }
  const handleTextResizeEnd = (event, id) => {
    if (textResizeGesture.current?.pointerId !== event.pointerId || textResizeGesture.current.id !== id) return
    event.preventDefault()
    event.stopPropagation()
    textResizeGesture.current = null
  }
  const handleCoverCardMoveDown = (event, id) => {
    event.preventDefault()
    event.stopPropagation()
    const card = coverCardRefs.current.get(id)
    const cover = card?.closest('.wedding-cover')
    const cardBounds = card?.getBoundingClientRect()
    const coverBounds = cover?.getBoundingClientRect()
    if (!cardBounds || !coverBounds) return
    const scaleX = fixedCanvas ? coverBounds.width / 390 : 1
    const scaleY = fixedCanvas ? coverBounds.height / 845 : 1
    const settings = cardSettings[id] || {}
    const currentX = settings.x || 0
    const currentY = settings.y || 0
    coverCardGesture.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scaleX,
      scaleY,
      x: currentX,
      y: currentY,
      minX: (coverBounds.left + 12 - cardBounds.left) / scaleX + currentX,
      maxX: (coverBounds.right - 12 - cardBounds.right) / scaleX + currentX,
      minY: (coverBounds.top + 12 - cardBounds.top) / scaleY + currentY,
      maxY: (coverBounds.bottom - 12 - cardBounds.bottom) / scaleY + currentY,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handleCoverCardMove = (event, id) => {
    const gesture = coverCardGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId || gesture.id !== id || gesture.resizing) return
    event.preventDefault()
    event.stopPropagation()
    const nextX = Math.min(gesture.maxX, Math.max(gesture.minX, gesture.x + (event.clientX - gesture.startX) / gesture.scaleX))
    const centered = Math.abs(nextX * gesture.scaleX) <= 10
    const x = centered ? 0 : nextX
    const y = Math.min(gesture.maxY, Math.max(gesture.minY, gesture.y + (event.clientY - gesture.startY) / gesture.scaleY))
    if (centered) showCenterSnap()
    else clearCenterSnap()
    onUpdateCoverCardSetting?.(id, { x: Math.round(x), y: Math.round(y) })
  }
  const handleCoverCardMoveEnd = (event, id) => {
    if (coverCardGesture.current?.pointerId !== event.pointerId || coverCardGesture.current.id !== id || coverCardGesture.current.resizing) return
    event.preventDefault()
    event.stopPropagation()
    coverCardGesture.current = null
  }
  const handleCoverCardResize = (event, id, axis, start = false) => {
    if (start) {
      event.preventDefault()
      event.stopPropagation()
      coverCardGesture.current = {
        id,
        axis,
        pointerId: event.pointerId,
        startCoordinate: axis === 'width' ? event.clientX : event.clientY,
        size: cardSettings[id]?.[axis] ?? cardSettings[id]?.scale ?? 100,
        resizing: true,
      }
      event.currentTarget.setPointerCapture(event.pointerId)
      return
    }
    const gesture = coverCardGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId || gesture.id !== id || gesture.axis !== axis || !gesture.resizing) return
    event.preventDefault()
    event.stopPropagation()
    const coordinate = axis === 'width' ? event.clientX : event.clientY
    const value = Math.min(140, Math.max(70, Math.round(gesture.size + (coordinate - gesture.startCoordinate) / 2)))
    onUpdateCoverCardSetting?.(id, { [axis]: value })
  }
  const handleCoverCardResizeEnd = (event, id) => {
    if (coverCardGesture.current?.pointerId !== event.pointerId || coverCardGesture.current.id !== id || !coverCardGesture.current.resizing) return
    event.preventDefault()
    event.stopPropagation()
    coverCardGesture.current = null
  }
  const handleMenuResizeDown = (event) => {
    event.preventDefault()
    event.stopPropagation()
    menuResizeGesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      scale: draft?.menuGroupSettings?.scale || 100,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handleMenuResizeMove = (event) => {
    const gesture = menuResizeGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()
    const scale = Math.min(160, Math.max(70, Math.round(gesture.scale + (event.clientX - gesture.startX) / 2)))
    onUpdateMenuGroupSetting?.({ scale })
  }
  const handleMenuResizeEnd = (event) => {
    if (menuResizeGesture.current?.pointerId !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()
    menuResizeGesture.current = null
  }
  const renderCoverText = (id, value, className = '') => {
    const isMenuText = id.startsWith('menu-')
    const settings = textSettings[id] || {}
    const font = invitationFonts.find((option) => option.id === settings.fontStyle)
    const x = settings.x || 0
    const y = settings.y || 0
    const textStyle = {
      ...(settings.size ? { fontSize: fixedCanvas ? `${settings.size * 100 / 845}cqh` : `${settings.size}px` } : {}),
      ...(font ? { fontFamily: font.family } : {}),
      ...(typeof settings.color === 'string' && /^#[\da-f]{6}$/i.test(settings.color) ? { color: settings.color } : {}),
      transform: fixedCanvas ? `translate(${x * 100 / 390}cqw, ${y * 100 / 845}cqh)` : `translate(${x}px, ${y}px)`,
    }
    const selected = editableText && selectedCoverText === id
    const displayedSize = `${settings.size || selectedTextSize || 16}px`
    return <span
      ref={(element) => {
        if (element) textElementRefs.current.set(id, element)
        else textElementRefs.current.delete(id)
      }}
      className={`cover-text-editable ${className} ${selected ? 'is-selected' : ''}`}
      style={textStyle}
      role={editableText && !isMenuText ? 'group' : undefined}
      tabIndex={editableText && !isMenuText ? 0 : undefined}
      aria-label={editableText && !isMenuText ? `Teks ${id}` : undefined}
      onKeyDown={editableText && !isMenuText ? (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          if (selected) onSelectCoverText(id)
          else onFocusCoverText?.(id)
        }
      } : undefined}
      onPointerDown={editableText ? (event) => handleTextPointerDown(event, id) : undefined}
      onPointerMove={editableText ? (event) => handleTextPointerMove(event, id) : undefined}
      onPointerUp={editableText ? (event) => handleTextPointerEnd(event, id) : undefined}
      onPointerCancel={editableText ? (event) => handleTextPointerEnd(event, id) : undefined}
      onClick={editableText ? (event) => {
        event.preventDefault()
        event.stopPropagation()
        if (textWasDragged.current) {
          textWasDragged.current = false
          return
        }
        if (selected) onSelectCoverText(id)
        else onFocusCoverText?.(id)
      } : undefined}
    >{value}{selected && <span className="cover-resize-handle"><output>{displayedSize}</output>
      {!isMenuText && <button
        type="button"
        className="cover-text-move-handle"
        aria-label={`Geser tulisan ${id}`}
        title="Geser tulisan"
        onPointerDown={(event) => handleTextPointerDown(event, id)}
        onPointerMove={(event) => handleTextPointerMove(event, id)}
        onPointerUp={(event) => handleTextPointerEnd(event, id)}
        onPointerCancel={(event) => handleTextPointerEnd(event, id)}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          textWasDragged.current = false
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M12 12h.01" />
        </svg>
      </button>}
      <span
      className="cover-resize-grip"
      role="slider"
      tabIndex={0}
      aria-label={`Ukuran tulisan ${displayedSize}`}
      aria-valuemin="8"
      aria-valuemax="96"
      aria-valuenow={settings.size || selectedTextSize || 16}
      onPointerDown={(event) => handleTextResizeDown(event, id)}
      onPointerMove={(event) => handleTextResizeMove(event, id)}
      onPointerUp={(event) => handleTextResizeEnd(event, id)}
      onPointerCancel={(event) => handleTextResizeEnd(event, id)}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
      onKeyDown={(event) => {
        if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(event.key)) return
        event.preventDefault()
        event.stopPropagation()
        const direction = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 1 : -1
        resizeCoverText(id, direction * 2, Number.parseFloat(window.getComputedStyle(textElementRefs.current.get(id)).fontSize) / getCanvasScale().y)
      }}
    ><ResizeArrow /></span></span>}</span>
  }
  const handleMenuPointerDown = (event) => {
    menuWasDragged.current = false
    if (!editableCover || selectedCoverText !== 'menu-group' || event.button !== 0 || event.target.closest('.cover-text-editable')) return
    event.preventDefault()
    clearCenterSnap()
    const settings = draft?.menuGroupSettings || {}
    const cover = event.currentTarget.closest('.wedding-cover')
    const coverBounds = cover?.getBoundingClientRect()
    const menuBounds = event.currentTarget.closest('.wedding-cover-menu')?.getBoundingClientRect()
    const scaleX = coverBounds?.width ? coverBounds.width / 390 : 1
    const scaleY = coverBounds?.height ? coverBounds.height / 845 : 1
    menuGroupGesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      scaleX,
      scaleY,
      x: settings.x || 0,
      y: settings.y || 0,
      minX: coverBounds && menuBounds ? (settings.x || 0) + (coverBounds.left + 12 - menuBounds.left) / scaleX : -120,
      maxX: coverBounds && menuBounds ? (settings.x || 0) + (coverBounds.right - 12 - menuBounds.right) / scaleX : 120,
      minY: coverBounds && menuBounds ? (settings.y || 0) + (coverBounds.top + 12 - menuBounds.top) / scaleY : -180,
      maxY: coverBounds && menuBounds ? (settings.y || 0) + (coverBounds.bottom - 12 - menuBounds.bottom) / scaleY : 180,
      moved: false,
    }
    menuWasDragged.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handleMenuPointerMove = (event) => {
    const gesture = menuGroupGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    const deltaX = event.clientX - gesture.startX
    const deltaY = event.clientY - gesture.startY
    if (Math.hypot(deltaX, deltaY) > 4) gesture.moved = true
    if (!gesture.moved) return
    const rawX = gesture.x + deltaX / gesture.scaleX
    const boundedX = Math.min(gesture.maxX, Math.max(gesture.minX, rawX))
    const nextX = Math.round(boundedX)
    const snappedX = Math.abs(nextX) <= 10 ? 0 : nextX
    if (snappedX === 0) showCenterSnap()
    else clearCenterSnap()
    const boundedY = Math.min(gesture.maxY, Math.max(gesture.minY, gesture.y + deltaY / gesture.scaleY))
    onUpdateMenuGroupSetting?.({
      x: snappedX,
      y: Math.round(boundedY),
    })
  }
  const handleMenuPointerEnd = (event) => {
    const gesture = menuGroupGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    menuWasDragged.current = gesture.moved
    menuGroupGesture.current = null
    finishCenterSnap()
  }
  const handlePhotoPointerDown = (event) => {
    if (editableCover && draft?.photo) onDismissPinchHint?.()
    if (!editableCover || !onPhotoTransform || !draft?.photo || selectedCoverText !== 'photo') return
    const element = event.currentTarget
    const rect = element.getBoundingClientRect()
    const gesture = photoGesture.current || { pointers: new Map() }
    gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (gesture.pointers.size === 1) {
      clearCenterSnap()
      gesture.startX = event.clientX
      gesture.startY = event.clientY
      gesture.photoX = draft?.photoX ?? 50
      gesture.photoY = draft?.photoY ?? 50
      gesture.zoom = draft?.photoZoom || 100
      gesture.width = rect.width
      gesture.height = rect.height
      gesture.moved = false
    } else if (gesture.pointers.size === 2) {
      const [first, second] = gesture.pointers.values()
      gesture.distance = Math.hypot(second.x - first.x, second.y - first.y)
      gesture.zoom = draft?.photoZoom || 100
      gesture.photoX = draft?.photoX ?? 50
      gesture.photoY = draft?.photoY ?? 50
      gesture.moved = true
    }
    photoGesture.current = gesture
    element.setPointerCapture(event.pointerId)
  }
  const handlePhotoPointerMove = (event) => {
    const gesture = photoGesture.current
    if (!editableCover || !draft?.photo || !gesture?.pointers.has(event.pointerId)) return
    gesture.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (gesture.pointers.size > 1) {
      const [first, second] = gesture.pointers.values()
      const distance = Math.hypot(second.x - first.x, second.y - first.y)
      if (gesture.distance > 0) {
        const zoom = Math.min(250, Math.max(100, gesture.zoom * distance / gesture.distance))
        gesture.moved = true
        clearCenterSnap()
        onPhotoTransform({ photoZoom: Math.round(zoom) })
      }
      return
    }
    const deltaX = event.clientX - gesture.startX
    const deltaY = event.clientY - gesture.startY
    if (Math.hypot(deltaX, deltaY) > 4) gesture.moved = true
    if (gesture.moved) {
      const overflow = gesture.zoom / 100 - 1
      const positionRange = overflow > 0 ? overflow : 1
      const nextPhotoX = Math.min(100, Math.max(0, gesture.photoX - deltaX / (gesture.width * positionRange) * 100))
      const snappedPhotoX = Math.abs(nextPhotoX - 50) <= 3.5 ? 50 : nextPhotoX
      if (snappedPhotoX === 50) showCenterSnap()
      else clearCenterSnap()
      onPhotoTransform({
        photoX: snappedPhotoX,
        photoY: Math.min(100, Math.max(0, gesture.photoY - deltaY / (gesture.height * positionRange) * 100)),
      })
    }
  }
  const handlePhotoPointerEnd = (event) => {
    const gesture = photoGesture.current
    if (!gesture?.pointers.has(event.pointerId)) return
    finishCenterSnap()
    gesture.pointers.delete(event.pointerId)
    if (gesture.pointers.size === 1) {
      const [remaining] = gesture.pointers.values()
      gesture.startX = remaining.x
      gesture.startY = remaining.y
      gesture.photoX = draft?.photoX ?? 50
      gesture.photoY = draft?.photoY ?? 50
      gesture.zoom = draft?.photoZoom || 100
      gesture.distance = 0
    } else if (!gesture.pointers.size) {
      photoGesture.current = null
    }
  }
  const handlePhotoClick = (event) => {
    onDismissPinchHint?.()
    if (editableCover && selectedCoverText && selectedCoverText !== 'photo') {
      event.preventDefault()
      event.stopPropagation()
      onClearCoverSelection?.()
      return
    }
    if (!editableCover || !draft?.photo || selectedCoverText === 'photo') return
    event.preventDefault()
    event.stopPropagation()
    onFocusCoverText?.('photo')
  }
  const handlePhotoResizeDown = (event) => {
    event.preventDefault()
    event.stopPropagation()
    photoResizeGesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      zoom: draft?.photoZoom || 100,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handlePhotoResizeMove = (event) => {
    const gesture = photoResizeGesture.current
    if (!gesture || gesture.pointerId !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()
    onPhotoTransform?.({ photoZoom: Math.min(250, Math.max(100, Math.round(gesture.zoom + (event.clientX - gesture.startX) / 2))) })
  }
  const handlePhotoResizeEnd = (event) => {
    if (photoResizeGesture.current?.pointerId !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()
    photoResizeGesture.current = null
  }
  const toggleMusic = async () => {
    if (!draft?.musicData) {
      onMusicSettings?.()
      return
    }
    if (!musicPlayer.current) return
    setMusicPlaybackError('')
    try {
      if (musicPlaying) {
        musicPlayer.current.pause()
      } else {
        await musicPlayer.current.play()
      }
    } catch (error) {
      console.error('Gagal memutar musik undangan:', error)
      setMusicPlaybackError(error?.name === 'NotAllowedError'
        ? 'Browser memblokir pemutaran musik. Buka tautan di browser utama lalu coba lagi.'
        : error?.name === 'NotSupportedError'
          ? 'Format file musik ini tidak didukung browser.'
          : 'Musik tidak dapat diputar. Periksa koneksi atau file musik.')
    }
  }
  const handleMusicError = (event) => {
    const errorCode = event.currentTarget.error?.code
    console.error('File musik undangan gagal dimuat:', { code: errorCode, source: event.currentTarget.currentSrc })
    setMusicPlaying(false)
    setMusicPlaybackError(errorCode === 4
      ? 'Format file musik ini tidak didukung browser.'
      : 'Musik tidak dapat dimuat. Periksa koneksi atau file musik.')
  }
  const openSection = (event, item) => {
    event.preventDefault()
    window.clearTimeout(sectionCloseTimer.current)
    setSectionClosing(false)
    sectionTrigger.current = event.currentTarget
    setActiveSection(item)
  }
  const closeSection = () => {
    if (sectionClosing) return
    if (!opened) {
      setActiveSection(null)
      sectionTrigger.current?.focus()
      return
    }
    setSectionClosing(true)
    sectionCloseTimer.current = window.setTimeout(() => {
      setActiveSection(null)
      setSectionClosing(false)
      sectionTrigger.current?.focus()
    }, 1250)
  }
  useEffect(() => {
    if (!activeSection) return undefined
    sectionBackButton.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') closeSection()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [activeSection])
  const sectionTitles = { acara: 'Acara', keluarga: 'Keluarga Mempelai', peta: 'Lokasi', doa: 'Doa dan Harapan' }
  const sectionKickers = {
    acara: 'Hari istimewa kita',
    keluarga: 'Dua keluarga, satu cerita',
    peta: 'Temukan tempatnya',
    doa: 'Harapan baik untuk perjalanan baru',
  }
  const sectionContent = () => {
    if (activeSection === 'acara') {
      return <>
        <p className="wedding-sheet-date">{formatDate(draft?.eventDate) || 'Tanggal acara belum diatur'}</p>
        <div className="wedding-sheet-event-list">{events.map((event) => <section className="wedding-sheet-event" key={event.title}>
          <WeddingEventIcon reception={event.title === 'Resepsi'} />
          <strong>{event.title}</strong>
          {event.date && event.date !== draft?.eventDate && <p>{formatDate(event.date)}</p>}
          <p>{event.time ? `Pukul ${event.time} WIB` : 'Waktu belum diatur'}</p>
          <p>{event.venue || 'Tempat belum diatur'}</p>
          {(event.address || draft?.city) && <p>{[event.address, draft?.city].filter(Boolean).join(', ')}</p>}
        </section>)}</div>
        <WeddingCountdown date={draft?.eventDate} time={draft?.akadTime} />
      </>
    }

    if (activeSection === 'keluarga') return <div className="wedding-sheet-event-list">
      {[['Mempelai wanita', draft?.bride, draft?.brideParents], ['Mempelai pria', draft?.groom, draft?.groomParents]].map(([label, name, parents]) => <section className="wedding-sheet-event" key={label}>
        <WeddingFamilyIcon bride={label === 'Mempelai wanita'} />
        <strong>{name || label}</strong>
        <p>{parents || label}</p>
      </section>)}
    </div>

    if (activeSection === 'peta') return <div className="wedding-sheet-event-list">
      {events.map((event) => {
        const mapLink = event.mapLink || makeMapsSearchLink(event.address || event.venue, draft?.city)
        return <section className="wedding-sheet-event wedding-location-event" key={event.title}>
          <WeddingMapIllustration label={event.title} />
          <div className="wedding-location-details">
            <strong>{event.venue || event.title}</strong>
            {(event.address || draft?.city) && <p>{[event.address, draft?.city].filter(Boolean).join(', ')}</p>}
          </div>
          {mapLink && <a className="wedding-sheet-link" href={mapLink} target="_blank" rel="noreferrer">Buka di Google Maps</a>}
        </section>
      })}
    </div>

    if (activeSection === 'doa') return <>
      <p className="wedding-sheet-poem">{draft?.poetic || 'Dua langkah yang dulu berjalan sendiri, kini sepakat pulang ke rumah yang sama.'}</p>
      <p className="wedding-sheet-flourish" aria-hidden="true">✦</p>
      <p>{draft?.prayer || 'Semoga hari bahagia ini menjadi awal perjalanan yang penuh kasih dan kebaikan.'}</p>
      <p className="wedding-sheet-countdown">{couple}</p>
    </>

    return null
  }
  const sectionSheet = activeSection && <section className={`wedding-section-sheet ${opened ? 'is-guest-preview' : ''} ${sectionClosing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby="wedding-sheet-title" style={style}>
    {draft?.photo && <div className="wedding-section-photo" aria-hidden="true"><img
      src={draft.photo}
      alt=""
      draggable={false}
      style={{
        objectPosition: `${draft.photoX ?? 50}% ${draft.photoY ?? 50}%`,
        transform: `scale(${(draft.photoZoom || 100) / 100})`,
        transformOrigin: `${draft.photoX ?? 50}% ${draft.photoY ?? 50}%`,
      }}
    /></div>}
    <h2 id="wedding-sheet-title">
      <span className="wedding-sheet-title-kicker">{sectionKickers[activeSection] || 'Undangan istimewa'}</span>
      <span className="wedding-sheet-title-main">{sectionTitles[activeSection] || 'Undangan'}</span>
    </h2>
    <div className="wedding-sheet-content">{sectionContent()}</div>
    <button type="button" className="wedding-sheet-back" ref={sectionBackButton} onClick={closeSection}>Kembali</button>
  </section>

  const coverLayout = ['gate', 'full', 'half', 'circle'].includes(draft?.layout) ? draft.layout : 'gate'
  const portrait = <div
    className={`wedding-portrait ${coverLayout === 'circle' ? 'portrait-circle' : ''} ${coverLayout === 'full' ? 'layout-full' : ''} ${draft?.photo ? 'has-photo' : ''} ${editableCover && onPhotoTransform ? 'is-editable' : ''} ${editableCover && selectedCoverText === 'photo' ? 'is-selected' : ''}`}
    onPointerDown={handlePhotoPointerDown}
    onPointerMove={handlePhotoPointerMove}
    onPointerUp={handlePhotoPointerEnd}
    onPointerCancel={handlePhotoPointerEnd}
    onClick={handlePhotoClick}
  >
    {draft?.photo ? <img
      src={draft.photo}
      alt="Foto pasangan"
      draggable={false}
      style={{
        objectPosition: `${draft.photoX ?? 50}% ${draft.photoY ?? 50}%`,
        transform: `scale(${(draft.photoZoom || 100) / 100})`,
        transformOrigin: `${draft.photoX ?? 50}% ${draft.photoY ?? 50}%`,
      }}
    /> : <div className="wedding-couple-illustration" role="img" aria-label="Ilustrasi pasangan pengantin">
      <span className="portrait-caption">{renderCoverText('caption', textSettings.caption?.text ?? 'HARI BAHAGIA KAMI')}</span>
      <i className="portrait-sun" />
      <i className="portrait-person portrait-person-one" />
      <i className="portrait-person portrait-person-two" />
    </div>}
    {showPinchHint && draft?.photo && <div className="photo-pinch-onboarding" role="status" aria-live="polite">
      <span className="photo-pinch-onboarding-title">Pilih foto, lalu cubit untuk zoom</span>
      <span className="photo-pinch-onboarding-gesture" aria-hidden="true">
        <span className="photo-pinch-finger photo-pinch-finger-left">
          <svg viewBox="0 0 36 42" fill="none"><path d="M13 20V8a3 3 0 0 1 6 0v11-4a3 3 0 0 1 6 0v5-2a3 3 0 0 1 6 0v8c0 7-4 11-11 11h-2c-4 0-7-2-9-6l-3-5a2.5 2.5 0 0 1 4-3l3 3v-6Z" fill="currentColor" /></svg>
        </span>
        <span className="photo-pinch-finger photo-pinch-finger-right">
          <svg viewBox="0 0 36 42" fill="none"><path d="M13 20V8a3 3 0 0 1 6 0v11-4a3 3 0 0 1 6 0v5-2a3 3 0 0 1 6 0v8c0 7-4 11-11 11h-2c-4 0-7-2-9-6l-3-5a2.5 2.5 0 0 1 4-3l3 3v-6Z" fill="currentColor" /></svg>
        </span>
      </span>
      <span className="photo-pinch-onboarding-caption">Perbesar dan perkecil foto</span>
    </div>}
    {editableCover && draft?.photo && selectedCoverText === 'photo' && <span className="cover-resize-handle photo-resize-handle"><output>{draft.photoZoom || 100}%</output>
      <span
      className="cover-resize-grip"
      role="slider"
      tabIndex={0}
      aria-label={`Ukuran foto ${draft.photoZoom || 100}%`}
      aria-valuemin="100"
      aria-valuemax="250"
      aria-valuenow={draft.photoZoom || 100}
      onPointerDown={handlePhotoResizeDown}
      onPointerMove={handlePhotoResizeMove}
      onPointerUp={handlePhotoResizeEnd}
      onPointerCancel={handlePhotoResizeEnd}
      onClick={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
      onKeyDown={(event) => {
        if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(event.key)) return
        event.preventDefault()
        event.stopPropagation()
        const delta = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 5 : -5
        onPhotoTransform?.({ photoZoom: Math.min(250, Math.max(100, (draft?.photoZoom || 100) + delta)) })
      }}
      ><ResizeArrow /></span></span>}
  </div>

  const getCoverCardStyle = (id) => {
    const settings = cardSettings[id] || {}
    const x = settings.x || 0
    const y = settings.y || 0
    return {
      '--cover-card-x': fixedCanvas ? `${x * 100 / 390}cqw` : `${x}px`,
      '--cover-card-y': fixedCanvas ? `${y * 100 / 845}cqh` : `${y}px`,
      '--cover-card-width': (settings.width ?? settings.scale ?? 100) / 100,
      '--cover-card-height': (settings.height ?? settings.scale ?? 100) / 100,
      '--cover-card-opacity': `${settings.opacity ?? 100}%`,
      '--cover-card-background-opacity': settings.enabled === false ? 0 : 1,
      transform: 'translate(var(--cover-card-x), var(--cover-card-y))',
    }
  }
  const renderCoverCardControls = (id) => editableCover && selectedCoverCard === id && <span className="cover-card-edit-controls">
    <output aria-live="polite">
      {cardSettings[id]?.width ?? cardSettings[id]?.scale ?? 100}% × {cardSettings[id]?.height ?? cardSettings[id]?.scale ?? 100}%
    </output>
    {allowCoverCardMove && <button
      type="button"
      className="cover-card-move-handle"
      aria-label={`Geser kolom ${id === 'names' ? 'nama' : 'sapaan'}`}
      title="Geser kolom"
      onPointerDown={(event) => handleCoverCardMoveDown(event, id)}
      onPointerMove={(event) => handleCoverCardMove(event, id)}
      onPointerUp={(event) => handleCoverCardMoveEnd(event, id)}
      onPointerCancel={(event) => handleCoverCardMoveEnd(event, id)}
      onClick={(event) => { event.preventDefault(); event.stopPropagation() }}
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5M12 21l-2.5-2.5M12 21l2.5 2.5M3 12l2.5-2.5M3 12l2.5 2.5" /></svg>
    </button>}
    <span
      className="cover-card-resize-handle cover-card-width-handle"
      role="slider"
      tabIndex={0}
      aria-label={`Lebar kolom ${id === 'names' ? 'nama' : 'sapaan'} ${cardSettings[id]?.width ?? cardSettings[id]?.scale ?? 100}%`}
      aria-valuemin="70"
      aria-valuemax="140"
      aria-valuenow={cardSettings[id]?.width ?? cardSettings[id]?.scale ?? 100}
      onPointerDown={(event) => handleCoverCardResize(event, id, 'width', true)}
      onPointerMove={(event) => handleCoverCardResize(event, id, 'width')}
      onPointerUp={(event) => handleCoverCardResizeEnd(event, id)}
      onPointerCancel={(event) => handleCoverCardResizeEnd(event, id)}
      onClick={(event) => { event.preventDefault(); event.stopPropagation() }}
      onKeyDown={(event) => {
        if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(event.key)) return
        event.preventDefault()
        event.stopPropagation()
        const delta = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 2 : -2
        onUpdateCoverCardSetting?.(id, { width: Math.min(140, Math.max(70, (cardSettings[id]?.width ?? cardSettings[id]?.scale ?? 100) + delta)) })
      }}
    ><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h16M4 12l4-4M4 12l4 4M20 12l-4-4M20 12l-4 4" /></svg></span>
    <span
      className="cover-card-resize-handle cover-card-height-handle"
      role="slider"
      tabIndex={0}
      aria-label={`Tinggi kolom ${id === 'names' ? 'nama' : 'sapaan'} ${cardSettings[id]?.height ?? cardSettings[id]?.scale ?? 100}%`}
      aria-valuemin="70"
      aria-valuemax="140"
      aria-valuenow={cardSettings[id]?.height ?? cardSettings[id]?.scale ?? 100}
      onPointerDown={(event) => handleCoverCardResize(event, id, 'height', true)}
      onPointerMove={(event) => handleCoverCardResize(event, id, 'height')}
      onPointerUp={(event) => handleCoverCardResizeEnd(event, id)}
      onPointerCancel={(event) => handleCoverCardResizeEnd(event, id)}
      onClick={(event) => { event.preventDefault(); event.stopPropagation() }}
      onKeyDown={(event) => {
        if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(event.key)) return
        event.preventDefault()
        event.stopPropagation()
        const delta = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 2 : -2
        onUpdateCoverCardSetting?.(id, { height: Math.min(140, Math.max(70, (cardSettings[id]?.height ?? cardSettings[id]?.scale ?? 100) + delta)) })
      }}
    ><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 4v16M12 4l-4 4M12 4l4 4M12 20l-4-4M12 20l4-4" /></svg></span>
  </span>
  const coverDetails = <>
    <div
      ref={(element) => {
        if (element) coverCardRefs.current.set('names', element)
        else coverCardRefs.current.delete('names')
      }}
      className={`wedding-cover-names ${editableCover && selectedCoverCard === 'names' && cardSettings.names?.enabled !== false ? 'is-card-selected' : ''}`}
      style={getCoverCardStyle('names')}
    >
      {renderCoverText('initials', textSettings.initials?.text ?? initials, 'wedding-cover-initials')}
      <h1>{renderCoverText('couple', textSettings.couple?.text ?? couple, 'wedding-cover-name-edit')}</h1>
      <p>{renderCoverText('date', textSettings.date?.text ?? (formatDate(draft?.eventDate) || 'Tanggal acara'))}</p>
      {renderCoverCardControls('names')}
    </div>
    <p
      ref={(element) => {
        if (element) coverCardRefs.current.set('greeting', element)
        else coverCardRefs.current.delete('greeting')
      }}
      className={`wedding-cover-greeting ${editableCover && selectedCoverCard === 'greeting' && cardSettings.greeting?.enabled !== false ? 'is-card-selected' : ''}`}
      style={getCoverCardStyle('greeting')}
    >
      {renderCoverText('greeting', textSettings.greeting?.text ?? getGuestGreeting(draft?.guestName, draft?.guestMessage))}
      {renderCoverCardControls('greeting')}
    </p>
  </>

  const coverContent = <>
    {portrait}
    {coverDetails}
  </>
  const animationSymbols = { snow: '❄', petals: '✿', hearts: '♥', sparkles: '✦' }
  const coverAnimation = ['snow', 'petals', 'hearts', 'sparkles'].includes(draft?.coverAnimation) ? draft.coverAnimation : 'none'
  const animationLayer = coverAnimation !== 'none' && <div className={`wedding-cover-animation is-${coverAnimation}`} aria-hidden="true">
    {animationParticles.map((particle, index) => <span
      key={`${coverAnimation}-${index}`}
      className="wedding-animation-particle"
      style={{
        '--particle-x': particle.x,
        '--particle-y': particle.y,
        '--particle-delay': particle.delay,
        '--particle-duration': particle.duration,
        '--particle-size': particle.size,
        '--particle-drift': particle.drift,
      }}
    >{animationSymbols[coverAnimation]}</span>)}
  </div>

  const designClasses = `layout-${coverLayout} font-${draft?.fontStyle || 'anggun'} buttons-${draft?.buttonStyle || 'capsule'} ${draft?.backgroundMotif !== 'none' && coverLayout !== 'full' ? 'has-background-motif' : ''} ${draft?.fontColor ? 'has-font-color' : ''} ${editableCover ? 'is-editing-cover' : ''} ${fixedCanvas ? 'is-fixed-canvas' : ''}`
  return <section
    className={`wedding-cover ${designClasses}`}
    style={style}
    onContextMenu={(event) => {
      if (event.target.closest('.wedding-portrait img, .wedding-section-photo img')) event.preventDefault()
    }}
  >
    <header className="wedding-cover-heading">
      <span>{renderCoverText('brand', textSettings.brand?.text ?? 'UNDANGAN\nPERNIKAHAN')}</span>
      {draft?.musicData && <button type="button" className={`wedding-cover-music has-track ${musicPlaying ? 'is-playing' : 'is-inactive'}`} onClick={toggleMusic} aria-label={musicPlaying ? 'Jeda musik' : `Putar musik: ${draft.musicName || 'undangan'}`}>
        <span className="wedding-cover-music-icon" aria-hidden="true">♪</span>
        {!musicPlaying && <span className="wedding-cover-music-slash" aria-hidden="true" />}
      </button>}
      {musicPlaybackError && <span className="wedding-cover-music-error" role="status">{musicPlaybackError}</span>}
    </header>
    {animationLayer}
    {editableCover && <span className={`wedding-cover-center-guide ${centerSnapped ? 'is-center-snapped' : ''}`} aria-hidden="true"><span>{centerSnapped ? 'CENTER' : 'TENGAH'}</span></span>}
    {coverContent}
    <nav
      className={`wedding-cover-menu ${editableCover && selectedCoverText === 'menu-group' ? 'is-group-selected' : ''}`}
      aria-label="Menu undangan"
      style={{
        translate: fixedCanvas
          ? `${(draft?.menuGroupSettings?.x || 0) * 100 / 390}cqw ${(draft?.menuGroupSettings?.y || 0) * 100 / 845}cqh`
          : `${draft?.menuGroupSettings?.x || 0}px ${draft?.menuGroupSettings?.y || 0}px`,
      }}
    >
      {editableCover && selectedCoverText === 'menu-group' && <button
        type="button"
        className="menu-group-move-handle"
        aria-label="Geser grup empat menu"
        title="Geser grup menu"
        onPointerDown={handleMenuPointerDown}
        onPointerMove={handleMenuPointerMove}
        onPointerUp={handleMenuPointerEnd}
        onPointerCancel={handleMenuPointerEnd}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M12 3v18M3 12h18M12 3l-2.5 2.5M12 3l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      </button>}
      {editableCover && selectedCoverText === 'menu-group' && <span className="cover-resize-handle menu-group-resize-handle"><output>{draft?.menuGroupSettings?.scale || 100}%</output>
        <span
          className="cover-resize-grip"
          role="slider"
          tabIndex={0}
          aria-label={`Ukuran grup menu ${draft?.menuGroupSettings?.scale || 100}%`}
          aria-valuemin="70"
          aria-valuemax="160"
          aria-valuenow={draft?.menuGroupSettings?.scale || 100}
          onPointerDown={handleMenuResizeDown}
          onPointerMove={handleMenuResizeMove}
          onPointerUp={handleMenuResizeEnd}
          onPointerCancel={handleMenuResizeEnd}
          onClick={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
          onKeyDown={(event) => {
            if (!['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown'].includes(event.key)) return
            event.preventDefault()
            event.stopPropagation()
            const direction = ['ArrowRight', 'ArrowUp'].includes(event.key) ? 1 : -1
            onUpdateMenuGroupSetting?.({ scale: Math.min(160, Math.max(70, (draft?.menuGroupSettings?.scale || 100) + direction * 5)) })
          }}
        ><ResizeArrow /></span>
      </span>}
      {menu.map((item) =>       <a
        key={item}
        data-menu-item={item}
        href={`#wedding-${item}`}
        style={{
          scale: `${(draft?.menuGroupSettings?.scale || 100) / 100}`,
          transformOrigin: 'center center',
        }}
        onPointerDown={editableCover ? handleMenuPointerDown : undefined}
        onPointerMove={editableCover ? handleMenuPointerMove : undefined}
        onPointerUp={editableCover ? handleMenuPointerEnd : undefined}
        onPointerCancel={editableCover ? handleMenuPointerEnd : undefined}
        onContextMenu={editableCover ? (event) => event.preventDefault() : undefined}
        onClick={(event) => {
        if (editableText) {
          event.preventDefault()
          if (menuWasDragged.current) {
            menuWasDragged.current = false
            return
          }
          if (event.target.closest('.cover-text-editable')) onSelectCoverText(`menu-${item}`)
          else onSelectMenuGroup?.()
          return
        }
        openSection(event, item)
      }}>
        <span aria-hidden="true">{item === 'acara' ? '▦' : item === 'keluarga' ? '♧' : item === 'peta' ? '⌖' : '♡'}</span>
        {renderCoverText(`menu-${item}`, textSettings[`menu-${item}`]?.text ?? (menuLabels[item] || item))}
      </a>)}
    </nav>
    {draft?.musicData && <audio
      ref={musicPlayer}
      src={draft.musicData}
      loop
      preload="none"
      onPlay={() => setMusicPlaying(true)}
      onPause={() => setMusicPlaying(false)}
      onPlaying={() => setMusicPlaybackError('')}
      onError={handleMusicError}
    />}
    {sectionSheet}
  </section>
}
