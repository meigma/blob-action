import * as os from 'os'

export interface PlatformInfo {
  os: string
  arch: string
  extension: string
}

/**
 * Maps Node.js platform/arch to GoReleaser naming conventions
 */
export function getPlatformInfo(): PlatformInfo {
  const platform = os.platform()
  const arch = os.arch()

  let osName: string
  let extension: string

  switch (platform) {
    case 'linux':
      osName = 'linux'
      extension = 'tar.gz'
      break
    case 'darwin':
      osName = 'darwin'
      extension = 'tar.gz'
      break
    case 'win32':
      osName = 'windows'
      extension = 'zip'
      break
    default:
      throw new Error(`Unsupported platform: ${platform}`)
  }

  let archName: string
  switch (arch) {
    case 'x64':
      archName = 'amd64'
      break
    case 'arm64':
      archName = 'arm64'
      break
    default:
      throw new Error(`Unsupported architecture: ${arch}`)
  }

  return {
    os: osName,
    arch: archName,
    extension
  }
}

/**
 * Generate the asset filename for a given version
 */
export function getAssetName(version: string): string {
  const platform = getPlatformInfo()
  // Version may or may not have 'v' prefix, normalize without it for asset name
  const cleanVersion = version.replace(/^v/, '')
  return `blob_${cleanVersion}_${platform.os}_${platform.arch}.${platform.extension}`
}

/**
 * Get the binary name for the current platform
 */
export function getBinaryName(): string {
  return os.platform() === 'win32' ? 'blob.exe' : 'blob'
}
