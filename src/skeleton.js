/* SPDX-License-Identifier: MIT
 * Authoring in portrait coordinates. R is the character's right (screen left).
 * The editor, motion writer and compiled warp hierarchy use the same joints.
 */
'use strict';
(() => {
  const O=OnePic,{clamp,mix,smooth}=O;
  const hypot=Math.hypot,rad=Math.PI/180;
  const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
  const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0])/rad;
  const wrap=x=>((x+540)%360+360)%360-180;
  const sides=['R','L'],digits=['Thumb','Index','Middle','Ring','Small'];
  const boneList=[],bones={},pointBone={};
  const params={MoveX:[-1,1,0],MoveY:[-1,1,0]};
  function add(id,parent,start,end,limit,width) {
    const b={id,parent,start,end,limit,width};
    boneList.push(b);bones[id]=b;
    if(end)pointBone[end]=id;
    params[id]=[-limit,limit,0];
  }
  add('Pelvis',null,'hip',null,45,.09);
  add('Spine','Pelvis','hip','waist',45,.091);
  add('Chest','Spine','waist','neck',60,.115);
  add('Head','Chest','neck','head',60,.14);
  for(const d of sides){
    add('Arm'+d,'Chest','shoulder'+d,'elbow'+d,165,.043);
    add('Forearm'+d,'Arm'+d,'elbow'+d,'wrist'+d,150,.039);
    add('Hand'+d,'Forearm'+d,'wrist'+d,'tip'+d,120,.040);
    add('Thigh'+d,'Pelvis','hip'+d,'knee'+d,135,.064);
    add('Shin'+d,'Thigh'+d,'knee'+d,'ankle'+d,150,.048);
    add('Foot'+d,'Shin'+d,'ankle'+d,'toe'+d,90,.040);
    pointBone['hip'+d]='Pelvis';pointBone['shoulder'+d]='Chest';
    for(const name of digits)params[name+d+'Curl']=[0,1,0];
    params['Fan'+d]=[-1,1,0];
  }
  const rest=Object.fromEntries(Object.entries(params).map(([k,v])=>[k,v[2]]));
  const points=Object.keys(pointBone).concat('hip');
  function landmarks(rect,face) {
    const [x,y,w,h]=rect;
    const good=face && face.d>16 && Math.abs(face.cx-x-w*.5)<w*.28 && face.cy<y+h*.39;
    const cx=good?face.cx:x+w*.5;
    const middle=mix(cx,x+w*.5,.52);
    const eye=good?face.cy:y+h*.105;
    const neck=good?clamp(eye+Math.max(face.d*1.06,face.mouthY+face.d*.39),y+h*.14,y+h*.34):y+h*.20;
    const size=y+h-neck;
    const half=clamp(good?face.d*1.37:size*.102,size*.083,Math.min(size*.14,w*.31));
    const p={head:[cx,eye],neck:[cx,neck],waist:[middle,neck+size*.244],hip:[middle,neck+size*.41]};
    for(const side of sides){
      const d=side==='R'?-1:1;
      const at=(r,t)=>[clamp(middle+d*half*r,x+2,x+w-2),neck+t*size];
      p['shoulder'+side]=at(.95,.05);
      p['elbow'+side]=at(1.32,.239);
      p['wrist'+side]=at(1.72,.40);
      p['tip'+side]=at(1.98,.485);
      p['hip'+side]=at(.53,.409);
      p['knee'+side]=at(.735,.68);
      p['ankle'+side]=at(.84,.937);
      p['toe'+side]=at(1.06,.984);
    }
    return p;
  }
  function rotation(center,degrees) {
    const [x,y]=center,t=degrees*rad,c=Math.cos(t),s=Math.sin(t);
    return [c,s,x-x*c+y*s,y-y*c-x*s];
  }
  function apply([c,s,x,y],[a,b]){return [a*c-b*s+x,b*c+a*s+y]}
  function combine(a,b) {
    const [u,v]=apply(a,b.slice(2));
    return [a[0]*b[0]-a[1]*b[1],a[1]*b[0]+a[0]*b[1],u,v];
  }
  function forward(joints,values) {
    const root=[1,0,400*(values.MoveX||0),400*(values.MoveY||0)];
    const map={},xy={hip:apply(root,joints.hip)};
    for(const b of boneList) {
      const m=combine(b.parent?map[b.parent]:root,rotation(joints[b.start],values[b.id]||0));
      map[b.id]=m;
      if(b.end)xy[b.end]=apply(m,joints[b.end]);
      xy[b.start]=apply(m,joints[b.start]);
    }
    return {xy,map};
  }
  function put(p,id,value) {
    const [lo,hi]=params[id];p[id]=clamp(value,lo,hi);
  }
  function aim(joints,p,id,targetAngle) {
    const b=bones[id],{xy}=forward(joints,p);
    put(p,id,wrap((p[id]||0)+wrap(targetAngle-angle(xy[b.start],xy[b.end]))));
  }
  function drag(joints,p,key,to,ik=true,reverse=false) {
    if(key==='hip'){
      put(p,'MoveX',(to[0]-joints.hip[0])/400);
      put(p,'MoveY',(to[1]-joints.hip[1])/400);
      return;
    }
    const {xy}=forward(joints,p),side=key.slice(-1);
    const hand=key.startsWith('wrist'),leg=key.startsWith('ankle');
    if(ik&&(hand||leg)){
      const upper=(hand?'Arm':'Thigh')+side,lower=(hand?'Forearm':'Shin')+side;
      const a=xy[bones[upper].start],b=xy[bones[lower].start];
      const u=dist(a,b),v=dist(b,xy[key]);
      if(u<2||v<2)return;
      const d=clamp(dist(a,to),Math.abs(u-v)+.001,u+v-.001);
      const flex=Math.acos(clamp((d*d-u*u-v*v)/(2*u*v),-1,1));
      const sign=(reverse?-1:1)*(side==='R'?-1:1)*(hand?-1:1);
      const offset=Math.atan2(v*Math.sin(flex),u+v*Math.cos(flex))/rad;
      const upperAngle=angle(a,to)-sign*offset;
      aim(joints,p,upper,upperAngle);
      aim(joints,p,lower,upperAngle+sign*flex/rad);
      return;
    }
    const id=pointBone[key],b=bones[id];
    if(!b||dist(xy[b.start],to)<2)return;
    put(p,id,(p[id]||0)+wrap(angle(xy[b.start],to)-angle(xy[b.start],xy[key])));
  }
  function poseAt(keys,t,linear=false) {
    if(!keys.length)return {...rest};
    if(t<=keys[0].t)return {...rest,...keys[0].pose};
    for(let i=1;i<keys.length;i++){
      const a=keys[i-1],b=keys[i];
      if(t>b.t)continue;
      const f=clamp((t-a.t)/(b.t-a.t)),ratio=linear?f:smooth(f),out={};
      for(const k of Object.keys(params))out[k]=mix(a.pose[k]||0,b.pose[k]||0,ratio);
      return out;
    }
    return {...rest,...keys.at(-1).pose};
  }
  function sampleMove(key) {
    const p=(t,pose={})=>({t,pose:{...rest,...pose}});
    const wave=(a,b,w,f)=>({ArmR:a,ForearmR:b,HandR:w,Head:-5,Chest:3,FanR:f,IndexRCurl:.17});
    if(key==='wave')return [
      p(0),p(.4,{Spine:-3,ArmR:17,ForearmR:30}),p(1,wave(34,104,14,.2)),
      p(1.35,wave(31,95,-23,.68)),p(1.73,wave(35,109,17,.14)),
      p(2.07,wave(32,94,-19,.51)),p(2.4,wave(31,101,5,.31)),p(3.25)
    ];
    if(key==='step')return [p(0),p(.38,{MoveY:.025,Chest:-3,ArmL:-6,ForearmL:9}),
      p(.87,{MoveX:.065,MoveY:-.06,ThighR:-27,ShinR:50,FootR:-24,ThighL:5,ShinL:-4,
        ArmL:20,ForearmL:28,ArmR:-20,ForearmR:13,Spine:6,Chest:-5,Head:3}),
      p(1.42,{MoveX:.05,MoveY:.02,ThighL:7,ShinL:-9,ArmR:-9,ForearmR:14}),p(2.25)];
    return [p(0),p(.64,{Spine:3,Chest:4,Head:12,ArmR:-7,ArmL:7,ForearmR:-13,ForearmL:8,MoveY:.035}),
      p(1.2,{Spine:4,Chest:3,Head:14,ArmR:-6,ArmL:6,ForearmR:-15,ForearmL:10,MoveY:.038}),p(2)];
  }
  function validJoints(j){
    return !!j&&points.every(k=>Array.isArray(j[k])&&j[k].length===2&&
      j[k].every(a=>Number.isFinite(a)&&a>=0&&a<=1024));
  }
  function validPose(p){
    return p&&Object.keys(p).every(k=>Object.hasOwn(params,k)&&Number.isFinite(p[k])&&p[k]>=params[k][0]&&p[k]<=params[k][1]);
  }
  function checkProject(v){
    if((v?.removeBg!==undefined&&typeof v.removeBg!=='boolean')||!validJoints(v?.joints)||!validPose(v.pose)||!Array.isArray(v.keys)||v.keys.length>600||
      !v.keys.every((k,i)=>Number.isFinite(k.t)&&k.t>=0&&k.t<=20&&validPose(k.pose)&&(!i||k.t>v.keys[i-1].t))||
      !Number.isFinite(v.hem)||v.hem<0||v.hem>.55||!Array.isArray(v.strokes)||v.strokes.length>3000||
      !v.strokes.every(([label,size,...p])=>(Object.hasOwn(bones,label)||label==='erase')&&Number.isFinite(size)&&size>=2&&size<=180&&
        p.length>=2&&p.length%2===0&&p.every(a=>Number.isFinite(a)&&a>=0&&a<=1024)))throw Error('invalid');
    for(const s of sides){
      if(typeof v['kit'+s]!=='boolean'||!Number.isFinite(v['scale'+s])||v['scale'+s]<.4||v['scale'+s]>2)throw Error('invalid');
    }
    return v;
  }
  function blank(joints){
    return {joints,pose:{...rest},keys:[],hem:.074,strokes:[],kitR:false,kitL:false,scaleR:1,scaleL:1};
  }
  O.body={sides,digits,boneList,bones,pointBone,params,rest,points,landmarks,forward,
    angle,wrap,rotation,apply,dist,aim,drag,poseAt,sampleMove,checkProject,blank};
})();
