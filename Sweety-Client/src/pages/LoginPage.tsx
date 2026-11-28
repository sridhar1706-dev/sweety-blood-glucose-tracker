import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { getApiErrorMessage } from '../api/client'
import { Button } from '../components/ui/Button'
import { FormField } from '../components/ui/FormField'
import { useAuth } from '../hooks/useAuth'
import { loginSchema, type LoginFormValues } from '../validation/auth'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } })

  const submit = handleSubmit(async (values) => {
    try {
      await login(values)
      toast.success('Welcome back')
      const destination = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/'
      navigate(destination, { replace: true })
    } catch (error) { toast.error(getApiErrorMessage(error)) }
  })

  return <div>
    <p className="text-sm font-bold text-forest-700">Welcome back</p>
    <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Sign in to Sweety</h2>
    <p className="mt-3 text-sm leading-6 text-slate-500">Continue your private blood glucose tracking routine.</p>
    <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
      <FormField id="email" label="Email address" type="email" autoComplete="email" placeholder="you@example.com" error={errors.email?.message} {...register('email')} />
      <FormField id="password" label="Password" type="password" autoComplete="current-password" placeholder="Enter your password" error={errors.password?.message} {...register('password')} />
      <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'} {!isSubmitting && <ArrowRight className="size-4" />}</Button>
    </form>
    <p className="mt-7 text-center text-sm text-slate-500">New to Sweety? <Link to="/register" className="font-bold text-forest-700 hover:text-forest-900">Create an account</Link></p>
  </div>
}
