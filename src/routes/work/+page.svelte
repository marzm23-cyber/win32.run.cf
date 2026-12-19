<script>
    import { site, folders, desktop_links } from '$lib/site';
    const title = `Work | ${site.title}`;
    const url = site.url + '/work';
</script>

<svelte:head>
    <title>{title}</title>
    <meta name="description" content={site.description} />
    <link rel="canonical" href={url} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={site.description} />
    <meta property="og:url" content={url} />
    <meta property="og:type" content="website" />
    {#if site.share_image}<meta property="og:image" content={site.url + '/' + site.share_image} />{/if}
    <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

<div class="page"><main class="plain">
    <p><a href="/">Open the desktop</a>{#if site.portfolio_url} · <a href={site.portfolio_url}>Portfolio</a>{/if}</p>
    <h1>{site.title}</h1>
    {#if site.description}<p class="lead">{site.description}</p>{/if}
    <h2>Projects</h2>
    <ul>
        {#each folders as f}
            <li><a href="/work/{f.slug}">{f.folder}</a>{#if f.summary}: {f.summary}{/if}</li>
        {/each}
    </ul>
    {#if desktop_links.length}
        <h2>Elsewhere</h2>
        <ul>
            {#each desktop_links as l}<li><a href={l.url}>{l.link}</a></li>{/each}
        </ul>
    {/if}
</main></div>

<style>
    .page{position:absolute;inset:0;overflow-y:auto;background:#fff;color:#111;font:16px/1.55 Georgia,serif}
    .plain{max-width:720px;margin:0 auto;padding:24px 16px 60px}
    h1,h2,h3{font-family:Tahoma,Verdana,sans-serif;line-height:1.25;font-weight:bold;margin:1.2em 0 .4em}
    h1{font-size:28px}h2{font-size:22px}h3{font-size:18px}
    ul{list-style:disc;padding-left:1.4em}p{margin:.6em 0}
    .lead{font-size:18px}
    a{color:#0645ad;text-decoration:underline}
</style>
