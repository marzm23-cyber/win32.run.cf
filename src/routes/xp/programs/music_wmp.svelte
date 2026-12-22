<script>
    // Music: the Windows Media Player 7 style player from static/apps/wmp-player (an extra option beside the iTunes-style Music), shown inside a desktop window.
    // The player is a self-contained page; this file only gives it a window and passes the system volume in.
    import Window from '../../../lib/components/xp/Window.svelte';
    import { runningPrograms, systemVolume, zIndex } from '../../../lib/store';
    import DumbProgress from '../../../lib/components/xp/DumbProgress.svelte';
    import { unmount } from 'svelte';

    export let id;
    export let window;
    export let get_self = () => null;
    export let parentNode;
    export let exec_path;
    // a clip handed over by another program (the LAN Party Archive): { title, by, src }
    export let clip = null;

    const src = '/apps/wmp-player/index.html' + (clip ? '?clip=' + encodeURIComponent(JSON.stringify(clip)) : '');
    let iframe;
    let loaded = false;

    let ws = document.querySelector('#work-space');
    let ws_size = { width: ws.offsetWidth, height: ws.offsetHeight };

    export let options = {
        title: 'Media Player 7',
        min_width: Math.min(660, ws_size.width - 10),
        min_height: Math.min(360, ws_size.height - 10),
        width: Math.min(940, ws_size.width - 20),
        height: Math.min(600, ws_size.height - 20),
        icon: '/images/xp/icons/MusicPlayer.png',
        id: id,
        exec_path
    };

    function send_volume(v) {
        if (iframe && loaded) iframe.contentWindow.postMessage({ type: 'music:system-volume', value: v }, location.origin);
    }
    $: send_volume($systemVolume);

    // File > Exit inside the player asks this window to close
    function on_message(e) {
        if (iframe && e.source === iframe.contentWindow && e.origin === location.origin && e.data?.type === 'music:close') destroy();
    }

    function on_load() {
        loaded = true;
        send_volume($systemVolume);
    }

    function on_window_focused() {
        setTimeout(() => { if (iframe) iframe.contentWindow.focus(); }, 100);
    }

    // a second clip while the player is already open
    export function play_clip(c) {
        if (iframe && loaded) iframe.contentWindow.postMessage({ type: 'wmp:clip', clip: c }, location.origin);
    }

    export async function destroy() {
        // removing the frame stops the music
        runningPrograms.update(programs => programs.filter(p => p != get_self()));
        unmount(get_self());
    }
</script>

<Window options={options} bind:this={window} on_click_close={destroy} on_focused={on_window_focused}>
    <div slot="content" class="absolute inset-0.5 top-0 flex flex-col" style="background:#cfcfcf">
        {#if !loaded}
        <div class="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2">
            <DumbProgress style="width:150px;height:15px;"></DumbProgress>
        </div>
        {/if}
        <iframe
            title="Media Player 7"
            class="w-full h-full {!loaded ? 'invisible' : ''} {window?.z_index == $zIndex ? 'pointer-events-auto' : 'pointer-events-none'}"
            bind:this={iframe} {src} frameborder="0" allow="autoplay; fullscreen"
            on:load={on_load}>
        </iframe>
    </div>
</Window>

<svelte:window on:message={on_message}></svelte:window>
<svelte:options accessors={true}></svelte:options>
