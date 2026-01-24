import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'

import { calculateSha256, parseChecksums, verifyChecksum } from '../../src/utils/checksum'

describe('checksum utils', () => {
  describe('parseChecksums', () => {
    it('parses checksums.txt format correctly', () => {
      const content = `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  blob_1.0.0_linux_amd64.tar.gz
a948904f2f0f479b8f8564cbf12dac6b3d0d8b2c  blob_1.0.0_darwin_arm64.tar.gz`

      const checksums = parseChecksums(content)

      expect(checksums.get('blob_1.0.0_linux_amd64.tar.gz')).toBe(
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      )
    })

    it('handles empty lines and comments', () => {
      const content = `# This is a comment
e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  file1.tar.gz

# Another comment
abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890  file2.tar.gz
`

      const checksums = parseChecksums(content)

      expect(checksums.size).toBe(2)
      expect(checksums.get('file1.tar.gz')).toBe(
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      )
      expect(checksums.get('file2.tar.gz')).toBe(
        'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
      )
    })

    it('handles empty input', () => {
      const checksums = parseChecksums('')
      expect(checksums.size).toBe(0)
    })

    it('handles filenames with spaces', () => {
      const content =
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  file with spaces.tar.gz'

      const checksums = parseChecksums(content)

      expect(checksums.get('file with spaces.tar.gz')).toBe(
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      )
    })
  })

  describe('calculateSha256', () => {
    let tempDir: string
    let tempFile: string

    beforeEach(() => {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'checksum-test-'))
      tempFile = path.join(tempDir, 'test.txt')
    })

    afterEach(() => {
      fs.rmSync(tempDir, { recursive: true, force: true })
    })

    it('calculates correct sha256 for empty file', async () => {
      fs.writeFileSync(tempFile, '')

      const hash = await calculateSha256(tempFile)

      // SHA256 of empty string
      expect(hash).toBe(
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      )
    })

    it('calculates correct sha256 for file with content', async () => {
      fs.writeFileSync(tempFile, 'hello world\n')

      const hash = await calculateSha256(tempFile)

      // SHA256 of "hello world\n"
      expect(hash).toBe(
        'a948904f2f0f479b8f8197694b30184b0d2ed1c1cd2a1ec0fb85d299a192a447'
      )
    })
  })

  describe('verifyChecksum', () => {
    let tempDir: string
    let tempFile: string

    beforeEach(() => {
      tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'checksum-test-'))
      tempFile = path.join(tempDir, 'test.txt')
    })

    afterEach(() => {
      fs.rmSync(tempDir, { recursive: true, force: true })
    })

    it('returns true for matching checksum', async () => {
      fs.writeFileSync(tempFile, '')

      const result = await verifyChecksum(
        tempFile,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      )

      expect(result).toBe(true)
    })

    it('returns false for mismatching checksum', async () => {
      fs.writeFileSync(tempFile, 'some content')

      const result = await verifyChecksum(
        tempFile,
        'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
      )

      expect(result).toBe(false)
    })

    it('handles uppercase checksums', async () => {
      fs.writeFileSync(tempFile, '')

      const result = await verifyChecksum(
        tempFile,
        'E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855'
      )

      expect(result).toBe(true)
    })
  })
})
