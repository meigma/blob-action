import * as core from '@actions/core'
import * as exec from '@actions/exec'

export interface PullOptions {
  ref: string
  path: string
  policyFiles: string[]
  policyRego?: string
  noDefaultPolicy: boolean
  skipCache: boolean
}

/**
 * Pull a blob archive from an OCI registry
 */
export async function runPull(options: PullOptions): Promise<void> {
  const args = ['pull']

  // Add policy files
  for (const policyFile of options.policyFiles) {
    if (policyFile.trim()) {
      args.push('--policy', policyFile.trim())
    }
  }

  // Add Rego policy
  if (options.policyRego) {
    args.push('--policy-rego', options.policyRego)
  }

  // Add no-default-policy flag
  if (options.noDefaultPolicy) {
    args.push('--no-default-policy')
  }

  // Add skip-cache flag
  if (options.skipCache) {
    args.push('--skip-cache')
  }

  // Add ref and optional path
  args.push(options.ref)

  if (options.path && options.path !== '.') {
    args.push(options.path)
  }

  core.info(`Pulling ${options.ref} to ${options.path}`)
  core.debug(`blob ${args.join(' ')}`)

  // exec.exec throws on non-zero exit codes with descriptive error
  await exec.exec('blob', args)

  core.info(`Successfully pulled ${options.ref}`)
}
