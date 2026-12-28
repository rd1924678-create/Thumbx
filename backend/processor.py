import io
import zipfile
from pathlib import Path
from typing import List, Optional, Tuple

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont, ImageOps
from rembg import new_session, remove

W, H = 1920, 1080

FONT_MAP = {
    "seguibl": r"C:\Windows\Fonts\seguibl.ttf",
    "impact": r"C:\Windows\Fonts\impact.ttf",
    "arialbd": r"C:\Windows\Fonts\arialbd.ttf",
}

_REMBG_SESSION = None


def get_rembg_session():
    global _REMBG_SESSION
    if _REMBG_SESSION is None:
        _REMBG_SESSION = new_session("u2net_human_seg")
    return _REMBG_SESSION


def retouch_hero_portrait(
    rgb_img: Image.Image,
    shadow_lift: float = 0.11,
    sharpness: float = 1.22,
) -> Image.Image:
    """Crisp thumbnail portrait retouch: lift under-eye/face shadows, brighten skin evenly, sharpen cleanly."""
    rgb = rgb_img.convert("RGB")
    arr = np.array(rgb, dtype=np.float32) / 255.0

    luma = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    shadow_weight = np.clip((0.55 - luma) / 0.55, 0.0, 1.0) ** 1.4
    skin_like = (arr[:, :, 0] > arr[:, :, 2]) & (luma > 0.10) & (luma < 0.72)
    lift = np.where(skin_like, shadow_lift * shadow_weight, (shadow_lift * 0.27) * shadow_weight)
    arr = np.clip(arr + lift[:, :, None], 0.0, 1.0)
    arr = np.power(arr, 0.90)

    luma2 = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    sat = arr.max(axis=2) - arr.min(axis=2)
    boost = 1.0 + 0.16 * (1.0 - sat)
    arr = luma2[:, :, None] + (arr - luma2[:, :, None]) * boost[:, :, None]
    arr = np.clip(arr, 0.0, 1.0)

    out = Image.fromarray((arr * 255.0).astype(np.uint8), "RGB")
    out = ImageEnhance.Contrast(out).enhance(1.06)
    out = out.filter(ImageFilter.UnsharpMask(radius=1.8, percent=135, threshold=2))
    out = ImageEnhance.Sharpness(out).enhance(sharpness)
    return out


def color_grade(
    img: Image.Image,
    vibrance: float = 0.24,
    warmth: float = 0.06,
    contrast: float = 1.12,
    sharpness: float = 1.14,
) -> Image.Image:
    """Cohesive travel-vlog color grade: S-curve contrast, warm highlights, cool shadows, vibrance."""
    rgb = img.convert("RGB")
    arr = np.array(rgb, dtype=np.float32) / 255.0

    arr = np.clip(arr, 0.0, 1.0)
    arr = np.clip(arr - 0.055 * np.sin(2.0 * np.pi * arr), 0.0, 1.0)

    luma = 0.299 * arr[:, :, 0] + 0.587 * arr[:, :, 1] + 0.114 * arr[:, :, 2]
    hi_mask = np.clip((luma - 0.45) / 0.55, 0.0, 1.0)
    sh_mask = np.clip((0.45 - luma) / 0.45, 0.0, 1.0)
    arr[:, :, 0] += warmth * hi_mask - (warmth * 0.45) * sh_mask
    arr[:, :, 1] += (warmth * 0.35) * hi_mask
    arr[:, :, 2] -= (warmth * 0.55) * hi_mask - (warmth * 0.55) * sh_mask
    arr = np.clip(arr, 0.0, 1.0)

    max_c = arr.max(axis=2)
    min_c = arr.min(axis=2)
    sat = max_c - min_c
    boost = 1.0 + vibrance * (1.0 - sat)
    gray = luma[:, :, None]
    arr = np.clip(gray + (arr - gray) * boost[:, :, None], 0.0, 1.0)

    graded = Image.fromarray((arr * 255.0).astype(np.uint8), "RGB")
    graded = ImageEnhance.Contrast(graded).enhance(contrast)
    graded = ImageEnhance.Sharpness(graded).enhance(sharpness)
    return graded


def cutout_hero_image(img_bytes: bytes) -> Image.Image:
    """Remove background cleanly using u2net_human_seg + sky-fringe cleanup so hair edges are crisp."""
    raw = Image.open(io.BytesIO(img_bytes)).convert("RGBA")

    # Pad top slightly with reflected/edge pixels if hair touches top edge so segmentation sees full head boundary
    pad_top = 48
    padded = Image.new("RGBA", (raw.width, raw.height + pad_top), (135, 175, 220, 255))
    padded.paste(raw, (0, pad_top))

    cutout_padded = remove(padded, session=get_rembg_session(), alpha_matting=False)
    cutout = cutout_padded.crop((0, pad_top, raw.width, raw.height + pad_top))

    # Trim transparent margins
    bbox = cutout.getbbox()
    if bbox:
        cutout = cutout.crop(bbox)

    arr = np.array(cutout, dtype=np.float32)
    r, g, b, a = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3]

    # Remove any trapped bright blue/white sky pixels inside upper wispy hair (never touch warm skin where r > b + 6)
    h_cut = arr.shape[0]
    upper_zone = np.zeros_like(a, dtype=bool)
    upper_zone[: int(h_cut * 0.25), :] = True

    luma = 0.299 * r + 0.587 * g + 0.114 * b
    sky_blue = (b > r + 8) & (luma > 120)
    bright_white_sky = (luma > 210) & (b >= r - 4)
    trapped_sky = upper_zone & (sky_blue | bright_white_sky)
    a[trapped_sky] = 0.0

    # Clean faint outer halo & semi-transparent edge pixels
    a[a < 90] = 0.0
    edge = (a > 0) & (a < 210) & (luma > 155)
    a[edge] *= 0.20
    r[edge] *= 0.50
    g[edge] *= 0.50
    b[edge] *= 0.50

    arr[:, :, 0], arr[:, :, 1], arr[:, :, 2], arr[:, :, 3] = r, g, b, a
    cleaned = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")

    # Smooth alpha slightly (1px) for clean anti-aliased hair edges
    alpha_clean = cleaned.split()[3].filter(ImageFilter.GaussianBlur(0.6))
    cleaned.putalpha(alpha_clean)

    bbox2 = cleaned.getbbox()
    return cleaned.crop(bbox2) if bbox2 else cleaned


def add_drop_shadow(rgba_img: Image.Image, offset=(0, 14), blur_radius=26, opacity=0.50) -> Image.Image:
    alpha = rgba_img.split()[3]
    shadow_alpha = alpha.point(lambda p: int(p * opacity))
    shadow_mask = Image.new("RGBA", rgba_img.size, (10, 12, 16, 255))
    shadow_mask.putalpha(shadow_alpha)

    canvas = Image.new("RGBA", rgba_img.size, (0, 0, 0, 0))
    canvas.paste(shadow_mask, offset)
    canvas = canvas.filter(ImageFilter.GaussianBlur(blur_radius))
    canvas.alpha_composite(rgba_img)
    return canvas


def make_circular_badge(
    img: Image.Image,
    diameter: int,
    border_width: int = 11,
    crop_center: Tuple[float, float] = (0.5, 0.5),
    zoom: float = 1.05,
    apply_grade: bool = True,
) -> Image.Image:
    rgba = img.convert("RGBA")
    iw, ih = rgba.size
    side = max(16, int(min(iw, ih) / max(0.5, zoom)))
    cx = int(iw * crop_center[0])
    cy = int(ih * crop_center[1])
    x0 = max(0, min(iw - side, cx - side // 2))
    y0 = max(0, min(ih - side, cy - side // 2))
    cropped = rgba.crop((x0, y0, x0 + side, y0 + side)).resize((diameter, diameter), Image.Resampling.LANCZOS)

    if apply_grade:
        cropped = color_grade(cropped, vibrance=0.24, warmth=0.06, contrast=1.10, sharpness=1.15).convert("RGBA")

    scale = 4
    total_d = diameter + border_width * 2
    pad = 45
    canvas_size = total_d + pad * 2

    mask_hr = Image.new("L", (total_d * scale, total_d * scale), 0)
    ImageDraw.Draw(mask_hr).ellipse((0, 0, total_d * scale - 1, total_d * scale - 1), fill=255)
    border_mask = mask_hr.resize((total_d, total_d), Image.Resampling.LANCZOS)

    inner_mask_hr = Image.new("L", (diameter * scale, diameter * scale), 0)
    ImageDraw.Draw(inner_mask_hr).ellipse((0, 0, diameter * scale - 1, diameter * scale - 1), fill=255)
    inner_mask = inner_mask_hr.resize((diameter, diameter), Image.Resampling.LANCZOS)

    badge = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    white_circle = Image.new("RGBA", (total_d, total_d), (255, 255, 255, 255))
    white_circle.putalpha(border_mask)
    badge.paste(white_circle, (pad, pad), white_circle)

    cropped.putalpha(inner_mask)
    badge.paste(cropped, (pad + border_width, pad + border_width), cropped)
    return add_drop_shadow(badge, offset=(0, 10), blur_radius=22, opacity=0.55)


def render_thumbnail_layers(
    bg_img: Optional[Image.Image],
    hero_cutout_img: Optional[Image.Image],
    inset_imgs: List[Image.Image],
    config: dict,
) -> Tuple[Image.Image, dict]:
    """Render all 4 Photoshop-style layers and return (final_rgba, layers_dict)."""
    do_grade = config.get("colorGrade", True)
    do_retouch = config.get("portraitRetouch", True)
    grade_cfg = config.get("gradeConfig") or {}
    g_vibrance = float(grade_cfg.get("vibrance", 0.24))
    g_warmth = float(grade_cfg.get("warmth", 0.06))
    g_contrast = float(grade_cfg.get("contrast", 1.12))
    g_sharpness = float(grade_cfg.get("sharpness", 1.14))
    g_shadow_lift = float(grade_cfg.get("shadowLift", 0.11))

    # Layer 1: Background
    if bg_img is not None:
        bg = ImageOps.fit(bg_img.convert("RGB"), (W, H), method=Image.Resampling.LANCZOS, centering=(0.5, 0.30))
        if do_grade:
            bg = color_grade(bg, vibrance=g_vibrance, warmth=g_warmth, contrast=g_contrast, sharpness=g_sharpness)
        bg_rgba = bg.convert("RGBA")
    else:
        bg_rgba = Image.new("RGBA", (W, H), (22, 32, 48, 255))

    # Layer 2: Giant Text + Mini Pill Badge
    text_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw = ImageDraw.Draw(text_layer)

    big_text = (config.get("bigText") or "VLOG").upper().strip()
    mini_text = (config.get("miniText") or "").upper().strip()
    font_key = config.get("fontFamily", "seguibl")
    font_path = FONT_MAP.get(font_key, FONT_MAP["seguibl"])
    font_size = int(config.get("fontSize", 575))
    text_y = int(config.get("textY", 65))
    text_x_offset = int(config.get("textXOffset", -35))
    letter_spacing = int(config.get("letterSpacing", -28))
    mini_pair_index = int(config.get("miniPairIndex", max(0, len(big_text) - 2)))
    text_color_hex = config.get("textColor", "#ffffff").lstrip("#")
    text_rgb = tuple(int(text_color_hex[i:i+2], 16) for i in (0, 2, 4)) if len(text_color_hex) == 6 else (255, 255, 255)
    pill_color_hex = config.get("pillColor", "#0e1623").lstrip("#")
    pill_rgb = tuple(int(pill_color_hex[i:i+2], 16) for i in (0, 2, 4)) if len(pill_color_hex) == 6 else (14, 22, 35)

    if big_text:
        font_big = ImageFont.truetype(font_path, font_size)
        letters = list(big_text)
        boxes = [draw.textbbox((0, 0), ch, font=font_big) for ch in letters]
        widths = [b[2] - b[0] for b in boxes]

        xs = [0]
        for i in range(1, len(letters)):
            xs.append(xs[-1] + widths[i - 1] + letter_spacing)

        total_w = xs[-1] + widths[-1]
        start_x = (W - total_w) // 2 + text_x_offset

        letter_boxes = []
        for i, ch in enumerate(letters):
            lx = start_x + xs[i] - boxes[i][0]
            draw.text((lx, text_y), ch, font=font_big, fill=(*text_rgb, 255))
            letter_boxes.append(draw.textbbox((lx, text_y), ch, font=font_big))

        if mini_text and len(letter_boxes) >= 2:
            idx = max(0, min(len(letter_boxes) - 2, mini_pair_index))
            b1, b2 = letter_boxes[idx], letter_boxes[idx + 1]
            mid_x = int((b1[2] + b2[0]) / 2)
            mid_y = int((b1[1] + b2[3]) / 2) + 12

            font_mini = ImageFont.truetype(FONT_MAP["seguibl"], max(20, int(font_size * 0.055)))
            mb = draw.textbbox((0, 0), mini_text, font=font_mini)
            mw, mh = mb[2] - mb[0], mb[3] - mb[1]
            px, py = 20, 11
            draw.rounded_rectangle(
                (mid_x - mw // 2 - px, mid_y - mh // 2 - py, mid_x + mw // 2 + px, mid_y + mh // 2 + py),
                radius=14,
                fill=(*pill_rgb, 240),
                outline=(255, 255, 255, 245),
                width=3,
            )
            draw.text((mid_x - mw // 2 - mb[0], mid_y - mh // 2 - mb[1]), mini_text, font=font_mini, fill=(255, 255, 255, 255))

    text_layer_shadowed = add_drop_shadow(text_layer, offset=(0, 14), blur_radius=26, opacity=0.48)

    # Layer 3: Hero Cutout
    hero_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if hero_cutout_img is not None:
        cutout = hero_cutout_img.convert("RGBA")
        hero_scale = float(config.get("heroScale", 0.84))
        hero_x_pct = float(config.get("heroX", 0.39))
        target_h = max(100, int(H * hero_scale))
        ratio = target_h / cutout.height
        target_w = max(100, int(cutout.width * ratio))
        cutout = cutout.resize((target_w, target_h), Image.Resampling.LANCZOS)

        if do_retouch:
            r, g, b, a = cutout.split()
            retouched = retouch_hero_portrait(
                Image.merge("RGB", (r, g, b)),
                shadow_lift=g_shadow_lift,
                sharpness=max(1.0, g_sharpness + 0.08),
            )
            cutout = Image.merge("RGBA", (*retouched.split(), a))

        hx = int(W * hero_x_pct) - target_w / 2
        hy = H - target_h + int(config.get("heroYOffset", 0))
        hero_layer.paste(cutout, (int(hx), int(hy)), cutout)
        hero_layer = add_drop_shadow(hero_layer, offset=(10, 12), blur_radius=26, opacity=0.42)

    # Layer 4: Circular Inset Badges
    insets_layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    inset_configs = config.get("insets", [])
    border_w = int(config.get("insetBorderWidth", 11))

    for idx, inset_img in enumerate(inset_imgs):
        icfg = inset_configs[idx] if idx < len(inset_configs) else {}
        diameter = int(icfg.get("diameter", 360))
        cx = int(icfg.get("x", 220 + idx * 420))
        cy = int(icfg.get("y", 780))
        zoom = float(icfg.get("zoom", 1.05))
        crop_x = float(icfg.get("cropX", 0.5))
        crop_y = float(icfg.get("cropY", 0.48))
        badge = make_circular_badge(
            inset_img,
            diameter=diameter,
            border_width=border_w,
            crop_center=(crop_x, crop_y),
            zoom=zoom,
            apply_grade=do_grade,
        )
        insets_layer.alpha_composite(badge, (cx - badge.width // 2, cy - badge.height // 2))

    final = bg_rgba.copy()
    final.alpha_composite(text_layer_shadowed)
    final.alpha_composite(hero_layer)
    final.alpha_composite(insets_layer)

    layers = {
        "01_background.png": bg_rgba,
        "02_text.png": text_layer_shadowed,
        "03_hero_cutout.png": hero_layer,
        "04_inset_badges.png": insets_layer,
    }
    return final, layers


def export_bytes(final_img: Image.Image, layers: dict, fmt: str = "png") -> Tuple[bytes, str, str]:
    buf = io.BytesIO()
    if fmt == "jpg":
        final_img.convert("RGB").save(buf, format="JPEG", quality=95)
        return buf.getvalue(), "image/jpeg", "thumbnail.jpg"
    if fmt == "zip":
        with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
            f_buf = io.BytesIO()
            final_img.save(f_buf, format="PNG")
            zf.writestr("thumbnail_final.png", f_buf.getvalue())
            for name, layer_img in layers.items():
                l_buf = io.BytesIO()
                layer_img.save(l_buf, format="PNG")
                zf.writestr(f"layers/{name}", l_buf.getvalue())
        return buf.getvalue(), "application/zip", "thumbnail_layers.zip"

    final_img.save(buf, format="PNG")
    return buf.getvalue(), "image/png", "thumbnail.png"
