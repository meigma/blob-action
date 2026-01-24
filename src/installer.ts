import * as core from '@actions/core'
import * as tc from '@actions/tool-cache'
import * as path from 'path'
import * as fs from 'fs'

import { getAssetName, getBinaryName, getPlatformInfo } from './utils/platform'
import { resolveVersion, getDownloadUrl } from './utils/version'
import { parseChecksums, verifyChecksum, verifyCosignSignature } from './utils/checksum'

const TOOL_NAME = 'blob'

export interface InstallResult {
  version: string
  binaryPath: string
}

/**
 * Install the blob CLI, using cache if available
 */
export async function installBlobCLI(
  versionInput: string,
  verifyChecksumEnabled: boolean,
  githubToken?: string
): Promise<InstallResult> {
  // Resolve version (handle 'latest')
  const version = await resolveVersion(versionInput, githubToken)
  core.info(`Installing blob CLI version ${version}`)

  // Check cache first
  const cachedPath = tc.find(TOOL_NAME, version.replace(/^v/, ''))
  if (cachedPath) {
    core.info(`Found cached blob CLI at ${cachedPath}`)
    const binaryPath = await addToPath(cachedPath)
    return { version, binaryPath }
  }

  // Download and install
  const installPath = await downloadAndInstall(version, verifyChecksumEnabled)

  // Cache the installation
  const cachedDir = await tc.cacheDir(installPath, TOOL_NAME, version.replace(/^v/, ''))
  core.info(`Cached blob CLI at ${cachedDir}`)

  const binaryPath = await addToPath(cachedDir)
  return { version, binaryPath }
}

/**
 * Download and install the blob CLI
 */
async function downloadAndInstall(
  version: string,
  verifyChecksumEnabled: boolean
): Promise<string> {
  const assetName = getAssetName(version)
  const downloadUrl = getDownloadUrl(version, assetName)

  core.info(`Downloading blob CLI from ${downloadUrl}`)

  // Download the archive
  const archivePath = await tc.downloadTool(downloadUrl)

  // Verify checksum if enabled
  if (verifyChecksumEnabled) {
    await verifyDownload(version, archivePath, assetName)
  }

  // Extract the archive
  const platform = getPlatformInfo()
  let extractedPath: string

  if (platform.extension === 'zip') {
    extractedPath = await tc.extractZip(archivePath)
  } else {
    extractedPath = await tc.extractTar(archivePath)
  }

  core.debug(`Extracted to ${extractedPath}`)

  // Find the binary in the extracted directory
  const binaryName = getBinaryName()
  const binaryPath = path.join(extractedPath, binaryName)

  if (!fs.existsSync(binaryPath)) {
    throw new Error(`Binary not found at ${binaryPath}`)
  }

  // Make binary executable on Unix systems
  if (platform.os !== 'windows') {
    fs.chmodSync(binaryPath, 0o755)
  }

  return extractedPath
}

/**
 * Verify the download using checksums
 */
async function verifyDownload(
  version: string,
  archivePath: string,
  assetName: string
): Promise<void> {
  core.info('Verifying download checksums...')

  // Download checksums.txt
  const checksumsUrl = getDownloadUrl(version, 'checksums.txt')
  const checksumsPath = await tc.downloadTool(checksumsUrl)

  // Try to download and verify Cosign bundle
  try {
    const bundleUrl = getDownloadUrl(version, 'checksums.txt.bundle')
    const bundlePath = await tc.downloadTool(bundleUrl)

    const signatureValid = await verifyCosignSignature(checksumsPath, bundlePath)
    if (!signatureValid) {
      throw new Error('Cosign signature verification failed')
    }
  } catch (error) {
    core.warning(`Cosign verification skipped: ${error}`)
  }

  // Parse checksums and verify
  const checksumsContent = fs.readFileSync(checksumsPath, 'utf-8')
  const checksums = parseChecksums(checksumsContent)

  const expectedChecksum = checksums.get(assetName)
  if (!expectedChecksum) {
    throw new Error(`No checksum found for ${assetName}`)
  }

  const valid = await verifyChecksum(archivePath, expectedChecksum)
  if (!valid) {
    throw new Error('Checksum verification failed')
  }

  core.info('Checksum verification successful')
}

/**
 * Add the tool directory to PATH and return the binary path
 */
async function addToPath(toolDir: string): Promise<string> {
  core.addPath(toolDir)

  const binaryName = getBinaryName()
  const binaryPath = path.join(toolDir, binaryName)

  core.info(`Added ${toolDir} to PATH`)
  core.debug(`Binary path: ${binaryPath}`)

  return binaryPath
}
