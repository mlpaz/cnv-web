'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, Trash2 } from 'lucide-react'
import FacilitatorAvatar from '@/components/FacilitatorAvatar'
import { Button, useConfirm } from '@/components/ui'
import { MAX_PHOTO_BYTES, MAX_SOURCE_PHOTO_BYTES, photoUrl } from '@/lib/photos'
import PhotoCropModal from './PhotoCropModal'

const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']

export default function PhotoUploader({ name, photoId }: { name: string; photoId: string | null }) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Lo que se está encuadrando en el pop-up: un archivo elegido o la URL de la foto actual.
  const [cropping, setCropping] = useState<File | string | null>(null)
  const { confirm, confirmDialog } = useConfirm()

  const pick = (file: File) => {
    setError(null)
    if (!ACCEPTED.includes(file.type)) return setError('El archivo tiene que ser una imagen JPG, PNG o WebP.')
    if (file.size > MAX_SOURCE_PHOTO_BYTES) return setError('La foto pesa más de 15 MB. Probá con una más liviana.')
    setCropping(file)
  }

  const upload = async (file: File) => {
    // El recorte sale de ~100–300 KB; igual se respeta el límite del servidor.
    if (file.size > MAX_PHOTO_BYTES) return setError('La foto recortada pesa más de 2 MB. Probá con otra.')
    setBusy(true)
    setError(null)
    const body = new FormData()
    body.append('photo', file)
    try {
      const res = await fetch('/api/profile/photo', { method: 'POST', body })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        setError(data?.message ?? 'No pudimos subir la foto.')
        return
      }
      setCropping(null)
      router.refresh()
    } catch {
      setError('No pudimos subir la foto. Revisá tu conexión.')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    const ok = await confirm({
      title: '¿Quitar tu foto de perfil?',
      description: 'Hasta que subas otra, tu perfil va a mostrar tus iniciales.',
      confirmLabel: 'Quitar foto',
      variant: 'danger',
    })
    if (!ok) return
    setBusy(true)
    const res = await fetch('/api/profile/photo', { method: 'DELETE' })
    setBusy(false)
    if (!res.ok) return setError('No pudimos quitar la foto.')
    router.refresh()
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <FacilitatorAvatar name={name} photoId={photoId} size={96} />
      <div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={busy}
            onClick={() => {
              setError(null)
              // Con foto: se abre el encuadre con la actual (y ahí se puede elegir otra).
              // Sin foto: directo al selector de archivos.
              const current = photoUrl(photoId)
              if (current) setCropping(current)
              else inputRef.current?.click()
            }}
          >
            <Camera size={16} aria-hidden /> {photoId ? 'Cambiar foto' : 'Subir foto'}
          </Button>
          {photoId && (
            <Button size="sm" variant="ghost" disabled={busy} onClick={remove}>
              <Trash2 size={16} aria-hidden /> Quitar
            </Button>
          )}
        </div>
        <p className="field-hint">JPG, PNG o WebP. Antes de guardar vas a poder encuadrarla.</p>
        {error && !cropping && <p className="field-error">{error}</p>}
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(',')}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (file) pick(file)
          }}
        />
      </div>
      {confirmDialog}
      {cropping && (
        <PhotoCropModal
          source={cropping}
          onPickAnother={pick}
          accept={ACCEPTED.join(',')}
          busy={busy}
          uploadError={error}
          onCancel={() => {
            setCropping(null)
            setError(null)
          }}
          onConfirm={upload}
        />
      )}
    </div>
  )
}
