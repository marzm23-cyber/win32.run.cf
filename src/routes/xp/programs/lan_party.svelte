<script>
    // LAN Party Archive: the server browser from static/apps/lan-party, shown inside a desktop window.
    // The page is self-contained; this file gives it a window and opens its video clips in Media Player 7.
    import Window from '../../../lib/components/xp/Window.svelte';
    import { queueProgram, runningPrograms, zIndex } from '../../../lib/store';
    import DumbProgress from '../../../lib/components/xp/DumbProgress.svelte';
    import { unmount } from 'svelte';

    export let id;
    export let window;
    export let get_self = () => null;
    export let parentNode;
    export let exec_path;

    const src = '/apps/lan-party/index.html?embed=1';
    let iframe;
    let loaded = false;

    let ws = document.querySelector('#work-space');
    let ws_size = { width: ws.offsetWidth, height: ws.offsetHeight };

    export let options = {
        title: 'LAN Party Archive',
        min_width: Math.min(620, ws_size.width - 10),
        min_height: Math.min(360, ws_size.height - 10),
        width: Math.min(860, ws_size.width - 20),
        height: Math.min(600, ws_size.height - 20),
        icon: '/images/xp/icons/LanPartyArchive.png',
        id: id,
        exec_path
    };

    // The page asks for a clip to be played in Media Player 7
    function on_message(e) {
        if (iframe && e.source === iframe.contentWindow && e.origin === location.origin && e.data?.type === 'lan:play') {
            const c = e.data.clip;
            if (c && typeof c.src == 'string' && /^https:\/\//i.test(c.src)) {
                queueProgram.set({ path: './programs/music_wmp.svelte', clip: { title: String(c.title || ''), by: String(c.by || ''), src: c.src } });
            }
        }
    }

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

<svelte:window on:message={on_message}></svelte:window>

<Window options={options} bind:this={window} on_click_close={destroy} on_focused={on_window_focused}>
    <div slot="content" class="absolute inset-0.5 top-0 flex flex-col" style="background:#ece9d8">
        {#if !loaded}
        <div class="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2">
            <DumbProgress style="width:150px;height:15px;"></DumbProgress>
        </div>
        {/if}
        <iframe
            title="LAN Party Archive"
            class="w-full h-full {!loaded ? 'invisible' : ''} {window?.z_index == $zIndex ? 'pointer-events-auto' : 'pointer-events-none'}"
            bind:this={iframe} {src} frameborder="0"
            on:load={on_load}>
        </iframe>
    </div>
</Window>

<svelte:options accessors={true}></svelte:options>
