import { useEffect, useRef, useState } from "react";
import {
  Download,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Palette,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Type,
  Upload,
  UserCheck,
} from "lucide-react";
import { clearAllState, loadMediaState, loadSettings, saveMediaState, saveSettings } from "./storage";

const API_BASE = "http://127.0.0.1:8000";

const AUTO_GRADE = {
  vibrance: 0.24,
  warmth: 0.06,
  contrast: 1.12,
  sharpness: 1.14,
  shadowLift: 0.11,
};

const PRESETS = [
  {
    id: "vlog_classic",
    name: "VLOG Classic",
    desc: "White depth text + 3 corner circles",
    swatch: "#ffffff",
    config: {
      fontFamily: "seguibl",
      textColor: "#ffffff",
      pillColor: "#0e1623",
      insetBorderWidth: 11,
      fontSize: 575,
      textY: 65,
      textXOffset: -35,
      letterSpacing: -28,
      heroScale: 0.84,
      heroX: 0.39,
      insets: [
        { diameter: 410, x: 245, y: 865, zoom: 1.15, cropX: 0.54, cropY: 0.48 },
        { diameter: 455, x: 1650, y: 830, zoom: 1.05, cropX: 0.5, cropY: 0.48 },
        { diameter: 275, x: 1730, y: 185, zoom: 1.1, cropX: 0.54, cropY: 0.48 },
      ],
    },
  },
  {
    id: "bold_gold",
    name: "Bold Gold CTR",
    desc: "Yellow Impact text + right stack",
    swatch: "#facc15",
    config: {
      fontFamily: "impact",
      textColor: "#facc15",
      pillColor: "#dc2626",
      insetBorderWidth: 12,
      fontSize: 590,
      textY: 35,
      textXOffset: 20,
      letterSpacing: -18,
      heroScale: 0.88,
      heroX: 0.28,
      insets: [
        { diameter: 410, x: 1640, y: 820, zoom: 1.08, cropX: 0.5, cropY: 0.48 },
        { diameter: 285, x: 1690, y: 460, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
        { diameter: 225, x: 1450, y: 890, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
      ],
    },
  },
  {
    id: "center_top",
    name: "Editorial Center",
    desc: "Hero centered, badges in top corners",
    swatch: "#2563eb",
    config: {
      fontFamily: "seguibl",
      textColor: "#ffffff",
      pillColor: "#2563eb",
      insetBorderWidth: 10,
      fontSize: 560,
      textY: 95,
      textXOffset: 0,
      letterSpacing: -26,
      heroScale: 0.86,
      heroX: 0.5,
      insets: [
        { diameter: 310, x: 210, y: 210, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
        { diameter: 310, x: 1710, y: 210, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
        { diameter: 340, x: 1700, y: 850, zoom: 1.05, cropX: 0.5, cropY: 0.48 },
      ],
    },
  },
  {
    id: "bottom_sandwich",
    name: "Skyline Cinema",
    desc: "Lower giant text, clear mountain top",
    swatch: "#1e293b",
    config: {
      fontFamily: "seguibl",
      textColor: "#ffffff",
      pillColor: "#0f172a",
      insetBorderWidth: 10,
      fontSize: 600,
      textY: 190,
      textXOffset: -20,
      letterSpacing: -30,
      heroScale: 0.85,
      heroX: 0.42,
      insets: [
        { diameter: 320, x: 205, y: 220, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
        { diameter: 420, x: 1670, y: 820, zoom: 1.05, cropX: 0.5, cropY: 0.48 },
        { diameter: 250, x: 1730, y: 180, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
      ],
    },
  },
  {
    id: "cyan_ride",
    name: "Electric Cyan",
    desc: "Cyan title + right hero & left badges",
    swatch: "#38bdf8",
    config: {
      fontFamily: "arialbd",
      textColor: "#38bdf8",
      pillColor: "#0f172a",
      insetBorderWidth: 12,
      fontSize: 540,
      textY: 60,
      textXOffset: -20,
      letterSpacing: -24,
      heroScale: 0.86,
      heroX: 0.68,
      insets: [
        { diameter: 390, x: 245, y: 830, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
        { diameter: 270, x: 225, y: 460, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
        { diameter: 240, x: 480, y: 890, zoom: 1.1, cropX: 0.5, cropY: 0.48 },
      ],
    },
  },
];

function dataURLtoBlob(dataurl) {
  const arr = dataurl.split(",");
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) u8arr[n] = bstr.charCodeAt(n);
  return new Blob([u8arr], { type: mime });
}

export default function App() {
  const canvasRef = useRef(null);
  const [leftTab, setLeftTab] = useState("media"); // 'media' | 'templates'
  const [rightTab, setRightTab] = useState("text"); // 'text' | 'color' | 'insets'

  const [bgFile, setBgFile] = useState(null);
  const [bgPreview, setBgPreview] = useState(null);

  const [heroRawFile, setHeroRawFile] = useState(null);
  const [heroCutoutUrl, setHeroCutoutUrl] = useState(null);
  const [cuttingOut, setCuttingOut] = useState(false);

  const [insets, setInsets] = useState([]);

  const [activePreset, setActivePreset] = useState("vlog_classic");
  const [bigText, setBigText] = useState("VLOG");
  const [miniText, setMiniText] = useState("KALINGPONG");
  const [miniPairIndex, setMiniPairIndex] = useState(2);
  const [fontFamily, setFontFamily] = useState("seguibl");
  const [textColor, setTextColor] = useState("#ffffff");
  const [pillColor, setPillColor] = useState("#0e1623");
  const [fontSize, setFontSize] = useState(575);
  const [textY, setTextY] = useState(65);
  const [textXOffset, setTextXOffset] = useState(-35);
  const [letterSpacing, setLetterSpacing] = useState(-28);
  const [heroScale, setHeroScale] = useState(0.84);
  const [heroX, setHeroX] = useState(0.39);
  const [heroYOffset, setHeroYOffset] = useState(0);
  const [insetBorderWidth, setInsetBorderWidth] = useState(11);

  const [colorGrade, setColorGrade] = useState(true);
  const [gradeMode, setGradeMode] = useState("auto");
  const [gradeConfig, setGradeConfig] = useState(AUTO_GRADE);
  const [portraitRetouch, setPortraitRetouch] = useState(true);

  const [selectedEl, setSelectedEl] = useState(null);
  const dragRef = useRef(null);
  const boundsRef = useRef({ text: null, hero: null, insets: [] });
  const [cursorStyle, setCursorStyle] = useState("default");

  const [exporting, setExporting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("Ready");
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const saved = loadSettings();
    if (saved) {
      if (saved.activePreset) setActivePreset(saved.activePreset);
      if (saved.bigText !== undefined) setBigText(saved.bigText);
      if (saved.miniText !== undefined) setMiniText(saved.miniText);
      if (saved.miniPairIndex !== undefined) setMiniPairIndex(saved.miniPairIndex);
      if (saved.fontFamily) setFontFamily(saved.fontFamily);
      if (saved.textColor) setTextColor(saved.textColor);
      if (saved.pillColor) setPillColor(saved.pillColor);
      if (saved.fontSize !== undefined) setFontSize(saved.fontSize);
      if (saved.textY !== undefined) setTextY(saved.textY);
      if (saved.textXOffset !== undefined) setTextXOffset(saved.textXOffset);
      if (saved.letterSpacing !== undefined) setLetterSpacing(saved.letterSpacing);
      if (saved.heroScale !== undefined) setHeroScale(saved.heroScale);
      if (saved.heroX !== undefined) setHeroX(saved.heroX);
      if (saved.heroYOffset !== undefined) setHeroYOffset(saved.heroYOffset);
      if (saved.insetBorderWidth !== undefined) setInsetBorderWidth(saved.insetBorderWidth);
      if (saved.colorGrade !== undefined) setColorGrade(saved.colorGrade);
      if (saved.gradeMode) setGradeMode(saved.gradeMode);
      if (saved.gradeConfig) setGradeConfig(saved.gradeConfig);
      if (saved.portraitRetouch !== undefined) setPortraitRetouch(saved.portraitRetouch);
    }

    loadMediaState().then((media) => {
      if (media) {
        if (media.bgFile) {
          setBgFile(media.bgFile);
          setBgPreview(URL.createObjectURL(media.bgFile));
        }
        if (media.heroRawFile) setHeroRawFile(media.heroRawFile);
        if (media.heroCutoutUrl) setHeroCutoutUrl(media.heroCutoutUrl);
        if (Array.isArray(media.insets) && media.insets.length) {
          setInsets(
            media.insets.map((item) => ({
              cropX: 0.5,
              cropY: 0.48,
              ...item,
              url: URL.createObjectURL(item.file),
            }))
          );
        }
        setStatusMsg("Restored previous session");
      }
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSettings({
      activePreset,
      bigText,
      miniText,
      miniPairIndex,
      fontFamily,
      textColor,
      pillColor,
      fontSize,
      textY,
      textXOffset,
      letterSpacing,
      heroScale,
      heroX,
      heroYOffset,
      insetBorderWidth,
      colorGrade,
      gradeMode,
      gradeConfig,
      portraitRetouch,
    });
  }, [
    hydrated,
    activePreset,
    bigText,
    miniText,
    miniPairIndex,
    fontFamily,
    textColor,
    pillColor,
    fontSize,
    textY,
    textXOffset,
    letterSpacing,
    heroScale,
    heroX,
    heroYOffset,
    insetBorderWidth,
    colorGrade,
    gradeMode,
    gradeConfig,
    portraitRetouch,
  ]);

  useEffect(() => {
    if (!hydrated) return;
    saveMediaState({
      bgFile,
      heroRawFile,
      heroCutoutUrl,
      insets: insets.map(({ file, diameter, x, y, zoom, cropX, cropY }) => ({
        file,
        diameter,
        x,
        y,
        zoom,
        cropX,
        cropY,
      })),
    }).catch(() => {});
  }, [hydrated, bgFile, heroRawFile, heroCutoutUrl, insets]);

  const handleReset = async () => {
    await clearAllState();
    setBgFile(null);
    setBgPreview(null);
    setHeroRawFile(null);
    setHeroCutoutUrl(null);
    setInsets([]);
    applyPreset(PRESETS[0]);
    setBigText("VLOG");
    setMiniText("KALINGPONG");
    setMiniPairIndex(2);
    setColorGrade(true);
    setGradeMode("auto");
    setGradeConfig(AUTO_GRADE);
    setPortraitRetouch(true);
    setSelectedEl(null);
    setStatusMsg("Workspace cleared");
  };

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    const c = preset.config;
    if (c.fontFamily) setFontFamily(c.fontFamily);
    if (c.textColor) setTextColor(c.textColor);
    if (c.pillColor) setPillColor(c.pillColor);
    if (c.insetBorderWidth !== undefined) setInsetBorderWidth(c.insetBorderWidth);
    setFontSize(c.fontSize);
    setTextY(c.textY);
    setTextXOffset(c.textXOffset);
    setLetterSpacing(c.letterSpacing);
    setHeroScale(c.heroScale);
    setHeroX(c.heroX);
    setHeroYOffset(0);
    setInsets((prev) =>
      prev.map((item, idx) => {
        const slot = c.insets[idx] || item;
        return {
          ...item,
          diameter: slot.diameter,
          x: slot.x,
          y: slot.y,
          zoom: slot.zoom ?? item.zoom,
          cropX: slot.cropX ?? item.cropX ?? 0.5,
          cropY: slot.cropY ?? item.cropY ?? 0.48,
        };
      })
    );
  };

  const handleBgUpload = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setBgFile(f);
    setBgPreview(URL.createObjectURL(f));
    setStatusMsg("Background loaded");
  };

  const handleHeroUpload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setHeroRawFile(f);
    setCuttingOut(true);
    setStatusMsg("Removing background (AI)...");
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await fetch(`${API_BASE}/api/cutout`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Cutout failed");
      const data = await res.json();
      setHeroCutoutUrl(data.cutoutDataUrl);
      setStatusMsg("Hero cutout ready");
    } catch {
      setHeroCutoutUrl(URL.createObjectURL(f));
      setStatusMsg("Backend offline — raw hero loaded");
    } finally {
      setCuttingOut(false);
    }
  };

  const handleAddInset = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const presetObj = PRESETS.find((p) => p.id === activePreset) || PRESETS[0];
    setInsets((prev) => {
      const next = [...prev];
      for (const f of files) {
        if (next.length >= 3) break;
        const slot = presetObj.config.insets[next.length] || {
          diameter: 340,
          x: 400 + next.length * 400,
          y: 780,
          zoom: 1.05,
          cropX: 0.5,
          cropY: 0.48,
        };
        next.push({ file: f, url: URL.createObjectURL(f), ...slot });
      }
      return next;
    });
    setRightTab("insets");
    setStatusMsg("Inset added");
  };

  const removeInset = (idx) => {
    setInsets((prev) => prev.filter((_, i) => i !== idx));
    if (selectedEl?.type === "inset" && selectedEl.index === idx) setSelectedEl(null);
  };

  const updateInset = (idx, key, val) => {
    setInsets((prev) => prev.map((item, i) => (i === idx ? { ...item, [key]: val } : item)));
  };

  const activeGrade = gradeMode === "auto" ? AUTO_GRADE : gradeConfig;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const W = 1920;
    const H = 1080;
    let cancelled = false;

    const loadImg = (src) =>
      new Promise((resolve) => {
        if (!src) return resolve(null);
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    (async () => {
      const [bgImg, heroImg, ...insetImgs] = await Promise.all([
        loadImg(bgPreview),
        loadImg(heroCutoutUrl),
        ...insets.map((i) => loadImg(i.url)),
      ]);
      if (cancelled) return;

      ctx.clearRect(0, 0, W, H);
      const satFilter = colorGrade ? `contrast(${activeGrade.contrast}) saturate(${1 + activeGrade.vibrance})` : "none";

      if (bgImg) {
        const scale = Math.max(W / bgImg.width, H / bgImg.height);
        const dw = bgImg.width * scale;
        const dh = bgImg.height * scale;
        ctx.save();
        ctx.filter = satFilter;
        ctx.drawImage(bgImg, (W - dw) / 2, (H - dh) * 0.3, dw, dh);
        ctx.restore();
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        grad.addColorStop(0, "#1a2232");
        grad.addColorStop(1, "#0d1118");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);
      }

      const nextBounds = { text: null, hero: null, insets: [] };

      const word = (bigText || "").toUpperCase().trim();
      if (word) {
        ctx.save();
        const fontName = fontFamily === "impact" ? "Impact" : fontFamily === "arialbd" ? "Arial Black" : "Segoe UI Black, Arial Black, sans-serif";
        ctx.font = `900 ${fontSize}px ${fontName}`;
        ctx.textBaseline = "top";
        ctx.fillStyle = textColor;
        ctx.shadowColor = "rgba(10, 12, 16, 0.5)";
        ctx.shadowBlur = 28;
        ctx.shadowOffsetY = 12;

        const letters = word.split("");
        const widths = letters.map((ch) => ctx.measureText(ch).width);
        const xs = [0];
        for (let i = 1; i < letters.length; i++) {
          xs.push(xs[i - 1] + widths[i - 1] + letterSpacing);
        }
        const totalW = xs[xs.length - 1] + widths[widths.length - 1];
        const startX = (W - totalW) / 2 + textXOffset;
        const topY = textY + fontSize * 0.14;

        nextBounds.text = { x: startX, y: topY, w: totalW, h: fontSize * 0.78 };
        letters.forEach((ch, i) => ctx.fillText(ch, startX + xs[i], topY));

        const mini = (miniText || "").toUpperCase().trim();
        if (mini && letters.length >= 2) {
          const idx = Math.max(0, Math.min(letters.length - 2, miniPairIndex));
          const midX = (startX + xs[idx] + widths[idx] + startX + xs[idx + 1]) / 2;
          const midY = topY + fontSize * 0.44;
          const miniSize = Math.max(20, Math.round(fontSize * 0.055));
          ctx.font = `900 ${miniSize}px ${fontName}`;
          const mw = ctx.measureText(mini).width;
          const pw = mw + 40;
          const ph = miniSize + 22;

          ctx.shadowBlur = 14;
          ctx.fillStyle = pillColor;
          ctx.beginPath();
          ctx.roundRect(midX - pw / 2, midY - ph / 2, pw, ph, 14);
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = "#ffffff";
          ctx.stroke();

          ctx.shadowBlur = 0;
          ctx.fillStyle = "#ffffff";
          ctx.textBaseline = "middle";
          ctx.textAlign = "center";
          ctx.fillText(mini, midX, midY + 1);
        }
        ctx.restore();
      }

      if (heroImg) {
        const targetH = H * heroScale;
        const targetW = heroImg.width * (targetH / heroImg.height);
        const hx = W * heroX - targetW / 2;
        const hy = H - targetH + heroYOffset;
        nextBounds.hero = { x: hx, y: hy, w: targetW, h: targetH };
        ctx.save();
        ctx.shadowColor = "rgba(10, 12, 16, 0.45)";
        ctx.shadowBlur = 26;
        ctx.shadowOffsetX = 10;
        ctx.shadowOffsetY = 12;
        if (portraitRetouch) {
          const bright = 1 + activeGrade.shadowLift * 0.65;
          ctx.filter = `brightness(${bright.toFixed(2)}) contrast(1.06)`;
        }
        ctx.drawImage(heroImg, hx, hy, targetW, targetH);
        ctx.restore();
      }

      insetImgs.forEach((img, idx) => {
        if (!img) return;
        const ic = insets[idx];
        const r = ic.diameter / 2;
        const cx = ic.x;
        const cy = ic.y;
        nextBounds.insets[idx] = { cx, cy, r: r + insetBorderWidth, x: cx - r, y: cy - r, w: ic.diameter, h: ic.diameter };

        ctx.save();
        ctx.shadowColor = "rgba(10, 12, 16, 0.55)";
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 10;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(cx, cy, r + insetBorderWidth, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.filter = satFilter;
        const side = Math.min(img.width, img.height) / (ic.zoom || 1);
        const cropX = ic.cropX ?? 0.5;
        const cropY = ic.cropY ?? 0.48;
        const sx = Math.max(0, Math.min(img.width - side, img.width * cropX - side / 2));
        const sy = Math.max(0, Math.min(img.height - side, img.height * cropY - side / 2));
        ctx.drawImage(img, sx, sy, side, side, cx - r, cy - r, ic.diameter, ic.diameter);
        ctx.restore();
      });

      boundsRef.current = nextBounds;

      if (selectedEl) {
        let box = null;
        if (selectedEl.type === "text" && nextBounds.text) box = nextBounds.text;
        if (selectedEl.type === "hero" && nextBounds.hero) box = nextBounds.hero;
        if (selectedEl.type === "inset" && nextBounds.insets[selectedEl.index]) box = nextBounds.insets[selectedEl.index];
        if (box) {
          ctx.save();
          ctx.strokeStyle = "#00c2ff";
          ctx.lineWidth = 4;
          ctx.setLineDash([12, 8]);
          ctx.strokeRect(box.x, box.y, box.w, box.h);
          ctx.setLineDash([]);
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "#00c2ff";
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(box.x + box.w, box.y + box.h, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    bgPreview,
    heroCutoutUrl,
    insets,
    bigText,
    miniText,
    miniPairIndex,
    fontFamily,
    textColor,
    pillColor,
    fontSize,
    textY,
    textXOffset,
    letterSpacing,
    heroScale,
    heroX,
    heroYOffset,
    insetBorderWidth,
    colorGrade,
    gradeMode,
    gradeConfig,
    portraitRetouch,
    selectedEl,
  ]);

  const toCanvasCoords = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 1920,
      y: ((e.clientY - rect.top) / rect.height) * 1080,
    };
  };

  const hitTest = (pt) => {
    const b = boundsRef.current;
    if (selectedEl) {
      let box = null;
      if (selectedEl.type === "text") box = b.text;
      if (selectedEl.type === "hero") box = b.hero;
      if (selectedEl.type === "inset") box = b.insets[selectedEl.index];
      if (box && Math.hypot(pt.x - (box.x + box.w), pt.y - (box.y + box.h)) <= 28) {
        return { mode: "resize", target: selectedEl };
      }
    }
    for (let i = b.insets.length - 1; i >= 0; i--) {
      const ins = b.insets[i];
      if (ins && Math.hypot(pt.x - ins.cx, pt.y - ins.cy) <= ins.r) {
        return { mode: "move", target: { type: "inset", index: i } };
      }
    }
    if (b.hero && pt.x >= b.hero.x && pt.x <= b.hero.x + b.hero.w && pt.y >= b.hero.y && pt.y <= b.hero.y + b.hero.h) {
      return { mode: "move", target: { type: "hero" } };
    }
    if (b.text && pt.x >= b.text.x && pt.x <= b.text.x + b.text.w && pt.y >= b.text.y && pt.y <= b.text.y + b.text.h) {
      return { mode: "move", target: { type: "text" } };
    }
    return null;
  };

  const selectLayer = (target) => {
    setSelectedEl(target);
    if (target.type === "inset") setRightTab("insets");
    if (target.type === "text") setRightTab("text");
  };

  const onCanvasPointerDown = (e) => {
    const pt = toCanvasCoords(e);
    const hit = hitTest(pt);
    if (!hit) {
      setSelectedEl(null);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    selectLayer(hit.target);
    dragRef.current = {
      ...hit,
      startPt: pt,
      startValues: {
        textXOffset,
        textY,
        fontSize,
        heroX,
        heroYOffset,
        heroScale,
        inset: hit.target.type === "inset" ? { ...insets[hit.target.index] } : null,
      },
    };
    setCursorStyle(hit.mode === "resize" ? "nwse-resize" : "grabbing");
  };

  const onCanvasPointerMove = (e) => {
    const pt = toCanvasCoords(e);
    if (!dragRef.current) {
      const hit = hitTest(pt);
      setCursorStyle(hit ? (hit.mode === "resize" ? "nwse-resize" : "grab") : "default");
      return;
    }
    const { mode, target, startPt, startValues } = dragRef.current;
    const dx = pt.x - startPt.x;
    const dy = pt.y - startPt.y;

    if (mode === "move") {
      if (target.type === "inset") {
        updateInset(target.index, "x", Math.round(startValues.inset.x + dx));
        updateInset(target.index, "y", Math.round(startValues.inset.y + dy));
      } else if (target.type === "hero") {
        setHeroX(Math.max(0.05, Math.min(0.95, Number((startValues.heroX + dx / 1920).toFixed(3)))));
        setHeroYOffset(Math.round(startValues.heroYOffset + dy));
      } else if (target.type === "text") {
        setTextXOffset(Math.round(startValues.textXOffset + dx));
        setTextY(Math.round(startValues.textY + dy));
      }
    } else if (mode === "resize") {
      const delta = (dx + dy) * 0.5;
      if (target.type === "inset") {
        updateInset(target.index, "diameter", Math.max(120, Math.min(700, Math.round(startValues.inset.diameter + delta))));
      } else if (target.type === "hero") {
        setHeroScale(Math.max(0.35, Math.min(1.25, Number((startValues.heroScale + delta / 1080).toFixed(3)))));
      } else if (target.type === "text") {
        setFontSize(Math.max(220, Math.min(780, Math.round(startValues.fontSize + delta * 0.65))));
      }
    }
  };

  const onCanvasPointerUp = (e) => {
    if (dragRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {}
      dragRef.current = null;
      setCursorStyle("grab");
    }
  };

  const onCanvasWheel = (e) => {
    const pt = toCanvasCoords(e);
    const hit = hitTest(pt);
    const target = hit ? hit.target : selectedEl;
    if (!target) return;
    e.preventDefault();
    const step = e.deltaY < 0 ? 1 : -1;
    if (target.type === "inset") {
      const cur = insets[target.index]?.diameter || 340;
      updateInset(target.index, "diameter", Math.max(120, Math.min(700, cur + step * 16)));
    } else if (target.type === "hero") {
      setHeroScale((s) => Math.max(0.35, Math.min(1.25, Number((s + step * 0.02).toFixed(3)))));
    } else if (target.type === "text") {
      setFontSize((f) => Math.max(220, Math.min(780, f + step * 15)));
    }
  };

  const handleExport = async (fmt) => {
    setExporting(true);
    setStatusMsg(`Rendering 1920×1080 ${fmt.toUpperCase()}...`);
    try {
      const fd = new FormData();
      const config = {
        bigText,
        miniText,
        miniPairIndex,
        fontFamily,
        textColor,
        pillColor,
        fontSize,
        textY,
        textXOffset,
        letterSpacing,
        heroScale,
        heroX,
        heroYOffset,
        insetBorderWidth,
        colorGrade,
        gradeConfig: activeGrade,
        portraitRetouch,
        insets: insets.map(({ diameter, x, y, zoom, cropX, cropY }) => ({
          diameter,
          x,
          y,
          zoom,
          cropX: cropX ?? 0.5,
          cropY: cropY ?? 0.48,
        })),
      };
      fd.append("config_json", JSON.stringify(config));
      fd.append("export_format", fmt);
      if (bgFile) fd.append("bg_file", bgFile);
      if (heroCutoutUrl && heroCutoutUrl.startsWith("data:")) {
        fd.append("hero_cutout_file", dataURLtoBlob(heroCutoutUrl), "hero_cutout.png");
      } else if (heroRawFile) {
        fd.append("hero_cutout_file", heroRawFile);
      }
      for (const item of insets) {
        fd.append("inset_files", item.file);
      }

      const res = await fetch(`${API_BASE}/api/render`, { method: "POST", body: fd });
      if (!res.ok) throw new Error("Render failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fmt === "zip" ? "thumbnail_layers.zip" : `thumbnail.${fmt}`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg(`Exported ${a.download}`);
    } catch {
      setStatusMsg("Backend offline — start Python server on port 8000");
    } finally {
      setExporting(false);
    }
  };

  const pairs =
    bigText.trim().length >= 2
      ? Array.from({ length: bigText.trim().length - 1 }, (_, i) => ({
          idx: i,
          label: `${bigText.trim()[i].toUpperCase()} – ${bigText.trim()[i + 1].toUpperCase()}`,
        }))
      : [];

  return (
    <div className="app-shell">
      <header className="menubar">
        <div className="brand">
          <div className="brand-icon">
            <Sparkles size={14} />
          </div>
          <span>ThumbX</span>
          <span className="res-chip">1920 × 1080</span>
        </div>
        <div className="export-actions">
          <button className="btn btn-ghost" onClick={handleReset} title="Reset workspace">
            <RotateCcw size={13} />
            Reset
          </button>
          <button className="btn" disabled={exporting} onClick={() => handleExport("zip")}>
            <Layers size={13} />
            PSD Layers (.ZIP)
          </button>
          <button className="btn" disabled={exporting} onClick={() => handleExport("jpg")}>
            <Download size={13} />
            JPG
          </button>
          <button className="btn btn-primary" disabled={exporting} onClick={() => handleExport("png")}>
            <Download size={13} />
            {exporting ? "Exporting..." : "Export PNG"}
          </button>
        </div>
      </header>

      <div className="editor-grid">
        {/* LEFT PANE: Media Bin & Templates */}
        <aside className="dock-left">
          <div className="dock-tabs">
            <button className={`dock-tab ${leftTab === "media" ? "active" : ""}`} onClick={() => setLeftTab("media")}>
              <Upload size={13} /> Media Bin
            </button>
            <button className={`dock-tab ${leftTab === "templates" ? "active" : ""}`} onClick={() => setLeftTab("templates")}>
              <LayoutTemplate size={13} /> Templates
            </button>
          </div>

          <div className="dock-body">
            {leftTab === "media" ? (
              <>
                <div className="group">
                  <div className="group-title">Source Footage</div>
                  <div className="asset-grid">
                    <label className={`asset-slot ${bgFile ? "ready" : ""}`}>
                      <ImageIcon size={17} />
                      <span>{bgFile ? "Background ✓" : "Background"}</span>
                      <input type="file" accept="image/*" onChange={handleBgUpload} />
                    </label>
                    <label className={`asset-slot ${heroCutoutUrl ? "ready" : ""}`}>
                      <UserCheck size={17} />
                      <span>{cuttingOut ? "Cutting out..." : heroCutoutUrl ? "Hero Cutout ✓" : "Main Subject"}</span>
                      <input type="file" accept="image/*" onChange={handleHeroUpload} />
                    </label>
                  </div>
                </div>

                <div className="group">
                  <div className="group-title">Circular Insets ({insets.length}/3)</div>
                  {insets.length < 3 && (
                    <label className="asset-slot">
                      <Upload size={15} />
                      <span>Import Inset Photo(s)</span>
                      <input type="file" accept="image/*" multiple onChange={handleAddInset} />
                    </label>
                  )}
                  {insets.map((_, idx) => (
                    <div
                      key={idx}
                      className={`layer-row ${selectedEl?.type === "inset" && selectedEl.index === idx ? "active" : ""}`}
                      onClick={() => selectLayer({ type: "inset", index: idx })}
                    >
                      <span>Circle {idx + 1}</span>
                      <button className="btn btn-ghost" style={{ height: 22, padding: "0 6px" }} onClick={(e) => { e.stopPropagation(); removeInset(idx); }}>
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="preset-list">
                {PRESETS.map((p) => (
                  <button key={p.id} className={`preset-item ${activePreset === p.id ? "active" : ""}`} onClick={() => applyPreset(p)}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 12 }}>{p.name}</div>
                      <div style={{ fontSize: 10.5, color: "var(--muted)", marginTop: 2 }}>{p.desc}</div>
                    </div>
                    <span className="preset-swatch" style={{ background: p.swatch }} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* CENTER PANE: Artboard Viewport */}
        <main className="viewport">
          <div className="canvas-wrap">
            <canvas
              ref={canvasRef}
              width={1920}
              height={1080}
              style={{ cursor: cursorStyle, touchAction: "none" }}
              onPointerDown={onCanvasPointerDown}
              onPointerMove={onCanvasPointerMove}
              onPointerUp={onCanvasPointerUp}
              onWheel={onCanvasWheel}
            />
          </div>
          <div className="transport-bar">
            <span>1920 × 1080</span>
            <span>•</span>
            <span>Drag layer to move • Drag corner handle or scroll to resize</span>
            <span>•</span>
            <span style={{ color: "#7dd3fc" }}>{statusMsg}</span>
          </div>
        </main>

        {/* RIGHT PANE: Properties Inspector + Photoshop Layers */}
        <aside className="dock-right">
          <div className="inspector-top">
            <div className="dock-tabs">
              <button className={`dock-tab ${rightTab === "text" ? "active" : ""}`} onClick={() => setRightTab("text")}>
                <Type size={13} /> Text & Hero
              </button>
              <button className={`dock-tab ${rightTab === "insets" ? "active" : ""}`} onClick={() => setRightTab("insets")}>
                <Sliders size={13} /> Circles
              </button>
              <button className={`dock-tab ${rightTab === "color" ? "active" : ""}`} onClick={() => setRightTab("color")}>
                <Palette size={13} /> Color
              </button>
            </div>

            <div className="dock-body">
              {rightTab === "text" && (
                <>
                  <div className="group">
                    <div className="group-title">Typography</div>
                    <div className="two-col">
                      <div className="prop">
                        <div className="prop-row"><span>Big Word</span></div>
                        <input type="text" value={bigText} onChange={(e) => setBigText(e.target.value)} maxLength={10} />
                      </div>
                      <div className="prop">
                        <div className="prop-row"><span>Mini Pill</span></div>
                        <input type="text" value={miniText} onChange={(e) => setMiniText(e.target.value)} maxLength={18} />
                      </div>
                    </div>
                    {pairs.length > 0 && miniText.trim() && (
                      <div className="prop">
                        <div className="prop-row"><span>Pill Position</span></div>
                        <select value={miniPairIndex} onChange={(e) => setMiniPairIndex(Number(e.target.value))}>
                          {pairs.map((p) => (
                            <option key={p.idx} value={p.idx}>{p.label}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    <div className="prop">
                      <div className="prop-row"><span>Font</span></div>
                      <select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
                        <option value="seguibl">Segoe UI Black</option>
                        <option value="impact">Impact</option>
                        <option value="arialbd">Arial Black</option>
                      </select>
                    </div>
                    <div className="two-col">
                      <label className="color-pick">
                        <span>Text</span>
                        <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
                      </label>
                      <label className="color-pick">
                        <span>Pill</span>
                        <input type="color" value={pillColor} onChange={(e) => setPillColor(e.target.value)} />
                      </label>
                    </div>
                    <div className="prop">
                      <div className="prop-row">
                        <span>Font Size</span>
                        <div className="stepper">
                          <button onClick={() => setFontSize((f) => Math.max(220, f - 20))}>-</button>
                          <span>{fontSize}px</span>
                          <button onClick={() => setFontSize((f) => Math.min(780, f + 20))}>+</button>
                        </div>
                      </div>
                      <input type="range" min="220" max="780" value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
                    </div>
                    <div className="prop">
                      <div className="prop-row"><span>Tracking</span><span>{letterSpacing}px</span></div>
                      <input type="range" min="-70" max="40" value={letterSpacing} onChange={(e) => setLetterSpacing(Number(e.target.value))} />
                    </div>
                    <div className="prop">
                      <div className="prop-row"><span>Text Y</span><span>{textY}px</span></div>
                      <input type="range" min="-120" max="380" value={textY} onChange={(e) => setTextY(Number(e.target.value))} />
                    </div>
                  </div>

                  {heroCutoutUrl && (
                    <div className="group">
                      <div className="group-title">Hero Subject</div>
                      <div className="prop">
                        <div className="prop-row">
                          <span>Scale</span>
                          <div className="stepper">
                            <button onClick={() => setHeroScale((s) => Math.max(0.35, Number((s - 0.03).toFixed(2))))}>-</button>
                            <span>{Math.round(heroScale * 100)}%</span>
                            <button onClick={() => setHeroScale((s) => Math.min(1.25, Number((s + 0.03).toFixed(2))))}>+</button>
                          </div>
                        </div>
                        <input type="range" min="0.35" max="1.25" step="0.01" value={heroScale} onChange={(e) => setHeroScale(Number(e.target.value))} />
                      </div>
                    </div>
                  )}
                </>
              )}

              {rightTab === "insets" && (
                <>
                  <div className="group">
                    <div className="prop">
                      <div className="prop-row"><span>Border Width</span><span>{insetBorderWidth}px</span></div>
                      <input type="range" min="0" max="24" value={insetBorderWidth} onChange={(e) => setInsetBorderWidth(Number(e.target.value))} />
                    </div>
                  </div>
                  {insets.length === 0 && <div style={{ color: "var(--muted)", padding: 8 }}>Import circular insets from the Media Bin.</div>}
                  {insets.map((ins, idx) => (
                    <div className="group" key={idx}>
                      <div className="group-title">Circle {idx + 1}</div>
                      <div className="prop">
                        <div className="prop-row">
                          <span>Circle Size</span>
                          <div className="stepper">
                            <button onClick={() => updateInset(idx, "diameter", Math.max(120, ins.diameter - 20))}>-</button>
                            <span>{ins.diameter}px</span>
                            <button onClick={() => updateInset(idx, "diameter", Math.min(700, ins.diameter + 20))}>+</button>
                          </div>
                        </div>
                        <input type="range" min="120" max="700" value={ins.diameter} onChange={(e) => updateInset(idx, "diameter", Number(e.target.value))} />
                      </div>
                      <div className="prop">
                        <div className="prop-row"><span>Inner Zoom</span><span>{Math.round((ins.zoom || 1.05) * 100)}%</span></div>
                        <input type="range" min="1" max="2.4" step="0.05" value={ins.zoom || 1.05} onChange={(e) => updateInset(idx, "zoom", Number(e.target.value))} />
                      </div>
                      <div className="two-col">
                        <div className="prop">
                          <div className="prop-row"><span>Pan X</span><span>{Math.round((ins.cropX ?? 0.5) * 100)}%</span></div>
                          <input type="range" min="0" max="1" step="0.02" value={ins.cropX ?? 0.5} onChange={(e) => updateInset(idx, "cropX", Number(e.target.value))} />
                        </div>
                        <div className="prop">
                          <div className="prop-row"><span>Pan Y</span><span>{Math.round((ins.cropY ?? 0.48) * 100)}%</span></div>
                          <input type="range" min="0" max="1" step="0.02" value={ins.cropY ?? 0.48} onChange={(e) => updateInset(idx, "cropY", Number(e.target.value))} />
                        </div>
                      </div>
                    </div>
                  ))}
                </>
              )}

              {rightTab === "color" && (
                <div className="group">
                  <div className="group-title">Color Grading & Retouch</div>
                  <label className="toggle-row">
                    <span>Color Grading</span>
                    <input type="checkbox" checked={colorGrade} onChange={(e) => setColorGrade(e.target.checked)} />
                  </label>
                  {colorGrade && (
                    <>
                      <div className="segmented">
                        <button className={gradeMode === "auto" ? "active" : ""} onClick={() => { setGradeMode("auto"); setGradeConfig(AUTO_GRADE); }}>Auto Grade</button>
                        <button className={gradeMode === "custom" ? "active" : ""} onClick={() => setGradeMode("custom")}>Custom</button>
                      </div>
                      {gradeMode === "custom" && (
                        <>
                          <div className="prop">
                            <div className="prop-row"><span>Vibrance</span><span>{Math.round(gradeConfig.vibrance * 100)}%</span></div>
                            <input type="range" min="0" max="0.5" step="0.02" value={gradeConfig.vibrance} onChange={(e) => setGradeConfig((g) => ({ ...g, vibrance: Number(e.target.value) }))} />
                          </div>
                          <div className="prop">
                            <div className="prop-row"><span>Warmth</span><span>{Math.round(gradeConfig.warmth * 100)}%</span></div>
                            <input type="range" min="-0.08" max="0.15" step="0.01" value={gradeConfig.warmth} onChange={(e) => setGradeConfig((g) => ({ ...g, warmth: Number(e.target.value) }))} />
                          </div>
                          <div className="prop">
                            <div className="prop-row"><span>Contrast</span><span>{gradeConfig.contrast.toFixed(2)}x</span></div>
                            <input type="range" min="0.9" max="1.35" step="0.02" value={gradeConfig.contrast} onChange={(e) => setGradeConfig((g) => ({ ...g, contrast: Number(e.target.value) }))} />
                          </div>
                          <div className="prop">
                            <div className="prop-row"><span>Sharpness</span><span>{gradeConfig.sharpness.toFixed(2)}x</span></div>
                            <input type="range" min="1.0" max="1.45" step="0.02" value={gradeConfig.sharpness} onChange={(e) => setGradeConfig((g) => ({ ...g, sharpness: Number(e.target.value) }))} />
                          </div>
                        </>
                      )}
                    </>
                  )}
                  <label className="toggle-row">
                    <span>Portrait Retouch</span>
                    <input type="checkbox" checked={portraitRetouch} onChange={(e) => setPortraitRetouch(e.target.checked)} />
                  </label>
                  {portraitRetouch && gradeMode === "custom" && (
                    <div className="prop">
                      <div className="prop-row"><span>Shadow Lift</span><span>{Math.round(gradeConfig.shadowLift * 100)}%</span></div>
                      <input type="range" min="0" max="0.22" step="0.01" value={gradeConfig.shadowLift} onChange={(e) => setGradeConfig((g) => ({ ...g, shadowLift: Number(e.target.value) }))} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Photoshop-Style Layer Stack */}
          <div className="layers-dock">
            <div className="layers-header">
              <Layers size={13} /> Layers
            </div>
            <div className="layers-list">
              {insets.map((_, idx) => (
                <div
                  key={idx}
                  className={`layer-row ${selectedEl?.type === "inset" && selectedEl.index === idx ? "active" : ""}`}
                  onClick={() => selectLayer({ type: "inset", index: idx })}
                >
                  <span>Circle {idx + 1}</span>
                  <span className="layer-tag">INSET</span>
                </div>
              ))}
              {heroCutoutUrl && (
                <div className={`layer-row ${selectedEl?.type === "hero" ? "active" : ""}`} onClick={() => selectLayer({ type: "hero" })}>
                  <span>Main Subject</span>
                  <span className="layer-tag">CUTOUT</span>
                </div>
              )}
              <div className={`layer-row ${selectedEl?.type === "text" ? "active" : ""}`} onClick={() => selectLayer({ type: "text" })}>
                <span>{bigText || "VLOG"}</span>
                <span className="layer-tag">TEXT</span>
              </div>
              <div className="layer-row" onClick={() => setLeftTab("media")}>
                <span>{bgFile ? "Background Photo" : "Background"}</span>
                <span className="layer-tag">BG</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
