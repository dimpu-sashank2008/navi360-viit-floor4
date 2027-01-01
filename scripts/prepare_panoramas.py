#!/usr/bin/env python3
"""Repeatable panorama audit, seam-safe normalization & validation pipeline for Navi360 (VIIT Floor-4).

Inspects raw panorama captures (width, height, aspect ratio, EXIF, XMP/GPano tags, wrap continuity,
and pole/seam anomalies), classifies every asset, normalizes valid captures WITHOUT stretching:
  - True 2:1 equirectangular (1.85..2.08:1): circular wrap-padded Lanczos resize to 2048x1024.
  - Ultra-wide 360° sweeps (>= 6.0:1): aspect-preserving horizon band centered on 2048x1024 with
    3x horizontally tiled circular Gaussian-blurred poles, vertical cosine feathering across the
    band edge, and optional narrow wrap-seam blending (--blend-wrap-seam) when x=0/W-1 mismatches.
  - Wide partial sweeps (2.08..6.0:1): aspect-preserving horizon band on 2048x1024 with circular
    poles + vertical feathering, plus inferred haov/vaov/vOffset/minYaw/maxYaw metadata emitted to
    artifacts/pano_audit.json and artifacts/pano_audit.csv.
  - Non-panorama captures (< 1.85:1): skipped and flagged.

Defaults to DRY-RUN (writes only to staging + audit/manifest reports; never touches static/panoramas/).
Use --apply --mapping <file.json> ONLY after confirming every # index mapping.
Use --upgrade-live-matched to re-normalize ONLY exact SHA-256-matched Dec 30 live files from source
(preserving confirmed room identities) + re-feather poles of the remaining non-cached live files
without shifting horizontal pixels or calibrated hotspot angles.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import math
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, ImageOps, ImageStat

sys.dont_write_bytecode = True

# Allow legitimate ~90-140 MP phone panorama sweeps without tripping Pillow's default 89 MP cap.
Image.MAX_IMAGE_PIXELS = 250_000_000

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_SOURCE = Path(r"C:\Users\dimpu\Downloads")
DEFAULT_PATTERN = "IMG_20261230_*.jpg"
DEFAULT_STAGE_DIR = ROOT / "_staging" / "panoramas_2048"
DEFAULT_CONTACT_DIR = ROOT / "_staging" / "contact_sheets"
DEFAULT_CACHE_DIR = ROOT / "_staging" / "dec30_final_cache"
DEFAULT_MANIFEST_JSON = ROOT / "data" / "panorama_manifest.json"
DEFAULT_MANIFEST_MD = ROOT / "data" / "panorama_manifest.md"
DEFAULT_AUDIT_JSON = ROOT / "artifacts" / "pano_audit.json"
DEFAULT_AUDIT_CSV = ROOT / "artifacts" / "pano_audit.csv"
TOUR_JSON = ROOT / "data" / "pannellum_tour.json"
LIVE_PANO_DIR = ROOT / "static" / "panoramas"

TARGET_W = 2048
TARGET_H = 1024
JPEG_QUALITY = 89
MIN_VALID_BYTES = 15_000
MIN_LUMA_STD = 3.0
FEATHER_PX = 14
WRAP_BLEND_PX = 20

HERO_NODES = frozenset({"AB-04", "LIFT", "COURTYARD", "C-43", "MEETING_HALL"})
STOCK_FILES = frozenset({
    "ai_block.jpg",
    "auditorium.jpg",
    "central_library.jpg",
    "central_quad.jpg",
    "main_gate.jpg",
})

# Explicit known sharp band heights (px on 2048x1024) fallback for existing padded non-cached files
# only used when energy edge detection cannot separate poles cleanly.
KNOWN_NON_CACHED_SRC_VAOV = {
    "a-41.jpg": 70.7,
    "a-42.jpg": 70.7,
    "a-43.jpg": 70.7,
    "a-44.jpg": 70.7,
    "c-41.jpg": 70.7,
    "c-42.jpg": 70.7,
    "c-43.jpg": 59.9,
}

GPANO_ATTR_RE = re.compile(rb'GPano:([A-Za-z]+)="([^"]+)"')
GPANO_ELEM_RE = re.compile(rb"<GPano:([A-Za-z]+)>([^<]+)</GPano:[A-Za-z]+>")


def classify_capture(width: int, height: int) -> tuple[str, str, float]:
    """Return (action, projection_class, aspect_ratio) for a raw source capture."""
    if height <= 0 or width <= 0:
        return "invalid", "invalid", 0.0
    ratio = width / height
    if ratio >= 6.0:
        return "pole_pad_ultrawide", "ultra_wide_360_sweep", ratio
    if ratio > 2.08:
        return "pole_pad_wide", "wide_partial_sweep", ratio
    if ratio >= 1.85:
        return "resize_equirect", "true_equirectangular_2_1", ratio
    return "skip_non_pano", "cropped_or_non_pano", ratio


def infer_fov_metadata(action: str, width: int, height: int, gpano: dict[str, str]) -> dict[str, Any]:
    """Infer HFOV/VFOV/vOffset/pitch & yaw bounds without stretching."""
    ratio = (width / height) if height > 0 else 0.0
    # Prefer authoritative GPano tags when present
    if gpano.get("CroppedAreaImageWidthPixels") and gpano.get("FullPanoWidthPixels"):
        try:
            cw = float(gpano["CroppedAreaImageWidthPixels"])
            fw = float(gpano["FullPanoWidthPixels"])
            ch = float(gpano.get("CroppedAreaImageHeightPixels", height))
            fh = float(gpano.get("FullPanoHeightPixels", fw / 2.0))
            top = float(gpano.get("CroppedAreaTopPixels", (fh - ch) / 2.0))
            haov = round(min(360.0, max(10.0, 360.0 * cw / fw)), 1)
            vaov = round(min(180.0, max(10.0, 180.0 * ch / fh)), 1)
            v_off = round(((fh / 2.0) - (top + ch / 2.0)) * (180.0 / fh), 1)
            is_partial = haov < 350.0
            half_yaw = max(10.0, (haov / 2.0) - 2.0)
            return {
                "inferredHaov": haov,
                "inferredVaov": vaov,
                "vOffset": v_off,
                "recommendedMinYaw": round(-half_yaw, 1) if is_partial else None,
                "recommendedMaxYaw": round(half_yaw, 1) if is_partial else None,
                "recommendedPitchClamp": round(min(40.0, max(10.0, (vaov / 2.0) * 0.45)), 1),
                "source": "xmp_gpano",
            }
        except (ValueError, ZeroDivisionError):
            pass

    if action == "resize_equirect":
        return {
            "inferredHaov": 360.0,
            "inferredVaov": 180.0,
            "vOffset": 0.0,
            "recommendedMinYaw": None,
            "recommendedMaxYaw": None,
            "recommendedPitchClamp": 38.0,
            "source": "aspect_2_1",
        }
    if action == "pole_pad_ultrawide":
        band_h = max(64, min(TARGET_H, round(TARGET_W * (height / width))))
        vaov = round(180.0 * (band_h / TARGET_H), 1)
        return {
            "inferredHaov": 360.0,
            "inferredVaov": vaov,
            "vOffset": 0.0,
            "recommendedMinYaw": None,
            "recommendedMaxYaw": None,
            "recommendedPitchClamp": round(min(15.0, max(10.0, (vaov / 2.0) * 0.40)), 1),
            "source": "aspect_ultrawide_360",
        }
    if action == "pole_pad_wide":
        # Typical phone vertical panorama sweep is ~50° VFOV; estimate horizontal span proportionally.
        band_h = max(64, min(TARGET_H, round(TARGET_W * (height / width))))
        canvas_vaov = round(180.0 * (band_h / TARGET_H), 1)
        est_haov = round(min(330.0, max(90.0, ratio * 50.0)), 1)
        half_yaw = max(20.0, (est_haov / 2.0) - 4.0)
        return {
            "inferredHaov": est_haov,
            "inferredVaov": canvas_vaov,
            "vOffset": 0.0,
            "recommendedMinYaw": round(-half_yaw, 1),
            "recommendedMaxYaw": round(half_yaw, 1),
            "recommendedPitchClamp": round(min(20.0, max(10.0, (canvas_vaov / 2.0) * 0.48)), 1),
            "source": "aspect_partial_est_50vfov",
        }
    return {
        "inferredHaov": None,
        "inferredVaov": None,
        "vOffset": None,
        "recommendedMinYaw": None,
        "recommendedMaxYaw": None,
        "recommendedPitchClamp": None,
        "source": "non_panorama",
    }


def extract_exif_and_xmp(path: Path) -> dict[str, Any]:
    """Read concise EXIF fields and any Adobe XMP / Google GPano tags without exposing raw GPS."""
    exif_out: dict[str, Any] = {
        "make": "",
        "model": "",
        "orientation": None,
        "dateTime": "",
        "focalLength": "",
        "hasGps": False,
    }
    gpano: dict[str, str] = {}
    has_xmp = False
    try:
        with Image.open(path) as im:
            exif = im.getexif()
            if exif:
                if 271 in exif:
                    exif_out["make"] = str(exif[271]).strip()
                if 272 in exif:
                    exif_out["model"] = str(exif[272]).strip()
                if 274 in exif:
                    try:
                        exif_out["orientation"] = int(exif[274])
                    except (TypeError, ValueError):
                        exif_out["orientation"] = str(exif[274])
                for tag_id in (36867, 306):
                    if tag_id in exif:
                        exif_out["dateTime"] = str(exif[tag_id]).strip()
                        break
                if 34853 in exif:
                    exif_out["hasGps"] = True
                if 37386 in exif:
                    exif_out["focalLength"] = str(exif[37386])
    except Exception:
        pass

    # Scan only header bytes (first 256 KB) where APP1 XMP lives
    try:
        with path.open("rb") as f:
            head = f.read(262_144)
        if b"http://ns.adobe.com/xap/1.0/" in head or b"GPano:" in head:
            has_xmp = True
            for k, v in GPANO_ATTR_RE.findall(head):
                gpano[k.decode("ascii", "ignore")] = v.decode("utf-8", "ignore")
            for k, v in GPANO_ELEM_RE.findall(head):
                gpano[k.decode("ascii", "ignore")] = v.decode("utf-8", "ignore")
    except OSError:
        pass

    return {"exif": exif_out, "hasXmp": has_xmp, "gpano": gpano}


def compute_seam_metrics(img_or_path: Image.Image | Path, band_frac: float = 0.40) -> dict[str, float]:
    """Measure horizontal wrap continuity comparing x=0..2 vs x=W-3..W-1 across the horizon band."""
    def _calc(im: Image.Image) -> dict[str, float]:
        rgb = im.convert("RGB")
        w, h = rgb.size
        y0 = max(0, int(h * (1.0 - band_frac) / 2.0))
        y1 = min(h, max(y0 + 8, h - y0))
        rows = 64
        left_px = list(rgb.crop((0, y0, min(3, w), y1)).resize((3, rows), Image.Resampling.BILINEAR).getdata())
        right_px = list(rgb.crop((max(0, w - 3), y0, w, y1)).resize((3, rows), Image.Resampling.BILINEAR).getdata())
        edge_sum = 0.0
        for r in range(rows):
            l_avg = [sum(left_px[r * 3 + c][ch] for c in range(3)) / 3.0 for ch in range(3)]
            r_avg = [sum(right_px[r * 3 + c][ch] for c in range(3)) / 3.0 for ch in range(3)]
            edge_sum += (abs(l_avg[0] - r_avg[0]) + abs(l_avg[1] - r_avg[1]) + abs(l_avg[2] - r_avg[2])) / 3.0
        edge_mae = edge_sum / rows

        small = rgb.crop((0, y0, w, y1)).resize((256, rows), Image.Resampling.BILINEAR)
        px = list(small.getdata())
        int_sum = 0.0
        cnt = 0
        for r in range(0, rows, 2):
            base = r * 256
            for x in range(0, 252, 4):
                p1, p2 = px[base + x], px[base + x + 2]
                int_sum += (abs(p1[0] - p2[0]) + abs(p1[1] - p2[1]) + abs(p1[2] - p2[2])) / 3.0
                cnt += 1
        int_mae = int_sum / max(1, cnt)
        return {
            "edgeMAE": round(edge_mae, 1),
            "interiorMAE": round(int_mae, 1),
            "seamRatio": round(edge_mae / max(int_mae, 1.0), 2),
        }

    if isinstance(img_or_path, (str, Path)):
        with Image.open(img_or_path) as im:
            if im.format == "JPEG" and im.size[0] > 4096:
                try:
                    im.draft("RGB", (4096, 1024))
                except Exception:
                    pass
            return _calc(im)
    return _calc(img_or_path)


def _circular_blur_rgb(strip: Image.Image, target_h: int, radius: float = 22.0) -> Image.Image:
    """Resize vertically to target_h and apply horizontally seamless (circular) Gaussian blur."""
    w = strip.width
    resized = strip.resize((w, target_h), Image.Resampling.BICUBIC)
    # Tile 3x horizontally so GaussianBlur wraps continuously across x=0 and x=W-1!
    tiled = Image.new("RGB", (w * 3, target_h))
    tiled.paste(resized, (0, 0))
    tiled.paste(resized, (w, 0))
    tiled.paste(resized, (w * 2, 0))
    blurred = tiled.filter(ImageFilter.GaussianBlur(radius=radius))
    return blurred.crop((w, 0, w * 2, target_h))


def _apply_pole_vignette(img: Image.Image, is_top: bool, strength: float = 0.52) -> Image.Image:
    h = img.height
    shade = Image.new("RGB", (1, h))
    for y in range(h):
        t = (1.0 - (y / max(1, h - 1))) if is_top else (y / max(1, h - 1))
        mul = 1.0 - strength * (t ** 1.45)
        c = max(0, min(255, int(round(255 * mul))))
        shade.putpixel((0, y), (c, c, c))
    return ImageChops.multiply(img, shade.resize(img.size))


def _feather_band_into_canvas(canvas: Image.Image, band: Image.Image, pad_top: int, feather_px: int = FEATHER_PX) -> Image.Image:
    """Composite sharp horizon band over circular-pole canvas with smooth cosine vertical feathering."""
    bh = band.height
    if pad_top <= 0 and bh >= canvas.height:
        return band
    f = max(4, min(feather_px, bh // 12, pad_top if pad_top > 0 else feather_px, (canvas.height - pad_top - bh) if (canvas.height - pad_top - bh) > 0 else feather_px))
    mask = Image.new("L", (band.width, bh), 255)
    for dy in range(f):
        # Cosine ease 0..1 across feather strip (zero hard horizontal line!)
        alpha = int(round(255 * 0.5 * (1.0 - math.cos(math.pi * (dy + 0.5) / f))))
        if pad_top > 0:
            row_top = Image.new("L", (band.width, 1), alpha)
            mask.paste(row_top, (0, dy))
        if pad_top + bh < canvas.height:
            row_bot = Image.new("L", (band.width, 1), alpha)
            mask.paste(row_bot, (0, bh - 1 - dy))
    out = canvas.copy()
    out.paste(band, (0, pad_top), mask)
    return out


def _blend_horizontal_wrap_seam(band: Image.Image, blend_px: int = WRAP_BLEND_PX) -> Image.Image:
    """Gently crossfade left/right edges across a narrow circular seam window on 360° sweeps."""
    w, h = band.size
    bp = max(6, min(blend_px, w // 24))
    out = band.copy()
    left_src = band.crop((0, 0, bp, h))
    right_src = band.crop((w - bp, 0, w, h))
    # Build pixel-accurate smooth midpoint fade across x=0 / x=W-1:
    # At x=0 & x=W-1, both equal 0.5*left_edge + 0.5*right_edge; fading to 100% original at bp inward.
    l_px = left_src.load()
    r_px = right_src.load()
    o_px = out.load()
    for x in range(bp):
        # At boundary x=0 (left) / x=bp-1 (right): w_other = 0.5; inward: w_other -> 0.0
        t_left = 0.5 * (1.0 - (x / bp)) ** 1.35
        t_right = 0.5 * (1.0 - ((bp - 1 - x) / bp)) ** 1.35
        # Mirror partner column across seam so colors converge symmetrically
        rx = bp - 1 - x
        for y in range(h):
            lp = l_px[x, y]
            rp_mirror = r_px[rx, y]
            o_px[x, y] = (
                int(round(lp[0] * (1.0 - t_left) + rp_mirror[0] * t_left)),
                int(round(lp[1] * (1.0 - t_left) + rp_mirror[1] * t_left)),
                int(round(lp[2] * (1.0 - t_left) + rp_mirror[2] * t_left)),
            )
            rp = r_px[x, y]
            lp_mirror = l_px[rx, y]
            tx = w - bp + x
            o_px[tx, y] = (
                int(round(rp[0] * (1.0 - t_right) + lp_mirror[0] * t_right)),
                int(round(rp[1] * (1.0 - t_right) + lp_mirror[1] * t_right)),
                int(round(rp[2] * (1.0 - t_right) + lp_mirror[2] * t_right)),
            )
    return out


def _compose_with_circular_poles(band: Image.Image, blend_wrap: bool = False) -> tuple[Image.Image, int, int, float, dict[str, Any]]:
    w, band_h = band.size
    if blend_wrap:
        band = _blend_horizontal_wrap_seam(band, WRAP_BLEND_PX)
    pad_total = TARGET_H - band_h
    pad_top = pad_total // 2
    pad_bottom = pad_total - pad_top
    f = max(4, min(FEATHER_PX, band_h // 12))

    canvas = Image.new("RGB", (TARGET_W, TARGET_H), (18, 22, 30))
    if pad_top > 0:
        edge_h = max(6, min(32, band_h // 8))
        top_strip = band.crop((0, 0, TARGET_W, edge_h)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        # Extend top pole pad inward by `f` rows behind the cosine feather mask (zero dark seam!)
        top_h = pad_top + f
        top_pad = _apply_pole_vignette(_circular_blur_rgb(top_strip, top_h, radius=22.0), is_top=True)
        canvas.paste(top_pad, (0, 0))
    if pad_bottom > 0:
        edge_h = max(6, min(32, band_h // 8))
        bot_strip = band.crop((0, band_h - edge_h, TARGET_W, band_h)).transpose(Image.Transpose.FLIP_TOP_BOTTOM)
        # Extend bottom pole pad inward by `f` rows behind the cosine feather mask (zero dark seam!)
        bot_h = pad_bottom + f
        bot_pad = _apply_pole_vignette(_circular_blur_rgb(bot_strip, bot_h, radius=22.0), is_top=False)
        canvas.paste(bot_pad, (0, pad_top + band_h - f))

    out = _feather_band_into_canvas(canvas, band, pad_top, f)
    source_vaov = round(180.0 * (band_h / TARGET_H), 1)
    seam_after = compute_seam_metrics(out, band_frac=min(0.42, max(0.20, band_h / TARGET_H * 0.85)))
    return out, pad_top, pad_bottom, source_vaov, seam_after


def normalize_to_equirectangular(
    src_path: Path,
    dst_path: Path,
    action: str,
    blend_wrap_seam: bool = True,
) -> dict[str, Any]:
    """Convert a source capture into a validated, seam-safe 2048x1024 equirectangular RGB JPEG."""
    with Image.open(src_path) as raw_im:
        orig_w, orig_h = raw_im.size
        if raw_im.format == "JPEG" and orig_w > TARGET_W * 2:
            raw_im.draft("RGB", (TARGET_W * 2, TARGET_H * 2))
        im = ImageOps.exif_transpose(raw_im).convert("RGB")

    w, h = im.size
    seam_before = compute_seam_metrics(im, band_frac=0.70 if action != "resize_equirect" else 0.40)
    wrap_applied = False

    if action == "resize_equirect":
        # Wrap-pad 32 px circularly horizontally before Lanczos resize to prevent edge-filter seam
        pad_x = max(16, min(48, w // 64))
        padded = Image.new("RGB", (w + pad_x * 2, h))
        padded.paste(im.crop((w - pad_x, 0, w, h)), (0, 0))
        padded.paste(im, (pad_x, 0))
        padded.paste(im.crop((0, 0, pad_x, h)), (pad_x + w, 0))
        scaled_pad = round(TARGET_W * (pad_x / w))
        resized = padded.resize((TARGET_W + scaled_pad * 2, TARGET_H), Image.Resampling.LANCZOS)
        out = resized.crop((scaled_pad, 0, scaled_pad + TARGET_W, TARGET_H))
        band_h = TARGET_H
        pad_top = pad_bottom = 0
        source_vaov = 180.0
        seam_after = compute_seam_metrics(out, band_frac=0.40)
    else:
        band_h = max(64, min(TARGET_H, round(TARGET_W * (h / w))))
        band = im.resize((TARGET_W, band_h), Image.Resampling.LANCZOS)
        # Only blend horizontal wrap seam on true 360° ultra-wide sweeps — never on partial sweeps!
        should_blend = (
            blend_wrap_seam
            and action == "pole_pad_ultrawide"
            and seam_before["seamRatio"] > 1.35
            and seam_before["edgeMAE"] > 18.0
        )
        wrap_applied = should_blend
        out, pad_top, pad_bottom, source_vaov, seam_after = _compose_with_circular_poles(band, blend_wrap=should_blend)

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    out.save(dst_path, format="JPEG", quality=JPEG_QUALITY, optimize=True, progressive=False)
    stats = validate_panorama_file(dst_path)
    stats.update({
        "bandHeight": band_h,
        "padTop": pad_top,
        "padBottom": pad_bottom,
        "estimatedSourceVaov": source_vaov,
        "wrapBlendApplied": wrap_applied,
        "seamBefore": seam_before,
        "seamAfter": seam_after,
    })
    return stats


def refeather_existing_padded_panorama(path: Path, src_vaov: float) -> dict[str, Any]:
    """Upgrade poles of an already-padded 2048x1024 panorama without touching its horizontal band."""
    with Image.open(path) as im:
        rgb = im.convert("RGB")
        if rgb.size != (TARGET_W, TARGET_H):
            raise ValueError(f"{path.name}: expected 2048x1024, got {rgb.size}")
        band_h = max(128, min(TARGET_H - 4, int(round(TARGET_H * (src_vaov / 180.0)))))
        y0 = (TARGET_H - band_h) // 2
        band = rgb.crop((0, y0, TARGET_W, y0 + band_h))
        seam_before = compute_seam_metrics(band, band_frac=0.75)
        out, pad_top, pad_bottom, est_vaov, seam_after = _compose_with_circular_poles(band, blend_wrap=False)
    out.save(path, format="JPEG", quality=JPEG_QUALITY, optimize=True, progressive=False)
    stats = validate_panorama_file(path)
    stats.update({
        "bandHeight": band_h,
        "padTop": pad_top,
        "padBottom": pad_bottom,
        "estimatedSourceVaov": est_vaov,
        "wrapBlendApplied": False,
        "seamBefore": seam_before,
        "seamAfter": seam_after,
    })
    return stats


def validate_panorama_file(path: Path) -> dict[str, Any]:
    """Validate that a JPEG is a genuine, non-corrupt, non-blank 2048x1024 equirectangular image."""
    issues: list[str] = []
    if not path.exists():
        return {"valid": False, "issues": ["missing_file"]}
    if "floor4_plan" in path.name.lower():
        issues.append("forbidden_floor4_plan_name")
    byte_size = path.stat().st_size
    if byte_size < MIN_VALID_BYTES:
        issues.append(f"file_too_small ({byte_size} bytes)")
    try:
        with Image.open(path) as im_verify:
            im_verify.verify()
        with Image.open(path) as im:
            fmt = im.format
            w, h = im.size
            mode = im.mode
            if fmt != "JPEG":
                issues.append(f"format={fmt} (expected JPEG)")
            if (w, h) != (TARGET_W, TARGET_H):
                issues.append(f"dims={w}x{h} (expected {TARGET_W}x{TARGET_H})")
            if mode != "RGB":
                issues.append(f"mode={mode} (expected RGB)")
            thumb = im.resize((128, 64), Image.Resampling.BILINEAR).convert("L")
            stat = ImageStat.Stat(thumb)
            luma_std = float(stat.stddev[0])
            luma_mean = float(stat.mean[0])
            if luma_std < MIN_LUMA_STD:
                issues.append(f"low_variance (std={luma_std:.2f})")
    except Exception as exc:
        issues.append(f"decode_error: {exc}")
        return {"valid": False, "bytes": byte_size, "issues": issues}

    return {
        "valid": len(issues) == 0,
        "width": w,
        "height": h,
        "format": fmt,
        "mode": mode,
        "bytes": byte_size,
        "lumaMean": round(luma_mean, 1),
        "lumaStd": round(luma_std, 1),
        "issues": issues,
    }


def build_contact_sheet(
    items: list[dict[str, Any]],
    out_path: Path,
    title: str,
    cols: int = 4,
    thumb_w: int = 420,
    thumb_h: int = 96,
) -> Path | None:
    if not items:
        return None
    pad = 14
    label_h = 30
    header_h = 46
    rows = math.ceil(len(items) / cols)
    sheet_w = pad + cols * (thumb_w + pad)
    sheet_h = header_h + pad + rows * (thumb_h + label_h + pad)
    canvas = Image.new("RGB", (sheet_w, sheet_h), (15, 23, 42))
    draw = ImageDraw.Draw(canvas)
    try:
        font_hdr = ImageFont.truetype("arial.ttf", 20)
        font_lbl = ImageFont.truetype("arial.ttf", 12)
    except OSError:
        font_hdr = ImageFont.load_default()
        font_lbl = ImageFont.load_default()

    draw.text((pad, 12), title, fill=(244, 247, 251), font=font_hdr)

    for i, item in enumerate(items):
        r, c = divmod(i, cols)
        x = pad + c * (thumb_w + pad)
        y = header_h + pad + r * (thumb_h + label_h + pad)
        draw.rectangle([x, y, x + thumb_w, y + thumb_h], fill=(30, 41, 59), outline=(71, 85, 105), width=1)
        src = Path(item["sourcePath"])
        try:
            with Image.open(src) as im:
                if im.format == "JPEG":
                    im.draft("RGB", (thumb_w * 2, thumb_h * 2))
                im = ImageOps.exif_transpose(im).convert("RGB")
                im.thumbnail((thumb_w - 4, thumb_h - 4), Image.Resampling.BILINEAR)
                ox = x + (thumb_w - im.width) // 2
                oy = y + (thumb_h - im.height) // 2
                canvas.paste(im, (ox, oy))
        except Exception:
            draw.text((x + 8, y + 8), "ERR", fill=(248, 113, 113), font=font_lbl)

        tag = f"#{item['index']:02d}  {item['sourceName'][-13:-4]}  {item['sourceWidth']}x{item['sourceHeight']} ({item['aspect']:.1f}:1)"
        if item.get("targetNode"):
            tag += f" -> {item['targetNode']}"
        draw.text((x + 2, y + thumb_h + 6), tag, fill=(186, 230, 253) if item["action"] == "pole_pad_ultrawide" else (203, 213, 225), font=font_lbl)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    canvas.save(out_path, format="JPEG", quality=86)
    return out_path


def load_existing_tour_nodes() -> dict[str, dict[str, Any]]:
    out: dict[str, dict[str, Any]] = {}
    if not TOUR_JSON.exists():
        return out
    data = json.loads(TOUR_JSON.read_text(encoding="utf-8"))
    for sid, s in data.get("scenes", {}).items():
        pano_rel = str(s.get("panorama", ""))
        fname = Path(pano_rel).name
        fp = LIVE_PANO_DIR / fname
        old_dims = None
        old_kb = None
        sha12 = ""
        if fp.exists():
            try:
                with Image.open(fp) as im:
                    old_dims = f"{im.size[0]}x{im.size[1]}"
                old_kb = round(fp.stat().st_size / 1024, 1)
                sha12 = hashlib.sha256(fp.read_bytes()).hexdigest()[:12]
            except Exception:
                old_dims = "ERR"
        out[sid] = {
            "nodeId": sid,
            "file": fname,
            "block": s.get("block", ""),
            "oldDims": old_dims,
            "oldKB": old_kb,
            "sha12": sha12,
            "isHero": sid in HERO_NODES,
            "northOffset": s.get("northOffset", 0),
            "sourceVaov": s.get("sourceVaov"),
            "minPitch": s.get("minPitch"),
            "maxPitch": s.get("maxPitch"),
        }
    return out


def _detect_live_matched_indices(cache_dir: Path, live_nodes: dict[str, dict[str, Any]]) -> dict[int, list[str]]:
    """Map Dec 30 capture index -> live node IDs using exact SHA-256 hash matches in dec30_final_cache."""
    cache_hash_to_idx: dict[str, int] = {}
    if cache_dir.exists():
        for p in sorted(cache_dir.glob("idx_*.jpg")):
            try:
                idx = int(p.stem.split("_")[1])
                cache_hash_to_idx[hashlib.sha256(p.read_bytes()).hexdigest()[:12]] = idx
            except Exception:
                continue
    out: dict[int, list[str]] = {}
    for sid, info in live_nodes.items():
        idx = cache_hash_to_idx.get(info.get("sha12", ""))
        if idx is not None:
            out.setdefault(idx, []).append(sid)
    return out


def load_mapping(path: Path | None) -> dict[str, str]:
    if not path:
        return {}
    raw = json.loads(path.read_text(encoding="utf-8"))
    return {str(k).strip(): str(v).strip().upper() for k, v in raw.items() if str(v).strip()}


def resolve_mapped_node(mapping: dict[str, str], index: int, fname: str) -> str | None:
    for key in (fname, f"#{index:02d}", f"{index:02d}", str(index)):
        if key in mapping:
            return mapping[key]
    return None


def write_audit_csv(captures: list[dict[str, Any]], csv_path: Path) -> None:
    csv_path.parent.mkdir(parents=True, exist_ok=True)
    fields = [
        "index",
        "sourceName",
        "sourceWidth",
        "sourceHeight",
        "aspect",
        "projectionClass",
        "action",
        "hasXmp",
        "exifMake",
        "exifModel",
        "exifOrientation",
        "inferredHaov",
        "inferredVaov",
        "vOffset",
        "recommendedMinYaw",
        "recommendedMaxYaw",
        "recommendedPitchClamp",
        "edgeMAEBefore",
        "seamRatioBefore",
        "edgeMAEAfter",
        "seamRatioAfter",
        "wrapBlendApplied",
        "matchedLiveNodes",
        "outputValid",
        "anomalies",
    ]
    with csv_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=fields)
        writer.writeheader()
        for c in captures:
            val = c.get("outputValidation") or {}
            sb = val.get("seamBefore") or c.get("sourceSeam") or {}
            sa = val.get("seamAfter") or {}
            fov = c.get("fov") or {}
            ex = (c.get("metadata") or {}).get("exif") or {}
            writer.writerow({
                "index": c["index"],
                "sourceName": c["sourceName"],
                "sourceWidth": c["sourceWidth"],
                "sourceHeight": c["sourceHeight"],
                "aspect": c["aspect"],
                "projectionClass": c["projectionClass"],
                "action": c["action"],
                "hasXmp": (c.get("metadata") or {}).get("hasXmp", False),
                "exifMake": ex.get("make", ""),
                "exifModel": ex.get("model", ""),
                "exifOrientation": ex.get("orientation", ""),
                "inferredHaov": fov.get("inferredHaov", ""),
                "inferredVaov": fov.get("inferredVaov", ""),
                "vOffset": fov.get("vOffset", ""),
                "recommendedMinYaw": fov.get("recommendedMinYaw", ""),
                "recommendedMaxYaw": fov.get("recommendedMaxYaw", ""),
                "recommendedPitchClamp": fov.get("recommendedPitchClamp", ""),
                "edgeMAEBefore": sb.get("edgeMAE", ""),
                "seamRatioBefore": sb.get("seamRatio", ""),
                "edgeMAEAfter": sa.get("edgeMAE", ""),
                "seamRatioAfter": sa.get("seamRatio", ""),
                "wrapBlendApplied": val.get("wrapBlendApplied", False),
                "matchedLiveNodes": ",".join(c.get("matchedLiveNodes") or []),
                "outputValid": val.get("valid", "SKIP" if c["action"] == "skip_non_pano" else ""),
                "anomalies": ";".join(c.get("anomalies") or []),
            })


def write_markdown_report(manifest: dict[str, Any], md_path: Path) -> None:
    s = manifest["summary"]
    lines = [
        "# Navi360 Panorama Normalization Manifest",
        "",
        f"- Generated: `{manifest['generatedAt']}`",
        f"- Source folder: `{manifest['sourceDir']}` (`{manifest['pattern']}`)",
        f"- Mode: **`{manifest['mode']}`**",
        f"- Protected hero nodes: `{', '.join(sorted(HERO_NODES))}`",
        f"- Total captures inventoried: **{s['totalCaptures']}** "
        f"(ultra-wide >=6:1: **{s['ultraWide']}**, wide partial 2.08–6:1: **{s['wide']}**, "
        f"equirect 1.85–2.08:1: **{s['equirect']}**, skipped <1.85:1: **{s['skippedNonPano']}**)",
        f"- XMP/GPano tags found: **{s['xmpTaggedCount']}/{s['totalCaptures']}**",
        f"- Staged 2048x1024 outputs validated: **{s['stagedValid']}/{s['stagedTotal']}**",
        f"- Live tour panos validated: **{s['liveTourValid']}/{s['liveTourTotal']}**",
        "",
        "## Capture Audit & Normalization Table",
        "",
        "| # | Source File | W×H | Aspect | Class | Haov/Vaov | Seam Before→After | Matched Live | Valid | Status |",
        "|---:|---|---:|---:|---|---|---|---|:---:|---|",
    ]
    for e in manifest["captures"]:
        val = e.get("outputValidation") or {}
        fov = e.get("fov") or {}
        sb = val.get("seamBefore") or e.get("sourceSeam") or {}
        sa = val.get("seamAfter") or {}
        seam_str = f"{sb.get('edgeMAE', '—')}→{sa.get('edgeMAE', '—')}" if sa else str(sb.get("edgeMAE", "—"))
        hv = f"{fov.get('inferredHaov') or '—'}°/{fov.get('inferredVaov') or '—'}°"
        matched = ",".join(e.get("matchedLiveNodes") or []) or e.get("targetNode") or "*(unmapped)*"
        valid_str = "YES" if val.get("valid") else ("SKIP" if e["action"] == "skip_non_pano" else "NO")
        lines.append(
            f"| #{e['index']:02d} | `{e['sourceName']}` | {e['sourceWidth']}×{e['sourceHeight']} | "
            f"{e['aspect']:.2f}:1 | `{e['projectionClass']}` | {hv} | {seam_str} | {matched} | {valid_str} | `{e['status']}` |"
        )
    md_path.parent.mkdir(parents=True, exist_ok=True)
    md_path.write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit, seam-normalize, and validate panoramas for Navi360.")
    parser.add_argument("--source", type=Path, default=DEFAULT_SOURCE, help="Directory containing raw captures")
    parser.add_argument("--pattern", default=DEFAULT_PATTERN, help="Filename glob pattern")
    parser.add_argument("--out", type=Path, default=DEFAULT_STAGE_DIR, help="Staging output dir for 2048x1024 JPEGs")
    parser.add_argument("--contact-dir", type=Path, default=DEFAULT_CONTACT_DIR, help="Output dir for contact sheets")
    parser.add_argument("--cache-dir", type=Path, default=DEFAULT_CACHE_DIR, help="Hash-match cache dir for live Dec 30 files")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST_JSON, help="Output JSON manifest path")
    parser.add_argument("--report", type=Path, default=DEFAULT_MANIFEST_MD, help="Output Markdown report path")
    parser.add_argument("--audit-json", type=Path, default=DEFAULT_AUDIT_JSON, help="Output full audit JSON path")
    parser.add_argument("--audit-csv", type=Path, default=DEFAULT_AUDIT_CSV, help="Output full audit CSV path")
    parser.add_argument("--mapping", type=Path, default=None, help="Optional JSON mapping file (#idx or filename -> NODE_ID)")
    parser.add_argument("--stage-panos", action="store_true", help="Write seam-safe normalized 2048x1024 JPEGs into staging dir")
    parser.add_argument("--reuse-staged", action="store_true", help="Skip re-encoding staged files that already pass validation")
    parser.add_argument("--blend-wrap-seam", action="store_true", default=True, help="Apply narrow cosine wrap-seam blend on ultra-wide 360° sweeps")
    parser.add_argument("--no-blend-wrap-seam", action="store_true", help="Disable wrap-seam blending on ultra-wide 360° sweeps")
    parser.add_argument("--upgrade-live-matched", action="store_true", help="Upgrade ONLY SHA-256-matched Dec 30 live files + circularly re-feather non-cached live poles")
    parser.add_argument("--no-contact-sheets", action="store_true", help="Skip generating numbered contact sheets")
    parser.add_argument("--normalize-stock", action="store_true", help="Also stage downsampled 2048x1024 copies of 4096x2048 stock files")
    parser.add_argument("--apply", action="store_true", help="Copy ONLY confirmed mapped files from staging into static/panoramas/")
    parser.add_argument("--allow-hero-overwrite", action="store_true", help="Explicit override required to overwrite hero nodes via --apply")
    args = parser.parse_args()

    blend_wrap = not args.no_blend_wrap_seam
    mode = "upgrade-live-matched" if args.upgrade_live_matched else ("apply" if args.apply else "dry-run")
    if args.apply and not args.mapping:
        print("ERROR: --apply requires --mapping <confirmed_mapping.json>.", file=sys.stderr)
        return 2

    mapping = load_mapping(args.mapping)
    live_nodes = load_existing_tour_nodes()
    matched_by_idx = _detect_live_matched_indices(args.cache_dir, live_nodes)

    raw_files = sorted(args.source.glob(args.pattern)) if args.source.exists() else []
    if not raw_files:
        print(f"ERROR: No files matched {args.source / args.pattern}", file=sys.stderr)
        return 2

    captures: list[dict[str, Any]] = []
    staged_valid = 0
    staged_total = 0
    xmp_count = 0
    upgraded_live_files: set[str] = set()

    for idx, src in enumerate(raw_files, start=1):
        with Image.open(src) as im:
            sw, sh = im.size
        meta = extract_exif_and_xmp(src)
        if meta["hasXmp"]:
            xmp_count += 1
        action, proj_class, aspect = classify_capture(sw, sh)
        fov = infer_fov_metadata(action, sw, sh, meta["gpano"])
        src_seam = compute_seam_metrics(src, band_frac=0.70 if action != "resize_equirect" else 0.40)
        target_node = resolve_mapped_node(mapping, idx, src.name)
        matched_nodes = sorted(matched_by_idx.get(idx, []))
        is_hero = bool((target_node and target_node in HERO_NODES) or any(n in HERO_NODES for n in matched_nodes))

        anomalies: list[str] = []
        if not meta["hasXmp"]:
            anomalies.append("no_xmp_gpano_tags")
        if meta["exif"].get("orientation") == 0:
            anomalies.append("exif_orientation_0")
        if action == "wide_partial_sweep" or proj_class == "wide_partial_sweep":
            anomalies.append("partial_horizontal_sweep_requires_yaw_clamp")
        if action == "skip_non_pano":
            anomalies.append("non_panorama_aspect_ratio")
        if src_seam["seamRatio"] > 1.8 and src_seam["edgeMAE"] > 20.0:
            anomalies.append(f"raw_wrap_seam_break(edgeMAE={src_seam['edgeMAE']},ratio={src_seam['seamRatio']})")

        old_asset = ""
        ref_node = target_node or (matched_nodes[0] if matched_nodes else None)
        if ref_node and ref_node in live_nodes:
            ln = live_nodes[ref_node]
            old_asset = f"`{ln['file']}` ({ln['oldDims']})"

        entry: dict[str, Any] = {
            "index": idx,
            "sourceName": src.name,
            "sourcePath": str(src),
            "sourceWidth": sw,
            "sourceHeight": sh,
            "aspect": round(aspect, 3),
            "sizeKB": round(src.stat().st_size / 1024, 1),
            "exifDateTime": meta["exif"]["dateTime"],
            "metadata": meta,
            "projectionClass": proj_class,
            "action": action,
            "fov": fov,
            "sourceSeam": src_seam,
            "anomalies": anomalies,
            "matchedLiveNodes": matched_nodes,
            "targetNode": target_node,
            "oldAsset": old_asset,
            "heroProtected": is_hero,
            "stagedPath": None,
            "outputValidation": None,
            "status": "needs_mapping_confirmation",
        }

        if action == "skip_non_pano":
            entry["status"] = "skipped_non_panorama"
            captures.append(entry)
            continue

        if args.stage_panos or args.apply or args.upgrade_live_matched:
            staged_name = f"idx_{idx:02d}_{src.stem}.jpg"
            staged_path = args.out / staged_name
            if args.reuse_staged and staged_path.exists():
                val = validate_panorama_file(staged_path)
                if not val.get("valid"):
                    val = normalize_to_equirectangular(src, staged_path, action, blend_wrap_seam=blend_wrap)
            else:
                val = normalize_to_equirectangular(src, staged_path, action, blend_wrap_seam=blend_wrap)
            entry["stagedPath"] = str(staged_path)
            entry["outputValidation"] = val
            staged_total += 1
            if val.get("valid"):
                staged_valid += 1
            else:
                entry["status"] = "validation_failed"
                captures.append(entry)
                continue

        if args.upgrade_live_matched and matched_nodes:
            for sid in matched_nodes:
                dst_fname = live_nodes[sid]["file"]
                dst_live = LIVE_PANO_DIR / dst_fname
                shutil.copy2(entry["stagedPath"], dst_live)
                upgraded_live_files.add(dst_fname)
            entry["status"] = "upgraded_live_seam_safe"
        elif target_node:
            if target_node not in live_nodes:
                entry["status"] = "unknown_target_node"
            elif is_hero and not args.allow_hero_overwrite:
                entry["status"] = "blocked_hero_protected"
            elif args.apply:
                dst_fname = live_nodes[target_node]["file"]
                dst_live = LIVE_PANO_DIR / dst_fname
                shutil.copy2(entry["stagedPath"], dst_live)
                live_check = validate_panorama_file(dst_live)
                entry["outputValidation"] = {**entry["outputValidation"], **live_check}
                entry["status"] = "applied" if live_check["valid"] else "apply_validation_failed"
            else:
                entry["status"] = "ready_for_apply_dry_run"
        else:
            entry["status"] = "staged_needs_mapping" if entry["stagedPath"] else "needs_mapping_confirmation"

        captures.append(entry)

    # Upgrade circular poles of non-cached live files (A-41..A-44, C-41..C-43) without altering their horizontal band
    live_pole_upgrades: dict[str, Any] = {}
    if args.upgrade_live_matched:
        for sid, info in sorted(live_nodes.items()):
            fname = info["file"]
            if fname in upgraded_live_files:
                continue
            fp = LIVE_PANO_DIR / fname
            if not fp.exists():
                continue
            sv = float(info.get("sourceVaov") or KNOWN_NON_CACHED_SRC_VAOV.get(fname, 70.7))
            live_pole_upgrades[sid] = refeather_existing_padded_panorama(fp, sv)
            upgraded_live_files.add(fname)

    # Audit ALL live tour assets after any upgrades
    live_audit: dict[str, Any] = {}
    for sid, info in sorted(live_nodes.items()):
        fname = info["file"]
        fp = LIVE_PANO_DIR / fname
        val = validate_panorama_file(fp)
        sv = float(info.get("sourceVaov") or 50.0)
        bf = min(0.45, max(0.20, sv / 180.0 * 0.85))
        seam = compute_seam_metrics(fp, band_frac=bf) if fp.exists() else {}
        live_audit[sid] = {
            "file": fname,
            "block": info["block"],
            "isHero": info["isHero"],
            "sourceVaov": info.get("sourceVaov"),
            "northOffset": info.get("northOffset"),
            "validation": val,
            "seam": seam,
            "poleRefeathered": sid in live_pole_upgrades,
        }

    # Audit existing live stock files (4096x2048 legacy placeholders)
    stock_audit: dict[str, Any] = {}
    for sf in sorted(STOCK_FILES):
        p = LIVE_PANO_DIR / sf
        if p.exists():
            info = validate_panorama_file(p)
            if args.normalize_stock and not info.get("valid"):
                staged_sf = args.out / "stock_2048" / sf
                val = normalize_to_equirectangular(p, staged_sf, "resize_equirect", blend_wrap_seam=blend_wrap)
                info["stagedNormalized"] = str(staged_sf)
                info["stagedValidation"] = val
            stock_audit[sf] = info

    contact_sheets: list[str] = []
    if not args.no_contact_sheets:
        uw_items = [c for c in captures if c["action"] == "pole_pad_ultrawide"]
        other_items = [c for c in captures if c["action"] != "pole_pad_ultrawide"]
        cs1 = build_contact_sheet(
            uw_items,
            args.contact_dir / "contact_sheet_ultrawide_36.jpg",
            "Navi360 — Dec 30 Ultra-Wide 360° Sweeps (>=6:1)",
            cols=4,
            thumb_w=460,
            thumb_h=78,
        )
        cs2 = build_contact_sheet(
            other_items,
            args.contact_dir / "contact_sheet_other_28.jpg",
            "Navi360 — Dec 30 Wide / Standard Captures (28)",
            cols=4,
            thumb_w=380,
            thumb_h=120,
        )
        for p in (cs1, cs2):
            if p:
                contact_sheets.append(str(p))

    live_tour_valid = sum(1 for v in live_audit.values() if v["validation"].get("valid"))
    manifest = {
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "sourceDir": str(args.source),
        "pattern": args.pattern,
        "mode": mode,
        "targetSize": f"{TARGET_W}x{TARGET_H}",
        "wrapBlendEnabled": blend_wrap,
        "featherPx": FEATHER_PX,
        "heroProtectedNodes": sorted(HERO_NODES),
        "summary": {
            "totalCaptures": len(captures),
            "ultraWide": sum(1 for c in captures if c["action"] == "pole_pad_ultrawide"),
            "wide": sum(1 for c in captures if c["action"] == "pole_pad_wide"),
            "equirect": sum(1 for c in captures if c["action"] == "resize_equirect"),
            "skippedNonPano": sum(1 for c in captures if c["action"] == "skip_non_pano"),
            "xmpTaggedCount": xmp_count,
            "stagedTotal": staged_total,
            "stagedValid": staged_valid,
            "liveTourTotal": len(live_audit),
            "liveTourValid": live_tour_valid,
            "liveFilesUpgraded": len(upgraded_live_files),
            "applied": sum(1 for c in captures if c["status"] == "applied"),
            "blockedHero": sum(1 for c in captures if c["status"] == "blocked_hero_protected"),
        },
        "contactSheets": contact_sheets,
        "stockFilesAudit": stock_audit,
        "liveNodes": live_nodes,
        "liveAssetsAudit": live_audit,
        "captures": captures,
    }

    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    args.audit_json.parent.mkdir(parents=True, exist_ok=True)
    args.audit_json.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    write_audit_csv(captures, args.audit_csv)
    write_markdown_report(manifest, args.report)

    s = manifest["summary"]
    print(f"Mode: {mode} (wrapBlend={blend_wrap}, featherPx={FEATHER_PX})")
    print(f"Inventoried: {s['totalCaptures']} (ultra-wide >=6:1: {s['ultraWide']}, wide partial: {s['wide']}, equirect 2:1: {s['equirect']}, skipped: {s['skippedNonPano']}, XMP/GPano: {s['xmpTaggedCount']})")
    if staged_total:
        print(f"Staged & validated 2048x1024 JPEGs: {staged_valid}/{s['stagedTotal']} -> {args.out}")
    print(f"Live tour panos valid (2048x1024): {s['liveTourValid']}/{s['liveTourTotal']} (upgraded: {s['liveFilesUpgraded']})")
    print(f"Audit JSON : {args.audit_json}")
    print(f"Audit CSV  : {args.audit_csv}")
    print(f"Manifest MD: {args.report}")
    return 0 if (staged_total == staged_valid and live_tour_valid == len(live_audit)) else 1


if __name__ == "__main__":
    raise SystemExit(main())
