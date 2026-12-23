import { MAX_BYTES, UPLOAD_KEY, type_for, parse_range, sha256_hex } from '$lib/media_store';

export const prerender = false;

const plain = (status, text) => new Response(text, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET({ params, request, platform }) {
    const type = type_for(params.key);
    const store = platform?.env?.MEDIA;
    if (!type || !store) return plain(404, 'Not found');

    const data = await store.get(params.key, { type: 'arrayBuffer', cacheTtl: 86400 });
    if (!data) return plain(404, 'Not found');

    const headers = {
        'Content-Type': type,
        'Accept-Ranges': 'bytes',
        // The name changes whenever the file does, so browsers can keep it for good.
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        // The Win95 site reads the same library, and Media Player 7 saves still frames.
        'Access-Control-Allow-Origin': '*',
    };

    const range = parse_range(request.headers.get('range'), data.byteLength);
    if (range === false) {
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${data.byteLength}` } });
    }
    if (range) {
        return new Response(data.slice(range.start, range.end + 1), {
            status: 206,
            headers: {
                ...headers,
                'Content-Range': `bytes ${range.start}-${range.end}/${data.byteLength}`,
                'Content-Length': String(range.end - range.start + 1),
            },
        });
    }
    return new Response(data, { headers: { ...headers, 'Content-Length': String(data.byteLength) } });
}

// Uploads are closed unless a sync has just stored a one-hour code in KV.
export async function PUT({ params, request, platform }) {
    const store = platform?.env?.MEDIA;
    if (!store) return plain(404, 'Not found');

    const code = /^Bearer ([A-Za-z0-9_-]{32,128})$/.exec(request.headers.get('authorization') || '')?.[1];
    const expected = code && (await store.get(UPLOAD_KEY));
    if (!expected || (await sha256_hex(code)) !== expected) return plain(403, 'Uploads are closed');

    if (!type_for(params.key)) return plain(400, 'That file name or type is not allowed');
    if (Number(request.headers.get('content-length')) > MAX_BYTES) return plain(413, 'Files can be 25 MB at most');
    const body = await request.arrayBuffer();
    if (!body.byteLength) return plain(400, 'The file is empty');
    if (body.byteLength > MAX_BYTES) return plain(413, 'Files can be 25 MB at most');

    await store.put(params.key, body);
    return plain(201, 'Saved');
}
