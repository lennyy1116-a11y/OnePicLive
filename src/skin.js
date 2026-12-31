/* SPDX-License-Identifier: MIT. Local, user-correctable region assignment. */
'use strict';
(() => {
  const O=OnePic,B=O.body,labels=B.boneList.map(b=>b.id),N=768,unit=1024/N;
  const colors=['#8065bd','#508ea2','#218681','#cc9767','#cc5e50','#e68550','#d8ad46','#715eb4','#9072d9','#bf9ad7',
    '#4272cc','#418ae1','#43b7de','#2a8257','#4cb584','#67c9ad'];
  function raster(c) {
    const g=O.quality(O.canvas(N));g.drawImage(c,0,0,N,N);
    return g.getImageData(0,0,N,N).data;
  }
  function bounds(c){
    const px=raster(c);
    let a=N,b=N,d=0,e=0;
    for(let i=0;i<N*N;i++)if(px[i*4+3]>66){
      const x=i%N,y=Math.floor(i/N);a=Math.min(x,a);b=Math.min(y,b);d=Math.max(x,d);e=Math.max(y,e);
    }
    if(d-a<12||e-b<16)throw Error('image-area');
    return [a*unit,b*unit,(d-a+1)*unit,(e-b+1)*unit];
  }
  // A-pose fallback. Refine the initial proportions from opaque scanlines;
  // do not treat a long, wide skirt as two legs or as part of either hand.
  function suggest(source,face){
    const rect=bounds(source),j=B.landmarks(rect,face);
    const [x,y,w,h]=rect,px=raster(source),neck=j.neck[1],len=y+h-neck;
    const result={joints:j,hem:.074};
    if(face.d>h*.102||len<200)return result;
    function row(f){
      const iy=O.clamp(Math.round((neck+len*f)/unit),0,N-1);
      let lo=Infinity,hi=-Infinity,count=0;
      for(let a=0;a<N;a++)if(px[(iy*N+a)*4+3]>156){
        lo=Math.min(lo,a*unit);hi=a*unit;count++;
      }
      return {lo,hi,width:hi-lo,count:count*unit};
    }
    const feet=row(.92);
    const center=feet.width>len*.05&&feet.width<len*.34?(feet.lo+feet.hi)/2:x+w*.5;
    const mid=O.mix(center,j.neck[0],.4);
    j.waist=[mid,neck+.215*len];j.hip=[mid,neck+.355*len];
    let split=0;
    if(feet.width<len*.34&&feet.count>len*.036){
      for(let i=85;i>=50;i--){
        const a=row(i/100);
        if(a.width>Math.max(.285*len,feet.width*1.52)&&a.count>.76*a.width){split=(i+2)/100;break}
      }
      if(split)result.hem=O.clamp((split-.355)/.984,0,.55);
    }
    const headSize=O.clamp(face.d/len,.05,.087);
    for(const side of B.sides){
      const sign=side==='R'?-1:1;
      const at=(dx,f)=>[O.clamp(mid+sign*dx*len,x+1,x+w-1),neck+f*len];
      const edge=f=>{
        const a=row(f);return (side==='R'?mid-a.lo:a.hi-mid)/len;
      };
      const leg=O.clamp(feet.width/len*.28,.044,.103);
      j['hip'+side]=at(.054,.355);
      j['knee'+side]=at(leg,.685);
      j['ankle'+side]=at(leg,.933);
      j['toe'+side]=at(leg*1.23,.984);
      j['shoulder'+side]=at(headSize*1.35,.052);
      j['elbow'+side]=at(O.clamp(edge(.215)-.035,.10,.21),.215);
      const reach=O.clamp(edge(.385)-.033,.125,.31);
      j['wrist'+side]=at(reach,.386);
      const tip=O.clamp(edge(.44)-.014,reach,reach+.075);
      j['tip'+side]=at(tip,.456);
    }
    return result;
  }
  function segments(joints) {
    return B.boneList.filter(b=>b.end&&b.id!=='Head').map(b=>{
      const [x,y]=joints[b.start],[u,v]=joints[b.end],dx=u-x,dy=v-y;
      return {id:labels.indexOf(b.id),x,y,dx,dy,inv:1/Math.max(1,dx*dx+dy*dy),
        radius:1/(b.width*b.width),leg:/Thigh|Shin|Foot/.test(b.id)};
    });
  }
  function manual(strokes){
    if(!strokes.length)return null;
    const g=O.canvas(N).getContext('2d');
    g.scale(1/unit,1/unit);g.lineCap='round';g.lineJoin='round';
    for(const [id,w,x,y,...p] of strokes) {
      g.lineWidth=w;
      const n=(id==='erase'?31:labels.indexOf(id)+1)*8;
      g.strokeStyle=g.fillStyle='rgb('+n+',0,0)';
      g.beginPath();g.moveTo(x,y);
      for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
      if(p.length)g.stroke();else{g.arc(x,y,w/2,0,2*Math.PI);g.fill()}
    }
    return g.getImageData(0,0,N,N).data;
  }
  function classify(source,cfg) {
    const pix=raster(source),j=cfg.joints,segs=segments(j),brush=manual(cfg.strokes);
    const n=j.neck[1],h=Math.max(90,Math.max(j.toeL[1],j.toeR[1])-n);
    const hip=j.hip[1],split=hip+h*cfg.hem;
    const belong=new Int8Array(N*N).fill(-1);
    const guide=O.canvas(N),g=guide.getContext('2d'),tint=g.createImageData(N,N);
    const rgb=colors.map(col=>col.slice(1).match(/../g).map(v=>parseInt(v,16)));
    for(let i=0;i<N*N;i++) {
      const ix=i*4;
      if(pix[ix+3]<24)continue;
      const x=(i%N+.5)*unit,y=(Math.floor(i/N)+.5)*unit;
      let id=0;
      if(brush&&brush[ix+3]>180){
        id=Math.round(brush[ix]/8)-1;
        if(!rgb[id]){tint.data.set([220,39,57,170],ix);continue}
      }else if(y<=n&&Math.abs(x-j.head[0])<h*.48)id=3;
      else{
        let best=Infinity;
        for(const a of segs){
          if(a.leg&&y<split)continue;
          const dx=x-a.x,dy=y-a.y,t=O.clamp((dx*a.dx+dy*a.dy)*a.inv);
          const d2=(dx-a.dx*t)**2+(dy-a.dy*t)**2;
          const bone=labels[a.id];
          if(!a.leg&&a.id>=4){
            const hand=bone.startsWith('Hand');
            const reach=(hand?.036:bone.startsWith('Forearm')?.054:.071)*h;
            if(d2>reach*reach)continue;
          }
          const cost=d2*a.radius;
          if(cost<best){best=cost;id=a.id}
        }
        if(y>=hip-.041*h&&y<split){
          const trunk=id<4||Math.abs(x-j.hip[0])<.104*h;
          if(trunk)id=0;
        }
      }
      belong[i]=id;
      const color=rgb[id];
      tint.data[ix]=color[0];tint.data[ix+1]=color[1];tint.data[ix+2]=color[2];tint.data[ix+3]=160;
    }
    g.putImageData(tint,0,0);
    return {belong,guide,pad:O.clamp(h*.033,6,40)};
  }
  function split(input,cfg,region) {
    const {belong,pad}=region;
    const src=raster(input),page=O.canvas(2048),g=O.quality(page),boxes={};
    const limits=labels.map(()=>[N,N,0,0]);
    // Share a small socket of pixels on adjoining segments, never a whole
    // neighbouring part. Artist-painted regions take priority over estimates.
    const joints=labels.map(()=>[]);
    for(const b of B.boneList){
      if(!b.parent)continue;
      const start=cfg.joints[b.start].map(x=>x/unit);
      const radius=pad/unit*(b.id.startsWith('Hand')?.59:b.id==='Head'?1.54:1.03);
      const a=labels.indexOf(b.id),c=labels.indexOf(b.parent);
      joints[a].push([...start,radius,c]);joints[c].push([...start,radius,a]);
    }
    for(let i=0;i<N*N;i++){
      const id=belong[i];if(id<0)continue;
      const x=i%N,y=Math.floor(i/N),r=limits[id];
      r[0]=Math.min(x,r[0]);r[1]=Math.min(y,r[1]);r[2]=Math.max(x,r[2]);r[3]=Math.max(y,r[3]);
    }
    for(const [id,label] of labels.entries()){
      const [tx,ty,tw,th]=B.rects[label],a=limits[id],margin=Math.ceil(pad/unit*1.6)+3;
      boxes[label]=[0,0,2,2];
      if(a[2]<a[0]||(label.startsWith('Hand')&&cfg['kit'+label.at(-1)]))continue;
      const x0=Math.max(0,a[0]-margin),y0=Math.max(0,a[1]-margin);
      const w=Math.min(N,a[2]+margin+1)-x0,h=Math.min(N,a[3]+margin+1)-y0;
      const tmp=O.canvas(w,h),ctx=tmp.getContext('2d'),image=ctx.createImageData(w,h);
      for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++){
        const i=y*N+x,owner=belong[i];
        if(owner<0)continue;
        if(owner!==id && !(belong[i-1]===id||belong[i+1]===id||belong[i-N]===id||belong[i+N]===id)){
          let seam=false;
          for(const a of joints[id]){
            if(owner===a[3]&&(x-a[0])**2+(y-a[1])**2<a[2]**2){seam=true;break}
          }
          if(!seam)continue;
        }
        const dest=4*((y-y0)*w+(x-x0));
        for(let k=0;k<4;k++)image.data[dest+k]=src[4*i+k];
      }
      ctx.putImageData(image,0,0);
      // Preserve aspect and transparent gutters to avoid atlas bleeding.
      const ratio=Math.min((tw-6)/w,(th-6)/h),p=(tw-w*ratio)*.5,q=(th-h*ratio)*.5;
      g.drawImage(tmp,tx+p,ty+q,w*ratio,h*ratio);
      boxes[label]=[(x0-p/ratio)*unit,(y0-q/ratio)*unit,tw/ratio*unit,th/ratio*unit];
    }
    return {page,boxes};
  }
  function handSheet(sheet,cfg,s){
    const c=O.canvas(1024),g=O.quality(c);
    const art=O.handAtlas(sheet,{...s,mirror:false});
    for(const side of B.sides){
      if(!cfg['kit'+side])continue;
      for(const id of ['Palm',...B.digits]){
        const [,,w,h,x,y]=O.pieces[id];
        const [,u,v]=O.freeSpec.layers.find(m=>m.id==='Digit'+id+side).uv;
        g.save();g.translate(1024*u,1024*v);
        if(side==='R'){g.translate(w,0);g.scale(-1,1)}
        g.drawImage(art,x,y,w,h,0,0,w,h);g.restore();
      }
    }
    return c;
  }
  function bind(source,s,cfg,sheet,region=classify(source,cfg),masks){
    const {atlas,base}=O.paint(source,s,2048,masks);
    const {page,boxes}=split(base,cfg,region);
    return {boxes,pad:region.pad,rig:B.compile(s,cfg,boxes,region.pad),art:{base:page,atlas,hand:handSheet(sheet,cfg,s)}};
  }
  Object.assign(B,{labels,colors,bounds,suggest,classify,bind,handSheet});
})();
