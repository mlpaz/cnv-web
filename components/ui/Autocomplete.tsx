'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { cx } from './cx'

const MAX_SUGGESTIONS = 8

const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/** Resalta (negrita) la parte que coincide con lo escrito, sin tildes de por medio. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = norm(query.trim())
  const i = q ? norm(text).indexOf(q) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <strong className="font-bold text-on-surface">{text.slice(i, i + q.length)}</strong>
      {text.slice(i + q.length)}
    </>
  )
}

/**
 * Campo de texto con autocompletado (no es un select): las sugerencias
 * aparecen recién al escribir, y el resto de la mejor coincidencia se ve en
 * gris dentro del campo (Tab, → o Enter lo completan). Solo acepta valores de
 * `options`: si al salir lo escrito no coincide con ninguna, se borra (y se
 * avisa por qué). Lo aceptado se manda en un input oculto `name`.
 * Controlado: `value` es el valor aceptado ('' = ninguno).
 */
export function Autocomplete({
  id,
  name,
  options,
  value,
  onChange,
  placeholder,
  disabled,
  invalid,
  invalidText = 'Elegí una opción de las sugerencias.',
}: {
  id: string
  name?: string
  options: readonly string[]
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  /** Mensaje cuando lo escrito no coincide con ninguna opción. */
  invalidText?: string
}) {
  const listId = useId()
  const [text, setText] = useState(value)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [typedInvalid, setTypedInvalid] = useState(false)

  // Si el valor cambia desde afuera (p. ej. "Usar mi ubicación"), mostrarlo.
  useEffect(() => {
    setText(value)
    setTypedInvalid(false)
  }, [value])

  // Sugerencias: solo mientras se escribe. Primero las que empiezan con lo escrito.
  const suggestions = useMemo(() => {
    const q = norm(text.trim())
    if (!q || text === value) return []
    const starts: string[] = []
    const contains: string[] = []
    for (const o of options) {
      const n = norm(o)
      if (n.startsWith(q)) starts.push(o)
      else if (n.includes(q)) contains.push(o)
    }
    return [...starts, ...contains].slice(0, MAX_SUGGESTIONS)
  }, [options, text, value])

  const showList = open && suggestions.length > 0
  // Autocompletado en línea: lo que falta de la sugerencia activa, si empieza con lo escrito.
  const best = suggestions[active] ?? suggestions[0]
  const ghost = open && best && text && norm(best).startsWith(norm(text)) ? best.slice(text.length) : ''

  const accept = (option: string) => {
    setText(option)
    setOpen(false)
    setTypedInvalid(false)
    if (option !== value) onChange(option)
  }

  /** Al salir del campo: si lo escrito coincide con una opción, se acepta; si no, se borra. */
  const commit = () => {
    setOpen(false)
    const t = text.trim()
    if (!t) {
      setTypedInvalid(false)
      if (value) onChange('')
      return
    }
    if (t === value) return
    const exact = options.find((o) => norm(o) === norm(t))
    if (exact) return accept(exact)
    // No es una opción válida: se borra y se explica.
    setText('')
    setTypedInvalid(true)
    if (value) onChange('')
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const atEnd = e.currentTarget.selectionStart === text.length
    if ((e.key === 'Tab' && !e.shiftKey && ghost) || (e.key === 'ArrowRight' && atEnd && ghost)) {
      e.preventDefault()
      accept(best!)
    } else if (e.key === 'ArrowDown' && showList) {
      e.preventDefault()
      setActive((a) => Math.min(a + 1, suggestions.length - 1))
    } else if (e.key === 'ArrowUp' && showList) {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      if (showList && best) accept(best)
      else commit()
    } else if (e.key === 'Escape' && showList) {
      e.preventDefault()
      setOpen(false)
    }
  }

  const showInvalid = invalid || typedInvalid

  return (
    <div className="relative">
      {name && <input type="hidden" name={name} value={value} />}
      {/* Fondo blanco acá: el input es transparente para dejar ver el texto fantasma. */}
      <div className={cx('relative rounded-[0.75rem]', disabled ? 'bg-surface-container' : 'bg-surface')}>
        {/* Texto fantasma: lo escrito (invisible) + lo que falta (gris), alineado con el input. */}
        {ghost && (
          <div aria-hidden className="field-input pointer-events-none absolute inset-0 overflow-hidden whitespace-pre border-transparent bg-transparent">
            <span className="invisible">{text}</span>
            <span className="text-on-surface-variant/60">{ghost}</span>
          </div>
        )}
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="both"
          aria-activedescendant={showList ? `${listId}-${active}` : undefined}
          aria-invalid={showInvalid || undefined}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          placeholder={placeholder}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            setActive(0)
            setOpen(true)
            setTypedInvalid(false)
          }}
          onBlur={commit}
          onKeyDown={onKeyDown}
          className={cx(
            'field-input relative bg-transparent pr-10',
            disabled && 'cursor-not-allowed bg-surface-container text-on-surface-variant'
          )}
        />
        {text && !disabled && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Borrar"
            // mousedown: que no dispare el blur del input antes del click.
            onMouseDown={(e) => {
              e.preventDefault()
              setText('')
              setTypedInvalid(false)
              if (value) onChange('')
              ;(document.getElementById(id) as HTMLInputElement | null)?.focus()
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-on-surface-variant hover:bg-surface-container hover:text-primary"
          >
            <X size={16} aria-hidden />
          </button>
        )}
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-[1200] mt-1.5 w-full overflow-hidden rounded-2xl border border-outline-variant bg-surface p-1.5 shadow-[var(--shadow-soft-hover)]"
        >
          {suggestions.map((o, i) => (
            <li
              key={o}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown: elegir antes de que el input pierda el foco.
              onMouseDown={(e) => {
                e.preventDefault()
                accept(o)
              }}
              onMouseEnter={() => setActive(i)}
              className={cx(
                'cursor-pointer rounded-xl px-3 py-2 text-[0.95rem] text-on-surface-variant',
                i === active && 'bg-primary-container text-on-primary-container'
              )}
            >
              <Highlight text={o} query={text} />
            </li>
          ))}
        </ul>
      )}
      {typedInvalid && !invalid && <p className="field-error">{invalidText}</p>}
    </div>
  )
}
