import * as core from '@actions/core'
import * as exec from '@actions/exec'
import * as io from '@actions/io'
import * as fs from 'fs'
import * as crypto from 'crypto'

/**
 * Calculate SHA256 checksum of a file
 */
export async function calculateSha256(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(filePath)

    stream.on('data', (data) => hash.update(data))
    stream.on('end', () => resolve(hash.digest('hex')))
    stream.on('error', reject)
  })
}

/**
 * Parse checksums.txt and return a map of filename -> checksum
 */
export function parseChecksums(content: string): Map<string, string> {
  const checksums = new Map<string, string>()

  for (const line of content.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      continue
    }

    // Format: <checksum>  <filename> (two spaces between)
    const match = trimmed.match(/^([a-f0-9]{64})\s+(.+)$/)
    if (match) {
      checksums.set(match[2], match[1])
    }
  }

  return checksums
}

/**
 * Verify a file against expected checksum
 */
export async function verifyChecksum(
  filePath: string,
  expectedChecksum: string
): Promise<boolean> {
  const actualChecksum = await calculateSha256(filePath)
  const match = actualChecksum.toLowerCase() === expectedChecksum.toLowerCase()

  if (!match) {
    core.error(`Checksum mismatch for ${filePath}`)
    core.error(`  Expected: ${expectedChecksum}`)
    core.error(`  Actual:   ${actualChecksum}`)
  }

  return match
}

/**
 * Verify checksums.txt signature using Cosign
 */
export async function verifyCosignSignature(
  checksumsPath: string,
  bundlePath: string
): Promise<boolean> {
  try {
    // Check if cosign is available
    const cosignPath = await io.which('cosign', false)
    if (!cosignPath) {
      core.warning('Cosign not found in PATH, skipping signature verification')
      return true
    }

    core.info('Verifying checksums.txt signature with Cosign...')

    const result = await exec.exec(
      'cosign',
      [
        'verify-blob',
        '--bundle',
        bundlePath,
        '--certificate-identity-regexp',
        'https://github.com/meigma/blob-cli/.*',
        '--certificate-oidc-issuer',
        'https://token.actions.githubusercontent.com',
        checksumsPath
      ],
      {
        ignoreReturnCode: true
      }
    )

    if (result !== 0) {
      core.error('Cosign signature verification failed')
      return false
    }

    core.info('Cosign signature verification successful')
    return true
  } catch (error) {
    core.warning(`Cosign verification error: ${error}`)
    return false
  }
}
