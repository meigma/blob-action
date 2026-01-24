import * as core from '@actions/core'
import * as exec from '@actions/exec'

export interface PullOptions {
  ref: string
  path: string
  policyFiles: string[]
  policyRego?: string
  noDefaultPolicy: boolean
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

  // Add ref and optional path
  args.push(options.ref)

  if (options.path && options.path !== '.') {
    args.push(options.path)
  }

  core.info(`Pulling ${options.ref} to ${options.path}`)
  core.debug(`blob ${args.join(' ')}`)

  const exitCode = await exec.exec('blob', args)

  if (exitCode !== 0) {
    throw new Error(`blob pull failed with exit code ${exitCode}`)
  }

  core.info(`Successfully pulled ${options.ref}`)
}
