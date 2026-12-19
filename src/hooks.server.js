import { building } from '$app/environment';
import { site, folders } from '$lib/site';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

// Site-wide title, description and share tags for the desktop home page, plus a
// plain list of links to every /work page for crawlers that don't run JavaScript.
export const handle = async ({ event, resolve }) => {
    if (!building) return resolve(event);
    // Plain pages (/work, ...) don't need the fake BIOS screen or the desktop scripts.
    if (event.url.pathname !== '/') {
        return resolve(event, {
            transformPageChunk: ({ html }) =>
                html
                    .replace(/<!--desktop-only-start-->[\s\S]*?<!--desktop-only-end-->/g, '')
                    .replace(/<title>[^<]*<\/title>/, '')
                    .replace(/<meta name="description"[^>]*\/?>/, ''),
        });
    }
    return resolve(event, {
        transformPageChunk: ({ html }) => {
            const head = `
<title>${esc(site.title)}</title>
<meta name="description" content="${esc(site.description)}" />
<link rel="canonical" href="${esc(site.url)}/" />
<meta property="og:title" content="${esc(site.title)}" />
<meta property="og:description" content="${esc(site.description)}" />
<meta property="og:url" content="${esc(site.url)}/" />
<meta property="og:type" content="website" />
${site.share_image ? `<meta property="og:image" content="${esc(site.url)}/${esc(site.share_image)}" />` : ''}
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(site.title)}" />
<meta name="twitter:description" content="${esc(site.description)}" />`;
            const links = [`<li><a href="/work">All projects</a></li>`, ...folders.map((f) => `<li><a href="/work/${esc(f.slug)}">${esc(f.folder)}</a></li>`)].join('');
            const nav = `<nav aria-label="Projects" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden"><h1>${esc(site.title)}</h1><p>${esc(site.description)}</p><ul>${links}</ul></nav>
<noscript><h1>${esc(site.title)}</h1><p>${esc(site.description)}</p><ul>${links}</ul></noscript>`;
            // Phones and small touch screens go to the portfolio instead of the desktop.
            // Skipped until a real portfolio address is set, and with ?desktop=1.
            const real = site.portfolio_url && !/example\./.test(site.portfolio_url);
            const phone = real
                ? `<script>try{if(!/[?&]desktop=1/.test(location.search)&&matchMedia('(max-width:820px) and (pointer:coarse)').matches)location.replace(${JSON.stringify(site.portfolio_url).replace(/</g, '\\u003c')})}catch(e){}</script>`
                : '';
            return html
                .replace(/<title>[^<]*<\/title>/, '')
                .replace(/<meta name="description"[^>]*\/?>/, '')
                .replace('</head>', head + '\n' + phone + '\n</head>')
                .replace('<div id="iframe-preload"', nav + '\n<div id="iframe-preload"');
        },
    });
};
