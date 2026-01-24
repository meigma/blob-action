import { describe, it, expect, vi } from 'vitest'

import { resolveVersion, getDownloadUrl } from '../../src/utils/version'

// Mock @actions/http-client
vi.mock('@actions/http-client', () => {
  return {
    HttpClient: vi.fn().mockImplementation(() => ({
      getJson: vi.fn().mockResolvedValue({
        statusCode: 200,
        result: {
          tag_name: 'v1.5.0',
          draft: false,
          prerelease: false
        }
      })
    }))
  }
})

// Mock @actions/core to suppress logs in tests
vi.mock('@actions/core', () => ({
  debug: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
  error: vi.fn()
}))

describe('version utils', () => {
  describe('resolveVersion', () => {
    it('returns latest version when input is "latest"', async () => {
      const version = await resolveVersion('latest')
      expect(version).toBe('v1.5.0')
    })

    it('adds v prefix if missing', async () => {
      const version = await resolveVersion('1.2.3')
      expect(version).toBe('v1.2.3')
    })

    it('keeps v prefix if present', async () => {
      const version = await resolveVersion('v1.2.3')
      expect(version).toBe('v1.2.3')
    })
  })

  describe('getDownloadUrl', () => {
    it('generates correct URL with v prefix', () => {
      const url = getDownloadUrl('v1.2.3', 'blob_1.2.3_linux_amd64.tar.gz')

      expect(url).toBe(
        'https://github.com/meigma/blob-cli/releases/download/v1.2.3/blob_1.2.3_linux_amd64.tar.gz'
      )
    })

    it('adds v prefix if missing', () => {
      const url = getDownloadUrl('1.2.3', 'blob_1.2.3_linux_amd64.tar.gz')

      expect(url).toBe(
        'https://github.com/meigma/blob-cli/releases/download/v1.2.3/blob_1.2.3_linux_amd64.tar.gz'
      )
    })

    it('generates correct URL for checksums.txt', () => {
      const url = getDownloadUrl('v1.0.0', 'checksums.txt')

      expect(url).toBe(
        'https://github.com/meigma/blob-cli/releases/download/v1.0.0/checksums.txt'
      )
    })
  })
})
