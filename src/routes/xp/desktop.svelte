<script>
    import TaskBar from "./task_bar.svelte";
    import WorkSpace from "./work_space.svelte";
    import PhoneShell from "./phone/phone_shell.svelte";
    import { is_phone } from "../../lib/phone";
    import ContextMenu from "../../lib/components/xp/ContextMenu.svelte";
    import axios from "axios";
    import { onMount, onDestroy, createEventDispatcher } from "svelte";
    import {
        zIndex,
        hardDrive,
        wallpaper,
        queueCommand,
        crtEffect,
    } from "../../lib/store";
    import Welcome from "./welcome.svelte";
    import * as utils from "../../lib/utils";
    import { mark_visited } from "../../lib/visit";
    let dispatcher = createEventDispatcher();

    let unsubscribers = [
        queueCommand.subscribe((cmd) => {
            if (cmd != null && cmd != "") {
                switch (cmd) {
                    case "shutdown":
                        dispatcher("load_page", {
                            url: "./xp/shutdown.svelte",
                        });
                        queueCommand.set(null);
                        break;
                    case "restart":
                        dispatcher("load_page", {
                            url: "./xp/shutdown.svelte",
                        });
                        break;

                    default:
                        break;
                }
            }
        }),
    ];

    let show_welcome = true;

    onMount(async () => {
        mark_visited();
        //load other pure js lib
        loadjs([
            "/vendor/panzoom-9.4.0/panzoom.min.js"
        ]);
    });

    onDestroy(() => {
        for (let fn of unsubscribers) {
            fn();
        }
    });
</script>

<div id="desktop" class="absolute inset-0 p-0">
    {#if is_phone}
    <PhoneShell />
    {:else}
    <div class="absolute z-0 left-0 right-0 top-0 overflow-hidden" style:bottom="calc(30px + env(safe-area-inset-bottom))">
        <WorkSpace />
    </div>

    <TaskBar />
    {/if}
    <ContextMenu />
</div>

{#if show_welcome}<Welcome on:done={() => show_welcome = false} />{/if}

{#if $crtEffect}
<div class="pointer-events-none fixed inset-0 z-[9999]" style="
    background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.04) 2px, rgba(0,0,0,0.04) 4px);
"></div>
{/if}
