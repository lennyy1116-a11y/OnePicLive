/* SPDX-License-Identifier: MIT
 * Split the eye line in one level coordinate system. R/G/B in a guide mean
 * foreground fringe, eyebrows, and eye artwork, NOT recolored RGB artwork.
 * Each channel can overlap the others; compositing order resolves occlusion.
 */
'use strict';
(() => {
  const O=OnePic,{clamp,mix,smooth,canvas,quality}=O;
  const W=1024,H=512,D=W/2.4,Y=H/2+.17*D;
  const rect=()=>canvas(W,H);
  const rgb=['#ff0000','#00ff00','#0000ff','#000000'];
  const inkAt=(p,i)=>.27*p[i]+.6*p[i+1]+.13*p[i+2];
  function zone(source,f){
    const c=rect(),g=quality(c),a=f.areas.Bangs;
    g.translate(W/2,H/2);g.scale(D/f.d,D/f.d);g.rotate(-Math.atan2(f.sn,f.c));
    g.drawImage(source,-a.center[0],-a.center[1],1024,1024);
    return c;
  }
  function cut(c,f,a){
    const [u,v]=f.along(...a.center),w=1.52*a.w*D/f.d,h=1.64*a.h*D/f.d;
    const out=canvas(512,256);
    quality(out).drawImage(c,W/2+u*D/f.d-w/2,Y+v*D/f.d-h/2,w,h,0,0,512,256);
    return out;
  }
  function brush(g,[tool,size,x,y,...points]){
    g.save();g.lineWidth=size;g.lineCap='round';g.lineJoin='round';
    g.fillStyle=g.strokeStyle=rgb[tool];
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(points.length)g.stroke();
    g.beginPath();g.arc(x,y,size/2,0,Math.PI*2);g.fill();
    g.restore();
  }
  function brow(mask,p,light,side) {
    // Fit a shallow arch through the local dark ridges above each eye.
    // A valid ridge has brighter skin above AND below, not just a hair edge.
    const cx=W/2+side*D/2;
    const score=new Float32Array(W*H);
    for(let x=Math.round(cx-158);x<cx+158;x++)for(let y=82;y<251;y++){
      const i=y*W+x;
      if((mask[(i-21*W)*4]>150&&mask[(i+21*W)*4]>150)||p[i*4+3]<192)continue;
      const contrast=Math.min(light[i-21*W],light[i+21*W])-light[i];
      if(contrast>28)score[i]=clamp((contrast-27)/89);
    }
    let best=4,curve;
    for(let y0=112;y0<=228;y0+=3)for(let slope=-.44;slope<=.28;slope+=.04)
      for(const arch of [-13,0,11,22]){
        let a=0,n=0;
        for(let t=-136;t<=139;t+=5){
          const y=Math.round(y0+slope*t+arch*(t/143)**2);
          if(y<82||y>245)continue;
          const i=y*W+Math.round(cx+t*side);
          const value=Math.max(score[i],score[i-3*W],score[i+3*W]);
          a+=value;if(value>.23)n++;
        }
        a-=Math.abs(y0-190)*.047+Math.abs(slope+.14)*3;
        if(n>=10&&a>best){best=a;curve=[y0,slope,arch]}
      }
    if(!curve)return;
    const [y0,slope,arch]=curve;
    for(let t=-158;t<=158;t++){
      const x=Math.round(cx+t*side),y=Math.round(y0+slope*t+arch*(t/143)**2);
      if(y<68||y>255)continue;
      let peak=-1,max=.115;
      for(let dy=-8;dy<=8;dy++){
        const i=(y+dy)*W+x;
        if(score[i]>max){peak=y+dy;max=score[i]}
      }
      if(peak<0)continue;
      const a=peak*W+x,skin=(light[a-21*W]+light[a+21*W])/2;
      for(let dy=-15;dy<=15;dy++){
        const i=a+dy*W,dark=skin-light[i];
        if(dark>10){
          if(mask[i*4]>0&&mask[(i-23*W)*4]<50&&mask[(i+23*W)*4]<50)mask[i*4]=0;
          if(mask[i*4]<145)mask[i*4+1]=255*smooth((dark-10)/58);
        }
      }
    }
  }
  // A horizontal lash or eyebrow can be the same colour as a bang. Inside
  // the brow band require a continuation on BOTH sides of a thin crossbar.
  // Over the eye, only allow a dark tip already supported by the strand above.
  function refineHair(m,p,light){
    const seen=new Uint8Array(W*H);
    for(let i=0;i<seen.length;i++)seen[i]=m[4*i];
    for(let y=87;y<Y+86;y++)for(let x=42;x<W-42;x++){
      const i=y*W+x,j=4*i;
      if(!seen[i])continue;
      const u=Math.abs(x-W/2)/D;
      if(u<.13||u>.985)continue;
      const upper=y<Y-103;
      if(upper&&light[i]>158)continue;
      const brightHair=light[i]>111&&p[j]>p[j+2]+62;
      if(!upper&&brightHair)continue;
      let supported=false;
      for(let q=-22;q<=22;q+=2){
        const above=i-23*W-q;
        if(!seen[above]||!seen[i-11*W-(q>>1)])continue;
        if(upper){
          if(!seen[i+22*W+q]||!seen[i+11*W+(q>>1)])continue;
        }else{
          if(Math.abs(q)>16)continue;
          if(!seen[i-34*W-Math.round(q*1.5)])continue;
          if(light[above]>light[i]+55||light[above]<light[i]-85)continue;
          if(light[i]<96&&Math.abs(q)>5&&Math.abs(light[above]-light[i])>24)continue;
        }
        supported=true;break;
      }
      if(!supported)m[j]=0;
    }
  }
  function estimate(img,p,f,ref,s){
    const m=img.data,light=new Float32Array(W*H);
    const [r,g,b]=ref;
    const eyes=['R','L'].map(k=>[f.areas[k].w*D/f.d*.51,f.areas[k].h*D/f.d*.52]);
    const reach=new Uint8Array(W*H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=y*W+x,j=4*i;
      const l=light[i]=inkAt(p,j);
      m[j+3]=255;
      if(p[j+3]<140)continue;
      const u=Math.abs(x-W/2),v=y-Y;
      const [w,h]=eyes[+(x>W/2)];
      const d2=Math.abs((u-D/2)/w)**2.6+Math.abs(v/h)**2.6;
      if(d2<1.52)m[j+2]=255*(1-smooth((d2-.79)/.73));
      if(!s.guard||v>D*.29)continue;
      const delta=Math.abs(p[j]-r)+Math.abs(p[j+1]-g)+Math.abs(p[j+2]-b);
      if(delta<87||l>233)continue;
      const chroma=Math.max(p[j],p[j+1],p[j+2])-Math.min(p[j],p[j+1],p[j+2]);
      // Grow downward only. An eyelash touching the bang must not form a
      // horizontal bridge across the eye. Reject abrupt changes of pigment.
      const seed=y<8||((x<9||x>=W-9)&&y<Y-35);
      let hit=seed;
      if(!hit&&y>0){
        const n=i-W;
        for(let a=Math.max(-x,-1);a<=Math.min(1,W-x-1);a++){
          if(!reach[n+a])continue;
          const k=(n+a)*4;
          const gap=Math.abs(p[j]-p[k])+Math.abs(p[j+1]-p[k+1])+Math.abs(p[j+2]-p[k+2]);
          if(gap<(d2<1.48?43:109)){hit=true;break}
        }
      }
      if(!hit)continue;
      if(d2<1.43&&l<82&&chroma<58&&v>-.23*D&&Math.abs(u-D/2)<.31*D)continue;
      reach[i]=1;
      m[j]=255*smooth((delta-87)/57);
    }
    if(s.guard)refineHair(m,p,light);
    if(s.brows!==false){brow(m,p,light,-1);brow(m,p,light,1)}
  }
  function maskFor(c,f,s,ref,face={}){
    const image=c.getContext('2d').getImageData(0,0,W,H);
    const map=rect(),g=quality(map);
    if(face.guide){
      // Re-project a saved guide if the user changes either eye landmark.
      g.fillStyle='#000';g.fillRect(0,0,W,H);g.save();
      if(face.frame){
        const [x,y,u,v]=face.frame;
        const [dx,dy]=f.along((x+u)/2,(y+v)/2);
        g.translate(W/2+dx*D/f.d,Y+dy*D/f.d);
        g.rotate(Math.atan2(v-y,u-x)-Math.atan2(f.sn,f.c));
        const scale=Math.hypot(u-x,v-y)/f.d;
        g.scale(scale,scale);g.translate(-W/2,-Y);
      }
      g.drawImage(face.guide,0,0,W,H);g.restore();
    }else{
      const raw=g.createImageData(W,H);
      estimate(raw,image.data,f,ref,s);g.putImageData(raw,0,0);
    }
    return {map,image};
  }
  function layer(image){
    const c=rect();c.getContext('2d').putImageData(image,0,0);return c;
  }
  function split(source,f,s,ref,face){
    ref=ref||[252,221,207];
    const input=zone(source,f);
    const {image,map}=maskFor(input,f,s,ref,face);
    const m=map.getContext('2d').getImageData(0,0,W,H).data,p=image.data;
    const raw=()=>new ImageData(W,H);
    const hair=raw(),brows=raw(),eyes=raw(),plate=raw();
    const front=hair.data,line=brows.data,eye=eyes.data,fill=plate.data;
    const ink=[[],[]],browInk=[[],[]],skin=[];
    for(let y=0;y<H;y+=8){
      const tone=[];
      for(let col=0;col<2;col++){
        const samples=[];
        for(let u=col*512+76;u<col*512+436;u+=4)for(let t=-28;t<=28;t+=4){
          const j=((y+t)*W+u)*4;
          if(p[j+3]<235||m[j]+m[j+1]+m[j+2]>15)continue;
          if(Math.abs(p[j]-ref[0])+Math.abs(p[j+1]-ref[1])+Math.abs(p[j+2]-ref[2])<78)samples.push(j);
        }
        const sum=ref.map(v=>36*v);
        for(const j of samples)for(let a=0;a<3;a++)sum[a]+=p[j+a];
        tone.push(sum.map(v=>v/(36+samples.length)));
      }
      skin.push(tone);
    }
    for(let i=0;i<W*H;i+=3){
      const j=i*4;
      if(m[j]>44)continue;
      const col=+((i%W)>W/2);
      if(m[j+1]>150)browInk[col].push(j);
      if(m[j+2]>156&&p[j+2]-p[j]<20)ink[col].push(j);
    }
    function pick(list,q,alt){
      if(!list.length)return alt;
      list.sort((a,b)=>inkAt(p,a)-inkAt(p,b));
      const j=list[Math.floor(q*list.length)];
      return [p[j],p[j+1],p[j+2]];
    }
    const color=browInk.map(a=>pick(a,.30,[100,52,43]));
    const lash=ink.map(a=>pick(a,.045,[53,29,38]));
    const wash=raw();
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const j=(y*W+x)*4,col=+(x>=W/2),alpha=p[j+3];
      if(!alpha)continue;
      const rim=smooth(Math.min(x,W-1-x,y,H-1-y)/33);
      const hairAlpha=s.guard?m[j]/255:0;
      const browAlpha=s.brows!==false?m[j+1]/255:0;
      const eyeAlpha=s.eyes?m[j+2]/255:0;
      const fade=smooth((y-78)/137)*smooth((W/2-Math.abs(x-W/2)-60)/128)*smooth((H-y-45)/86);
      const e=eyeAlpha*(1-browAlpha)*(s.guard?1:1-m[j]/255);
      const c=skin[y>>3],next=skin[Math.min(skin.length-1,(y>>3)+1)],balance=smooth((x-309)/406);
      const base=Math.max(e,browAlpha);
      wash.data[j+3]=255*Math.max(smooth(base*2.1),hairAlpha*fade);
      front[j+3]=alpha*hairAlpha*rim;
      line[j+3]=alpha*browAlpha;
      eye[j+3]=alpha*e;
      // Under a foreground wisp, continue the eye from the two nearest
      // visible samples on this scanline. The wisp itself is drawn last.
      let a=0,b=0;
      if(e>.03&&hairAlpha>.05){
        for(let d=1;d<=49&&(!a||!b);d++){
          const l=j-4*d,r=j+4*d;
          if(!a&&x>=d&&m[l]<12&&m[l+2]>72)a=d;
          if(!b&&x+d<W&&m[r]<12&&m[r+2]>72)b=d;
        }
      }
      for(let k=0;k<3;k++){
        const bg=mix(mix(c[0][k],c[1][k],balance),mix(next[0][k],next[1][k],balance),(y%8)/8);
        const behind=a||b?mix(p[j-4*a+k],p[j+4*b+k],a&&b?a/(a+b):a?0:1):bg;
        fill[j+k]=bg;
        front[j+k]=p[j+k];
        line[j+k]=mix(p[j+k],color[col][k],clamp(hairAlpha*2+(1-browAlpha)*.8));
        eye[j+k]=mix(p[j+k],behind,clamp(hairAlpha*2));
      }
    }
    const mask=layer(wash),soft=rect(),g=quality(soft);
    g.filter='blur(5px)';g.drawImage(mask,0,0);
    const blur=g.getImageData(0,0,W,H).data;
    for(let j=3;j<p.length;j+=4)fill[j]=255*Math.max(wash.data[j]/255,smooth((blur[j]/255-.016)/.24));
    const eyeLayer=layer(eyes),browLayer=layer(brows);
    const tiles={Bangs:layer(hair)};
    for(const side of ['R','L']){
      tiles['Eye'+side]=cut(eyeLayer,f,f.areas[side]);
      tiles['Brow'+side]=cut(browLayer,f,f.areas['Brow'+side]);
    }
    return {tiles,plate:layer(plate),lash};
  }
  O.features={zone,maskFor,split,brush};
})();
