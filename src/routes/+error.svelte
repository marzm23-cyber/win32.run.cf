<script>
    import { page } from '$app/stores';
    import { onMount } from 'svelte';
    import TitleBar from '$lib/components/xp/TitleBar.svelte';
    import Button from '$lib/components/xp/Button.svelte';
    import { load_library, wallpaper_photos } from '$lib/library';

    // Shown instead of a blank screen when an address doesn't exist (or something fails to load).
    // The desktop wallpaper stays behind it, with one XP error window and one way back.
    let wallpaper = '/files/wallpapers/Bliss.jpg';

    onMount(async () => {
        let photo = wallpaper_photos(await load_library())[0];
        if(photo) wallpaper = photo.url;
    });

    $: missing = $page.status == 404;
    $: segments = decodeURIComponent($page.url.pathname).split('/').filter(Boolean);
    $: asked_for = (segments[segments.length - 1] || $page.url.pathname).slice(0, 60);

    const go_home = () => { window.location.href = '/'; };
    const on_key = (e) => { if(e.key == 'Enter' || e.key == 'Escape') go_home(); };
</script>

<svelte:head>
    <title>{missing ? 'Page not found' : 'Something went wrong'}</title>
    <meta name="robots" content="noindex" />
</svelte:head>
<svelte:window on:keydown={on_key} />

<div class="absolute inset-0 overflow-hidden bg-black bg-cover bg-center" style:background-image="url({wallpaper})">
    <div class="absolute left-0 right-0 bottom-0 h-[30px] bg-[linear-gradient(180deg,#245edb,#3f8cf3_9%,#245edb_18%,#245edb_92%,#1941a5)]"></div>

    <div class="absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(440px,94vw)] flex flex-col shadow-2xl" role="alertdialog" aria-labelledby="err-title">
        <TitleBar options={{title: missing ? asked_for : 'Error', maximize_btn: false, minimize_btn: false}} on_click_close={go_home} />
        <div class="bg-xp-yellow border-2 border-t-0 border-blue-600 p-3 text-[11px] text-black">
            <div class="flex flex-row">
                <img src="/images/xp/icons/WrongAddress.png" alt="" width="48" height="48" class="shrink-0 mr-4 self-start" />
                <div id="err-title" class="min-w-0">
                    {#if missing}
                        <p>Cannot find <b class="break-all">{asked_for}</b> on this computer.</p>
                        <p class="mt-3">The page may have moved, or the address has a typo. Everything else is still on the desktop.</p>
                    {:else}
                        <p>Something went wrong while opening this page.</p>
                        <p class="mt-3">Go back to the desktop and try again.</p>
                    {/if}
                </div>
            </div>
            <div class="flex flex-row justify-end mt-4">
                <Button title="Back to the desktop" on_click={go_home} focus={true} style="min-width:130px" />
            </div>
        </div>
    </div>
</div>
