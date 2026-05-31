import { ipcMain, dialog } from 'electron'
import { IPC } from '../shared/types'
import type { SyncConfig } from '../shared/types'
import { SyncManager } from './sync'

export function registerSyncIpcHandlers(sync: SyncManager): void {
  ipcMain.handle(IPC.SYNC_CONFIGURE, async (_event, config: SyncConfig) => {
    sync.configure(config)
  })

  ipcMain.handle(IPC.SYNC_TEST, async () => {
    return sync.testConnection()
  })

  ipcMain.handle(IPC.SYNC_UPLOAD, async () => {
    return sync.upload()
  })

  ipcMain.handle(IPC.SYNC_DOWNLOAD, async () => {
    return sync.download()
  })

  ipcMain.handle(IPC.SYNC_EXPORT_JSON, async () => {
    const result = await dialog.showSaveDialog({
      title: 'Export JSON',
      defaultPath: `password-manager-export-${new Date().toISOString().split('T')[0]}.json`,
      filters: [{ name: 'JSON', extensions: ['json'] }]
    })

    if (result.canceled || !result.filePath) {
      return { success: false, error: 'Export cancelled' }
    }

    return sync.exportJson(result.filePath)
  })

  ipcMain.handle(IPC.SYNC_STATUS, async () => {
    return sync.getStatus()
  })

  ipcMain.handle(IPC.SYNC_CLEAR_CONFIG, async () => {
    sync.clearConfig()
  })
}
