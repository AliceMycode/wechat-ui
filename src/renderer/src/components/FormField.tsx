import { type InputHTMLAttributes, type JSX, type ReactNode } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  rightSlot?: ReactNode
}

export default function FormField({
  label,
  rightSlot,
  className,
  ...inputProps
}: FormFieldProps): JSX.Element {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs text-[var(--wx-text-secondary)]">{label}</span>
      <div
        className={[
          'flex h-10 items-center gap-2 rounded-md border',
          'border-[var(--wx-border)] bg-[var(--wx-input-bg)] px-3',
          'transition-colors focus-within:border-[#07c160]'
        ].join(' ')}
      >
        <input
          {...inputProps}
          className={[
            'h-full w-full bg-transparent text-sm text-[var(--wx-text)]',
            'outline-none placeholder:text-[var(--wx-text-tertiary)]',
            className ?? ''
          ].join(' ')}
        />
        {rightSlot}
      </div>
    </label>
  )
}
