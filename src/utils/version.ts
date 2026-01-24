import * as core from '@actions/core'
import { HttpClient } from '@actions/http-client'

const GITHUB_API_URL = 'https://api.github.com'
const OWNER = 'meigma'
const REPO = 'blob-cli'

interface GitHubRelease {
  tag_name: string
  draft: boolean
  prerelease: boolean
}

/**
 * Resolve 'latest' to an actual version number, or validate the provided version
 */
export async function resolveVersion(
  version: string,
  githubToken?: string
): Promise<string> {
  if (version === 'latest') {
    return await getLatestVersion(githubToken)
  }

  // Ensure version has 'v' prefix for consistency
  return version.startsWith('v') ? version : `v${version}`
}

/**
 * Fetch the latest release version from GitHub
 */
async function getLatestVersion(githubToken?: string): Promise<string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json'
  }

  if (githubToken) {
    headers['Authorization'] = `token ${githubToken}`
  }

  const client = new HttpClient('blob-action', [], {
    headers
  })

  const url = `${GITHUB_API_URL}/repos/${OWNER}/${REPO}/releases/latest`
  core.debug(`Fetching latest version from ${url}`)

  const response = await client.getJson<GitHubRelease>(url)

  if (response.statusCode !== 200 || !response.result) {
    throw new Error(`Failed to fetch latest release: HTTP ${response.statusCode}`)
  }

  const version = response.result.tag_name
  core.info(`Latest blob version: ${version}`)

  return version
}

/**
 * Get the download URL for a release asset
 */
export function getDownloadUrl(version: string, assetName: string): string {
  // Remove 'v' prefix if present for URL construction
  const tag = version.startsWith('v') ? version : `v${version}`
  return `https://github.com/${OWNER}/${REPO}/releases/download/${tag}/${assetName}`
}
