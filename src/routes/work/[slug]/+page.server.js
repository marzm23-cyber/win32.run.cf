import { error } from '@sveltejs/kit';
import { folders, folder_by_slug } from '$lib/site';

export const ssr = true;
export const prerender = true;

export const entries = () => folders.map((f) => ({ slug: f.slug }));

export function load({ params }) {
    const folder = folder_by_slug(params.slug);
    if (!folder) throw error(404, 'Not found');
    return { slug: params.slug };
}
