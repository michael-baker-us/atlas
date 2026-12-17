"""Reproduce the reviewed local WebP variants from pinned source files."""

import argparse
import hashlib
import io
import json
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'public' / 'atlas' / 'v1' / 'photos'
MANIFEST = ROOT / 'data' / 'photographs.json'


def digest(content):
    return hashlib.sha256(content).hexdigest()


def variants(original):
    with Image.open(io.BytesIO(original)) as source:
        oriented = ImageOps.exif_transpose(source).convert('RGB')
        for width in (480, 960):
            height = round(oriented.height * width / oriented.width)
            resized = oriented.resize((width, height), Image.Resampling.LANCZOS)
            encoded = io.BytesIO()
            resized.save(encoded, format='WEBP', quality=78 if width == 480 else 82, method=6)
            yield width, height, encoded.getvalue()


def read_input(photo_id, photo, input_directory):
    if input_directory:
        return (input_directory / f'{photo_id}.jpg').read_bytes()
    request = urllib.request.Request(
        photo['inputUrl'], headers={'User-Agent': 'AtlasPhotography/1.0 (source-verified atlas assets)'}
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        return response.read()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--input', type=Path, help='Directory of the exact reviewed JPEG inputs')
    args = parser.parse_args()
    photos = json.loads(MANIFEST.read_text(encoding='utf-8'))
    output = {}
    for photo_id, photo in photos.items():
        original = read_input(photo_id, photo, args.input)
        if digest(original) != photo['inputSha256']:
            raise ValueError(f'Source checksum mismatch for {photo_id}')
        for width, height, encoded in variants(original):
            expected = photo['variants'][str(width)]
            if digest(encoded) != expected['sha256'] or height != expected['height']:
                raise ValueError(f'Variant mismatch for {photo_id} at {width}px. Check the Pillow version.')
            output[f'{photo_id}-{width}.webp'] = encoded
    OUTPUT.mkdir(parents=True, exist_ok=True)
    for name, content in output.items():
        (OUTPUT / name).write_bytes(content)
    print(f'Verified and reproduced {len(output)} responsive photo files.')


if __name__ == '__main__':
    main()
