import { useSyncExternalStore } from 'react'
// Mutable animation state: GSAP writes it; Three.js reads it per frame.
export const S = {
  cam:{x:0,y:.15,z:10,tx:0,ty:0,tz:0}, E:0, manual:0, override:0,
  spin:0, userY:0, auto:0, intro:0, dragging:false, moved:false,
  scene:0, selected:null, paused:false,
}
let ui={scene:0,selected:null,paused:false,override:false,error:false}
const subs=new Set()
export const setUI=(p)=>{ui={...ui,...p};subs.forEach(f=>f())}
export const useUI=()=>useSyncExternalStore(f=>{subs.add(f);return()=>subs.delete(f)},()=>ui)
export const select=(key)=>{S.selected=key;setUI({selected:key})}
