<script>
    import {onMount, onDestroy, mount } from 'svelte';
    import Wallpaper from "./wallpaper.svelte";
    import {  queueProgram, runningPrograms, selectingItems } from '../../lib/store';
    import _ from 'lodash';
    import short from 'short-uuid';
    import DesktopFolder from './desktop_folder.svelte';
    import * as finder from '../../lib/finder'
    import { blocked_on_phone } from '../../lib/phone';
    

    // on a phone the phone shell draws its own home screen, so only the programs are drawn here
    export let phone = false;

    let node_ref;
    let workSpaceHeight;

    let unsubscribers = [
        queueProgram.subscribe(program => {
            if(program == null){
                return;
            }
            launch(program);
        })
    ]

    

    onMount(() => {
        
    })

    onDestroy(() => {

    })

    async function launch(program){
        let {fs_item, webapp, copying_obj, target_folder_id, path, clip} = program;

        if(phone && blocked_on_phone.includes(path)){
            queueProgram.set(null);
            return;
        }

        if(path == './programs/my_computer.svelte'){
            const Program = (await import('./programs/my_computer.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), fs_item, exec_path: path, get_self: () => program}
            });
            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })

        } else if(path == './programs/internet_explorer.svelte'){
            let url = await get_url(fs_item);
            const Program = (await import('./programs/internet_explorer.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), url, exec_path: path, get_self: () => program}
            });
            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })
        } else if(path == './programs/media_player_classic.svelte'){

            const Program = (await import('./programs/media_player_classic.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), parentNode: node_ref, fs_item, exec_path: path, get_self: () => program}
            });
            if(fs_item) program.options = {...program.options, title: fs_item.name}

            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })
        } else if(path == './programs/minesweeper.svelte'){
            const Program = (await import('./programs/minesweeper.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), parentNode: node_ref, exec_path: path, get_self: () => program}
            });
            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })
        } else if(path == './programs/notepad.svelte'){
            const Program = (await import('./programs/notepad.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), parentNode: node_ref, fs_item, exec_path: path, get_self: () => program}
            });
            
            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })
            
        } else if(path == './programs/webapp.svelte'){
            const Program = (await import('./programs/webapp.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), parentNode: node_ref, webapp, exec_path: path + '::' + webapp.url, get_self: () => program}
            });
            
            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })
        } else if(path == './programs/image_viewer.svelte'){
            const Program = (await import('./programs/image_viewer.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), parentNode: node_ref, fs_item, exec_path: path, get_self: () => program}
            });
            
            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })
        } else if(path == './programs/music_wmp.svelte'){
            // only one WMP7 Music window: a second click brings the open one forward
            let open = $runningPrograms.find(p => p.exec_path == path);
            if(open){
                if(open.window?.minimized) open.window.restore(); else open.window?.focus?.();
                if(clip) open.play_clip?.(clip);
            } else {
                const Program = (await import('./programs/music_wmp.svelte')).default;
                let program = mount(Program, {
                    target: node_ref,
                    props: {id: short.generate(), parentNode: node_ref, exec_path: path, clip, get_self: () => program}
                });
                runningPrograms.update(values => [...values, program]);
            }
        } else if(path == './programs/music_player.svelte'){
            // only one Music window: a second click brings the open one forward
            let open = $runningPrograms.find(p => p.exec_path == path);
            if(open){
                if(open.window?.minimized) open.window.restore(); else open.window?.focus?.();
            } else {
                const Program = (await import('./programs/music_player.svelte')).default;
                let program = mount(Program, {
                    target: node_ref,
                    props: {id: short.generate(), parentNode: node_ref, exec_path: path, get_self: () => program}
                });

                //add to program tray
                runningPrograms.update(values => {
                    return [...values, program];
                })
            }
        } else if(path == './programs/steam_plant.svelte'){
            // only one Steam Plant Archive window: a second click brings the open one forward
            let open = $runningPrograms.find(p => p.exec_path == path);
            if(open){
                if(open.window?.minimized) open.window.restore(); else open.window?.focus?.();
            } else {
                const Program = (await import('./programs/steam_plant.svelte')).default;
                let program = mount(Program, {
                    target: node_ref,
                    props: {id: short.generate(), parentNode: node_ref, exec_path: path, get_self: () => program}
                });

                //add to program tray
                runningPrograms.update(values => {
                    return [...values, program];
                })
            }
        } else if(path == './programs/about.svelte'){
            // only one About window: a second click brings the open one forward
            let open = $runningPrograms.find(p => p.exec_path == path);
            if(open){
                if(open.window?.minimized) open.window.restore(); else open.window?.focus?.();
            } else {
                const Program = (await import('./programs/about.svelte')).default;
                let program = mount(Program, {
                    target: node_ref,
                    props: {id: short.generate(), parentNode: node_ref, exec_path: path, get_self: () => program}
                });
                runningPrograms.update(values => [...values, program]);
            }
        } else if(path == './programs/photostream.svelte'){
            // only one Photostream window: a second click brings the open one forward

            let open = $runningPrograms.find(p => p.exec_path == path);
            if(open){
                if(open.window?.minimized) open.window.restore(); else open.window?.focus?.();
            } else {
                const Program = (await import('./programs/photostream.svelte')).default;

                let program = mount(Program, {
                    target: node_ref,
                    props: {id: short.generate(), parentNode: node_ref, exec_path: path, get_self: () => program}
                });

                //add to program tray
                runningPrograms.update(values => {
                    return [...values, program];
                })

            }
        } else if(path == './programs/lan_party.svelte'){
            // only one LAN Party Archive window: a second click brings the open one forward
            let open = $runningPrograms.find(p => p.exec_path == path);
            if(open){
                if(open.window?.minimized) open.window.restore(); else open.window?.focus?.();
            } else {
                const Program = (await import('./programs/lan_party.svelte')).default;
                let program = mount(Program, {
                    target: node_ref,
                    props: {id: short.generate(), parentNode: node_ref, exec_path: path, get_self: () => program}
                });

                //add to program tray
                runningPrograms.update(values => {
                    return [...values, program];
                })
            }
        } else if(path == './programs/shared_folder.svelte'){
            // only one Shared Folder window: a second click brings the open one forward
            let open = $runningPrograms.find(p => p.exec_path == path);
            if(open){
                if(open.window?.minimized) open.window.restore(); else open.window?.focus?.();
            } else {
                const Program = (await import('./programs/shared_folder.svelte')).default;
                let program = mount(Program, {
                    target: node_ref,
                    props: {id: short.generate(), parentNode: node_ref, exec_path: path, get_self: () => program}
                });
                runningPrograms.update(values => [...values, program]);
            }
        } else if(path == './programs/flash_player.svelte'){
            const Program = (await import('./programs/flash_player.svelte')).default;
            let program = mount(Program, {
                target: node_ref,
                props: {id: short.generate(), parentNode: node_ref, fs_item, exec_path: path, get_self: () => program}
            });
            
            //add to program tray
            runningPrograms.update(values => {
                return [...values, program];
            })
        } 

        queueProgram.set(null);
    }

    async function get_url(item){
        if(item == null) return 'https://wiby.me/';

        if(item.storage_type == 'local'){
            return finder.to_url(item.id);
        } else {
            return item.url;
        }
    }



</script>

<div id="work-space" bind:this={node_ref} bind:clientHeight={workSpaceHeight} class="absolute inset-0 {$queueProgram != null ? 'waiting': ''}">
    {#if !phone}
    <Wallpaper></Wallpaper>
    <DesktopFolder></DesktopFolder>
    {/if}

    
</div>