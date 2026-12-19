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
