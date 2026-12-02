import React, { Suspense, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, Float } from '@react-three/drei';
import * as THREE from 'three';

export const aircraftMotion = { explode: 0 };

const PARTS = [
  { id:'fuselage', name:'Fuselage', category:'Primary airframe', speciality:'Low-observable airframe shaping', description:'The central structure of the fighter. Its blended contours house the cockpit, avionics bays, fuel systems and structural frames.', function:'Carries the aircraft systems and transfers aerodynamic and landing loads through the airframe.', pos:[0,0,0], dir:[0,0,0], distance:0 },
  { id:'nose', name:'Nose radome', category:'Forward section', speciality:'Sensor protection and airflow management', description:'The forward radome encloses sensitive nose-mounted equipment behind an aerodynamic shell.', function:'Protects the forward sensor installation while preserving a smooth aerodynamic profile.', pos:[4.35,0,0], dir:[1,.35,0], distance:1.15 },
  { id:'canopy', name:'Cockpit canopy', category:'Flight deck', speciality:'Pilot visibility and cockpit environment', description:'A tinted transparent canopy gives the pilot a wide field of view and protects the flight deck environment.', function:'Encloses the cockpit and provides visibility for flight operations.', pos:[2.5,.43,0], dir:[.4,1,0], distance:1.25 },
  { id:'wing-left', name:'Left swept wing', category:'Aerodynamic surfaces', speciality:'Lift, manoeuvrability and roll control', description:'The swept wing blends into the fighter body and supports aerodynamic lift and control surfaces.', function:'Generates lift and carries control surfaces and aircraft systems.', pos:[-.4,-.05,-2.55], dir:[-.2,.3,-1], distance:1.75 },
  { id:'wing-right', name:'Right swept wing', category:'Aerodynamic surfaces', speciality:'Lift, manoeuvrability and roll control', description:'The right swept wing works with the left wing to provide balanced aerodynamic performance.', function:'Generates lift and carries control surfaces and aircraft systems.', pos:[-.4,-.05,2.55], dir:[-.2,.3,1], distance:1.75 },
  { id:'engine-left', name:'Left turbofan', category:'Propulsion', speciality:'Thrust generation', description:'The left engine module represents a modern afterburning turbofan installation with a detailed intake and exhaust assembly.', function:'Produces the thrust required for acceleration, climb and sustained flight.', pos:[-2.35,-.35,-.78], dir:[-1,-.45,-.8], distance:1.65 },
  { id:'engine-right', name:'Right turbofan', category:'Propulsion', speciality:'Thrust generation', description:'The right engine mirrors the port-side propulsion installation for twin-engine operation.', function:'Provides the second thrust source and contributes to propulsion redundancy.', pos:[-2.35,-.35,.78], dir:[-1,-.45,.8], distance:1.65 },
  { id:'tail-left', name:'Left vertical stabilizer', category:'Tail assembly', speciality:'Directional stability', description:'The canted vertical tail surface contributes to directional stability and carries rudder control surfaces.', function:'Helps control yaw and maintain directional stability.', pos:[-3.35,.55,-.82], dir:[-1,1,-.6], distance:1.4 },
  { id:'tail-right', name:'Right vertical stabilizer', category:'Tail assembly', speciality:'Directional stability', description:'The second canted tail fin works with the opposite fin to provide balanced directional stability.', function:'Supports yaw stability and directional control.', pos:[-3.35,.55,.82], dir:[-1,1,.6], distance:1.4 },
  { id:'tailplane', name:'Horizontal stabilators', category:'Flight control', speciality:'Pitch control', description:'The rear horizontal control surfaces move to influence the aircraft pitch attitude.', function:'Provide pitch control and contribute to longitudinal stability.', pos:[-3.45,.05,0], dir:[-1,.2,0], distance:1.35 },
  { id:'gear', name:'Landing gear', category:'Ground systems', speciality:'Landing impact absorption', description:'The retractable landing gear assemblies support the aircraft while taxiing, taking off and landing.', function:'Transfers ground loads into the airframe and supports controlled ground movement.', pos:[-.4,-1.15,0], dir:[0,-1.2,0], distance:1.15 },
  { id:'avionics', name:'Avionics bay', category:'Mission systems', speciality:'Navigation, communication and flight data', description:'The avionics system combines flight computers, navigation, communication and sensor processing equipment.', function:'Processes aircraft data and supports pilot awareness and aircraft management.', pos:[.65,-.15,0], dir:[0,-1,0], distance:1.2 },
  { id:'control', name:'Control surfaces', category:'Flight control', speciality:'Aircraft attitude control', description:'Ailerons, rudders and stabilator surfaces respond to pilot and flight-control inputs.', function:'Adjust aerodynamic forces to control roll, pitch and yaw.', pos:[-1.55,.05,2.55], dir:[-.5,.8,1.3], distance:1.2 },
  { id:'payload', name:'Internal payload bay', category:'Mission configuration', speciality:'Internal equipment carriage', description:'A configurable internal bay represents mission equipment storage within the aircraft body.', function:'Accommodates mission-specific equipment while preserving the external aircraft profile.', pos:[-.7,-.42,0], dir:[-.3,-1.2,0], distance:1.05 },
];

const mat = (color, metalness=.72, roughness=.28, extra={}) => new THREE.MeshStandardMaterial({color,metalness,roughness,...extra});
function Part({part, selected, onSelect, children}) {
  const ref=useRef();
  const origin=useMemo(()=>new THREE.Vector3(...part.pos),[part]);
  const direction=useMemo(()=>new THREE.Vector3(...part.dir).normalize(),[part]);
  useFrame((_,dt)=>{
    if(!ref.current)return;
    const target=origin.clone().addScaledVector(direction,part.distance*aircraftMotion.explode);
    ref.current.position.lerp(target,1-Math.exp(-5.5*dt));
  });
  return <group ref={ref} position={part.pos}
    onClick={e=>{e.stopPropagation();onSelect(part.id);}}
    onPointerOver={()=>{document.body.style.cursor='pointer';}}
    onPointerOut={()=>{document.body.style.cursor='';}}>
    <group position={[-part.pos[0],-part.pos[1],-part.pos[2]]}>{children(selected===part.id)}</group>
  </group>;
}

function Wing({side, active, shell, glow}) {
  const geo=useMemo(()=>{
    const s=new THREE.Shape();
    s.moveTo(1.25,.42); s.lineTo(-1.95,.42); s.lineTo(-3.75,4.35); s.lineTo(-1.1,3.75); s.lineTo(.65,1.25); s.closePath();
    const g=new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.055,bevelThickness:.04});
    g.rotateX(Math.PI/2); return g;
  },[]);
  return <group scale={[1,1,side]}>
    <mesh geometry={geo} material={active?glow:shell} castShadow receiveShadow/>
    <mesh position={[-1.15,-.12,2.0]} rotation={[0,0,-.12]} material={active?glow:mat('#1b3855',.8,.25)}><boxGeometry args={[1.45,.045,.68]}/></mesh>
    <mesh position={[-1.95,-.12,2.85]} material={mat('#0b1d30',.7,.28)}><boxGeometry args={[.75,.035,.36]}/></mesh>
  </group>;
}

function Engine({active, shell, dark, glow}) {
  return <group rotation={[0,0,Math.PI/2]}>
    <mesh material={active?glow:shell} castShadow><cylinderGeometry args={[.39,.48,1.95,40,1,true]}/></mesh>
    <mesh position={[0,.98,0]} material={dark}><torusGeometry args={[.4,.075,16,40]}/></mesh>
    <mesh position={[0,.99,0]} material={mat('#101c2a',.85,.2)}><circleGeometry args={[.34,40]}/></mesh>
    {Array.from({length:16},(_,i)=><mesh key={i} position={[Math.cos(i*Math.PI/8)*.22,1.005,Math.sin(i*Math.PI/8)*.22]} rotation={[0,i*Math.PI/8,0]} material={mat('#9cb8cb',.9,.22)}><boxGeometry args={[.045,.018,.22]}/></mesh>)}
    <mesh position={[0,-1.01,0]} material={dark}><torusGeometry args={[.43,.07,14,40]}/></mesh>
    <mesh position={[0,-1.08,0]} material={mat('#ff8c3a',.55,.2,{emissive:'#ff4d12',emissiveIntensity:.55})}><circleGeometry args={[.29,40]}/></mesh>
    <mesh position={[0,-1.13,0]} material={mat('#ffd39a',.4,.18,{emissive:'#ff7a21',emissiveIntensity:1.5})}><circleGeometry args={[.16,32]}/></mesh>
  </group>;
}

function AircraftModel({selected,onSelect}) {
  const model=useRef();
  const shell=useMemo(()=>mat('#c9d8e6',.82,.23),[]);
  const light=useMemo(()=>mat('#e8f1f8',.72,.2),[]);
  const dark=useMemo(()=>mat('#172b42',.85,.25),[]);
  const glass=useMemo(()=>mat('#f3a64e',.75,.14,{transparent:true,opacity:.78,emissive:'#b85b13',emissiveIntensity:.12}),[]);
  const glow=useMemo(()=>mat('#4fdcff',.72,.19,{emissive:'#0a8ebc',emissiveIntensity:.9}),[]);
  const accent=useMemo(()=>mat('#244b75',.82,.22),[]);
  useFrame((state,dt)=>{
    if(!model.current)return;
    model.current.rotation.y += (0.08 + aircraftMotion.explode*.12)*dt;
    model.current.rotation.x = THREE.MathUtils.damp(model.current.rotation.x, .035 + aircraftMotion.explode*.025, 3, dt);
  });
  return <group ref={model} scale={1.05} rotation={[.02,-.35,0]}>
    <Part part={PARTS[0]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh rotation={[0,0,Math.PI/2]} material={active?glow:shell} castShadow><cylinderGeometry args={[.48,.34,7.9,40]}/></mesh>
      <mesh position={[3.95,0,0]} rotation={[0,0,-Math.PI/2]} material={active?glow:light}><coneGeometry args={[.34,1.05,40]}/></mesh>
      <mesh position={[-4.05,0,0]} rotation={[0,0,Math.PI/2]} material={active?glow:shell}><coneGeometry args={[.34,1.0,40]}/></mesh>
      <mesh position={[-.1,-.22,0]} material={dark}><boxGeometry args={[3.8,.18,.64]}/></mesh>
      <mesh position={[-.6,.27,0]} material={accent}><boxGeometry args={[2.5,.12,.52]}/></mesh>
      <mesh position={[-.3,-.49,0]} material={dark}><boxGeometry args={[2.1,.16,.52]}/></mesh>
    </group>}</Part>
    <Part part={PARTS[1]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh position={[4.35,0,0]} rotation={[0,0,-Math.PI/2]} material={active?glow:light}><coneGeometry args={[.36,1.15,36]}/></mesh>
      <mesh position={[4.1,.06,0]} material={dark}><sphereGeometry args={[.12,18,12]}/></mesh>
    </group>}</Part>
    <Part part={PARTS[2]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh position={[2.45,.36,0]} scale={[1.15,.36,.57]} material={active?glow:glass}><sphereGeometry args={[1,32,24]}/></mesh>
      <mesh position={[2.4,.17,0]} material={dark}><boxGeometry args={[1.45,.09,.72]}/></mesh>
      <mesh position={[2.55,.62,0]} material={accent}><boxGeometry args={[.06,.045,.7]}/></mesh>
    </group>}</Part>
    <Part part={PARTS[3]} selected={selected} onSelect={onSelect}>{active=><Wing side={-1} active={active} shell={shell} glow={glow}/>}</Part>
    <Part part={PARTS[4]} selected={selected} onSelect={onSelect}>{active=><Wing side={1} active={active} shell={shell} glow={glow}/>}</Part>
    <Part part={PARTS[5]} selected={selected} onSelect={onSelect}>{active=><group position={[-2.35,-.35,-.78]}><Engine active={active} shell={shell} dark={dark} glow={glow}/></group>}</Part>
    <Part part={PARTS[6]} selected={selected} onSelect={onSelect}>{active=><group position={[-2.35,-.35,.78]}><Engine active={active} shell={shell} dark={dark} glow={glow}/></group>}</Part>
    <Part part={PARTS[7]} selected={selected} onSelect={onSelect}>{active=><mesh position={[-3.35,.58,-.82]} rotation={[.2,0,-.32]} material={active?glow:accent} castShadow><boxGeometry args={[1.35,1.45,.13]}/></mesh>}</Part>
    <Part part={PARTS[8]} selected={selected} onSelect={onSelect}>{active=><mesh position={[-3.35,.58,.82]} rotation={[-.2,0,-.32]} material={active?glow:accent} castShadow><boxGeometry args={[1.35,1.45,.13]}/></mesh>}</Part>
    <Part part={PARTS[9]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh position={[-3.4,.05,-.02]} rotation={[0,0,.12]} material={active?glow:shell}><boxGeometry args={[1.35,.13,2.05]}/></mesh>
    </group>}</Part>
    <Part part={PARTS[10]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh position={[-.35,-.75,-.65]} material={active?glow:dark}><cylinderGeometry args={[.055,.07,.8,14]}/></mesh>
      <mesh position={[-.35,-1.13,-.65]} rotation={[Math.PI/2,0,0]} material={dark}><torusGeometry args={[.24,.07,12,24]}/></mesh>
      <mesh position={[-.35,-.75,.65]} material={active?glow:dark}><cylinderGeometry args={[.055,.07,.8,14]}/></mesh>
      <mesh position={[-.35,-1.13,.65]} rotation={[Math.PI/2,0,0]} material={dark}><torusGeometry args={[.24,.07,12,24]}/></mesh>
      <mesh position={[3.25,-.65,0]} material={dark}><cylinderGeometry args={[.045,.06,.65,12]}/></mesh>
      <mesh position={[3.25,-.98,0]} rotation={[Math.PI/2,0,0]} material={dark}><torusGeometry args={[.16,.05,10,20]}/></mesh>
    </group>}</Part>
    <Part part={PARTS[11]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh position={[.65,-.15,0]} material={active?glow:accent}><boxGeometry args={[1.3,.34,.85]}/></mesh>
      <mesh position={[.65,.04,0]} material={dark}><boxGeometry args={[.85,.05,.58]}/></mesh>
      {Array.from({length:5},(_,i)=><mesh key={i} position={[.2+i*.22,.25,0]} material={glow}><sphereGeometry args={[.045,10,8]}/></mesh>)}
    </group>}</Part>
    <Part part={PARTS[12]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh position={[-1.55,.04,2.55]} material={active?glow:light}><boxGeometry args={[1.15,.055,.55]}/></mesh>
      <mesh position={[-1.55,.04,2.55]} material={dark}><boxGeometry args={[.8,.065,.12]}/></mesh>
    </group>}</Part>
    <Part part={PARTS[13]} selected={selected} onSelect={onSelect}>{active=><group>
      <mesh position={[-.7,-.42,0]} material={active?glow:dark}><boxGeometry args={[1.45,.16,.7]}/></mesh>
      <mesh position={[-.7,-.51,0]} material={accent}><boxGeometry args={[1.1,.05,.5]}/></mesh>
    </group>}</Part>
  </group>;
}

function SceneContent({selected,onSelect}) {
  return <>
    <ambientLight intensity={.85}/>
    <directionalLight position={[7,9,6]} intensity={2.5} castShadow/>
    <pointLight position={[-5,2,-5]} intensity={1.8} color="#2e9ed0"/>
    <pointLight position={[2,3,5]} intensity={1.2} color="#ff9a45"/>
    <Float speed={.7} rotationIntensity={.035} floatIntensity={.12}>
      <AircraftModel selected={selected} onSelect={onSelect}/>
    </Float>
    <ContactShadows position={[0,-2.1,0]} opacity={.38} scale={16} blur={2.8} far={5}/>
    <Environment preset="night"/>
    <OrbitControls enablePan={false} enableZoom={false} minPolarAngle={Math.PI/3.4} maxPolarAngle={Math.PI/1.8} />
  </>;
}

export default function AircraftScene() {
  const [selected,setSelected]=useState(null);
  const active=PARTS.find(p=>p.id===selected);
  return <div className="aircraft-visual">
    <Canvas camera={{position:[8.8,5.2,11.5],fov:34}} dpr={[1,1.7]} gl={{antialias:true,alpha:true}} onPointerMissed={()=>setSelected(null)}>
      <Suspense fallback={null}><SceneContent selected={selected} onSelect={setSelected}/></Suspense>
    </Canvas>
    {active && <aside className="part-info" aria-live="polite">
      <button className="part-close" onClick={()=>setSelected(null)} aria-label="Close component details">×</button>
      <span className="part-kicker">F-01 COMPONENT / {String(PARTS.findIndex(p=>p.id===selected)+1).padStart(2,'0')}</span>
      <h3>{active.name}</h3><p>{active.description}</p>
      <div className="part-detail"><small>SPECIALITY</small><strong>{active.speciality}</strong></div>
      <div className="part-detail"><small>FUNCTION</small><strong>{active.function}</strong></div>
      <span className="part-category">{active.category}</span>
    </aside>}
    <div className="component-rail">
      {PARTS.map((part,i)=><button key={part.id} className={selected===part.id?'component-chip active':'component-chip'} onClick={()=>setSelected(selected===part.id?null:part.id)}>
        <span>{String(i+1).padStart(2,'0')}</span>{part.name}
      </button>)}
    </div>
    <div className="aircraft-hint">SELECT A FIGHTER COMPONENT <span>↗</span></div>
  </div>;
}
