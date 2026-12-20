<script>
    // Steam Plant Archive: the archive browser from static/apps/steam-plant, shown inside a desktop window.
    // The archive is a self-contained page; this file only gives it a window.
    import Window from '../../../lib/components/xp/Window.svelte';
    import { runningPrograms, zIndex } from '../../../lib/store';
    import DumbProgress from '../../../lib/components/xp/DumbProgress.svelte';
    import { unmount } from 'svelte';

    export let id;
    export let window;
    export let get_self = () => null;
    export let parentNode;
    export let exec_path;

    const src = '/apps/steam-plant/index.html?embed=1';
    let iframe;
    let loaded = false;

    let ws = document.querySelector('#work-space');
    let ws_size = { width: ws.offsetWidth, height: ws.offsetHeight };

    export let options = {
        title: 'Steam Plant Archive',
        min_width: Math.min(620, ws_size.width - 10),
        min_height: Math.min(360, ws_size.height - 10),
        width: Math.min(860, ws_size.width - 20),
        height: Math.min(600, ws_size.height - 20),
        icon: '/images/xp/icons/SteamPlant.png',
        id: id,
        exec_path
    };

    function on_load() {
        loaded = true;
    }

    function on_window_focused() {
        setTimeout(() => { if (iframe) iframe.contentWindow.focus(); }, 100);
    }

    export async function destroy() {
        runningPrograms.update(programs => programs.filter(p => p != get_self()));
        unmount(get_self());
    }
</script>

<Window options={options} bind:this={window} on_click_close={destroy} on_focused={on_window_focused}>
    <div slot="content" class="absolute inset-0.5 top-0 flex flex-col" style="background:#ece9d8">
        {#if !loaded}
        <div class="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2">
            <DumbProgress style="width:150px;height:15px;"></DumbProgress>
        </div>
        {/if}
        <iframe
            title="Steam Plant Archive"
            class="w-full h-full {!loaded ? 'invisible' : ''} {window?.z_index == $zIndex ? 'pointer-events-auto' : 'pointer-events-none'}"
            bind:this={iframe} {src} frameborder="0"
            on:load={on_load}>
        </iframe>
    </div>
</Window>

<svelte:options accessors={true}></svelte:options>
