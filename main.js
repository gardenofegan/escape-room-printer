const electron = require('electron');
const path = require('path');
const fs = require('fs');

const args = process.argv.slice(2);
const isHelp = args.includes('--help') || args.includes('-h');

function printHelp() {
  console.log(`
============================================================
  ESCAPE ROOM RECEIPT PRINTER - TOUCH CONSOLE
============================================================
A cinematic, tactile Tablet/Touch-first Console for Escape Rooms.

Usage:
  npm start [options]
  electron . [options]

Options:
  --help, -h            Show this help message and exit
  --demo                Launch in demo mode with preview window & mock prints
  --windowed            Launch in a window instead of fullscreen kiosk
  --theme <name>        Launch directly with theme: matrix | pyramid | agent
  --test-room <count>   Auto-launch a test game with count: 5 | 10 | 15 | 20
  --mock-printer        Simulate printer without sending raw ESC/POS to hardware

Human Review Instructions:
  1. Run 'npm start' to launch the touch console interface.
  2. Use touch or mouse on the Visual Game Launch Picker to choose:
     - Theme: Matrix Cyber Heist, Ancient Egyptian Tomb, or Secret Agent
     - Length: Short (5), Medium (10), Long (15), Expert (20)
  3. Enter security codes via the on-screen tactile Keypad or Alphabet Dial.
  4. Tap the 'HINTS' drawer in the top bar to test interactive penalties.
  5. Use the supervisor key to print or reprint receipts.
============================================================
`);
}

if (isHelp) {
  printHelp();
  process.exit(0);
}

// If invoked directly with node rather than electron
if (typeof electron === 'string' || !electron.app) {
  console.log("Please run with Electron: npm start");
  printHelp();
  process.exit(0);
}

const { app, BrowserWindow, globalShortcut, ipcMain } = electron;
const escapePrinter = require('./printer');
const gameManager = require('./game-manager');
const configManager = require('./config-manager');

// Check CLI flags
const isWindowed = args.includes('--windowed') || args.includes('--demo');
const mockPrinter = args.includes('--mock-printer') || args.includes('--demo');

const themeIndex = args.indexOf('--theme');
if (themeIndex !== -1 && args[themeIndex + 1]) {
  configManager.set('currentTheme', args[themeIndex + 1]);
}

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    fullscreen: !isWindowed,
    kiosk: !isWindowed,
    width: 1200,
    height: 800,
    frame: isWindowed,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');

  // Open DevTools in windowed or dev mode to assist troubleshooting
  mainWindow.webContents.openDevTools({ mode: 'detach' });

  mainWindow.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });

  if (isWindowed) {
    mainWindow.center();
  }
}

app.whenReady().then(() => {
  createWindow();

  // Initialize Game Manager
  gameManager.init();

  // If auto test room requested
  const testRoomIndex = args.indexOf('--test-room');
  if (testRoomIndex !== -1 && args[testRoomIndex + 1]) {
    const count = parseInt(args[testRoomIndex + 1]) || 5;
    setTimeout(() => {
      gameManager.submitAnswer(String(count));
    }, 1000);
  }

  // Handle puzzle code submission
  ipcMain.handle('submit-code', async (event, code) => {
    console.log(`Received code submission: ${code}`);
    return await gameManager.submitAnswer(code);
  });

  // Handle direct start game
  ipcMain.handle('start-game', async (event, options = {}) => {
    const count = options.count || 5;
    if (options.theme) {
      configManager.set('currentTheme', options.theme);
    }
    await gameManager.init();
    return await gameManager.submitAnswer(String(count));
  });

  // Listen for test print request
  ipcMain.handle('test-print', async (event) => {
    console.log("Received test-print request");
    return await escapePrinter.testPrint();
  });

  // Handle get themes list
  ipcMain.handle('get-themes-list', async () => {
    return [
      {
        id: 'matrix',
        title: 'Matrix Cyber Heist',
        subtitle: 'Cyberpunk Mainframe Infiltration',
        badge: 'CYBERPUNK',
        icon: '💻',
        color: '#00ff66',
        desc: 'Bypass corporate digital ICE, crack cryptographic databanks, and extract classified files before the lockdown countdown strikes zero.'
      },
      {
        id: 'pyramid',
        title: 'Ancient Egyptian Tomb',
        subtitle: 'Curse of Anubis Archaeology',
        badge: 'ARCHAEOLOGY',
        icon: '🏺',
        color: '#e6b800',
        desc: 'Venture into the labyrinthine tomb of the Sun God, decipher forgotten hieroglyphs, and unlock stone chambers before the sands collapse.'
      },
      {
        id: 'agent',
        title: 'Secret Agent',
        subtitle: 'Classified MI6 Blackout Mission',
        badge: 'ESPIONAGE',
        icon: '🕵️',
        color: '#00d4ff',
        desc: 'Infiltrate the mountain missile bunker, decode intercepted satellite transmissions, and disarm the weapon system before launch.'
      }
    ];
  });

  // Handle get theme request
  ipcMain.handle('get-theme', async (event, reqName) => {
    const themeName = reqName || configManager.get('currentTheme') || 'matrix';
    const themeConfigPath = path.join(__dirname, 'themes', themeName, 'config.json');

    let themeConfig = {};
    if (fs.existsSync(themeConfigPath)) {
      themeConfig = JSON.parse(fs.readFileSync(themeConfigPath, 'utf8'));
    }

    return {
      name: themeName,
      path: `themes/${themeName}/style.css`,
      config: themeConfig
    };
  });

  // Handle set theme request
  ipcMain.handle('set-theme', async (event, themeName) => {
    const themeConfigPath = path.join(__dirname, 'themes', themeName, 'config.json');
    if (!fs.existsSync(themeConfigPath)) {
      throw new Error(`Theme ${themeName} not found`);
    }
    configManager.set('currentTheme', themeName);
    const themeConfig = JSON.parse(fs.readFileSync(themeConfigPath, 'utf8'));
    return {
      name: themeName,
      path: `themes/${themeName}/style.css`,
      config: themeConfig
    };
  });

  // Handle hint request
  ipcMain.handle('request-hint', async (event, hintIndex) => {
    console.log(`Received hint request: hintIndex=${hintIndex}`);
    return await gameManager.requestHint(hintIndex);
  });

  // Handle reprint current puzzle receipt
  ipcMain.handle('reprint-current', async () => {
    console.log("Received reprint-current request");
    return await gameManager.reprintCurrentPuzzle();
  });

  // Handle parent answer sheet print request
  ipcMain.handle('print-answer-sheet', async (event) => {
    console.log("Received answer sheet print request");
    return await gameManager.printParentAnswerSheet();
  });

  // Handle game status request
  ipcMain.handle('get-game-status', async (event) => {
    return gameManager.getGameStatus();
  });

  // Handle get menu text request
  ipcMain.handle('get-menu', async (event) => {
    return gameManager.getMenuText();
  });

  // Register shortcuts
  globalShortcut.register('CommandOrControl+Q', () => {
    app.quit();
  });

  if (isWindowed) {
    globalShortcut.register('Escape', () => {
      app.quit();
    });
  }

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});
