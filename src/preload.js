const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  loadSettings: () => ipcRenderer.invoke('load-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),
  selectSettingsFile: () => ipcRenderer.invoke('select-settings-file'),
  loadSettingsFromPath: (filePath) => ipcRenderer.invoke('load-settings-from-path', filePath)
});
