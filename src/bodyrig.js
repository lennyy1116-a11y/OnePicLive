/* SPDX-License-Identifier: MIT. The same local joints drive preview and MOC3. */
'use strict';
(() => {
  const O=OnePic,B=O.body,S=O.spec;
  const tree=[],layers=[],maps={};
  const [ox,oy,sw,sh]=S.span;
  const local=([x,y])=>[(x-ox)/sw,(y-oy)/sh];
  const world=(u,v)=>[ox+u*sw,oy+v*sh];
  function node(id,parent,nx,ny,axes,fn){
    tree.push({id,parent,nx,ny,axes});maps[id]=fn;
  }
  function add(id,parent,page,x,y,w,h,nx,ny) {
    const z=page===0?2048:1024;
    layers.push({id,parent,nx,ny,uv:[page,x/z,y/z,w/z,h/z],fade:null});
  }
  node('Origin',null,1,1,[['MoveX',[-1,0,1]],['MoveY',[-1,0,1]]],(_,u,v,x,y)=>
    [ox+u*sw+400*x,oy+v*sh+400*y]);
  tree.push({...S.tree[0],parent:'Origin'});
  for(const b of B.boneList){
    const ticks=Array.from({length:2*b.limit/15+1},(_,i)=>i*15-b.limit);
    node('Joint'+b.id,b.parent?'Joint'+b.parent:'Body',1,1,[[b.id,ticks]],(cfg,u,v,a)=>
      local(B.apply(B.rotation(cfg.joints[b.start],a),world(u,v))));
  }
  tree.push(...S.tree.slice(1).map(n=>n.id==='Tilt'?{...n,parent:'JointHead'}:n));
  // One tile per painted body region. The crop in the drawing is dynamic;
  // the UV rectangle is stable across projects and desktop runtimes.
  const rects={Head:[6,6,1006,770],Pelvis:[6,790,1006,576],Spine:[6,1380,494,654],Chest:[514,1380,498,654]};
  for(const [i,id] of ['ThighR','ThighL','ShinR','ShinL','ArmR','ArmL','ForearmR','ForearmL'].entries())
    rects[id]=[1030+i%4*254,6+Math.floor(i/4)*657,242,644];
  for(const [i,id] of ['FootR','FootL','HandR','HandL'].entries())rects[id]=[1030+i%2*508,1320+Math.floor(i/2)*362,495,350];
  function piece(id) {
    const b=B.bones[id],end=/^(Arm|Thigh)/.test(id),start=/^(Forearm|Shin)/.test(id);
    const pivot=end?b.end:b.start;
    const key=end?(id.startsWith('Arm')?'Forearm':'Shin')+id.slice(-1):id;
    const lim=B.bones[key].limit;
    const axes=end||start?[[key,[-lim,-60,0,60,lim]]]:[];
    const n=id==='Head'?24:12;
    node('Cut'+id,id==='Head'?'Fringe':'Joint'+id,n,n,axes,(cfg,u,v,a)=>{
      const [x,y,w,h]=cfg.boxes[id];
      const pt=[x+u*w,y+v*h];
      if(!a)return local(pt);
      const center=cfg.joints[pivot],d=B.dist(center,pt)/cfg.pad;
      // Rotate the two sides of the elbow/knee toward a shared mid-angle.
      // The fade depends only on radius, preserving volume around the pivot.
      const t=1-O.smooth((d-.28)/1.50);
      return local(B.apply(B.rotation(center,(end?1:-1)*O.clamp(a*.46,-38,38)*t),pt));
    });
    add('Part'+id,'Cut'+id,0,...rects[id],n,n);
  }
  for(const id of ['FootR','FootL','ShinR','ShinL','ThighR','ThighL','Spine','Chest','Pelvis','Head'])piece(id);
  layers.push(...S.layers.slice(1));
  for(const side of B.sides){
    piece('Arm'+side);piece('Forearm'+side);piece('Hand'+side);
    const dir=side==='R'?-1:1;
    for(const [j,id] of ['Thumb','Palm','Index','Middle','Ring','Small'].entries()){
      const [x,y,w,h]=O.pieces[id],tag=id+side;
      const axes=id==='Palm'?[]:[[tag+'Curl',[0,.2,.45,.67,.86,1]],['Fan'+side,[-1,0,1]]];
      node('Kit'+tag,'JointHand'+side,9,7,axes,(cfg,u,v,curl=0,fan=0)=>{
        const wrist=cfg.joints['wrist'+side],tip=cfg.joints['tip'+side];
        const base=[737,923],a=B.angle(wrist,tip)-B.angle([0,0],[-73*dir,-118]);
        const scale=O.clamp(B.dist(wrist,tip)/147,.06,2)*cfg['scale'+side];
        const p=O.fingerPoint(id,x+w*(dir<0?1-u:u),y+h*v,1-curl);
        const center=[[719,889],base,[721,839],[719,853],[708,872],[704,887]][j];
        const r=B.apply(B.rotation(center,fan*[-18,0,13,4,-6,-15][j]),p);
        const d=B.apply(B.rotation([0,0],a),[(r[0]-737)*dir*scale,(r[1]-923)*scale]);
        return local([wrist[0]+d[0],wrist[1]+d[1]]);
      });
      add('Digit'+tag,'Kit'+tag,2,(side==='L'?512:0)+12+(j%3)*165,16+Math.floor(j/3)*210,w,h,10,8);
    }
  }
  const spec=O.freeSpec={...S,tree,layers,ids:{...S.ids,...B.params},freeRest:B.rest};
  function compile(s,cfg,boxes,pad){
    const base=O.compile({...s,letter:false}),grids={};
    const setup={...cfg,boxes,pad};
    for(const n of tree){
      if(!maps[n.id]){
        grids[n.id]=n.id==='Body'?base.grids.Body.map(a=>a.map((v,i)=>i%2?(v-oy)/sh:(v-ox)/sw)):base.grids[n.id];
        continue;
      }
      grids[n.id]=O.keys(n.axes).map(args=>O.grid(n.nx,n.ny,(u,v)=>maps[n.id](setup,u,v,...args)));
    }
    return {grids,settings:s,spec,body:cfg};
  }
  Object.assign(B,{rects,compile});
})();
