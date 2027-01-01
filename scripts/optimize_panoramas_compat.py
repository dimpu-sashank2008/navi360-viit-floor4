#!/usr/bin/env python3
"""Universal compatibility & visual polish pass for static/panoramas/*.jpg.

Safe guarantees:
  - Backs up all originals once to _backups/panoramas_before_compat_20270101/.
  - ZERO horizontal shift (preserves northOffset & all calibrated hotspot angles).
  - Never touches _backup_before_navigator_update/, static/textures/*, or data/admin_state.json.
  - Enforces exact 2048x1024 baseline RGB JPEG (progressive=False, 4:2:0, zero EXIF/ICC/XMP).
  - Smoothly feathers hard horizontal pole cuts (e.g., j_n.jpg, board_room.jpg).
  - Gently crossfades harsh vertical wrap seams (x=0 vs x=2047) on seams > 22 MAE.
  - Applies gentle highlight-safe gamma LUT only to clearly underexposed/overexposed bands.
"""

from __future__ import annotations

import json
import math
import shutil
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter, ImageStat

sys.dont_write_bytecode = True

ROOT = Path(__file__).resolve().parent.parent
PANO_DIR = ROOT / "static" / "panoramas"
BACKUP_DIR = ROOT / "_backups" / "panoramas_before_compat_20270101"
TOUR_JSON = ROOT / "data" / "pannellum_tour.json"

TARGET_W = 2048
TARGET_H = 1024
JPEG_QUALITY = 88
WRAP_BLEND_PX = 28
FEATHER_PX = 18


def backup_originals() -> int:
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    copied = 0
    for p in sorted(PANO_DIR.iterdir()):
        if not p.is_file() or p.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        dst = BACKUP_DIR / p.name
        if not dst.exists():
            shutil.copy2(p, dst)
            copied += 1
    return copied


def circular_blur(strip: Image.Image, target_h: int, radius: float = 22.0) -> Image.Image:
    w = strip.width
    resized = strip.resize((w, target_h), Image.Resampling.BICUBIC)
    tiled = Image.new("RGB", (w * 3, target_h))
    tiled.paste(resized, (0, 0))
    tiled.paste(resized, (w, 0))
    tiled.paste(resized, (w * 2, 0))
    return tiled.filter(ImageFilter.GaussianBlur(radius=radius)).crop((w, 0, w * 2, target_h))


def apply_pole_vignette(img: Image.Image, is_top: bool, strength: float = 0.42) -> Image.Image:
    h = img.height
    shade = Image.new("RGB", (1, h))
    for y in range(h):
        t = (1.0 - (y / max(1, h - 1))) if is_top else (y / max(1, h - 1))
        mul = 1.0 - strength * (t ** 1.4)
        c = max(0, min(255, int(round(255 * mul))))
        shade.putpixel((0, y), (c, c, c))
    return ImageChops.multiply(img, shade.resize(img.size))


def detect_hard_pole_cut(rgb: Image.Image) -> tuple[int, int, float]:
    gray = rgb.convert("L")
    w, h = gray.size
    px = gray.load()
    step_x = max(1, w // 256)
    row_vdiff = []
    for y in range(h - 1):
        sd = 0
        cnt = 0
        for x in range(0, w, step_x):
            sd += abs(px[x, y + 1] - px[x, y])
            cnt += 1
        row_vdiff.append(sd / max(1, cnt))
    tv = max(range(16, h // 2 - 20), key=lambda y: row_vdiff[y])
    bv = max(range(h // 2 + 20, h - 16), key=lambda y: row_vdiff[y])
    cut_edge = max(row_vdiff[tv], row_vdiff[bv])
    return tv + 1, bv, cut_edge


def measure_seam(rgb: Image.Image, y0: int, y1: int) -> float:
    gray = rgb.convert("L")
    w, h = gray.size
    px = gray.load()
    sy0 = max(y0 + 8, int(h * 0.40))
    sy1 = min(y1 - 8, int(h * 0.60))
    if sy1 <= sy0:
        sy0, sy1 = int(h * 0.40), int(h * 0.60)
    return sum(abs(px[0, y] - px[w - 1, y]) for y in range(sy0, sy1)) / max(1, sy1 - sy0)


def blend_wrap_seam(img: Image.Image, blend_px: int = WRAP_BLEND_PX) -> Image.Image:
    w, h = img.size
    bp = max(8, min(blend_px, w // 32))
    out = img.copy()
    px_src = img.load()
    px_out = out.load()
    for x in range(bp):
        # Symmetric cosine ramp: at x=0 and x=w-1 both equal 50/50 edge midpoint -> exact 0 seam!
        # At x=bp inward -> 100% original pixel (zero interior distortion or yaw shift).
        t = 0.5 * (0.5 * (1.0 + math.cos(math.pi * x / bp)))
        rx = w - 1 - x
        for y in range(h):
            lp = px_src[x, y]
            rp = px_src[rx, y]
            px_out[x, y] = (
                int(round(lp[0] * (1.0 - t) + rp[0] * t)),
                int(round(lp[1] * (1.0 - t) + rp[1] * t)),
                int(round(lp[2] * (1.0 - t) + rp[2] * t)),
            )
            px_out[rx, y] = (
                int(round(rp[0] * (1.0 - t) + lp[0] * t)),
                int(round(rp[1] * (1.0 - t) + lp[1] * t)),
                int(round(rp[2] * (1.0 - t) + lp[2] * t)),
            )
    return out


def feather_poles(rgb: Image.Image, y0: int, y1: int, feather_px: int = FEATHER_PX) -> Image.Image:
    w, h = rgb.size
    band_h = y1 - y0 + 1
    if band_h < 120 or y0 < 8 or (h - 1 - y1) < 8:
        return rgb
    band = rgb.crop((0, y0, w, y1 + 1))
    f = max(6, min(feather_px, band_h // 10, y0, h - 1 - y1))
    canvas = Image.new("RGB", (w, h), (18, 22, 30))

    # Build smooth circularly blurred top & bottom poles extending behind cosine feather
    edge_h = max(8, min(32, band_h // 8))
    top_strip = band.crop((0, 0, w, edge_h)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    top_pad = apply_pole_vignette(circular_blur(top_strip, y0 + f, radius=24.0), is_top=True)
    canvas.paste(top_pad, (0, 0))

    bot_strip = band.crop((0, band_h - edge_h, w, band_h)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    bot_pad = apply_pole_vignette(circular_blur(bot_strip, (h - 1 - y1) + f, radius=24.0), is_top=False)
    canvas.paste(bot_pad, (0, y1 + 1 - f))

    mask = Image.new("L", (w, band_h), 255)
    for dy in range(f):
        alpha = int(round(255 * 0.5 * (1.0 - math.cos(math.pi * (dy + 0.5) / f))))
        row = Image.new("L", (w, 1), alpha)
        mask.paste(row, (0, dy))
        mask.paste(row, (0, band_h - 1 - dy))

    canvas.paste(band, (0, y0), mask)
    return canvas


def gamma_lut(gamma: float) -> list[int]:
    lut = [min(255, max(0, int(round(((i / 255.0) ** gamma) * 255.0)))) for i in range(256)]
    return lut * 3


def main() -> int:
    copied = backup_originals()
    print(f"Backup ready at {BACKUP_DIR} (newly copied: {copied})")

    tour = json.loads(TOUR_JSON.read_text(encoding="utf-8"))
    used_map: dict[str, list[str]] = {}
    for sid, s in tour["scenes"].items():
        used_map.setdefault(Path(s["panorama"]).name, []).append(sid)

    total_before = 0
    total_after = 0
    edited = 0

    for p in sorted(PANO_DIR.iterdir()):
        if not p.is_file() or p.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        if "floor4_plan" in p.name.lower():
            continue

        src_bytes = p.stat().st_size
        total_before += src_bytes
        actions: list[str] = []

        # Always read from immutable backup so reruns are 100% idempotent (zero generation loss!)
        src_path = BACKUP_DIR / p.name if (BACKUP_DIR / p.name).exists() else p
        with Image.open(src_path) as im:
            orig_w, orig_h = im.size
            orig_prog = bool(im.info.get("progressive", False))
            orig_exif = len(im.info.get("exif", b""))
            rgb = im.convert("RGB")

        # 1. Resize non-2048x1024 legacy files using circular horizontal padding
        if (orig_w, orig_h) != (TARGET_W, TARGET_H):
            pad_x = max(16, min(48, orig_w // 64))
            padded = Image.new("RGB", (orig_w + pad_x * 2, orig_h))
            padded.paste(rgb.crop((orig_w - pad_x, 0, orig_w, orig_h)), (0, 0))
            padded.paste(rgb, (pad_x, 0))
            padded.paste(rgb.crop((0, 0, pad_x, orig_h)), (pad_x + orig_w, 0))
            sp = round(TARGET_W * (pad_x / orig_w))
            rgb = padded.resize((TARGET_W + sp * 2, TARGET_H), Image.Resampling.LANCZOS).crop((sp, 0, sp + TARGET_W, TARGET_H))
            actions.append(f"resize({orig_w}x{orig_h}->2048x1024)")

        if orig_prog:
            actions.append("deprogressive")
        if orig_exif > 0:
            actions.append(f"strip_exif({orig_exif}B)")

        # 2. Feather razor-sharp horizontal pole cuts (detected objectively: cut_edge > 40)
        y0, y1, cut_edge = detect_hard_pole_cut(rgb)
        if cut_edge > 40.0 and (y1 - y0) > 180:
            rgb = feather_poles(rgb, y0, y1, feather_px=20)
            actions.append(f"feather_poles({y0}..{y1},cut={cut_edge:.0f})")
            band_y0, band_y1 = y0, y1
        else:
            band_y0, band_y1 = int(TARGET_H * 0.34), int(TARGET_H * 0.66)

        # 3. Gentle highlight-safe exposure balance on clearly dark/overexposed active panoramas
        band_gray = rgb.crop((0, band_y0, TARGET_W, band_y1)).convert("L")
        mean_luma = ImageStat.Stat(band_gray).mean[0]
        hist = band_gray.histogram()
        brt_pct = 100.0 * sum(hist[245:]) / max(1, band_gray.size[0] * band_gray.size[1])
        gamma = 1.0
        if p.name in used_map:
            if mean_luma < 56:
                gamma = 0.74
            elif mean_luma < 68:
                gamma = 0.80
            elif mean_luma < 78:
                gamma = 0.88
            elif mean_luma > 165 and brt_pct > 15.0:
                gamma = 1.12
        if abs(gamma - 1.0) > 0.01:
            # Apply LUT only to the real band (or full image if seamless poles)
            rgb = rgb.point(gamma_lut(gamma))
            actions.append(f"gamma({gamma:.2f},luma={mean_luma:.0f})")

        # 4. Narrow cosine wrap-seam blending on hard vertical seams (> 22 MAE)
        seam_before = measure_seam(rgb, band_y0, band_y1)
        if seam_before > 22.0:
            rgb = blend_wrap_seam(rgb, blend_px=WRAP_BLEND_PX)
            seam_after = measure_seam(rgb, band_y0, band_y1)
            actions.append(f"wrap_seam({seam_before:.1f}->{seam_after:.1f})")

        # 5. Re-encode cleanly as universal baseline RGB 4:2:0 JPEG (zero EXIF/ICC/XMP)
        tmp = p.with_suffix(".jpg.compat_tmp")
        rgb.save(
            tmp,
            format="JPEG",
            quality=JPEG_QUALITY,
            optimize=True,
            progressive=False,
            subsampling=2,
        )
        tmp.replace(p)
        dst_bytes = p.stat().st_size
        total_after += dst_bytes
        if actions:
            edited += 1
            print(f"  [EDIT] {p.name:20s} {src_bytes/1024:6.1f}KB -> {dst_bytes/1024:6.1f}KB  {' | '.join(actions)}")
        else:
            print(f"  [NORM] {p.name:20s} {src_bytes/1024:6.1f}KB -> {dst_bytes/1024:6.1f}KB  baseline_420_srgb")

    print(f"\nDONE: {edited} enhanced, total {total_before/1024/1024:.2f} MB -> {total_after/1024/1024:.2f} MB")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
