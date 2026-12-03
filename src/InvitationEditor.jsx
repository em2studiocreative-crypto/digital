import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import WeddingInvitation from './WeddingInvitation.jsx'
import { invitationFonts } from './lib/invitationFonts.js'
import { backgroundMotifs } from './lib/backgroundMotifs.js'
import { getGuestGreeting } from './lib/invitationText.js'

const palettes = [
  { id: 'forest', label: 'Rimbun', paper: '#f3eddf', ink: '#263c30', accent: '#b8935b' },
  { id: 'ivory', label: 'Gading', paper: '#f7f4ec', ink: '#544b3e', accent: '#a7895e' },
  { id: 'sage', label: 'Sage', paper: '#e8eee5', ink: '#3e5a48', accent: '#b08b58' },
  { id: 'rose', label: 'Mawar', paper: '#f2e8e5', ink: '#694d52', accent: '#b78477' },
]

const coverTemplates = [
  { id: 'gate', label: 'Gapura' },
  { id: 'full', label: 'Foto penuh' },
  { id: 'half', label: 'Foto setengah layar' },
  { id: 'circle', label: 'Lingkar' },
]

const coverAnimations = [
  { id: 'none', label: 'Tanpa animasi', detail: 'Tampilan tetap tenang.', symbol: '—' },
  { id: 'snow', label: 'Salju', detail: 'Butiran putih turun perlahan.', symbol: '❄' },
  { id: 'petals', label: 'Kelopak bunga', detail: 'Kelopak lembut berjatuhan.', symbol: '✿' },
  { id: 'hearts', label: 'Hati', detail: 'Hati kecil melayang naik.', symbol: '♥' },
  { id: 'sparkles', label: 'Kilau emas', detail: 'Kilau hangat muncul bergantian.', symbol: '✦' },
]

const builtInSongs = [
  {
    id: 'lionel-richie-endless-love',
    title: 'Endless Love',
    artist: 'Lionel Richie & Shania Twain',
    src: `${import.meta.env.BASE_URL}music/endless-love.mp3`,
  },
]

const coverTextParts = [
  { id: 'brand', label: 'Judul undangan', fallback: 'UNDANGAN\nPERNIKAHAN' },
  { id: 'initials', label: 'Inisial pasangan' },
  { id: 'couple', label: 'Nama pasangan' },
  { id: 'date', label: 'Tanggal acara' },
  { id: 'greeting', label: 'Sapaan tamu' },
  { id: 'menu-acara', label: 'Menu Acara' },
  { id: 'menu-keluarga', label: 'Menu Keluarga' },
  { id: 'menu-peta', label: 'Menu Peta' },
  { id: 'menu-doa', label: 'Menu Doa' },
]

const isHexColor = (value) => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)

const menuItems = [
  { id: 'acara', label: 'Acara' },
  { id: 'keluarga', label: 'Keluarga' },
  { id: 'peta', label: 'Peta' },
  { id: 'doa', label: 'Doa' },
]

const orderedMenu = (order) => {
  const ids = Array.isArray(order) ? order : menuItems.map((item) => item.id)
  return [...ids.filter((id) => menuItems.some((item) => item.id === id)), ...menuItems.map((item) => item.id).filter((id) => !ids.includes(id))]
}

const pinchHintStorageKey = 'undanganku-pinch-preview-hint-seen'

async function createEditedCoverPhotoFile(photoUrl, photoSettings, previewElement) {
  const response = await fetch(photoUrl)
  if (!response.ok) throw new Error(`Layanan foto merespons ${response.status}`)
  const imageBlob = await response.blob()
  const imageUrl = URL.createObjectURL(imageBlob)

  try {
    const image = new Image()
    await new Promise((resolve, reject) => {
      image.onload = resolve
      image.onerror = () => reject(new Error('Foto tersimpan tidak dapat dibaca.'))
      image.src = imageUrl
    })

    const displayedImage = previewElement?.querySelector('.wedding-portrait > img')
    const imageStyle = displayedImage ? window.getComputedStyle(displayedImage) : null
    const boxWidth = Number.parseFloat(imageStyle?.width) || image.naturalWidth
    const boxHeight = Number.parseFloat(imageStyle?.height) || image.naturalHeight
    const outputScale = 2000 / Math.max(boxWidth, boxHeight)
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(boxWidth * outputScale))
    canvas.height = Math.max(1, Math.round(boxHeight * outputScale))

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Foto edit tidak dapat dibuat di browser ini.')

    const coverScale = Math.max(canvas.width / image.naturalWidth, canvas.height / image.naturalHeight)
    const imageWidth = image.naturalWidth * coverScale
    const imageHeight = image.naturalHeight * coverScale
    const imageX = (canvas.width - imageWidth) * ((photoSettings.photoX ?? 50) / 100)
    const imageY = (canvas.height - imageHeight) * ((photoSettings.photoY ?? 50) / 100)
    const originX = canvas.width * ((photoSettings.photoX ?? 50) / 100)
    const originY = canvas.height * ((photoSettings.photoY ?? 50) / 100)
    const zoom = Math.max(1, (photoSettings.photoZoom || 100) / 100)

    context.translate(originX, originY)
    context.scale(zoom, zoom)
    context.translate(-originX, -originY)
    context.drawImage(image, imageX, imageY, imageWidth, imageHeight)

    const editedBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error('Foto edit tidak dapat disimpan sebagai gambar.'))
      }, 'image/jpeg', 0.9)
    })
    return new File([editedBlob], 'foto-sampul-undangan.jpg', { type: 'image/jpeg' })
  } finally {
    URL.revokeObjectURL(imageUrl)
  }
}

function Field({ id, label, value, onChange, type = 'text', placeholder, required = false, multiline = false }) {
  const Tag = multiline ? 'textarea' : 'input'
  return <label className={`unified-field ${value ? 'has-value' : ''}`} htmlFor={id}>
    <span>{label}{required && <i>Wajib</i>}</span>
    <Tag id={id} type={multiline ? undefined : type} value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} />
  </label>
}

export default function InvitationEditor({ form, setForm, onBack, onSave, onCreateSharePreview, onLoadMusicLibrary, Icon, VenueMapPicker }) {
  const [activePanel, setActivePanel] = useState('photo')
  const [panelOpen, setPanelOpen] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)
  const [showPinchHint, setShowPinchHint] = useState(false)
  const [selectedCoverText, setSelectedCoverText] = useState(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareClosing, setShareClosing] = useState(false)
  const shareCloseTimer = useRef(null)
  const [shareMessage, setShareMessage] = useState('')
  const [shareLinkBase, setShareLinkBase] = useState('')
  const [sharePhotoUrl, setSharePhotoUrl] = useState('')
  const [sharePhotoFile, setSharePhotoFile] = useState(null)
  const [shareError, setShareError] = useState('')
  const [shareStatus, setShareStatus] = useState('')
  const [shareBusy, setShareBusy] = useState(false)
  const [mapStatus, setMapStatus] = useState('')
  const [mapError, setMapError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [sharedSongs, setSharedSongs] = useState([])
  const [musicLibraryLoading, setMusicLibraryLoading] = useState(false)
  const [musicLibraryError, setMusicLibraryError] = useState('')
  const [photoStatus, setPhotoStatus] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const photoInput = useRef(null)
  const guestNameInput = useRef(null)
  const audioInput = useRef(null)
  const musicPreviewPlayer = useRef(null)
  const panelContent = useRef(null)
  const previewCanvas = useRef(null)
  const toolRail = useRef(null)
  const previewButton = useRef(null)
  const previewDrag = useRef(null)
  const previewWasDragged = useRef(false)
  const previewPositionRef = useRef(null)
  const transientHistoryActive = useRef(false)
  const [previewPosition, setPreviewPosition] = useState(null)
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const selectCoverLayout = (layout) => {
    setForm((current) => {
      if (current.layout === layout) return current
      const currentLayout = current.layout || 'gate'
      const textContentSettings = Object.fromEntries(
        Object.entries(current.coverTextSettings || {})
          .filter(([, settings]) => typeof settings?.text === 'string')
          .map(([id, settings]) => [id, { text: settings.text }]),
      )
      const coverLayoutSettings = {
        ...current.coverLayoutSettings,
        [currentLayout]: {
          coverTextSettings: current.coverTextSettings || {},
          coverCardSettings: current.coverCardSettings || {},
          menuGroupSettings: current.menuGroupSettings || {},
          backgroundMotif: current.backgroundMotif || (currentLayout === 'half' ? 'pattern-3' : 'pattern-1'),
          photoTransform: {
            photoZoom: current.photoZoom ?? 100,
            photoX: current.photoX ?? 50,
            photoY: current.photoY ?? 50,
          },
        },
      }
      const nextSettings = coverLayoutSettings[layout] || {
        coverTextSettings: textContentSettings,
        backgroundMotif: layout === 'half' ? 'pattern-3' : 'pattern-1',
      }
      return {
        ...current,
        layout,
        coverLayoutSettings,
        backgroundMotif: nextSettings.backgroundMotif || (layout === 'half' ? 'pattern-3' : 'pattern-1'),
        coverTextSettings: nextSettings.coverTextSettings || {},
        coverCardSettings: nextSettings.coverCardSettings || {},
        menuGroupSettings: nextSettings.menuGroupSettings || {},
        photoZoom: nextSettings.photoTransform?.photoZoom ?? 100,
        photoX: nextSettings.photoTransform?.photoX ?? 50,
        photoY: nextSettings.photoTransform?.photoY ?? 50,
      }
    })
    setSelectedCoverText(null)
  }
  const musicSongs = [...builtInSongs, ...sharedSongs]
  const loadMusicLibrary = async () => {
    setMusicLibraryLoading(true)
    setMusicLibraryError('')
    try {
      setSharedSongs(await onLoadMusicLibrary())
    } catch (error) {
      console.error('Katalog lagu bersama gagal dimuat:', error)
      setMusicLibraryError(error instanceof Error ? error.message : 'Katalog lagu bersama tidak dapat dimuat.')
    } finally {
      setMusicLibraryLoading(false)
    }
  }
  const stopMusicPreview = () => {
    const player = musicPreviewPlayer.current
    if (!player) return
    player.pause()
    player.removeAttribute('src')
    player.load()
  }
  const playBuiltInSong = (song) => {
    const player = musicPreviewPlayer.current
    if (!player) return
    player.pause()
    player.src = song.src
    player.load()
    player.play().catch((error) => {
      console.error('Gagal memutar pratinjau lagu:', error)
      setUploadError('Lagu tidak dapat diputar. Coba pilih lagu lain.')
    })
  }
  const updatePhotoTransform = (transform) => setForm((current) => ({ ...current, ...transform }))
  const updateCoverTextSetting = (id, changes) => setForm((current) => ({
    ...current,
    coverTextSettings: {
      ...current.coverTextSettings,
      [id]: { ...current.coverTextSettings?.[id], ...changes },
    },
  }))
  const updateCoverCardSetting = (id, changes) => setForm((current) => ({
    ...current,
    coverCardSettings: {
      ...current.coverCardSettings,
      [id]: { ...current.coverCardSettings?.[id], ...changes },
    },
  }))
  const adjustCoverCardSetting = (id, property, value, delta, min, max) => {
    updateCoverCardSetting(id, { [property]: Math.min(max, Math.max(min, value + delta)) })
  }
  const updateCoverTextColor = (color) => setForm((current) => {
    const colorHistory = Array.isArray(current.coverColorHistory)
      ? current.coverColorHistory.filter(isHexColor)
      : []
    return {
      ...current,
      coverTextSettings: {
        ...current.coverTextSettings,
        [effectiveSelectedCoverText]: { ...current.coverTextSettings?.[effectiveSelectedCoverText], color },
      },
      coverColorHistory: [
        color,
        ...colorHistory.filter((item) => item.toLowerCase() !== color.toLowerCase()),
      ].slice(0, 8),
    }
  })
  const updateMenuGroupSetting = (changes) => setForm((current) => ({
    ...current,
    menuGroupSettings: { ...current.menuGroupSettings, ...changes },
  }))
  const selectCoverText = (id) => {
    setSelectedCoverText(id)
    setActivePanel(id === 'photo' ? 'photo' : 'text')
    setPanelOpen(true)
  }
  const focusCoverText = (id) => {
    setSelectedCoverText(id)
    setPanelOpen(false)
  }
  const selectMenuGroup = () => {
    setSelectedCoverText('menu-group')
    setPanelOpen(false)
  }
  const clearCoverSelection = () => {
    setSelectedCoverText(null)
    setPanelOpen(false)
  }
  const updateCoverTextValue = (value) => {
    updateCoverTextSetting(effectiveSelectedCoverText, { text: value })
    if (effectiveSelectedCoverText === 'couple') {
      const [groomNickname, brideNickname] = value.split('&').map((name) => name.trim())
      if (groomNickname && brideNickname) {
        setForm((current) => ({ ...current, groomNickname, brideNickname }))
      }
    }
  }
  const resetCoverTextStyle = () => setForm((current) => {
    const coverTextSettings = { ...current.coverTextSettings }
    delete coverTextSettings[effectiveSelectedCoverText]
    return {
      ...current,
      coverTextSettings,
      ...(effectiveSelectedCoverText.startsWith('menu-') ? { menuGroupSettings: {} } : {}),
    }
  })
  const palette = palettes.find((item) => item.id === form.palette) || palettes[0]
  const menuOrder = orderedMenu(form.menuOrder)
  const backgroundMotifActive = form.layout !== 'full' && (form.backgroundMotif || 'pattern-1') !== 'none'
  const effectiveSelectedCoverText = selectedCoverText || 'couple'
  const selectedTextPart = coverTextParts.find((part) => part.id === effectiveSelectedCoverText) || coverTextParts[0]
  const selectedTextSettings = form.coverTextSettings?.[effectiveSelectedCoverText] || {}
  const selectedCoverCard = ['initials', 'couple', 'date'].includes(effectiveSelectedCoverText)
    ? 'names'
    : effectiveSelectedCoverText === 'greeting' ? 'greeting' : null
  const selectedCoverCardSettings = selectedCoverCard ? form.coverCardSettings?.[selectedCoverCard] || {} : {}
  const selectedTextValue = selectedTextSettings.text ?? (({
    brand: 'UNDANGAN\nPERNIKAHAN',
    initials: `${(form.groomNickname || form.groom || 'M')[0] || 'M'} & ${(form.brideNickname || form.bride || 'M')[0] || 'M'}`,
    couple: `${form.groomNickname || form.groom || 'Nama Pria'} & ${form.brideNickname || form.bride || 'Nama Wanita'}`,
    date: form.eventDate ? new Date(`${form.eventDate}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : 'Tanggal acara',
    greeting: getGuestGreeting(form.guestName, form.guestMessage),
    'menu-acara': 'Acara',
    'menu-keluarga': 'Keluarga',
    'menu-peta': 'Peta',
    'menu-doa': 'Doa',
  })[effectiveSelectedCoverText] || '')

  useEffect(() => {
    if (panelOpen && panelContent.current) panelContent.current.scrollTop = 0
  }, [activePanel, panelOpen])

  useEffect(() => {
    const transientOpen = panelOpen || previewMode || shareOpen
    if (transientOpen && !transientHistoryActive.current) {
      window.history.pushState({ ...window.history.state, appScreen: 'editor', editorTransient: true }, '')
      transientHistoryActive.current = true
    } else if (!transientOpen && transientHistoryActive.current) {
      transientHistoryActive.current = false
      if (window.history.state?.editorTransient) window.history.back()
    }
  }, [panelOpen, previewMode, shareOpen])

  useEffect(() => {
    const closeTransientOnBack = (event) => {
      if (!transientHistoryActive.current || event.state?.editorTransient) return
      transientHistoryActive.current = false
      setPanelOpen(false)
      setPreviewMode(false)
      setShareOpen(false)
      setShareClosing(false)
    }

    window.addEventListener('popstate', closeTransientOnBack)
    return () => window.removeEventListener('popstate', closeTransientOnBack)
  }, [])

  useEffect(() => {
    if (previewMode) previewCanvas.current?.focus()
  }, [previewMode])

  useEffect(() => {
    if (!form.photo) return undefined
    try {
      if (window.sessionStorage.getItem(pinchHintStorageKey)) return undefined
    } catch (error) {
      console.warn('Tidak dapat membaca status petunjuk zoom foto:', error)
    }

    setShowPinchHint(true)
    const timer = window.setTimeout(() => {
      setShowPinchHint(false)
      try {
        window.sessionStorage.setItem(pinchHintStorageKey, 'true')
      } catch (error) {
        console.warn('Tidak dapat menyimpan status petunjuk zoom foto:', error)
      }
    }, 4800)
    return () => window.clearTimeout(timer)
  }, [])

  const dismissPinchHint = () => {
    if (!showPinchHint) return
    setShowPinchHint(false)
    try {
      window.sessionStorage.setItem(pinchHintStorageKey, 'true')
    } catch (error) {
      console.warn('Tidak dapat menyimpan status petunjuk zoom foto:', error)
    }
  }

  useEffect(() => {
    const positionPreviewButton = (left, top) => {
      const button = previewButton.current
      if (!button) return
      const rect = button.getBoundingClientRect()
      const margin = 8
      const next = {
        left: Math.min(Math.max(margin, left), Math.max(margin, window.innerWidth - rect.width - margin)),
        top: Math.min(Math.max(margin, top), Math.max(margin, window.innerHeight - rect.height - margin)),
      }
      previewPositionRef.current = next
      setPreviewPosition(next)
    }

    const syncPosition = () => {
      if (previewPositionRef.current) {
        positionPreviewButton(previewPositionRef.current.left, previewPositionRef.current.top)
        return
      }
      const rail = toolRail.current
      const button = previewButton.current
      if (!rail || !button) return
      const railRect = rail.getBoundingClientRect()
      const buttonRect = button.getBoundingClientRect()
      positionPreviewButton(railRect.left + (railRect.width - buttonRect.width) / 2, railRect.bottom + 10)
    }

    syncPosition()
    window.addEventListener('resize', syncPosition)
    return () => window.removeEventListener('resize', syncPosition)
  }, [])

  const handlePreviewPointerDown = (event) => {
    if (event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    previewDrag.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      left: rect.left,
      top: rect.top,
      moved: false,
    }
    previewWasDragged.current = false
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const handlePreviewPointerMove = (event) => {
    const drag = previewDrag.current
    if (!drag || drag.pointerId !== event.pointerId) return
    const deltaX = event.clientX - drag.startX
    const deltaY = event.clientY - drag.startY
    if (Math.hypot(deltaX, deltaY) > 4) drag.moved = true
    if (!drag.moved) return
    const button = previewButton.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const margin = 8
    const next = {
      left: Math.min(Math.max(margin, drag.left + deltaX), Math.max(margin, window.innerWidth - rect.width - margin)),
      top: Math.min(Math.max(margin, drag.top + deltaY), Math.max(margin, window.innerHeight - rect.height - margin)),
    }
    previewPositionRef.current = next
    setPreviewPosition(next)
  }
  const handlePreviewPointerEnd = (event) => {
    const drag = previewDrag.current
    if (!drag || drag.pointerId !== event.pointerId) return
    previewWasDragged.current = drag.moved
    previewDrag.current = null
  }
  const handlePreviewClick = (event) => {
    if (previewWasDragged.current) {
      event.preventDefault()
      event.stopPropagation()
      previewWasDragged.current = false
      return
    }
    setPanelOpen(false)
    setPreviewMode((current) => !current)
  }

  const openSettings = (panel) => {
    if (panelOpen && activePanel === panel) {
      setPanelOpen(false)
      return
    }
    if (panel === 'photo') setSelectedCoverText('photo')
    setActivePanel(panel)
    setPanelOpen(true)
    if (panel === 'music') loadMusicLibrary()
  }
  const pickPhoto = () => {
    setSelectedCoverText('photo')
    setPanelOpen(false)
    photoInput.current?.click()
  }
  const makeShareUrl = (baseUrl, guestName = form.guestName) => {
    if (!baseUrl) return ''
    const url = new URL(baseUrl)
    if (guestName?.trim()) url.searchParams.set('to', guestName.trim().slice(0, 40))
    else url.searchParams.delete('to')
    return url.toString()
  }
  const makeShareMessage = (guestName = form.guestName, link = '') => {
    const date = form.eventDate
      ? new Date(`${form.eventDate}T00:00:00`).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
      : 'tanggal acara'
    return `Kepada Yth. ${guestName?.trim() || 'Bapak/Ibu/Saudara/i'}\n\nKami mengundang Anda untuk hadir di pernikahan kami, ${form.brideNickname || form.bride || 'Nama Wanita'} & ${form.groomNickname || form.groom || 'Nama Pria'}, pada ${date}.\n\nBuka undangan melalui tautan berikut:\n${link}\n\nTerima kasih.`
  }
  const openShare = async () => {
    if (shareBusy || saving) return
    window.clearTimeout(shareCloseTimer.current)
    setShareClosing(false)
    setShareOpen(true)
    setShareBusy(true)
    setSaving(true)
    setShareError('')
    setShareStatus('Menyimpan rancangan dan menyiapkan tautan pratinjau…')
    setShareLinkBase('')
    setSharePhotoUrl('')
    setSharePhotoFile(null)
    try {
      const saved = await onSave()
      if (saved === false || !saved?.id) throw new Error('Rancangan belum berhasil disimpan.')
      const linkBase = await onCreateSharePreview(saved.id)
      setShareLinkBase(linkBase)
      setSharePhotoUrl(saved.photo || '')
      setShareMessage(makeShareMessage(form.guestName, makeShareUrl(linkBase, form.guestName)))
      if (saved.photo && typeof File !== 'undefined') {
        try {
          const editedPhoto = await createEditedCoverPhotoFile(saved.photo, saved, previewCanvas.current)
          setSharePhotoFile(editedPhoto)
          setSharePhotoUrl('')
          setShareStatus('Foto sampul hasil edit dan tautan pratinjau siap dibagikan. Tautan berlaku selama 7 hari.')
        } catch (error) {
          console.error('Gagal menyiapkan foto sampul hasil edit:', error)
          setSharePhotoUrl('')
          setShareStatus('Tautan undangan siap, tetapi foto hasil edit tidak dapat disiapkan untuk lampiran.')
        }
      } else {
        setShareStatus('Tautan pratinjau siap dibagikan dan berlaku selama 7 hari.')
      }
    } catch (error) {
      console.error('Gagal menyiapkan berbagi undangan:', error)
      setShareError(error instanceof Error ? error.message : 'Tautan undangan tidak dapat disiapkan.')
      setShareStatus('')
    } finally {
      setShareBusy(false)
      setSaving(false)
    }
  }
  const closeShare = useCallback(() => {
    if (shareClosing) return
    window.clearTimeout(shareCloseTimer.current)
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setShareOpen(false)
      setShareClosing(false)
      return
    }
    setShareClosing(true)
    shareCloseTimer.current = window.setTimeout(() => {
      setShareOpen(false)
      setShareClosing(false)
    }, 220)
  }, [shareClosing])
  useEffect(() => () => window.clearTimeout(shareCloseTimer.current), [])
  useEffect(() => {
    if (shareOpen) guestNameInput.current?.focus()
  }, [shareOpen])
  useEffect(() => {
    if (!shareOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') closeShare()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [shareOpen, closeShare])
  const shareToWhatsApp = async () => {
    if (shareBusy) return
    setShareError('')
    const message = shareMessage.trim()
    try {
      const canShareEditedPhoto = sharePhotoFile && navigator.share && navigator.canShare?.({ files: [sharePhotoFile] })
      if (canShareEditedPhoto) {
        await navigator.share({ files: [sharePhotoFile], title: 'Undangan pernikahan', text: message })
        closeShare()
        return
      }

      const fallbackMessage = sharePhotoUrl ? `${message}\n\nFoto sampul: ${sharePhotoUrl}` : message
      window.open(`https://wa.me/?text=${encodeURIComponent(fallbackMessage)}`, '_blank', 'noopener,noreferrer')
      setShareStatus(sharePhotoFile
        ? 'Browser ini tidak dapat melampirkan foto hasil edit. WhatsApp terbuka dengan tautan undangan saja.'
        : sharePhotoUrl
        ? 'Jika foto tidak ikut terkirim, gunakan menu berbagi perangkat untuk melampirkan foto sampul.'
        : 'WhatsApp terbuka dengan tautan undangan.')
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      console.error('Gagal membagikan undangan:', error)
      setShareError(error instanceof Error ? error.message : 'Undangan tidak dapat dibagikan. Coba lagi.')
    }
  }
  const copyShareLink = async () => {
    const link = makeShareUrl(shareLinkBase, form.guestName)
    try {
      await navigator.clipboard.writeText(link)
      setShareStatus('Tautan berhasil disalin.')
      setShareError('')
    } catch (error) {
      console.error('Gagal menyalin tautan undangan:', error)
      setShareError('Tautan tidak dapat disalin. Tekan dan tahan tautan untuk menyalinnya.')
    }
  }
  const save = async () => {
    if (saving) return
    setFormError('')
    setSaving(true)
    try {
      const saved = await onSave()
      if (saved === false) {
        setFormError('Batas rancangan tercapai. Kembali ke beranda dan buka rancangan untuk mengedit.')
        setPanelOpen(true)
        return
      }
      setPanelOpen(false)
    } catch (error) {
      console.error('Gagal menyimpan rancangan:', error)
      setFormError(error instanceof Error ? error.message : 'Rancangan tidak dapat disimpan. Coba lagi.')
      setPanelOpen(true)
    } finally {
      setSaving(false)
    }
  }

  useEffect(() => {
    const address = form.address?.trim()
    if (!address || address.length < 5) {
      setMapStatus('')
      return undefined
    }
    const controller = new AbortController()
    const timeoutId = window.setTimeout(async () => {
      setMapStatus('Mencari lokasi…')
      try {
        const query = [address, form.venue, form.city, 'Indonesia'].filter(Boolean).join(', ')
        const params = new URLSearchParams({ q: query, format: 'jsonv2', limit: '1', countrycodes: 'id' })
        const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Layanan pencarian alamat merespons ${response.status}`)
        const [result] = await response.json()
        if (controller.signal.aborted) return
        const latitude = Number(result?.lat)
        const longitude = Number(result?.lon)
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          setMapStatus('Alamat belum ditemukan. Pilih titik langsung di peta.')
          return
        }
        update('latitude', latitude)
        update('longitude', longitude)
        update('mapLink', `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`)
        setMapStatus('Titik peta diperbarui dari alamat.')
        setMapError('')
      } catch (error) {
        if (controller.signal.aborted) return
        console.error('Gagal mencari alamat pada peta:', error)
        setMapStatus('Pencarian alamat gagal. Kamu tetap dapat memilih titik di peta.')
      }
    }, 1000)
    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [form.address, form.city, form.venue])

  const handlePhoto = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) {
      setPhotoStatus('')
      return
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadError('Pilih foto berformat JPG, PNG, atau WebP.')
      setPhotoStatus('')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Ukuran foto maksimal 5 MB.')
      setPhotoStatus('')
      return
    }
    setUploadError('')
    setPhotoStatus('Memproses foto…')
    const photoUrl = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, 1400 / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.naturalWidth * scale)
      canvas.height = Math.round(image.naturalHeight * scale)
      const context = canvas.getContext('2d')
      if (!context) {
        URL.revokeObjectURL(photoUrl)
        setUploadError('Foto tidak dapat diproses di browser ini.')
        setPhotoStatus('')
        return
      }
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      try {
        update('photo', canvas.toDataURL('image/jpeg', 0.84))
        update('photoZoom', 100)
        update('photoX', 50)
        update('photoY', 50)
        setPhotoStatus('Foto terpasang. Atur posisi di bawah.')
      } catch (error) {
        console.error('Gagal memproses foto undangan:', error)
        setUploadError('Foto tidak dapat diproses. Coba pilih file lain.')
        setPhotoStatus('')
      }
      URL.revokeObjectURL(photoUrl)
    }
    image.onerror = () => {
      URL.revokeObjectURL(photoUrl)
      setUploadError('Foto tidak dapat dibaca. Coba pilih file lain.')
      setPhotoStatus('')
    }
    image.src = photoUrl
  }

  const handleAudio = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    stopMusicPreview()
    if (!file.type.startsWith('audio/')) {
      setUploadError('Pilih file musik dengan format audio.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError('Ukuran musik maksimal 10 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setUploadError('File musik tidak dapat dibaca.')
        return
      }
      update('musicData', reader.result)
      update('musicName', file.name)
      update('musicTrackId', '')
      update('musicLibraryTitle', file.name.replace(/\.[^.]+$/, '').slice(0, 120))
      update('musicLibraryArtist', '')
      update('shareMusicToLibrary', false)
      update('music', 'custom')
      setUploadError('')
    }
    reader.onerror = () => setUploadError('File musik tidak dapat dibaca.')
    reader.readAsDataURL(file)
  }

  const chooseLocation = (latitude, longitude) => {
    update('latitude', latitude)
    update('longitude', longitude)
    update('mapLink', `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`)
    setMapStatus('Titik lokasi berhasil diperbarui.')
  }

  const moveMenu = (index, direction) => {
    const next = [...menuOrder]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    update('menuOrder', next)
  }

  const couple = `${form.groomNickname || form.groom || 'Nama Pria'} & ${form.brideNickname || form.bride || 'Nama Wanita'}`

  return <section className={`studio-screen ${panelOpen ? 'is-settings-open' : ''} ${previewMode ? 'is-preview-mode' : ''}`} style={{ '--invite-paper': palette.paper, '--invite-ink': palette.ink, '--invite-accent': palette.accent, '--invite-font-color': form.fontColor || palette.ink, '--share-theme-color': backgroundMotifActive && form.backgroundColor ? form.backgroundColor : palette.ink }}>
    <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhoto} />
    <div className="studio-canvas">
      <button type="button" className="studio-back-button" onClick={onBack} disabled={saving} aria-label="Kembali ke beranda"><Icon name="back" size={19} /></button>
      <div
        ref={previewCanvas}
        className="live-scroll studio-live-scroll is-full-preview"
        style={form.photo ? { '--share-backdrop-image': `url(${JSON.stringify(form.photo)})` } : undefined}
        tabIndex={previewMode ? 0 : undefined}
        aria-label={previewMode ? 'Pratinjau undangan. Gunakan tombol Preview atau Escape untuk kembali ke editor.' : undefined}
        onClickCapture={(event) => {
          if (previewMode) return
          if (selectedCoverText && selectedCoverText !== 'photo' && !event.target.closest('.cover-text-editable, .cover-card-edit-controls, .wedding-cover-menu a, .wedding-portrait, .wedding-cover-music')) {
            clearCoverSelection()
            return
          }
          if ((!panelOpen && !selectedCoverText) || event.target.closest('.cover-text-editable, .cover-card-edit-controls, .wedding-cover-menu a, .wedding-portrait')) return
          event.preventDefault()
          event.stopPropagation()
          clearCoverSelection()
        }}
        onKeyDownCapture={previewMode ? (event) => {
          if (event.key === 'Escape' && !previewCanvas.current?.querySelector('.wedding-section-sheet')) {
            event.preventDefault()
            setPreviewMode(false)
          }
        } : undefined}
      >
        {form.photo && <div className="public-share-backdrop" aria-hidden="true" />}
        <WeddingInvitation
          couple={couple}
          draft={form}
          opened={previewMode}
          fixedCanvas
          editableCover={!previewMode}
          allowCoverCardMove={!panelOpen && !previewMode}
          coverTextSettings={form.coverTextSettings}
          coverCardSettings={form.coverCardSettings}
          selectedCoverText={selectedCoverText}
          onSelectCoverText={selectCoverText}
          onFocusCoverText={focusCoverText}
          onSelectMenuGroup={selectMenuGroup}
          onClearCoverSelection={clearCoverSelection}
          onUpdateCoverTextSetting={updateCoverTextSetting}
          onUpdateCoverCardSetting={updateCoverCardSetting}
          onUpdateMenuGroupSetting={updateMenuGroupSetting}
          onPhotoTransform={updatePhotoTransform}
          showPinchHint={showPinchHint && !panelOpen && !previewMode}
          onDismissPinchHint={dismissPinchHint}
          onMusicSettings={() => openSettings('music')}
        />
      </div>
    </div>

    {!previewMode
      ? <nav ref={toolRail} className="studio-tool-rail" aria-label="Alat undangan">
        {[
          ['photo', 'Foto', 'camera'],
          ['data', 'Isi', 'file'],
          ['theme', 'Tema', 'palette'],
          ['font', 'Font', 'type'],
          ['music', 'Musik', 'play'],
          ['animation', 'Animasi', 'sparkle'],
        ].map(([id, label, icon]) => <button key={id} type="button" className={panelOpen && activePanel === id ? 'active' : ''} onClick={() => id === 'photo' ? pickPhoto() : openSettings(id)} aria-expanded={panelOpen && activePanel === id}>
          <Icon name={icon} size={19} /><span>{label}</span>
        </button>)}
        <span className="studio-rail-divider" />
        <button type="button" onClick={openShare}><Icon name="share" size={19} /><span>Bagikan</span></button>
        <button type="button" className="studio-rail-save" onClick={save} disabled={saving} aria-label={saving ? 'Menyimpan rancangan' : 'Simpan rancangan'} title={saving ? 'Menyimpan rancangan' : 'Simpan rancangan'}>
          <Icon name={saving ? 'clock' : 'save'} size={21} />
        </button>
      </nav>
      : null}
    <button
      ref={previewButton}
      type="button"
      className={`studio-preview-toggle ${previewMode ? 'is-floating' : ''}`}
      style={previewPosition ? { left: `${previewPosition.left}px`, top: `${previewPosition.top}px` } : undefined}
      onPointerDown={handlePreviewPointerDown}
      onPointerMove={handlePreviewPointerMove}
      onPointerUp={handlePreviewPointerEnd}
      onPointerCancel={handlePreviewPointerEnd}
      onClick={handlePreviewClick}
      aria-label={previewMode ? 'Kembali ke editor' : 'Lihat pratinjau layar penuh'}
      aria-pressed={previewMode}
      title={previewMode ? 'Geser tombol untuk memindahkan, atau ketuk untuk kembali ke editor' : 'Geser tombol untuk memindahkan, atau ketuk untuk melihat pratinjau'}
    >
      <Icon name="eye" size={19} /><span>Preview</span>
    </button>

    {panelOpen && <div className="studio-panel-overlay" role="presentation" onClick={() => { if (!saving) setPanelOpen(false) }}>
      <section className="studio-settings-panel" role="dialog" aria-labelledby="studio-panel-title" onClick={(event) => event.stopPropagation()}>
        <header className="studio-panel-header">
          <div><p className="eyebrow">Undanganmu</p><h1 id="studio-panel-title">{activePanel === 'text' ? `Edit ${selectedTextPart.label.toLowerCase()}` : ({ photo: 'Foto sampul', data: 'Isi undangan', theme: 'Tema undangan', font: 'Pilih font', music: 'Musik undangan', animation: 'Animasi undangan' })[activePanel] || 'Atur undangan'}</h1></div>
          <button type="button" className="studio-hide-button" onClick={() => setPanelOpen(false)} disabled={saving} aria-label="Tutup popup">
            <Icon name="close" size={18} />
          </button>
        </header>

        {formError && <p className="field-error unified-form-error studio-inline-error" role="alert">{formError}</p>}
        <div className="studio-panel-content" ref={panelContent}>
      {activePanel === 'text' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span>01</span><div><h2>{selectedTextPart.label}</h2><p>Ubah tulisan dan font di sini. Pilih bagian di pratinjau hingga garis muncul, lalu seret untuk memindahkan atau gunakan pegangan panah untuk mengatur ukuran.</p></div></header>
          <label className="cover-text-field">
            <span>Isi tulisan</span>
            <textarea value={selectedTextValue} rows={effectiveSelectedCoverText === 'brand' || effectiveSelectedCoverText === 'greeting' ? 2 : 1} onChange={(event) => updateCoverTextValue(event.target.value)} />
          </label>
          <label className="unified-select-label">Jenis font
            <select value={selectedTextSettings.fontStyle || ''} onChange={(event) => updateCoverTextSetting(effectiveSelectedCoverText, { fontStyle: event.target.value || null })}>
              <option value="">Ikuti font sampul ({invitationFonts.find((font) => font.id === (form.fontStyle || 'anggun'))?.label || 'Anggun'})</option>
              {invitationFonts.map((font) => <option key={font.id} value={font.id}>{font.label}</option>)}
            </select>
          </label>
          <div className="cover-color-control">
            <label htmlFor="cover-text-color">Warna tulisan bagian ini</label>
            <div className="cover-color-picker-row">
              <input
                id="cover-text-color"
                type="color"
                value={isHexColor(selectedTextSettings.color) ? selectedTextSettings.color : (form.fontColor || palette.ink)}
                aria-label={`Pilih warna tulisan ${selectedTextPart.label}`}
                onChange={(event) => updateCoverTextColor(event.target.value)}
              />
              <button
                type="button"
                className="cover-color-theme"
                disabled={!selectedTextSettings.color}
                onClick={() => updateCoverTextSetting(effectiveSelectedCoverText, { color: null })}
              >Ikuti warna tema</button>
            </div>
            {Array.isArray(form.coverColorHistory) && form.coverColorHistory.filter(isHexColor).length > 0 && <div className="cover-color-history">
              <span>Riwayat warna</span>
              <div role="group" aria-label="Warna yang pernah dipilih">
                {form.coverColorHistory.filter(isHexColor).map((color, index) => <button
                  key={`${color}-${index}`}
                  type="button"
                  className={`cover-color-history-swatch ${selectedTextSettings.color?.toLowerCase() === color.toLowerCase() ? 'active' : ''}`}
                  style={{ '--history-color': color }}
                  aria-label={`Gunakan warna ${color}`}
                  aria-pressed={selectedTextSettings.color?.toLowerCase() === color.toLowerCase()}
                  title={color}
                  onClick={() => updateCoverTextColor(color)}
                />)}
              </div>
            </div>}
          </div>
          {selectedCoverCard && form.layout !== 'full' && <div className="cover-card-settings">
            <h3>{selectedCoverCard === 'names' ? 'Kolom nama, inisial, dan tanggal' : 'Kolom sapaan tamu'}</h3>
            <button
              type="button"
              className="cover-card-visibility-toggle"
              aria-pressed={selectedCoverCardSettings.enabled !== false}
              onClick={() => updateCoverCardSetting(selectedCoverCard, { enabled: selectedCoverCardSettings.enabled === false })}
            >
              Kolom di belakang tulisan: {selectedCoverCardSettings.enabled === false ? 'Nonaktif' : 'Aktif'}
            </button>
            {[
              {
                id: 'width',
                label: 'Lebar kolom',
                value: selectedCoverCardSettings.width ?? selectedCoverCardSettings.scale ?? 100,
                min: 70,
                max: 140,
                step: 2,
              },
              {
                id: 'height',
                label: 'Tinggi kolom',
                value: selectedCoverCardSettings.height ?? selectedCoverCardSettings.scale ?? 100,
                min: 70,
                max: 140,
                step: 2,
              },
              {
                id: 'opacity',
                label: 'Opasitas latar',
                value: selectedCoverCardSettings.opacity ?? 100,
                min: 10,
                max: 100,
                step: 5,
              },
            ].map((control) => <div className="cover-card-setting-control" key={control.id}>
              <span id={`cover-card-${control.id}-label`}>{control.label}</span>
              <div className="cover-card-stepper" role="group" aria-labelledby={`cover-card-${control.id}-label`}>
                <button
                  type="button"
                  aria-label={`Kurangi ${control.label.toLowerCase()}`}
                  disabled={control.value <= control.min}
                  onClick={() => adjustCoverCardSetting(selectedCoverCard, control.id, control.value, -control.step, control.min, control.max)}
                >‹</button>
                <output aria-live="polite">{control.value}%</output>
                <button
                  type="button"
                  aria-label={`Tambah ${control.label.toLowerCase()}`}
                  disabled={control.value >= control.max}
                  onClick={() => adjustCoverCardSetting(selectedCoverCard, control.id, control.value, control.step, control.min, control.max)}
                >›</button>
              </div>
            </div>)}
            <p>Tutup popup ini untuk memindahkan kolom pada pratinjau. Gunakan panah untuk mengatur lebar, tinggi, dan opacity.</p>
          </div>}
          <button type="button" className="cover-text-reset" onClick={resetCoverTextStyle}>Atur ulang bagian ini</button>
        </section>
      </div>}

      {activePanel === 'data' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span>01</span><div><h2>Nama pasangan</h2><p>Nama yang akan tampil di undangan.</p></div></header>
          <div className="unified-fields two">
            <Field id="groom-nickname" label="Nama panggilan pria" value={form.groomNickname} onChange={(value) => update('groomNickname', value)} placeholder="Contoh: Dimas" />
            <Field id="bride-nickname" label="Nama panggilan wanita" value={form.brideNickname} onChange={(value) => update('brideNickname', value)} placeholder="Contoh: Laras" />
            <Field id="groom" label="Nama lengkap pria" value={form.groom} onChange={(value) => update('groom', value)} placeholder="Nama lengkap mempelai pria" required />
            <Field id="bride" label="Nama lengkap wanita" value={form.bride} onChange={(value) => update('bride', value)} placeholder="Nama lengkap mempelai wanita" required />
          </div>
        </section>
        <section className="unified-section">
          <header><span>02</span><div><h2>Hari dan acara</h2><p>Atur jadwal Akad dan Resepsi.</p></div></header>
          <div className="unified-fields two">
            <Field id="event-date" label="Tanggal pernikahan" type="date" value={form.eventDate} onChange={(value) => update('eventDate', value)} required />
            <Field id="akad-time" label="Waktu Akad" type="time" value={form.akadTime} onChange={(value) => update('akadTime', value)} />
            <Field id="reception-date" label="Tanggal Resepsi" type="date" value={form.receptionDate} onChange={(value) => update('receptionDate', value)} />
            <Field id="reception-time" label="Waktu Resepsi" type="time" value={form.receptionTime} onChange={(value) => update('receptionTime', value)} />
            <Field id="reception-venue" label="Tempat Resepsi (opsional)" value={form.receptionVenue} onChange={(value) => update('receptionVenue', value)} placeholder="Kosongkan jika di tempat yang sama" />
            <Field id="reception-address" label="Alamat Resepsi (opsional)" value={form.receptionAddress} onChange={(value) => update('receptionAddress', value)} placeholder="Alamat lengkap lokasi resepsi" />
          </div>
        </section>
        <section className="unified-section">
          <header><span>03</span><div><h2>Tempat acara</h2><p>Titik peta akan mengikuti alamat yang kamu isi.</p></div></header>
          <div className="unified-fields two">
            <Field id="venue" label="Nama tempat" value={form.venue} onChange={(value) => update('venue', value)} placeholder="Nama gedung atau lokasi" />
            <Field id="city" label="Kota" value={form.city} onChange={(value) => update('city', value)} placeholder="Kota acara" />
            <div className="wide-field"><Field id="address" label="Alamat lengkap" value={form.address} onChange={(value) => update('address', value)} placeholder="Jalan, nomor, kelurahan, kecamatan" multiline /></div>
          </div>
          {mapStatus && <p className="map-status" role="status">{mapStatus}</p>}
          {VenueMapPicker && <div className="unified-map-wrap">
            <Suspense fallback={<div className="unified-map-loading" role="status">Memuat peta…</div>}>
              <VenueMapPicker latitude={form.latitude} longitude={form.longitude} onPick={chooseLocation} />
            </Suspense>
          </div>}
          <button type="button" className="map-location-button" onClick={() => {
            if (!navigator.geolocation) { setMapError('Browser tidak mendukung akses lokasi.'); return }
            navigator.geolocation.getCurrentPosition(({ coords }) => chooseLocation(coords.latitude, coords.longitude), (error) => {
              const messages = { 1: 'Izin lokasi belum diberikan.', 2: 'Lokasi perangkat tidak tersedia.', 3: 'Pencarian lokasi terlalu lama.' }
              setMapError(messages[error.code] || 'Lokasi perangkat tidak dapat ditemukan.')
            }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 })
          }}><Icon name="pin" size={17} /> Gunakan lokasi saya</button>
          {mapError && <p className="field-error" role="alert">{mapError}</p>}
          {form.mapLink && <a className="map-link-value" href={form.mapLink} target="_blank" rel="noreferrer">Buka titik lokasi di Google Maps</a>}
        </section>
        <section className="unified-section">
          <header><span>04</span><div><h2>Keluarga</h2><p>Nama orang tua kedua mempelai.</p></div></header>
          <div className="unified-fields">
            <Field id="groom-parents" label="Orang tua mempelai pria" value={form.groomParents} onChange={(value) => update('groomParents', value)} placeholder="Nama ayah dan ibu" />
            <Field id="bride-parents" label="Orang tua mempelai wanita" value={form.brideParents} onChange={(value) => update('brideParents', value)} placeholder="Nama ayah dan ibu" />
          </div>
        </section>
        <section className="unified-section">
          <header><span>05</span><div><h2>Kata dan doa</h2><p>Tambahkan pesan yang ingin disampaikan.</p></div></header>
          <div className="unified-fields">
            <Field id="poetic" label="Kata pengantar" value={form.poetic} onChange={(value) => update('poetic', value)} placeholder="Tuliskan pesan singkat tentang hari bahagia kalian." multiline />
            <Field id="prayer" label="Doa untuk pasangan" value={form.prayer} onChange={(value) => update('prayer', value)} placeholder="Tuliskan doa atau harapan." multiline />
          </div>
        </section>
        <section className="unified-section">
          <header><span>06</span><div><h2>Pesan undangan</h2><p>Personalisasi sapaan ketika membagikan link.</p></div></header>
          <div className="unified-fields">
            <Field id="guest-name" label="Nama tamu" value={form.guestName} onChange={(value) => update('guestName', value)} placeholder="Nama tamu undangan" />
            <Field id="guest-message" label="Pesan untuk tamu" value={form.guestMessage} onChange={(value) => update('guestMessage', value)} placeholder="Contoh: Dengan hormat, kami mengundang..." multiline />
          </div>
        </section>
      </div>}

      {activePanel === 'photo' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span>01</span><div><h2>Foto sampul</h2><p>Tekan ikon Foto di navbar untuk menambahkan atau mengganti foto.</p></div></header>
          {photoStatus && <p className="photo-upload-status" role="status">{photoStatus}</p>}
          {form.photo && <>
            <p className="photo-gesture-hint">Ketuk foto untuk memilih, seret untuk menggeser, dan gunakan pegangan panah pada bingkai untuk mengubah ukuran.</p>
            <button className="unified-remove" type="button" onClick={() => { update('photo', ''); update('photoZoom', 100); update('photoX', 50); update('photoY', 50); setPhotoStatus('Foto dihapus.') }}>Hapus foto</button>
          </>}
          {uploadError && <p className="field-error" role="alert">{uploadError}</p>}
        </section>
      </div>}

      {activePanel === 'font' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span>01</span><div><h2>Gaya tulisan undangan</h2><p>Pilih font yang paling sesuai dengan cerita kalian.</p></div></header>
          <div className="font-options" role="group" aria-label="Pilih font undangan">
            {invitationFonts.map((option) => <button
              key={option.id}
              type="button"
              className={`font-option ${form.fontStyle === option.id ? 'active' : ''}`}
              style={{ '--font-option-family': option.family }}
              aria-pressed={(form.fontStyle || 'anggun') === option.id}
              onClick={() => update('fontStyle', option.id)}
            >
              <span className="font-option-sample">{option.sample}</span>
              <strong>{option.label}</strong>
              <small>{option.description}</small>
            </button>)}
          </div>
          <p className="font-options-note">Font akan dimuat otomatis saat undangan dibuka, tanpa perlu diinstal.</p>
        </section>
      </div>}

      {activePanel === 'theme' && <div className="unified-panel theme-catalog-panel" role="tabpanel">
        <section className="unified-section">
          <header className="theme-catalog-heading">
            <span>01</span>
            <div><h2>Desain sampul</h2><p>Pilih bentuk foto dan tampilan sampul.</p></div>
          </header>
          <div className="theme-template-grid" role="group" aria-label="Pilih desain sampul">
            {coverTemplates.map((template) => <button
              key={template.id}
              type="button"
              className={`theme-template-option ${form.layout === template.id ? 'active' : ''}`}
              style={{ '--template-paper': palette.paper, '--template-ink': palette.ink, '--template-accent': palette.accent }}
              aria-pressed={form.layout === template.id}
              onClick={() => selectCoverLayout(template.id)}
            >
              <span className={`theme-template-art theme-art-${template.id}`} aria-hidden="true">
                <i />
                <b />
                <em />
              </span>
              <strong>{template.label}</strong>
              <span className="theme-template-selected" aria-hidden="true">✓</span>
            </button>)}
          </div>
        </section>
        <section className="unified-section">
          <header><span>02</span><div><h2>Warna undangan</h2><p>Palet lembut dengan identitas krem, hijau, dan emas.</p></div></header>
          <div className="palette-options" role="group" aria-label="Pilih warna undangan">
            {palettes.map((item) => <button type="button" key={item.id} className={palette.id === item.id ? 'active' : ''} aria-pressed={palette.id === item.id} onClick={() => setForm((current) => ({ ...current, palette: item.id, fontColor: item.ink }))}><span style={{ '--swatch-paper': item.paper, '--swatch-ink': item.ink, '--swatch-accent': item.accent }} /><strong>{item.label}</strong></button>)}
          </div>
          <label className="unified-select-label">Warna tulisan<select value={form.fontColor || palette.ink} onChange={(event) => update('fontColor', event.target.value)}><option value={palette.ink}>Hijau / warna utama</option><option value="#765b4a">Cokelat klasik</option><option value="#414442">Abu arang</option><option value="#743f49">Merah marun</option></select></label>
        </section>
        <section className="unified-section">
          <header><span>03</span><div><h2>Background motif</h2><p>Pilih motif dan warna latar untuk desain selain Foto penuh.</p></div></header>
          <div className="background-motif-options" role="group" aria-label="Pilih motif latar">
            {[...backgroundMotifs, { id: 'none', label: 'Tanpa motif' }].map((motif) => <button
              key={motif.id}
              type="button"
              className={((form.backgroundMotif || 'pattern-1') === motif.id) ? 'active' : ''}
              aria-pressed={(form.backgroundMotif || 'pattern-1') === motif.id}
              disabled={form.layout === 'full'}
              onClick={() => update('backgroundMotif', motif.id)}
            >
              <span className={`background-motif-swatch ${motif.image ? 'has-motif-image' : ''}`} style={motif.image ? { '--motif-preview-image': `url("${motif.image}")`, '--motif-preview-color': form.backgroundColor || palette.ink } : undefined} aria-hidden="true" />
              <strong>{motif.label}</strong>
            </button>)}
          </div>
          <label className="background-color-field">
            <span>Warna latar</span>
            <input type="color" value={form.backgroundColor || palette.ink} disabled={!backgroundMotifActive} onChange={(event) => update('backgroundColor', event.target.value)} />
          </label>
          <button type="button" className="background-color-reset" disabled={!backgroundMotifActive} onClick={() => update('backgroundColor', '')}>Gunakan warna tema</button>
          <p className="background-motif-note" role="status">{form.layout === 'full' ? 'Background motif tersedia untuk desain selain Foto penuh.' : backgroundMotifActive ? 'Background motif aktif pada tata letak ini. Pilih warna latar sesuai tema.' : 'Pilih Motif 1, 2, atau 3 untuk mengaktifkan background.'}</p>
        </section>
        <section className="unified-section">
          <header><span>04</span><div><h2>Bentuk tombol</h2><p>Pilih karakter tombol menu pada sampul.</p></div></header>
          <label className="unified-select-label">Bentuk tombol<select value={form.buttonStyle || 'capsule'} onChange={(event) => update('buttonStyle', event.target.value)}><option value="capsule">Kapsul</option><option value="square">Kotak</option><option value="icon">Ikon</option></select></label>
        </section>
        <section className="unified-section">
          <header><span>05</span><div><h2>Urutan menu</h2><p>Atur susunan bagian yang dilihat tamu.</p></div></header>
          <ol className="menu-order-list">{menuOrder.map((id, index) => <li key={id}><span>{index + 1}</span><strong>{menuItems.find((item) => item.id === id)?.label}</strong><button type="button" aria-label={`Pindahkan ${id} ke atas`} disabled={index === 0} onClick={() => moveMenu(index, -1)}>↑</button><button type="button" aria-label={`Pindahkan ${id} ke bawah`} disabled={index === menuOrder.length - 1} onClick={() => moveMenu(index, 1)}>↓</button></li>)}</ol>
        </section>
      </div>}

      {activePanel === 'music' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span>♪</span><div><h2>Musik undangan</h2><p>Tambahkan lagu milikmu untuk diputar saat undangan dibuka.</p></div></header>
          <div className="music-choice">
            <label><input type="radio" name="music" checked={(form.music || 'none') === 'none'} onChange={() => { stopMusicPreview(); update('music', 'none'); update('musicData', ''); update('musicName', ''); update('musicTrackId', ''); update('shareMusicToLibrary', false); setUploadError('') }} /><span><strong>Tanpa musik</strong><small>Undangan dibuka tanpa suara.</small></span></label>
            <label><input type="radio" name="music" checked={form.music === 'custom'} onChange={() => {
              stopMusicPreview()
              update('music', 'custom')
              update('musicData', '')
              update('musicName', '')
              update('musicTrackId', '')
              update('musicLibraryTitle', '')
              update('musicLibraryArtist', '')
              update('shareMusicToLibrary', false)
              setUploadError('')
              audioInput.current?.click()
            }} /><span><strong>Lagu sendiri</strong><small>{form.music === 'custom' && form.musicName ? form.musicName : 'Pilih file musik dari perangkat.'}</small></span></label>
            <label><input type="radio" name="music" checked={form.music === 'catalog'} onChange={() => {
              const song = musicSongs.find((item) => item.id === form.musicTrackId) || musicSongs[0]
              update('music', 'catalog')
              update('musicTrackId', song.id)
              update('musicData', song.src)
              update('musicName', `${song.artist} - ${song.title}`)
              update('shareMusicToLibrary', false)
              setUploadError('')
              playBuiltInSong(song)
            }} /><span><strong>Pilih lagu</strong><small>Pilih lagu yang disediakan aplikasi.</small></span></label>
          </div>
          <input ref={audioInput} type="file" accept="audio/*" hidden onChange={handleAudio} />
          {form.music === 'custom' && form.musicData && <div className="music-share-controls">
            <label className="music-share-consent">
              <input
                type="checkbox"
                checked={form.shareMusicToLibrary === true}
                onChange={(event) => update('shareMusicToLibrary', event.target.checked)}
              />
              <span><strong>Saya memiliki hak untuk membagikan lagu ini kepada semua pengguna.</strong><small>Jika dicentang, lagu langsung tersedia di katalog. Hapus centang dan simpan untuk menariknya.</small></span>
            </label>
            {form.shareMusicToLibrary && <div className="music-share-fields">
              <Field id="music-library-title" label="Judul lagu" value={form.musicLibraryTitle} onChange={(value) => update('musicLibraryTitle', value.slice(0, 120))} placeholder="Judul lagu" required />
              <Field id="music-library-artist" label="Nama artis (opsional)" value={form.musicLibraryArtist} onChange={(value) => update('musicLibraryArtist', value.slice(0, 120))} placeholder="Nama artis" />
            </div>}
          </div>}
          {form.music === 'catalog' && <div className="music-library" role="group" aria-label="Katalog lagu aplikasi">
            {musicLibraryLoading && <p role="status">Memuat katalog lagu…</p>}
            {musicLibraryError && <p className="field-error" role="alert">{musicLibraryError} <button type="button" className="music-library-retry" onClick={loadMusicLibrary}>Coba lagi</button></p>}
            {musicSongs.map((song) => <button
              key={song.id}
              type="button"
              className={`music-library-track ${form.musicTrackId === song.id ? 'active' : ''}`}
              aria-pressed={form.musicTrackId === song.id}
              onClick={() => {
                update('music', 'catalog')
                update('musicTrackId', song.id)
                update('musicData', song.src)
                update('musicName', `${song.artist} - ${song.title}`)
                update('shareMusicToLibrary', false)
                setUploadError('')
                playBuiltInSong(song)
              }}
            >
              <span className="music-library-note" aria-hidden="true">♪</span>
              <span><strong>{song.title}</strong><small>{song.artist}</small></span>
              <span className="music-library-check" aria-hidden="true">{form.musicTrackId === song.id ? '✓' : ''}</span>
            </button>)}
          </div>}
          <audio ref={musicPreviewPlayer} className="music-preview-audio" preload="none" onError={() => setUploadError('Musik tidak dapat dimuat. Periksa file atau lagu yang dipilih.')} />
          {uploadError && <p className="field-error" role="alert">{uploadError}</p>}
        </section>
      </div>}

      {activePanel === 'animation' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span><Icon name="sparkle" size={17} /></span><div><h2>Animasi sampul</h2><p>Pilih hiasan bergerak yang tampil di pratinjau dan undangan yang dibagikan.</p></div></header>
          <div className="animation-picker" role="group" aria-label="Pilih animasi sampul">
            {coverAnimations.map((choice) => <button
              key={choice.id}
              type="button"
              className={`animation-choice ${((form.coverAnimation || 'none') === choice.id) ? 'active' : ''}`}
              onClick={() => update('coverAnimation', choice.id)}
              aria-pressed={(form.coverAnimation || 'none') === choice.id}
            >
              <span className={`animation-sample animation-sample-${choice.id}`} aria-hidden="true"><i>{choice.symbol}</i><i>{choice.symbol}</i><i>{choice.symbol}</i></span>
              <span className="animation-choice-copy"><strong>{choice.label}</strong><small>{choice.detail}</small></span>
              <span className="animation-check" aria-hidden="true">{(form.coverAnimation || 'none') === choice.id ? '✓' : ''}</span>
            </button>)}
          </div>
          <p className="unified-note">Animasi tidak bersuara dan bisa dimatikan kapan saja.</p>
        </section>
      </div>}
        </div>
      </section>
    </div>}

    {shareOpen && <div className={`live-share-overlay ${shareClosing ? 'is-closing' : ''}`} role="presentation" onClick={closeShare}>
      <section className="live-share-dialog studio-share-dialog" role="dialog" aria-modal="true" aria-labelledby="studio-share-title" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="icon-button live-share-close" onClick={closeShare} aria-label="Tutup"><Icon name="close" size={18} /></button>
        <h2 id="studio-share-title">Bagikan undangan</h2>
        <label className="studio-share-field">
          <span>Nama tamu (muncul di halaman awal)</span>
          <input ref={guestNameInput} maxLength={40} value={form.guestName || ''} onChange={(event) => { update('guestName', event.target.value); setShareMessage(makeShareMessage(event.target.value, makeShareUrl(shareLinkBase, event.target.value))) }} placeholder="Contoh: Bapak Andi dan keluarga" disabled={shareBusy} />
        </label>
        <label className="studio-share-field">
          <span>Tautan pratinjau</span>
          <input value={makeShareUrl(shareLinkBase, form.guestName)} readOnly onFocus={(event) => event.target.select()} placeholder={shareBusy ? 'Sedang menyiapkan tautan…' : 'Tautan belum tersedia'} />
        </label>
        <label className="studio-share-field">
          <span>Pesan</span>
          <textarea value={shareMessage} readOnly rows={6} />
        </label>
        <p className="studio-share-note">Tautan uji ini menampilkan undangan dan berlaku selama 7 hari. Persetujuan pembayaran dilewati untuk pengujian.</p>
        {shareError && <p className="field-error" role="alert">{shareError}</p>}
        {shareStatus && <p className="studio-share-status" role="status">{shareStatus}</p>}
        <div className="studio-share-actions">
          <button type="button" className="unified-secondary-button" onClick={copyShareLink} disabled={!shareLinkBase || shareBusy}>Salin tautan</button>
          <button type="button" className="unified-primary-button" onClick={shareToWhatsApp} disabled={!shareLinkBase || shareBusy}>{shareBusy ? 'Menyiapkan…' : sharePhotoFile ? 'Bagikan foto + link' : 'Bagikan ke WhatsApp'}</button>
        </div>
      </section>
    </div>}
  </section>
}
