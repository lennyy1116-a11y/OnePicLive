/* SPDX-License-Identifier: MIT. Optional local corrections on the level eye line. */
'use strict';
(() => {
  const O=OnePic,$=k=>document.getElementById(k),dialog=$('faceLab');
  const screen=$('faceView'),ctx=screen.getContext('2d'),tool=$('faceSize');
  const owners=dialog.querySelectorAll('[data-owner]'),views=dialog.querySelectorAll('[data-view]');
  const poses={blink:{EyeLOpen:0,EyeROpen:0},lift:{BrowRY:1,BrowLY:-.75},wind:{HairFront:1,EyeLOpen:0}};
  let s,f,src,crop,auto,initial,map,marks,onApply,view,paint,player,renderer,owner=0;
  const sized=()=>{
    $('faceSizeV').value=tool.value;
    tool.style.setProperty('--value',100*(tool.value-tool.min)/(tool.max-tool.min)+'%');
  };
  function show(mode){
    view=mode;
    for(const b of owners)b.setAttribute('aria-pressed',String(+b.dataset.owner===owner&&mode==='map'));
    for(const b of views)b.setAttribute('aria-pressed',String(b.dataset.view===mode));
    $('faceUndo').disabled=!marks.length;
    screen.style.cursor=mode==='map'?'crosshair':'pointer';
    if(mode==='map'){
      ctx.clearRect(0,0,1024,512);ctx.drawImage(crop,0,0);
      ctx.globalAlpha=.38;ctx.drawImage(map,0,0);ctx.globalAlpha=1;
    }else{
      if(!player){
        const art=O.paint(src,s,1024,{guide:map});
        renderer??=new O.Software(screen);renderer.load(art);
        player=new O.Player(O.compile(s));
      }
      renderer.draw(player.pose(poses[mode]),{x:f.cx,y:f.cy-.17*f.d,k:1024/(f.d*2.4)});
    }
  }
  function refresh(){
    map=O.canvas(1024,512);const g=map.getContext('2d');
    g.drawImage(initial,0,0);
    for(const row of marks)O.features.brush(g,row);
    player=null;show('map');
  }
  function point(e){
    const r=screen.getBoundingClientRect();
    return [O.clamp((e.clientX-r.x)*1024/r.width,0,1024),O.clamp((e.clientY-r.y)*512/r.height,0,512)];
  }
  screen.onpointerdown=e=>{
    if(e.button!==0||paint)return;
    if(view!=='map'){show('map');return}
    if(marks.length>=1800)return;
    const row=[owner,+tool.value,...point(e)];
    paint={id:e.pointerId,row};screen.setPointerCapture(e.pointerId);
    marks.push(row);player=null;O.features.brush(map.getContext('2d'),row);show('map');
  };
  screen.onpointermove=e=>{
    if(paint?.id!==e.pointerId)return;
    const q=point(e),row=paint.row,last=row.slice(-2);
    if(Math.hypot(last[0]-q[0],last[1]-q[1])<.65)return;
    row.push(...q);O.features.brush(map.getContext('2d'),[row[0],row[1],...last,...q]);show('map');
  };
  screen.onpointerup=screen.onpointercancel=screen.onlostpointercapture=e=>{
    if(paint?.id===e.pointerId)paint=null;
  };
  for(const b of owners)b.onclick=()=>{owner=+b.dataset.owner;show('map')};
  for(const b of views)b.onclick=()=>show(b.dataset.view);
  $('faceUndo').onclick=()=>{marks.pop();refresh()};
  $('faceAuto').onclick=()=>{initial=auto();marks=[];refresh()};
  $('faceCancel').onclick=()=>dialog.close();
  $('faceApply').onclick=()=>{
    onApply({guide:map,frame:[...s.right,...s.left]});dialog.close();
  };
  dialog.onclose=()=>{src=crop=map=marks=initial=player=renderer=onApply=paint=auto=null};
  tool.oninput=sized;
  O.editFace=(source,settings,face,accept)=>{
    s={...settings,letter:false,brows:true,guard:true,eyes:true};f=O.faceInfo(s);
    src=source;onApply=accept;crop=O.features.zone(src,f);
    const ref=O.cheekColor(src,f)||[252,221,207];
    auto=()=>O.features.maskFor(crop,f,s,ref).map;
    initial=face?.guide?O.features.maskFor(crop,f,s,ref,face).map:auto();
    marks=[];owner=0;sized();refresh();dialog.showModal();
  };
})();
