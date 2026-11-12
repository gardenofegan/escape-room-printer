const assert = require('assert');
const path = require('path');
const fs = require('fs');

const gameManager = require('../game-manager');
const puzzleFactory = require('../puzzle-factory');
const receiptRenderer = require('../receipt-renderer');

async function runTests() {
    console.log("==================================================");
    console.log("  ESCAPE ROOM CONSOLE - ESCAPE FLOW TEST SUITE    ");
    console.log("==================================================");

    let passedTests = 0;
    let failedTests = 0;

    function test(name, fn) {
        try {
            fn();
            console.log(`  ✓ PASS: ${name}`);
            passedTests++;
        } catch (err) {
            console.error(`  ✗ FAIL: ${name}`);
            console.error(err);
            failedTests++;
        }
    }

    async function asyncTest(name, fn) {
        try {
            await fn();
            console.log(`  ✓ PASS: ${name}`);
            passedTests++;
        } catch (err) {
            console.error(`  ✗ FAIL: ${name}`);
            console.error(err);
            failedTests++;
        }
    }

    console.log("\n[TEST GROUP 1: THEMES CONFIGURATION]");
    const expectedThemes = ['matrix', 'pyramid', 'agent'];
    for (const themeId of expectedThemes) {
        test(`Theme '${themeId}' config exists and is valid`, () => {
            const configPath = path.join(__dirname, '..', 'themes', themeId, 'config.json');
            assert.ok(fs.existsSync(configPath), `config.json should exist for ${themeId}`);
            const data = JSON.parse(fs.readFileSync(configPath, 'utf8'));
            assert.ok(data.gameTitle, `gameTitle missing for ${themeId}`);
            assert.ok(data.themeName, `themeName missing for ${themeId}`);
            assert.ok(Array.isArray(data.startupText) && data.startupText.length > 0, `startupText missing for ${themeId}`);
        });

        test(`Theme '${themeId}' style.css exists`, () => {
            const cssPath = path.join(__dirname, '..', 'themes', themeId, 'style.css');
            assert.ok(fs.existsSync(cssPath), `style.css should exist for ${themeId}`);
            const content = fs.readFileSync(cssPath, 'utf8');
            assert.ok(content.includes('--theme-primary'), `CSS variables missing in ${themeId}`);
        });
    }

    console.log("\n[TEST GROUP 2: PUZZLE FACTORY GENERATORS & POLISHED TEMPLATES]");

    await asyncTest("PIGPEN Cipher generates crisp SVGs and cheat sheet", async () => {
        const res = await puzzleFactory.generate('CIPHER', { text: 'ESCAPE', variant: 'PIGPEN' });
        assert.ok(res.cipherData, "cipherData must be returned");
        assert.equal(res.cipherData.variant, 'PIGPEN');
        assert.ok(Array.isArray(res.cipherData.symbols), "symbols must be array");
        assert.equal(res.cipherData.symbols.length, 6, "Must have 6 symbols for 'ESCAPE'");
        assert.ok(res.cipherData.symbols[0].svg.includes('<svg'), "Symbol must contain inline SVG");
        assert.ok(res.cipherData.visualKey, "visualKey flag must be true");
    });

    await asyncTest("NONOGRAM generates accurate 10x10 clues & recognizable shapes", async () => {
        const res = await puzzleFactory.generate('NONOGRAM', { answer: 'KEY' });
        assert.ok(res.nonogramData, "nonogramData must be present");
        assert.equal(res.nonogramData.rows, 10);
        assert.equal(res.nonogramData.cols, 10);
        assert.equal(res.nonogramData.rowClues.length, 10);
        assert.equal(res.nonogramData.colClues.length, 10);
        assert.equal(res.answer, 'KEY');
    });

    await asyncTest("MIRROR reflection puzzle generates clean backwards text and answer", async () => {
        const res = await puzzleFactory.generateMirrorPuzzle({});
        assert.ok(res.mirrorData, "mirrorData must be present");
        assert.ok(res.mirrorData.text, "Text must be present");
        assert.ok(res.answer && res.answer.length >= 3, "Answer must be valid codeword");
    });

    await asyncTest("RIDDLE puzzle generates teen-friendly enigma with 1-word answer", async () => {
        const res = await puzzleFactory.generate('RIDDLE', {});
        assert.ok(res.riddleData, "riddleData must be present");
        assert.ok(res.riddleData.text, "Riddle text must be present");
        assert.ok(res.answer && !res.answer.includes(' '), "Riddle answer must be single word");
    });

    await asyncTest("TACTILE (Braille/Morse) generates clean encoded string and key", async () => {
        const res = await puzzleFactory.generateBrailleMorsePuzzle({ answer: 'SIGNAL' });
        assert.ok(res.tactileData, "tactileData must be present");
        assert.ok(res.tactileData.encoded, "Encoded string must exist");
        assert.ok(res.tactileData.key, "Key hint must exist");
        assert.equal(res.answer, 'SIGNAL');
    });

    await asyncTest("SCYTALE puzzle generates strip with specified diameter", async () => {
        const res = await puzzleFactory.generateScytalePuzzle({ answer: 'VECTOR' });
        assert.ok(res.scytaleData, "scytaleData must be present");
        assert.ok(res.scytaleData.strip, "Strip string must exist");
        assert.equal(res.scytaleData.diameter, 4);
        assert.equal(res.answer, 'VECTOR');
    });

    await asyncTest("TRANSPARENCY puzzle generates two-layer overlay text", async () => {
        const res = await puzzleFactory.generateTransparencyPuzzle({ answer: 'OVERLAY' });
        assert.ok(res.transparencyData, "transparencyData must be present");
        assert.equal(res.answer, 'OVERLAY');
    });

    await asyncTest("EDGE_MATCH generates 9 tiles with matching interior borders and codeword", async () => {
        const res = await puzzleFactory.generateEdgeMatchPuzzle({ answer: 'KEY' });
        assert.ok(res.edgeMatchData, "edgeMatchData must be present");
        assert.equal(res.edgeMatchData.tiles.length, 9, "Must generate exactly 9 tiles for 3x3");
        assert.equal(res.answer, 'KEY');
        const hasLetters = res.edgeMatchData.tiles.some(t => t.letter === 'K' || t.letter === 'E' || t.letter === 'Y');
        assert.ok(hasLetters, "Tiles must contain codeword letters");
    });

    await asyncTest("FOLDING puzzle generates split letters and fold line", async () => {
        const res = await puzzleFactory.generate('FOLDING', { code: 'VAULT' });
        assert.ok(res.foldingData, "foldingData must be present");
        assert.equal(res.foldingData.code, 'VAULT');
    });

    console.log("\n[TEST GROUP 3: GAME MANAGER LIFECYCLE & CONFIG MODE]");

    await asyncTest("GameManager initializes in CONFIG mode", async () => {
        await gameManager.init();
        assert.equal(gameManager.mode, 'CONFIG');
        assert.equal(gameManager.currentStage, 0);
        assert.equal(gameManager.puzzles.length, 0);
        assert.equal(gameManager.totalHintPenalty, 0);
    });

    await asyncTest("GameManager rejects invalid puzzle count selection", async () => {
        await gameManager.init();
        const res = await gameManager.submitAnswer('99');
        assert.equal(res.success, false);
        assert.equal(gameManager.mode, 'CONFIG');
    });

    await asyncTest("GameManager accepts 5 puzzles and starts game with pre-resolved answers", async () => {
        await gameManager.init();
        const res = await gameManager.submitAnswer('5');
        assert.equal(res.success, true);
        assert.equal(gameManager.mode, 'PLAYING');
        assert.equal(gameManager.puzzles.length, 5);
        assert.ok(gameManager.startTime > 0);

        for (let i = 0; i < gameManager.puzzles.length; i++) {
            const p = gameManager.puzzles[i];
            assert.ok(p.answerCode, `Puzzle ${i + 1} must have an answerCode`);
            assert.ok(!p.answerCode.includes('PLACEHOLDER'), `Puzzle ${i + 1} answerCode '${p.answerCode}' must not be a placeholder`);
        }
    });

    console.log("\n[TEST GROUP 4: ESCAPE FLOW PLAYTHROUGH & HINT SYSTEM]");

    await asyncTest("Complete 5-stage puzzle flow with barcode scan, hints, and victory", async () => {
        await gameManager.init();
        await gameManager.submitAnswer('5');
        assert.equal(gameManager.mode, 'PLAYING');

        // Stage 1: Test Task ID Scan
        const puzzle1 = gameManager.getCurrentPuzzle();
        assert.ok(puzzle1, "Active puzzle 1 must exist");

        const scanRes = await gameManager.submitAnswer(puzzle1.taskId);
        assert.equal(scanRes.isTaskScan, true, "Scanning taskId must return isTaskScan=true");

        // Stage 1: Test Invalid Answer rejection
        const badRes = await gameManager.submitAnswer('WRONGCODE123');
        assert.equal(badRes.success, false, "Invalid answer must be rejected");

        // Stage 1: Request Hint 1
        const hint1Res = await gameManager.requestHint(1);
        assert.equal(hint1Res.success, true);
        assert.equal(hint1Res.isHint, true);
        assert.equal(hint1Res.hintNumber, 1);
        assert.ok(hint1Res.clue, "Hint 1 must contain clue text");
        assert.equal(gameManager.totalHintPenalty, 60000, "Hint 1 must add 60,000ms penalty");

        // Requesting Hint 1 again should return cached clue without additional penalty
        const hint1Cached = await gameManager.requestHint(1);
        assert.equal(hint1Cached.success, true);
        assert.equal(gameManager.totalHintPenalty, 60000, "Re-requesting Hint 1 must NOT add extra penalty");

        // Stage 1: Request Hint 2 (Direct Reveal via drawer)
        const hint2Res = await gameManager.requestHint(2);
        assert.equal(hint2Res.success, true);
        assert.equal(hint2Res.isReveal, true);
        assert.equal(hint2Res.answerCode, puzzle1.answerCode, "Hint 2 must reveal the exact answer code");
        assert.equal(gameManager.totalHintPenalty, 120000, "Hint 2 must add +60,000ms penalty (total 120,000ms)");

        // Stage 1: Submit revealed answer to advance to Stage 2
        const solve1 = await gameManager.submitAnswer(puzzle1.answerCode);
        assert.equal(solve1.success, true);
        assert.equal(gameManager.currentStage, 1);

        // Stages 2 to 5: Solve sequentially
        for (let stageIdx = 1; stageIdx < 5; stageIdx++) {
            const currentP = gameManager.getCurrentPuzzle();
            assert.ok(currentP, `Stage ${stageIdx + 1} puzzle must exist`);

            const solveRes = await gameManager.submitAnswer(currentP.answerCode);
            assert.equal(solveRes.success, true, `Stage ${stageIdx + 1} answer '${currentP.answerCode}' must be accepted`);

            if (stageIdx === 4) {
                assert.equal(solveRes.gameComplete, true, "Final puzzle must complete the game");
            }
        }
    });

    console.log("\n[TEST GROUP 5: SPECIAL COMMANDS & SUPERVISOR TOOLS]");

    await asyncTest("HELP command returns menu lines", async () => {
        const res = await gameManager.submitAnswer('HELP');
        assert.equal(res.success, true);
        assert.equal(res.isHelp, true);
        assert.ok(Array.isArray(res.lines) && res.lines.length > 0);
    });

    await asyncTest("STATUS command returns formatted progress", async () => {
        const res = await gameManager.submitAnswer('STATUS');
        assert.equal(res.success, true);
        assert.equal(res.isStatus, true);
        assert.ok(Array.isArray(res.lines));
    });

    await asyncTest("ANSWERS command generates complete supervisor answer sheet", async () => {
        const res = await gameManager.submitAnswer('ANSWERS');
        assert.equal(res.success, true);
        assert.equal(res.isAnswerSheet, true);
    });

    await asyncTest("reprintCurrentPuzzle succeeds during active game", async () => {
        await gameManager.init();
        await gameManager.submitAnswer('5');
        const res = await gameManager.reprintCurrentPuzzle();
        assert.equal(res.success, true);
        assert.ok(res.taskId);
    });

    console.log("\n[TEST GROUP 6: RECEIPT TEMPLATE RENDERING INTEGRITY]");

    test("Handlebars template compiles and renders valid HTML with helpers", () => {
        const sampleData = {
            missionName: "TEST TASK 1",
            clueText: "DECIPHER THE SECRETS",
            timeElapsed: "04:15",
            teamName: "DELTA",
            riddleData: { text: "I have no flesh...", answer: "GLOVE" },
            nonogramData: {
                instruction: "SHADE CELLS",
                rowClues: [[1], [2], [3]],
                colClues: [[1], [2], [3]]
            },
            mirrorData: { text: ".TCELFER SI EDOC EHT", instruction: "MIRROR REFLECTION" },
            cipherData: {
                symbols: [
                    { type: 'pigpen', svg: '<svg></svg>', char: 'A' },
                    { type: 'pigpen', svg: '<svg></svg>', char: 'B' }
                ],
                visualKey: true
            }
        };

        const renderedHtml = receiptRenderer.template(sampleData);
        assert.ok(renderedHtml.includes("TEST TASK 1"), "Template must contain mission name");
        assert.ok(renderedHtml.includes("DECIPHER THE SECRETS"), "Template must contain clue text");
        assert.ok(renderedHtml.includes("I have no flesh..."), "Template must contain riddle text");
        assert.ok(renderedHtml.includes("MIRROR REFLECTION"), "Template must contain mirror text");
        assert.ok(renderedHtml.includes("DECRYPTION CHEAT SHEET"), "Template must contain pigpen cheat sheet");
    });

    console.log("\n==================================================");
    console.log(`  RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
    console.log("==================================================");

    if (failedTests > 0) {
        process.exit(1);
    } else {
        process.exit(0);
    }
}

runTests();
