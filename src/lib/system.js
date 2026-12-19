export let default_wallpapers = [
    {
      "name": "Wallpaper",
      "type": "remote",
      "path": "/theme/wallpaper.jpg",
      "css": "url(/theme/wallpaper.jpg)"
    }
];


export let SortOptions = Object.freeze({
  NONE: 0,
  NAME: 1,
  SIZE: 2,
  DATE_CREATED: 3,
  DATE_MODIFIED: 4,
})

export let SortOrders = Object.freeze({
  ASCENDING: 0,
  DESCENDING: 1
})

export let my_music_id = 'tjhEdnks6c4wPBWcqyoWQz';
export let my_pictures_id = 'neRHxqN8SPnG1xrivxXxRq';

export let my_computer = [
  'cTbkbrM4qjwF3UfmCoFkEK',//c drive
  'ejq5mVcfZA2fzR1uwYUC6n',//d drive
  'o1owmZuXKQdXR5vFxaBBW3',//f removable storage
  my_music_id,//my music
  my_pictures_id//my pictures
]

export let recycle_bin_id = "aEF1hjqok52tpJPsNeXMGP";

export let desktop_folder = 'nt1QdU9Sws26H26UNQZcQU';

export let wallpapers_folder = 'uZ7fBbvbzFvQgAmJZpVbEb';

export let bliss_wallpaper= 'w38WCkdn67K6JsvjdGug6y';

export let protected_items = [...my_computer, recycle_bin_id, desktop_folder, wallpapers_folder];

export let hidden_items = [recycle_bin_id,desktop_folder, wallpapers_folder];

export let supported_wallpaper_filetypes = ['.jpg', '.jpeg', '.png', '.webp'];

let image_viewer = {
  path: './programs/image_viewer.svelte',
  icon: '/images/xp/icons/WindowsPictureandFaxViewer.png',
  name: 'Image Viewer'
}

let mpc_program = {
  path: './programs/media_player_classic.svelte',
  icon: '/theme/icons/player.png',
  name: 'Player'
}
let notepad_program = {
  path: './programs/notepad.svelte',
  icon: '/theme/icons/notes.png',
  name: 'Notes'
}
let ie_program = {
  path: './programs/internet_explorer.svelte',
  icon: '/theme/icons/browser.png',
  name: 'Browser'
}

let flash_player_program = {
  path: './programs/flash_player.svelte',
  icon: '/theme/icons/flash.png',
  name: 'Flash'
}

export let doctypes = {
  '.wav': [mpc_program],
  '.mp4': [mpc_program],
  '.mp3': [mpc_program],
  '.webm': [mpc_program],
  '.webp': [image_viewer],
  '.bmp': [image_viewer],
  '.png': [image_viewer],
  '.jpg': [image_viewer],
  '.jpeg': [image_viewer],
  '.gif': [image_viewer],
  '.html': [ie_program, notepad_program],
  '.js': [notepad_program],
  '.vbs': [notepad_program],
  '.css': [notepad_program],
  '.txt': [notepad_program],
  '.swf': [flash_player_program]
}

export let icons = {
  '.mp3': '../../../theme/icons/player-audio.png',
  '.wav': '../../../theme/icons/player-audio.png',
  '.mp4': '../../../theme/icons/player-video.png',
  '.ogg': '../../../theme/icons/player-video.png',
  '.webm': '../../../theme/icons/player-video.png',
  '.exe': 'ApplicationWindow.png',
  '.xml': 'XML.png',
  '.dll': 'DLL.png',
  '.rtf': 'RTF.png',
  '.tiff': 'TIFF.png',
  '.vbs': 'VBS.png',
  '.ttf': 'Font.png',
  '.bat': 'Bat.png',
  '.txt': 'TXT.png',
  '.jpg': 'JPG.png',
  '.jpeg': 'JPG.png',
  '.png': 'TIFF.png',
  '.webp': 'TIFF.png',
  '.bmp': 'Bitmap.png',
  '.pdf': 'PDF.png',
  '.docx': 'DOC.png',
  '.epub': 'BOOK.png',
  '.azw3': 'BOOK.png',
  '.mobi': 'BOOK.png',
  '.html': 'URL.png',
  '.js': 'JavaScript.png',
  '.vbs': 'VBS.png',
  '.css': 'CSS.png',
  '.rar': 'RAR.png',
  '.zip': 'RAR.png',
  '.7z': 'RAR.png',
  '.tar': 'RAR.png',
  '.srt': 'SUB.png',
  '.vtt': 'SUB.png',
  '.gif': 'GIF.png',
  '.swf': '../../../theme/icons/flash-file.png'
}

export let archive_exts = ['.rar', '.zip', '.7z', '.tar']
export let previewable_exts = ['.jpeg', '.jpg', '.png', '.webp', '.bmp']