<script>
    import { site, folder_by_slug, flatten, file_url } from '$lib/site';
    export let data;
    const folder = folder_by_slug(data.slug);
    const rows = flatten(folder.items);
    const self_url = `${site.url}/work/${folder.slug}`;
    const canonical = folder.canonical || self_url;
    const title = `${folder.folder} | ${site.title}`;
    const first_image = rows.find((r) => r.kind === 'image');
    const share = first_image ? site.url + file_url(first_image.item.src) : site.share_image ? site.url + '/' + site.share_image : '';
</script>

<svelte:head>
    <title>{title}</title>
    <meta name="description" content={folder.summary || site.description} />
    <link rel="canonical" href={canonical} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={folder.summary || site.description} />
    <meta property="og:url" content={self_url} />
    <meta property="og:type" content="article" />
    {#if share}<meta property="og:image" content={share} />{/if}
    <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<div class="page"><main class="plain">
    <p><a href="/">Open the desktop</a> · <a href="/work">All projects</a>{#if site.portfolio_url} · <a href={site.portfolio_url}>Portfolio</a>{/if}</p>
    <h1>{folder.folder}</h1>
    {#if folder.summary}<p class="lead">{folder.summary}</p>{/if}

    {#each rows as { depth, kind, item, label }}
        {#if kind === 'folder'}
            <svelte:element this={'h' + Math.min(depth + 2, 6)}>{label}</svelte:element>
            {#if item.summary}<p>{item.summary}</p>{/if}
        {:else if kind === 'note'}
            <section>
                <svelte:element this={'h' + Math.min(depth + 2, 6)}>{label.replace(/\.txt$/i, '')}</svelte:element>
                <p class="note">{item.text}</p>
            </section>
        {:else if kind === 'image'}
            <figure>
                <img src={file_url(item.src)} width={item.width} height={item.height} alt={item.alt || label.replace(/\.[^.]+$/, '')} />
                <figcaption>{item.alt || label.replace(/\.[^.]+$/, '')}</figcaption>
            </figure>
        {:else if kind === 'video' || kind === 'audio' || kind === 'flash'}
            <figure>
                {#if item.poster}<img src={file_url(item.poster)} alt={`Poster for ${label}`} />{/if}
                <figcaption>{kind === 'video' ? 'Video' : kind === 'audio' ? 'Audio' : 'Flash piece'}: <a href={file_url(item.src)}>{label}</a>{#if kind === 'flash'} (plays in the desktop version){/if}</figcaption>
            </figure>
        {:else if kind === 'page'}
            <p>Page: <a href={file_url(item.src)}>{label.replace(/\.html?$/i, '')}</a></p>
        {:else if kind === 'link' || kind === 'toy'}
            <p><a href={item.url}>{label}</a></p>
        {/if}
    {/each}
</main></div>

<style>
    .page{position:absolute;inset:0;overflow-y:auto;background:#fff;color:#111;font:16px/1.55 Georgia,serif}
    .plain{max-width:720px;margin:0 auto;padding:24px 16px 60px}
    h1,h2,h3{font-family:Tahoma,Verdana,sans-serif;line-height:1.25;font-weight:bold;margin:1.2em 0 .4em}
    h1{font-size:28px}h2{font-size:22px}h3{font-size:18px}
    ul{list-style:disc;padding-left:1.4em}p{margin:.6em 0}
    .lead{font-size:18px}
    .note{white-space:pre-wrap}
    img{max-width:100%;height:auto;display:block}
    figure{margin:16px 0}
    figcaption{font-size:14px;color:#444}
    a{color:#0645ad;text-decoration:underline}
</style>
