import { type FormEvent, type JSX, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'
import AuthLayout from '../components/AuthLayout'
import FormField from '../components/FormField'
import { isValidPhone, isValidSmsCode, validateNickname, validatePassword } from '../lib/validators'
import { useAuthStore } from '../stores/auth'

function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : '操作失败，请稍后再试'
}

export default function Register(): JSX.Element {
  const navigate = useNavigate()
  const register = useAuthStore((state) => state.register)
  const sendSmsCode = useAuthStore((state) => state.sendSmsCode)

  const [nickname, setNickname] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [agreed, setAgreed] = useState(false)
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
      await sendSmsCode(phone, 'register')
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

    const nicknameError = validateNickname(nickname)
    if (nicknameError) {
      setError(nicknameError)
      return
    }
    if (!isValidPhone(phone)) {
      setError('请输入正确的手机号')
      return
    }
    const passwordError = validatePassword(password)
    if (passwordError) {
      setError(passwordError)
      return
    }
    if (!isValidSmsCode(code)) {
      setError('请输入 4~8 位短信验证码')
      return
    }
    if (!agreed) {
      setError('请先阅读并同意用户协议和隐私政策')
      return
    }

    setLoading(true)
    try {
      await register({ phone, password, nickname: nickname.trim(), code })
      navigate('/', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="注册" subtitle="注册成功后自动登录">
      <form onSubmit={handleSubmit} noValidate>
        <div className="space-y-4">
          <FormField
            label="昵称"
            maxLength={20}
            placeholder="请输入昵称（最多 20 个字符）"
            value={nickname}
            onChange={(event) => setNickname(event.target.value)}
          />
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
          <FormField
            label="密码"
            type="password"
            autoComplete="new-password"
            placeholder="8~16 位，字母/数字/符号至少两类"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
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
        </div>

        <label
          className={[
            'mt-4 flex items-start gap-2 text-xs leading-5',
            'text-[var(--wx-text-secondary)]'
          ].join(' ')}
        >
          <input
            type="checkbox"
            checked={agreed}
            onChange={(event) => setAgreed(event.target.checked)}
            className="mt-1 accent-[#07c160]"
          />
          <span>
            我已阅读并同意 <span className="text-[#07c160]">《用户协议》</span> 和{' '}
            <span className="text-[#07c160]">《隐私政策》</span>
          </span>
        </label>

        {error && <p className="mt-3 text-xs text-[var(--wx-danger)]">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className={[
            'mt-5 h-10 w-full rounded-md bg-[#07c160] text-sm font-medium',
            'text-white transition-colors hover:bg-[#06ad56]',
            'disabled:cursor-not-allowed disabled:opacity-60'
          ].join(' ')}
        >
          {loading ? '注册中…' : '注册并登录'}
        </button>
      </form>

      <p className="mt-5 text-center text-xs text-[var(--wx-text-secondary)]">
        已有账号？
        <Link to="/login" className="text-[#07c160] hover:underline">
          返回登录
        </Link>
      </p>
    </AuthLayout>
  )
}
