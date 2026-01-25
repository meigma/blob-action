import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

import { writeConfig } from '../../src/utils/config'

// Mock @actions/core
vi.mock('@actions/core', () => ({
  info: vi.fn()
}))

describe('config utils', () => {
  describe('writeConfig', () => {
    let tempDir: string
    const originalEnv = process.env

    beforeEach(() => {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'config-test-'))
      process.env = { ...originalEnv }
    })

    afterEach(() => {
      fs.rmSync(tempDir, { recursive: true, force: true })
      process.env = originalEnv
    })

    it('writes config to XDG_CONFIG_HOME when set', async () => {
      process.env.XDG_CONFIG_HOME = tempDir

      const configContent = 'cache:\n  enabled: true\n'
      await writeConfig(configContent)

      const configPath = path.join(tempDir, 'blob', 'config.yaml')
      expect(fs.existsSync(configPath)).toBe(true)
      expect(fs.readFileSync(configPath, 'utf-8')).toBe(configContent)
    })

    it('creates blob directory if it does not exist', async () => {
      process.env.XDG_CONFIG_HOME = tempDir

      const configContent = 'policies:\n  - match: ".*"\n'
      await writeConfig(configContent)

      const blobDir = path.join(tempDir, 'blob')
      expect(fs.existsSync(blobDir)).toBe(true)
    })

    it('sets restrictive permissions on config file', async () => {
      process.env.XDG_CONFIG_HOME = tempDir

      await writeConfig('test: value\n')

      const configPath = path.join(tempDir, 'blob', 'config.yaml')
      const stats = fs.statSync(configPath)
      // Check that only owner has read/write (0o600 = 384)
      expect(stats.mode & 0o777).toBe(0o600)
    })

    it('overwrites existing config file', async () => {
      process.env.XDG_CONFIG_HOME = tempDir

      // Create initial config
      await writeConfig('old: config\n')

      // Overwrite with new config
      const newContent = 'new: config\n'
      await writeConfig(newContent)

      const configPath = path.join(tempDir, 'blob', 'config.yaml')
      expect(fs.readFileSync(configPath, 'utf-8')).toBe(newContent)
    })

    it('corrects permissions on existing file with broad permissions', async () => {
      process.env.XDG_CONFIG_HOME = tempDir

      // Create directory and file with broad permissions
      const blobDir = path.join(tempDir, 'blob')
      const configPath = path.join(blobDir, 'config.yaml')
      fs.mkdirSync(blobDir, { recursive: true })
      fs.writeFileSync(configPath, 'old: content\n', { mode: 0o644 })

      // Verify file has broad permissions
      const statsBefore = fs.statSync(configPath)
      expect(statsBefore.mode & 0o777).toBe(0o644)

      // Write new config
      await writeConfig('new: content\n')

      // Verify permissions are now restricted
      const statsAfter = fs.statSync(configPath)
      expect(statsAfter.mode & 0o777).toBe(0o600)
    })
  })
})
