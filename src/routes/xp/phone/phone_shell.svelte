<script>
    // The phone version of the desktop, in the style of Windows Mobile 2003:
    // Today screen, Start menu, Programs grid, and one program at a time filling the screen.
    // Programs are the same ones the desktop runs. WorkSpace opens them, this file only decides what is on top.
    import { mount, onMount, onDestroy } from 'svelte';
    import { pushState } from '$app/navigation';
    import WorkSpace from '../work_space.svelte';
    import { hardDrive, queueProgram, runningPrograms } from '../../../lib/store';
    import { site } from '../../../lib/site';
    import { desktop_folder, my_pictures_id } from '../../../lib/system';

    import { not_on_phone, media_player_7 } from '../../../lib/phone';

    const icon = (name) => `/images/xp/icons/${name}.png`;

    // What is on screen: 'today', 'programs' or the id of a running program. The last one shows.
    let screens = ['today'];
    let known = [];
    let menu = false;
    let recent = [];
    let now = new Date();
    let songs = null;
    let records = null;
    let films_fit = false; // true once Media Player 7 has its phone layout
    let body_w = 0;
    let body_h = 0;

    $: screen = screens[screens.length - 1];
    $: program = $runningPrograms.find((p) => p.options.id == screen);
    $: title = screen == 'today' || menu ? 'Start' : screen == 'programs' ? 'Programs' : program?.options.title || '';

    $: items = Object.values($hardDrive || {});
    // everything on the desktop, plus the two programs that only live in the Start menu
    $: programs = [
        ...($hardDrive?.[desktop_folder]?.children || []).map((id) => $hardDrive[id]).filter((i) => i && !not_on_phone.includes(i.url) && (films_fit || i.url != media_player_7)).map(to_entry),
        { name: 'Photostream', icon: icon('Photostream'), path: './programs/photostream.svelte' },
        { name: 'Picture Viewer', icon: icon('WindowsPictureandFaxViewer'), path: './programs/image_viewer.svelte' }
    ];
    $: links = programs.filter((p) => p.link);
    $: pictures = items.filter((i) => i.parent == my_pictures_id && i.type == 'file').length;
    const my_pictures = { name: 'My Pictures', icon: icon('MyPictures'), path: './programs/my_computer.svelte', fs_item: { id: my_pictures_id } };
    $: by_path = (path) => programs.find((p) => p.path == './programs/' + path + '.svelte');
    $: menu_items = [...links, by_path('music_player'), by_path('steam_plant'), by_path('photostream'), by_path('music_wmp'), my_pictures, by_path('internet_explorer')].filter(Boolean);
    $: rows = [
        { icon: icon('IEHistory'), text: now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }), on: true },
        { icon: icon('MyComputer'), text: site.title, on: true, item: by_path('my_computer') },
        by_path('music_player') && { icon: by_path('music_player').icon, text: songs == null ? 'Music' : count(songs, 'song') + ' in Music', on: songs > 0, item: by_path('music_player') },
        by_path('steam_plant') && { icon: by_path('steam_plant').icon, text: records == null ? 'Steam Plant Archive' : count(records, 'record') + ' in Steam Plant', on: records > 0, item: by_path('steam_plant') },
        { icon: icon('MyPictures'), text: pictures ? count(pictures, 'picture') : 'No pictures', on: false, item: my_pictures },
        ...links.map((l) => ({ icon: l.icon, text: `Tap here to open ${l.name}`, on: false, item: l }))
    ].filter(Boolean);
    $: clock = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, '');

    const count = (n, word) => `${n} ${word}${n == 1 ? '' : 's'}`;

    function to_entry(item) {
        const name = item.basename || item.name;
        if (item.link_url) return { name, icon: item.icon || icon('InternetShortcut'), link: item.link_url };
        if (item.executable) return { name, icon: item.icon || icon('ApplicationWindow'), path: item.url, webapp: item.webapp };
        if (item.type == 'folder') return { name, icon: item.icon || icon('FolderClosed'), path: './programs/my_computer.svelte', fs_item: item };
        return { name, icon: item.icon || icon('Default'), path: './programs/notepad.svelte', fs_item: item };
    }

    function show(next) {
        menu = false;
        if (next == screen) return;
        // coming back to a screen drops whatever was opened after it
        const at = screens.indexOf(next);
        screens = at >= 0 ? screens.slice(0, at + 1) : [...screens, next];
        if (next != 'today') arm_back();
        const p = $runningPrograms.find((p) => p.options.id == next);
        if (p) {
            p.window?.focus?.();
            remember(p);
        }
    }

    function open(entry) {
        menu = false;
        if (entry.link) return void window.open(entry.link, '_blank', 'noopener');
        const running = !entry.fs_item && $runningPrograms.find((p) => p.options.exec_path == entry.path);
        if (running) return show(running.options.id);
        queueProgram.set({ path: entry.path, fs_item: entry.fs_item, webapp: entry.webapp });
    }

    function on_programs_changed(list) {
        const ids = list.map((p) => p.options.id);
        const added = list.find((p) => !known.includes(p.options.id));
        known = ids;
        const left = screens.filter((s) => s == 'today' || s == 'programs' || ids.includes(s));
        if (left.length != screens.length) {
            screens = left;
            const top = list.find((p) => p.options.id == left[left.length - 1]);
            if (top) setTimeout(() => top.window?.focus?.());
        }
        if (added) {
            show(added.options.id);
            remember(added);
        }
    }

    // the strip of icons along the top of the Start menu
    function remember(p) {
        const entry = { icon: p.options.icon, path: p.options.exec_path };
        if (!entry.icon || !entry.path || entry.path.includes('::')) return;
        recent = [entry, ...recent.filter((r) => r.path != entry.path)].slice(0, 5);
    }

    function open_recent(r) {
        const running = $runningPrograms.findLast((p) => p.options.exec_path == r.path);
        if (running) show(running.options.id);
        else open({ path: r.path });
    }

    function close() {
        if (program) program.destroy();
        else show('today');
    }

    // The phone's own Back button steps back one screen instead of leaving the site.
    let armed = false;
    function arm_back() {
        if (armed) return;
        armed = true;
        pushState('', { phone: true });
    }
    function on_popstate() {
        if (!armed) return;
        armed = false;
        if (menu) menu = false;
        else if (screens.length > 1) screens = screens.slice(0, -1);
        const p = $runningPrograms.find((p) => p.options.id == screens[screens.length - 1]);
        p?.window?.focus?.();
        if (screens.length > 1) setTimeout(arm_back);
    }

    async function turn_off() {
        menu = false;
        const Panel = (await import('../shutdown_panel.svelte')).default;
        let panel = mount(Panel, { target: document.querySelector('#desktop'), props: { get_self: () => panel } });
    }

    const unsubscribe = runningPrograms.subscribe(on_programs_changed);

    let timer;
    onMount(async () => {
        timer = setInterval(() => (now = new Date()), 10000);
        try {
            songs = ((await (await fetch('/apps/itunes-player/tracks.js')).text()).match(/"title":/g) || []).length;
        } catch (e) {}
        try {
            films_fit = (await (await fetch('/apps/wmp-player/player.css')).text()).includes('phone-fit');
        } catch (e) {}
        try {
            records = (await (await fetch('/apps/steam-plant/data.json')).json()).records.length;
        } catch (e) {}
    });
    onDestroy(() => {
        clearInterval(timer);
        unsubscribe();
    });
</script>

<svelte:window on:popstate={on_popstate} />

<div class="phone">
    <div class="bar">
        <button class="start" aria-label="Start" aria-expanded={menu} on:click={() => (menu = !menu)}>
            <span class="flag"><img src="/images/xp_logo.png" alt="" /></span>
            <span class="title">{title}</span>
        </button>
        <svg aria-hidden="true" width="22" height="18" viewBox="0 0 22 18" fill="none" stroke="#fff" stroke-width="2.2"><path d="M4 5h16M15 1l5 4-5 4M18 13H2M7 9l-5 4 5 4" /></svg>
        <svg aria-hidden="true" width="24" height="20" viewBox="0 0 24 20"><path d="M1 7h4l6-6v18l-6-6H1z" fill="#fff" /><path d="M15 6l5-4M15 10h6M15 14l5 4" stroke="#fff" stroke-width="2.2" /></svg>
        <span class="clock">{clock}</span>
        {#if screen != 'today' && !menu}
            <button class="close" aria-label="Close" on:click={close}><span><svg width="14" height="14" viewBox="0 0 14 14"><path d="M1.5 1.5l11 11M12.5 1.5l-11 11" stroke="#00319c" stroke-width="3.2" /></svg></span></button>
        {/if}
    </div>

    <div class="body" bind:clientWidth={body_w} bind:clientHeight={body_h}>
        <div class="layer" inert={!program || menu}><WorkSpace phone={true} /></div>

        {#if screen == 'today'}
            <div class="layer wall today">
                {#each rows as row}
                    <button class="row" class:on={row.on} disabled={!row.item} on:click={() => open(row.item)}><img src={row.icon} alt="" /><span>{row.text}</span></button>
                {/each}
            </div>
        {:else if screen == 'programs'}
            <div class="layer grid">
                {#each programs as p}
                    <button on:click={() => open(p)}><img src={p.icon} alt="" />{p.name}</button>
                {/each}
            </div>
        {/if}

        {#if menu}
            <button class="layer shade" aria-label="Close the Start menu" on:click={() => (menu = false)}></button>
            <div class="menu">
                <div class="wall" style:width="{body_w}px" style:height="{body_h}px"></div>
                <div class="scroll">
                    {#if recent.length}
                        <div class="recent">
                            {#each recent as r (r.path)}
                                <button aria-label="Open again" on:click={() => open_recent(r)}><img src={r.icon} alt="" /></button>
                            {/each}
                        </div>
                    {/if}
                    <button class="mi" class:sel={screen == 'today'} on:click={() => show('today')}><img src={icon('Desktop')} alt="" />Today</button>
                    {#each menu_items as p}
                        <button class="mi" class:sel={program && !p.fs_item && program.options.exec_path == p.path} on:click={() => open(p)}><img src={p.icon} alt="" />{p.name}</button>
                    {/each}
                    <hr />
                    <button class="mi" class:sel={screen == 'programs'} on:click={() => show('programs')}><img src={icon('Programs')} alt="" />Programs</button>
                    <hr />
                    <a class="mi" href="/work"><img src={icon('URL')} alt="" />Plain site</a>
                    <button class="mi" on:click={turn_off}><img src={icon('Power')} alt="" />Turn Off</button>
                </div>
            </div>
        {/if}
    </div>

    <div class="bottom" class:green={screen == 'today'}>
        {#if screen != 'programs'}<button on:click={() => show('programs')}>Programs</button>{/if}
        {#if screen != 'today'}<button on:click={() => show('today')}>Today</button>{/if}
    </div>
</div>

<style>
    @font-face { font-family: 'Phone Tahoma'; src: url('/fonts/phone_tahoma.ttf'); font-display: swap; }
    @font-face { font-family: 'Phone Tahoma'; src: url('/fonts/phone_tahoma_bold.ttf'); font-weight: bold; font-display: swap; }

    .phone {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        background: #00319c;
        color: #000;
        font: 18px/1.15 'Phone Tahoma', Tahoma, Verdana, sans-serif;
        overflow: hidden;
        touch-action: manipulation;
        -webkit-tap-highlight-color: transparent;
    }
    button, a { font: inherit; color: inherit; text-align: left; }
    img { object-fit: contain; }

    .bar, .row.on, .menu, .grid, .bottom { font-weight: bold; -webkit-text-stroke: 0.75px currentColor; }
    .bar svg { flex: none; }
    .bar {
        flex: none;
        min-height: 44px;
        padding: env(safe-area-inset-top) max(7px, env(safe-area-inset-right)) 0 env(safe-area-inset-left);
        display: flex;
        align-items: center;
        gap: 8px;
        color: #fff;
        font-size: 19px;
        background: linear-gradient(90deg, #0063ff 11%, #0052de 22%, #00319c 40%);
    }
    .start { flex: 1; min-width: 0; height: 44px; display: flex; align-items: center; }
    .flag { flex: none; position: relative; width: 44px; height: 44px; border-right: 2px solid #fff; background: #0063ff; overflow: hidden; }
    /* only the flag from the wordmark picture the start-up screens already use */
    .flag img { position: absolute; left: -26px; top: 6px; width: 75px; max-width: none; clip-path: inset(0 11.6% 25.2% 38.5%); }
    .title { padding-left: 6px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .close { flex: none; width: 40px; height: 44px; margin-right: -5px; display: grid; place-items: center; }
    .close span { width: 30px; height: 30px; border-radius: 50%; background: #fff; display: grid; place-items: center; }

    .body { flex: 1; min-height: 0; position: relative; overflow: hidden; background: #fff; }
    .layer { position: absolute; inset: 0; }
    .wall {
        background: linear-gradient(#cfeaf8e0, #a5d8f0b0 25%, #4aade040 60%, #fff0 80%), url('/files/wallpapers/Bliss.jpg') 34% 0 / auto 157%;
    }
    @media (orientation: landscape) {
        .wall { background-size: auto, cover; background-position: 0 0, 50% 0; }
    }
    .today { overflow-y: auto; }
    .row {
        width: 100%;
        height: 42px;
        display: flex;
        align-items: center;
        gap: 15px;
        padding: 0 max(6px, env(safe-area-inset-right)) 0 max(6px, env(safe-area-inset-left));
        border-bottom: 2px solid #3184ce;
        color: #173f78;
    }
    .row img { flex: none; width: 28px; height: 28px; }
    .row span { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }

    .grid {
        overflow-y: auto;
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
        grid-auto-rows: 122px;
        padding: 12px env(safe-area-inset-right) 12px env(safe-area-inset-left);
        background: #fff;
        font-size: 17px;
        line-height: 20px;
    }
    .grid button { display: flex; flex-direction: column; align-items: center; text-align: center; }
    .grid img { flex: none; width: 54px; height: 54px; margin-bottom: 6px; }

    .shade { z-index: 1; }
    .menu { position: absolute; z-index: 2; left: 0; top: 0; min-width: 238px; max-height: 100%; display: flex; border: 2px solid #000; overflow: hidden; }
    .menu .wall { position: absolute; left: -2px; top: -2px; }
    .scroll { position: relative; flex: 1; overflow-y: auto; padding-left: env(safe-area-inset-left); }
    .recent { display: flex; border-bottom: 2px solid #000; padding: 0 3px; }
    .recent button { width: 45px; height: 42px; display: grid; place-items: center; }
    .recent img, .mi img { flex: none; width: 28px; height: 28px; }
    .mi { width: 100%; height: 42px; display: flex; align-items: center; gap: 9px; padding: 0 9px 0 7px; white-space: nowrap; }
    .mi.sel, .mi:active { background: #00009c; color: #fff; }
    hr { border: 0; border-top: 2px solid #000; margin: 2px 0; }

    .bottom {
        flex: none;
        min-height: 44px;
        display: flex;
        align-items: stretch;
        padding: 0 env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
        border-top: 2px solid #000;
        background: #decec6;
    }
    .bottom.green { background: #7abc41; }
    .bottom button { height: 42px; padding: 0 7px; }

    button:focus-visible, a:focus-visible { outline: 2px solid #00009c; outline-offset: -2px; }

    /* a program fills the space between the bars, whichever way the phone is held */
    .phone :global(.window) {
        inset: 0 !important;
        width: 100% !important;
        height: 100% !important;
        min-width: 0 !important;
        min-height: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        transition: none !important;
        font-weight: normal;
    }
    .phone :global(.window .titlebar) { display: none; }
    /* bigger words and buttons inside the programs, and no zooming in when a box is tapped on an iPhone */
    .phone :global(.window input[type='text']) { font-size: 16px; }
    .phone :global(.window .text-\[11px\]) { font-size: 14px; }
    .phone :global(.window .text-\[12px\]) { font-size: 14px; }
    .phone :global(.window .fs-item), .phone :global(.window .fs-place) { width: calc(50% - 20px); margin: 8px; }
    .phone :global(.window textarea) { font-size: 15px !important; padding: 8px; }
</style>
