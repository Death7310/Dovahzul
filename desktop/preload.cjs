// SPDX-License-Identifier: GPL-3.0-or-later
// The only bridge between the page and the program: checking for an update and installing it (update.cjs, main.cjs).
// The page can ask; it cannot name a file or an address.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ztdDesktop', {
  platform: process.platform,
  checkForUpdate: () => ipcRenderer.invoke('update:check'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  onUpdateProgress: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('update:progress', listener);
    return () => ipcRenderer.removeListener('update:progress', listener);
  },
});
