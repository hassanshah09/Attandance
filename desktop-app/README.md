# MarkIt Campus Desktop App (Windows / macOS / Linux)

## Quick Run
1. Install Node.js 20+
2. Open terminal inside this folder and run:
   ```bash
   npm install
   npm start
   ```

## Build Installers (.exe / .dmg / .AppImage)
- Windows installer & portable `.exe`:
  ```bash
  npm run build:win
  ```
- Linux `.AppImage`:
  ```bash
  npm run build:linux
  ```
- macOS `.dmg`:
  ```bash
  npm run build:mac
  ```

## Switching Server URL
- Use **MarkIt → Switch to Cloud Server**, **MarkIt → Switch to Local PC Server**, or **MarkIt → Change Server Settings** in the top menu bar.
