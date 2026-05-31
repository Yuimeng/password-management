import { clipboard } from 'electron'
import { execFile } from 'child_process'

export interface FillResult {
  success: boolean
  method: 'clipboard' | 'keyboard' | 'clipboard-only'
}

async function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

function exec(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { encoding: 'utf8', timeout: 5000 }, (err, stdout) => {
      if (err) reject(err)
      else resolve(stdout.trim())
    })
  })
}

const isWin = process.platform === 'win32'
const isMac = process.platform === 'darwin'

export async function getForegroundWindow(): Promise<string> {
  if (isWin) {
    const ps = 'Add-Type -Name U32 -Namespace W -MemberDefinition \'[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();\' -PassThru | Out-Null; [W.U32]::GetForegroundWindow().ToString()'
    return exec('powershell.exe', ['-NoProfile', '-Command', ps])
  }
  if (isMac) {
    return exec('osascript', ['-e', 'tell application "System Events" to get unix id of first process whose frontmost is true'])
  }
  throw new Error('Unsupported platform')
}

export async function setForegroundWindow(handle: string): Promise<void> {
  if (isWin) {
    const ps = `Add-Type -Name U32 -Namespace W -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);' -PassThru | Out-Null; [W.U32]::SetForegroundWindow([IntPtr]::new(${handle}))`
    await exec('powershell.exe', ['-NoProfile', '-Command', ps])
    return
  }
  if (isMac) {
    await exec('osascript', [
      '-e',
      `tell application "System Events" to set frontmost of first process whose unix id is ${handle} to true`
    ])
    return
  }
  throw new Error('Unsupported platform')
}

export async function fillText(text: string): Promise<FillResult> {
  clipboard.writeText(text)
  console.log('[fill] Text written to clipboard')

  await delay(150)

  try {
    console.log('[fill] Simulating paste')
    if (isWin) {
      await exec('powershell.exe', [
        '-NoProfile', '-Command',
        'Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait(\'^v\')'
      ])
    } else if (isMac) {
      await exec('osascript', ['-e', 'tell application "System Events" to keystroke "v" using command down'])
    }
    console.log('[fill] Paste completed')
    return { success: true, method: 'clipboard' }
  } catch (err) {
    console.warn('[fill] Paste simulation failed:', err)
    return { success: true, method: 'clipboard-only' }
  }
}
