<script>
    import { createEventDispatcher } from 'svelte';
    let dispatcher = createEventDispatcher();
    let pressed = false;

    // Browsers only allow sound after a click or key press, so the first screen
    // is a "power on" button. Pressing it starts the loading screen and the startup sound.
    function power_on(){
        if(pressed) return;
        pressed = true;
        dispatcher('load_page', {url: './xp/starting.svelte'});
    }
    function on_key(e){
        if(e.key == 'Enter' || e.key == ' ') power_on();
    }
</script>

<div class="absolute inset-0 bg-black flex flex-col items-center justify-center select-none cursor-pointer"
    on:click={power_on} on:touchend|preventDefault={power_on}>
    <div class="w-16 h-16 rounded-full border-2 border-slate-400 flex items-center justify-center hover:border-white hover:bg-slate-900 transition-colors">
        <div class="w-9 h-9 bg-[url(/images/xp/icons/Power.png)] bg-contain bg-center bg-no-repeat"></div>
    </div>
    <p class="mt-4 text-slate-400 text-[13px] font-mono">Press to turn on</p>
</div>

<svelte:window on:keydown={on_key} />
