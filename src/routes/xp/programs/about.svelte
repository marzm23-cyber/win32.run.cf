<svelte:options accessors={true} />

<script>
    import { unmount } from "svelte";
    import Window from "../../../lib/components/xp/Window.svelte";
    import Button from "../../../lib/components/xp/Button.svelte";
    import Tab from "../../../lib/components/xp/Tab.svelte";
    import { runningPrograms } from "../../../lib/store";
    import { load_library, word, profile_photo } from "../../../lib/library";

    // About page, styled as the XP "System Properties" window. Everything on it comes from the site library:
    // About line "name", the other About lines (key = label), and the photo ticked "Profile picture".
    // A line that isn't filled in is not shown.
    export let id;
    export let window;
    export let get_self = () => null;
    export let parentNode;
    export let exec_path;

    export let options = {
        title: "System Properties",
        min_width: 340,
        min_height: 300,
        width: 430,
        height: 520,
        resizable: false,
        icon: "/images/xp/icons/explorerproperties.png",
        id: id,
        exec_path,
    };

    let tabs = ["General"];
    let selected = "General";
    let name = "";
    let photo = null;
    let rows = [];
    let registered = "";
    let loaded = false;

    const label_of = (key) => {
        let k = (key || "").trim();
        return k ? k.charAt(0).toUpperCase() + k.slice(1) : "";
    };

    async function load() {
        let lib = await load_library();
        if (lib) {
            name = word(lib, "About", "name")?.text || "";
            photo = profile_photo(lib) || null;
            rows = (lib.words.About || [])
                .filter((w) => (w.key || "").toLowerCase() != "name" && (w.text || w.link))
                .map((w) => ({ label: label_of(w.key), text: w.text || w.link, link: w.link || "" }));
        }
        loaded = true;
    }
    load();

    const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

    // Prints one page: the photo, the lines and the visitor's name. Uses a hidden frame so pop-up blockers don't get in the way.
    function print_report() {
        let html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(name || "About")}</title>
<style>
 body{font-family:Georgia,'Times New Roman',serif;margin:0;padding:0.6in;color:#000}
 h1{font-size:28pt;margin:0 0 0.2in}
 img{max-width:100%;max-height:5.5in;display:block;margin:0 0 0.25in}
 dt{font:bold 10pt Arial,sans-serif;text-transform:uppercase;letter-spacing:.05em;margin-top:0.15in}
 dd{margin:2pt 0 0;font-size:13pt}
 .reg{margin-top:0.4in;border-top:1px solid #000;padding-top:0.1in;font:11pt Arial,sans-serif}
</style></head><body>
${name ? `<h1>${esc(name)}</h1>` : ""}
${photo ? `<img src="${esc(new URL(photo.url, location.href).href)}" alt="${esc(photo.alt || "")}">` : ""}
<dl>${rows.map((r) => `<dt>${esc(r.label)}</dt><dd>${esc(r.text)}${r.link && r.link != r.text ? ` (${esc(r.link)})` : ""}</dd>`).join("")}</dl>
${registered.trim() ? `<div class="reg">Registered to: ${esc(registered.trim())}</div>` : ""}
</body></html>`;
        let frame = document.createElement("iframe");
        frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
        frame.srcdoc = html;
        frame.onload = () => {
            let img = frame.contentDocument.querySelector("img");
            let go = () => {
                frame.contentWindow.focus();
                frame.contentWindow.print();
                setTimeout(() => frame.remove(), 60000);
            };
            if (img && !img.complete) { img.onload = go; img.onerror = go; } else go();
        };
        document.body.appendChild(frame);
    }

    export async function destroy() {
        runningPrograms.update((programs) => programs.filter((p) => p != get_self()));
        unmount(get_self());
    }
</script>

<Window {options} bind:this={window} on_click_close={destroy}>
    <div slot="content" class="absolute inset-1 top-0 flex flex-col bg-xp-yellow p-2 text-[11px] text-black">
        <Tab items={tabs} bind:selected style="margin-left:0;" />
        <div class="grow min-h-0 border border-[#919b9c] bg-[#fcfcfe] p-3 overflow-auto -mt-px">
            {#if loaded}
                <div class="flex flex-col sm:flex-row gap-3">
                    {#if photo}
                        <div class="sm:w-[45%] shrink-0">
                            <img src={photo.url} alt={photo.alt || ""} class="w-full border border-slate-500 object-cover" />
                            {#if photo.caption}<p class="mt-1 text-[10px] text-slate-600 leading-tight">{photo.caption}</p>{/if}
                        </div>
                    {/if}
                    <div class="grow min-w-0">
                        {#if name}<div class="font-bold text-[13px] mb-2 break-words">{name}</div>{/if}
                        {#each rows as r}
                            <div class="mb-2">
                                <div class="font-bold">{r.label}:</div>
                                <div class="ml-3 break-words">
                                    {#if r.link}<a href={r.link} target="_blank" rel="noopener" class="text-blue-700 underline">{r.text}</a>{:else}{r.text}{/if}
                                </div>
                            </div>
                        {/each}
                        <div class="mt-3">
                            <label for="about-registered" class="font-bold">Registered to:</label>
                            <input id="about-registered" type="text" bind:value={registered} placeholder="type your name" maxlength="60"
                                class="block mt-1 w-full max-w-[220px] border border-[#7f9db9] px-1 py-0.5 bg-white text-[11px]" />
                        </div>
                    </div>
                </div>
            {/if}
        </div>
        <div class="shrink-0 flex flex-row items-center justify-between pt-2">
            <p class="text-slate-700 leading-tight mr-2">Prints one page with this photo, the list and your name.</p>
            <Button title="Print report" on_click={print_report} style="margin-right:6px;" />
        </div>
        <div class="shrink-0 flex flex-row justify-end pt-2">
            <Button title="OK" on_click={destroy} style="margin-right:6px;" />
            <Button title="Cancel" on_click={destroy} />
        </div>
    </div>
</Window>
