<svelte:options accessors={true} />

<script>
    import { unmount } from "svelte";
    import Window from "../../../lib/components/xp/Window.svelte";
    import { runningPrograms } from "../../../lib/store";
    import Menu from "../../../lib/components/xp/Menu.svelte";
    import * as fs from "../../../lib/fs";
    import DumbProgress from "../../../lib/components/xp/DumbProgress.svelte";
    import { is_phone } from "../../../lib/phone";

    // Read-only Notepad: shows a text file in the XP Notepad frame. No editing, no saving.
    export let id;
    export let window;
    export let get_self = () => null;
    export let parentNode;
    export let fs_item;
    export let exec_path;

    let default_title = "Notepad";
    let text = "";
    let loaded = false;
    let wrap = true;
    let textarea;

    $: if (window) {
        window.update_title(fs_item ? fs_item.name : "Untitled - " + default_title);
    }

    export let options = {
        title: default_title,
        min_width: 300,
        min_height: 200,
        width: 600,
        height: 500,
        icon: "/images/xp/icons/Notepad.png",
        id: id,
        exec_path,
    };

    $: menu = [
        {
            name: "File",
            items: [[{ name: "Exit", action: destroy }]],
        },
        {
            name: "Edit",
            items: [[{ name: "Select All", action: () => textarea && textarea.select() }]],
        },
        {
            name: "Format",
            items: [[{ name: wrap ? "\u2713 Word Wrap" : "Word Wrap", action: () => (wrap = !wrap) }]],
        },
    ];

    async function load() {
        if (fs_item) {
            try {
                let file = await fs.get_file(fs_item.id);
                text = await file.text();
            } catch (e) {
                text = "";
            }
        }
        loaded = true;
    }
    load();

    export async function destroy() {
        runningPrograms.update((programs) => programs.filter((p) => p != get_self()));
        unmount(get_self());
    }
</script>

<Window {options} bind:this={window} on_click_close={destroy}>
    <div slot="content" class="absolute inset-1 top-0 flex flex-col bg-xp-yellow">
        {#if !is_phone}<Menu {menu} />{/if}
        <div class="absolute inset-0 {is_phone ? '' : 'top-[25px]'} overflow-hidden bg-white">
            {#if !loaded}
                <div class="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 p-2">
                    <DumbProgress style="width:150px;height:15px;" />
                </div>
            {:else}
                <textarea
                    aria-label="Text"
                    bind:this={textarea}
                    readonly
                    spellcheck="false"
                    value={text}
                    class="w-full h-full resize-none outline-none border-0 p-1 bg-white text-black"
                    style="font-family: 'Lucida Console', 'Courier New', monospace; font-size: 13px; white-space: {wrap ? 'pre-wrap' : 'pre'}; overflow: auto;"
                ></textarea>
            {/if}
        </div>
    </div>
</Window>
