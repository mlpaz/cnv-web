import { redirect } from 'next/navigation'

// Quiénes somos ahora está en la página de Contacto (debajo del contacto).
export default function QuienesSomosRedirect() {
  redirect("/contacto#quienes-somos")
}
