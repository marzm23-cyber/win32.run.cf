# How to edit your site (no code)

Your whole desktop comes from one file: `content/site.yaml`. You change words in it, and the site rebuilds itself. This page is the short version. The longer one, with every item type, is `content/README.md`.

## The 5 steps
1. On GitHub, open your repo, then the **content** folder, then **site.yaml**.
2. Click the **pencil** icon at the top right of the file.
3. Make your change (see below).
4. Click **Commit changes**. Pick **Create a new branch and start a pull request**, then **Propose changes**.
5. When the preview link appears on the pull request, open it and check your change. If it looks right, merge it. If not, edit again, or close the pull request and nothing changes on the real site.

Nothing goes live until you merge.

## The one rule that matters: spaces
Each line starts with spaces, and the count of spaces says what belongs to what. Copy an example and keep its spaces exactly. Use the space bar, never the Tab key.

## Things you will do most

**Add a note** (opens as a text window). Copy this block and paste it under `items:` in a folder, lined up with the other items:
```yaml
      - note: My note.txt
        text: |
          Type what you want here.
          Each line shows up as a line.
```

**Add a photo.** First upload the picture: open the **static** folder, then **files**, click **Add file**, then **Upload files**. Then add:
```yaml
      - image: Street.jpg
        src: files/street.jpg
        alt: A few words describing the photo.
```
The `alt` line is what search engines and screen readers read, so always fill it in.

**Add a link to another website** (opens a new browser tab):
```yaml
      - link: Bump My Head on the Moon
        url: https://your-address-here.com
```
A link placed at the left edge, outside any folder, becomes a shortcut right on the desktop.

**Add a new folder:**
```yaml
  - folder: My New Folder
    slug: my-new-folder
    summary: One sentence about what is inside.
    items:
      - note: First note.txt
        text: Hello.
```
`slug` is the folder's web name: lowercase, dashes, no spaces. It must be different for every folder.

**Change the name, summary or share picture of the whole site:** edit the lines at the very top under `site:`.

**Point phones at your portfolio:** change `portfolio_url` at the top to your real Cargo address. Until you do, phones just see the desktop.

## Things to know
- Words with a colon in them (like `Note: Part 2`) must go in quotes: `"Note: Part 2"`.
- Files over 20 MB can't go in the repo. Upload big videos to Cloudflare R2 and paste the link as `src` (steps are in `content/README.md`).
- Photos work best under 2 MB. Big photos make the site slow.

## If something goes wrong
The build stops and tells you in plain words what is wrong, for example "I can't find the file files/street.jpg". Read the message on the pull request's failed check, fix that line, and commit again. The real site is never touched by a failed build.
