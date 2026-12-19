# How to change what's on the desktop

Everything on the desktop comes from one file: **`content/site.yaml`**. You never touch code.
Edit it on GitHub's website, then open a pull request. The preview link shows your change.

## How to edit (plain steps)
1. On GitHub, open the repo and click **content**, then **site.yaml**.
2. Click the **pencil icon** (Edit this file).
3. Change or add lines (examples below). Keep the spaces at the start of each line exactly as in the examples: they matter.
4. Click **Commit changes**, choose **Create a new branch and start a pull request**, then **Propose changes**.
5. Open the preview link on the pull request, check it, and merge when happy.

If you make a mistake, the build stops with a plain message saying what to fix (a wrong file path, a repeated name, a file that's too big).

## Add a folder
A top-level folder needs a `slug` (a short web-safe name, lowercase, dashes) and a one-line `summary`.
```yaml
  - folder: Steam Plant Archive
    slug: steam-plant-archive
    summary: Five-year residency at the Georgetown Steam Plant.
    items:
      - note: Field notes.txt
        text: Some text.
```

## Add a note (opens in Notepad)
```yaml
      - note: Field notes.txt
        text: |
          Write plain text here.
          Every line shows up in Notepad.
```

## Add a photo (opens in the image viewer)
Upload the picture into `static/files/` first (Add file, Upload files), then:
```yaml
      - image: Perimeter Road.jpg
        src: files/perimeter.jpg
        alt: A short description for search engines and screen readers.
```

## Add a video (opens in Media Player)
Small files (under 20 MB) go in `static/files/`. Big files go on Cloudflare R2 (see job 5's steps below) and you paste the link.
```yaml
      - video: Boiler room.mp4
        src: https://media.example.com/boiler.mp4
        poster: files/boiler-poster.jpg   # optional picture shown before it plays
```
Music works the same way with `audio:` and an `.mp3`.

## Add a Flash file (opens in Flash Player)
```yaml
      - flash: Greely.swf
        src: files/greely.swf
```

## Add a page of your own (opens in Internet Explorer)
Put an HTML file in `static/pages/`, then:
```yaml
      - page: About this project.html
        src: pages/about.html
```

## Add a link to another website (opens a new browser tab)
```yaml
      - link: Full project on Cargo
        url: https://example.cargo.site/steam-plant
```
A `link` at the top level (not inside a folder) is a desktop shortcut.

## Add a small web toy (opens in its own window)
Works only for sites that allow being shown inside other sites.
```yaml
      - toy: Little game
        url: https://example.com/game
```

## Custom icons
Put a small PNG in `static/icons/` and add `icon: icons/my-icon.png` under any item. Without it you get the normal XP icon for that kind of item.

## Rules the build checks for you
- A file path that doesn't exist stops the build.
- Two folders with the same `slug`, or two items with the same name in one folder, stop the build.
- Any file in `static/` over 20 MB stops the build (put it on R2 and paste the https link).

## Where the pieces live
- `content/site.yaml`: what you edit.
- `content/system_drive.json`: the fixed parts of the pretend computer (drives, My Computer, Recycle Bin). Leave it alone.
- `scripts/build-content.mjs`: turns the YAML into the desktop. Runs automatically on every build.

## Search engines and AI (plain pages)
Every top-level folder also gets a plain web page at `/work/<slug>` with its text, photos (with the `alt` description you write), and links. This is what Google and AI tools read, since they can't run the desktop. There is also `/work` (a list of all folders), `sitemap.xml` and `robots.txt`, all built from this file.

Fill in the `site:` block at the top of `site.yaml`:
- `url`: your real web address, for example `https://yourname.com` (no slash at the end).
- `title`, `description`: the name and one-line summary shown in search results and share cards.
- `share_image`: a picture shown when the site is shared (put it in `static/images/`).

If a project's main page lives on Cargo, add `canonical:` under the folder with the Cargo page's address. Search engines then count that Cargo page as the main copy and this plain page as a helper:
```yaml
  - folder: Steam Plant Archive
    slug: steam-plant-archive
    canonical: https://work.yourname.com/steam-plant
```

## Big videos and music on Cloudflare R2 (Cloudflare dashboard only)
The site can't hold single files over 20 MB, so big videos go on R2, Cloudflare's file storage (free up to 10 GB). One time:
1. In the Cloudflare dashboard, open **R2 Object Storage** and click **Create bucket**. Name it, for example, `media`.
2. Open the bucket, go to **Settings**, and under **Public access** choose **Connect domain** (use a subdomain such as `media.yourname.com`) or **Enable the r2.dev subdomain**.
3. Copy the public address it shows (it starts with `https://`).

For each video:
1. Open the bucket and click **Upload**, then pick your `.mp4` or `.webm` file (H.264 MP4 works everywhere).
2. In `site.yaml`, paste the address plus the file name as `src`:
```yaml
      - video: Boiler room.mp4
        src: https://media.yourname.com/boiler-room.mp4
        poster: files/boiler-poster.jpg
```
The poster is a small picture shown while the video loads, so the window isn't black. Videos never start by themselves when the site loads; they play only after a visitor opens them.

## Flash files
Put the `.swf` in `static/files/` and add a `flash:` item (see above). The Flash emulator (Ruffle) is built into the site and only downloads the first time someone opens a Flash file. Older Flash (ActionScript 1 and 2) works best. Test every file on the preview link. If one doesn't play, export it as a video and use a `video:` item instead.

## Phones

When `portfolio_url` in `content/site.yaml` is a real address (not the example one), phones and small touch screens that open the home page are sent straight to it. Add `?desktop=1` to the address to see the desktop on a phone anyway. The little "Plain site" link in the taskbar opens the plain text version at `/work`.
