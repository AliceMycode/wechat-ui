import { type FormEvent, type JSX, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import AuthLayout from '../components/AuthLayout'
import FormField from '../components/FormField'
import { isValidPhone, isValidSmsCode } from '../lib/validators'
import { useAuthStore } from '../stores/auth'

type LoginTab = 'password' | 'sms'

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : '操作失败，请稍后再试'
}

export default function Login(): JSX.Element {
  const navigate = useNavigate()
  const loginByPassword = useAuthStore((state) => state.loginByPassword)
  const loginBySms = useAuthStore((state) => state.loginBySms)
  const sendSmsCode = useAuthStore((state) => state.sendSmsCode)

  const [tab, setTab] = useState<LoginTab>('password')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    if (countdown <= 0) {
      return undefined
    }
    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  async function handleSendCode(): Promise<void> {
    setError('')
    if (!isValidPhone(phone)) {
      setError('请输入正确的手机号')
      return
    }
    setSending(true)
    try {
      await sendSmsCode(phone, 'login')
      setCountdown(60)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSending(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    setError('')
    if (!isValidPhone(phone)) {
      setError('请输入正确的手机号')
      return
    }
    if (tab === 'password' && !password) {
      setError('请输入密码')
      return
    }
    if (tab === 'sms' && !isValidSmsCode(code)) {
      setError('请输入 4~8 位短信验证码')
      return
    }
    setLoading(true)
    try {
      if (tab === 'password') {
        await loginByPassword(phone, password)
      } else {
        await loginBySms(phone, code)
      }
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="登录" subtitle="使用手机号登录你的微信账号">
      <div className="mb-6 flex gap-6 border-b border-[var(--wx-border)]">
        {(['password', 'sms'] as const).map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => {
              setTab(item)
              setError('')
            }}
            className={[
              '-mb-px border-b-2 pb-2 text-sm transition-colors',
              tab === item
                ? 'border-[#07c160] font-medium text-[var(--wx-text)]'
                : 'border-transparent text-[var(--wx-text-secondary)] hover:text-[var(--wx-text)]'
            ].join(' ')}
          >
            {item === 'password' ? '密码登录' : '短信登录'}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-4">
          <FormField
            label="手机号"
            type="tel"
            inputMode="numeric"
            maxLength={11}
            autoComplete="tel"
            placeholder="请输入手机号"
            value={phone}
            onChange={(event) => setPhone(event.target.value.replace(/\D/g, ''))}
          />
          {tab === 'password' ? (
            <FormField
              label="密码"
              type="password"
              autoComplete="current-password"
              placeholder="请输入密码"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          ) : (
            <FormField
              label="验证码"
              inputMode="numeric"
              maxLength={8}
              autoComplete="one-time-code"
              placeholder="请输入短信验证码"
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
              rightSlot={
                <button
                  type="button"
                  disabled={countdown > 0 || sending}
                  onClick={() => void handleSendCode()}
                  className={[
                    'shrink-0 text-xs text-[#07c160] disabled:cursor-not-allowed',
                    'disabled:text-[var(--wx-text-tertiary)]'
                  ].join(' ')}
                >
                  {countdown > 0 ? `${countdown}s 后重发` : sending ? '发送中…' : '获取验证码'}
                </button>
              }
            />
          )}
        </div>

        {error && <p className="mt-3 text-xs text-[var(--wx-danger)]">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className={[
            'mt-6 h-10 w-full rounded-md bg-[#07c160] text-sm font-medium',
            'text-white transition-colors hover:bg-[#06ad56]',
            'disabled:cursor-not-allowed disabled:opacity-60'
          ].join(' ')}
        >
          {loading ? '登录中…' : '登录'}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[var(--wx-text-secondary)]">
        还没有账号？
        <Link to="/register" className="text-[#07c160] hover:underline">
          立即注册
        </Link>
      </p>
    </AuthLayout>
  )
}
