import { queueProgram, wallpaper } from '../../../store';
import { recycle_bin_id, doctypes, previewable_exts } from '../../../system';
export let make = ({type, originator}) => {
    //originator: a wrapped fs item, i.e, file, folder, drive
    // {item: item, open: fn(), my_computer_instance: obj})

    return {
        required_width: 180 + 20,
        required_height: 27*5 + 20,
        menu: [
            [
                ...originator.item.parent != recycle_bin_id ? [
                    {
                        name: 'Open',
                        action: () => {originator.open(originator.item.id);},
                        font: 'bold',
                    }
                ] : [],
                ...originator.item.parent != recycle_bin_id 
                && doctypes[originator.item.ext] != null
                && doctypes[originator.item.ext].length >= 2 ? [{
                    name: 'Open With',
                    items: doctypes[originator.item.ext].map(el => {
                        return {
                            name: el.name,
                            icon: el.icon,
                            action: () => queueProgram.set({
                                path: el.path,
                                fs_item: originator.item
                            })
                        }
                    })
                }] : [],
                ...originator.item.parent != recycle_bin_id
                && previewable_exts.includes(originator.item.ext)
                && originator.item.storage_type == 'remote' ? [{
                    name: 'Set as Desktop Background',
                    action: () => wallpaper.set(originator.item.id)
                }] : []
            ]
        ]
    }
}


