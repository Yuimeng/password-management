import { contextBridge, ipcRenderer } from 'electron'

const IPC = {
  VAULT_CREATE: 'vault:create',
  VAULT_UNLOCK: 'vault:unlock',
  VAULT_LOCK: 'vault:lock',
  VAULT_STATUS: 'vault:status',
  ENTRY_LIST: 'entry:list',
  ENTRY_GET: 'entry:get',
  ENTRY_CREATE: 'entry:create',
  ENTRY_UPDATE: 'entry:update',
  ENTRY_DELETE: 'entry:delete',
  ENTRY_SEARCH: 'entry:search',
  SETTINGS_CHANGE_PASSWORD: 'settings:changeMasterPassword',
  QUICKPANEL_FILL_PASSWORD: 'quickpanel:fillPassword',
  QUICKPANEL_FILL_USERNAME: 'quickpanel:fillUsername',
  SYNC_CONFIGURE: 'sync:configure',
  SYNC_TEST: 'sync:test',
  SYNC_UPLOAD: 'sync:upload',
  SYNC_DOWNLOAD: 'sync:download',
  SYNC_EXPORT_JSON: 'sync:exportJson',
  SYNC_STATUS: 'sync:status',
  SYNC_CLEAR_CONFIG: 'sync:clearConfig'
} as const

contextBridge.exposeInMainWorld('api', {
  vaultCreate: (masterPassword: string) =>
    ipcRenderer.invoke(IPC.VAULT_CREATE, masterPassword),
  vaultUnlock: (masterPassword: string) =>
    ipcRenderer.invoke(IPC.VAULT_UNLOCK, masterPassword),
  vaultLock: () =>
    ipcRenderer.invoke(IPC.VAULT_LOCK),
  vaultStatus: () =>
    ipcRenderer.invoke(IPC.VAULT_STATUS),
  entryList: () =>
    ipcRenderer.invoke(IPC.ENTRY_LIST),
  entryGet: (id: string) =>
    ipcRenderer.invoke(IPC.ENTRY_GET, id),
  entryCreate: (data: any) =>
    ipcRenderer.invoke(IPC.ENTRY_CREATE, data),
  entryUpdate: (id: string, data: any) =>
    ipcRenderer.invoke(IPC.ENTRY_UPDATE, id, data),
  entryDelete: (id: string) =>
    ipcRenderer.invoke(IPC.ENTRY_DELETE, id),
  entrySearch: (query: string) =>
    ipcRenderer.invoke(IPC.ENTRY_SEARCH, query),
  settingsChangeMasterPassword: (oldPassword: string, newPassword: string) =>
    ipcRenderer.invoke(IPC.SETTINGS_CHANGE_PASSWORD, oldPassword, newPassword),
  quickPanelFillPassword: (id: string) =>
    ipcRenderer.invoke(IPC.QUICKPANEL_FILL_PASSWORD, id),
  quickPanelFillUsername: (id: string) =>
    ipcRenderer.invoke(IPC.QUICKPANEL_FILL_USERNAME, id),
  syncConfigure: (config: any) =>
    ipcRenderer.invoke(IPC.SYNC_CONFIGURE, config),
  syncTest: () =>
    ipcRenderer.invoke(IPC.SYNC_TEST),
  syncUpload: () =>
    ipcRenderer.invoke(IPC.SYNC_UPLOAD),
  syncDownload: () =>
    ipcRenderer.invoke(IPC.SYNC_DOWNLOAD),
  syncExportJson: () =>
    ipcRenderer.invoke(IPC.SYNC_EXPORT_JSON),
  syncStatus: () =>
    ipcRenderer.invoke(IPC.SYNC_STATUS),
  syncClearConfig: () =>
    ipcRenderer.invoke(IPC.SYNC_CLEAR_CONFIG)
})
