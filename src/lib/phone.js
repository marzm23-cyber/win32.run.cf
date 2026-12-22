// Is this visit from a phone? Phones get the Windows Mobile 2003 style version (src/routes/xp/phone).
// ?phone=1 shows the phone version anywhere, ?desktop=1 shows the computer version anywhere.
function detect() {
    if (typeof window === 'undefined') return false;
    const q = new URLSearchParams(window.location.search);
    if (q.get('desktop') === '1') return false;
    if (q.get('phone') === '1') return true;
    // finger input and a small screen, held either way
    return window.matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 500px) and (orientation: landscape)').matches;
}

export const is_phone = detect();

// These stay on the computer version: they need a right-click, a file to open, or a bigger screen.
export const not_on_phone = [
    './programs/minesweeper.svelte',
    './programs/flash_player.svelte',
    './programs/media_player_classic.svelte'
];
// Media Player 7 joins the phone once its phone layout is in (the film player's player.css says phone-fit)
export const media_player_7 = './programs/music_wmp.svelte';
// never opened on a phone, not even from a file
export const blocked_on_phone = ['./programs/minesweeper.svelte', './programs/flash_player.svelte'];
// files and shortcuts a phone does not list
export const hidden_on_phone = (item) => is_phone && item != null && (item.ext == '.swf' || not_on_phone.includes(item.url) || item.url == media_player_7);
