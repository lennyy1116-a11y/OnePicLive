/* SPDX-License-Identifier: MIT
 * Local GLB 2.0 / VRM joint positions only. No mesh, texture or URI loader.
 */
'use strict';
(() => {
  function check(ok) {
    if (!ok) throw Error('reference');
  }
  const index = (i,n) => Number.isInteger(i) && i>=0 && i<n;

  function unpack(buffer) {
    const file = ArrayBuffer.isView(buffer)
      ? new DataView(buffer.buffer,buffer.byteOffset,buffer.byteLength) : new DataView(buffer);
    const u32 = p => file.getUint32(p,true);
    check(u32(0)===0x46546c67 && u32(4)===2 && u32(8)===file.byteLength);
    let doc, bin;
    for (let p=12; p<file.byteLength;) {
      const size=u32(p), type=u32(p+4), start=file.byteOffset+p+8;
      check(size%4===0 && p+8+size<=file.byteLength);
      if (p===12) {
        check(type===0x4e4f534a && size<=16*1024*1024);
        const json=new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(file.buffer,start,size));
        doc=JSON.parse(json,(key,value) => {
          check(key!=='uri');
          return value;
        });
      } else if (type===0x004e4942) {
        check(!bin && p===20+u32(12));
        bin=new DataView(file.buffer,start,size);
      } else check(type!==0x4e4f534a);
      p+=8+size;
    }
    check(doc?.asset?.version==='2.0' && (doc.asset.minVersion ?? '2.0')==='2.0');
    const buffers=doc.buffers ?? [];
    check(Array.isArray(buffers) && buffers.length<=1);
    if (buffers.length) {
      const n=buffers[0].byteLength;
      check(bin && Number.isInteger(n) && n>=0 && n<=bin.byteLength && bin.byteLength-n<=3);
      bin=new DataView(bin.buffer,bin.byteOffset,n);
    } else check(!bin?.byteLength);
    return {doc,bin};
  }

  const aliases=new Map();
  function alias(bone,...names) {
    for (const name of [bone,...names]) aliases.set(name.toLowerCase(),bone);
  }
  alias('hips','pelvis','hip');
  alias('spine','spine01');
  alias('chest','spine1','spine001','spine02');
  alias('upperChest','spine2','spine002','spine03');
  alias('neck','neck01');
  alias('head');
  for (const side of ['left','right']) {
    function limb(bone,...names) {
      const key=side+bone;
      for (const name of [bone,...names]) {
        alias(key,side+name,side[0]+name,name+side,name+side[0]);
      }
    }
    limb('Shoulder','clavicle');
    limb('UpperArm','arm');
    limb('LowerArm','forearm');
    limb('Hand','wrist');
    limb('UpperLeg','upleg','thigh');
    limb('LowerLeg','leg','shin','calf');
    limb('Foot','ankle');
    limb('Toes','toe','toebase','ball');
    // Keep explicit metacarpals and tips; numbered digit chains use 1..4.
    for (const digit of ['Thumb','Index','Middle','Ring','Little','Pinky']) {
      const name=digit==='Pinky'?'Little':digit;
      limb(name+'Metacarpal',digit+'Metacarpal','hand'+digit+'Metacarpal','hand'+digit+'Arch');
      for (const [j,part] of ['Proximal','Intermediate','Distal','Tip'].entries()) {
        const n=j+1;
        limb(name+part,digit+part,'hand'+digit+part,digit+n,digit+'0'+n,'hand'+digit+n,'f'+digit+'0'+n);
      }
    }
  }
  const standard=new Set(aliases.values());
  function byName(name) {
    const key=name.toLowerCase().split(/[|:/]/).pop().replace(/[^a-z0-9]/g,'')
      .replace(/^(?:armature|def)/,'').replace(/^(?:mixamorig\d*|(?:valvebiped)?bip\d+|jbipc?)/,'');
    return aliases.get(key);
  }

  function skeleton(doc,nodes) {
    const parent=new Int32Array(nodes.length).fill(-1), order=[];
    for (const [i,node] of nodes.entries()) {
      check(node && typeof node==='object' && !Array.isArray(node));
      const children=node.children ?? [];
      check(Array.isArray(children));
      for (const child of children) {
        check(index(child,nodes.length) && parent[child]===-1);
        parent[child]=i;
      }
    }
    // Parent-first traversal also rejects cycles, without recursive descent.
    for (let i=0;i<nodes.length;i++) if (parent[i]===-1) order.push(i);
    for (const i of order) for (const child of nodes[i].children ?? []) order.push(child);
    check(order.length===nodes.length);

    const bones=new Map(), assigned=new Set();
    function bind(bone,node) {
      if (!standard.has(bone)) return;
      check(index(node,nodes.length) && !assigned.has(node) && !bones.has(bone));
      assigned.add(node);
      bones.set(bone,node);
    }
    const modern=doc.extensions?.VRMC_vrm?.humanoid?.humanBones;
    const legacy=doc.extensions?.VRM?.humanoid?.humanBones;
    if (modern!==undefined) {
      check(modern && typeof modern==='object' && !Array.isArray(modern));
      for (const [bone,info] of Object.entries(modern)) bind(bone,info.node);
    } else if (legacy!==undefined) {
      check(Array.isArray(legacy));
      for (const {bone,node} of legacy) bind(bone,node);
    }
    // Prefer an actual joint over a mesh or controller with the same name.
    function named(i) {
      check(index(i,nodes.length));
      if (assigned.has(i)) return;
      const key=byName(nodes[i].name ?? '');
      if (key && !bones.has(key)) bind(key,i);
    }
    for (const skin of doc.skins ?? []) {
      check(Array.isArray(skin.joints));
      for (const i of skin.joints) named(i);
    }
    for (let i=0;i<nodes.length;i++) named(i);
    if (bones.size<2) throw Error('skeleton');
    const used=new Set(bones.values());
    for (const i of used) if (parent[i]!==-1) used.add(parent[i]);
    check(used.size<=1024);
    return {bones,parent,order:order.filter(i=>used.has(i))};
  }

  function vector(v,n) {
    check(Array.isArray(v) && v.length===n && v.every(Number.isFinite));
    return v;
  }
  function unit(q) {
    const length=Math.hypot(...q);
    check(length>0 && Number.isFinite(length));
    return q.map(x=>x/length);
  }
  // glTF stores column-major matrices; scale the rotation columns, not the rows.
  function local(node) {
    const {matrix,translation,rotation,scale}=node;
    if (matrix!==undefined) {
      check(translation===undefined && rotation===undefined && scale===undefined);
      check(matrix[3]===0 && matrix[7]===0 && matrix[11]===0 && matrix[15]===1);
      return vector(matrix,16);
    }
    const [tx,ty,tz]=vector(translation ?? [0,0,0],3);
    const [x,y,z,w]=unit(vector(rotation ?? [0,0,0,1],4));
    const [a,b,c]=vector(scale ?? [1,1,1],3);
    return [
      a*(1-2*(y*y+z*z)),a*2*(x*y+w*z),a*2*(x*z-w*y),0,
      b*2*(x*y-w*z),b*(1-2*(x*x+z*z)),b*2*(y*z+w*x),0,
      c*2*(x*z+w*y),c*2*(y*z-w*x),c*(1-2*(x*x+y*y)),0,
      tx,ty,tz,1
    ];
  }
  function multiply(a,b) {
    const out=new Array(16);
    for (let i=0;i<16;i+=4) for (let j=0;j<4;j++) {
      out[i+j]=a[j]*b[i]+a[j+4]*b[i+1]+a[j+8]*b[i+2]+a[j+12]*b[i+3];
    }
    return out;
  }

  const formats=new Map([
    [5126,[4,'getFloat32',0]], [5120,[1,'getInt8',127]], [5121,[1,'getUint8',255]],
    [5122,[2,'getInt16',32767]], [5123,[2,'getUint16',65535]]
  ]);
  // Decode only accessors used by a skeletal channel. Shared time axes are read once.
  function accessorReader(doc,bin) {
    const cache=new Map();
    let budget=8*1024*1024; // float components, independent of the size of the mesh
    function layout(source,count,bytes,width,packed=false) {
      check(Array.isArray(doc.bufferViews) && index(source.bufferView,doc.bufferViews.length));
      const view=doc.bufferViews[source.bufferView], start=view.byteOffset ?? 0, offset=source.byteOffset ?? 0;
      const size=width*bytes, stride=view.byteStride ?? size;
      check(view.buffer===0 && !view.extensions?.EXT_meshopt_compression);
      check(index(start,bin.byteLength) && Number.isInteger(view.byteLength) && start+view.byteLength<=bin.byteLength);
      check(index(offset,view.byteLength) && offset%bytes===0 && (start+offset)%bytes===0);
      if (view.byteStride!==undefined) {
        check(!packed && Number.isInteger(stride) && stride>=size && stride<=252 && stride%4===0);
      }
      check(offset+(count-1)*stride+size<=view.byteLength);
      return i=>start+offset+i*stride;
    }
    return (id,width) => {
      check(bin && Array.isArray(doc.accessors) && index(id,doc.accessors.length));
      const a=doc.accessors[id], count=a.count;
      check(a.type===(width===1?'SCALAR':'VEC'+width));
      if (cache.has(id)) return cache.get(id);
      check(formats.has(a.componentType));
      const [bytes,get,max]=formats.get(a.componentType);
      check(max ? width===4 && a.normalized===true : !a.normalized);
      check(Number.isInteger(count) && count>0 && count*width<=budget);
      budget-=count*width;
      const base=a.bufferView===undefined ? null : layout(a,count,bytes,width);
      check(base || (a.sparse && a.byteOffset===undefined));
      const data=new Float32Array(count*width);
      function copy(i,p) {
        for (let k=0;k<width;k++) {
          const x=bin[get](p+k*bytes,true);
          check(Number.isFinite(x));
          data[i*width+k]=max ? Math.max(-1,x/max) : x;
        }
      }
      if (base) for (let i=0;i<count;i++) copy(i,base(i));
      if (a.sparse!==undefined) {
        const {count:n,indices,values}=a.sparse;
        const bits=({5121:8,5123:16,5125:32})[indices.componentType];
        check(Number.isInteger(bits) && Number.isInteger(n) && n>0 && n<=count);
        const pos=layout(indices,n,bits/8,1,true), val=layout(values,n,bytes,width,true);
        let prev=-1;
        for (let j=0;j<n;j++) {
          const i=bin['getUint'+bits](pos(j),true);
          check(i>prev && i<count);
          copy(i,val(j));
          prev=i;
        }
      }
      if (width===1) check(data.every((x,i)=>x>=0 && (!i || x>data[i-1])));
      cache.set(id,data);
      return data;
    };
  }

  function slerp(a,b,f) {
    a=unit(a);
    b=unit(b);
    let dot=a.reduce((sum,x,k)=>sum+x*b[k],0);
    if (dot<0) { b=b.map(x=>-x); dot=-dot; }
    if (dot>.9995) return a.map((x,k)=>x+f*(b[k]-x)); // normalized in local()
    const angle=Math.acos(dot), d=Math.sin(angle);
    const left=Math.sin((1-f)*angle)/d, right=Math.sin(f*angle)/d;
    return a.map((x,k)=>x*left+b[k]*right);
  }

  function sampler(times,data,width,mode='LINEAR') {
    const cubic=mode==='CUBICSPLINE', stride=width*(cubic?3:1);
    check(mode==='STEP' || mode==='LINEAR' || (cubic && times.length>=2));
    check(data.length===times.length*stride);
    return t => {
      let i=0, end=times.length;
      while (i+1<end) {
        const mid=(i+end)>>1;
        if (times[mid]<=t) i=mid; else end=mid;
      }
      const start=i*stride+(cubic?width:0), next=start+stride;
      const a=Array.from(data.subarray(start,start+width));
      if (mode==='STEP' || t<=times[i] || i+1===times.length) return a;
      const dt=times[i+1]-times[i], f=(t-times[i])/dt;
      if (cubic) {
        // Each key stores [in tangent, value, out tangent], in units per second.
        const g=1-f, h=f*f*(3-2*f);
        return a.map((x,k)=>x*(1-h)+data[next+k]*h
          +dt*f*g*(g*data[start+width+k]-f*data[next-width+k]));
      }
      const b=Array.from(data.subarray(next,next+width));
      return width===4 ? slerp(a,b,f) : a.map((x,k)=>x+f*(b[k]-x));
    };
  }

  function animation(doc,bin,nodes,order) {
    const tracks=[], active=new Set(order), bound=new Set();
    const animations=doc.animations ?? [];
    check(Array.isArray(animations));
    if (!animations.length) return {tracks,duration:0};
    const {channels,samplers}=animations[0], read=accessorReader(doc,bin);
    check(Array.isArray(channels) && channels.length && Array.isArray(samplers));
    let duration=0;
    for (const ch of channels) {
      const {node,path}=ch.target;
      if (path==='weights') continue;
      check(index(node,nodes.length) && index(ch.sampler,samplers.length));
      check(['translation','rotation','scale'].includes(path) && nodes[node].matrix===undefined);
      if (!active.has(node)) continue;
      const key=node+':'+path;
      check(!bound.has(key));
      bound.add(key);
      const s=samplers[ch.sampler], width=path==='rotation'?4:3;
      const times=read(s.input,1), data=read(s.output,width);
      duration=Math.max(duration,times.at(-1));
      tracks.push({node,path,sample:sampler(times,data,width,s.interpolation)});
    }
    return {tracks,duration:Math.min(duration,20)};
  }

  function readReference(buffer) {
    try {
      const {doc,bin}=unpack(buffer);
      const nodes=doc.nodes ?? [];
      check(Array.isArray(nodes) && nodes.length<=65536);
      const {bones,parent,order}=skeleton(doc,nodes);
      const {tracks,duration}=animation(doc,bin,nodes,order);
      const frames=[], world=[], matrices=[];
      for (const i of order) matrices[i]=local(nodes[i]);
      const moving=new Set(tracks.map(track=>track.node));
      // Compare on the file's float32 time grid, but expose exact 24 Hz ticks.
      const fps=24, nearest=Math.round(duration*fps);
      const last=Math.fround(nearest/fps)===duration ? nearest : Math.ceil(duration*fps);
      for (let frame=0;frame<=last;frame++) {
        const t=frame===last ? duration : frame/fps, time=Math.fround(t), points={};
        for (const {node,path,sample} of tracks) nodes[node][path]=sample(time);
        for (const i of order) {
          const m=moving.has(i) ? local(nodes[i]) : matrices[i];
          world[i]=parent[i]<0 ? m : multiply(world[parent[i]],m);
        }
        for (const [name,i] of bones) points[name]=vector(world[i].slice(12,15),3);
        frames.push({t,points});
      }
      return {duration,frames};
    } catch (e) {
      throw Error(e.message==='skeleton'?'skeleton':'reference');
    }
  }

  // Face +Z at yaw 0 (+X is screen right). Never exchange anatomical sides.
  function projectReference(points,yawDeg=0) {
    const yaw=yawDeg*Math.PI/180, c=Math.cos(yaw), s=Math.sin(yaw);
    check(Number.isFinite(yaw));
    return Object.fromEntries(Object.entries(points).map(([name,p])=>{
      const [x,y,z]=vector(p,3);
      return [name,[x*c+z*s,0-y]];
    }));
  }
  Object.assign(globalThis.OnePic,{readReference,projectReference});
})();
