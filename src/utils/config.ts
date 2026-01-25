import * as fs from 'fs'
import * as path from 'path'
import * as os from 'os'
import * as core from '@actions/core'

export async function writeConfig(content: string): Promise<void> {
  // Use XDG_CONFIG_HOME if set, otherwise ~/.config
  const configHome = process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config')
  const configDir = path.join(configHome, 'blob')
  const configPath = path.join(configDir, 'config.yaml')

  // Create directory if it doesn't exist
  await fs.promises.mkdir(configDir, { recursive: true, mode: 0o700 })

  // Write config file with restricted permissions
  await fs.promises.writeFile(configPath, content, { mode: 0o600 })

  // Ensure permissions are correct even if file already existed
  await fs.promises.chmod(configPath, 0o600)

  core.info(`Wrote config to ${configPath}`)
}
