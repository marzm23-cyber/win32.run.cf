# Shared Folder (XP program)

An old file-sharer style search window over the archive records. Self-contained page; it touches nothing else.

- Open it at `/apps/shared-folder/index.html` (`?embed=1` hides its own title bar). On the desktop: "Shared Folder" icon and Start menu > All Programs.
- It reads the Steam Plant records (`/apps/steam-plant/data.json`). To add another archive, add a line to `ARCHIVES` in `shared.js`; the file must use the same record fields.
- **Sample data is hidden from visitors.** Until real rows are synced it says "No archives are shared yet." Add `?sample=1` to the address to preview with the sample records.
- "Download" saves a plain-text record card (title, holder, rights label, link to the holder). Nothing is copied: the picture stays with whoever holds it. "Open at the holder" opens the original in a new tab.
- Optional line at the top: a `Shared Folder` word with key `intro` in the site library (`/json/library.json`). Nothing shows if it is missing.
