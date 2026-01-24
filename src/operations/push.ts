import * as core from '@actions/core'
import * as exec from '@actions/exec'

import { runInspect } from './inspect'

export interface PushOptions {
  ref: string
  path: string
  sign: boolean
  compression: string
  annotations: string[]
}

export interface PushResult {
  digest: string
}

/**
 * Push a directory to an OCI registry as a blob archive
 */
export async function runPush(options: PushOptions): Promise<PushResult> {
  const args = ['push']

  // Add optional flags
  if (options.sign) {
    args.push('--sign')
  }

  if (options.compression && options.compression !== 'zstd') {
    args.push('--compression', options.compression)
  }

  for (const annotation of options.annotations) {
    if (annotation.trim()) {
      args.push('--annotation', annotation.trim())
    }
  }

  // Add ref and path
  args.push(options.ref, options.path)

  core.info(`Pushing ${options.path} to ${options.ref}`)
  core.debug(`blob ${args.join(' ')}`)

  const exitCode = await exec.exec('blob', args)

  if (exitCode !== 0) {
    throw new Error(`blob push failed with exit code ${exitCode}`)
  }

  // Get the digest by inspecting the pushed image
  const inspectResult = await runInspect({ ref: options.ref })

  core.setOutput('digest', inspectResult.digest)
  core.setOutput('file-count', inspectResult.fileCount.toString())
  core.setOutput('total-size', inspectResult.totalSize.toString())

  core.info(`Successfully pushed to ${options.ref}`)
  core.info(`Digest: ${inspectResult.digest}`)

  return { digest: inspectResult.digest }
}
