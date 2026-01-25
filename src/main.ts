import * as core from '@actions/core'

import { installBlobCLI } from './installer'
import { runPush } from './operations/push'
import { runPull } from './operations/pull'
import { runVerify } from './operations/verify'
import { runInspectWithOutputs } from './operations/inspect'
import { writeConfig } from './utils/config'

type ActionType = 'push' | 'pull' | 'verify' | 'inspect' | 'install-only'

function parseMultiline(input: string): string[] {
  if (!input) {
    return []
  }

  return input
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

function parseAnnotations(input: string): string[] {
  const lines = parseMultiline(input)
  const valid: string[] = []

  for (const line of lines) {
    if (line.includes('=')) {
      valid.push(line)
    } else {
      core.warning(`Ignoring malformed annotation (missing '='): ${line}`)
    }
  }

  return valid
}

export async function run(): Promise<void> {
  try {
    // Get inputs
    const githubToken = core.getInput('github-token')
    const versionInput = core.getInput('version') || 'latest'
    const verifyChecksum = core.getBooleanInput('verify-checksum')
    const action = (core.getInput('action') || 'install-only') as ActionType
    const ref = core.getInput('ref')
    const path = core.getInput('path') || '.'
    const sign = core.getBooleanInput('sign')
    const compression = core.getInput('compression') || 'zstd'
    const annotationsInput = core.getInput('annotations')
    const policyInput = core.getInput('policy')
    const policyRego = core.getInput('policy-rego')
    const noDefaultPolicy = core.getBooleanInput('no-default-policy')
    const skipCache = core.getBooleanInput('skip-cache')
    const configInput = core.getInput('config', { trimWhitespace: false })

    // Parse policy files (supports multiple)
    const policyFiles = parseMultiline(policyInput)

    // Validate required inputs for specific actions
    if (action !== 'install-only' && !ref) {
      throw new Error(`Input 'ref' is required for action '${action}'`)
    }

    // Install blob CLI
    core.startGroup('Installing blob CLI')
    const { version } = await installBlobCLI(versionInput, verifyChecksum, githubToken)
    core.setOutput('version', version)
    core.endGroup()

    // Write config file if provided
    if (configInput) {
      core.startGroup('Writing config file')
      await writeConfig(configInput)
      core.endGroup()
    }

    // Execute requested operation
    switch (action) {
      case 'push':
        core.startGroup('Pushing archive')
        await runPush({
          ref,
          path,
          sign,
          compression,
          annotations: parseAnnotations(annotationsInput)
        })
        core.endGroup()
        break

      case 'pull':
        core.startGroup('Pulling archive')
        await runPull({
          ref,
          path,
          policyFiles,
          policyRego,
          noDefaultPolicy,
          skipCache
        })
        core.endGroup()
        break

      case 'verify':
        core.startGroup('Verifying archive')
        await runVerify({
          ref,
          policyFiles,
          policyRego,
          noDefaultPolicy,
          skipCache
        })
        core.endGroup()
        break

      case 'inspect':
        core.startGroup('Inspecting archive')
        await runInspectWithOutputs({
          ref,
          skipCache
        })
        core.endGroup()
        break

      case 'install-only':
        core.info('blob CLI installed successfully')
        break

      default:
        throw new Error(`Unknown action: ${action}`)
    }
  } catch (error) {
    if (error instanceof Error) {
      core.setFailed(error.message)
    } else {
      core.setFailed(String(error))
    }
  }
}
