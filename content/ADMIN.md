# The admin page (no code)

Open **/admin** on your site (for example `https://your-site/admin`). It is a plain page that edits `content/music.yaml` (songs and albums) and `content/site.yaml` (site text and desktop items) for you.

## First time
1. The page asks for a GitHub key. Follow the 4 steps on the page (a "fine-grained key", only for this repository, Contents and Pull requests set to Read and write, 90 days). Paste it once. It stays in your browser only. **Sign out** wipes it.
2. Never share that key. If you lose a laptop, delete the key at github.com/settings/personal-access-tokens.

## Every time
1. **Music tab**: each album is a box, songs live inside. Add songs one by one, or pick several audio files at once. Change an album by editing the box, or move a song to another album with its drop-down.
2. Every song needs a **rights** line (who made it, why you can share it). The page warns you if one is empty, and the site build refuses to publish a song without it.
3. **Site & desktop tab**: edit the site title and links, and add, reorder or delete folders, notes, photos and links.
4. Press **Send for review**. The page makes a pull request. **The live site does not change.**
5. Open the pull request, wait for the preview link, check it, then **Merge**. Or **Close** to throw it away.

## Good to know
- Uploads (songs, covers, desktop files) go in `static/files/`. The site refuses files over 20 MB: host bigger songs elsewhere and paste the https:// link instead (links to other websites need a CORS header, see the player README).
- The player's `tracks.js` is generated from `music.yaml` on every build. Do not edit it by hand.
- Nothing about the public site is writable. The page works only with your key, and the key can only open pull requests.

## Reusing it for another site
Copy `static/admin/` and the YAML-copy lines in `scripts/build-content.mjs`, then change the `CONFIG` box at the top of `static/admin/index.html` (repo name, content file paths). Each site needs its own key.
