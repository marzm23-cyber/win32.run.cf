<script>
    import Window from '../../../lib/components/xp/Window.svelte';
    import { runningPrograms,systemVolume, zIndex, hardDrive, queueProgram } from '../../../lib/store'
    import * as utils from '../../../lib/utils';
    import * as fs from '../../../lib/fs';
    import short from 'short-uuid';
    import * as finder from '../../../lib/finder'
    import DumbProgress from '../../../lib/components/xp/DumbProgress.svelte';
    import {onMount, unmount, mount} from 'svelte';
    

    export let id;
    export let window;
    export let get_self = () => null;
    export let parentNode;
    export let webapp;
    let webapp_url;
    export let exec_path;

    let iframe;
    let iframe_loaded = false;
    let background = webapp?.background || '#ffffff';

    onMount(async () => {
        webapp_url = transform(webapp.url)
    })

    export async function destroy(){
        runningPrograms.update(programs => programs.filter(p => p != get_self()));
        unmount(get_self());
    }

    let ws_size = {width: document.querySelector('#work-space').offsetWidth, height: document.querySelector('#work-space').offsetHeight};

    export let options = {
        title: webapp.name,
        min_width: 500,
        min_height: 400,
        width: Math.min(ws_size.width - 20, (ws_size.height - 20)*1.6),
        height: Math.min(ws_size.height - 20),
        icon: webapp.icon,
        id: id,
        exec_path
    };


    async function setup_webapp(){
        iframe_loaded = true;
    }

    function on_window_focused(){
        setTimeout(() => {
            if(iframe){
                iframe.contentWindow.focus();
            }
        }, 500)
    }

    // Read-only site: the file bridge (open / save from inside the framed app) is removed.
    async function on_message({data}){
        return;
    }

    function transform(url){
        url = new URL(url);
        url.searchParams.set('program_id', id);
        url.searchParams.set('parent_origin', utils.browser_window().location.origin);
        return url.href;
    }
    async function send_message(data){
        iframe.contentWindow.postMessage(data, (new URL(webapp_url)).origin);
    }

</script>



<Window options={options} bind:this={window} on_click_close={destroy} on_focused={on_window_focused}>
    <div slot="content" class="absolute inset-0.5 top-0 flex flex-col bg-slate-800">

        <div class="absolute inset-0 overflow-auto bg-slate-100 font-sans" style:background-color="{background}">

            {#if !iframe_loaded}
            <div class="absolute top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2 text-slate-500 text-sm p-2 rounded font-mono">
                <DumbProgress style="width:150px;height:15px;"></DumbProgress>
            </div>
            {/if}

            <!-- svelte-ignore a11y-missing-attribute -->
            <iframe 
                class="w-full h-full {!iframe_loaded ? 'hidden' : ''} {window?.z_index == $zIndex ? 'pointer-events-auto' : 'pointer-events-none'}" 
                bind:this={iframe} src={webapp_url} 
                allow="gamepad *;" frameborder="0" allowfullscreen
                style:background-color="{background}"
                on:load={setup_webapp}>
            </iframe>
        </div>

    </div>
    
</Window>

<svelte:window on:message={on_message}></svelte:window>
<svelte:options accessors={true}></svelte:options>