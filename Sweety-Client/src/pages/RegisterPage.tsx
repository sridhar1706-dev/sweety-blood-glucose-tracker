import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { authApi } from '../api/auth'
import { getApiErrorMessage } from '../api/client'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { useAuth } from '../hooks/useAuth'
import { registerSchema, type RegisterFormValues } from '../validation/auth'

export function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterFormValues>({ resolver: zodResolver(registerSchema), defaultValues: { name: '', email: '', password: '', confirmPassword: '' } })

  const submit = handleSubmit(async ({ confirmPassword: _confirmPassword, ...values }) => {
    try {
      await authApi.register(values)
      await login({ email: values.email, password: values.password })
      toast.success('Your account is ready')
      navigate('/', { replace: true })
    } catch (error) { toast.error(getApiErrorMessage(error)) }
  })

  return <div>
    <p className="text-sm font-bold text-forest-700">Start your routine</p>
    <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Create your account</h2>
    <p className="mt-3 text-sm leading-6 text-slate-500">A focused space for your personal readings and reports.</p>
    <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
      <FormField id="name" label="Full name" autoComplete="name" placeholder="Your name" error={errors.name?.message} {...register('name')} />
      <FormField id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
      <FormField id="password" label="Password" type="password" autoComplete="new-password" placeholder="At least 8 characters" error={errors.password?.message} {...register('password')} />
      <FormField id="confirmPassword" label="Confirm password" type="password" autoComplete="new-password" placeholder="Repeat your password" error={errors.confirmPassword?.message} {...register('confirmPassword')} />
      <Button type="submit" className="mt-2 w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating account…' : 'Create account'} {!isSubmitting && <ArrowRight className="size-4" />}</Button>
    </form>
    <p className="mt-7 text-center text-sm text-slate-500">Already have an account? <Link to="/login" className="font-bold text-forest-700 hover:text-forest-900">Sign in</Link></p>
  </div>
}
