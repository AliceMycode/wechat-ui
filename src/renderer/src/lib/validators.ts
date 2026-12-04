export function isValidPhone(phone: string): boolean {
  return /^1[3-9]\d{9}$/.test(phone)
}

export function isValidSmsCode(code: string): boolean {
  return /^\d{4,8}$/.test(code)
}

export function validatePassword(password: string): string | null {
  if (password.length < 8 || password.length > 16) {
    return '密码长度需为 8~16 位'
  }
  if (!/^[!-~]+$/.test(password)) {
    return '密码只能包含 ASCII 可打印字符（不含空格）'
  }
  const kinds = [/[A-Za-z]/, /\d/, /[^A-Za-z0-9]/].filter((pattern) =>
    pattern.test(password)).length
  if (kinds < 2) {
    return '密码需包含字母、数字、符号中的至少两种'
  }
  return null
}

export function validateNickname(nickname: string): string | null {
  const value = nickname.trim()
  if (!value) {
    return '请输入昵称'
  }
  if (value.length > 20) {
    return '昵称不能超过 20 个字符'
  }
  return null
}
