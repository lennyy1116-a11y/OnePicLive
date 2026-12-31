/* SPDX-License-Identifier: MIT
 * Raster operations are entirely local. Never load a URL from a project.
 */
'use strict';
(() => {
  const {size,margin,faceInfo,clamp,smooth,mix}=OnePic;
  const canvas=(w,h=w)=>{
    const c=document.createElement('canvas'); c.width=w; c.height=h; return c;
  };
  const quality=c=>{const g=c.getContext('2d');g.imageSmoothingQuality='high';return g};
  const defaults=()=>({
    right:[380,418],left:[644,418],mouth:[512,578],
    eyeWidth:1,eyeHeight:1,rightScale:1,leftScale:1,mouthWidth:1,mouthHeight:1,
    headSize:1,strength:1,hair:1,guard:true,eyes:true,lips:true,removeBg:false,tolerance:42,
    ...OnePic.handSettings?.()
  });
  function normalized(img,side=2048) {
    const c=canvas(side),g=quality(c);
    const scale=side*(1-2*margin/size)/Math.max(img.width,img.height);
    const w=Math.round(img.width*scale), h=Math.round(img.height*scale);
    const x=Math.floor((side-w)/2),y=Math.floor((side-h)/2);
    g.drawImage(img,x,y,w,h);
    return {source:c,rect:[x,y,w,h]};
  }

  // A corner-connected color key, deliberately not a semantic segmentation model.
  function matte({source,rect},limit) {
    const [x,y,w,h]=rect, c=canvas(source.width),g=quality(c);
    const image=source.getContext('2d').getImageData(x,y,w,h), p=image.data;
    const seeds=[0,w-1,w*(h-1),w*h-1];
    const colors=seeds.filter(i=>p[i*4+3]>245).map(i=>[p[i*4],p[i*4+1],p[i*4+2]]);
    if(colors.length<3)return source;
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
    const most=colors.map(a=>colors.filter(b=>dist(a,b)<limit)).sort((a,b)=>b.length-a.length)[0];
    if(most.length<3)return source;
    const [r,g0,b]=[0,1,2].map(i=>most.reduce((v,a)=>v+a[i],0)/most.length);
    const seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
    let tail=0;
    function visit(i){
      if(seen[i])return;
      seen[i]=1;
      const a=i*4,dr=p[a]-r,dg=p[a+1]-g0,db=p[a+2]-b;
      const d=dr*dr+dg*dg+db*db;
      if(d>=limit*limit)return;
      const alpha=smooth((Math.sqrt(d)/limit-.46)/.54);
      p[a+3]=Math.round(p[a+3]*alpha);
      if(alpha>.06)for(let j=0;j<3;j++){
        const back=j===0?r:j===1?g0:b;
        p[a+j]=(p[a+j]-back*(1-alpha))/alpha;
      }
      queue[tail++]=i;
    }
    for(let i=0;i<w;i++){visit(i);visit(i+w*(h-1))}
    for(let i=0;i<h;i++){visit(i*w);visit(i*w+w-1)}
    for(let j=0;j<tail;j++){
      const i=queue[j];
      if(i%w)visit(i-1);
      if(i%w!==w-1)visit(i+1);
      if(i>=w)visit(i-w);
      if(i<w*(h-1))visit(i+w);
    }
    if(tail>w*h*.96 || tail<16)return source;
    g.putImageData(image,x,y);
    return c;
  }

  // Estimate a symmetric facial triangle on the visible content. This is a
  // contrast prior, not face recognition; three explicit clicks override it.
  function estimate(c) {
    const n=256, a=canvas(n), g=quality(a);
    g.drawImage(c,0,0,n,n);
    const p=g.getImageData(0,0,n,n).data;
    let top=n,left=n,right=0,bottom=0;
    const stride=n+1;
    const lum=new Float32Array(stride*stride),warm=new Float32Array(stride*stride);
    const sum2=new Float64Array(stride*stride),cool=new Float32Array(stride*stride);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=4*(y*n+x),j=(y+1)*stride+x+1;
      const [r,green,b,alpha]=[p[i],p[i+1],p[i+2],p[i+3]];
      if(alpha>92){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}
      const L=alpha<92?220:(r*.27+green*.6+b*.13);
      const k=alpha>200 && r>green-4 && green>b-12 && r>b+4 && r-b<135 && L>55?1:0;
      sum2[j]=sum2[j-1]+sum2[j-stride]-sum2[j-stride-1]+L*L;
      cool[j]=cool[j-1]+cool[j-stride]-cool[j-stride-1]+(alpha>180 && (b>r+22 || green>r+20) && L>30 ? 1:0);
      lum[j]=lum[j-1]+lum[j-stride]-lum[j-stride-1]+L;
      warm[j]=warm[j-1]+warm[j-stride]-warm[j-stride-1]+k;
    }
    const w=right-left+1,h=bottom-top+1;
    if(w<24||h<24)throw Error('image-area');
    const mid=(left+right)*.5;
    function avg(x,y,dx,dy,f=lum){
      const x0=clamp(Math.round(x-dx),0,n-1),x1=clamp(Math.round(x+dx),x0+1,n);
      const y0=clamp(Math.round(y-dy),0,n-1),y1=clamp(Math.round(y+dy),y0+1,n);
      return (f[y1*stride+x1]-f[y0*stride+x1]-f[y1*stride+x0]+f[y0*stride+x0])/((x1-x0)*(y1-y0));
    }
    const sd=(x,y,w,h)=>Math.sqrt(Math.max(0,avg(x,y,w,h,sum2)-avg(x,y,w,h)**2));
    const prior=Math.min(w*.32,h*.26);
    let best={s:-Infinity};
    for(let d=Math.max(12,Math.round(prior*.25));d<=Math.min(w*.57,h*.45);d+=2){
      const step=Math.max(1,Math.floor(d*.056));
      for(let y=Math.round(top+Math.max(d*.77,h*.075));y<top+h*.56;y+=step) {
        for(let x=Math.round(mid-w*.205);x<mid+w*.205;x+=step) {
          const u=x-d/2,v=x+d/2;
          if(u<left||v>right||y+d*.8>bottom)continue;
          const l=avg(u,y,d*.125,d*.095),r=avg(v,y,d*.125,d*.095);
          const cheek1=avg(u,y+.29*d,.21*d,.1*d),cheek2=avg(v,y+.29*d,.21*d,.1*d);
          const bridge=avg(x,y,d*.17,d*.1);
          const skin=avg(x,y+.35*d,d*.58,d*.24,warm);
          const surrounding=(avg(u-.255*d,y,.07*d,.055*d)+avg(v+.255*d,y,.07*d,.055*d))*.5;
          const lower=avg(x,y+.72*d,.17*d,.048*d);
          const lip=avg(x,y+.597*d,.13*d,.057*d);
          if(skin<.25||bridge<65)continue;
          const iris=(i)=>sd(i,y,.245*d,.188*d)-sd(i,y+.31*d,.145*d,.064*d)*.44+32*avg(i,y,.158*d,.175*d,cool);
          const lscore=iris(u),rscore=iris(v);
          const balance=Math.min(lscore,rscore)*.85+(lscore+rscore)*.28;
          const cheekNoise=sd(x,y+.32*d,.5*d,.123*d);
          const s=.23*(cheek1+cheek2)+.17*bridge+.1*surrounding
            -.365*(l+r)-.14*Math.abs(l-r)+skin*86+.35*(lower-lip)+balance-.68*cheekNoise
            +35*Math.min(avg(u,y+.29*d,.18*d,.11*d,warm),avg(v,y+.29*d,.18*d,.11*d,warm))
            +23*avg(x,y+.645*d,.25*d,.12*d,warm)
            -14*Math.abs(Math.log(d/prior))-55*Math.abs(x-mid)/w-105*Math.abs((y-top)/h-.27);
          if(s>best.s)best={x,y,d,s};
        }
      }
    }
    if(!(best.s>22))best={x:mid,y:top+.405*h,d:prior,s:0};
    const {x,y,d}=best;
    const refine=(cx,cy,ww,hh,rx,ry,bias)=>{
      let sum=Infinity,point;
      for(let q=-hh;q<=hh;q++)for(let t=-ww;t<=ww;t++){
        const m=avg(cx+t,cy+q,rx,ry)+bias*(Math.abs(t)/ww+Math.abs(q)/hh);
        if(m<sum){sum=m;point=[(cx+t)*4,(cy+q)*4]}
      }
      return point;
    };
    function center(point,isLip=false) {
      const [px,py]=point.map(v=>v/4), rw=d*(isLip?.28:.315),rh=d*(isLip?.124:.20);
      const skinTone=avg(x,y+.36*d,.22*d,.1*d);
      let sum=0,dx=0,dy=0;
      for(let j=Math.round(py-rh);j<=py+rh;j++)for(let k=Math.round(px-rw);k<=px+rw;k++){
        const i=4*(j*n+k);
        const darkness=(skinTone-(.27*p[i]+.6*p[i+1]+.13*p[i+2]));
        const dist=((k-px)/rw)**2+((j-py)/rh)**2;
        const weight=clamp((darkness-(isLip?12:25))/(isLip?45:68))*(1-smooth((dist-.48)/.69));
        sum+=weight;dx+=weight*(k+.5);dy+=weight*(j+.5);
      }
      return sum>1?[4*dx/sum,4*(dy/sum+(isLip?0:.017*d))]:point;
    }
    const eyeX=d*.5, ew=Math.ceil(.093*d),eh=Math.ceil(.08*d);
    const rightEye=refine(x-eyeX,y,ew,eh,.117*d,.105*d,17);
    const leftEye=refine(x+eyeX,y,ew,eh,.117*d,.105*d,17);
    let lip=[x*4,(y+d*.66)*4],peak=-Infinity;
    const centerX=x-.13*(leftEye[1]-rightEye[1]);
    for(let j=Math.round(y+d*.46);j<=y+d*.96;j++){
      for(let i=Math.floor(centerX-.12*d);i<=centerX+.12*d;i++){
        const shade=avg(i,j,.16*d,.026*d);
        const flank=Math.max(avg(i-.11*d,j,.065*d,.04*d),avg(i+.11*d,j,.065*d,.04*d));
        const score=Math.min(avg(i,j-.12*d,.16*d,.054*d),avg(i,j+.12*d,.16*d,.054*d))-.4*shade-.6*flank
          -40*Math.abs((i-centerX)/d)-27*Math.abs((j-y)/d-.67);
        if(score>peak){lip=[i*4,j*4];peak=score}
      }
    }
    const R=center(center(rightEye)),L=center(center(leftEye));
    R[0]-=.072*d;L[0]+=.072*d;R[1]-=.064*d;L[1]-=.064*d;
    const tilt=L[1]-R[1];
    if(Math.abs(tilt)<.20*d){R[1]+=tilt*.5;L[1]-=tilt*.5}
    return {...defaults(),right:R,left:L,mouth:center(lip,true)};
  }

  function reason(s) {
    const {d,cx,c,along,areas,mouthY}=faceInfo(s);
    if(!Number.isFinite(d)||d<32||d>630||c<.83)return 'eyes';
    if(s.lips&&(mouthY<d*.265||mouthY>1.48*d||Math.abs(along(...s.mouth)[0])>.67*d))return 'mouth';
    if(s.eyes && (areas.L.w+areas.R.w)>1.82*d)return 'width';
    if(s.eyes&&s.lips && mouthY<.56*(Math.max(areas.R.h,areas.L.h)+areas.M.h))return 'height';
    if(cx<0||cx>size||[...s.left,...s.right,...s.mouth].some(t=>!(t>=0&&t<=size)))return 'bounds';
    return '';
  }
  function extract(source,area) {
    const c=canvas(512,256),g=quality(c), [x,y]=area.center;
    const ax=area.w*1.52,ay=area.h*1.64;
    g.translate(256,128);g.scale(512/ax,256/ay);g.rotate(-Math.atan2(area.sn,area.c));
    g.drawImage(source,-x,-y,size,size);
    return c;
  }
  function place(g,src,a,scale){
    g.save();
    g.scale(scale,scale);g.translate(...a.center);g.rotate(Math.atan2(a.sn,a.c));
    g.drawImage(src,-a.w*.76,-a.h*.82,a.w*1.52,a.h*1.64);
    g.restore();
  }
  const rgb=(p,t=1)=>'rgb('+p.map(x=>Math.round(t*x)).join(',')+')';
  const luma=q=>q[0]*.27+q[1]*.6+q[2]*.13;

  // Keep whole pixels in the center of the feature. Inpaint slightly less
  // than we extract: soft overlap leaves no uncovered ring at rest.
  // A color prior from both cheeks keeps a fringe or hat that touches the
  // outer eye from turning the filled eyelid into a sample of hair color.
  function cheekColor(source,f){
    const c=canvas(64,16),g=quality(c);
    g.translate(32,0);g.scale(48/f.d,64/f.d);g.rotate(-Math.atan2(f.sn,f.c));
    g.drawImage(source,-f.cx,-f.cy-.29*f.d,size,size);
    const pix=g.getImageData(0,0,64,16).data,colors=[];
    for(let i=0;i<pix.length;i+=4)if(pix[i+3]>215)
      colors.push([pix[i],pix[i+1],pix[i+2]]);
    colors.sort((a,b)=>luma(a)-luma(b));
    return colors[Math.floor(colors.length*.6)];
  }
  function split(image,eye,reference,guard) {
    const g=image.getContext('2d'), patch=g.getImageData(0,0,512,256),p=patch.data;
    const plate=canvas(512,256),bg=plate.getContext('2d');
    const fill=bg.createImageData(512,256),q=fill.data;
    const radius=(x,y)=>Math.pow(Math.abs((x-256)/170)**(eye?2.65:2.15)+Math.abs((y-128)/78)**(eye?2.65:2.15),1/(eye?2.65:2.15));
    const skin=[],stroke=[];
    for(let y=4;y<256;y+=3)for(let x=4;x<512;x+=3){
      const i=(y*512+x)*4, r=radius(x,y);
      if(p[i+3]<198)continue;
      if(r<.74)stroke.push([p[i],p[i+1],p[i+2]]);
      if(r>1.075 && r<1.33 && y>68)skin.push([p[i],p[i+1],p[i+2],x,y]);
    }
    const sort=(a,b)=>luma(a)-luma(b);
    skin.sort(sort); stroke.sort(sort);
    const local=skin[Math.floor(skin.length*.57)]||reference||[255,222,203];
    const distance=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[2]-b[2]);
    const mid=reference&&distance(reference,local)>65?reference:local;
    const ink=stroke[Math.floor(stroke.length*(eye?.09:.025))]||[83,42,53];
    const hold=new Uint8Array(512*256);
    if(eye && guard) {
      // Trace overlapping bangs from the outside in, without crossing a
      // strong ink boundary into an iris or through the center of the eye.
      const queue=new Int32Array(hold.length);
      let tail=0;
      function add(t,prior) {
        if(hold[t])return;
        const x=t%512,y=t>>9,i=4*t,j=4*prior;
        if(p[i+3]<160||radius(x,y)<.73)return;
        const far=Math.abs(p[i]-mid[0])+Math.abs(p[i+1]-mid[1])+Math.abs(p[i+2]-mid[2]);
        if(y>62 && p[i]+p[i+1]+p[i+2]<265 && p[i]>p[i+2]-14)return;
        if(far<105||Math.max(Math.abs(p[i]-p[j]),Math.abs(p[i+1]-p[j+1]),Math.abs(p[i+2]-p[j+2]))>23)return;
        hold[t]=1;queue[tail++]=t;
      }
      for(let x=0;x<512;x++)add(x,x);
      for(let y=0;y<256;y++){add(512*y,512*y);add(512*y+511,512*y+511)}
      for(let k=0;k<tail;k++){
        const i=queue[k];
        if(i%512)add(i-1,i);
        if(i%512<511)add(i+1,i);
        if(i>=512)add(i-512,i);
        if(i<512*255)add(i+512,i);
      }
    }
    const tones=[[0,0],[512,0],[0,256],[512,256]].map(([x,y])=>{
      let sum=2,a=mid.map(v=>v*sum);
      for(const v of skin){
        const colorDelta=Math.abs(v[0]-mid[0])+Math.abs(v[1]-mid[1])+Math.abs(v[2]-mid[2]);
        const w=Math.exp(-((colorDelta/55)**2)-((x-v[3])/180)**2-((y-v[4])/114)**2);
        sum+=w;
        for(let i=0;i<3;i++)a[i]+=w*v[i];
      }
      return !sum?mid:a.map(t=>t/sum);
    });
    for(let y=0;y<256;y++)for(let x=0;x<512;x++){
      const i=(y*512+x)*4, r=radius(x,y);
      const k=i/4;
      const protect=eye && r<1.26 ? (4*hold[k]+hold[k-1]+hold[k+1]+hold[k-512]+hold[k+512])/8 : 0;
      p[i+3]*=(1-smooth((r-1.055)/.205))*(1-protect);
      if(r>1.09)continue;
      for(let j=0;j<3;j++)q[i+j]=mix(mix(tones[0][j],tones[1][j],x/512),mix(tones[2][j],tones[3][j],x/512),y/256);
      q[i+3]=255*(1-smooth((r-.91)/.17))*(1-protect);
    }
    g.putImageData(patch,0,0);bg.putImageData(fill,0,0);
    return {plate,ink};
  }
  function drawLash(c,side,ink){
    const g=c.getContext('2d');
    if(side==='L'){g.translate(512,0);g.scale(-1,1)}
    g.fillStyle=rgb(ink,Math.min(1,82/Math.max(luma(ink),1)));
    g.beginPath();g.moveTo(81,122);g.bezierCurveTo(156,170,298,185,416,131);
    g.bezierCurveTo(347,181,179,205,97,142);g.closePath();g.fill();
    g.beginPath();g.moveTo(158,158);g.quadraticCurveTo(112,163,93,153);g.lineTo(126,143);g.fill();
    g.beginPath();g.moveTo(179,172);g.quadraticCurveTo(143,178,128,172);g.lineTo(152,158);g.fill();
    return c;
  }
  function drawVoice(c,ink) {
    const g=c.getContext('2d'), lip=new Path2D();
    const grad=g.createLinearGradient(0,62,0,202);
    grad.addColorStop(0,'#461e30');grad.addColorStop(1,'#b75465');
    lip.moveTo(119,96);lip.bezierCurveTo(154,46,359,52,393,96);
    lip.bezierCurveTo(351,232,168,232,119,96);lip.closePath();
    g.fillStyle=grad;g.fill(lip);g.save();g.clip(lip);
    g.fillStyle='#ee8a8c';g.beginPath();g.ellipse(257,200,99,56,0,0,Math.PI*2);g.fill();
    g.fillStyle='#fff6ed';g.beginPath();g.ellipse(256,55,146,37,0,0,Math.PI*2);g.fill();
    g.restore();g.strokeStyle=rgb([ink[0]*.4+74,ink[1]*.22+24,ink[2]*.22+27]);
    g.lineWidth=6;g.stroke(lip);
    return c;
  }
  function paint(source,s,side=2048) {
    const f=faceInfo(s),base=canvas(side),bg=quality(base);
    bg.drawImage(source,0,0,side,side);bg.globalCompositeOperation='source-atop';
    const atlas=canvas(1024),ag=quality(atlas);
    const tiles={Portrait:base},cheek=cheekColor(source,f);
    for(const key of ['R','L','M']){
      const eye=key!=='M', area=f.areas[key];
      const show=eye?s.eyes:s.lips;
      const patch=show?extract(source,area):canvas(512,256);
      const alt=canvas(512,256);
      if(show){
        const {plate,ink}=split(patch,eye,cheek,s.guard);
        place(bg,plate,area,side/size);
        if(eye)drawLash(alt,key,ink);else drawVoice(alt,ink);
      }
      if(eye){
        tiles['Eye'+key]=patch;tiles['Lash'+key]=alt;
        const x=key==='L'?512:0;
        ag.drawImage(patch,x,0);ag.drawImage(alt,x,256);
      }else{
        tiles.Lips=patch;tiles.Voice=alt;
        ag.drawImage(patch,0,512);ag.drawImage(alt,512,512);
      }
    }
    bg.globalCompositeOperation='source-over';
    return {base,atlas,tiles};
  }
  // The hand atlas is interchangeable. Never read it from the original portrait.
  function handAtlas(img,s) {
    const c=canvas(1024),g=quality(c);
    for(const [id,[,,w,h,tx,ty]] of Object.entries(OnePic.pieces)){
      if(!s.upper && (id==='Cape'||id==='UpperSleeve'))continue;
      const cloth=['Cape','UpperSleeve','Forearm','Frill'].includes(id);
      g.save();
      if(s.mirror){g.translate(tx*2+w,0);g.scale(-1,1)}
      g.drawImage(img,tx,ty,w,h,tx,ty,w,h);
      g.restore();
      if(id==='Letter'||!(cloth?s.sleeveHue:s.skin))continue;
      const patch=g.getImageData(tx,ty,w,h),a=patch.data;
      const rad=s.sleeveHue*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad);
      for(let i=0;i<a.length;i+=4) {
        if(!a[i+3])continue;
        const r=a[i],b=a[i+2],l=.299*r+.587*a[i+1]+.114*b;
        if(cloth){
          const u=(b-l)*.492,v=(r-l)*.877;
          const p=cos*u-sin*v,q=sin*u+cos*v;
          a[i]=l+1.140*q;a[i+1]=l-.395*p-.581*q;a[i+2]=l+2.032*p;
        }else{
          for(let j=0;j<3;j++){
            const v=a[i+j];
            a[i+j]=s.skin<0?v*(1+s.skin*(1+j*.16)):v+(255-v)*s.skin*smooth(l/128);
          }
        }
      }
      g.putImageData(patch,tx,ty);
    }
    return c;
  }
  Object.assign(OnePic,{canvas,quality,defaults,normalized,matte,estimate,reason,paint,place,handAtlas});
})();
