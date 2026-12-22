"""Puts photos and films into the site's storage (Cloudflare KV) and prints the "src" for each library row.

    python3 scripts/media-upload.py --new-code
    MEDIA_CODE=... python3 scripts/media-upload.py --site https://win32-run-cf-a95.pages.dev FILE [FILE...]

1. --new-code prints a random upload code and its SHA-256. Store the SHA-256 in the xp-site-media KV
   namespace under the key "_upload" with expiration_ttl 3600. Uploads close by themselves an hour later.
2. Run it again with the code in MEDIA_CODE. A new code can take a minute to reach every Cloudflare location.

Photos are turned upright, shrunk to 2000 pixels on the long side and saved without camera or location data.
Films keep their picture and sound as they are, lose their metadata, and must be 25 MB or smaller.
Needs Pillow, and ffmpeg for films. --dry-run prepares files into ./media-out without uploading.
"""
import argparse, hashlib, io, json, os, pathlib, re, secrets, subprocess, sys, tempfile, unicodedata, urllib.error, urllib.request

MAX_BYTES = 25 * 1024 * 1024
LONG_SIDE = 2000
PHOTOS = {'.jpg', '.jpeg', '.png', '.webp', '.tif', '.tiff'}
FILMS = {'.mp4', '.webm', '.m4v', '.mov'}


def slug(name):
    text = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', text).strip('-')[:60] or 'file'


def photo(path):
    from PIL import Image, ImageOps
    with Image.open(path) as source:
        icc = source.info.get('icc_profile')
        image = ImageOps.exif_transpose(source)
        if image.mode not in ('RGB', 'L'):
            see_through = image.convert('RGBA')
            image = Image.new('RGB', see_through.size, 'white')
            image.paste(see_through, mask=see_through.getchannel('A'))
            if source.mode not in ('RGBA', 'P'):
                icc = None  # the profile described the old colour mode
        image.thumbnail((LONG_SIDE, LONG_SIDE), Image.LANCZOS)
        clean = Image.new(image.mode, image.size)  # a fresh image carries no EXIF, XMP or GPS
        clean.paste(image)
        out = io.BytesIO()
        clean.save(out, 'JPEG', quality=88, progressive=True, **({'icc_profile': icc} if icc else {}))
    return 'photos', 'jpg', out.getvalue(), {'width': clean.width, 'height': clean.height}


def film(path):
    ext = 'webm' if path.suffix.lower() == '.webm' else 'mp4'
    with tempfile.TemporaryDirectory() as folder:
        target = pathlib.Path(folder) / f'film.{ext}'
        fast = ['-movflags', '+faststart'] if ext == 'mp4' else []
        run = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-map', '0:v:0', '-map', '0:a:0?', '-c', 'copy',
                              '-map_metadata', '-1', '-map_chapters', '-1', *fast, str(target)], capture_output=True, text=True)
        if run.returncode:
            raise ValueError(f'ffmpeg could not read it: {run.stderr.strip()[-200:]}')
        return 'films', ext, target.read_bytes(), {}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='*', type=pathlib.Path)
    ap.add_argument('--site', default='https://win32-run-cf-a95.pages.dev')
    ap.add_argument('--new-code', action='store_true')
    ap.add_argument('--dry-run', action='store_true')
    args = ap.parse_args()
    if args.new_code:
        code = secrets.token_urlsafe(32)
        print(json.dumps({'code': code, 'sha256': hashlib.sha256(code.encode()).hexdigest()}))
        return 0
    code = os.environ.get('MEDIA_CODE', '')
    if not args.files or not (code or args.dry_run):
        ap.error('give me files, and an upload code in MEDIA_CODE (or --dry-run)')

    done, failed = [], []
    for path in args.files:
        try:
            ext = path.suffix.lower()
            if ext not in PHOTOS | FILMS:
                raise ValueError('not a photo or film type I know')
            folder, ext, data, size = photo(path) if ext in PHOTOS else film(path)
            if len(data) > MAX_BYTES:
                raise ValueError(f'{len(data) / 1048576:.1f} MB, and the limit is 25 MB')
            key = f'{folder}/{hashlib.sha256(data).hexdigest()[:12]}-{slug(path.stem)}.{ext}'
            if args.dry_run:
                target = pathlib.Path('media-out') / key
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
            else:
                request = urllib.request.Request(f'{args.site.rstrip("/")}/media/{key}', data=data, method='PUT', headers={
                    'Authorization': f'Bearer {code}', 'Content-Type': 'application/octet-stream', 'User-Agent': 'media-upload/1'})
                urllib.request.urlopen(request, timeout=120).close()
            done.append({'file': str(path), 'src': f'media/{key}', 'bytes': len(data), **size})
        except urllib.error.HTTPError as error:
            failed.append(f'{path.name}: {error.code} {error.read().decode(errors="replace")[:200]}')
        except (OSError, ValueError) as error:
            failed.append(f'{path.name}: {error}')
    print(json.dumps(done, indent=2))
    for line in failed:
        print('PROBLEM ' + line, file=sys.stderr)
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
