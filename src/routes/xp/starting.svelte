<script>
    import * as utils from '../../lib/utils';
    import { onMount, createEventDispatcher } from 'svelte';
    import axios from 'axios';
    import { hardDrive, wallpaper, contextMenu } from '../../lib/store';
    import { bliss_wallpaper, wallpapers_folder, SortOptions, SortOrders } from '../../lib/system';
    import { load_library, wallpaper_photos } from '../../lib/library';
    let dispatcher = createEventDispatcher();

    let assets_loaded = false;

    let remote_files = ["/files/blue_hill.jpg","/files/new_stories.mp3","/files/sunset.jpg","/files/symphony_9.mp3","/files/wallpapers/Ascent.jpg","/files/wallpapers/Autumn.jpg","/files/wallpapers/Azul.jpg","/files/wallpapers/Bliss.jpg","/files/wallpapers/Follow.jpg","/files/wallpapers/Friend.jpg","/files/wallpapers/Moonflower.jpg","/files/wallpapers/Radiance.jpg","/files/wallpapers/Redmoondesert.jpg","/files/wallpapers/Tulips.jpg","/files/wallpapers/Wind.jpg","/files/water_lily.jpg","/files/winter.jpg"];

    let images = ["/images/ms.png","/images/radio_check.png","/images/xp/battery_cell.png","/images/xp/checkmark.png","/images/xp/icons/876.png","/images/xp/icons/ApplicationWindow.png","/images/xp/icons/BOOK.png","/images/xp/icons/Back.png","/images/xp/icons/Bitmap.png","/images/xp/icons/Briefcase.png","/images/xp/icons/CSS.png","/images/xp/icons/ControlPanel.png","/images/xp/icons/CopyingConflict.png","/images/xp/icons/DLL.png","/images/xp/icons/DOC.png","/images/xp/icons/Default.png","/images/xp/icons/DeleteConfirmation.png","/images/xp/icons/Desktop.png","/images/xp/icons/Email.png","/images/xp/icons/Exit.png","/images/xp/icons/Favorites.png","/images/xp/icons/FlashPlayer.png","/images/xp/icons/FloppyDisk.png","/images/xp/icons/FolderClosed.png","/images/xp/icons/FolderView-Classic.png","/images/xp/icons/FolderView.png","/images/xp/icons/Font.png","/images/xp/icons/Forward.png","/images/xp/icons/GIF.png","/images/xp/icons/Go.png","/images/xp/icons/IEHistory.png","/images/xp/icons/IEHome.png","/images/xp/icons/IERefresh.png","/images/xp/icons/IEStop.png","/images/xp/icons/InternetExplorer6.png","/images/xp/icons/InternetShortcut.png","/images/xp/icons/JPG.png","/images/xp/icons/JavaScript.png","/images/xp/icons/LocalDisk.png","/images/xp/icons/Logout.png","/images/xp/icons/MPC.png","/images/xp/icons/MPC_audio.png","/images/xp/icons/MPC_video.png","/images/xp/icons/Maximize.png","/images/xp/icons/Minesweeper.png","/images/xp/icons/Minimize.png","/images/xp/icons/Mute.png","/images/xp/icons/MyComputer.png","/images/xp/icons/MyMusic.png","/images/xp/icons/MyNetworkPlaces.png","/images/xp/icons/MyPictures.png","/images/xp/icons/NewFolder.png","/images/xp/icons/Notepad.png","/images/xp/icons/PDF.png","/images/xp/icons/Power.png","/images/xp/icons/Programs.png","/images/xp/icons/Publishtoweb.png","/images/xp/icons/RAR.png","/images/xp/icons/RTF.png","/images/xp/icons/RecycleBinempty.png","/images/xp/icons/RecycleBinfull.png","/images/xp/icons/RemovableMedia.png","/images/xp/icons/Restart.png","/images/xp/icons/Restore.png","/images/xp/icons/SUB.png","/images/xp/icons/SWF.png","/images/xp/icons/Search.png","/images/xp/icons/SecurityError.png","/images/xp/icons/SharedFolder.png","/images/xp/icons/Shortcutoverlay.png","/images/xp/icons/Standby.png","/images/xp/icons/StartMenuProgramsAlt.png","/images/xp/icons/Stop.png","/images/xp/icons/TIFF.png","/images/xp/icons/TXT.png","/images/xp/icons/URL.png","/images/xp/icons/Up.png","/images/xp/icons/VBS.png","/images/xp/icons/Volume.png","/images/xp/icons/Vortecspace.jpg","/images/xp/icons/WMV.png","/images/xp/icons/WindowsPictureandFaxViewer.png","/images/xp/icons/XML.png","/images/xp/icons/Zipfolder.png","/images/xp/icons/explorerproperties.png","/images/xp/icons/tile_close.png","/images/xp/icons/tile_maximize.png","/images/xp/icons/tile_minimize.png","/images/xp/icons/tile_restore.png","/images/xp/radio_check.png","/images/xp/start_btn_normal.png","/images/xp/tile_close.png","/images/xp_loading_logo.jpg","/images/xp_loading_mslogo.jpg","/images/xp_logo.png","/images/xp_logo_horizontal.png"];

    let audios = ["/audio/xp_shutdown.mp3","/audio/xp_startup.mp3"];

    let fonts = ["/fonts/levi.ttf","/fonts/ms_sans_serif.ttf","/fonts/ms_sans_serif_bold.ttf","/fonts/trebuchet.ttf"];

    let empties = ["/empty/empty.png","/empty/empty.txt"];

    onMount(async () => {
        await load_hard_drive();
        await load_wallpaper();
        
        load_assets([
            ...audios,
            ...images,
            ...remote_files,
            ...fonts,
            ...empties,
        ], () => {
            assets_loaded = true;
        });

        // wait at least 3s (aesthetic), then up to 7s more for assets
        await utils.sleep(3000);
        let waited = 3000;
        while (!assets_loaded && waited < 10000) {
            await utils.sleep(500);
            waited += 500;
        }
        
        preload_context_menus();
        console.log('after preload_context_menu');

        dispatcher('load_page', {url: './xp/desktop.svelte'});
        
    })

    async function load_hard_drive(){
        // read-only: always start from the shipped hard_drive.json
        let hard_drive = (await axios({
            method: 'get',
            url: '/json/hard_drive.json'
        })).data;
        migrate_files_format(hard_drive);
        hardDrive.set(hard_drive);
    }

    function migrate_files_format(drive){
        let now = (new Date()).getTime();
        for(let key of Object.keys(drive)){
            let obj = drive[key];
            if(obj.children == null){
                obj.children = [...obj.files, ...obj.folders];
                delete obj.files;
                delete obj.folders;
            }
            if(obj.date_created == null){
                obj.date_created = now;
            }
            if(obj.date_modified == null){
                obj.date_modified = now;
            }
            if(obj.sort_option == null){
                obj.sort_option = SortOptions.NONE;
            }
            if(obj.sort_order == null){
                obj.sort_order = SortOrders.ASCENDING;
            }
        }
    }

    // Bliss stays the default. If the library has photos ticked as wallpaper, the first one is the desktop picture
    // and all of them are added to the Wallpapers folder so they can be picked later.
    async function load_wallpaper(){
        $wallpaper = bliss_wallpaper;
        let lib = await load_library();
        let photos = wallpaper_photos(lib);
        if(photos.length == 0) return;
        let now = (new Date()).getTime();
        hardDrive.update(drive => {
            let ids = [];
            for(let [i, p] of photos.entries()){
                let id = 'lib-wallpaper-' + (p.id || i);
                let ext = (/(\.[A-Za-z0-9]+)(\?|$)/.exec(p.url) || [null, '.jpg'])[1].toLowerCase();
                let name = (p.title || 'Wallpaper ' + (i + 1)) + ext;
                drive[id] = {id, type: 'file', name, basename: p.title || 'Wallpaper ' + (i + 1), ext, storage_type: 'remote', url: p.url,
                    size: 1, parent: wallpapers_folder, children: [], date_created: now, date_modified: now,
                    sort_option: SortOptions.NONE, sort_order: SortOrders.ASCENDING};
                ids.push(id);
            }
            drive[wallpapers_folder].children.push(...ids);
            return drive;
        });
        $wallpaper = 'lib-wallpaper-' + (photos[0].id || 0);
    }

    function preload_context_menus(){
        let types = ['ProgramTile', 'Desktop', 'FSVoid', 'FSItem', 'RecycleBin'];
        for(let type of types){
            contextMenu.set({x: -1000, y: -1000, type, originator: {}});
        }
        contextMenu.set(null);
    }

</script>

<div class="absolute inset-0 bg-black overflow-hidden text-slate-100">
    <div class="absolute top-[50%] -translate-y-[50%] left-[50%] -translate-x-[50%] animate-fadein">
        <img src="/images/xp_loading_logo.jpg" alt="" width="400px">
        <div class="xp-loader">
            <div></div>
            <div></div>
            <div></div>
        </div>
    </div>

    <div class="absolute left-4 right-4 bottom-6 animate-fadein flex flex-row items-end justify-between gap-2">
        <p class="text-sm sm:text-base font-sans shrink-0">Copyright &copy; Microsoft Corporation</p>
        <img src="/images/xp_loading_mslogo.jpg" width="120px" alt="" class="shrink-0">
    </div>

    

</div>


<style>
    .xp-loader{
        width: 150px;
        height: 20px;
        border: 2px solid #b2b2b2;
        border-radius: 7px;
        margin: 0 auto;
        margin-top: 150px;
        padding: 2px 1px;
        overflow: hidden;
        font-size: 0;
        }
    .xp-loader div{
        width: 9px;
        height: 100%;
        background: linear-gradient(to bottom, #2838c7 0%,#5979ef 17%,#869ef3 32%,#869ef3 45%,#5979ef 59%,#2838c7 100%);
        display: inline-block;
        margin-right: 2px;
        animation: loader 2s infinite;
        animation-timing-function: linear;
    }

    @keyframes loader{
    0%{
        transform: translate(-30px);
    }
    100%{
        transform: translate(150px);
    }
    }

</style>