'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { ImagePlus, Minus, Move, Plus } from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { PHOTO_OUTPUT_SIZE } from '@/lib/photos'

/** Lado del área de recorte en pantalla (px CSS). */
const VIEW = 288
const MIN_ZOOM = 1
const MAX_ZOOM = 4
const KEY_STEP = 12

type Pos = { x: number; y: number }

/**
 * Pop-up para encuadrar la foto de perfil: arrastrar para mover, zoom con el
 * control, la rueda o +/-, flechas del teclado. Devuelve un JPG cuadrado de
 * PHOTO_OUTPUT_SIZE px recortado en el navegador.
 *
 * `source` es un archivo recién elegido o la URL de la foto actual (mismo
 * origen, así el canvas puede leerla). "Elegir otra foto" usa un input propio
 * dentro del pop-up (lo de afuera queda inerte mientras está abierto) y le
 * pasa el archivo al padre, que lo valida.
 */
export default function PhotoCropModal({
  source,
  onPickAnother,
  accept,
  onCancel,
  onConfirm,
  busy,
  uploadError,
}: {
  source: File | string
  onPickAnother: (file: File) => void
  /** Tipos aceptados por el selector de archivos. */
  accept: string
  onCancel: () => void
  onConfirm: (cropped: File) => void
  busy: boolean
  /** Error al subir (lo maneja el padre), para mostrarlo dentro del pop-up. */
  uploadError?: string | null
}) {
  const imgRef = useRef<HTMLImageElement | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState<Pos>({ x: 0, y: 0 })
  const [error, setError] = useState<string | null>(null)
  const drag = useRef<{ startX: number; startY: number; origin: Pos } | null>(null)

  // Escala "cover": el lado más corto de la foto llena el círculo con zoom 1.
  const baseScale = natural ? VIEW / Math.min(natural.w, natural.h) : 1
  const scale = baseScale * zoom

  /** Mantiene la foto cubriendo todo el círculo (sin bordes vacíos). */
  const clamp = useCallback(
    (p: Pos, s = scale): Pos => {
      if (!natural) return p
      const minX = VIEW - natural.w * s
      const minY = VIEW - natural.h * s
      return { x: Math.min(0, Math.max(minX, p.x)), y: Math.min(0, Math.max(minY, p.y)) }
    },
    [natural, scale]
  )

  // Nueva foto (o la actual): se reinicia el encuadre.
  useEffect(() => {
    setNatural(null)
    setError(null)
    imgRef.current = null
    if (typeof source === 'string') {
      setSrc(source)
      return
    }
    const url = URL.createObjectURL(source)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [source])

  const onImageLoad = (img: HTMLImageElement) => {
    imgRef.current = img
    const w = img.naturalWidth
    const h = img.naturalHeight
    if (!w || !h) return setError('No pudimos leer esta imagen.')
    setNatural({ w, h })
    const s = VIEW / Math.min(w, h)
    setZoom(1)
    setPos({ x: (VIEW - w * s) / 2, y: (VIEW - h * s) / 2 })
  }

  /** Cambia el zoom manteniendo fijo el centro del círculo. */
  const applyZoom = (next: number) => {
    if (!natural) return
    const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next))
    const newScale = baseScale * z
    const cx = (VIEW / 2 - pos.x) / scale
    const cy = (VIEW / 2 - pos.y) / scale
    setZoom(z)
    setPos(clamp({ x: VIEW / 2 - cx * newScale, y: VIEW / 2 - cy * newScale }, newScale))
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { startX: e.clientX, startY: e.clientY, origin: pos }
  }
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    setPos(clamp({ x: d.origin.x + e.clientX - d.startX, y: d.origin.y + e.clientY - d.startY }))
  }
  const onPointerUp = () => {
    drag.current = null
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, Pos> = {
      ArrowLeft: { x: KEY_STEP, y: 0 },
      ArrowRight: { x: -KEY_STEP, y: 0 },
      ArrowUp: { x: 0, y: KEY_STEP },
      ArrowDown: { x: 0, y: -KEY_STEP },
    }
    if (moves[e.key]) {
      e.preventDefault()
      setPos((p) => clamp({ x: p.x + moves[e.key].x, y: p.y + moves[e.key].y }))
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault()
      applyZoom(zoom + 0.1)
    } else if (e.key === '-') {
      e.preventDefault()
      applyZoom(zoom - 0.1)
    }
  }

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    applyZoom(zoom - e.deltaY * 0.002)
  }

  const confirm = () => {
    const img = imgRef.current
    if (!img || !natural) return
    const canvas = document.createElement('canvas')
    canvas.width = PHOTO_OUTPUT_SIZE
    canvas.height = PHOTO_OUTPUT_SIZE
    const ctx = canvas.getContext('2d')
    if (!ctx) return setError('Tu navegador no permite recortar la imagen.')
    // Fondo blanco: un PNG con transparencia no queda negro al pasar a JPG.
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, PHOTO_OUTPUT_SIZE, PHOTO_OUTPUT_SIZE)
    ctx.imageSmoothingQuality = 'high'
    const side = VIEW / scale
    ctx.drawImage(img, -pos.x / scale, -pos.y / scale, side, side, 0, 0, PHOTO_OUTPUT_SIZE, PHOTO_OUTPUT_SIZE)
    canvas.toBlob(
      (blob) => {
        if (!blob) return setError('No pudimos preparar la foto. Probá con otra.')
        onConfirm(new File([blob], 'perfil.jpg', { type: 'image/jpeg' }))
      },
      'image/jpeg',
      0.9
    )
  }

  return (
    <Modal
      open
      onClose={onCancel}
      dismissible={!busy}
      closeOnBackdrop={false}
      title="Encuadrá tu foto"
      description="Arrastrala para moverla y usá el zoom para acercarla."
      footer={
        <>
          <Button variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy} className="sm:mr-auto">
            <ImagePlus size={16} aria-hidden /> Elegir otra foto
          </Button>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={confirm} disabled={!natural || busy}>
            {busy ? 'Guardando…' : 'Guardar foto'}
          </Button>
        </>
      }
    >
      <div
        role="application"
        aria-label="Área de recorte. Usá las flechas para mover la foto y + o - para el zoom."
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        onWheel={onWheel}
        className="relative mx-auto cursor-grab touch-none select-none overflow-hidden rounded-2xl bg-surface-container active:cursor-grabbing"
        style={{ width: VIEW, height: VIEW }}
      >
        {src && (
          // eslint-disable-next-line @next/next/no-img-element -- vista previa local (blob:)
          <img
            key={src}
            src={src}
            alt=""
            draggable={false}
            onLoad={(e) => onImageLoad(e.currentTarget)}
            onError={() => setError('No pudimos abrir esta imagen. Probá con un JPG, PNG o WebP.')}
            className="pointer-events-none absolute left-0 top-0 max-w-none origin-top-left"
            style={
              natural
                ? { width: natural.w * scale, height: natural.h * scale, transform: `translate(${pos.x}px, ${pos.y}px)` }
                : { opacity: 0 }
            }
          />
        )}
        {/* Máscara: oscurece todo menos el círculo que va a quedar como avatar. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/90"
          style={{ boxShadow: '0 0 0 9999px rgb(20 38 66 / 0.55)' }}
        />
        {!natural && !error && <div className="absolute inset-0 animate-pulse bg-surface-container" aria-hidden />}
      </div>

      <div className="mx-auto mt-4 flex max-w-[18rem] items-center gap-3">
        <button
          type="button"
          className="btn btn--ghost btn--sm min-h-9 px-2"
          onClick={() => applyZoom(zoom - 0.25)}
          aria-label="Alejar"
          disabled={!natural}
        >
          <Minus size={16} aria-hidden />
        </button>
        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => applyZoom(Number(e.target.value))}
          aria-label="Zoom"
          disabled={!natural}
          className="flex-1 accent-[var(--color-primary)]"
        />
        <button
          type="button"
          className="btn btn--ghost btn--sm min-h-9 px-2"
          onClick={() => applyZoom(zoom + 0.25)}
          aria-label="Acercar"
          disabled={!natural}
        >
          <Plus size={16} aria-hidden />
        </button>
      </div>
      <p className="mt-1 flex items-center justify-center gap-1 text-xs text-on-surface-variant">
        <Move size={12} aria-hidden /> También podés usar las flechas del teclado
      </p>

      <input
        ref={fileRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (file) onPickAnother(file)
        }}
      />

      {(error || uploadError) && (
        <p role="alert" className="field-error text-center">
          {error ?? uploadError}
        </p>
      )}
    </Modal>
  )
}
