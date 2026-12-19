import { queueProgram, clipboard, selectingItems, hardDrive, clipboard_op } from '../../../store';
import { recycle_bin_id, protected_items } from '../../../system';
import { get } from 'svelte/store';
export let make = ({type, originator}) => {
    //originator: a wrapped fs item, i.e, file, folder, drive
    // {item: item, open: fn(), my_computer_instance: obj}


    return {
        required_width: 180 + 20,
        required_height: 27*1 + 20,
        menu: [
            [
                {
                    name: 'Open',
                    action: () => {
                        let fs_item = get(hardDrive)[recycle_bin_id];
                        queueProgram.set({
                            path: './programs/my_computer.svelte',
                            fs_item: fs_item
                        })
                    },
                    font: 'bold',
                }
            ]
        ]
    }
}


