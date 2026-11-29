import { useEffect, useRef, useState } from 'react'
import WeddingInvitation from './WeddingInvitation.jsx'

const palettes = [
  { id: 'forest', label: 'Rimbun', paper: '#f3eddf', ink: '#263c30', accent: '#b8935b' },
  { id: 'ivory', label: 'Gading', paper: '#f7f4ec', ink: '#544b3e', accent: '#a7895e' },
  { id: 'sage', label: 'Sage', paper: '#e8eee5', ink: '#3e5a48', accent: '#b08b58' },
  { id: 'rose', label: 'Mawar', paper: '#f2e8e5', ink: '#694d52', accent: '#b78477' },
]

const fontOptions = [
  { id: 'anggun', label: 'Anggun', family: "'Playfair Display', serif", sample: 'Andry & Avni', description: 'Elegan dan lembut' },
  { id: 'klasik', label: 'Klasik', family: "'Cormorant Garamond', serif", sample: 'Andry & Avni', description: 'Serif berkarakter' },
  { id: 'romantis', label: 'Romantis', family: "'Lora', serif", sample: 'Andry & Avni', description: 'Hangat dan akrab' },
  { id: 'kaligrafi', label: 'Kaligrafi', family: "'Great Vibes', cursive", sample: 'Andry & Avni', description: 'Sentuhan tulisan tangan' },
  { id: 'mewah', label: 'Mewah', family: "'Cinzel', serif", sample: 'ANDRY & AVNI', description: 'Tegas dan berkelas' },
  { id: 'modern', label: 'Modern', family: "'DM Sans', sans-serif", sample: 'Andry & Avni', description: 'Bersih dan sederhana' },
]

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

function Field({ id, label, value, onChange, type = 'text', placeholder, required = false, multiline = false }) {
  const Tag = multiline ? 'textarea' : 'input'
  return <label className={`unified-field ${value ? 'has-value' : ''}`} htmlFor={id}>
    <span>{label}{required && <i>Wajib</i>}</span>
    <Tag id={id} type={multiline ? undefined : type} value={value || ''} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} required={required} />
  </label>
}

export default function InvitationEditor({ form, setForm, onBack, onSave, onCreateSharePreview, Icon, VenueMapPicker }) {
  const [activePanel, setActivePanel] = useState('photo')
  const [panelOpen, setPanelOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(true)
  const [shareOpen, setShareOpen] = useState(false)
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
  const [photoStatus, setPhotoStatus] = useState('')
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const photoInput = useRef(null)
  const guestNameInput = useRef(null)
  const audioInput = useRef(null)
  const panelContent = useRef(null)
  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const updatePhotoTransform = (transform) => setForm((current) => ({ ...current, ...transform }))
  const adjustPhoto = (key, delta, min, max, fallback) => setForm((current) => ({
    ...current,
    [key]: Math.min(max, Math.max(min, (current[key] ?? fallback) + delta)),
  }))
  const palette = palettes.find((item) => item.id === form.palette) || palettes[0]
  const menuOrder = orderedMenu(form.menuOrder)

  useEffect(() => {
    if (panelOpen && panelContent.current) panelContent.current.scrollTop = 0
  }, [activePanel, panelOpen])

  const openSettings = (panel) => {
    if (panelOpen && activePanel === panel) {
      setPanelOpen(false)
      return
    }
    setActivePanel(panel)
    setPanelOpen(true)
  }
  const pickPhoto = () => {
    setActivePanel('photo')
    setPanelOpen(true)
    photoInput.current?.click()
  }
  const editNames = (groomNickname, brideNickname) => setForm((current) => ({
    ...current,
    groomNickname,
    brideNickname,
  }))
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
          const response = await fetch(saved.photo)
          if (!response.ok) throw new Error(`Layanan foto merespons ${response.status}`)
          const blob = await response.blob()
          const mimeType = blob.type.startsWith('image/') ? blob.type : 'image/jpeg'
          const extension = mimeType.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg'
          setSharePhotoFile(new File([blob], `foto-undangan.${extension}`, { type: mimeType }))
          setShareStatus('Foto dan tautan pratinjau siap dibagikan. Tautan berlaku selama 7 hari.')
        } catch (error) {
          console.error('Gagal menyiapkan lampiran foto undangan:', error)
          setShareStatus('Tautan siap. Jika foto tidak dapat dilampirkan otomatis, gunakan tautan foto di pesan WhatsApp.')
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
  useEffect(() => {
    if (!shareOpen) return
    guestNameInput.current?.focus()
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') setShareOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [shareOpen])
  const shareToWhatsApp = async () => {
    if (shareBusy) return
    setShareError('')
    const message = shareMessage.trim()
    try {
      if (sharePhotoFile && navigator.share && navigator.canShare?.({ files: [sharePhotoFile] })) {
        await navigator.share({ files: [sharePhotoFile], title: 'Undangan pernikahan', text: message })
        setShareOpen(false)
        return
      }

      const fallbackMessage = sharePhotoUrl ? `${message}\n\nFoto sampul: ${sharePhotoUrl}` : message
      window.open(`https://wa.me/?text=${encodeURIComponent(fallbackMessage)}`, '_blank', 'noopener,noreferrer')
      setShareStatus(sharePhotoUrl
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

  return <section className={`studio-screen ${panelOpen ? 'is-settings-open' : ''} ${navOpen ? '' : 'tools-hidden'}`} style={{ '--invite-paper': palette.paper, '--invite-ink': palette.ink, '--invite-accent': palette.accent, '--invite-font-color': form.fontColor || palette.ink }}>
    <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handlePhoto} />
    <div className={`studio-canvas ${navOpen ? '' : 'tools-hidden'}`}>
      <button type="button" className="studio-back-button" onClick={onBack} disabled={saving} aria-label="Kembali ke beranda"><Icon name="back" size={19} /></button>
      <div className="live-scroll studio-live-scroll is-full-preview">
        <WeddingInvitation
          couple={couple}
          draft={form}
          opened={false}
          editableCover
          onEditNames={editNames}
          onPhotoTransform={updatePhotoTransform}
          onMusicSettings={() => openSettings('music')}
        />
      </div>
    </div>

    {navOpen
      ? <nav className="studio-tool-rail" aria-label="Alat undangan">
        <button type="button" className="studio-rail-hide" onClick={() => setNavOpen(false)} aria-label="Sembunyikan menu alat"><Icon name="chevron" size={17} /></button>
        {[
          ['photo', 'Foto', 'camera'],
          ['data', 'Isi', 'file'],
          ['theme', 'Tema', 'palette'],
          ['font', 'Font', 'type'],
          ['music', 'Musik', 'play'],
        ].map(([id, label, icon]) => <button key={id} type="button" className={panelOpen && activePanel === id ? 'active' : ''} onClick={() => id === 'photo' ? pickPhoto() : openSettings(id)} aria-expanded={panelOpen && activePanel === id}>
          <Icon name={icon} size={19} /><span>{label}</span>
        </button>)}
        <span className="studio-rail-divider" />
        <button type="button" onClick={openShare}><Icon name="share" size={19} /><span>Bagikan</span></button>
        <button type="button" className="studio-rail-save" onClick={save} disabled={saving} aria-label={saving ? 'Menyimpan rancangan' : 'Simpan rancangan'} title={saving ? 'Menyimpan rancangan' : 'Simpan rancangan'}>
          <Icon name={saving ? 'clock' : 'save'} size={21} />
        </button>
      </nav>
      : <button type="button" className="studio-rail-reopen" onClick={() => setNavOpen(true)} aria-label="Tampilkan menu alat"><Icon name="chevron" size={18} /></button>}

    {panelOpen && <div className="studio-panel-overlay" role="presentation" onClick={() => { if (!saving) setPanelOpen(false) }}>
      <section className="studio-settings-panel" role="dialog" aria-labelledby="studio-panel-title" onClick={(event) => event.stopPropagation()}>
        <header className="studio-panel-header">
          <div><p className="eyebrow">Undanganmu</p><h1 id="studio-panel-title">{({ photo: 'Foto sampul', data: 'Isi undangan', theme: 'Tema undangan', font: 'Pilih font', music: 'Musik undangan' })[activePanel] || 'Atur undangan'}</h1></div>
          <button type="button" className="studio-hide-button" onClick={() => setPanelOpen(false)} disabled={saving} aria-label="Tutup popup">
            <Icon name="close" size={18} />
          </button>
        </header>

        {formError && <p className="field-error unified-form-error studio-inline-error" role="alert">{formError}</p>}
        <div className="studio-panel-content" ref={panelContent}>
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
          {VenueMapPicker && <div className="unified-map-wrap"><VenueMapPicker latitude={form.latitude} longitude={form.longitude} onPick={chooseLocation} /></div>}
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
            <p className="photo-gesture-hint">Geser foto langsung di kanvas. Cubit dua jari untuk memperbesar atau memperkecil.</p>
            <div className="photo-adjustments" role="group" aria-label="Atur posisi foto">
              <div className="photo-adjustment">
                <span>Perbesar</span>
                <div className="photo-stepper">
                  <button type="button" aria-label="Perkecil foto" disabled={(form.photoZoom || 100) <= 100} onClick={() => adjustPhoto('photoZoom', -5, 100, 250, 100)}>−</button>
                  <output>{form.photoZoom || 100}%</output>
                  <button type="button" aria-label="Perbesar foto" disabled={(form.photoZoom || 100) >= 250} onClick={() => adjustPhoto('photoZoom', 5, 100, 250, 100)}>+</button>
                </div>
              </div>
              <div className="photo-adjustment">
                <span>Geser kiri–kanan</span>
                <div className="photo-stepper">
                  <button type="button" aria-label="Geser foto ke kiri" disabled={(form.photoX ?? 50) <= 0} onClick={() => adjustPhoto('photoX', -5, 0, 100, 50)}>←</button>
                  <output>{form.photoX ?? 50}%</output>
                  <button type="button" aria-label="Geser foto ke kanan" disabled={(form.photoX ?? 50) >= 100} onClick={() => adjustPhoto('photoX', 5, 0, 100, 50)}>→</button>
                </div>
              </div>
              <div className="photo-adjustment">
                <span>Geser atas–bawah</span>
                <div className="photo-stepper">
                  <button type="button" aria-label="Geser foto ke atas" disabled={(form.photoY ?? 50) <= 0} onClick={() => adjustPhoto('photoY', -5, 0, 100, 50)}>↑</button>
                  <output>{form.photoY ?? 50}%</output>
                  <button type="button" aria-label="Geser foto ke bawah" disabled={(form.photoY ?? 50) >= 100} onClick={() => adjustPhoto('photoY', 5, 0, 100, 50)}>↓</button>
                </div>
              </div>
            </div>
            <button className="unified-remove" type="button" onClick={() => { update('photo', ''); update('photoZoom', 100); update('photoX', 50); update('photoY', 50); setPhotoStatus('Foto dihapus.') }}>Hapus foto</button>
          </>}
          {uploadError && <p className="field-error" role="alert">{uploadError}</p>}
        </section>
      </div>}

      {activePanel === 'font' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span>01</span><div><h2>Gaya tulisan undangan</h2><p>Pilih font yang paling sesuai dengan cerita kalian.</p></div></header>
          <div className="font-options" role="group" aria-label="Pilih font undangan">
            {fontOptions.map((option) => <button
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

      {activePanel === 'theme' && <div className="unified-panel" role="tabpanel">
        <section className="unified-section">
          <header><span>02</span><div><h2>Tata letak</h2><p>Pilih susunan sampul, tanpa galeri template terpisah.</p></div></header>
          <div className="layout-options" role="group" aria-label="Tata letak sampul">
            {[['gate', 'Gapura'], ['full', 'Foto penuh'], ['circle', 'Lingkar']].map(([value, label]) => <button key={value} type="button" className={form.layout === value ? 'active' : ''} aria-pressed={form.layout === value} onClick={() => update('layout', value)}><span className={`layout-sample sample-${value}`} aria-hidden="true" /><strong>{label}</strong></button>)}
          </div>
        </section>
        <section className="unified-section">
          <header><span>03</span><div><h2>Warna undangan</h2><p>Palet lembut dengan identitas krem, hijau, dan emas.</p></div></header>
          <div className="palette-options" role="group" aria-label="Pilih warna undangan">
            {palettes.map((item) => <button type="button" key={item.id} className={palette.id === item.id ? 'active' : ''} aria-pressed={palette.id === item.id} onClick={() => setForm((current) => ({ ...current, palette: item.id, fontColor: item.ink }))}><span style={{ '--swatch-paper': item.paper, '--swatch-ink': item.ink, '--swatch-accent': item.accent }} /><strong>{item.label}</strong></button>)}
          </div>
          <label className="unified-select-label">Warna tulisan<select value={form.fontColor || palette.ink} onChange={(event) => update('fontColor', event.target.value)}><option value={palette.ink}>Hijau / warna utama</option><option value="#765b4a">Cokelat klasik</option><option value="#414442">Abu arang</option><option value="#743f49">Merah marun</option></select></label>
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
            <label><input type="radio" name="music" checked={(form.music || 'none') === 'none'} onChange={() => { update('music', 'none'); update('musicData', ''); update('musicName', '') }} /><span><strong>Tanpa musik</strong><small>Undangan dibuka tanpa suara.</small></span></label>
            <label><input type="radio" name="music" checked={form.music === 'custom'} onChange={() => audioInput.current?.click()} /><span><strong>Lagu sendiri</strong><small>{form.musicName || 'Pilih file musik dari perangkat.'}</small></span></label>
          </div>
          <input ref={audioInput} type="file" accept="audio/*" hidden onChange={handleAudio} />
          {form.musicData && <audio className="unified-audio-player" controls src={form.musicData}>Browser tidak mendukung pemutar audio.</audio>}
          {uploadError && <p className="field-error" role="alert">{uploadError}</p>}
          <p className="unified-note">File musik maksimal 10 MB dan tersimpan bersama rancangan pada sesi ini.</p>
        </section>
      </div>}
        </div>
      </section>
    </div>}

    {shareOpen && <div className="live-share-overlay" role="presentation" onClick={() => setShareOpen(false)}>
      <section className="live-share-dialog studio-share-dialog" role="dialog" aria-modal="true" aria-labelledby="studio-share-title" onClick={(event) => event.stopPropagation()}>
        <button type="button" className="icon-button live-share-close" onClick={() => setShareOpen(false)} aria-label="Tutup"><Icon name="close" size={18} /></button>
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
          <button type="button" className="unified-primary-button" onClick={shareToWhatsApp} disabled={!shareLinkBase || shareBusy}>{shareBusy ? 'Menyiapkan…' : sharePhotoUrl ? 'Bagikan foto + link' : 'Bagikan ke WhatsApp'}</button>
        </div>
      </section>
    </div>}
  </section>
}
