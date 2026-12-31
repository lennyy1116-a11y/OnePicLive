/* SPDX-License-Identifier: MIT
 * An authored hand-off, not a pose detector. The sleeve, wrist, digits and
 * letter are separate meshes. Coordinates are in the hand kit's drawing plane.
 */
'use strict';
(() => {
  const O=OnePic,{grid,keys,clamp,smooth,mix}=O;
  const handIds={Reach:[-1,1,0],Flick:[-1,1,0],Release:[0,1,0],Take:[0,1,0],Lower:[0,1,0]};
  const handRest={Reach:0,Flick:0,Release:0,Take:0,Lower:0};
  function handSettings(){
    return {letter:false,mirror:false,upper:true,handScale:1,armX:0,armY:0,skin:0,sleeveHue:0};
  }
  // drawing x, y, width, height, atlas x, y, mesh step.
  const pieces={
    UpperSleeve:[671,665,181,277,34,34,12],
    Cape:[619,477,279,300,254,34,13],
    Forearm:[666,859,198,181,589,34,9],
    Frill:[672,884,122,110,834,34,8],
    Thumb:[655,811,84,96,533,396,5],
    Letter:[452,704,273,171,34,395,14],
    Palm:[683,819,84,130,375,393,5],
    Index:[668,778,60,69,680,397,4],
    Middle:[624,808,110,48,36,646,4],
    Ring:[614,837,122,46,221,645,4],
    Small:[628,869,106,33,436,648,4]
  };
  const AX=737,AY=923;
  const space=[-450,345,1560,1750];
  const reach=[['Reach',[-1,-.5,0,.5,1]],['Lower',[0,.5,1]]];
  const leaves=[],nodes=[],math={};
  function node(id,parent,nx,ny,axes,evalPoint) {
    nodes.push({id,parent,nx,ny,axes});math[id]=evalPoint;
  }
  function leaf(name,parent,nx,ny,axes,evalPoint,fade=null) {
    node('Warp'+name,parent,nx,ny,axes,evalPoint);
    const [,,w,h,u,v,step]=pieces[name];
    leaves.push({id:name,parent:'Warp'+name,nx:Math.ceil(w/step),ny:Math.ceil(h/step),
      uv:[2,u/1024,v/1024,w/1024,h/1024],fade});
  }

  function turn(x,y,ox,oy,angle,scale=1,dx=0,dy=0){
    const t=angle*Math.PI/180,c=scale*Math.cos(t),s=scale*Math.sin(t);
    return [ox+(x-ox)*c-(y-oy)*s+dx,oy+(y-oy)*c+(x-ox)*s+dy];
  }
  function wrist(x,y,r,k) {
    const i=clamp(2*r+2,0,4);
    const at=(rest,...v)=>mix(v[i],rest,k);
    return turn(x,y,AX,AY,at(-32,-14,-8,0,5,11),at(.992,.985,.99,1,1.071,1.146),
      at(37,-21,-14,0,-18,-44),at(113,-115,-64,0,38,68));
  }
  function sleeve(x,y,r,k) {
    const [u,v]=wrist(x,y,r,k);
    // One socket at the elbow, a different one at the cuff. Interpolate
    // along the foreshortened forearm rather than bending two rigid bars.
    const [p,q]=turn(x,y,818,947,11*r-9*k,1+.046*r*(1-k),
      mix(r*17,46,k),mix(r*(r<0?69:15),14,k));
    const t=smooth((x-748+(y-910)*.14)/155);
    return [mix(u,p,t),mix(v,q,t)];
  }
  leaf('UpperSleeve','Body',10,19,reach,(x,y,r,k)=>{
    const [u]=sleeve(x,y,r,k),[tx,ty]=sleeve(817,898,r,k),t=clamp((y-675)/224);
    return [x+t*((tx-817)*.60+(u-x)*.40),y+(ty-898)*t-13*r*(1-k)*(1-t)];
  });
  leaf('Cape','Body',9,10,reach,(x,y,r,k)=>{
    const d=r*(1-k)*smooth((x-615)/195);return [x+5*d,y-14*d];
  });
  leaf('Forearm','Body',16,12,reach,sleeve);
  node('Wrist','Body',5,6,reach,wrist);
  node('Grip','Wrist',4,5,[['Flick',[-1,0,1]]],(x,y,f)=>turn(x,y,AX,AY,f*4.8));
  // A single projection on the palm. The fingers may curl, but cannot
  // rotate in a different camera basis or drift away from the wrist.
  function palm(x,y) {
    const k=1+.102*smooth((Math.hypot(x-AX,y-917)-25)/68);
    return [AX+(x-AX)*k,917+(y-917)*k];
  }
  leaf('Thumb','Grip',9,9,[['Release',[0,.33,.65,1]]],(x,y,r)=>
    palm(...turn(x,y,719,889,-6+9*r,1,6-12*r,-6*r)));
  leaf('Letter','Grip',6,4,[['Take',[0,.07,.145,.23,.33,.46,.56,.67,.77,.90,1]]],(x,y,t)=>{
    const u=smooth((t-.03)/.97);
    return turn(x,y,589,790,-14*u,1+.72*u,-235*smooth(t/.62)-68*u,666*u**1.46+36*t);
  },['Take',[0,.78,.98,1],[1,1,0,0]]);
  leaf('Palm','Grip',9,14,[['Release',[0,1]]],(x,y,r)=>
    palm(x+2*(1-r)*smooth((917-y)/88),y));
  const fingers=[
    ['Index',721,839,-22,.925,-3,7,-12],['Middle',719,853,-10,.80,1,4,-7],
    ['Ring',708,872,-1,.677,4,1,-2],['Small',704,887,5,.60,5,-1.6,2]
  ];
  fingers.forEach(([id,bx,by,arc,foreshorten,dx,dy,fan],j)=>{
    leaf(id,'Grip',14,8,[['Release',[0,.14,.33,.55,.8,1]],['Lower',[0,.5,1]]],(x,y,r,k)=>{
      const t=1-smooth((r-j*.052)/.82);
      const q=smooth((bx+3-x)/35),m=smooth((bx-x-14)/46);
      const [a,b]=turn(x,y,bx,by,arc*t);
      const u=bx+(a-bx)*mix(1,foreshorten,t)+dx*t*q+2*t*(1-q);
      const v=b+dy*t*q-2.7*t*m+Math.sin(m*Math.PI)*2.6*t;
      return palm(...turn(u,v,bx,by,fan*k*r*q));
    });
  });
  leaf('Frill','Grip',10,9,[],(x,y)=>[x,y]);
  // Place the sleeve over the base so long back hair cannot hide the arm.
  const letterSpec={...O.spec,ids:{...O.spec.ids,...handIds},handRest,
    tree:[...O.spec.tree,...nodes],layers:[...O.spec.layers,...leaves]};
  function socket(s,f) {
    const {d,cy,cx,mouthY}=f,sign=s.mirror?-1:1;
    // Fit a waist-up drawing at the authored scale. On a tighter bust crop,
    // leave room for the highest edge of the paper under the chin.
    const height=clamp(976-cy-mouthY-d*.18,84,890);
    const z=Math.min(d/130,height/440,1.57);
    const wx=cx+sign*Math.min(d*1.61,z*244+.20*d,clamp((sign>0?975-cx:cx-49)-z*125,25,900));
    const wy=Math.min(cy+4.96*d,971-69*z);
    return {x:wx+s.armX*1024,y:wy+s.armY*1024,z:z*s.handScale,sign};
  }
  function compileHand(s,f) {
    const {x:wx,y:wy,z,sign}=socket(s,f);
    const flip=u=>s.mirror?1-u:u;
    const out={},[ox,oy,sw,sh]=space,[ax,ay,bw,bh]=O.spec.span;
    for(const n of nodes) {
      const [x,y,w,h]=pieces[n.id.slice(4)]||space;
      out[n.id]=keys(n.axes).map(args=>grid(n.nx,n.ny,(u,v)=>{
        const [p,q]=math[n.id](x+w*flip(u),y+h*v,...args);
        return n.parent==='Body'
          ?[(wx+(p-AX)*z*sign-ax)/bw,(wy+(q-AY)*z-ay)/bh]
          :[flip((p-ox)/sw),(q-oy)/sh];
      }));
    }
    return out;
  }
  Object.assign(O,{pieces,handRest,handIds,letterSpec,handSettings,compileHand,socket,
    fingerPoint:(id,x,y,r)=>math['Warp'+id](x,y,r,0)});
})();
