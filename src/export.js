/* SPDX-License-Identifier: MIT
 * No CDN dependency. Small ZIP writer and uncompressed RGB/8 layered PSD.
 */
'use strict';
(() => {
  const {size,faceInfo,canvas,quality,place}=OnePic;
  const utf8=new TextEncoder();
  const bytes=x=>typeof x==='string'?utf8.encode(x):x;
  const big=(n,size)=>{
    const b=new Uint8Array(size);
    for(let i=size-1;i>=0;i--,n>>>=8)b[i]=n&255;
    return b;
  };
  const word=x=>big(x,2),long=x=>big(x,4);
  const le=x=>long(x).reverse(),short=x=>word(x).reverse();
  const crcTable=Uint32Array.from({length:256},(_,n)=>{
    for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);
    return n;
  });
  function crc32(data){
    let c=0xffffffff;
    for(const x of data)c=(c>>>8)^crcTable[(c^x)&255];
    return (c^0xffffffff)>>>0;
  }
  async function zip(files) {
    const body=[],dir=[];
    let offset=0;
    for(const [name,value] of Object.entries(files)) {
      const data=bytes(value),key=utf8.encode(name);
      let payload=data,method=0;
      if(!name.endsWith('.png') && typeof CompressionStream==='function'){
        try {
          const stream=new Blob([data]).stream().pipeThrough(new CompressionStream('deflate-raw'));
          const compressed=new Uint8Array(await new Response(stream).arrayBuffer());
          if(compressed.length<data.length){payload=compressed;method=8}
        } catch { /* A stored entry works on older engines too. */ }
      }
      const fields=[short(20),short(0x0800),short(method),short(0),short(33),le(crc32(data)),
        le(payload.length),le(data.length),short(key.length),short(0)];
      body.push(le(0x04034b50),...fields,key,payload);
      dir.push(le(0x02014b50),short(20),...fields,short(0),short(0),short(0),le(0),le(offset),key);
      offset+=30+key.length+payload.length;
    }
    const count=Object.keys(files).length,length=dir.reduce((n,a)=>n+a.length,0);
    return new Blob([...body,...dir,le(0x06054b50),le(0),short(count),short(count),le(length),le(offset),short(0)],
      {type:'application/zip'});
  }
  function png(c) {
    return new Promise((resolve,reject)=>c.toBlob(blob=>{
      if(!blob)return reject(Error('PNG encode'));
      blob.arrayBuffer().then(b=>resolve(new Uint8Array(b)),reject);
    },'image/png'));
  }
  async function exportModel(rig,art) {
    const files={};
    for(const [key,value] of Object.entries(rig.spec.freeRest?OnePic.body.runtime(rig):OnePic.runtime(rig.spec)))
      files['OnePicLive/'+key]=JSON.stringify(value);
    files['OnePicLive/Portrait.moc3']=await OnePic.moc(rig);
    files['OnePicLive/textures/portrait.png']=await png(art.base);
    files['OnePicLive/textures/face.png']=await png(art.atlas);
    if(rig.spec.handRest||rig.spec.freeRest)files['OnePicLive/textures/hand.png']=await png(art.hand);
    return zip(files);
  }

  function planes(img) {
    const {data}=img.getContext('2d').getImageData(0,0,img.width,img.height);
    return [0,1,2,3].map(j=>{
      const a=new Uint8Array(img.width*img.height);
      for(let i=0;i<a.length;i++)a[i]=data[i*4+j];
      return a;
    });
  }
  function psd(s,art,rig) {
    const spec=rig?.spec||OnePic.spec;
    let handMeshes,sheet;
    if(spec.handRest){
      sheet=OnePic.premult(art.hand);
      handMeshes=new Map(new OnePic.Player(rig).pose({}).map(m=>[m.id,m]));
    }
    const areas=faceInfo(s).areas,side=art.base.width,ratio=side/size;
    const flat=canvas(side),ctx=quality(flat);
    const records=[],pixels=[];
    for(const layer of spec.layers) {
      const name=layer.id,alt=name.startsWith('Lash')||name==='Voice';
      let x=0,y=0,c=art.tiles[name];
      if(layer.uv[0]===2) {
        ({x,y,c}=OnePic.sheetLayer(handMeshes.get(name),sheet,ratio));
      }else if(name!=='Portrait') {
        const a=areas[name]||areas[name.startsWith('Eye')||name.startsWith('Lash')?name.at(-1):'M'];
        const pts=[a.at(0,0),a.at(1,0),a.at(0,1),a.at(1,1)];
        const xs=pts.map(p=>p[0]*ratio),ys=pts.map(p=>p[1]*ratio);
        x=Math.floor(Math.min(...xs));y=Math.floor(Math.min(...ys));
        const image=canvas(Math.ceil(Math.max(...xs))-x,Math.ceil(Math.max(...ys))-y);
        const g=quality(image);g.translate(-x,-y);place(g,c,a,ratio);
        c=image;
      }
      if(!alt)ctx.drawImage(c,x,y);
      const length=c.width*c.height+2;
      const label=utf8.encode(name),pad=new Uint8Array((4-(label.length+1)%4)%4);
      const props=[long(0),long(0),Uint8Array.of(label.length),label,pad];
      const record=new Blob([long(y),long(x),long(y+c.height),long(x+c.width),word(4),
        ...[0,1,2,-1].flatMap(id=>[word(id),long(length)]),
        '8BIMnorm',Uint8Array.of(255,0,alt?10:8,0),long(9+label.length+pad.length),...props]);
      records.push(record);
      pixels.push(new Blob(planes(c).flatMap(p=>[word(0),p])));
    }
    const layers=new Blob([word(-records.length),...records,...pixels]);
    const pad=layers.size%2;
    const info=new Blob([long(layers.size+pad),layers,new Uint8Array(pad),long(0)]);
    return new Blob(['8BPS',word(1),new Uint8Array(6),word(4),long(side),long(side),word(8),word(3),
      long(0),long(0),long(info.size),info,word(0),...planes(flat)],
      {type:'image/vnd.adobe.photoshop'});
  }
  // Encode JSON as data, never as markup or executable strings. Include
  // only the finished textures, not the undecorated project or input name.
  async function interactive(settings,art,body,lang) {
    if(!settings.letter||!art.hand)throw Error('Letter rig required');
    const compressed=Uint8Array.from(atob(OnePic.theater),ch=>ch.charCodeAt(0));
    const text=await new Response(new Blob([compressed]).stream()
      .pipeThrough(new DecompressionStream('deflate'))).text();
    const [head,tail]=text.split('@@PACKAGE@@');
    const images=[art.base,art.atlas,art.hand].map(c=>c.toDataURL('image/png'));
    const json=JSON.stringify({settings,images,body,lang}).replace(/</g,'\\u003c');
    return new Blob([head,json,tail],{type:'text/html;charset=utf-8'});
  }
  function download(blob,filename) {
    const a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.href=url;a.download=filename;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  Object.assign(OnePic,{exportModel,png,zip,psd,download,interactive});
})();
