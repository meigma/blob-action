import * as core from '@actions/core'
import * as exec from '@actions/exec'

export interface InspectOptions {
  ref: string
  skipCache?: boolean
}

export interface InspectResult {
  digest: string
  fileCount: number
  totalSize: number
}

interface InspectOutput {
  digest?: string
  files?: number
  size?: {
    compressed?: number
    uncompressed?: number
  }
}

/**
 * Inspect a blob archive and return metadata
 */
export async function runInspect(options: InspectOptions): Promise<InspectResult> {
  const args = ['inspect', '--output', 'json']

  // Add skip-cache flag
  if (options.skipCache) {
    args.push('--skip-cache')
  }

  args.push(options.ref)

  core.info(`Inspecting ${options.ref}`)
  core.debug(`blob ${args.join(' ')}`)

  let stdout = ''
  let stderr = ''

  const exitCode = await exec.exec('blob', args, {
    silent: true,
    ignoreReturnCode: true,
    listeners: {
      stdout: (data: Buffer) => {
        stdout += data.toString()
      },
      stderr: (data: Buffer) => {
        stderr += data.toString()
      }
    }
  })

  if (exitCode !== 0) {
    if (stderr) {
      core.error(stderr)
    }
    throw new Error(`blob inspect failed with exit code ${exitCode}`)
  }

  // Parse the JSON output
  let output: InspectOutput
  try {
    output = JSON.parse(stdout)
  } catch (error) {
    core.debug(`Raw output: ${stdout}`)
    throw new Error(`Failed to parse inspect output: ${error}`)
  }

  // Extract relevant fields
  const digest = output.digest || ''
  const fileCount = output.files || 0
  const totalSize = output.size?.uncompressed || output.size?.compressed || 0

  const result: InspectResult = {
    digest,
    fileCount,
    totalSize
  }

  core.debug(`Inspect result: ${JSON.stringify(result)}`)

  return result
}

/**
 * Run inspect and set outputs
 */
export async function runInspectWithOutputs(options: InspectOptions): Promise<void> {
  const result = await runInspect(options)

  core.setOutput('digest', result.digest)
  core.setOutput('file-count', result.fileCount.toString())
  core.setOutput('total-size', result.totalSize.toString())

  core.info(`Digest: ${result.digest}`)
  core.info(`Files: ${result.fileCount}`)
  core.info(`Size: ${result.totalSize} bytes`)
}
