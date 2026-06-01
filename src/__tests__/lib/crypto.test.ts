import { describe, it, expect } from 'vitest'
import { encrypt, decrypt, maskKey, validateKeyFormat } from '@/lib/crypto'

describe('crypto', () => {
  describe('encrypt / decrypt', () => {
    it('should encrypt and decrypt correctly', () => {
      const original = 'sk-test-api-key-12345'
      const encrypted = encrypt(original)
      expect(encrypted).not.toBe(original)
      expect(decrypt(encrypted)).toBe(original)
    })

    it('should handle empty string', () => {
      expect(encrypt('')).toBe('')
      expect(decrypt('')).toBe('')
    })

    it('should handle special characters', () => {
      const original = 'sk-abc!@#$%^&*()_+-={}[]|:";\'<>?,./'
      const encrypted = encrypt(original)
      expect(decrypt(encrypted)).toBe(original)
    })

    it('should handle unicode characters', () => {
      const original = 'sk-测试中文密钥'
      const encrypted = encrypt(original)
      expect(decrypt(encrypted)).toBe(original)
    })

    it('should return empty string for invalid base64', () => {
      expect(decrypt('not-valid-base64!!!')).toBe('')
    })

    it('should produce same ciphertext for same input (XOR is deterministic)', () => {
      const a = encrypt('test-key')
      const b = encrypt('test-key')
      expect(a).toBe(b)
    })
  })

  describe('maskKey', () => {
    it('should mask key showing only last 4 chars', () => {
      expect(maskKey('sk-1234567890abcdef')).toBe('••••••••cdef')
    })

    it('should handle short keys', () => {
      expect(maskKey('abc')).toBe('••••')
    })

    it('should handle empty string', () => {
      expect(maskKey('')).toBe('••••')
    })

    it('should handle exactly 4 chars', () => {
      // 4 chars is not > 4, so returns '••••'
      expect(maskKey('abcd')).toBe('••••')
    })
  })

  describe('validateKeyFormat', () => {
    it('should validate OpenAI key format', () => {
      expect(validateKeyFormat('sk-short', 'openai')).toBe(false)
      expect(validateKeyFormat('', 'openai')).toBe(false)
      expect(validateKeyFormat('sk-this-is-a-valid-openai-api-key-format', 'openai')).toBe(true)
    })

    it('should validate Claude key format', () => {
      expect(validateKeyFormat('sk-short', 'claude')).toBe(false)
      expect(validateKeyFormat('sk-ant-this-is-a-valid-claude-api-key', 'claude')).toBe(true)
    })

    it('should validate generic keys', () => {
      expect(validateKeyFormat('short', 'other')).toBe(false)
      expect(validateKeyFormat('a-reasonably-long-key', 'other')).toBe(true)
    })
  })
})
