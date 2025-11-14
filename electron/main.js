const { app, BrowserWindow, ipcMain, shell, Tray, Menu, nativeImage, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs').promises;
const { exec } = require('child_process');
const { promisify } = require('util');

const execAsync = promisify(exec);

const isDev = !app.isPackaged;
const CONFIG_PATH = path.join(app.getPath('userData'), 'shortcuts.json');

let mainWindow;
let tray = null;
let registeredShortcuts = new Map(); // Track registered shortcuts

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    minWidth: 600,
    minHeight: 400,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#1a1a1a',
    vibrancy: 'under-window',
    visualEffectState: 'active',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    }
  });

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  // Hide instead of close for menu bar app behavior
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });

  // Handle Cmd+Q
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'q' && (input.meta || input.control)) {
      event.preventDefault();
      quitApp();
    }
  });

  // Load and register shortcuts from config (including main window shortcut)
  loadAndRegisterShortcuts();
}

async function createTray() {
  // Use the electron icon for tray
  const iconPath = isDev
    ? path.join(__dirname, '../node_modules/electron/dist/Electron.app/Contents/Resources/electron.icns')
    : path.join(process.resourcesPath, 'electron.icns');

  // Create a template image for macOS menu bar (16x16)
  const icon = nativeImage.createFromPath(iconPath);
  const trayIcon = icon.resize({ width: 16, height: 16 });
  trayIcon.setTemplateImage(true);

  tray = new Tray(trayIcon);

  // Build menu with shortcuts
  await updateTrayMenu();

  tray.setToolTip('Console Launcher');

  // Click to toggle window
  tray.on('click', () => {
    toggleWindow();
  });
}

async function updateTrayMenu() {
  if (!tray) return;

  let shortcuts = [];
  let mainShortcut = 'CommandOrControl+Shift+Space';
  try {
    const data = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(data);
    shortcuts = config.shortcuts || [];
    mainShortcut = config.mainWindowShortcut || 'CommandOrControl+Shift+Space';
  } catch (error) {
    // Config not loaded yet, use defaults
  }

  const menuTemplate = [
    {
      label: '显示/隐藏主窗口',
      click: () => toggleWindow(),
      accelerator: mainShortcut
    },
    { type: 'separator' }
  ];

  // Add shortcuts to menu (limit to 10 for better UX)
  const displayShortcuts = shortcuts.slice(0, 10);
  if (displayShortcuts.length > 0) {
    menuTemplate.push({
      label: '快捷指令',
      submenu: displayShortcuts.map(shortcut => ({
        label: `${getIconForType(shortcut.type)} ${shortcut.name}`,
        sublabel: shortcut.description || shortcut.value,
        click: async () => {
          try {
            await executeCommand(shortcut);
          } catch (error) {
            console.error(`Failed to execute ${shortcut.name}:`, error);
          }
        }
      }))
    });
    menuTemplate.push({ type: 'separator' });
  }

  // Add settings and quit
  menuTemplate.push(
    {
      label: '设置...',
      click: () => {
        mainWindow.show();
        mainWindow.focus();
        mainWindow.webContents.send('open-settings');
      }
    },
    { type: 'separator' },
    {
      label: '退出 Console Launcher',
      click: () => {
        quitApp();
      },
      accelerator: 'CommandOrControl+Q'
    }
  );

  const contextMenu = Menu.buildFromTemplate(menuTemplate);
  tray.setContextMenu(contextMenu);
}

function getIconForType(type) {
  const icons = {
    'terminal': '⌘',
    'python': '🐍',
    'file': '📄',
    'url': '🌐'
  };
  return icons[type] || '•';
}

function toggleWindow() {
  if (!mainWindow) {
    createWindow();
    return;
  }

  if (mainWindow.isVisible()) {
    mainWindow.hide();
  } else {
    mainWindow.show();
    mainWindow.focus();
  }
}

function quitApp() {
  console.log('=== Quitting application ===');

  // Set flag immediately
  app.isQuitting = true;

  // Close all windows first
  const allWindows = BrowserWindow.getAllWindows();
  console.log(`Closing ${allWindows.length} window(s)`);
  allWindows.forEach(window => {
    try {
      if (!window.isDestroyed()) {
        window.destroy();
      }
    } catch (error) {
      console.error('Error destroying window:', error);
    }
  });
  mainWindow = null;

  // Destroy tray
  if (tray) {
    console.log('Destroying tray');
    try {
      tray.destroy();
      tray = null;
    } catch (error) {
      console.error('Error destroying tray:', error);
    }
  }

  // Unregister shortcuts
  console.log('Unregistering shortcuts');
  try {
    globalShortcut.unregisterAll();
    registeredShortcuts.clear();
  } catch (error) {
    console.error('Error unregistering shortcuts:', error);
  }

  // Force quit immediately
  console.log('Force quitting...');
  process.exit(0);
}

// Load shortcuts from config and register global shortcuts
async function loadAndRegisterShortcuts() {
  try {
    const data = await fs.readFile(CONFIG_PATH, 'utf-8');
    const config = JSON.parse(data);
    console.log('Loaded config:', JSON.stringify(config, null, 2));

    // Register main window toggle shortcut
    const mainShortcut = config.mainWindowShortcut || 'CommandOrControl+Shift+Space';
    console.log(`Attempting to register main window shortcut: ${mainShortcut}`);

    // Validate shortcut format
    if (!isValidShortcut(mainShortcut)) {
      console.error(`Invalid shortcut format: ${mainShortcut}, using default`);
      const defaultShortcut = 'CommandOrControl+Shift+Space';
      try {
        const success = globalShortcut.register(defaultShortcut, () => {
          console.log('Main window shortcut triggered!');
          toggleWindow();
        });
        console.log(`Default shortcut registered: ${success}`);
      } catch (error) {
        console.error('Failed to register default shortcut:', error);
      }
    } else {
      try {
        const success = globalShortcut.register(mainShortcut, () => {
          console.log('Main window shortcut triggered!');
          toggleWindow();
        });
        console.log(`Main window shortcut registered successfully: ${success}`);
      } catch (error) {
        console.error(`Failed to register main window shortcut: ${mainShortcut}`, error);
      }
    }

    // Register command shortcuts
    if (config.shortcuts && Array.isArray(config.shortcuts)) {
      config.shortcuts.forEach((shortcut, index) => {
        if (shortcut.globalShortcut) {
          registerGlobalShortcut(shortcut, index);
        }
      });
    }
  } catch (error) {
    console.error('Failed to load shortcuts:', error);
    // Fallback to default main window shortcut
    try {
      const success = globalShortcut.register('CommandOrControl+Shift+Space', () => {
        console.log('Fallback shortcut triggered!');
        toggleWindow();
      });
      console.log(`Fallback shortcut registered: ${success}`);
    } catch (e) {
      console.error('Failed to register default main window shortcut', e);
    }
  }
}

// Validate shortcut format
function isValidShortcut(shortcut) {
  if (!shortcut || typeof shortcut !== 'string') return false;

  const parts = shortcut.split('+');
  if (parts.length < 2) return false;

  const validModifiers = ['CommandOrControl', 'Command', 'Control', 'Ctrl', 'Shift', 'Alt', 'Option', 'AltGr', 'Super', 'Meta'];
  const validKeys = /^([A-Z]|F\d+|Space|Enter|Tab|Escape|Digit\d|Key[A-Z]|\d)$/;

  // At least one modifier required
  const hasModifier = parts.slice(0, -1).some(part => validModifiers.includes(part));
  if (!hasModifier) return false;

  // Last part should be a valid key
  const key = parts[parts.length - 1];
  return validKeys.test(key);
}

// Register a global shortcut for a specific command
function registerGlobalShortcut(shortcut, index) {
  try {
    const accelerator = shortcut.globalShortcut;

    // Unregister if already registered
    if (registeredShortcuts.has(accelerator)) {
      globalShortcut.unregister(accelerator);
    }

    // Register the new shortcut
    const success = globalShortcut.register(accelerator, async () => {
      try {
        await executeCommand(shortcut);
      } catch (error) {
        console.error(`Failed to execute shortcut ${shortcut.name}:`, error);
      }
    });

    if (success) {
      registeredShortcuts.set(accelerator, index);
      console.log(`Registered global shortcut: ${accelerator} for ${shortcut.name}`);
    } else {
      console.error(`Failed to register shortcut: ${accelerator}`);
    }
  } catch (error) {
    console.error(`Error registering shortcut ${shortcut.globalShortcut}:`, error);
  }
}

// Execute a command (shared function)
async function executeCommand(command) {
  const { type, value, pythonEnv } = command;

  switch (type) {
    case 'terminal':
      await executeInITerm(value);
      break;

    case 'python':
      await executePythonScript(value, pythonEnv);
      break;

    case 'file':
      await shell.openPath(value);
      break;

    case 'url':
      // Auto-prefix URLs with https:// if not present
      let normalizedUrl = value;
      if (!value.match(/^https?:\/\//i)) {
        normalizedUrl = 'https://' + value;
      }
      await shell.openExternal(normalizedUrl);
      break;

    default:
      throw new Error(`Unknown command type: ${type}`);
  }
}

// Unregister all global shortcuts
function unregisterAllShortcuts() {
  registeredShortcuts.forEach((_, accelerator) => {
    globalShortcut.unregister(accelerator);
  });
  registeredShortcuts.clear();
}

app.whenReady().then(() => {
  createWindow();
  createTray();
});

app.on('window-all-closed', () => {
  // Don't quit on window close for menu bar apps
  // User needs to explicitly quit from menu bar
});

app.on('activate', () => {
  // On macOS, re-show the window when dock icon is clicked
  if (mainWindow) {
    mainWindow.show();
    mainWindow.focus();
  } else if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('will-quit', () => {
  // Unregister all shortcuts before quitting
  globalShortcut.unregisterAll();
});

// IPC Handlers

// Load configuration
ipcMain.handle('load-config', async () => {
  try {
    const data = await fs.readFile(CONFIG_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      // Return default config
      const defaultConfig = {
        shortcuts: [],
        groups: ['General', 'Development', 'Files', 'Web'],
        mainWindowShortcut: 'CommandOrControl+Shift+Space'
      };
      await fs.writeFile(CONFIG_PATH, JSON.stringify(defaultConfig, null, 2));
      return defaultConfig;
    }
    throw error;
  }
});

// Save configuration
ipcMain.handle('save-config', async (event, config) => {
  await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2));

  // Re-register all global shortcuts when config changes
  globalShortcut.unregisterAll();
  registeredShortcuts.clear();

  // Re-register main window shortcut
  const mainShortcut = config.mainWindowShortcut || 'CommandOrControl+Shift+Space';
  try {
    globalShortcut.register(mainShortcut, () => {
      toggleWindow();
    });
    console.log(`Re-registered main window shortcut: ${mainShortcut}`);
  } catch (error) {
    console.error(`Failed to re-register main window shortcut: ${mainShortcut}`, error);
  }

  // Re-register command shortcuts
  if (config.shortcuts && Array.isArray(config.shortcuts)) {
    config.shortcuts.forEach((shortcut, index) => {
      if (shortcut.globalShortcut) {
        registerGlobalShortcut(shortcut, index);
      }
    });
  }

  // Update tray menu with new shortcuts
  await updateTrayMenu();

  return { success: true };
});

// Execute command (uses shared executeCommand function)
ipcMain.handle('execute-command', async (event, command) => {
  try {
    await executeCommand(command);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// iTerm execution
async function executeInITerm(command) {
  const script = `
    tell application "iTerm"
      activate
      if (count of windows) = 0 then
        create window with default profile
      end if
      tell current window
        tell current session
          write text "${command.replace(/"/g, '\\"')}"
        end tell
      end tell
    end tell
  `;

  await execAsync(`osascript -e '${script.replace(/'/g, "'\\''")}'`);
}

// Python execution
async function executePythonScript(scriptPath, pythonEnv) {
  let command = scriptPath;

  if (pythonEnv) {
    // Clean up the pythonEnv path - remove /bin/python or /bin/activate if present
    let cleanEnvPath = pythonEnv;

    // Remove trailing /bin/python, /bin/activate, or /bin
    cleanEnvPath = cleanEnvPath.replace(/\/bin\/python\d*$/, '');
    cleanEnvPath = cleanEnvPath.replace(/\/bin\/activate$/, '');

    // Ensure we don't have trailing /bin unless it's part of the actual venv path
    // Only remove /bin if followed by nothing (end of string)
    if (cleanEnvPath.endsWith('/bin')) {
      cleanEnvPath = cleanEnvPath.slice(0, -4);
    }

    command = `source "${cleanEnvPath}/bin/activate" && python "${scriptPath}"`;
  } else {
    command = `python "${scriptPath}"`;
  }

  await executeInITerm(command);
}

// Export config
ipcMain.handle('export-config', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Configuration',
    defaultPath: 'shortcuts.json',
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });

  if (!result.canceled && result.filePath) {
    const config = await fs.readFile(CONFIG_PATH, 'utf-8');
    await fs.writeFile(result.filePath, config);
    return { success: true, path: result.filePath };
  }

  return { success: false };
});

// Import config
ipcMain.handle('import-config', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Import Configuration',
    filters: [{ name: 'JSON', extensions: ['json'] }],
    properties: ['openFile']
  });

  if (!result.canceled && result.filePaths.length > 0) {
    const data = await fs.readFile(result.filePaths[0], 'utf-8');
    const config = JSON.parse(data);
    await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2));
    return { success: true, config };
  }

  return { success: false };
});

// Select file/folder
ipcMain.handle('select-path', async (event, options) => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: options.type === 'file' ? ['openFile'] : ['openDirectory']
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return { success: true, path: result.filePaths[0] };
  }

  return { success: false };
});
