import * as core from '@actions/core'
import * as exec from '@actions/exec'

export interface VerifyOptions {
  ref: string
  policyFiles: string[]
  policyRego?: string
  noDefaultPolicy: boolean
  skipCache: boolean
}

/**
 * Verify a blob archive signature and/or policy
 */
export async function runVerify(options: VerifyOptions): Promise<void> {
  const args = ['verify']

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

  // Add ref
  args.push(options.ref)

  core.info(`Verifying ${options.ref}`)
  core.debug(`blob ${args.join(' ')}`)

  // exec.exec throws on non-zero exit codes with descriptive error
  await exec.exec('blob', args)

  core.info(`Successfully verified ${options.ref}`)
}
