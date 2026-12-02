import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, ContactShadows } from '@react-three/drei'
import { Suspense } from 'react'
import * as THREE from 'three'
import Aircraft, { REG } from './Aircraft.jsx'
import { S } from '../store'
const mobile=typeof window!=='undefined'&&window.matchMedia('(max-width:800px)').matches
const v=new THREE.Vector3(),look=new THREE.Vector3()
function Rig(){
 const {camera,size}=useThree()
 useFrame((_,dt)=>{
  const asp=size.width/size.height,k=asp<1?1+(1-asp)*1.45:1
  let {x,y,z,tx,ty,tz}=S.cam;z*=k
  const sel=S.selected&&REG[S.selected]
  if(sel){sel.obj.getWorldPosition(v);tx=v.x;ty=v.y;tz=v.z;x=v.x*.55;y=v.y+.25;z=5.1*Math.min(k,1.5)}
  const speed=sel?3.5:2.2
  camera.position.set(THREE.MathUtils.damp(camera.position.x,x,speed,dt),THREE.MathUtils.damp(camera.position.y,y,speed,dt),THREE.MathUtils.damp(camera.position.z,z,speed,dt))
  look.set(THREE.MathUtils.damp(look.x,tx,speed,dt),THREE.MathUtils.damp(look.y,ty,speed,dt),THREE.MathUtils.damp(look.z,tz,speed,dt));camera.lookAt(look)
 })
 return null
}
export default function Stage(){
 return <Canvas className="stage" dpr={mobile?[1,1.25]:[1,1.7]} camera={{fov:34,position:[0,.2,10],near:.1,far:80}} gl={{antialias:!mobile,alpha:true,powerPreference:'high-performance'}} onCreated={({gl})=>{gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.2}}>
  <Rig/><ambientLight intensity={.48}/>
  <directionalLight position={[4,6,5]} intensity={2.8} color="#fff1df"/>
  <directionalLight position={[-5,2,-4]} intensity={2.6} color="#ff6b27"/>
  <directionalLight position={[5,-1,-4]} intensity={1.7} color="#f5c15b"/>
  <Environment resolution={128}><Lightformer form="rect" intensity={4} position={[0,5,3]} scale={[10,2,1]} color="#fff2dc"/><Lightformer form="rect" intensity={3} position={[-6,1,2]} scale={[2,8,1]} color="#ff6b27"/><Lightformer form="rect" intensity={3} position={[6,0,-3]} scale={[2,8,1]} color="#f5bd52"/><Lightformer form="ring" intensity={2} position={[0,-3,-5]} scale={6} color="#fff"/></Environment>
  <ContactShadows position={[0,-2.3,0]} opacity={.32} scale={16} blur={2.6} far={5}/>
  <Suspense fallback={null}><Aircraft/></Suspense>
 </Canvas>
}
