import { hardDrive } from './store';
import { get } from 'svelte/store';
import * as finder from './finder';
import {Buffer} from 'buffer';

// Read-only file helpers. Nothing here writes: no copy, paste, delete, rename or save.

export function get_path(id){
    return finder.to_url(id);
}

export async function get_file(id){
    let fs_item = get(hardDrive)[id];
    let file;
    if(fs_item.storage_type == 'remote'){
        file = await file_from_url(fs_item.url);
    }
    file = new File([file], fs_item.name, {type: file.type})
    return file;
}

export async function get_url(id){
    let fs_item = get(hardDrive)[id];

    if(fs_item.storage_type == 'remote'){
        return fs_item.url;
    }
}

export async function file_from_url(url, name, defaultType = 'image/jpeg'){
    try {
        const response = await fetch(url);
        const data = await response.blob();
        return new File([data], name, {
            type: data.type || defaultType,
        });
    } catch (error) {
        return new File([''], 'empty.txt', {
            type: 'text/plain'
        })
    }
}

export async function array_buffer_from_url(url){
    let file = await file_from_url(url);
    return await file.arrayBuffer();
}

export async function buffer_from_url(url){
    let array_buffer = await array_buffer_from_url(url);
    console.log(array_buffer)
    return Buffer.from(array_buffer);
}