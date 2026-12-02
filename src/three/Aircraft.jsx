import { useFrame } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import manifest from '../partsManifest.json'
import { S, select } from '../store'

const smooth=t=>t*t*(3-2*t), clamp=v=>Math.min(1,Math.max(0,v))
const windows=[[0,.35],[.08,.45],[.1,.5],[.22,.62],[.22,.62],[.3,.7],[.3,.7],[.42,.78],[.42,.78],[.48,.82],[.5,.88],[.58,.92],[.62,.96],[.65,1]]
export const PARTS=manifest.parts.map((p,i)=>({...p,index:i,key:p.key}))
export const REG={}
const metal=(color,metalness=.78,roughness=.25,extra={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,...extra})
const shell=metal('#c5c6c9'), edge=metal('#777d86'), dark=metal('#272c33'), glass=metal('#d87b35',.6,.16,{transparent:true,opacity:.88}), accent=metal('#ef6b24',.68,.23), glow=metal('#ffb14a',.65,.2,{emissive:'#9b3900',emissiveIntensity:.65})
function Wing({side,selected}){
 const geometry=useMemo(()=>{const s=new THREE.Shape();s.moveTo(1.3,.38);s.lineTo(-1.8,.38);s.lineTo(-3.65,4.1);s.lineTo(-1.1,3.55);s.lineTo(.65,1.15);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.055,bevelThickness:.04});g.rotateX(Math.PI/2);return g},[])
 return <group scale={[1,1,side]}><mesh geometry={geometry} material={selected?glow:shell} castShadow/><mesh position={[-1.15,-.12,2]} material={accent}><boxGeometry args={[1.45,.05,.65]}/></mesh><mesh position={[-2,-.12,2.85]} material={dark}><boxGeometry args={[.7,.04,.32]}/></mesh></group>
}
function Engine({selected}){
 return <group rotation={[0,0,Math.PI/2]}>
  <mesh material={selected?glow:edge} castShadow><cylinderGeometry args={[.38,.48,1.85,36,1,true]}/></mesh>
  <mesh position={[0,.94,0]} material={dark}><torusGeometry args={[.39,.07,14,36]}/></mesh>
  <mesh position={[0,.98,0]} material={accent}><circleGeometry args={[.28,36]}/></mesh>
  <mesh position={[0,-.98,0]} material={dark}><torusGeometry args={[.43,.07,14,36]}/></mesh>
  <mesh position={[0,-1.02,0]} material={glow}><circleGeometry args={[.25,32]}/></mesh>
 </group>
}
function Geometry({index,selected}){
 const m=selected?glow:shell
 switch(index){
 case 0:return <group>
  <mesh rotation={[0,0,Math.PI/2]} material={m} castShadow><cylinderGeometry args={[.47,.34,7.6,48]}/></mesh>
  <mesh position={[3.75,0,0]} rotation={[0,0,-Math.PI/2]} material={m}><coneGeometry args={[.34,1.1,40]}/></mesh>
  <mesh position={[-3.85,0,0]} rotation={[0,0,Math.PI/2]} material={m}><coneGeometry args={[.34,.9,40]}/></mesh>
  <mesh position={[-.1,-.23,0]} material={dark}><boxGeometry args={[3.7,.18,.64]}/></mesh>
  <mesh position={[-.4,.26,0]} material={edge}><boxGeometry args={[2.6,.12,.55]}/></mesh>
 </group>
 case 1:return <group><mesh position={[4.1,0,0]} rotation={[0,0,-Math.PI/2]} material={m}><coneGeometry args={[.36,1.25,40]}/></mesh><mesh position={[4.05,.06,0]} material={dark}><sphereGeometry args={[.12,18,12]}/></mesh></group>
 case 2:return <group><mesh position={[2.25,.38,0]} scale={[1.12,.37,.57]} material={selected?glow:glass}><sphereGeometry args={[1,32,24]}/></mesh><mesh position={[2.2,.18,0]} material={dark}><boxGeometry args={[1.35,.08,.68]}/></mesh><mesh position={[2.2,.69,0]} material={accent}><boxGeometry args={[.05,.035,.65]}/></mesh></group>
 case 3:return <Wing side={-1} selected={selected}/>
 case 4:return <Wing side={1} selected={selected}/>
 case 5:case 6:return <group position={[-2.25,-.38,index===5?-.75:.75]}><Engine selected={selected}/></group>
 case 7:case 8:return <mesh position={[-3.25,.58,index===7?-.78:.78]} rotation={[index===7?.2:-.2,0,-.32]} material={selected?glow:accent} castShadow><boxGeometry args={[1.35,1.45,.14]}/></mesh>
 case 9:return <mesh position={[-3.4,.05,0]} material={m}><boxGeometry args={[1.35,.13,2.05]}/></mesh>
 case 10:return <group>
  {[-.65,.65].map((z,i)=><group key={i}><mesh position={[-.35,-.73,z]} material={dark}><cylinderGeometry args={[.055,.07,.75,14]}/></mesh><mesh position={[-.35,-1.12,z]} rotation={[Math.PI/2,0,0]} material={accent}><torusGeometry args={[.23,.065,12,24]}/></mesh></group>)}
  <mesh position={[3.15,-.68,0]} material={dark}><cylinderGeometry args={[.045,.06,.65,12]}/></mesh><mesh position={[3.15,-1,0]} rotation={[Math.PI/2,0,0]} material={accent}><torusGeometry args={[.15,.05,10,20]}/></mesh>
 </group>
 case 11:return <group><mesh position={[.5,-.22,0]} material={selected?glow:accent}><boxGeometry args={[1.2,.35,.82]}/></mesh><mesh position={[.5,-.01,0]} material={dark}><boxGeometry args={[.82,.05,.55]}/></mesh>{Array.from({length:5},(_,i)=><mesh key={i} position={[.1+i*.2,.08,0]} material={glow}><sphereGeometry args={[.04,10,8]}/></mesh>)}</group>
 case 12:return <group><mesh position={[-1.5,.04,2.55]} material={selected?glow:edge}><boxGeometry args={[1.1,.06,.55]}/></mesh><mesh position={[-1.5,.04,2.55]} material={dark}><boxGeometry args={[.75,.07,.12]}/></mesh></group>
 case 13:return <group><mesh position={[-.55,-.42,0]} material={selected?glow:dark}><boxGeometry args={[1.45,.16,.72]}/></mesh><mesh position={[-.55,-.51,0]} material={accent}><boxGeometry args={[1.05,.05,.5]}/></mesh></group>
 default:return null
 }
}
function Part({part,selected}){
 const ref=useRef(), origin=useMemo(()=>new THREE.Vector3(...part.assembled),[part]), dir=useMemo(()=>new THREE.Vector3(...part.explodeDirection).normalize(),[part])
 useLayoutEffect(()=>{
  ref.current.traverse(o=>{if(o.isMesh){o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone()}})
  REG[part.key]={obj:ref.current,info:part,orig:origin.clone()}
  return()=>delete REG[part.key]
 },[part,origin])
 useFrame((_,dt)=>{
  if(!ref.current)return
  const [a,b]=windows[part.index], e=THREE.MathUtils.lerp(S.E,S.manual,S.override)
  const t=smooth(clamp((e-a)/(b-a)))
  const target=origin.clone().addScaledVector(dir,part.index===0?0:(2.0+part.index*.12)*t)
  ref.current.position.lerp(target,1-Math.exp(-6*dt))
  const isActive=S.selected===part.key
  ref.current.traverse(o=>{if(o.isMesh){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(mat=>{if(mat){const opacity=S.selected?(isActive?1:.18):1;mat.transparent=opacity<1;mat.opacity=THREE.MathUtils.damp(mat.opacity??1,opacity,7,dt);if(mat.emissive){mat.emissive.set(isActive?'#ff6b22':'#000000');mat.emissiveIntensity=isActive ? .75 : 0;}}})}})
 })
 return <group ref={ref} position={part.assembled} onClick={e=>{e.stopPropagation();select(S.selected===part.key?null:part.key)}} onPointerOver={()=>document.body.style.cursor='pointer'} onPointerOut={()=>document.body.style.cursor=''}>
  <group position={[-part.assembled[0],-part.assembled[1],-part.assembled[2]]}><Geometry index={part.index} selected={selected}/></group>
 </group>
}
export default function Aircraft(){
 const group=useRef()
 useFrame((state,dt)=>{
  if(!group.current)return
  if((S.scene===0||S.scene===7)&&!S.paused&&!S.dragging&&!S.selected)S.auto+=dt*.13
  group.current.rotation.y=S.spin+S.userY+S.auto
  group.current.rotation.x=THREE.MathUtils.damp(group.current.rotation.x,.035,3,dt)
  group.current.scale.setScalar(.94+.06*smooth(S.intro))
 })
 return <group ref={group}>{PARTS.map(p=><Part key={p.key} part={p} selected={S.selected===p.key}/>)}</group>
}
