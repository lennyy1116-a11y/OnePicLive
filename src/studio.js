/* SPDX-License-Identifier: MIT. Local authoring: joints → regions → animation. */
'use strict';
(() => {
  const O=OnePic,B=O.body,$=id=>document.getElementById(id);
  const dialog=$('bones'),stage=$('rigStage'),canvas=$('rigArt'),overlay=$('rigOverlay');
  const ctx=overlay.getContext('2d'),timeline=$('rigTime'),joint=$('jointName');
  const names={MoveX:'水平移动',MoveY:'垂直移动',Pelvis:'骨盆',Spine:'腰部',Chest:'胸腔',Head:'头部',
    Arm:'上臂',Forearm:'前臂',Hand:'手掌',Thigh:'大腿',Shin:'小腿',Foot:'脚掌',
    Fan:'分指',Thumb:'拇指',Index:'食指',Middle:'中指',Ring:'无名指',Small:'小指'};
  let renderer,file,s,sheet,save,lang,cfg,source,region,bound,player,mode,reference,drag;
  let scale=1,cx=512,cy=512,k=1,playing=0,clock=0,stamp=0;
  function title(id){
    const m=id.match(/^([a-zA-Z]+?)(R|L)(Curl)?$/);
    if(!m)return lang(names[id],id.replace('Move','Move '));
    const [,part,side,curl]=m;
    return lang(side==='R'?'画面左 · ':'画面右 · ',side==='R'?'Screen left · ':'Screen right · ')+
      lang(names[part]+(curl?'弯曲':''),part+(curl?' curl':''));
  }
  const say=(zh,en)=>$('rigMessage').textContent=lang(zh,en);
  function fill(el,entries){
    el.replaceChildren(...entries.map(key=>new Option(key==='erase'?lang('擦除','Erase'):title(key),key)));
  }
  function slider(id,out,value,label){
    const el=$(id);el.value=value;
    el.style.setProperty('--value',100*(el.value-el.min)/(el.max-el.min)+'%');
    $(out).value=label;
  }
  function selectParam(id){
    joint.value=id;
    const [min,max]=B.params[id],val=cfg.pose[id]||0;
    const angle=max>1;
    Object.assign($('jointValue'),{min,max,step:angle?.1:.01});
    $('jointCaption').textContent=angle?lang('角度','Angle'):lang('幅度','Amount');
    slider('jointValue','jointV',val,angle?Math.round(val)+'°':Math.round(val*100)+'%');
  }
  function atTime(t){
    return cfg.keys.findIndex(a=>Math.abs(a.t-t)<.00501);
  }
  function showTime(t){
    slider('rigTime','timeV',t,t.toFixed(2)+'s');
    $('rigDelete').disabled=atTime(t)<0;
  }
  function keys(){
    const n=cfg.keys.length;
    timeline.max=Math.min(20,Math.max(8,Math.ceil(cfg.keys.at(-1)?.t||0)+1));
    $('rigPlay').disabled=n<2;$('rigClear').disabled=!n;
    const rows=$('keyRows');rows.replaceChildren();
    if(n>40)rows.textContent=n+lang(' 帧 · ',' frames · ')+cfg.keys.at(-1).t.toFixed(2)+'s';
    else for(const frame of cfg.keys){
      const b=document.createElement('button');b.textContent=frame.t.toFixed(2)+'s';
      b.onclick=()=>{stop();seek(frame.t)};rows.append(b);
    }
    showTime(+timeline.value);
  }
  function sync(){
    for(const d of B.sides){
      $('kit'+d).checked=cfg['kit'+d];
      $('scale'+d+'wrap').hidden=!cfg['kit'+d];
      const v=cfg['scale'+d];slider('scale'+d,'scale'+d+'V',v,Math.round(v*100)+'%');
    }
    $('rigRemove').checked=!!cfg.removeBg;
    slider('hem','hemV',cfg.hem,Math.round(cfg.hem*100)+'%');
    slider('maskSize','maskV',$('maskSize').value,$('maskSize').value);
    $('rigUndo').disabled=$('rigUnmask').disabled=!cfg.strokes.length;
    selectParam(joint.value);
  }
  function prepare(){
    source=cfg.removeBg?O.matte(file,Math.max(64,s.tolerance)):file.source;
    if(cfg.removeBg&&source===file.source){
      cfg.removeBg=false;say('未发现纯色背景，已保留原图。','No solid background found. Kept the original.');
    }
    region=bound=null;
  }
  function build(){
    if(bound)return;
    region??=B.classify(source,cfg);
    bound=B.bind(source,s,cfg,sheet,region,file.face);
    player=new O.Player(bound.rig);
    renderer??=O.renderer(canvas);
    renderer.load(bound.art);
  }
  function bindAgain(regions=false){
    bound=null;if(regions)region=null;
    if(mode==='pose')build();
    if(mode==='mask'&&!region)region=B.classify(source,cfg);
    sync();draw();
  }
  function draw(){
    if(!dialog.open)return;
    const w=stage.clientWidth,h=stage.clientHeight;
    k=Math.max(40,Math.min(w-12,h-(h<480?76:112)))*scale/1024;
    ctx.setTransform(overlay.width/w,0,0,overlay.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    const pt=([x,y])=>[w*.5+(x-cx)*k,h*.5+(y-cy)*k];
    const posing=mode==='pose';
    if(posing){
      renderer.draw(player.pose(cfg.pose),{x:cx,y:cy,k:k*canvas.width/w});
      if(!$('showJoints').checked)return;
    }else{
      const [x,y]=pt([0,0]);
      ctx.drawImage(source,x,y,k*1024,k*1024);
      if(mode==='mask'){
        ctx.drawImage(region.guide,x,y,k*1024,k*1024);
        return;
      }
    }
    const xy=posing?B.forward(cfg.joints,cfg.pose).xy:cfg.joints;
    ctx.lineCap='round';
    for(const [i,b] of B.boneList.entries()){
      if(!b.end)continue;
      ctx.beginPath();
      if(/^(Arm|Thigh)/.test(b.id))ctx.moveTo(...pt(xy[b.parent==='Pelvis'?'hip':'neck']));
      ctx.lineTo(...pt(xy[b.start]));ctx.lineTo(...pt(xy[b.end]));
      ctx.strokeStyle='#ffffffea';ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle=B.colors[i];ctx.lineWidth=2.6;ctx.stroke();
    }
    const size=Math.min(7,Math.max(4,k*9));
    for(const id of B.points){
      const selected=drag?.id===id||(posing&&B.pointBone[id]===joint.value);
      ctx.beginPath();ctx.arc(...pt(xy[id]),size+(selected?2:0),0,Math.PI*2);
      ctx.fillStyle=selected?'#ec683e':B.colors[B.labels.indexOf(B.pointBone[id]||'Pelvis')];
      ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=1.8;ctx.stroke();
    }
  }
  function resize(){
    if(!dialog.open)return;
    const {clientWidth:w,clientHeight:h}=stage;
    for(const c of [canvas,overlay]){
      const d=c===canvas&&renderer instanceof O.Software?Math.min(1,830/Math.max(w,h)):Math.min(2,devicePixelRatio);
      c.width=Math.round(w*d);c.height=Math.round(h*d);
    }
    draw();
  }
  function stop(){
    cancelAnimationFrame(playing);playing=0;
    $('rigPlay').textContent=lang('播放','Play');
  }
  function switchTo(key){
    stop();drag=null;mode=key;
    if(key==='pose')build();
    if(key==='mask')region??=B.classify(source,cfg);
    canvas.hidden=mode!=='pose';
    for(const a of dialog.querySelectorAll('[data-rig]'))a.setAttribute('aria-pressed',String(a.dataset.rig===key));
    $('rigMask').hidden=key!=='mask';$('rigPose').hidden=key!=='pose';$('rigAlign').hidden=key!=='joints';
    dialog.querySelector('.controls').scrollTop=0;
    overlay.style.cursor=key==='mask'?'crosshair':'grab';
    $('rigMessage').textContent='';
    if(key==='pose'&&cfg.keys.length)say('导出动作使用时间轴。修改姿势后请记录关键帧。','Export uses the timeline. Set a key after editing a pose.');
    sync();keys();resize();
  }
  function pointer(e){
    const b=overlay.getBoundingClientRect();
    return [(e.clientX-b.x-b.width*.5)/k+cx,(e.clientY-b.y-b.height*.5)/k+cy];
  }
  const bounded=p=>p.map(x=>O.clamp(x,0,1024));
  function zoom(factor,p=[cx,cy]){
    const prev=scale;scale=O.clamp(prev*factor,1,10);
    [cx,cy]=scale===1?[512,512]:bounded([cx,cy].map((x,i)=>p[i]+(x-p[i])*prev/scale));
    draw();
  }
  $('rigFit').onclick=()=>zoom(0);$('rigIn').onclick=()=>zoom(1.4);$('rigOut').onclick=()=>zoom(1/1.4);
  overlay.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0016),pointer(e))},{passive:false});
  function dab(p){
    const a=drag.stroke,xy=bounded(p),prev=a.slice(-2);
    if(a.length>4&&B.dist(prev,xy)<.7)return;
    a.push(...xy);
    const g=region.guide.getContext('2d'),r=region.guide.width/1024;
    g.save();g.scale(r,r);g.lineWidth=a[1];g.lineCap='round';
    g.strokeStyle=B.colors[B.labels.indexOf(a[0])]||'#df2e41';
    g.beginPath();g.moveTo(...prev);g.lineTo(...xy);g.stroke();g.restore();
    draw();
  }
  overlay.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    stop();const q=pointer(e),p=bounded(q);
    overlay.setPointerCapture(e.pointerId);
    drag={pointer:e.pointerId,x:e.clientX,y:e.clientY,cx,cy};
    if(e.shiftKey)return;
    if(mode==='mask'){
      if(cfg.strokes.length>=3000){say('笔迹数量已达上限。','Stroke limit reached.');return}
      drag.stroke=[$('labelBrush').value,+$('maskSize').value,...p];
      dab(p);return;
    }
    const xy=mode==='pose'?B.forward(cfg.joints,cfg.pose).xy:cfg.joints;
    let nearest=23;
    for(const id of B.points){
      const distance=k*B.dist(q,xy[id]);
      if(distance<nearest){nearest=distance;drag.id=id}
    }
    if(drag.id){
      drag.base=xy[drag.id];
      if(mode==='pose')selectParam(B.pointBone[drag.id]||'MoveX');
      draw();
    }
  };
  overlay.onpointermove=e=>{
    if(e.pointerId!==drag?.pointer)return;
    if(drag.stroke){dab(pointer(e));return}
    const dx=(e.clientX-drag.x)/k,dy=(e.clientY-drag.y)/k;
    if(!drag.id)[cx,cy]=bounded([drag.cx-dx,drag.cy-dy]);
    else {
      const to=[drag.base[0]+dx,drag.base[1]+dy];
      if(mode==='joints'){
        cfg.joints[drag.id]=bounded(to);region=bound=null;
      }else{
        B.drag(cfg.joints,cfg.pose,drag.id,to,true,$('bendSide').checked);selectParam(joint.value);
      }
    }
    draw();
  };
  overlay.onpointerup=overlay.onpointercancel=overlay.onlostpointercapture=e=>{
    if(e.pointerId!==drag?.pointer)return;
    const stroke=drag.stroke;drag=null;
    if(stroke){cfg.strokes.push(stroke);bindAgain(true)}else draw();
  };
  for(const b of dialog.querySelectorAll('[data-rig]'))b.onclick=()=>switchTo(b.dataset.rig);
  $('bindMask').onclick=$('bindPose').onclick=()=>switchTo('pose');
  $('rigRemove').onchange=()=>{
    cfg.removeBg=$('rigRemove').checked;prepare();sync();draw();
  };
  $('hem').oninput=()=>{cfg.hem=+$('hem').value;bindAgain(true)};
  $('rigEstimate').onclick=()=>{Object.assign(cfg,B.suggest(source,O.faceInfo(s)));bindAgain(true)};
  $('rigMirror').onclick=()=>{
    for(const key of B.points.filter(x=>x.endsWith('R'))){
      const [x,y]=cfg.joints[key];cfg.joints[key.slice(0,-1)+'L']=bounded([2*cfg.joints.hip[0]-x,y]);
    }
    bindAgain(true);
  };
  $('maskSize').oninput=sync;
  $('rigUndo').onclick=()=>{cfg.strokes.pop();bindAgain(true)};
  $('rigUnmask').onclick=()=>{cfg.strokes=[];bindAgain(true)};
  $('showJoints').onchange=draw;
  for(const d of B.sides){
    $('kit'+d).onchange=()=>{
      cfg['kit'+d]=$('kit'+d).checked;bindAgain();
      if(mode==='pose'&&cfg['kit'+d])selectParam('Index'+d+'Curl');
    };
    $('scale'+d).oninput=()=>{
      cfg['scale'+d]=+$('scale'+d).value;
      if(bound){
        const {boxes,pad}=bound;
        bound.rig=B.compile(s,cfg,boxes,pad);player=new O.Player(bound.rig);
      }
      sync();draw();
    };
  }
  joint.onchange=()=>{
    selectParam(joint.value);draw();
    const digit=joint.value.match(/(?:Fan|Thumb|Index|Middle|Ring|Small)(R|L)/);
    if(digit&&!cfg['kit'+digit[1]])say('先在「手部换绑」启用对应侧的手。','Enable the corresponding hand under Swap hands first.');
    else $('rigMessage').textContent='';
  };
  $('jointValue').oninput=()=>{stop();cfg.pose[joint.value]=+$('jointValue').value;selectParam(joint.value);draw()};
  $('rigZero').onclick=()=>{stop();cfg.pose={...B.rest};selectParam(joint.value);draw()};
  function seek(t){
    cfg.pose=B.poseAt(cfg.keys,t);showTime(t);selectParam(joint.value);draw();
  }
  timeline.oninput=()=>{
    stop();if(cfg.keys.length)seek(+timeline.value);else showTime(+timeline.value);
  };
  $('rigKey').onclick=()=>{
    stop();const t=+timeline.value,i=atTime(t);
    if(i>=0)cfg.keys[i].pose={...cfg.pose};
    else{
      if(cfg.keys.length>=600){say('最多记录 600 帧。','Up to 600 keys.');return}
      cfg.keys.push({t,pose:{...cfg.pose}});cfg.keys.sort((a,b)=>a.t-b.t);
    }
    keys();say('已记录 '+t.toFixed(2)+'s','Saved key at '+t.toFixed(2)+'s');
  };
  $('rigDelete').onclick=()=>{
    stop();const i=atTime(+timeline.value);if(i>=0)cfg.keys.splice(i,1);
    keys();if(cfg.keys.length)seek(+timeline.value);
  };
  $('rigClear').onclick=()=>{stop();cfg.keys=[];timeline.value=0;keys();$('rigMessage').textContent=''};
  function animate(now){
    if(!playing)return;
    if(now-stamp>(renderer instanceof O.Software?46:31)){
      const end=cfg.keys.at(-1).t,t=Math.min((now-clock)/1000,end);
      seek(t);stamp=now;
      if(t>=end){stop();return}
    }
    playing=requestAnimationFrame(animate);
  }
  function play(){
    if(playing){stop();return}
    if(cfg.keys.length<2)return;
    const start=+timeline.value>=cfg.keys.at(-1).t-.005?0:+timeline.value;
    clock=performance.now()-1000*start;stamp=0;
    $('rigPlay').textContent=lang('暂停','Pause');playing=requestAnimationFrame(animate);
  }
  $('rigPlay').onclick=play;
  for(const b of dialog.querySelectorAll('[data-rigmove]'))b.onclick=()=>{
    stop();cfg.keys=B.sampleMove(b.dataset.rigmove);keys();seek(0);play();
  };
  $('openRef').onclick=()=>$('refFile').click();
  $('refFile').onchange=async()=>{
    const input=$('refFile').files[0];$('refFile').value='';if(!input)return;
    const current=file;
    try{
      if(input.size>128*1024*1024)throw Error('size');
      const bytes=await input.arrayBuffer();if(file!==current||!dialog.open)return;
      const ref=O.readReference(bytes);
      B.referencePose(cfg.joints,ref.frames[0].points);
      reference=ref;$('refTools').hidden=false;
      slider('refYaw','refV',0,'0°');stop();
      say('已读取 '+ref.frames.length+' 帧。写入后将替换当前动作。',ref.frames.length+' frames ready. Baking will replace this timeline.');
    }catch(err){
      reference=null;$('refTools').hidden=true;
      if(err.message==='size')say('请选择小于 128 MB 的模型。','Choose a file under 128 MB.');
      else say('请用带人形骨骼或指骨的二进制 GLB / VRM。','Use a binary GLB / VRM with humanoid or finger bones.');
    }
  };
  $('refYaw').oninput=()=>slider('refYaw','refV',$('refYaw').value,$('refYaw').value+'°');
  $('bake').onclick=()=>{
    if(!reference)return;
    try{
      const frames=reference.frames.map(({t,points})=>({t,pose:B.referencePose(cfg.joints,points,+$('refYaw').value,cfg.pose)}));
      B.checkProject({...cfg,keys:frames});
      cfg.keys=frames;switchTo('pose');seek(0);
      say('已写入 '+frames.length+' 帧。手指动作需要启用换手。',frames.length+' keys imported. Enable hand swaps for finger motion.');
    }catch{say('无法映射这段骨骼动作。','Cannot map these bones.')}
  };
  $('rigSave').onclick=async()=>{
    stop();$('rigSave').disabled=true;
    try{await save()}finally{$('rigSave').disabled=false}
  };
  $('rigZip').onclick=async()=>{
    stop();$('rigZip').disabled=true;
    try{
      build();B.checkProject(cfg);
      const blob=await O.exportModel(bound.rig,bound.art);
      O.download(blob,'OnePicLive-Rig.zip');
      say('已生成模型包，动作组为 Action。','Rig exported. Use the Action motion group.');
    }catch(e){console.error(e);say('导出失败，请检查关节和关键帧。','Export failed. Check joints and keys.')}
    finally{$('rigZip').disabled=false}
  };
  $('rigExit').onclick=$('rigBack').onclick=()=>dialog.close();
  dialog.onclose=()=>{
    stop();reference=bound=player=region=source=drag=file=cfg=sheet=save=null;
  };
  new ResizeObserver(resize).observe(stage);
  O.openRig=options=>{
    ({file,sheet,save,lang}=options);s={...options.settings,letter:false};
    cfg=file.body??B.blank(null);cfg.removeBg??=s.removeBg;
    prepare();
    if(!cfg.joints)Object.assign(cfg,B.suggest(source,O.faceInfo(s)));
    file.body=cfg;
    fill(joint,Object.keys(B.params));fill($('labelBrush'),[...B.labels,'erase']);
    joint.value='ArmR';$('labelBrush').value='ForearmR';
    $('refTools').hidden=true;$('showJoints').checked=true;$('bendSide').checked=false;
    scale=1;cx=cy=512;timeline.value=0;
    dialog.showModal();switchTo(cfg.keys.length?'pose':'joints');
    if(O.faceInfo(s).d>85&&!cfg.keys.length)
      say('当前像是半身图。做腿部动作请换全身图。','This looks like a bust. For leg motion, use a full figure.');
  };
})();
