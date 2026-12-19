// Loads the Flash emulator (Ruffle) only when it is first needed, from our own server.
let loading = null;

export function load_ruffle() {
    if (typeof window !== 'undefined' && window.RufflePlayer?.newest) return Promise.resolve(window.RufflePlayer);
    if (loading) return loading;
    window.RufflePlayer = window.RufflePlayer || {};
    window.RufflePlayer.config = { publicPath: '/ruffle/', autoplay: 'auto', unmuteOverlay: 'hidden', ...(window.RufflePlayer.config || {}) };
    loading = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = '/ruffle/ruffle.js';
        s.onload = () => resolve(window.RufflePlayer);
        s.onerror = () => { loading = null; reject(new Error('Could not load the Flash player')); };
        document.head.appendChild(s);
    });
    return loading;
}
