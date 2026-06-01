import { OBFUSCATION_KEY } from './constants'

/**
 * 简单混淆加密 API Key。
 * 注意：这不是真正安全的加密，仅防止明文泄露。
 * 对于浏览器扩展本地存储场景已足够。
 */
export function encrypt(plaintext: string): string {
  if (!plaintext) return ''

  const key = OBFUSCATION_KEY
  const encoder = new TextEncoder()
  const data = encoder.encode(plaintext)
  const keyBytes = encoder.encode(key)

  const result = new Uint8Array(data.length)
  for (let i = 0; i < data.length; i++) {
    result[i] = data[i] ^ keyBytes[i % keyBytes.length]
  }

  // 转为 base64
  let binary = ''
  for (const byte of result) {
    binary += String.fromCharCode(byte)
  }
  return btoa(binary)
}

/**
 * 解密 API Key
 */
export function decrypt(ciphertext: string): string {
  if (!ciphertext) return ''

  try {
    const binary = atob(ciphertext)
    const key = OBFUSCATION_KEY
    const encoder = new TextEncoder()
    const keyBytes = encoder.encode(key)

    const result = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      result[i] = binary.charCodeAt(i) ^ keyBytes[i % keyBytes.length]
    }

    return new TextDecoder().decode(result)
  } catch {
    return ''
  }
}

/**
 * 遮蔽 API Key，仅显示后 4 位
 */
export function maskKey(key: string): string {
  if (!key || key.length <= 4) {
    return '••••'
  }
  return '••••••••' + key.slice(-4)
}

/**
 * 验证 API Key 格式
 */
export function validateKeyFormat(key: string, provider: string): boolean {
  if (!key || key.trim().length === 0) return false

  if (provider === 'openai') {
    return key.startsWith('sk-') && key.length > 20
  }

  if (provider === 'claude') {
    return key.startsWith('sk-ant-') && key.length > 20
  }

  return key.length > 10
}
