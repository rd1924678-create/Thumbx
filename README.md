# ThumbX — Open-Source Desktop Thumbnail Editor

**ThumbX** is a fast, local, Photoshop/CapCut-style desktop thumbnail studio built with **React** + **Python (FastAPI + Pillow + `rembg`)**.  
Upload your photos, pick a viral layout template, drag/resize layers directly on the `1920×1080` canvas, apply auto or custom color grading, and export high-res PNG/JPG or separate transparent layers.

---

## Features
- **Desktop NLE / Photo Editor UI:** 3-pane dark studio with Media Bin, Templates, Properties Inspector, and Photoshop-style Layer Stack.
- **AI Subject Cutout (`rembg`):** Automatic background removal + under-eye shadow lift & crisp portrait sharpening.
- **Interactive Canvas:** Click & drag any layer (big text, hero subject, circular insets), resize via corner handles or mouse wheel, and pan/zoom photos *inside* each circular inset.
- **5 Built-in Templates:** *VLOG Classic*, *Bold Gold CTR*, *Editorial Center*, *Skyline Cinema*, *Electric Cyan*.
- **Auto & Custom Color Grading:** 1-click Travel Vlog grade or manual Vibrance, Warmth, Contrast, Sharpness, and Shadow Lift sliders.
- **Reload Persistence:** Edits and uploaded images stay in your browser session (`IndexedDB` + `localStorage`) without cluttering your disk.
- **One-Click Export:** `1920×1080` PNG, YouTube-ready JPG, or `PSD-style` individual transparent layers (`.ZIP`).

---

## One-Liner Install & Run (Fresh PC Ready)

These one-liners automatically install **Git, Python 3, Node.js**, and all required packages if they are missing, then launch **ThumbX** on your Desktop:

### Windows (PowerShell)
```powershell
irm https://raw.githubusercontent.com/rd1924678-create/Thumbx/main/install.ps1 | iex
```

### macOS / Linux (Terminal)
```bash
curl -fsSL https://raw.githubusercontent.com/rd1924678-create/Thumbx/main/install.sh | bash
```

---

## Manual Setup
1. **Prerequisites:** Python 3.10+ and Node.js 18+.
2. **Clone:**
   ```bash
   git clone https://github.com/rd1924678-create/Thumbx.git
   cd Thumbx
   ```
3. **Run (auto-installs missing Python & npm packages):**
   - **Windows:** Double-click `start.bat`
   - **macOS / Linux:** `chmod +x start.sh && ./start.sh`

---

## License
Open-source under the MIT License.
