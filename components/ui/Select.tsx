import { cx } from './cx'

export type SelectOption = { value: string; label: string }

export function Select({
  options,
  placeholder,
  className,
  ...rest
}: { options: readonly SelectOption[]; placeholder?: string } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cx('field-input', className)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}
