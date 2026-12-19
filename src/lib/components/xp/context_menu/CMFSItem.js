import { queueProgram } from '../../../store';
import { recycle_bin_id, doctypes } from '../../../system';
export let make = ({type, originator}) => {
    //originator: a wrapped fs item, i.e, file, folder, drive
    // {item: item, open: fn(), my_computer_instance: obj})

    return {
        required_width: 180 + 20,
        required_height: 27*4 + 20,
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
                }] : []
            ]
        ]
    }
}


