import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// Mock all @actions packages before importing main
vi.mock('@actions/core', () => ({
  getInput: vi.fn(),
  getBooleanInput: vi.fn(),
  setOutput: vi.fn(),
  setFailed: vi.fn(),
  info: vi.fn(),
  debug: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  startGroup: vi.fn(),
  endGroup: vi.fn()
}))

vi.mock('../src/installer', () => ({
  installBlobCLI: vi.fn().mockResolvedValue({
    version: 'v1.0.0',
    binaryPath: '/path/to/blob'
  })
}))

vi.mock('../src/operations/push', () => ({
  runPush: vi.fn().mockResolvedValue({ digest: 'sha256:abc123' })
}))

vi.mock('../src/operations/pull', () => ({
  runPull: vi.fn().mockResolvedValue(undefined)
}))

vi.mock('../src/operations/verify', () => ({
  runVerify: vi.fn().mockResolvedValue(undefined)
}))

vi.mock('../src/operations/inspect', () => ({
  runInspect: vi.fn().mockResolvedValue({
    digest: 'sha256:abc123',
    fileCount: 10,
    totalSize: 1024
  }),
  runInspectWithOutputs: vi.fn().mockResolvedValue(undefined)
}))

import * as core from '@actions/core'
import { run } from '../src/main'
import { installBlobCLI } from '../src/installer'
import { runPush } from '../src/operations/push'
import { runPull } from '../src/operations/pull'
import { runVerify } from '../src/operations/verify'
import { runInspectWithOutputs } from '../src/operations/inspect'

describe('main', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    // Default mock values
    vi.mocked(core.getInput).mockImplementation((name: string) => {
      const inputs: Record<string, string> = {
        'github-token': 'test-token',
        version: 'latest',
        action: 'install-only',
        path: '.',
        compression: 'zstd'
      }
      return inputs[name] || ''
    })

    vi.mocked(core.getBooleanInput).mockImplementation((name: string) => {
      const inputs: Record<string, boolean> = {
        'verify-checksum': true,
        sign: false
      }
      return inputs[name] || false
    })
  })

  it('installs blob CLI for install-only action', async () => {
    await run()

    expect(installBlobCLI).toHaveBeenCalledWith('latest', true, 'test-token')
    expect(core.setOutput).toHaveBeenCalledWith('version', 'v1.0.0')
    expect(runPush).not.toHaveBeenCalled()
  })

  it('runs push operation', async () => {
    vi.mocked(core.getInput).mockImplementation((name: string) => {
      const inputs: Record<string, string> = {
        'github-token': 'test-token',
        version: 'latest',
        action: 'push',
        ref: 'ghcr.io/org/repo:latest',
        path: './dist',
        compression: 'zstd',
        annotations: 'key1=value1\nkey2=value2'
      }
      return inputs[name] || ''
    })

    await run()

    expect(runPush).toHaveBeenCalledWith({
      ref: 'ghcr.io/org/repo:latest',
      path: './dist',
      sign: false,
      compression: 'zstd',
      annotations: ['key1=value1', 'key2=value2']
    })
  })

  it('runs pull operation', async () => {
    vi.mocked(core.getInput).mockImplementation((name: string) => {
      const inputs: Record<string, string> = {
        'github-token': 'test-token',
        version: 'latest',
        action: 'pull',
        ref: 'ghcr.io/org/repo:latest',
        path: './extracted',
        policy: 'policy.yaml\npolicy2.yaml',
        'policy-rego': 'custom.rego'
      }
      return inputs[name] || ''
    })

    await run()

    expect(runPull).toHaveBeenCalledWith({
      ref: 'ghcr.io/org/repo:latest',
      path: './extracted',
      policyFiles: ['policy.yaml', 'policy2.yaml'],
      policyRego: 'custom.rego',
      noDefaultPolicy: false,
      skipCache: false
    })
  })

  it('runs verify operation', async () => {
    vi.mocked(core.getInput).mockImplementation((name: string) => {
      const inputs: Record<string, string> = {
        'github-token': 'test-token',
        version: 'latest',
        action: 'verify',
        ref: 'ghcr.io/org/repo:latest',
        policy: 'policy.yaml'
      }
      return inputs[name] || ''
    })

    await run()

    expect(runVerify).toHaveBeenCalledWith({
      ref: 'ghcr.io/org/repo:latest',
      policyFiles: ['policy.yaml'],
      policyRego: '',
      noDefaultPolicy: false,
      skipCache: false
    })
  })

  it('runs inspect operation', async () => {
    vi.mocked(core.getInput).mockImplementation((name: string) => {
      const inputs: Record<string, string> = {
        'github-token': 'test-token',
        version: 'latest',
        action: 'inspect',
        ref: 'ghcr.io/org/repo:latest'
      }
      return inputs[name] || ''
    })

    await run()

    expect(runInspectWithOutputs).toHaveBeenCalledWith({
      ref: 'ghcr.io/org/repo:latest',
      skipCache: false
    })
  })

  it('fails when ref is missing for push action', async () => {
    vi.mocked(core.getInput).mockImplementation((name: string) => {
      const inputs: Record<string, string> = {
        'github-token': 'test-token',
        version: 'latest',
        action: 'push',
        path: './dist'
      }
      return inputs[name] || ''
    })

    await run()

    expect(core.setFailed).toHaveBeenCalledWith(
      "Input 'ref' is required for action 'push'"
    )
  })

  it('fails for unknown action', async () => {
    vi.mocked(core.getInput).mockImplementation((name: string) => {
      const inputs: Record<string, string> = {
        'github-token': 'test-token',
        version: 'latest',
        action: 'unknown',
        ref: 'ghcr.io/org/repo:latest'
      }
      return inputs[name] || ''
    })

    await run()

    expect(core.setFailed).toHaveBeenCalledWith('Unknown action: unknown')
  })
})
