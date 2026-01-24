import { describe, it, expect, vi } from 'vitest'

// We need to mock the os module before importing the platform module
vi.mock('os', async () => {
  const actual = await vi.importActual<typeof import('os')>('os')
  return {
    ...actual,
    platform: vi.fn(() => 'linux'),
    arch: vi.fn(() => 'x64')
  }
})

import * as os from 'os'
import { getPlatformInfo, getAssetName, getBinaryName } from '../../src/utils/platform'

describe('platform utils', () => {
  describe('getPlatformInfo', () => {
    it('returns correct info for linux x64', () => {
      vi.mocked(os.platform).mockReturnValue('linux')
      vi.mocked(os.arch).mockReturnValue('x64')

      const info = getPlatformInfo()

      expect(info.os).toBe('linux')
      expect(info.arch).toBe('amd64')
      expect(info.extension).toBe('tar.gz')
    })

    it('returns correct info for linux arm64', () => {
      vi.mocked(os.platform).mockReturnValue('linux')
      vi.mocked(os.arch).mockReturnValue('arm64')

      const info = getPlatformInfo()

      expect(info.os).toBe('linux')
      expect(info.arch).toBe('arm64')
      expect(info.extension).toBe('tar.gz')
    })

    it('returns correct info for darwin x64', () => {
      vi.mocked(os.platform).mockReturnValue('darwin')
      vi.mocked(os.arch).mockReturnValue('x64')

      const info = getPlatformInfo()

      expect(info.os).toBe('darwin')
      expect(info.arch).toBe('amd64')
      expect(info.extension).toBe('tar.gz')
    })

    it('returns correct info for darwin arm64', () => {
      vi.mocked(os.platform).mockReturnValue('darwin')
      vi.mocked(os.arch).mockReturnValue('arm64')

      const info = getPlatformInfo()

      expect(info.os).toBe('darwin')
      expect(info.arch).toBe('arm64')
      expect(info.extension).toBe('tar.gz')
    })

    it('returns correct info for windows x64', () => {
      vi.mocked(os.platform).mockReturnValue('win32')
      vi.mocked(os.arch).mockReturnValue('x64')

      const info = getPlatformInfo()

      expect(info.os).toBe('windows')
      expect(info.arch).toBe('amd64')
      expect(info.extension).toBe('zip')
    })

    it('throws for unsupported platform', () => {
      vi.mocked(os.platform).mockReturnValue('freebsd' as NodeJS.Platform)
      vi.mocked(os.arch).mockReturnValue('x64')

      expect(() => getPlatformInfo()).toThrow('Unsupported platform: freebsd')
    })

    it('throws for unsupported architecture', () => {
      vi.mocked(os.platform).mockReturnValue('linux')
      vi.mocked(os.arch).mockReturnValue('ia32')

      expect(() => getPlatformInfo()).toThrow('Unsupported architecture: ia32')
    })
  })

  describe('getAssetName', () => {
    it('generates correct asset name for linux', () => {
      vi.mocked(os.platform).mockReturnValue('linux')
      vi.mocked(os.arch).mockReturnValue('x64')

      expect(getAssetName('v1.2.3')).toBe('blob_1.2.3_linux_amd64.tar.gz')
      expect(getAssetName('1.2.3')).toBe('blob_1.2.3_linux_amd64.tar.gz')
    })

    it('generates correct asset name for windows', () => {
      vi.mocked(os.platform).mockReturnValue('win32')
      vi.mocked(os.arch).mockReturnValue('x64')

      expect(getAssetName('v1.0.0')).toBe('blob_1.0.0_windows_amd64.zip')
    })

    it('generates correct asset name for darwin arm64', () => {
      vi.mocked(os.platform).mockReturnValue('darwin')
      vi.mocked(os.arch).mockReturnValue('arm64')

      expect(getAssetName('v2.0.0')).toBe('blob_2.0.0_darwin_arm64.tar.gz')
    })
  })

  describe('getBinaryName', () => {
    it('returns blob for unix platforms', () => {
      vi.mocked(os.platform).mockReturnValue('linux')
      expect(getBinaryName()).toBe('blob')

      vi.mocked(os.platform).mockReturnValue('darwin')
      expect(getBinaryName()).toBe('blob')
    })

    it('returns blob.exe for windows', () => {
      vi.mocked(os.platform).mockReturnValue('win32')
      expect(getBinaryName()).toBe('blob.exe')
    })
  })
})
