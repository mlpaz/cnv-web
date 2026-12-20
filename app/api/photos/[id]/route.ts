import { getPhoto } from '@/db/photos/repository'

/** Sirve una foto de perfil. Cada subida tiene id nuevo → se puede cachear para siempre. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!/^[a-z0-9]{10,40}$/i.test(id)) return new Response('Not found', { status: 404 })
  const photo = await getPhoto(id)
  if (!photo) return new Response('Not found', { status: 404 })
  return new Response(photo.data, {
    headers: {
      'Content-Type': photo.mimeType,
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'",
    },
  })
}
