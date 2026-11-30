# Escape Room Receipt Printer — Tactical Touch Console

An interactive, tactile escape room game engine designed for thermal receipt printers, USB barcode scanners, and touchscreen tablet consoles (e.g., Microsoft Surface Pro).

---

## 🧰 Hardware Requirements

1. **Thermal Receipt Printer**:
   - Epson TM-T88 series (or any ESC/POS compatible thermal printer, 58mm or 80mm roll).
   - USB cable connected to the host PC / Surface Pro.
2. **USB Barcode Scanner**:
   - Standard 1D/2D USB handheld barcode scanner.
   - Configured in standard **HID Keyboard Wedge** mode (factory default for almost all USB scanners; it outputs text followed by an `Enter` keystroke).
3. **Touchscreen Console**:
   - Microsoft Surface Pro or Windows laptop/PC with touchscreen (or mouse/keyboard).

---

## 🖨️ Windows Thermal Printer Configuration

The engine uses `node-thermal-printer` on Windows, which sends raw ESC/POS commands over a local Windows print share.

### Step 1: Install Printer Driver & Test Print
1. Connect your Epson receipt printer via USB and turn it on.
2. In Windows, verify the printer appears under **Settings > Bluetooth & devices > Printers & scanners**.
3. Send a test page from Windows to confirm hardware communication.

### Step 2: Share the Printer in Windows
1. Open **Printers & scanners** > Click your receipt printer > **Printer properties**.
2. Click the **Sharing** tab.
3. Check **"Share this printer"**.
4. Set the **Share name** to: `escape_printer` (or note your custom name).
5. Click **Apply** and **OK**.

### Step 3: Configure `config.json`
Open `config.json` in the project root:
```json
{
    "printerName": "//localhost/escape_printer",
    "teamName": "TEAM ALPHA",
    "timerEnabled": true,
    "audioVolume": 0.5,
    "debugMode": false,
    "currentTheme": "matrix"
}
```
*Note: If your share name is different, change `//localhost/escape_printer` to `//localhost/<YourShareName>`.*

---

## 🚀 Quickstart & Launch Options

### Normal Play (Touch Kiosk Fullscreen)
```powershell
npm start
```
Launches fullscreen in kiosk mode, optimized for tablet interaction.

### Windowed / Development Mode
```powershell
npm start -- --windowed
```
Runs in an 1200x800 window with window borders and developer controls.

### Direct Command Line Flags
| Flag | Description |
| :--- | :--- |
| `npm start` | Standard launch (kiosk fullscreen) |
| `npm start -- --windowed` | Windowed mode (press `Esc` to quit) |
| `npm start -- --theme <name>` | Launch directly with theme: `matrix`, `pyramid`, or `agent` |
| `npm start -- --test-room <n>` | Auto-launches test game with 5, 10, 15, or 20 puzzles |
| `npm start -- --mock-printer` | Runs game simulation without transmitting ESC/POS to hardware |

To quit kiosk mode at any time, press **`Ctrl+Q`**.

---

## 🎮 Gameplay Flow

```
[ Mission Selection ] ──> Choose Theme & Length ──> [ Engage Mission ]
                                                            │
                                                            ▼
                                                [ Thermal Receipt Dispatched ]
                                                            │
                                                            ▼
                                                  [ Physical Clue / Puzzle ]
                                                            │
                                                            ▼
                                              [ Scan Barcode or Enter Code ]
                                                            │
                                                            ▼
                                                [ Valid? Next Stage! ]
```

1. **Mission Selection**:
   - Select tactical theme: **Matrix Cyber Heist** (Cyberpunk), **Ancient Egyptian Tomb** (Archaeology), or **Secret Agent** (Espionage).
   - Select mission length: **Quick (5)** (~25m), **Standard (10)** (~50m), **Marathon (15)** (~75m), or **Expert (20)** (~100m).
   - Tap **ENGAGE MISSION ▶**.
2. **Thermal Receipt Dispatch**:
   - The receipt printer automatically prints the first clue and puzzle assets (including mazes, ASCII ciphers, polybius squares, clock puzzles, and task barcodes).
3. **Decryption & Input**:
   - Teams inspect the thermal printout and solve the riddle.
   - Enter solution using:
     - Handheld **USB Barcode Scanner** aimed at the printed barcode.
     - On-screen **Touch Numeric Keypad** or **Alphabet Dial**.
     - Physical USB keyboard.
4. **Hints & Penalties**:
   - Tap **HINTS** in the top bar at any time to open the tactical hint drawer.
   - **Hint 1**: Adds a +1:00 mission clock penalty and unlocks strategic guidance.
   - **Hint 2**: Adds an additional +1:00 penalty and reveals the bypass code.
5. **Supervisor Control Deck**:
   - Tap the 🔒 icon in the top right to access:
     - 📋 **Print Master Answer Key**: Prints complete solutions for gamemasters.
     - 🖨️ **Test Thermal Printer**: Sends hardware diagnostic printout.
     - 🎨 **Return to Mission Picker**: Reconfigure length or theme.

