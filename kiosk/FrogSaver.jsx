import React,{useEffect,useRef} from 'react';
import frogSprite from './frog-sprite.png';

const waypoints=[[.12,.18],[.86,.16],[.48,.80],[.10,.79],[.74,.43],[.91,.83],[.46,.13],[.20,.48],[.78,.69],[.12,.18]];
export function FrogSaver({label,onDismiss}){
 const sprite=useRef(null),overlay=useRef(null);
 useEffect(()=>{
  const el=sprite.current,stage=overlay.current;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0,last=0,start=0,index=1,x=0,y=0,fromX=0,fromY=0,toX=0,toY=0,angle=0,needsInit=true;
  const bounds=()=>{
   const w=stage.clientWidth,h=stage.clientHeight,margin=Math.min(96,w/4,h/4);
   return {w,h,margin};
  };
  const point=(p,b)=>[b.margin+p[0]*(b.w-2*b.margin),b.margin+p[1]*(b.h-2*b.margin)];
  function nextHop(b){
   let target=point(waypoints[index],b),dx=target[0]-x,dy=target[1]-y,d=Math.hypot(dx,dy);
   if(d<6){index=(index+1)%waypoints.length;target=point(waypoints[index],b);dx=target[0]-x;dy=target[1]-y;d=Math.hypot(dx,dy)}
   const length=Math.min(d,Math.max(80,Math.min(185,b.w*.10)));
   fromX=x;fromY=y;toX=d?x+dx/d*length:x;toY=d?y+dy/d*length:y;
   // The approved sprite faces diagonally upward and right.
   if(d)angle=Math.atan2(dy,dx)*180/Math.PI+42;
  }
  function tick(now){
   if(needsInit){const b=bounds();[x,y]=point(waypoints[0],b);nextHop(b);start=now;needsInit=false;}
   const duration=reduced?1700:1050;
   let p=Math.min(1,(now-start)/duration);
   // Each hop moves forward, lands, then rests briefly.
   let q=Math.min(1,p/.78);const move=q*q*(3-2*q);x=fromX+(toX-fromX)*move;y=fromY+(toY-fromY)*move;
   const lift=reduced?0:Math.sin(Math.PI*q);const scale=1+lift*.12;
   if(now-last>=32||p===1){el.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+scale+','+(1+lift*.07)+')';el.style.filter='drop-shadow(2px '+(3+lift*7)+'px '+(2+lift*2)+'px rgba(24,62,35,.22))';el.style.opacity='1';last=now}
   if(p===1){nextHop(bounds());start=now;}
   frame=requestAnimationFrame(tick);
  }
  const resize=()=>{needsInit=true;index=1};
  window.addEventListener('resize',resize);
  frame=requestAnimationFrame(tick);
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize)};
 },[]);
 // Hide immediately on contact, but keep the input shield until the gesture ends.
 // This prevents a wake-up swipe or tap from activating a tour or reservation underneath.
 function wakeStart(e){
  if(!e.isPrimary)return;
  e.preventDefault();
  if(sprite.current)sprite.current.style.visibility='hidden';
  try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}
 }
 function wakeEnd(e){
  if(!e.isPrimary)return;
  e.preventDefault();
  onDismiss();
 }
 return <button ref={overlay} type="button" className="frog-saver" onPointerDown={wakeStart} onPointerUp={wakeEnd} onPointerCancel={wakeEnd} onClick={onDismiss} onWheel={onDismiss} aria-label={label}>
  <img ref={sprite} src={frogSprite} className="frog-sprite" alt="" aria-hidden="true" draggable={false}/>
 </button>
}
