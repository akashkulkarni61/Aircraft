import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { S,setUI,select } from './store'
import { CUTS } from './scenes'
gsap.registerPlugin(ScrollTrigger)
gsap.ticker.lagSmoothing(0)
export function buildMasterTimeline(trigger){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=0
 const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger,start:'top top',end:'bottom bottom',scrub:reduce?true:1,
  onUpdate:self=>{const p=self.progress*100,sc=CUTS.filter(c=>p>=c).length;if(sc!==S.scene){S.scene=sc;setUI({scene:sc});if(S.selected)select(null)}if(S.override>0&&Math.abs(self.progress-last)>.002){S.manual=S.E;S.override=0;setUI({override:false});}last=self.progress}}})
 const seg=(a,b,vars,target=S)=>tl.to(target,{...vars,duration:b-a,ease:'power2.inOut'},a)
 tl.set(S,{E:0},0)
 seg(0,12,{spin:.45});seg(0,12,{z:8.5},S.cam)
 seg(12,22,{spin:1.05});seg(12,22,{z:7.2,y:.25},S.cam)
 seg(22,38,{E:.45,spin:.5});seg(22,38,{z:9.2,y:.5,ty:.35},S.cam)
 seg(38,52,{E:.68,spin:.35});seg(38,52,{x:-1,y:-.3,z:6.5,tx:-1,ty:-.5},S.cam)
 seg(52,68,{E:.88,spin:.45});seg(52,68,{x:-1.2,y:.3,z:7.2,tx:-1.3,ty:.2},S.cam)
 seg(68,82,{E:1,spin:.2});seg(68,82,{x:0,y:.4,z:11,tx:0,ty:.4},S.cam)
 seg(82,90,{E:1});seg(82,90,{z:10.5},S.cam)
 seg(90,100,{E:0,spin:Math.PI*4});seg(90,100,{x:0,y:.15,z:8.5,tx:0,ty:0},S.cam)
 return tl
}
export const releaseOverride=()=>{gsap.to(S,{override:0,duration:.6,overwrite:'auto'});setUI({override:false})}
export function setExplode(to){S.manual=gsap.utils.interpolate(S.E,S.manual,S.override);gsap.to(S,{manual:to,override:1,duration:1.6,ease:'power3.inOut',overwrite:'auto'});setUI({override:true})}
export function resetView(){select(null);gsap.to(S,{userY:0,duration:.9,ease:'power2.inOut'});releaseOverride()}
export function intro(){const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;gsap.to(S,{intro:1,duration:reduce ? .01 : 2.4,ease:'power3.out'});gsap.fromTo('.stage',{opacity:0},{opacity:1,duration:reduce ? .01 : 1.8,ease:'power2.out'});gsap.from('.hud-text > *',{y:24,opacity:0,duration:reduce ? .01 : 1,stagger:.18,delay:reduce?0:.6,ease:'power3.out'})}
