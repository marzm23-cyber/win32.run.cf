/* PLACEHOLDER LIBRARY — edit this file to swap in real hosted audio.
   For each track, set  src: "https://your-host/song.mp3"  and it will play that file.
   Leave src empty and the player makes a short synthesized demo tune instead.
   Album art: set  art: "https://your-host/cover.jpg"  on an album; otherwise art is generated. */
window.PLAYER_LIBRARY = {
  albums: [
    { id: "a1", name: "Placeholder Album One", artist: "Sample Artist", year: 2004, genre: "Electronic", seed: 11 },
    { id: "a2", name: "Placeholder Album Two", artist: "Demo Band",     year: 2003, genre: "Rock",       seed: 42 },
    { id: "a3", name: "Placeholder Album Three", artist: "Test Tones",  year: 2005, genre: "Ambient",    seed: 77 }
  ],
  tracks: [
    { id: "t1",  title: "Sample Song One",    album: "a1", n: 1, plays: 12, rating: 5, src: "" },
    { id: "t2",  title: "Sample Song Two",    album: "a1", n: 2, plays: 8,  rating: 4, src: "" },
    { id: "t3",  title: "Sample Song Three",  album: "a1", n: 3, plays: 3,  rating: 3, src: "" },
    { id: "t4",  title: "Sample Song Four",   album: "a1", n: 4, plays: 0,  rating: 0, src: "" },
    { id: "t5",  title: "Demo Track Alpha",   album: "a2", n: 1, plays: 21, rating: 5, src: "" },
    { id: "t6",  title: "Demo Track Beta",    album: "a2", n: 2, plays: 14, rating: 4, src: "" },
    { id: "t7",  title: "Demo Track Gamma",   album: "a2", n: 3, plays: 6,  rating: 4, src: "" },
    { id: "t8",  title: "Demo Track Delta",   album: "a2", n: 4, plays: 1,  rating: 2, src: "" },
    { id: "t9",  title: "Test Tone Morning",  album: "a3", n: 1, plays: 9,  rating: 3, src: "" },
    { id: "t10", title: "Test Tone Midday",   album: "a3", n: 2, plays: 4,  rating: 3, src: "" },
    { id: "t11", title: "Test Tone Evening",  album: "a3", n: 3, plays: 17, rating: 5, src: "" },
    { id: "t12", title: "Test Tone Night",    album: "a3", n: 4, plays: 2,  rating: 1, src: "" }
  ],
  playlists: [
    { name: "My Top Rated",   rule: "rating>=4" },
    { name: "Recently Played", rule: "plays>=8" },
    { name: "Road Trip",      ids: ["t5", "t1", "t9", "t6", "t11"] },
    { name: "Late Night",     ids: ["t12", "t10", "t3", "t8"] }
  ]
};
