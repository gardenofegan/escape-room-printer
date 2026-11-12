// ========================================================
// ESCAPE ROOM TACTILE CONSOLE - TOUCH & AUDIO CONTROLLER
// ========================================================

console.log("Tactile Console Renderer Loaded");

// Safe API bridge fallback (for testing in standalone browser or Electron)
const escapeApi = window.api || {
    getTheme: async (name) => ({
        name: name || 'matrix',
        path: `themes/${name || 'matrix'}/style.css`,
        config: {
            gameTitle: 'MATRIX CYBER HEIST',
            themeName: 'Matrix Cyber Heist',
            themeColor: '#00ff66',
            badge: 'CYBERPUNK',
            startupText: ['SYSTEM ONLINE.', 'UPLINK SECURED.']
        }
    }),
    setTheme: async (name) => ({ name, path: `themes/${name}/style.css`, config: {} }),
    getThemesList: async () => [
        {
            id: 'matrix',
            title: 'Matrix Cyber Heist',
            subtitle: 'Cyberpunk Mainframe Infiltration',
            badge: 'CYBERPUNK',
            icon: '💻',
            color: '#00ff66',
            desc: 'Bypass corporate digital ICE, crack cryptographic databanks, and extract data before total lockdown.'
        },
        {
            id: 'pyramid',
            title: 'Ancient Egyptian Tomb',
            subtitle: 'Curse of Anubis Archaeology',
            badge: 'ARCHAEOLOGY',
            icon: '🏺',
            color: '#e6b800',
            desc: 'Unravel the Pharaoh\'s curse, translate ancient hieroglyphs, and escape stone chambers before the sands collapse.'
        },
        {
            id: 'agent',
            title: 'Secret Agent',
            subtitle: 'Classified MI6 Blackout Mission',
            badge: 'ESPIONAGE',
            icon: '🕵️',
            color: '#00d4ff',
            desc: 'Infiltrate the missile bunker, decode intercepted satellite transmissions, and disarm the weapon.'
        }
    ],
    getMenu: async () => ["SELECT MISSION LENGTH", "[5] SHORT ~25m", "[10] MEDIUM ~50m"],
    submitCode: async (code) => ({ success: true, message: `ACCEPTED: ${code}` }),
    startGame: async (opt) => ({ success: true, stage: 1, totalStages: opt.count || 5, startTime: Date.now() }),
    requestHint: async (idx) => ({ success: true, isHint: true, hintNumber: idx || 1, clue: "Examine the receipt markings carefully.", penaltyMs: 60000 }),
    reprintCurrent: async () => ({ success: true, message: "REPRINTING TASK RECEIPT..." }),
    printAnswerSheet: async () => ({ success: true, isAnswerSheet: true, message: "ANSWER SHEET SENT TO PRINTER." }),
    testPrint: async () => true,
    getGameStatus: async () => ({ mode: 'CONFIG' })
};

// ========================================================
// SYNTHESIZED PROCEDURAL AUDIO ENGINE (Web Audio API)
// ========================================================
class SoundEngine {
    constructor() {
        this.ctx = null;
        this.isMuted = false;
        this.volume = 0.6;
    }

    init() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                this.ctx = new AudioCtx();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    toggleMute() {
        this.isMuted = !this.isMuted;
        return this.isMuted;
    }

    play(name) {
        if (this.isMuted) return;
        this.init();
        if (!this.ctx) return;

        try {
            const now = this.ctx.currentTime;
            switch (name) {
                case 'click':
                case 'type':
                    this.playKeyClick(now);
                    break;
                case 'submit':
                    this.playSubmitPulse(now);
                    break;
                case 'success':
                    this.playSuccessFanfare(now);
                    break;
                case 'error':
                    this.playErrorBuzzer(now);
                    break;
                case 'penalty':
                    this.playPenaltySiren(now);
                    break;
                case 'print':
                    this.playPrintChatter(now);
                    break;
                case 'launch':
                    this.playMissionLaunch(now);
                    break;
            }
        } catch (e) {
            console.warn("Audio playback issue:", e);
        }
    }

    playKeyClick(t) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, t);
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.035);

        gain.gain.setValueAtTime(0.25 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.035);
    }

    playSubmitPulse(t) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(180, t);
        osc.frequency.exponentialRampToValueAtTime(60, t + 0.12);

        gain.gain.setValueAtTime(0.4 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.12);
    }

    playSuccessFanfare(t) {
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const start = t + idx * 0.08;

            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.35 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + 0.28);
        });
    }

    playErrorBuzzer(t) {
        [130, 195].forEach(freq => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, t);

            gain.gain.setValueAtTime(0.3 * this.volume, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(t);
            osc.stop(t + 0.25);
        });
    }

    playPenaltySiren(t) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(350, t + 0.35);

        gain.gain.setValueAtTime(0.45 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.38);
    }

    playPrintChatter(t) {
        for (let i = 0; i < 6; i++) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            const start = t + i * 0.06;

            osc.type = 'square';
            osc.frequency.setValueAtTime(1400 + (i % 2) * 400, start);

            gain.gain.setValueAtTime(0.18 * this.volume, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.035);

            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(start);
            osc.stop(start + 0.035);
        }
    }

    playMissionLaunch(t) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(220, t);
        osc.frequency.exponentialRampToValueAtTime(880, t + 0.45);

        gain.gain.setValueAtTime(0.4 * this.volume, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t);
        osc.stop(t + 0.5);
    }
}

const soundEngine = new SoundEngine();

// ========================================================
// STATE MANAGEMENT
// ========================================================
const state = {
    mode: 'CONFIG', // 'CONFIG' or 'PLAYING'
    selectedTheme: 'matrix',
    selectedLength: 5,
    themesList: [],
    inputBuffer: '',
    isLocked: false,
    gameStartTime: null,
    timerPenaltyMs: 0,
    timerInterval: null,
    currentStage: 1,
    totalStages: 5,
    activeTaskId: '',
    activePuzzleType: '',
    hintsUsedForCurrent: 0,
    maxHintsPerPuzzle: 2,
    unlockedHints: [],
    isScannerInput: false,
    lastKeyTime: Date.now(),
    scannerTimer: null
};

// ========================================================
// DOM REFERENCES
// ========================================================
const dom = {
    // HUD
    themeIcon: document.getElementById('hud-theme-icon'),
    hudBadge: document.getElementById('hud-badge'),
    hudTitle: document.getElementById('hud-title'),
    timerDisplay: document.getElementById('timer-display'),
    penaltyBadge: document.getElementById('penalty-badge'),
    btnAudioToggle: document.getElementById('btn-audio-toggle'),
    audioIcon: document.getElementById('audio-icon'),
    btnHintDrawer: document.getElementById('btn-hint-drawer'),
    hintCounterBadge: document.getElementById('hint-counter-badge'),
    btnSupervisor: document.getElementById('btn-supervisor'),

    // Views
    viewLaunchPicker: document.getElementById('view-launch-picker'),
    viewActiveConsole: document.getElementById('view-active-console'),

    // Picker
    themeCardsGrid: document.getElementById('theme-cards-grid'),
    lengthCardsGrid: document.getElementById('length-cards-grid'),
    btnStartGame: document.getElementById('btn-start-game'),

    // Active Console
    panelStageBadge: document.getElementById('panel-stage-badge'),
    progressBarFill: document.getElementById('progress-bar-fill'),
    logContainer: document.getElementById('log-container'),
    btnReprintReceipt: document.getElementById('btn-reprint-receipt'),
    activeTaskPill: document.getElementById('active-task-pill'),
    codeDisplayText: document.getElementById('code-display-text'),
    codeStatusMsg: document.getElementById('code-status-msg'),

    // Tabs & Decks
    tabNumeric: document.getElementById('tab-numeric'),
    tabAlphabet: document.getElementById('tab-alphabet'),
    deckNumeric: document.getElementById('deck-numeric'),
    deckAlphabet: document.getElementById('deck-alphabet'),

    // Hint Drawer
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    hintDrawer: document.getElementById('hint-drawer'),
    btnCloseDrawer: document.getElementById('btn-close-drawer'),
    hintCard1: document.getElementById('hint-card-1'),
    hint1Status: document.getElementById('hint-1-status'),
    hint1Content: document.getElementById('hint-1-content'),
    btnUnlockHint1: document.getElementById('btn-unlock-hint-1'),
    hintCard2: document.getElementById('hint-card-2'),
    hint2Status: document.getElementById('hint-2-status'),
    hint2Content: document.getElementById('hint-2-content'),
    btnUnlockHint2: document.getElementById('btn-unlock-hint-2'),

    // Supervisor Modal
    supervisorModal: document.getElementById('supervisor-modal'),
    btnCloseSupervisor: document.getElementById('btn-close-supervisor'),
    btnSupAnswers: document.getElementById('btn-sup-answers'),
    btnSupTestprint: document.getElementById('btn-sup-testprint'),
    btnSupTheme: document.getElementById('btn-sup-theme'),

    // Penalty Overlay
    penaltyOverlay: document.getElementById('penalty-flash-overlay')
};

// ========================================================
// THEME SWITCHER & INITIALIZATION
// ========================================================
async function initThemes() {
    console.log("[DEBUG] initThemes invoked");
    try {
        if (!dom.themeCardsGrid) {
            console.error("[DEBUG] dom.themeCardsGrid is NULL! Looking up by ID...");
            dom.themeCardsGrid = document.getElementById('theme-cards-grid');
        }
        console.log("[DEBUG] Fetching themes list via escapeApi.getThemesList()...");
        state.themesList = await escapeApi.getThemesList();
        console.log("[DEBUG] Themes list fetched successfully:", state.themesList ? state.themesList.length : 0);
        renderThemeCards();

        console.log("[DEBUG] Fetching current theme via escapeApi.getTheme()...");
        const current = await escapeApi.getTheme();
        console.log("[DEBUG] Current theme fetched:", current);
        if (current && current.name) {
            applyTheme(current.name, current.config);
        } else {
            applyTheme('matrix');
        }
    } catch (e) {
        console.error("[DEBUG] Theme initialization error:", e);
    }
}

function renderThemeCards() {
    console.log("[DEBUG] renderThemeCards called.");
    if (!dom.themeCardsGrid) {
        dom.themeCardsGrid = document.getElementById('theme-cards-grid');
    }
    if (!dom.themeCardsGrid) return;

    // Attach listeners to static or dynamically created cards
    const cards = dom.themeCardsGrid.querySelectorAll('.theme-card');
    cards.forEach(card => {
        card.onclick = () => {
            const tid = card.dataset.themeId;
            console.log("[DEBUG] Theme card clicked:", tid);
            soundEngine.play('click');
            selectTheme(tid);
        };
    });
}

async function selectTheme(themeId) {
    state.selectedTheme = themeId;
    document.querySelectorAll('.theme-card').forEach(c => {
        c.classList.toggle('active', c.dataset.themeId === themeId);
    });

    try {
        const res = await escapeApi.setTheme(themeId);
        applyTheme(themeId, res.config);
    } catch (e) {
        console.warn("Theme set error:", e);
        applyTheme(themeId);
    }
}

function applyTheme(themeId, config = {}) {
    state.selectedTheme = themeId;

    // Switch CSS file
    const themeLink = document.getElementById('theme-stylesheet');
    if (themeLink) {
        themeLink.href = `themes/${themeId}/style.css`;
    }

    // Match Theme Details
    const meta = state.themesList.find(t => t.id === themeId) || {
        icon: themeId === 'pyramid' ? '🏺' : (themeId === 'agent' ? '🕵️' : '💻'),
        badge: themeId === 'pyramid' ? 'ARCHAEOLOGY' : (themeId === 'agent' ? 'ESPIONAGE' : 'CYBERPUNK'),
        title: config.gameTitle || (themeId === 'pyramid' ? 'ANCIENT EGYPTIAN TOMB' : (themeId === 'agent' ? 'SECRET AGENT' : 'MATRIX CYBER HEIST'))
    };

    dom.themeIcon.textContent = meta.icon;
    dom.hudBadge.textContent = meta.badge;
    dom.hudTitle.textContent = config.gameTitle || meta.title;
    document.title = config.gameTitle || meta.title;
}

// ========================================================
// MISSION LENGTH SELECTION
// ========================================================
function selectLength(count) {
    console.log("[DEBUG] selectLength called:", count);
    try { soundEngine.play('click'); } catch (e) {}
    state.selectedLength = parseInt(count) || 5;
    const grid = dom.lengthCardsGrid || document.getElementById('length-cards-grid');
    if (grid) {
        grid.querySelectorAll('.length-card').forEach(c => {
            c.classList.toggle('active', parseInt(c.dataset.count) === state.selectedLength);
        });
    }
}

function setupLengthCards() {
    console.log("[DEBUG] setupLengthCards called.");
    const grid = dom.lengthCardsGrid || document.getElementById('length-cards-grid');
    if (!grid) return;
    const cards = grid.querySelectorAll('.length-card');
    cards.forEach(card => {
        card.onclick = (e) => {
            e.preventDefault();
            const count = parseInt(card.dataset.count) || 5;
            selectLength(count);
        };
    });
}

// Expose handlers globally to window for direct HTML onclick attributes
window.selectTheme = selectTheme;
window.selectLength = selectLength;
window.launchMission = launchMission;
window.setupLengthCards = setupLengthCards;

// ========================================================
// LAUNCH MISSION
// ========================================================
let isLaunching = false;
async function launchMission() {
    if (isLaunching) {
        console.log("[DEBUG] Mission launch already in progress, ignoring duplicate trigger.");
        return;
    }
    isLaunching = true;
    console.log("[DEBUG] launchMission called! Selected theme:", state.selectedTheme, "length:", state.selectedLength);
    soundEngine.play('launch');
    if (dom.btnStartGame) dom.btnStartGame.disabled = true;

    try {
        const res = await escapeApi.startGame({
            theme: state.selectedTheme,
            count: state.selectedLength
        });
        console.log("[DEBUG] startGame response:", res);

        if (res && res.success) {
            state.mode = 'PLAYING';
            state.gameStartTime = res.startTime || Date.now();
            state.timerPenaltyMs = 0;
            state.currentStage = res.stage || 1;
            state.totalStages = res.totalStages || state.selectedLength;
            state.activeTaskId = res.taskId || `TSK-01`;
            state.activePuzzleType = res.puzzleType || '';
            state.hintsUsedForCurrent = 0;
            state.unlockedHints = [];

            // Switch view
            dom.viewLaunchPicker.classList.add('hidden');
            dom.viewActiveConsole.classList.remove('hidden');

            updateHUD();
            startTimer();

            // Append initial telemetry logs
            clearLog();
            await appendLog("========================================", "separator");
            await appendLog(`>>> OPERATION ENGAGED: ${dom.hudTitle.textContent} <<<`, "system-msg");
            await appendLog(`>>> STAGE 1 OF ${state.totalStages} | TASK ID: ${state.activeTaskId} <<<`, "system-msg");
            await appendLog(">>> TASK ASSETS DISPATCHED TO THERMAL PRINTER <<<", "scanned-msg");
            await appendLog("Examine thermal receipt and enter decoded passcode below.", "system-msg");
            await appendLog("----------------------------------------", "separator");

            soundEngine.play('print');
        } else {
            console.error("[DEBUG] startGame returned failure or invalid response:", res);
        }
    } catch (e) {
        console.error("Failed to launch mission:", e);
    } finally {
        isLaunching = false;
        if (dom.btnStartGame) dom.btnStartGame.disabled = false;
    }
}

// ========================================================
// MASTER CLOCK & PENALTY TIMER
// ========================================================
function startTimer() {
    if (state.timerInterval) clearInterval(state.timerInterval);

    state.timerInterval = setInterval(() => {
        if (state.gameStartTime) {
            const elapsedMs = (Date.now() - state.gameStartTime) + state.timerPenaltyMs;
            const minutes = Math.floor(elapsedMs / 60000);
            const seconds = Math.floor((elapsedMs % 60000) / 1000);
            const tenths = Math.floor((elapsedMs % 1000) / 100);

            const timeStr = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}:${tenths}`;
            dom.timerDisplay.textContent = timeStr;
        } else {
            dom.timerDisplay.textContent = "00:00:0";
        }
    }, 100);
}

function addTimePenalty(penaltyMs = 60000) {
    state.timerPenaltyMs += penaltyMs;
    const penaltyMins = Math.floor(state.timerPenaltyMs / 60000);
    dom.penaltyBadge.textContent = `+${penaltyMins}:00 PENALTY`;
    dom.penaltyBadge.classList.remove('hidden');

    // Trigger visual flash
    dom.penaltyOverlay.classList.remove('hidden');
    soundEngine.play('penalty');

    setTimeout(() => {
        dom.penaltyOverlay.classList.add('hidden');
    }, 1600);
}

// ========================================================
// HUD UPDATE & STAGE PROGRESS
// ========================================================
function updateHUD() {
    dom.panelStageBadge.textContent = `STAGE ${state.currentStage} / ${state.totalStages}`;
    dom.activeTaskPill.textContent = state.activeTaskId ? `TASK: ${state.activeTaskId}` : 'TASK: READY';

    const pct = Math.min(100, Math.round(((state.currentStage - 1) / state.totalStages) * 100));
    dom.progressBarFill.style.width = `${pct}%`;

    // Hints available for current task
    const remainingHints = Math.max(0, state.maxHintsPerPuzzle - state.hintsUsedForCurrent);
    dom.hintCounterBadge.textContent = String(remainingHints);
    updateHintDrawerUI();
}

// ========================================================
// TACTILE CODE INPUT DECK & KEYPAD
// ========================================================
function setupInputDeck() {
    // Mode Switch Tabs
    dom.tabNumeric.addEventListener('click', () => {
        soundEngine.play('click');
        dom.tabNumeric.classList.add('active');
        dom.tabAlphabet.classList.remove('active');
        dom.deckNumeric.classList.remove('hidden');
        dom.deckAlphabet.classList.add('hidden');
    });

    dom.tabAlphabet.addEventListener('click', () => {
        soundEngine.play('click');
        dom.tabAlphabet.classList.add('active');
        dom.tabNumeric.classList.remove('active');
        dom.deckAlphabet.classList.remove('hidden');
        dom.deckNumeric.classList.add('hidden');
    });

    // Touch Keypad Click / Touch handlers
    document.querySelectorAll('.key-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            handleKeyAction(btn);
        });
    });

    // Physical Keyboard / Barcode Scanner input
    window.addEventListener('keydown', (e) => {
        if (state.isLocked) return;
        soundEngine.init();

        const currentTime = Date.now();
        const timeDiff = currentTime - state.lastKeyTime;

        if (e.key === 'Enter') {
            submitCurrentCode();
        } else if (e.key === 'Backspace') {
            soundEngine.play('type');
            state.inputBuffer = state.inputBuffer.slice(0, -1);
            updateCodeDisplay();
        } else if (e.key === 'Escape') {
            closeAllDrawers();
        } else if (e.key.length === 1 && !e.ctrlKey && !e.altKey && !e.metaKey) {
            // Scanner check
            if (state.inputBuffer.length > 0 && timeDiff < 60) {
                state.isScannerInput = true;
            } else if (state.inputBuffer.length === 0) {
                state.isScannerInput = false;
            }

            state.inputBuffer += e.key.toUpperCase();
            soundEngine.play('type');
            updateCodeDisplay();

            if (state.isScannerInput) {
                if (state.scannerTimer) clearTimeout(state.scannerTimer);
                state.scannerTimer = setTimeout(() => {
                    submitCurrentCode(true);
                }, 400);
            }
        }

        state.lastKeyTime = currentTime;
    });
}

function handleKeyAction(btn) {
    if (state.isLocked) return;

    const key = btn.dataset.key;
    const action = btn.dataset.action;

    if (key) {
        soundEngine.play('type');
        state.inputBuffer += key;
        updateCodeDisplay();
    } else if (action === 'backspace') {
        soundEngine.play('type');
        state.inputBuffer = state.inputBuffer.slice(0, -1);
        updateCodeDisplay();
    } else if (action === 'clear') {
        soundEngine.play('type');
        state.inputBuffer = '';
        updateCodeDisplay();
    } else if (action === 'submit') {
        submitCurrentCode();
    }
}

function updateCodeDisplay() {
    dom.codeDisplayText.textContent = state.inputBuffer;
    dom.codeStatusMsg.textContent = state.inputBuffer.length > 0
        ? `READY TO AUTHENTICATE (${state.inputBuffer.length} CHARS)`
        : 'AWAITING CODE INPUT OR SCAN';
}

async function submitCurrentCode(isScan = false) {
    const code = state.inputBuffer.trim();
    if (!code) return;

    state.isLocked = true;
    soundEngine.play('submit');
    dom.codeStatusMsg.textContent = isScan ? 'VALIDATING SCAN PACKET...' : 'AUTHENTICATING CODE...';

    await appendLog(`> ${code}`, "menu-line");

    try {
        const result = await escapeApi.submitCode(code);
        state.inputBuffer = '';
        updateCodeDisplay();

        if (result.startTime) {
            state.gameStartTime = result.startTime;
        }

        if (result.success) {
            if (result.isHint) {
                if (result.penaltyMs) addTimePenalty(result.penaltyMs);
                await appendLog(`⚠️ ${result.message}`, "warning-msg");
            } else if (result.isHelp || result.isStatus) {
                if (result.lines) {
                    for (const l of result.lines) await appendLog(l, "menu-line");
                }
            } else if (result.isAnswerSheet) {
                soundEngine.play('print');
                await appendLog(`📋 ${result.message}`, "system-msg");
            } else {
                // Puzzle Solved!
                soundEngine.play('success');
                await appendLog(`✓ ACCESS GRANTED: ${result.message}`, "success-msg");

                if (result.gameComplete) {
                    dom.progressBarFill.style.width = '100%';
                    await appendLog("========================================", "separator");
                    await appendLog("🏆 MISSION ACCOMPLISHED! ALL SYSTEMS SECURED. 🏆", "success-msg");
                    await appendLog(`FINAL TIME: ${dom.timerDisplay.textContent}`, "system-msg");
                    clearInterval(state.timerInterval);
                } else if (result.stage) {
                    state.currentStage = result.stage;
                    state.activeTaskId = result.taskId || `TSK-${String(state.currentStage).padStart(2, '0')}`;
                    state.hintsUsedForCurrent = 0;
                    state.unlockedHints = [];

                    updateHUD();
                    await appendLog(`>>> STAGE ${state.currentStage} OF ${state.totalStages} ACTIVATED <<<`, "system-msg");
                    await appendLog(`>>> TASK ${state.activeTaskId} DISPATCHED TO PRINTER <<<`, "scanned-msg");
                    soundEngine.play('print');
                }
            }
        } else if (result.isTaskScan) {
            soundEngine.play('click');
            state.activeTaskId = result.taskId || code;
            updateHUD();
            await appendLog(`>> TASK IDENTIFIED: ${result.message}`, "scanned-msg");
        } else {
            soundEngine.play('error');
            dom.codeStatusMsg.textContent = 'ACCESS DENIED: INVALID CODE';
            await appendLog(`✗ ACCESS DENIED: ${result.message || 'INVALID CODE'}`, "error-msg");
        }
    } catch (err) {
        soundEngine.play('error');
        console.error("Submission error:", err);
        await appendLog("COMMUNICATION ERROR.", "error-msg");
    } finally {
        state.isLocked = false;
        state.isScannerInput = false;
    }
}

// ========================================================
// TERMINAL TELEMETRY LOG
// ========================================================
async function appendLog(text, className = "system-msg") {
    const entry = document.createElement('div');
    entry.className = `log-entry ${className}`;
    entry.textContent = text;
    dom.logContainer.appendChild(entry);
    dom.logContainer.scrollTop = dom.logContainer.scrollHeight;
}

function clearLog() {
    dom.logContainer.innerHTML = '';
}

// ========================================================
// INTERACTIVE HINT DRAWER
// ========================================================
function setupHintDrawer() {
    dom.btnHintDrawer.addEventListener('click', () => {
        soundEngine.play('click');
        openHintDrawer();
    });

    dom.btnCloseDrawer.addEventListener('click', () => {
        soundEngine.play('click');
        closeHintDrawer();
    });

    dom.drawerBackdrop.addEventListener('click', () => {
        closeAllDrawers();
    });

    dom.btnUnlockHint1.addEventListener('click', async () => {
        await unlockHint(1);
    });

    dom.btnUnlockHint2.addEventListener('click', async () => {
        await unlockHint(2);
    });
}

function openHintDrawer() {
    dom.hintDrawer.classList.add('open');
    dom.drawerBackdrop.classList.remove('hidden');
    updateHintDrawerUI();
}

function closeHintDrawer() {
    dom.hintDrawer.classList.remove('open');
    dom.drawerBackdrop.classList.add('hidden');
}

function closeAllDrawers() {
    closeHintDrawer();
    dom.supervisorModal.classList.add('hidden');
}

async function unlockHint(hintIndex) {
    try {
        const res = await escapeApi.requestHint(hintIndex);

        if (res && res.success) {
            if (res.penaltyMs) {
                addTimePenalty(res.penaltyMs);
            }
            state.hintsUsedForCurrent = res.hintsUsed || hintIndex;
            state.unlockedHints = res.unlockedHints || [];

            updateHUD();
            await appendLog(`💡 ${res.message}`, "warning-msg");
            if (res.clue) {
                await appendLog(`INTEL: ${res.clue}`, "scanned-msg");
            }
        } else if (res && res.message) {
            soundEngine.play('error');
            await appendLog(`⚠️ ${res.message}`, "warning-msg");
        }
    } catch (e) {
        console.error("Hint unlock error:", e);
    }
}

function updateHintDrawerUI() {
    // Hint 1 Card state
    if (state.hintsUsedForCurrent >= 1) {
        dom.hintCard1.classList.add('unlocked');
        dom.hint1Status.textContent = 'UNLOCKED';
        dom.hint1Status.style.color = 'var(--theme-primary)';
        dom.btnUnlockHint1.disabled = true;
        dom.btnUnlockHint1.textContent = 'HINT 1 UNLOCKED';

        const h1 = state.unlockedHints.find(h => h.hintNumber === 1);
        dom.hint1Content.innerHTML = h1 ? `<strong>CLUE:</strong> ${h1.text}` : 'Hint intel unlocked on console.';

        // Enable Hint 2 button if not yet used
        if (state.hintsUsedForCurrent < 2) {
            dom.btnUnlockHint2.disabled = false;
            dom.hint2Status.textContent = 'AVAILABLE (+1:00 PENALTY)';
            dom.hint2Status.style.color = 'var(--theme-warning)';
        }
    } else {
        dom.hintCard1.classList.remove('unlocked');
        dom.hint1Status.textContent = 'LOCKED';
        dom.hint1Status.style.color = '#888888';
        dom.btnUnlockHint1.disabled = false;
        dom.btnUnlockHint1.textContent = 'UNLOCK HINT 1 (+1:00 PENALTY)';
        dom.hint1Content.innerHTML = '<div class="hint-lock-placeholder">Tactical intelligence ready for decryption.</div>';

        dom.btnUnlockHint2.disabled = true;
        dom.hint2Status.textContent = 'LOCKED (UNLOCK HINT 1 FIRST)';
        dom.hint2Status.style.color = '#888888';
    }

    // Hint 2 Card state
    if (state.hintsUsedForCurrent >= 2) {
        dom.hintCard2.classList.add('unlocked');
        dom.hint2Status.textContent = 'UNLOCKED';
        dom.hint2Status.style.color = 'var(--theme-alert)';
        dom.btnUnlockHint2.disabled = true;
        dom.btnUnlockHint2.textContent = 'DIRECT REVEAL COMPLETED';

        const h2 = state.unlockedHints.find(h => h.hintNumber === 2);
        dom.hint2Content.innerHTML = h2 ? `<strong>🔓 SECURITY BYPASS:</strong> ${h2.text}` : 'Direct reveal active.';
    } else if (state.hintsUsedForCurrent < 1) {
        dom.hintCard2.classList.remove('unlocked');
        dom.btnUnlockHint2.disabled = true;
        dom.hint2Content.innerHTML = '<div class="hint-lock-placeholder">Direct security bypass key available once Hint 1 is analyzed.</div>';
    }
}

// ========================================================
// SUPERVISOR CONTROLS
// ========================================================
function setupSupervisorControls() {
    dom.btnSupervisor.addEventListener('click', () => {
        soundEngine.play('click');
        dom.supervisorModal.classList.remove('hidden');
    });

    dom.btnCloseSupervisor.addEventListener('click', () => {
        soundEngine.play('click');
        dom.supervisorModal.classList.add('hidden');
    });

    dom.btnSupAnswers.addEventListener('click', async () => {
        soundEngine.play('click');
        const res = await escapeApi.printAnswerSheet();
        soundEngine.play('print');
        await appendLog(`📋 ${res.message}`, "system-msg");
        dom.supervisorModal.classList.add('hidden');
    });

    dom.btnSupTestprint.addEventListener('click', async () => {
        soundEngine.play('click');
        await escapeApi.testPrint();
        soundEngine.play('print');
        await appendLog("🖨️ TEST DIAGNOSTIC RECEIPT DISPATCHED.", "system-msg");
        dom.supervisorModal.classList.add('hidden');
    });

    dom.btnSupTheme.addEventListener('click', () => {
        soundEngine.play('click');
        dom.supervisorModal.classList.add('hidden');
        dom.viewActiveConsole.classList.add('hidden');
        dom.viewLaunchPicker.classList.remove('hidden');
        state.mode = 'CONFIG';
    });
}

// ========================================================
// REPRINT RECEIPT & AUDIO TOGGLE
// ========================================================
function setupActionButtons() {
    dom.btnReprintReceipt.addEventListener('click', async () => {
        soundEngine.play('click');
        try {
            const res = await escapeApi.reprintCurrent();
            soundEngine.play('print');
            await appendLog(`🖨️ ${res.message || 'REPRINTING TASK RECEIPT...'}`, "system-msg");
        } catch (e) {
            console.error("Reprint error:", e);
        }
    });

    dom.btnAudioToggle.addEventListener('click', () => {
        const isMuted = soundEngine.toggleMute();
        dom.audioIcon.textContent = isMuted ? '🔇' : '🔊';
        if (!isMuted) soundEngine.play('click');
    });

    dom.btnStartGame.addEventListener('click', () => {
        launchMission();
    });
}

// ========================================================
// MAIN BOOTSTRAP
// ========================================================
let isAppInitialized = false;
async function initApp() {
    if (isAppInitialized) return;
    isAppInitialized = true;
    console.log("[DEBUG] initApp starting, document.readyState:", document.readyState);

    setupLengthCards();
    setupInputDeck();
    setupHintDrawer();
    setupSupervisorControls();
    setupActionButtons();

    await initThemes();

    // Unlock audio on initial user touch or click
    window.addEventListener('pointerdown', () => {
        soundEngine.init();
    }, { once: true });
}

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
