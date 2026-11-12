const escapePrinter = require('./printer');
const puzzleFactory = require('./puzzle-factory');
const receiptRenderer = require('./receipt-renderer');
const configManager = require('./config-manager');

class GameManager {
    constructor() {
        this.currentStage = 0;
        this.startTime = null;
        this.puzzles = [];
        this.mode = 'CONFIG'; // 'CONFIG' or 'PLAYING'
        this.totalPuzzles = 0;
        // Hint system
        this.hintsUsed = {}; // { puzzleId: count }
        this.maxHintsPerPuzzle = 2;
        this.hintPenaltyMs = 60000; // 1 minute per hint
        this.totalHintPenalty = 0;

        // Random flavor events
        this.flavorEvents = [];
        this.pendingRevealConfirmation = false;
    }

    async init() {
        console.log("GameManager Initialized");
        this.currentStage = 0;
        this.puzzles = [];
        this.mode = 'CONFIG';
        this.totalPuzzles = 0;
        this.startTime = null;
        this.hintsUsed = {};
        this.totalHintPenalty = 0;
        this.pendingRevealConfirmation = false;

        // Clear any pending flavor events
        this.flavorEvents.forEach(id => clearTimeout(id));
        this.flavorEvents = [];
    }

    getMenuText() {
        return [
            "╔═══════════════════════════════╗",
            "║     SELECT MISSION LENGTH     ║",
            "╠═══════════════════════════════╣",
            "║  [5]  SHORT    ~25 min        ║",
            "║  [10] MEDIUM   ~50 min        ║",
            "║  [15] LONG     ~75 min        ║",
            "║  [20] EXPERT   ~100 min       ║",
            "╚═══════════════════════════════╝",
            "",
            "Select length on tablet or enter number..."
        ];
    }

    getHelpText() {
        return [
            "╔═══════════════════════════════╗",
            "║       AVAILABLE COMMANDS      ║",
            "╠═══════════════════════════════╣",
            "║  HINT     - Request a clue    ║",
            "║            (+1 min penalty)   ║",
            "║  STATUS   - View progress     ║",
            "║  HELP     - Show this menu    ║",
            "║  ANSWERS  - Print answer key  ║",
            "║            (supervisor only)  ║",
            "╚═══════════════════════════════╝"
        ];
    }

    async preparePuzzleData(puzzle) {
        if (puzzle.prepared && puzzle.renderData) {
            return puzzle.renderData;
        }

        const originalType = puzzle.originalType || puzzle.type;
        let renderData = {
            mazeData: null,
            foldingData: null,
            soundData: null,
            cipherData: null,
            asciiData: null,
            wordSearchData: null,
            symbolMathData: null,
            sequenceData: null,
            riddleData: null,
            anagramData: null,
            sudokuData: null,
            microTextData: null,
            spotDiffData: null,
            wordLadderData: null,
            rebusData: null,
            mirrorData: null,
            polybiusData: null,
            tactileData: null,
            nonogramData: null,
            clockData: null,
            dropQuoteData: null,
            kakuroData: null,
            hashiData: null,
            scytaleData: null,
            transparencyData: null,
            edgeMatchData: null
        };

        try {
            if (originalType === 'MAZE_VERTICAL') {
                const res = await puzzleFactory.generate('MAZE_VERTICAL', { answer: puzzle.answerCode });
                renderData.mazeData = res.mazeData;
            } else if (originalType === 'FOLDING') {
                const res = await puzzleFactory.generate('FOLDING', { code: puzzle.answerCode });
                renderData.foldingData = res.foldingData;
                if (res.answer) puzzle.answerCode = res.answer;
            } else if (originalType === 'SOUND_WAVE') {
                const res = await puzzleFactory.generate('SOUND_WAVE', { frequency: 440 + Math.random() * 440 });
                renderData.soundData = res.soundData;
                puzzle.metadata = { type: 'SOUND_WAVE', frequency: 440 };
            } else if (originalType === 'CIPHER') {
                const res = await puzzleFactory.generate('CIPHER', {
                    text: puzzle.answerCode,
                    variant: puzzle.variant || 'PIGPEN'
                });
                renderData.cipherData = res.cipherData;
            } else if (originalType === 'ASCII') {
                const res = await puzzleFactory.generate('ASCII', puzzle.config);
                renderData.asciiData = res.asciiData;
                if (res.asciiData && res.asciiData.answer) puzzle.answerCode = res.asciiData.answer;
            } else if (originalType === 'WORD_SEARCH') {
                const res = await puzzleFactory.generate('WORD_SEARCH', { answer: puzzle.answerCode });
                renderData.wordSearchData = res.wordSearchData;
            } else if (originalType === 'SYMBOL_MATH') {
                const res = await puzzleFactory.generate('SYMBOL_MATH', {});
                renderData.symbolMathData = res.symbolMathData;
                puzzle.answerCode = String(res.symbolMathData.answer);
            } else if (originalType === 'NUMBER_SEQUENCE') {
                const res = await puzzleFactory.generate('NUMBER_SEQUENCE', {});
                renderData.sequenceData = res.sequenceData;
                puzzle.answerCode = String(res.sequenceData.answer);
            } else if (originalType === 'RIDDLE') {
                const res = await puzzleFactory.generate('RIDDLE', {});
                renderData.riddleData = res.riddleData;
                puzzle.answerCode = res.answer || res.riddleData.answer;
            } else if (originalType === 'ANAGRAM') {
                const res = await puzzleFactory.generate('ANAGRAM', { answer: puzzle.answerCode });
                renderData.anagramData = res.anagramData;
                if (res.anagramData && res.anagramData.answer) puzzle.answerCode = res.anagramData.answer;
            } else if (originalType === 'MINI_SUDOKU') {
                const res = await puzzleFactory.generate('MINI_SUDOKU', {});
                renderData.sudokuData = res.sudokuData;
                puzzle.answerCode = String(res.sudokuData.answer);
            } else if (originalType === 'MICRO_TEXT') {
                const res = await puzzleFactory.generate('MICRO_TEXT', { answer: puzzle.answerCode });
                renderData.microTextData = res.microTextData;
            } else if (originalType === 'SPOT_DIFF') {
                const res = await puzzleFactory.generate('SPOT_DIFF', {});
                renderData.spotDiffData = res.spotDiffData;
                puzzle.answerCode = res.spotDiffData.answer;
            } else if (originalType === 'WORD_LADDER') {
                const res = await puzzleFactory.generate('WORD_LADDER', {});
                renderData.wordLadderData = res.wordLadderData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'REBUS') {
                const res = await puzzleFactory.generate('REBUS', {});
                renderData.rebusData = res.rebusData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'MIRROR') {
                const res = await puzzleFactory.generateMirrorPuzzle({});
                renderData.mirrorData = res.mirrorData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'POLYBIUS') {
                const res = await puzzleFactory.generatePolybiusPuzzle({});
                renderData.polybiusData = res.polybiusData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'TACTILE') {
                const res = await puzzleFactory.generateBrailleMorsePuzzle({});
                renderData.tactileData = res.tactileData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'NONOGRAM') {
                const res = await puzzleFactory.generateNonogramPuzzle({});
                renderData.nonogramData = res.nonogramData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'CLOCK') {
                const res = await puzzleFactory.generateClockPuzzle({});
                renderData.clockData = res.clockData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'DROP_QUOTE') {
                const res = await puzzleFactory.generateDropQuotePuzzle({});
                renderData.dropQuoteData = res.dropQuoteData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'KAKURO') {
                const res = await puzzleFactory.generateKakuroPuzzle({});
                renderData.kakuroData = res.kakuroData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'HASHI') {
                const res = await puzzleFactory.generateHashiPuzzle({});
                renderData.hashiData = res.hashiData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'SCYTALE') {
                const res = await puzzleFactory.generateScytalePuzzle({});
                renderData.scytaleData = res.scytaleData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'TRANSPARENCY') {
                const res = await puzzleFactory.generateTransparencyPuzzle({});
                renderData.transparencyData = res.transparencyData;
                puzzle.answerCode = res.answer;
            } else if (originalType === 'EDGE_MATCH') {
                const res = await puzzleFactory.generateEdgeMatchPuzzle({});
                renderData.edgeMatchData = res.edgeMatchData;
                puzzle.answerCode = res.answer;
            }
        } catch (err) {
            console.error(`Error preparing puzzle data for ${originalType}:`, err);
        }

        puzzle.renderData = renderData;
        puzzle.prepared = true;
        return renderData;
    }

    async generateRandomGame(count) {
        console.log(`Generating Game with ${count} puzzles...`);
        this.puzzles = [];
        this.totalPuzzles = count;
        this.hintsUsed = {};
        this.totalHintPenalty = 0;

        const puzzlePool = {
            easy: ['RIDDLE', 'FOLDING', 'NUMBER_SEQUENCE', 'ANAGRAM', 'MIRROR', 'CLOCK', 'HASHI', 'SCYTALE'],
            medium: ['MAZE_VERTICAL', 'WORD_SEARCH', 'SYMBOL_MATH', 'SPOT_DIFF', 'POLYBIUS', 'DROP_QUOTE', 'EDGE_MATCH'],
            hard: ['CIPHER', 'MINI_SUDOKU', 'ASCII', 'SOUND_WAVE', 'TACTILE', 'NONOGRAM', 'KAKURO', 'TRANSPARENCY']
        };

        const cipherVariants = ['PIGPEN', 'CAESAR', 'ICON'];
        let lastType = null;

        for (let i = 0; i < count; i++) {
            let difficulty;
            const progress = i / count;
            if (progress < 0.25) difficulty = 'easy';
            else if (progress < 0.6) difficulty = 'medium';
            else difficulty = 'hard';

            let pool = [...puzzlePool[difficulty]];
            if (lastType && pool.includes(lastType) && pool.length > 1) {
                pool = pool.filter(t => t !== lastType);
            }
            const type = pool[Math.floor(Math.random() * pool.length)];
            lastType = type;

            let finalAnswer = this.generateRandomCode();
            let puzzleConfig = {};

            const taskId = `TSK-${String(i + 1).padStart(2, '0')}-${type.substring(0, 3)}`;

            let puzzle = {
                id: `stage_${i + 1}`,
                taskId: taskId,
                type: type,
                originalType: type,
                difficulty: difficulty,
                answerCode: finalAnswer,
                printLabel: `TASK ${i + 1} / ${count}`,
                clueText: this.getScrubbedClueText(type),
                config: puzzleConfig
            };

            if (type === 'CIPHER') {
                puzzle.variant = cipherVariants[Math.floor(Math.random() * cipherVariants.length)];
                if (puzzle.variant === 'PIGPEN') puzzle.clueText = "VISUAL ENCRYPTION DETECTED: PIGPEN CIPHER.";
                if (puzzle.variant === 'ICON') puzzle.clueText = "SYMBOLIC DATA STREAM.";
                if (puzzle.variant === 'CAESAR') puzzle.clueText = "CAESAR TEXT SHIFT DETECTED.";
            }

            // Pre-prepare data so answer is resolved immediately
            await this.preparePuzzleData(puzzle);
            this.puzzles.push(puzzle);
        }

        console.log("Game Generated Config:", this.puzzles.map(p => `${p.type}[${p.difficulty}] -> ${p.answerCode}`).join(', '));
    }

    generateRandomCode() {
        const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let code = "";
        for (let i = 0; i < 5; i++) {
            code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return code;
    }

    getScrubbedClueText(type) {
        const clues = {
            'MAZE_VERTICAL': "FOLLOW THE LABYRINTH PATH TO COLLECT CIPHER LETTERS.",
            'FOLDING': "FOLD RECEIPT PRECISELY ALONG DOTTED LINE TO RECONSTRUCT THE WORD.",
            'SOUND_WAVE': "ANALYZE FREQUENCY SPECTRUM TO CALIBRATE SIGNAL.",
            'CIPHER': "DECRYPT THE ENCRYPTED SIGNAL ON RECEIPT.",
            'ASCII': "IDENTIFY THE MONOCHROME SILHOUETTE.",
            'WORD_SEARCH': "FIND ALL LISTED WORDS; UNUSED LETTERS FORM THE PASSCODE.",
            'SYMBOL_MATH': "SOLVE THE EQUATION SYSTEM TO UNLOCK THE NUMBER.",
            'NUMBER_SEQUENCE': "CALCULATE THE PATTERN AND ENTER THE NEXT VALUE.",
            'RIDDLE': "DECIPHER THE CLASSIFIED ENIGMA.",
            'ANAGRAM': "UNSCRAMBLE THE LETTERS TO REVEAL THE CODEWORD.",
            'MINI_SUDOKU': "COMPLETE THE GRID. ENTER THE TARGET DIGIT.",
            'MICRO_TEXT': "OBSERVE CLOSELY. HIDDEN MICRO-PRINT DETECTED.",
            'SPOT_DIFF': "COMPARE CODE BLOCKS AND EXTRACT ANOMALIES.",
            'MIRROR': "HOLD TO A MIRROR TO REVEAL THE HIDDEN PASSCODE.",
            'POLYBIUS': "DECODE ROW-COLUMN COORDINATES FROM THE CIPHER MATRIX.",
            'TACTILE': "DECODE TACTILE DOTS/DASHES USING THE PROVIDED KEY.",
            'NONOGRAM': "SHADE THE GRID CELLS ACCORDING TO CLUES TO REVEAL OBJECT.",
            'CLOCK': "TRANSLATE CLOCK HAND ANGLES INTO LETTERS.",
            'DROP_QUOTE': "LETTERS DROP VERTICALLY INTO THE PUZZLE SLOTS.",
            'KAKURO': "SUM THE CROSSING DIGITS ACCORDING TO ROW/COL TARGETS.",
            'HASHI': "CONNECT ISLAND BRIDGES TO COMPLETE THE NETWORK.",
            'SCYTALE': "CUT STRIP AND WRAP AROUND PENCIL TO REALIGN TEXT.",
            'TRANSPARENCY': "CUT BOTH PANELS AND OVERLAY AGAINST LIGHT.",
            'EDGE_MATCH': "CUT ALL 9 TILES. MATCH ADJACENT EDGES IN A 3x3 GRID."
        };
        return clues[type] || "SOLVE PUZZLE ON RECEIPT TO PROCEED.";
    }

    getCurrentPuzzle() {
        if (this.currentStage < this.puzzles.length) {
            return this.puzzles[this.currentStage];
        }
        return null;
    }

    async deliverPuzzle(puzzle, isReprint = false) {
        try {
            const barcode = await puzzleFactory.generateBarcode(puzzle.taskId);
            const renderData = await this.preparePuzzleData(puzzle);

            const imageBuffer = await receiptRenderer.renderReceipt({
                missionName: puzzle.printLabel,
                clueText: puzzle.clueText,
                timeElapsed: this.getElapsedTime(),
                teamName: configManager.get('teamName'),
                barcodeImage: barcode,
                ...renderData
            });

            puzzle.imageBuffer = imageBuffer;
            puzzle.type = 'image';

            try {
                await escapePrinter.printPuzzle(puzzle);
            } catch (pErr) {
                console.warn("Printer print error (non-fatal):", pErr ? pErr.message : pErr);
            }
        } catch (err) {
            console.error("Delivery / Rendering Failed:", err);
        }
    }

    async reprintCurrentPuzzle() {
        const puzzle = this.getCurrentPuzzle();
        if (!puzzle) {
            return { success: false, message: "NO ACTIVE PUZZLE TO REPRINT." };
        }
        await this.deliverPuzzle(puzzle, true);
        return {
            success: true,
            message: `REPRINTING TASK ${puzzle.taskId}...`,
            taskId: puzzle.taskId
        };
    }

    async submitAnswer(code) {
        const normalizedCode = code.trim().toUpperCase();

        // --- ANSWER REVEAL CONFIRMATION ---
        if (this.pendingRevealConfirmation) {
            if (['Y', 'YES', 'SURE', 'OK', 'CONFIRM'].includes(normalizedCode)) {
                this.pendingRevealConfirmation = false;
                return await this.revealAnswer();
            } else if (['N', 'NO', 'CANCEL'].includes(normalizedCode)) {
                this.pendingRevealConfirmation = false;
                return { success: false, message: "HINT REVEAL CANCELLED." };
            } else {
                return {
                    success: false,
                    isHint: true,
                    message: "WARNING: HINT 2 REVEALS THE EXACT ANSWER CODE.\nTYPE 'YES' TO CONFIRM (+1:00 PENALTY) OR 'NO' TO CANCEL."
                };
            }
        }

        // --- CONFIG MODE ---
        if (this.mode === 'CONFIG') {
            const validCounts = ['5', '10', '15', '20'];
            if (validCounts.includes(normalizedCode)) {
                const count = parseInt(normalizedCode);
                console.log(`Config Selected: ${count} Puzzles`);
                await this.generateRandomGame(count);

                this.mode = 'PLAYING';
                this.startTime = Date.now();
                this.currentStage = 0;
                this.pendingRevealConfirmation = false;

                // Schedule Random Flavor Events
                this.scheduleRandomEvents(count);

                // Deliver First Puzzle
                const nextPuzzle = this.getCurrentPuzzle();
                if (nextPuzzle) {
                    await this.deliverPuzzle(nextPuzzle);
                    return {
                        success: true,
                        message: "MISSION INITIATED. TASK 1 DISPATCHED TO THERMAL PRINTER.",
                        stage: 1,
                        totalStages: this.totalPuzzles,
                        startTime: this.startTime,
                        taskId: nextPuzzle.taskId,
                        puzzleType: nextPuzzle.originalType || nextPuzzle.type
                    };
                }
            } else {
                return {
                    success: false,
                    message: "INVALID SELECTION. PLEASE CHOOSE 5, 10, 15, OR 20."
                };
            }
        }

        // --- SPECIAL COMMANDS ---
        if (normalizedCode === 'HINT') {
            return await this.requestHint();
        }

        if (normalizedCode === 'ANSWERS' || normalizedCode === 'ANSWERSHEET') {
            return await this.printParentAnswerSheet();
        }

        if (normalizedCode === 'HELP') {
            return {
                success: true,
                isHelp: true,
                lines: this.getHelpText(),
                message: "HELP MENU"
            };
        }

        if (normalizedCode === 'STATUS') {
            const puzzle = this.getCurrentPuzzle();
            const progress = puzzle ? `Stage ${this.currentStage + 1} of ${this.totalPuzzles}` : "Complete";
            const elapsed = this.getElapsedTime(true);
            const penalties = Math.floor(this.totalHintPenalty / 60000);

            return {
                success: true,
                isStatus: true,
                lines: [
                    "╔═══════════════════════════════╗",
                    "║         MISSION STATUS        ║",
                    "╠═══════════════════════════════╣",
                    `║  Progress: ${progress.padEnd(18)} ║`,
                    `║  Time: ${elapsed.padEnd(22)} ║`,
                    `║  Penalties: +${penalties} min${' '.repeat(14 - String(penalties).length)}║`,
                    "╚═══════════════════════════════╝"
                ],
                message: "STATUS"
            };
        }

        const puzzle = this.getCurrentPuzzle();
        if (!puzzle) {
            return { success: false, message: "NO ACTIVE PUZZLE." };
        }

        // Check for Task ID Scan (Barcode)
        if (normalizedCode === puzzle.taskId) {
            return {
                success: false,
                isTaskScan: true,
                message: `TASK ${puzzle.taskId} VERIFIED. AWAITING SOLUTION ENTRY.`,
                metadata: puzzle.metadata,
                taskId: puzzle.taskId
            };
        }

        // Standard answer check
        if (normalizedCode === puzzle.answerCode) {
            this.currentStage++;
            this.pendingRevealConfirmation = false;
            const nextPuzzle = this.getCurrentPuzzle();

            if (nextPuzzle) {
                await this.deliverPuzzle(nextPuzzle);
                return {
                    success: true,
                    message: "SECURITY CLEARANCE ACCEPTED. NEXT MISSION DATA DISPATCHED.",
                    stage: this.currentStage + 1,
                    totalStages: this.totalPuzzles,
                    startTime: this.startTime,
                    taskId: nextPuzzle.taskId,
                    puzzleType: nextPuzzle.originalType || nextPuzzle.type
                };
            } else {
                // Game Over - Win
                try {
                    await escapePrinter.printCustom("MISSION ACCOMPLISHED!\n\nALL CODES SOLVED.\nFINAL TIME: " + this.getElapsedTime() + "\n\nCONGRATULATIONS AGENTS.");
                } catch (e) {
                    console.warn("Print completion error:", e.message);
                }
                return {
                    success: true,
                    message: "ALL SECURITY PROTOCOLS BREACHED. MISSION COMPLETE!",
                    gameComplete: true,
                    finalTime: this.getElapsedTime()
                };
            }
        } else {
            return {
                success: false,
                message: "ACCESS DENIED. INVALID SECURITY CODE."
            };
        }
    }

    getElapsedTime(includePenalty = true) {
        if (!this.startTime) return "00:00";
        let diff = Date.now() - this.startTime;
        if (includePenalty) {
            diff += this.totalHintPenalty;
        }
        const minutes = Math.floor(diff / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);
        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    }

    getUnlockedHintsForCurrent() {
        const puzzle = this.getCurrentPuzzle();
        if (!puzzle) return [];
        const count = this.hintsUsed[puzzle.id] || 0;
        const list = [];
        if (count >= 1) {
            list.push({
                hintNumber: 1,
                title: "Tactical Intel",
                text: this.generateHintForPuzzle(puzzle, 1),
                isReveal: false
            });
        }
        if (count >= 2) {
            list.push({
                hintNumber: 2,
                title: "Security Bypass (Reveal)",
                text: `ANSWER CODE: ${puzzle.answerCode}`,
                isReveal: true
            });
        }
        return list;
    }

    async requestHint(specificHintIndex = null) {
        const puzzle = this.getCurrentPuzzle();
        if (!puzzle) {
            return { success: false, message: "NO ACTIVE PUZZLE." };
        }

        const puzzleId = puzzle.id;
        const usedCount = this.hintsUsed[puzzleId] || 0;

        // If specific hint 1 requested and already unlocked, return it without penalty
        if (specificHintIndex === 1 && usedCount >= 1) {
            return {
                success: true,
                isHint: true,
                hintNumber: 1,
                clue: this.generateHintForPuzzle(puzzle, 1),
                penaltyMs: 0,
                hintsUsed: usedCount,
                hintsRemaining: this.maxHintsPerPuzzle - usedCount,
                unlockedHints: this.getUnlockedHintsForCurrent(),
                message: "HINT 1 ALREADY UNLOCKED."
            };
        }

        // If specific hint 2 requested and already unlocked, return it without penalty
        if (specificHintIndex === 2 && usedCount >= 2) {
            return {
                success: true,
                isHint: true,
                isReveal: true,
                hintNumber: 2,
                clue: `ANSWER CODE: ${puzzle.answerCode}`,
                answerCode: puzzle.answerCode,
                penaltyMs: 0,
                hintsUsed: usedCount,
                hintsRemaining: 0,
                unlockedHints: this.getUnlockedHintsForCurrent(),
                message: "ANSWER ALREADY REVEALED."
            };
        }

        if (usedCount >= this.maxHintsPerPuzzle) {
            return {
                success: false,
                message: "NO MORE HINTS AVAILABLE FOR THIS PUZZLE (MAX 2 REACHED)."
            };
        }

        // Direct request for Hint 2 from Drawer UI: process reveal
        if (specificHintIndex === 2 || usedCount === 1) {
            if (specificHintIndex === 2) {
                // User directly unlocked Hint 2 via drawer
                return await this.revealAnswer();
            }
            this.pendingRevealConfirmation = true;
            return {
                success: true,
                isHint: true,
                pendingConfirmation: true,
                message: "WARNING: HINT 2 REVEALS THE EXACT ANSWER CODE.\nCONFIRM HINT 2? (+1:00 PENALTY)"
            };
        }

        // Default: deliver Hint 1
        return this.processHint(puzzleId, 1, puzzle, false);
    }

    async revealAnswer() {
        const puzzle = this.getCurrentPuzzle();
        if (!puzzle) return { success: false, message: "NO ACTIVE PUZZLE." };
        const puzzleId = puzzle.id;
        return this.processHint(puzzleId, 2, puzzle, true);
    }

    processHint(puzzleId, hintNumber, puzzle, isReveal = false) {
        this.hintsUsed[puzzleId] = hintNumber;
        this.totalHintPenalty += this.hintPenaltyMs;

        const timeBeforePenalty = this.getElapsedTime(false);
        const timeAfterPenalty = this.getElapsedTime(true);
        const hintsRemaining = this.maxHintsPerPuzzle - hintNumber;

        let hintText = "";
        let headerText = "";

        if (isReveal) {
            headerText = "🔓  ANSWER REVEALED  🔓";
            hintText = `THE ANSWER CODE IS: ${puzzle.answerCode}`;
        } else {
            headerText = "🔓 CLASSIFIED INTEL 🔓";
            hintText = this.generateHintForPuzzle(puzzle, hintNumber);
        }

        const screenLines = [
            "╔═══════════════════════════════╗",
            `║   ${headerText.padEnd(27).substring(0, 27)} ║`,
            "╠═══════════════════════════════╣",
            `║ HINT ${hintNumber} of ${this.maxHintsPerPuzzle}                    ║`,
            "╠═══════════════════════════════╣",
            "",
            ...hintText.split('\n').map(l => ` ${l}`),
            "",
            "╔═══════════════════════════════╗",
            "║ ⏱️  TIME PENALTY APPLIED       ║",
            "╠═══════════════════════════════╣",
            `║ Penalty: +1:00                ║`,
            `║ CURRENT TIME: ${timeAfterPenalty.padEnd(16)}║`,
            "╚═══════════════════════════════╝"
        ];

        return {
            success: true,
            isHint: true,
            isReveal: isReveal,
            hintNumber: hintNumber,
            clue: hintText,
            answerCode: isReveal ? puzzle.answerCode : null,
            penaltyMs: this.hintPenaltyMs,
            penaltySeconds: 60,
            totalPenaltySeconds: Math.floor(this.totalHintPenalty / 1000),
            message: `HINT ${hintNumber} DELIVERED (+1:00 PENALTY).`,
            lines: screenLines,
            hintsUsed: hintNumber,
            hintsRemaining: hintsRemaining,
            unlockedHints: this.getUnlockedHintsForCurrent(),
            newTime: timeAfterPenalty
        };
    }

    generateHintForPuzzle(puzzle, hintNumber) {
        const type = puzzle.originalType || puzzle.type;
        const answer = puzzle.answerCode;

        const hintsByType = {
            'MAZE_VERTICAL': [
                "Follow the white corridor from top START to bottom FINISH to collect letters in order.",
                `The maze passcode begins with: '${answer.substring(0, 2)}...'`
            ],
            'FOLDING': [
                "Fold the thermal receipt precisely on the dotted scissor line to align letter halves.",
                `The folded codeword has ${answer.length} letters and starts with '${answer[0]}'.`
            ],
            'SOUND_WAVE': [
                "Observe the audio frequency bars on the receipt and match them to the tone pitch.",
                `Try entering the code printed beneath the spectrum waveform.`
            ],
            'CIPHER': [
                "Use the decryption cheat sheet printed on the receipt. Check whether it has dots or squares.",
                `The cipher text begins with the letters '${answer.substring(0, 2)}...'`
            ],
            'ASCII': [
                "Step back and view the silhouette art as a physical real-world object.",
                `It is a common escape room object beginning with '${answer[0]}'.`
            ],
            'WORD_SEARCH': [
                "Cross off the listed words in the grid. The remaining unused letters spell the code.",
                `The code has ${answer.length} letters.`
            ],
            'SYMBOL_MATH': [
                "Each symbol stands for a fixed number. Substitute row by row to find the unknown value.",
                `The solution is an integer.`
            ],
            'NUMBER_SEQUENCE': [
                "Examine how each number changes (add, multiply, or Fibonacci sequence).",
                `The next number is ${parseInt(answer) > 50 ? 'greater than 50' : 'less than or equal to 50'}.`
            ],
            'RIDDLE': [
                "Think about what the riddle describes literally or metaphorically.",
                `The answer is a single word starting with '${answer[0]}' (${answer.length} letters).`
            ],
            'ANAGRAM': [
                "Unscramble each word row, then read the circled letter positions.",
                `The word begins with '${answer.substring(0, 2)}...'`
            ],
            'MINI_SUDOKU': [
                "Each row, column, and 2x2 quadrant must contain digits 1 through 4 exactly once.",
                `Look at the highlighted target cell.`
            ],
            'MICRO_TEXT': [
                "Look closely at the receipt log entries for tiny subscript characters.",
                `Examine the margins and line ends.`
            ],
            'SPOT_DIFF': [
                "Compare Block A and Block B column by column to spot altered characters.",
                `The anomalous characters spell the passcode.`
            ],
            'MIRROR': [
                "The text is horizontally mirrored. Hold the receipt up to a mirror or glass.",
                `Read the reversed sentence to find the capitalized codeword.`
            ],
            'POLYBIUS': [
                "First digit is the ROW (1-5), second digit is the COLUMN (1-5) in the grid.",
                `The first letter is '${answer[0]}'.`
            ],
            'TACTILE': [
                "Use the key box to translate each Braille dot cluster or Morse pulse into letters.",
                `The decoded message begins with '${answer[0]}'.`
            ],
            'NONOGRAM': [
                "Count filled cell runs. Rows and columns must match the numbers exactly.",
                `The shaded picture forms an iconic object: ${answer}.`
            ],
            'CLOCK': [
                "Each clock time corresponds to an alphabetical position (1:00 = A, 1:15 = B, etc.).",
                `The first letter corresponds to the first clock.`
            ],
            'DROP_QUOTE': [
                "Letters drop straight down from their columns into empty slots.",
                `Read the completed quote.`
            ],
            'KAKURO': [
                "Numbers in each consecutive block must sum up to the clue number with no duplicates.",
                `Calculate the intersection values.`
            ],
            'HASHI': [
                "Islands connect with horizontal and vertical bridges. Number equals total bridges.",
                `Solve the bridge network to find the key number.`
            ],
            'SCYTALE': [
                "Cut the strip and wrap it spirally around a pencil so letters line up into words.",
                `The word begins with '${answer.substring(0, 2)}...'`
            ],
            'TRANSPARENCY': [
                "Cut out both panels and stack them with corner registration marks aligned against light.",
                `The overlaid pixels reveal the word: ${answer}.`
            ],
            'EDGE_MATCH': [
                "Cut all 9 square tiles. Arrange in a 3x3 grid so touching edge symbols match.",
                `Read the 3-letter code across the center row.`
            ]
        };

        const hints = hintsByType[type] || [
            "Examine the thermal receipt carefully for patterns and alignment cues.",
            `The answer code has ${answer.length} characters.`
        ];

        return hints[hintNumber - 1] || hints[hints.length - 1];
    }

    async scheduleRandomEvents(puzzleCount) {
        this.flavorEvents.forEach(id => clearTimeout(id));
        this.flavorEvents = [];

        let numEvents = puzzleCount <= 5 ? 1 : (puzzleCount <= 10 ? 2 : 3);
        const maxTimeMs = Math.min(puzzleCount * 4 * 60 * 1000, 30 * 60 * 1000);

        for (let i = 0; i < numEvents; i++) {
            const delay = 90000 + Math.random() * (maxTimeMs - 90000);
            const timerId = setTimeout(() => {
                this.triggerFlavorEvent();
            }, delay);
            this.flavorEvents.push(timerId);
        }
    }

    async triggerFlavorEvent() {
        if (this.mode !== 'PLAYING') return;
        try {
            const flavor = puzzleFactory.generateFlavorContent();
            const imageBuffer = await receiptRenderer.renderReceipt({
                missionName: "INCOMING TRANSMISSION",
                timeElapsed: this.getElapsedTime(),
                teamName: configManager.get('teamName'),
                flavorData: flavor.flavorData
            });

            await escapePrinter.printPuzzle({
                type: 'image',
                imageBuffer: imageBuffer,
                printLabel: "SYSTEM INTERRUPT"
            });
        } catch (err) {
            console.warn("Flavor event print failed:", err ? err.message : err);
        }
    }

    async printParentAnswerSheet() {
        if (this.puzzles.length === 0) {
            return { success: false, message: "NO ACTIVE MISSION TO PRINT ANSWER KEY FOR." };
        }

        let sheetContent =
            `╔═══════════════════════════════════╗\n` +
            `║   🔒 SUPERVISOR ANSWER KEY 🔒     ║\n` +
            `║      CONFIDENTIAL ESCAPE DATA     ║\n` +
            `╠═══════════════════════════════════╣\n`;

        for (let i = 0; i < this.puzzles.length; i++) {
            const p = this.puzzles[i];
            const type = (p.originalType || p.type).substring(0, 10).padEnd(10);
            const ans = String(p.answerCode).padEnd(12);
            sheetContent += `║ ${String(i + 1).padStart(2)}. ${type} : ${ans} ║\n`;
        }

        sheetContent +=
            `╠═══════════════════════════════════╣\n` +
            `║ HINTS: 2 per puzzle (+1 min each) ║\n` +
            `║ TOTAL PUZZLES: ${String(this.puzzles.length).padEnd(18)} ║\n` +
            `╚═══════════════════════════════════╝`;

        try {
            await escapePrinter.printCustom(sheetContent);
        } catch (e) {
            console.warn("Answer sheet print failed:", e.message);
        }

        return {
            success: true,
            isAnswerSheet: true,
            message: "SUPERVISOR ANSWER KEY DISPATCHED TO PRINTER."
        };
    }

    getGameStatus() {
        const puzzle = this.getCurrentPuzzle();
        return {
            mode: this.mode,
            currentStage: this.currentStage + 1,
            totalPuzzles: this.totalPuzzles,
            activePuzzle: puzzle ? {
                id: puzzle.id,
                taskId: puzzle.taskId,
                type: puzzle.originalType || puzzle.type,
                difficulty: puzzle.difficulty,
                clueText: puzzle.clueText,
                hintsUsed: this.hintsUsed[puzzle.id] || 0
            } : null,
            hintsUsed: Object.values(this.hintsUsed).reduce((a, b) => a + b, 0),
            hintsUsedForCurrent: puzzle ? (this.hintsUsed[puzzle.id] || 0) : 0,
            hintsMax: this.maxHintsPerPuzzle,
            totalHintPenalty: this.totalHintPenalty,
            elapsedTime: this.getElapsedTime(),
            unlockedHints: this.getUnlockedHintsForCurrent(),
            puzzles: this.puzzles.map(p => ({
                id: p.id,
                taskId: p.taskId,
                type: p.originalType || p.type,
                difficulty: p.difficulty,
                answerCode: p.answerCode,
                hintsUsed: this.hintsUsed[p.id] || 0
            }))
        };
    }
}

module.exports = new GameManager();
