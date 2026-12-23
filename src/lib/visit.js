// Remembers, in the visitor's own browser, that they have been here before.
// First visit: the full power-on ritual. Later visits: a click or key press skips the waiting parts.
const KEY = 'xp_seen_before';

export function is_returning_visitor() {
    try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
}

export function mark_visited() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
}
