const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
    testPrint: () => ipcRenderer.invoke('test-print'),
    submitCode: (code) => ipcRenderer.invoke('submit-code', code),
    getTheme: (name) => ipcRenderer.invoke('get-theme', name),
    setTheme: (name) => ipcRenderer.invoke('set-theme', name),
    getThemesList: () => ipcRenderer.invoke('get-themes-list'),
    getMenu: () => ipcRenderer.invoke('get-menu'),
    requestHint: (hintIndex) => ipcRenderer.invoke('request-hint', hintIndex),
    printAnswerSheet: () => ipcRenderer.invoke('print-answer-sheet'),
    reprintCurrent: () => ipcRenderer.invoke('reprint-current'),
    getGameStatus: () => ipcRenderer.invoke('get-game-status'),
    startGame: (options) => ipcRenderer.invoke('start-game', options)
});
