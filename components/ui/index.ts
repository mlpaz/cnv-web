// Sistema de diseño: usar estos componentes en vez de botones, campos,
// tarjetas o pop-ups armados a mano — nunca alert()/confirm() del navegador
// (estilos en app/globals.css, @layer components).
export { cx } from './cx'
export { Button, ButtonLink, buttonClasses } from './Button'
export type { ButtonVariant, ButtonSize } from './Button'
export { Input, Textarea, Field } from './Field'
export { Select } from './Select'
export { Autocomplete } from './Autocomplete'
export type { SelectOption } from './Select'
export { Panel } from './Panel'
export { PageHeader, SectionTitle } from './PageHeader'
export { Badge } from './Badge'
export type { BadgeVariant } from './Badge'
export { Alert } from './Alert'
export { EmptyState } from './EmptyState'
export { Modal } from './Modal'
export { ConfirmDialog, useConfirm } from './ConfirmDialog'
export type { ConfirmOptions } from './ConfirmDialog'
export {
  Skeleton,
  SkeletonPage,
  SkeletonPageHeader,
  SkeletonField,
  SkeletonCard,
  SkeletonCardGrid,
  SkeletonForm,
} from './Skeleton'
