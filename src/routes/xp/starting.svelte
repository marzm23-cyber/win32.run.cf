<script>
    import * as utils from '../../lib/utils';
    import { onMount, createEventDispatcher } from 'svelte';
    import axios from 'axios';
    import { hardDrive, wallpaper, contextMenu } from '../../lib/store';
    import { bliss_wallpaper, wallpapers_folder, SortOptions, SortOrders } from '../../lib/system';
    let dispatcher = createEventDispatcher();

    let assets_loaded = false;

    let remote_files = ["/theme/wallpaper.jpg"];

    let images = ["/theme/mark.png","/images/radio_check.png","/images/xp/battery_cell.png","/images/xp/checkmark.png","/images/xp/icons/876.png","/images/xp/icons/ApplicationWindow.png","/images/xp/icons/BOOK.png","/images/xp/icons/Back.png","/images/xp/icons/Bitmap.png","/images/xp/icons/Briefcase.png","/images/xp/icons/CSS.png","/images/xp/icons/ControlPanel.png","/images/xp/icons/CopyingConflict.png","/images/xp/icons/DLL.png","/images/xp/icons/DOC.png","/images/xp/icons/Default.png","/images/xp/icons/DeleteConfirmation.png","/images/xp/icons/Desktop.png","/images/xp/icons/Email.png","/images/xp/icons/Exit.png","/images/xp/icons/Favorites.png","/theme/icons/flash.png","/images/xp/icons/FloppyDisk.png","/images/xp/icons/FolderClosed.png","/images/xp/icons/FolderView-Classic.png","/images/xp/icons/FolderView.png","/images/xp/icons/Font.png","/images/xp/icons/Forward.png","/images/xp/icons/GIF.png","/images/xp/icons/Go.png","/images/xp/icons/IEHistory.png","/theme/icons/browser-home.png","/images/xp/icons/IERefresh.png","/images/xp/icons/IEStop.png","/theme/icons/browser.png","/images/xp/icons/InternetShortcut.png","/images/xp/icons/JPG.png","/images/xp/icons/JavaScript.png","/images/xp/icons/LocalDisk.png","/images/xp/icons/Logout.png","/theme/icons/player.png","/theme/icons/player-audio.png","/theme/icons/player-video.png","/images/xp/icons/Maximize.png","/images/xp/icons/Minesweeper.png","/images/xp/icons/Minimize.png","/images/xp/icons/Mute.png","/images/xp/icons/MyComputer.png","/images/xp/icons/MyMusic.png","/images/xp/icons/MyNetworkPlaces.png","/images/xp/icons/MyPictures.png","/images/xp/icons/NewFolder.png","/theme/icons/notes.png","/images/xp/icons/PDF.png","/images/xp/icons/Power.png","/images/xp/icons/Programs.png","/images/xp/icons/Publishtoweb.png","/images/xp/icons/RAR.png","/images/xp/icons/RTF.png","/images/xp/icons/RecycleBinempty.png","/images/xp/icons/RecycleBinfull.png","/images/xp/icons/RemovableMedia.png","/images/xp/icons/Restart.png","/images/xp/icons/Restore.png","/images/xp/icons/SUB.png","/theme/icons/flash-file.png","/images/xp/icons/Search.png","/images/xp/icons/SecurityError.png","/images/xp/icons/SharedFolder.png","/images/xp/icons/Shortcutoverlay.png","/images/xp/icons/Standby.png","/images/xp/icons/StartMenuProgramsAlt.png","/images/xp/icons/Stop.png","/images/xp/icons/TIFF.png","/images/xp/icons/TXT.png","/images/xp/icons/URL.png","/images/xp/icons/Up.png","/images/xp/icons/VBS.png","/images/xp/icons/Volume.png","/images/xp/icons/Vortecspace.jpg","/images/xp/icons/WMV.png","/theme/icons/viewer.png","/images/xp/icons/XML.png","/images/xp/icons/Zipfolder.png","/images/xp/icons/explorerproperties.png","/images/xp/icons/tile_close.png","/images/xp/icons/tile_maximize.png","/images/xp/icons/tile_minimize.png","/images/xp/icons/tile_restore.png","/images/xp/radio_check.png","/theme/start-button.png","/images/xp/tile_close.png","/theme/loading.jpg","/theme/loading-brand.jpg","/theme/logo.png","/theme/logo-horizontal.png"];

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

    async function load_wallpaper(){
        $wallpaper = bliss_wallpaper;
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
        <img src="/theme/loading.jpg" alt="" width="400px">
        <div class="xp-loader">
            <div></div>
            <div></div>
            <div></div>
        </div>
    </div>

    <div class="absolute left-4 right-4 bottom-6 animate-fadein flex flex-row items-end justify-between gap-2">
        <p class="text-sm sm:text-base font-sans shrink-0"></p>
        <img src="/theme/loading-brand.jpg" width="120px" alt="" class="shrink-0">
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