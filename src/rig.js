/* SPDX-License-Identifier: MIT
 * Portrait rig in a 1024-unit square. All transforms, including the eyelids,
 * are sampled once and go through the same grids for preview and export.
 */
'use strict';
globalThis.OnePic = (() => {
  const size = 1024, margin = 48;
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const smooth = v => (v = clamp(v), v * v * (3 - 2 * v));
  const mix = (a, b, t) => a + (b - a) * t;
  const ids = {
    AngleX: [-30,30,0], AngleY: [-30,30,0], AngleZ: [-30,30,0],
    BodyAngleX: [-10,10,0], Breath: [0,1,0],
    EyeROpen: [0,1,1], EyeLOpen: [0,1,1], EyeBallX: [-1,1,0], EyeBallY: [-1,1,0],
    MouthOpenY: [0,1,0], MouthForm: [-1,1,0], HairFront: [-1,1,0],
    BrowRY: [-1,1,0], BrowLY: [-1,1,0], BrowSoft: [0,1,0]
  };
  const neutral = Object.fromEntries(Object.entries(ids).map(([k,v]) => [k, v[2]]));
  const span = [-64,-64,1152,1152];
  const tree = [], layers = [];
  function warp(id, parent, nx, ny, axes) {
    tree.push({id,parent,nx,ny,axes:axes.map(a => typeof a === 'string'
      ? [a,[...new Set(ids[a])].sort((x,y) => x-y)] : a)});
  }
  function mesh(id, parent, nx, ny, uv, fade=null) {
    layers.push({id,parent,nx,ny,uv,fade});
  }
  warp('Body',null,20,20,['BodyAngleX','Breath']);
  warp('Tilt','Body',28,28,['AngleZ']);
  warp('Face','Tilt',36,36,['AngleX','AngleY']);
  warp('Fringe','Face',28,28,['HairFront']);
  mesh('Portrait','Fringe',64,64,[0,0,0,1,1]);
  // Left/right mean the character's own side, never the viewer's.
  for (const [side,col] of [['R',0],['L',0.5]]) {
    const key = 'Eye'+side+'Open';
    warp('Eye'+side,'Face',16,10,[[key,[0,.32,.72,1]],'EyeBallX','EyeBallY']);
    warp('Lash'+side,'Face',8,4,[]);
    warp('Brow'+side,'Face',12,5,['Brow'+side+'Y','BrowSoft']);
    mesh('Eye'+side,'Eye'+side,16,12,[1,col,0,.5,.25],[key,[0,.12,.38,1],[0,0,1,1]]);
    mesh('Lash'+side,'Lash'+side,12,6,[1,col,.25,.5,.125],[key,[0,.12,.38,1],[1,1,0,0]]);
  }
  warp('Lips','Face',12,6,['MouthForm']);
  warp('Voice','Face',12,8,[['MouthOpenY',[0,.3,1]],'MouthForm']);
  mesh('Lips','Lips',16,8,[1,0,.375,.5,.125],['MouthOpenY',[0,.08,.32,1],[1,1,0,0]]);
  mesh('Voice','Voice',16,8,[1,.5,.375,.5,.125],['MouthOpenY',[0,.04,.32,1],[0,0,1,1]]);
  for (const [side,col] of [['R',0],['L',.5]])
    mesh('Brow'+side,'Brow'+side,16,6,[1,col,.5,.5,.125]);
  warp('Bangs','Fringe',26,15,['HairFront']);
  mesh('Bangs','Bangs',36,18,[1,0,.625,1,.375]);
  const spec = {size,span,ids,tree,layers};
  const grid = (nx,ny,fn) => {
    const out = new Float32Array((nx+1)*(ny+1)*2);
    let k = 0;
    for (let j=0;j<=ny;j++) for(let i=0;i<=nx;i++) {
      const [x,y] = fn(i/nx,j/ny);
      out[k++] = x; out[k++] = y;
    }
    return out;
  };
  function keys(axes) {
    let values = [[]];
    for (const [,vs] of axes) values=values.flatMap(a => vs.map(x=>a.concat(x)));
    return values;
  }
  function faceInfo(s) {
    const [rx,ry] = s.right, [lx,ly] = s.left;
    const d = Math.hypot(lx-rx,ly-ry), cx = (rx+lx)/2, cy = (ry+ly)/2;
    const c=(lx-rx)/d, sn=(ly-ry)/d;
    const along = (x,y) => [(x-cx)*c+(y-cy)*sn,(y-cy)*c-(x-cx)*sn];
    const from = (p,x,y) => [p[0]+c*x-sn*y,p[1]+sn*x+c*y];
    const mouthY = along(...s.mouth)[1];
    const widths = {R:d*.68*s.eyeWidth*s.rightScale,L:d*.68*s.eyeWidth*s.leftScale,M:d*.46*s.mouthWidth};
    const heights = {R:d*.45*s.eyeHeight*s.rightScale,L:d*.45*s.eyeHeight*s.leftScale,M:d*.225*s.mouthHeight};
    const areas = {};
    for(const [key,center] of [['R',s.right],['L',s.left],['M',s.mouth]]) {
      const w=widths[key],h=heights[key];
      areas[key]={center,w,h,c,sn,at:(u,v)=>from(center,(u-.5)*w*1.52,(v-.5)*h*1.64)};
    }
    // Eye-line coordinates keep the hair, brow and eye UVs registered on tilted art.
    function zone(center,w,h) {
      return {center,w:w/1.52,h:h/1.64,c,sn,at:(u,v)=>from(center,(u-.5)*w,(v-.5)*h)};
    }
    for(const side of ['R','L'])
      areas['Brow'+side]=zone(from(s[side==='R'?'right':'left'],0,-.325*d),.99*d,.58*d);
    areas.Bangs=zone(from([cx,cy],0,-.17*d),2.4*d,1.2*d);
    return {d,cx,cy,c,sn,from,along,areas,mouthY};
  }

  function compile(s) {
    const f=faceInfo(s),{d,cx,cy,along,areas,mouthY}=f;
    const headRadius=d*1.24*s.headSize;
    const turn=s.strength, neck=cy+Math.max(mouthY+d*.44,d*.94);
    const head=(x,y) => {
      const [u,v]=along(x,y);
      const q=Math.hypot(u/headRadius, v/(v<0 ? headRadius*1.42 : Math.max(neck-cy,d*.88)));
      return 1-smooth((q-.72)/.65);
    };
    const field={
      Body(x,y,a,b) {
        const weight=smooth((1024-y)/Math.max(200,1024-cy));
        const rib=Math.exp(-(((y-neck)/Math.max(84,1.04*d))**2));
        return [x+turn*(a/10*d*.107*weight+(x-cx)*.01*b*rib),y-b*turn*(3.9*weight+2.5*rib)];
      },
      Tilt(x,y,a) {
        const t=-a/30*.091*turn*head(x,y), ct=Math.cos(t), st=Math.sin(t);
        return [cx+(x-cx)*ct-(y-neck)*st,neck+(y-neck)*ct+(x-cx)*st];
      },
      Face(x,y,a,b) {
        // Eyes move together; longitude changes the distance to each cheek.
        const [u,v]=along(x,y);
        const h=head(x,y)*turn, yaw=a/30, pitch=b/30;
        const depth=Math.exp(-((u/(.9*headRadius))**2+(v/(1.42*d))**2));
        // The midline and chin travel together. Keep the yaw displacement
        // even in u so opposite turns exchange the near/far cheek widths.
        const jaw=smooth((v/d-.30)/.66);
        const rim=smooth((Math.abs(u)/d-.22)/.50);
        const mid=.052+.088*depth;
        const du=d*h*yaw*mix(mid,.122,jaw)
          +d*(s.jawBias||0)*rim*smooth((v/d+.09)/.35)*(1-smooth((v/d-.64)/.4))*head(x,y);
        const dv=-d*h*pitch*(.040+.063*depth);
        return [x+f.c*du-f.sn*dv,y+f.sn*du+f.c*dv];
      },
      Fringe(x,y,a) {
        const [u,v]=along(x,y);
        const ends=smooth((Math.abs(u)/d-1.04)/.36)*smooth((v/d+1.14)/1.33);
        const fringe=(1-smooth((v/d+.89)/.28))*smooth((v/d+1.72)/.94);
        return [x+a*turn*s.hair*d*(.042*ends+.017*fringe),y];
      },
      Bangs(u,v,lag) {
        const rooted=smooth((v-.16)/.57)*(1-smooth((v-.79)/.19));
        const edge=1-smooth((Math.abs(u-.5)-.30)/.155);
        const dx=lag*s.hair*turn*rooted*edge;
        return areas.Bangs.at(u+dx*(.012+.004*Math.cos(14*u)),v+dx*.003);
      },
      Lips(u,v,smile) {
        const x=u-.5;
        return areas.M.at(.5+x*(1+.1*smile),v-.145*smile*(x*2)**2);
      },
      Voice(u,v,open,smile) {
        const x=u-.5;
        return areas.M.at(.5+x*(1+.18*smile),.47+(v-.47)*(.1+.90*open)+.078*open-.16*smile*(x*2)**2);
      }
    };
    for (const side of ['R','L']) {
      const area=areas[side];
      field['Lash'+side]=area.at;
      field['Brow'+side]=(u,v,b,soft)=>{
        const outer=(side==='R'?-1:1)*(u-.5);
        const rise=b*(.074+.022*Math.sin(Math.PI*u))+soft*(.042-.225*outer);
        return areas['Brow'+side].at(u,v-rise);
      };
      field['Eye'+side]=(u,v,o,gx,gy)=>{
        const focus=Math.sin(u*Math.PI)**4*Math.sin(v*Math.PI)**4;
        const h=.14+.86*o;
        return area.at(u+.071*gx*focus,.62+(v-.62)*h-.054*gy*focus*h);
      };
    }
    const grids={};
    for(const n of tree) {
      const body=['Body','Tilt','Face','Fringe'].includes(n.id);
      grids[n.id]=keys(n.axes).map(args=>grid(n.nx,n.ny,(u,v)=>{
        const [x,y]=body?[u*span[2]+span[0],v*span[3]+span[1]]:[u,v];
        const p=field[n.id](x,y,...args);
        if(!p.every(Number.isFinite))throw Error('Invalid geometry: '+n.id);
        return !n.parent?p:[(p[0]-span[0])/span[2],(p[1]-span[1])/span[3]];
      }));
    }
    if(s.letter){
      const extra=OnePic.compileHand(s,f);
      Object.assign(grids,extra);
    }
    return {grids,settings:s,spec:s.letter?OnePic.letterSpec:spec};
  }

  function interval(values,x) {
    let i=0;
    while(i<values.length-2 && x>values[i+1])i++;
    return [i,clamp((x-values[i])/(values[i+1]-values[i]))];
  }
  function sample(axes,values,p,out) {
    out.fill(0);
    function walk(k,index,w) {
      if(!w)return;
      if(k===axes.length){
        const a=values[index];for(let j=0;j<out.length;j++)out[j]+=a[j]*w;
        return;
      }
      const [id,points]=axes[k], [i,r]=interval(points,p[id]);
      walk(k+1,index*points.length+i,w*(1-r));
      walk(k+1,index*points.length+i+1,w*r);
    }
    walk(0,0,1);
  }
  function apply(n,pts,dst) {
    const g=n.now,nx=n.nx,ny=n.ny,stride=(nx+1)*2;
    for(let k=0;k<pts.length;k+=2) {
      const u=pts[k]*nx,v=pts[k+1]*ny;
      const i=clamp(Math.floor(u),0,nx-1),j=clamp(Math.floor(v),0,ny-1);
      const a=u-i,b=v-j, t=j*stride+i*2;
      for(let q=0;q<2;q++){
        const m=t+q,r=m+stride;
        dst[k+q]=mix(mix(g[m],g[m+2],a),mix(g[r],g[r+2],a),b);
      }
    }
  }
  class Player{
    constructor(rig) {
      this.rig=rig;
      const {tree,layers}=rig.spec;
      this.nodes=Object.fromEntries(tree.map(n=>[n.id,{...n,now:new Float32Array(rig.grids[n.id][0].length)}]));
      this.meshes=layers.map(m=>{
        const local=grid(m.nx,m.ny,(u,v)=>m.id==='Portrait'?[(u*size-span[0])/span[2],(v*size-span[1])/span[3]]:[u,v]);
        return {...m,local,world:new Float32Array(local.length),opacity:1};
      });
    }
    pose(values) {
      const p={...neutral,...this.rig.spec.handRest,...this.rig.spec.freeRest,...values};
      for(const def of this.rig.spec.tree) {
        const n=this.nodes[def.id];
        sample(n.axes,this.rig.grids[n.id],p,n.now);
        if(n.parent)apply(this.nodes[n.parent],n.now,n.now);
      }
      for(const m of this.meshes){
        if(m.fade){
          const [id,x,y]=m.fade,[i,r]=interval(x,p[id]);
          m.opacity=mix(y[i],y[i+1],r);
        }
        if(m.opacity>0)apply(this.nodes[m.parent],m.local,m.world);
      }
      return this.meshes;
    }
  }
  return {spec,neutral,size,margin,faceInfo,compile,Player,clamp,mix,smooth,keys,grid};
})();
