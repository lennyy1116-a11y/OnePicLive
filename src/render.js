/* SPDX-License-Identifier: MIT
 * Same vertices in WebGL and on a CPU-only/offline machine. No SDK needed.
 */
'use strict';
(() => {
  const {grid}=OnePic,spec=OnePic.letterSpec||OnePic.spec;
  const surfaces=[...spec.layers,...(OnePic.freeSpec?.layers||[]).filter(n=>!spec.layers.some(m=>m.id===n.id))];
  const plans=surfaces.map(m=>{
    const [page,x,y,w,h]=m.uv, stride=m.nx+1;
    const uv=grid(m.nx,m.ny,(u,v)=>[x+u*w,y+v*h]);
    const tri=[];
    for(let j=0;j<m.ny;j++)for(let i=0;i<m.nx;i++){
      const a=j*stride+i;
      tri.push(a,a+stride,a+1,a+1,a+stride,a+stride+1);
    }
    return {page,uv,tri:new Uint16Array(tri)};
  });
  const byId=new Map(surfaces.map((m,i)=>[m.id,i]));
  const textures=art=>[art.base,art.atlas,art.hand].filter(Boolean);

  class Hardware {
    constructor(canvas,gl){
      this.gl=gl;this.canvas=canvas;
      const program=gl.createProgram();
      function shader(type,source){
        const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
        if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
        gl.attachShader(program,sh);
      }
      shader(gl.VERTEX_SHADER,
        'attribute vec2 pos,uv; uniform vec4 view; varying vec2 p; void main(){p=uv;gl_Position=vec4((pos-view.xy)*view.zw,0.,1.);}');
      shader(gl.FRAGMENT_SHADER,
        'precision highp float; uniform sampler2D sheet; uniform float alpha; varying vec2 p; void main(){gl_FragColor=texture2D(sheet,p)*alpha;}');
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      this.pos=gl.getAttribLocation(program,'pos');this.uv=gl.getAttribLocation(program,'uv');
      this.view=gl.getUniformLocation(program,'view');this.alpha=gl.getUniformLocation(program,'alpha');
      gl.enableVertexAttribArray(this.pos);gl.enableVertexAttribArray(this.uv);
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0,0,0,0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      this.tex=[0,1,2].map(()=>{
        const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        return t;
      });
      const buffer=(type,data,usage)=>{
        const b=gl.createBuffer();gl.bindBuffer(type,b);
        gl.bufferData(type,data,usage);return b;
      };
      this.items=plans.map(m=>({
        p:buffer(gl.ARRAY_BUFFER,m.uv.byteLength,gl.DYNAMIC_DRAW),
        uv:buffer(gl.ARRAY_BUFFER,m.uv,gl.STATIC_DRAW),
        tri:buffer(gl.ELEMENT_ARRAY_BUFFER,m.tri,gl.STATIC_DRAW)
      }));
    }
    load(art){
      const gl=this.gl;
      textures(art).forEach((c,i)=>{
        gl.bindTexture(gl.TEXTURE_2D,this.tex[i]);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
        gl.generateMipmap(gl.TEXTURE_2D);
      });
    }
    draw(parts,cam) {
      const gl=this.gl,{width:w,height:h}=this.canvas;
      gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(this.view,cam.x,cam.y,2*cam.k/w,-2*cam.k/h);
      parts.forEach(m=>{
        if(m.opacity<=0)return;
        const i=byId.get(m.id),d=this.items[i];
        gl.bindTexture(gl.TEXTURE_2D,this.tex[plans[i].page]);
        gl.bindBuffer(gl.ARRAY_BUFFER,d.p);
        gl.bufferSubData(gl.ARRAY_BUFFER,0,m.world);
        gl.vertexAttribPointer(this.pos,2,gl.FLOAT,false,0,0);
        gl.bindBuffer(gl.ARRAY_BUFFER,d.uv);
        gl.vertexAttribPointer(this.uv,2,gl.FLOAT,false,0,0);
        gl.uniform1f(this.alpha,m.opacity);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,d.tri);
        gl.drawElements(gl.TRIANGLES,plans[i].tri.length,gl.UNSIGNED_SHORT,0);
      });
    }
  }

  // CPU rasterizer. Interpolate in premultiplied color and convert only
  // once at the canvas boundary. A stamp prevents double-blending diagonals.
  function raster(dst,stamp,id,w,h,mesh,plan,tex,cam,xy) {
    const {world,opacity}=mesh, {tri,uv}=plan, {width:n,height:rows,data:src}=tex;
    for(let j=0;j<world.length;j+=2){
      xy[j]=(world[j]-cam.x)*cam.k+w*.5;
      xy[j+1]=(world[j+1]-cam.y)*cam.k+h*.5;
    }
    for(let t=0;t<tri.length;t+=3){
      const a=tri[t]*2,b=tri[t+1]*2,c=tri[t+2]*2;
      const x=xy[a],y=xy[a+1],dx=xy[b]-x,dy=xy[b+1]-y,ex=xy[c]-x,ey=xy[c+1]-y;
      const det=dx*ey-dy*ex;if(Math.abs(det)<1e-7)continue;
      const x0=Math.max(0,Math.floor(Math.min(x,xy[b],xy[c])));
      const x1=Math.min(w-1,Math.floor(Math.max(x,xy[b],xy[c])));
      const y0=Math.max(0,Math.floor(Math.min(y,xy[b+1],xy[c+1])));
      const y1=Math.min(h-1,Math.floor(Math.max(y,xy[b+1],xy[c+1])));
      for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){
        const p=py*w+px;if(stamp[p]===id)continue;
        const u=((px+.5-x)*ey-(py+.5-y)*ex)/det;
        const v=(dx*(py+.5-y)-dy*(px+.5-x))/det;
        if(u<-.00001||v<-.00001||u+v>1.00001)continue;
        stamp[p]=id;
        const sx=Math.max(0,Math.min(n-1.001,(uv[a]*(1-u-v)+uv[b]*u+uv[c]*v)*n-.5));
        const sy=Math.max(0,Math.min(rows-1.001,(uv[a+1]*(1-u-v)+uv[b+1]*u+uv[c+1]*v)*rows-.5));
        const i=sx|0,j=sy|0, fx=sx-i,fy=sy-j,q=(j*n+i)*4,k=q+n*4;
        const l0=(1-fx)*(1-fy),l1=fx*(1-fy),l2=(1-fx)*fy,l3=fx*fy;
        const alpha=(src[q+3]*l0+src[q+7]*l1+src[k+3]*l2+src[k+7]*l3)*opacity/255;
        if(!alpha)continue;
        const at=p*4;
        for(let z=0;z<4;z++)dst[at+z]=(src[q+z]*l0+src[q+4+z]*l1+src[k+z]*l2+src[k+4+z]*l3)*opacity+dst[at+z]*(1-alpha);
      }
    }
  }
  function premult(c) {
    const src=c.getContext('2d').getImageData(0,0,c.width,c.height),p=src.data;
    for(let i=0;i<p.length;i+=4){
      const a=p[i+3]/255;p[i]*=a;p[i+1]*=a;p[i+2]*=a;
    }
    return src;
  }
  function straight(dst) {
    for(let i=0;i<dst.length;i+=4)if(dst[i+3] && dst[i+3]!==255){
      const z=255/dst[i+3];dst[i]*=z;dst[i+1]*=z;dst[i+2]*=z;
    }
  }
  // Render a single hand mesh in document space for its editable PSD layer.
  function sheetLayer(m,tex,ratio) {
    const xy=new Float32Array(m.world.length);
    const xs=m.world.filter((_,i)=>i%2===0),ys=m.world.filter((_,i)=>i%2);
    const x=Math.floor(Math.min(...xs)*ratio)-1,y=Math.floor(Math.min(...ys)*ratio)-1;
    const w=Math.ceil(Math.max(...xs)*ratio)-x+1,h=Math.ceil(Math.max(...ys)*ratio)-y+1;
    const c=OnePic.canvas(w,h),ctx=c.getContext('2d'),img=ctx.createImageData(w,h);
    const cam={k:ratio,x:(x+w/2)/ratio,y:(y+h/2)/ratio};
    raster(img.data,new Uint8Array(w*h),1,w,h,m,plans[byId.get(m.id)],tex,cam,xy);
    straight(img.data);ctx.putImageData(img,0,0);
    return {x,y,c};
  }
  class Software {
    constructor(canvas){
      this.canvas=canvas;this.ctx=canvas.getContext('2d');
      this.xy=plans.map(p=>new Float32Array(p.uv.length));
    }
    load(art){
      this.tex=textures(art).map(premult);
    }
    draw(parts,cam) {
      const {width:w,height:h}=this.canvas;
      if(!this.image||this.image.width!==w||this.image.height!==h){
        this.image=this.ctx.createImageData(w,h);this.stamp=new Uint8Array(w*h);
      }
      const dst=this.image.data;
      dst.fill(0);this.stamp.fill(0);
      parts.forEach(m=>{
        const i=byId.get(m.id);
        if(m.opacity>0)raster(dst,this.stamp,i+1,w,h,m,plans[i],this.tex[plans[i].page],cam,this.xy[i]);
      });
      straight(dst);
      this.ctx.putImageData(this.image,0,0);
    }
  }
  function renderer(canvas) {
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true});
    return gl?new Hardware(canvas,gl):new Software(canvas);
  }
  Object.assign(OnePic,{renderer,Software,plans,sheetLayer,premult});
})();
