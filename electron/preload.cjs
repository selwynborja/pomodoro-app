const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronApp', {
  isElectron: true,
  notify: (title, body) => ipcRenderer.invoke('app:notify', { title, body }),
  setProgress: (value) => ipcRenderer.send('app:set-progress', value),
  sendState: (state) => ipcRenderer.send('app:state', state),
  setFocusMode: (enabled) => ipcRenderer.send('app:focus-mode', enabled),
  setGlobalHotkeys: (enabled) => ipcRenderer.send('app:global-hotkeys', enabled),
  onCommand: (callback) => {
    const listener = (_event, command) => callback(command);
    ipcRenderer.on('app:command', listener);
    return () => ipcRenderer.removeListener('app:command', listener);
  },
});
