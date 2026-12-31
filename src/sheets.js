/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  const O=OnePic;
  function partBox(id) {
    if(id==='all')return [0,0,1024,1024];
    const [,,w,h,x,y]=O.pieces[id];
    return [x,y,w,h];
  }
  function part(sheet,id) {
    const [x,y,w,h]=partBox(id);
    const out=O.canvas(w,h);
    out.getContext('2d').drawImage(sheet,x,y,w,h,0,0,w,h);
    return out;
  }
  function replace(sheet,id,image) {
    const [x,y,w,h]=partBox(id);
    if(image.width!==w||image.height!==h)throw Error('sheetSize');
    const out=part(sheet,'all'),g=out.getContext('2d');
    g.clearRect(x,y,w,h);g.drawImage(image,x,y);
    return out;
  }
  async function readTile(input,id) {
    if(input.size>8*1024*1024)throw Error('sheetSize');
    const head=new DataView(await input.slice(0,24).arrayBuffer());
    const [,,w,h]=partBox(id);
    if(head.byteLength!==24||head.getUint32(0)!==0x89504e47||head.getUint32(4)!==0x0d0a1a0a||
      head.getUint32(16)!==w||head.getUint32(20)!==h)throw Error('sheetSize');
    const url=URL.createObjectURL(input);
    try{
      const img=new Image();img.src=url;await img.decode();
      const c=O.canvas(w,h);c.getContext('2d').drawImage(img,0,0);
      return c;
    } finally {URL.revokeObjectURL(url)}
  }
  function erase(g,strokes) {
    g.save();
    g.scale(g.canvas.width/1024,g.canvas.height/1024);
    g.globalCompositeOperation='destination-out';g.lineCap='round';g.lineJoin='round';
    for(const [size,x,y,...points] of strokes){
      g.lineWidth=size;
      if(!points.length){
        g.beginPath();g.arc(x,y,size/2,0,2*Math.PI);g.fill();continue;
      }
      g.beginPath();g.moveTo(x,y);
      for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
      g.stroke();
    }
    g.restore();
  }
  function maskPlate(source,strokes) {
    const plate=O.canvas(source.width);
    const g=plate.getContext('2d');g.drawImage(source,0,0);erase(g,strokes);
    return plate;
  }
  function projectExtras(data){
    const strokes=data.strokes??[],letterBody=data.letterBody??'';
    if(!Array.isArray(strokes)||strokes.length>3000||typeof letterBody!=='string'||letterBody.length>420)
      throw Error('invalid');
    let points=0;
    for(const s of strokes){
      if(!Array.isArray(s)||s.length<3||s.length%2!==1||s[0]<4||s[0]>140||
        !s.every(n=>Number.isFinite(n)&&n>=0&&n<=1024)||(points+=s.length)>500000)throw Error('invalid');
    }
    return {strokes,letterBody};
  }
  Object.assign(O,{partBox,part,replace,readTile,erase,maskPlate,projectExtras});
})();
