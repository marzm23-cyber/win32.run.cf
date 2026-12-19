/* PLACEHOLDER LIBRARY — edit this file to swap in real hosted audio.
   For each track, set  src: "https://your-host/song.mp3"  and it will play that file.
   Leave src empty and the player makes a short synthesized demo tune instead.
   Album art: set  art: "https://your-host/cover.jpg"  on an album; otherwise art is generated.
   Every name below is made up filler. */
window.PLAYER_LIBRARY = {
  albums: [
    { id: "a1", name: "Placeholder Album One", artist: "Sample Artist", year: 2004, genre: "Electronic", seed: 11 },
    { id: "a2", name: "Placeholder Album Two", artist: "Demo Band", year: 2003, genre: "Rock", seed: 42 },
    { id: "a3", name: "Placeholder Album Three", artist: "Test Tones", year: 2005, genre: "Ambient", seed: 77 },
    { id: "a4", name: "Placeholder Album Four", artist: "Example Quartet", year: 2001, genre: "Jazz", seed: 23 },
    { id: "a5", name: "Placeholder Album Five", artist: "Mock Orchestra", year: 1999, genre: "Classical", seed: 58 },
    { id: "a6", name: "Placeholder Album Six", artist: "The Fillers", year: 2002, genre: "Pop", seed: 91 },
    { id: "a7", name: "Placeholder Album Seven", artist: "Lorem Ipsum", year: 2005, genre: "Hip Hop", seed: 64 },
    { id: "a8", name: "Placeholder Album Eight", artist: "Dummy Data", year: 2000, genre: "Folk", seed: 35 }
  ],
  tracks: [
    { id: "t1", title: "Sample Song One", album: "a1", n: 1, plays: 14, rating: 4, src: "" },
    { id: "t2", title: "Sample Song Two", album: "a1", n: 2, plays: 21, rating: 4, src: "" },
    { id: "t3", title: "Sample Song Three", album: "a1", n: 3, plays: 21, rating: 0, src: "" },
    { id: "t4", title: "Sample Song Four", album: "a1", n: 4, plays: 9, rating: 3, src: "" },
    { id: "t5", title: "Sample Song Five", album: "a1", n: 5, plays: 17, rating: 0, src: "" },
    { id: "t6", title: "Demo Track Alpha", album: "a2", n: 1, plays: 2, rating: 2, src: "" },
    { id: "t7", title: "Demo Track Beta", album: "a2", n: 2, plays: 6, rating: 5, src: "" },
    { id: "t8", title: "Demo Track Gamma", album: "a2", n: 3, plays: 3, rating: 5, src: "" },
    { id: "t9", title: "Demo Track Delta", album: "a2", n: 4, plays: 12, rating: 2, src: "" },
    { id: "t10", title: "Demo Track Epsilon", album: "a2", n: 5, plays: 14, rating: 3, src: "" },
    { id: "t11", title: "Test Tone Morning", album: "a3", n: 1, plays: 0, rating: 3, src: "" },
    { id: "t12", title: "Test Tone Midday", album: "a3", n: 2, plays: 8, rating: 4, src: "" },
    { id: "t13", title: "Test Tone Evening", album: "a3", n: 3, plays: 2, rating: 5, src: "" },
    { id: "t14", title: "Test Tone Night", album: "a3", n: 4, plays: 2, rating: 2, src: "" },
    { id: "t15", title: "Example in Blue", album: "a4", n: 1, plays: 2, rating: 5, src: "" },
    { id: "t16", title: "Example in Green", album: "a4", n: 2, plays: 2, rating: 3, src: "" },
    { id: "t17", title: "Example Waltz", album: "a4", n: 3, plays: 0, rating: 0, src: "" },
    { id: "t18", title: "Example After Hours", album: "a4", n: 4, plays: 3, rating: 3, src: "" },
    { id: "t19", title: "Example Reprise", album: "a4", n: 5, plays: 2, rating: 3, src: "" },
    { id: "t20", title: "Mock Overture", album: "a5", n: 1, plays: 4, rating: 4, src: "" },
    { id: "t21", title: "Mock Adagio", album: "a5", n: 2, plays: 3, rating: 3, src: "" },
    { id: "t22", title: "Mock Scherzo", album: "a5", n: 3, plays: 2, rating: 3, src: "" },
    { id: "t23", title: "Mock Finale", album: "a5", n: 4, plays: 8, rating: 4, src: "" },
    { id: "t24", title: "Filler One", album: "a6", n: 1, plays: 0, rating: 4, src: "" },
    { id: "t25", title: "Filler Two", album: "a6", n: 2, plays: 8, rating: 3, src: "" },
    { id: "t26", title: "Filler Three", album: "a6", n: 3, plays: 2, rating: 4, src: "" },
    { id: "t27", title: "Filler Four", album: "a6", n: 4, plays: 1, rating: 4, src: "" },
    { id: "t28", title: "Filler Five", album: "a6", n: 5, plays: 4, rating: 0, src: "" },
    { id: "t29", title: "Filler Six", album: "a6", n: 6, plays: 14, rating: 4, src: "" },
    { id: "t30", title: "Lorem", album: "a7", n: 1, plays: 1, rating: 4, src: "" },
    { id: "t31", title: "Ipsum", album: "a7", n: 2, plays: 6, rating: 4, src: "" },
    { id: "t32", title: "Dolor", album: "a7", n: 3, plays: 9, rating: 4, src: "" },
    { id: "t33", title: "Sit Amet", album: "a7", n: 4, plays: 2, rating: 5, src: "" },
    { id: "t34", title: "Consectetur", album: "a7", n: 5, plays: 9, rating: 3, src: "" },
    { id: "t35", title: "Dummy Ballad", album: "a8", n: 1, plays: 0, rating: 4, src: "" },
    { id: "t36", title: "Dummy Reel", album: "a8", n: 2, plays: 0, rating: 4, src: "" },
    { id: "t37", title: "Dummy Lullaby", album: "a8", n: 3, plays: 8, rating: 0, src: "" },
    { id: "t38", title: "Dummy Road Song", album: "a8", n: 4, plays: 12, rating: 5, src: "" }
  ],
  playlists: [
    { name: "My Top Rated",    rule: "rating>=4" },
    { name: "Recently Played", rule: "plays>=8" },
    { name: "Road Trip",       ids: ["t6", "t1", "t11", "t7", "t13", "t26", "t31"] },
    { name: "Late Night",      ids: ["t14", "t12", "t3", "t16", "t20"] }
  ]
};
