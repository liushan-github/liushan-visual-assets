"""Recover a transparent PNG from two opaque, identically aligned Photoshop renders.

The first plate uses the original background and the second uses white. The
background may be one RGB color or a third, background-only Photoshop PNG.
Pixel math uses NumPy and Pillow. The recovered file is an intermediate.
"""

import json
from contextlib import ExitStack
from pathlib import Path

import numpy as np
from PIL import Image


def _recover(dark, white, background):
    # Alpha is measured in bytes. Integer ceil division avoids spurious one-level
    # opacity from floating-point noise when both plates contain only backdrop.
    upper = 255 - background
    delta = dark - background
    attenuation = 255 * (upper - (white - dark))
    from_white = np.where(upper > 0, -((-attenuation) // np.maximum(upper, 1)), 0)
    # Straight RGB must also stay within gamut for the observed source pixels.
    bright = -((-255 * np.maximum(delta, 0)) // np.maximum(upper, 1))
    dim = -((-255 * np.maximum(-delta, 0)) // np.maximum(background, 1))
    alpha = np.maximum(np.maximum(from_white, bright), dim).max(axis=2, keepdims=True).clip(0, 255)
    color = (background * alpha + 255 * delta + alpha // 2) // np.maximum(1, alpha)
    color = np.where(alpha > 0, color.clip(0, 255), 0)
    return np.concatenate([color, alpha], axis=2).astype(np.uint8)


def _plate(stack, path):
    image = stack.enter_context(Image.open(path))
    if image.format != 'PNG' or image.mode not in ('RGB', 'RGBA'):
        raise ValueError(f'Expected an 8-bit RGB or RGBA Photoshop plate: {path}')
    if image.mode == 'RGBA' and image.getchannel('A').getextrema() != (255, 255):
        raise ValueError(f'Expected an opaque Photoshop plate: {path}')
    return image


def restore_photoshop_mattes(source_plate, white_plate, source_rgb, output_png):
    """Save straight RGBA from native plates, retaining the original ICC profile."""
    destination = Path(output_png)
    with ExitStack() as opened:
        source = _plate(opened, source_plate)
        white = _plate(opened, white_plate)
        background_image = None
        if isinstance(source_rgb, (str, Path)):
            background_image = _plate(opened, source_rgb)
        else:
            rgb = np.asarray(source_rgb)
            if rgb.shape != (3,) or not np.issubdtype(rgb.dtype, np.integer) or rgb.min() < 0 or rgb.max() > 255:
                raise ValueError('The source matte must be three RGB bytes or a background-plate path')
            background = rgb.astype(np.int32)
        plates = [source, white] if background_image is None else [source, white, background_image]
        if any(plate.size != source.size for plate in plates):
            raise ValueError('All Photoshop plates must use the same crop and dimensions')
        profiles = {plate.info['icc_profile'] for plate in plates if plate.info.get('icc_profile')}
        if len(profiles) > 1:
            raise ValueError('The plates have different embedded ICC profiles')
        result = Image.new('RGBA', source.size)
        for top in range(0, source.height, 128):
            rect = (0, top, source.width, min(source.height, top + 128))
            dark = np.asarray(source.crop(rect).convert('RGB'), dtype=np.int32)
            light = np.asarray(white.crop(rect).convert('RGB'), dtype=np.int32)
            if background_image is not None:
                background = np.asarray(background_image.crop(rect).convert('RGB'), dtype=np.int32)
            result.paste(Image.fromarray(_recover(dark, light, background)), (0, top))
        options = {k: source.info[k] for k in ('dpi', 'icc_profile') if source.info.get(k)}
        if profiles:
            options['icc_profile'] = next(iter(profiles))
        destination.parent.mkdir(parents=True, exist_ok=True)
        result.save(destination, format='PNG', **options)
    return destination


def prepare_saveas_script(jobs):
    """Build JSX for (intermediate PNG, new staged PNG) pairs; the caller runs it.

    Each destination must be a new file in an existing staging folder. The
    caller verifies the resulting files before publishing or replacing assets.
    """
    files = []
    for src, dst in jobs:
        source, staged = Path(src).resolve(), Path(dst).resolve()
        if not source.is_file() or staged.exists() or not staged.parent.is_dir():
            raise ValueError(f'Invalid Photoshop saveAs input or staging path: {source}, {staged}')
        files.append([str(source), str(staged)])
    return '''(function (jobs) {
    var originalDialogs = app.displayDialogs;
    app.displayDialogs = DialogModes.NO;
    try {
        var options = new PNGSaveOptions();
        options.compression = 6;
        options.interlaced = false;
        for (var i = 0; i < jobs.length; i++) {
            var output = new File(jobs[i][1]);
            if (output.exists) throw new Error("Staged PNG already exists: " + output.fsName);
            var doc = app.open(new File(jobs[i][0]));
            try {
                doc.saveAs(output, options, true, Extension.LOWERCASE);
            } finally {
                doc.close(SaveOptions.DONOTSAVECHANGES);
            }
        }
    } finally {
        app.displayDialogs = originalDialogs;
    }
    return jobs.length;
})(''' + json.dumps(files, ensure_ascii=True) + ');'
