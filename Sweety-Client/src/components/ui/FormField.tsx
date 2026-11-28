import { Eye, EyeOff } from 'lucide-react'
import { forwardRef, useState, type InputHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

export const FormField = forwardRef<HTMLInputElement, FormFieldProps>(
  ({ label, error, id, className, type = 'text', ...props }, ref) => {
    const [showPassword, setShowPassword] = useState(false)
    const isPassword = type === 'password'
    const inputType = isPassword && showPassword ? 'text' : type

    return (
      <label htmlFor={id} className="block text-sm font-semibold text-slate-700">
        {label}
        <span className="relative mt-2 block">
          <input
            ref={ref}
            id={id}
            type={inputType}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className={cn(
              'min-h-12 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-forest-500 focus:ring-4 focus:ring-forest-100',
              isPassword && 'pr-12',
              error ? 'border-rose-400' : 'border-slate-200',
              className,
            )}
            {...props}
          />
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute inset-y-0 right-1 grid w-10 place-items-center rounded-lg text-slate-500 hover:text-forest-800 focus-visible:outline-2 focus-visible:outline-forest-700"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          )}
        </span>
        {error && (
          <span id={`${id}-error`} className="mt-1.5 block text-xs font-medium text-rose-600">
            {error}
          </span>
        )}
      </label>
    )
  },
)

FormField.displayName = 'FormField'
