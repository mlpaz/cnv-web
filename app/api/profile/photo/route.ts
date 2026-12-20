import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { requireFacilitatorNoRedirect } from '@/lib/auth-helpers'
import { detectImageMime, MAX_PHOTO_BYTES } from '@/lib/photos'
import { isRateLimited, RATE_LIMITED_MESSAGE } from '@/lib/rateLimit'
import { getProfileByUserId } from '@/db/facilitators/repository'
import { removeProfilePhoto, replaceProfilePhoto } from '@/db/photos/repository'

async function currentProfile() {
  try {
    const user = await requireFacilitatorNoRedirect()
    return await getProfileByUserId(user.id)
  } catch {
    return null
  }
}

function error(message: string, status: number) {
  return NextResponse.json({ ok: false, message }, { status })
}

function revalidate(slug: string) {
  revalidatePath('/panel')
  revalidatePath(`/facilitadores/${slug}`)
  revalidatePath('/')
}

export async function POST(req: Request) {
  const profile = await currentProfile()
  if (!profile) return error('Tenés que ingresar como facilitador/a.', 401)
  if (isRateLimited('upload', profile.userId)) return error(RATE_LIMITED_MESSAGE, 429)

  // Corta antes de leer el cuerpo si declara un tamaño absurdo.
  const declared = Number(req.headers.get('content-length') || 0)
  if (declared > MAX_PHOTO_BYTES + 64 * 1024) return error('La foto pesa más de 2 MB.', 413)

  const form = await req.formData().catch(() => null)
  const file = form?.get('photo')
  if (!(file instanceof File)) return error('No llegó ninguna foto.', 400)
  if (file.size > MAX_PHOTO_BYTES) return error('La foto pesa más de 2 MB.', 413)

  const bytes = new Uint8Array(await file.arrayBuffer())
  const mime = detectImageMime(bytes)
  if (!mime) return error('El archivo tiene que ser una imagen JPG, PNG o WebP.', 415)

  const photo = await replaceProfilePhoto(profile.id, mime, bytes)
  revalidate(profile.slug)
  return NextResponse.json({ ok: true, url: `/api/photos/${photo.id}` })
}

export async function DELETE() {
  const profile = await currentProfile()
  if (!profile) return error('Tenés que ingresar como facilitador/a.', 401)
  await removeProfilePhoto(profile.id)
  revalidate(profile.slug)
  return NextResponse.json({ ok: true })
}
