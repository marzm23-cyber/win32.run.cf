<script>
    // Picture Viewer: the page in static/apps/picture-viewer shown inside a desktop window.
    // Opened on a picture file it shows that folder's pictures; opened from the Start menu it shows the site's photo library.
    import Window from '../../../lib/components/xp/Window.svelte';
    import { runningPrograms, hardDrive, wallpaper } from '../../../lib/store';
    import DumbProgress from '../../../lib/components/xp/DumbProgress.svelte';
    import { unmount } from 'svelte';
    import { get } from 'svelte/store';
    import { is_phone } from '../../../lib/phone';

    export let id;
    export let window;
    export let get_self = () => null;
    export let parentNode;
    export let fs_item = null;
    export let exec_path;

    const exts = ['.bmp', '.jpg', '.jpeg', '.png', '.webp'];
    const src = '/apps/picture-viewer/index.html?embed=1' + (location.search.includes('demo=1') ? '&demo=1' : '') + (is_phone ? '&phone=1' : '');
    let iframe;
    let loaded = false;

    let ws = document.querySelector('#work-space');
    let ws_size = { width: ws.offsetWidth, height: ws.offsetHeight };

    export let options = {
        title: fs_item == null ? 'Picture Viewer' : fs_item.name,
        min_width: Math.min(560, ws_size.width - 10),
        min_height: Math.min(420, ws_size.height - 10),
        width: Math.min(820, ws_size.width - 20),
        height: Math.min(640, ws_size.height - 20),
        icon: '/images/xp/icons/WindowsPictureandFaxViewer.png',
        id: id,
        exec_path
    };

    function url_of(item) {
        return item.storage_type == 'remote' ? item.url : null;
    }

    // the pictures sitting in the same folder as the one that was opened
    function folder_pictures() {
        if (!fs_item || !fs_item.parent) return null;
        const hd = get(hardDrive);
        const items = (hd[fs_item.parent]?.children || [])
            .map(cid => hd[cid])
            .filter(el => el && el.type == 'file' && exts.includes(el.ext) && url_of(el));
        const list = items.map(el => ({ id: el.id, title: el.name, src: url_of(el), set: hd[fs_item.parent].name || '', alt: el.alt || '' }));
        const start = Math.max(0, items.findIndex(el => el.id == fs_item.id));
        return { list, start };
    }

    function send_list() {
        const f = folder_pictures();
        if (f && f.list.length) iframe.contentWindow.postMessage({ type: 'picture:list', photos: f.list, start: f.start }, location.origin);
    }

    function on_message(e) {
        if (!iframe || e.source !== iframe.contentWindow || e.origin !== location.origin) return;
        const d = e.data || {};
        if (d.type == 'picture:ready') send_list();
        else if (d.type == 'picture:title') window?.update_title?.(d.title);
        else if (d.type == 'picture:wallpaper' && d.src) {
            // a desktop background is a file in the fake drive, so add one that points at this picture
            const new_id = 'pv-' + Date.now();
            hardDrive.update(hd => ({ ...hd, [new_id]: { id: new_id, type: 'file', name: d.name || 'Picture', storage_type: 'remote', url: d.src, ext: '.jpg', children: [] } }));
            wallpaper.set(new_id);
        }
    }

    function on_load() { loaded = true; }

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
            title="Picture Viewer"
            class="w-full h-full {!loaded ? 'invisible' : ''}"
            bind:this={iframe} {src} frameborder="0"
            on:load={on_load}>
        </iframe>
    </div>
</Window>

<svelte:options accessors={true}></svelte:options>

<svelte:window on:message={on_message} />
