// Photos and films live in Cloudflare KV (binding MEDIA on the Pages project), not in this public repo.
// Pure helpers for src/routes/media/[...key]/+server.js, kept apart so they can be tested on their own.

export const MAX_BYTES = 25 * 1024 * 1024; // Cloudflare's limit for one KV value
export const UPLOAD_KEY = '_upload'; // holds a short-lived SHA-256 of the current upload code, see scripts/media-upload.py

export const TYPES = {
    jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif',
    mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', m4a: 'audio/mp4', pdf: 'application/pdf',
};

// Names look like photos/1a2b3c4d5e6f-title.jpg. Anything else, the upload code included, is never served or written.
export function type_for(key) {
    const m = /^(?:photos|films|posters|files)\/[a-z0-9][a-z0-9-]{0,120}\.([a-z0-9]{3,4})$/.exec(key || '');
    return (m && Object.hasOwn(TYPES, m[1]) && TYPES[m[1]]) || null;
}

// "bytes=0-99" -> {start, end}. null means send the whole file, false means the range can't be met.
export function parse_range(header, size) {
    const m = /^bytes=(\d*)-(\d*)$/.exec((header || '').trim());
    if (!m || (!m[1] && !m[2])) return null;
    if (!m[1]) {
        const n = Math.min(Number(m[2]), size);
        return n > 0 ? { start: size - n, end: size - 1 } : false;
    }
    const start = Number(m[1]);
    const end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (start >= size) return false;
    return start > end ? null : { start, end };
}

export async function sha256_hex(text) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
