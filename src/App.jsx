import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import {
  deleteLocalPhotosByNote,
  getLocalPhotos,
  saveLocalPhoto,
} from './photoStorage'

const STORAGE_KEY = 'health-journal.notes.v1'
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

const formatDate = (value) =>
  new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(value))

const formatTime = (value) =>
  new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))

const getNowForInputs = () => {
  const now = new Date()
  const pad = (number) => String(number).padStart(2, '0')
  return {
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    time: `${pad(now.getHours())}:${pad(now.getMinutes())}`,
  }
}

function App() {
  const initialTime = getNowForInputs()
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [form, setForm] = useState({
    title: '',
    feeling: '',
    symptoms: '',
    date: initialTime.date,
    time: initialTime.time,
  })
  const [photos, setPhotos] = useState([])
  const [status, setStatus] = useState('')
  const [filter, setFilter] = useState('')
  const [localPhotoUrls, setLocalPhotoUrls] = useState({})
  const fileInputRef = useRef(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes))
  }, [notes])

  useEffect(() => {
    let active = true
    getLocalPhotos()
      .then((photos) => {
        if (!active) return
        const urls = {}
        photos.forEach((photo) => {
          urls[photo.noteId] ||= []
          urls[photo.noteId].push({
            id: photo.id,
            name: photo.name,
            url: URL.createObjectURL(photo.blob),
          })
        })
        setLocalPhotoUrls(urls)
      })
      .catch(() => setStatus('Foto lokal belum dapat dibaca dari perangkat.'))

    return () => {
      active = false
      setLocalPhotoUrls((current) => {
        Object.values(current).flat().forEach((photo) => URL.revokeObjectURL(photo.url))
        return {}
      })
    }
  }, [])

  const groupedNotes = useMemo(() => {
    const filtered = notes.filter((note) => {
      if (!filter) return true
      const text = `${note.title} ${note.feeling} ${note.symptoms}`.toLowerCase()
      return text.includes(filter.toLowerCase())
    })

    return filtered.reduce((groups, note) => {
      const dateKey = note.recordedAt.slice(0, 10)
      if (!groups[dateKey]) groups[dateKey] = []
      groups[dateKey].push(note)
      return groups
    }, {})
  }, [notes, filter])

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  const addPhotos = (event) => {
    const files = Array.from(event.target.files || [])
    const nextPhotos = files.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      name: file.name,
    }))
    setPhotos((current) => [...current, ...nextPhotos].slice(0, 6))
  }

  const removePhoto = (index) => {
    setPhotos((current) => {
      URL.revokeObjectURL(current[index].preview)
      return current.filter((_, photoIndex) => photoIndex !== index)
    })
  }

  const saveNote = async (event) => {
    event.preventDefault()
    if (!form.feeling.trim() && !form.symptoms.trim() && !form.title.trim()) {
      setStatus('Isi catatan atau gejala sebelum menyimpan.')
      return
    }

    const recordedAt = new Date(`${form.date}T${form.time}:00`).toISOString()
    const note = {
      id: crypto.randomUUID(),
      title: form.title.trim(),
      feeling: form.feeling.trim(),
      symptoms: form.symptoms.trim(),
      recordedAt,
      photos: photos.map((photo) => ({
        id: crypto.randomUUID(),
        name: photo.name,
        synced: false,
      })),
      syncedText: false,
      syncedPhotos: false,
    }

    const storedPhotos = []
    for (const photo of photos) {
      const photoId = crypto.randomUUID()
      const localPhoto = {
        id: photoId,
        noteId: note.id,
        name: photo.name,
        blob: photo.file,
        recordedAt: note.recordedAt,
        synced: false,
      }
      await saveLocalPhoto(localPhoto)
      storedPhotos.push({ ...localPhoto, preview: URL.createObjectURL(photo.file) })
    }

    setLocalPhotoUrls((current) => ({
      ...current,
      [note.id]: storedPhotos.map((photo) => ({
        id: photo.id,
        name: photo.name,
        url: photo.preview,
      })),
    }))
    note.photos = storedPhotos.map((photo) => ({
      id: photo.id,
      name: photo.name,
      synced: false,
    }))

    setNotes((current) => [note, ...current])
    setStatus(storedPhotos.length
      ? 'Teks dan foto tersimpan di perangkat.'
      : 'Teks tersimpan di perangkat.')

    if (API_BASE) {
      try {
        const response = await fetch(`${API_BASE}/notes`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: note.id,
            title: note.title,
            feeling: note.feeling,
            symptoms: note.symptoms,
            recordedAt: note.recordedAt,
          }),
        })
        if (!response.ok) throw new Error(`API catatan gagal (${response.status})`)
        setNotes((current) =>
          current.map((item) => (item.id === note.id ? { ...item, syncedText: true } : item)),
        )
        setStatus('Catatan tersinkron ke perangkat dan API.')
      } catch (error) {
        setStatus(`${error.message} Catatan tetap tersimpan lokal.`)
      }
    } else {
      setStatus('Tersimpan lokal. Tambahkan VITE_API_URL untuk sinkron API.')
    }

    for (let index = 0; index < photos.length; index += 1) {
      const photo = photos[index]
      if (!API_BASE) break
      try {
        const body = new FormData()
        body.append('noteId', note.id)
        body.append('recordedAt', note.recordedAt)
        body.append('photo', photo.file)
        const response = await fetch(`${API_BASE}/photos`, {
          method: 'POST',
          body,
        })
        if (!response.ok) throw new Error(`Upload foto gagal (${response.status})`)
        await saveLocalPhoto({
          id: note.photos[index].id,
          noteId: note.id,
          name: photo.name,
          blob: photo.file,
          recordedAt: note.recordedAt,
          synced: true,
        })
        setNotes((current) =>
          current.map((item) =>
            item.id === note.id
              ? {
                  ...item,
                  photos: item.photos.map((itemPhoto) =>
                    itemPhoto.id === note.photos[index].id
                      ? { ...itemPhoto, synced: true }
                      : itemPhoto,
                  ),
                  syncedPhotos: item.photos.every((itemPhoto) =>
                    itemPhoto.id === note.photos[index].id ? true : itemPhoto.synced,
                  ),
                }
              : item,
          ),
        )
        setStatus('Catatan dan foto tersinkron ke API.')
      } catch (error) {
        setStatus(`${error.message} Teks tetap tersimpan lokal.`)
      }
    }

    setPhotos([])
    if (fileInputRef.current) fileInputRef.current.value = ''
    setForm({ title: '', feeling: '', symptoms: '', ...getNowForInputs() })
  }

  const deleteNote = async (id) => {
    await deleteLocalPhotosByNote(id)
    setLocalPhotoUrls((current) => {
      ;(current[id] || []).forEach((photo) => URL.revokeObjectURL(photo.url))
      const next = { ...current }
      delete next[id]
      return next
    })
    setNotes((current) => current.filter((note) => note.id !== id))
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 21.2S3.5 16.7 3.5 9.8A4.8 4.8 0 0 1 12 7.7a4.8 4.8 0 0 1 8.5 2.1c0 6.9-8.5 11.4-8.5 11.4Z" /></svg>
          </div>
          <div>
            <span>Catatan Sehat</span>
            <small>Jurnal perjalanan penyakit</small>
          </div>
        </div>
        <div className="today">{formatDate(new Date())}</div>
      </header>

      <section className="content">
        <form className="entry-card" onSubmit={saveNote}>
          <div className="entry-heading">
            <div>
              <p className="eyebrow">Catatan hari ini</p>
              <h1>Bagaimana kondisi Anda?</h1>
            </div>
            <div className="date-time">
              <label>
                <span>Tanggal</span>
                <input type="date" name="date" value={form.date} onChange={updateField} required />
              </label>
              <label>
                <span>Waktu</span>
                <input type="time" name="time" value={form.time} onChange={updateField} required />
              </label>
            </div>
          </div>

          <label className="field">
            <span>Judul catatan</span>
            <input
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="Contoh: Perubahan nyeri pagi hari"
            />
          </label>

          <label className="field">
            <span>Apa yang Anda rasakan?</span>
            <textarea
              name="feeling"
              value={form.feeling}
              onChange={updateField}
              placeholder="Tuliskan perasaan, tingkat energi, atau kondisi tubuh..."
              rows="4"
            />
          </label>

          <label className="field">
            <span>Gejala atau perubahan tubuh</span>
            <textarea
              name="symptoms"
              value={form.symptoms}
              onChange={updateField}
              placeholder="Contoh: nyeri bertambah saat berjalan, kulit kemerahan..."
              rows="3"
            />
          </label>

          <div className="photo-section">
            <div>
              <span className="field-label">Foto dokumentasi</span>
              <p>Maksimal 6 foto, tersusun berdasarkan waktu pencatatan.</p>
            </div>
            <label className="upload-button">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={addPhotos}
              />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5M5 14v5h14v-5" /></svg>
              Pilih foto
            </label>
          </div>

          {photos.length > 0 && (
            <div className="photo-grid">
              {photos.map((photo, index) => (
                <div className="photo-preview" key={photo.preview}>
                  <img src={photo.preview} alt={photo.name} />
                  <button type="button" onClick={() => removePhoto(index)} aria-label="Hapus foto">×</button>
                </div>
              ))}
            </div>
          )}

          {status && <p className="status" role="status">{status}</p>}

          <button className="save-button" type="submit">
            Simpan catatan
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
          </button>
        </form>

        <section className="history">
          <div className="history-heading">
            <div>
              <p className="eyebrow">Riwayat</p>
              <h2>Catatan sebelumnya</h2>
            </div>
            <label className="search">
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6" /><path d="m16 16 4 4" /></svg>
              <input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="Cari catatan"
              />
            </label>
          </div>

          {Object.keys(groupedNotes).length === 0 ? (
            <div className="empty-state">
              <div>✦</div>
              <h3>Belum ada catatan</h3>
              <p>Catatan Anda akan tersusun berdasarkan tanggal di sini.</p>
            </div>
          ) : (
            Object.entries(groupedNotes)
              .sort(([dateA], [dateB]) => dateB.localeCompare(dateA))
              .map(([dateKey, dayNotes]) => (
                <div className="day-group" key={dateKey}>
                  <div className="day-label">
                    <span>{formatDate(dateKey)}</span>
                    <b>{dayNotes.length} catatan</b>
                  </div>
                  {dayNotes
                    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
                    .map((note) => (
                      <article className="note-card" key={note.id}>
                        <div className="note-time">{formatTime(note.recordedAt)}</div>
                        <div className="note-body">
                          {note.title && <h3>{note.title}</h3>}
                          {note.feeling && <p><b>Yang dirasakan:</b> {note.feeling}</p>}
                          {note.symptoms && <p><b>Gejala:</b> {note.symptoms}</p>}
                          {localPhotoUrls[note.id]?.length > 0 && (
                            <div className="history-photo-grid">
                              {localPhotoUrls[note.id].map((photo) => (
                                <img src={photo.url} alt={photo.name} key={photo.id} />
                              ))}
                            </div>
                          )}
                        </div>
                        <div className="note-actions">
                          {note.syncedText && <span className="sync-badge">Teks API</span>}
                          {!note.syncedText && <span className="local-badge">Teks Lokal</span>}
                          {note.photos?.length > 0 && (
                            note.syncedPhotos
                              ? <span className="sync-badge">Foto API</span>
                              : <span className="local-badge">Foto Lokal</span>
                          )}
                          <button type="button" onClick={() => deleteNote(note.id)} aria-label="Hapus catatan">
                            <svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3m-9 0 1 13h10l1-13M10 11v5m4-5v5" /></svg>
                          </button>
                        </div>
                      </article>
                    ))}
                </div>
              ))
          )}
        </section>
      </section>
    </main>
  )
}

export default App
