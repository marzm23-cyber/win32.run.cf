
<script>
   import { onMount } from 'svelte';
   import { site } from '$lib/site';

   let page;

   onMount(async () => {
    await load_page('./xp/power_on.svelte');
   })


   async function load_page(url){
    //manually import modules cause Vite hasn't supported dynamically import with variables yet
    if(url == './xp/desktop.svelte'){
        page = (await import('./xp/desktop.svelte')).default;
    }
    else if(url == './xp/power_on.svelte'){
        page = (await import('./xp/power_on.svelte')).default;
    }
    else if(url == './xp/starting.svelte'){
        page = (await import('./xp/starting.svelte')).default;
    }
    else if(url == './xp/shutdown.svelte'){
        page = (await import('./xp/shutdown.svelte')).default;
    }
    else if(url == './xp/blackout.svelte'){
        page = (await import('./xp/blackout.svelte')).default;
    }
   }


</script>

<svelte:head>
    <title>{site.title}</title>
</svelte:head>

<svelte:component this={page}  on:load_page={(e) => load_page(e.detail.url)}>
</svelte:component>
