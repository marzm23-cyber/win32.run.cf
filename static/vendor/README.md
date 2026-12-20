# Outside scripts hosted on this site

These files used to load from outside CDNs (code.jquery.com, unpkg.com,
cdnjs.cloudflare.com, cdn.skypack.dev). They now live here so the page does not
wait on other companies' servers. Each is the exact released file from the
official npm package of the same version, unchanged. Each folder keeps the
project's license file.

| Folder | Version | License | Used by |
| --- | --- | --- | --- |
| jquery-3.7.1 | 3.7.1 | MIT | desktop |
| jquery-ui-1.13.2 | 1.13.2 | MIT | desktop (drag and resize) |
| loadjs-4.3.0 | 4.3.0 | MIT | desktop |
| panzoom-9.4.0 | 9.4.0 | MIT | image viewer |
| xp.css-0.2.6 | 0.2.6 | MIT | theme helper in utils.js |
| jquery-3.6.1 | 3.6.1 | MIT | Minesweeper |
| three-0.136.0 | 0.136.0 | MIT | the 12 music visualizers |

`three-0.136.0` holds only the files the visualizers use (`build/three.module.js`
plus a few `examples/jsm` helpers). Each visualizer page has an import map that
points the name "three" at it.

To update one: download the new version from npm, replace the folder, and change
the path where it is used.
