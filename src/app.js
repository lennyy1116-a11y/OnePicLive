/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  const O=OnePic, $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
  const stage=$('stage'),editor=$('editor'),ctx=editor.getContext('2d');
  let screen=$('preview'),renderer=O.renderer(screen);
  let en=!/^zh/i.test(navigator.language);
  if(location.protocol==='file:')for(const link of all('#offline,#offlineHelp'))link.remove();
  const lang=(zh,english)=>en?english:zh;
  const pointerOrder=['right','left','mouth'];
  const settings=O.defaults(),manual={...O.neutral};
  const sliders=new Map();
  let file=null,source=null,art=null,rig=null,player=null;
  let mode='live',clip='Idle',probe='',selected='right',mark=-1,draft=null;
  let width=0,height=0,cam={x:512,y:512,k:1},zoom=1,drag=null,pan=[512,512];
  let time=0,previous=0,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let busy=false,loading=false,dirty=true,updateArt=0,tipTimer=0;
  const follow={x:0,y:0,tx:0,ty:0};
  const preset={...O.defaults(),right:[410,424],left:[614,424],mouth:[512,558],eyeWidth:1.04,eyeHeight:1.02};
  const messages={
    eyes:['请先对齐左右眼，按画面从左到右。','Align two eye centers, from screen left to right.'],
    mouth:['请将嘴中心放在双眼下方。','Place the mouth below the eyes.'],
    width:['两只眼框有重叠，请收窄眼宽。','Eye regions overlap. Reduce eye width.'],
    height:['眼框与嘴框太近，请缩小或移开。','Eye and mouth regions overlap. Adjust size or position.'],
    bounds:['请把标点放在画面内。','Keep all anchors on the canvas.'],
    type:['请打开 PNG、JPG、WebP 或 .onepic 工程。','Use a PNG, JPG, WebP or .onepic project.'],
    dim:['请使用 64 至 8192 像素、总像素不超过 3200 万的图片。','Use 64–8192 px per side and at most 32 megapixels.'],
    size:['文件超过 32 MB，请先缩小。','File exceeds 32 MB. Please resize it.'],
    'image-area':['画面有效区域太小，请换一张图。','Visible area too small. Try a different image.'],
    invalid:['工程内容无效，请打开原图或完整的 .onepic 文件。','Invalid project. Open the original image or a complete .onepic file.'],
    decode:['图片无法读取，请重新保存为 PNG 或 JPG。','Cannot read image. Save as PNG or JPG and retry.'],
    unsupported:['请使用支持压缩流的新版 Chrome、Edge、Firefox 或 Safari。','Use an updated Chrome, Edge, Firefox or Safari with compression streams.']
  };
  function say(zh,english,delay=3100){
    clearTimeout(tipTimer);$('alert').textContent=lang(zh,english);$('alert').hidden=false;
    if(delay)tipTimer=setTimeout(()=>$('alert').hidden=true,delay);
  }
  const fail=e=>{
    const error=messages[e.message]||messages.decode;
    say(...error, e.message==='unsupported'?0:4800);
  };
  function pressed(el,yes){el.setAttribute('aria-pressed',String(yes))}
  function updateText(){
    document.documentElement.lang=en?'en':'zh-CN';
    document.title='OnePicLive · '+lang('单图模型工作台','Portrait studio');
    $('lang').textContent=en?'中文':'EN';
    for(const a of all('[data-en]')){
      a.dataset.zh??=a.textContent;a.textContent=lang(a.dataset.zh,a.dataset.en);
    }
    for(const b of all('[data-tip]')){
      b.dataset.cn??=b.title;b.title=lang(b.dataset.cn,b.dataset.tip);b.setAttribute('aria-label',b.title);
    }
    refresh();
  }
  function updateSlider(row){
    const {input,out,key,store,unit}=row,v=store[key];
    input.value=v;
    input.style.setProperty('--value',100*(v-Number(input.min))/(Number(input.max)-Number(input.min))+'%');
    out.value=unit==='%'?Math.round(v*100)+'%':unit==='°'?Math.round(v)+'°':String(Math.round(v));
  }
  function slider(root,key,zh,english,lo,hi,step=.01,unit='%'){
    const store=root==='params'?manual:settings;
    const line=document.createElement('div'),label=document.createElement('label');
    const input=document.createElement('input'),out=document.createElement('output');
    line.className='slider';label.htmlFor=input.id='range-'+key;label.textContent=zh;label.dataset.en=english;
    input.type='range';input.min=lo;input.max=hi;input.step=step;
    out.setAttribute('for',input.id);line.append(label,input,out);$(root).append(line);
    const row={input,out,key,store,unit};
    sliders.set(key,row);
    input.oninput=()=>{
      store[key]=Number(input.value);updateSlider(row);dirty=true;
      if(root==='params'){probe='';refresh();return}
      if(root==='motion'){if(!O.reason(settings))compile();return}
      if(root==='tol'||(probe&&!O.reason(settings)))repaintSoon();
      else {probe='';refresh()}
    };
    updateSlider(row);
  }
  slider('motion','strength','转动幅度','Turn',0,1.3);
  slider('motion','hair','发丝摆动','Hair',0,1.4);
  slider('tol','tolerance','容差','Tolerance',8,110,1,'');
  slider('shape','eyeWidth','眼睛宽度','Eye width',.52,1.35);
  slider('shape','eyeHeight','眼睛高度','Eye height',.45,1.6);
  slider('shape','rightScale','画面左眼','Left size',.7,1.25);
  slider('shape','leftScale','画面右眼','Right size',.7,1.25);
  slider('shape','mouthWidth','嘴部宽度','Lip width',.45,1.7);
  slider('shape','mouthHeight','嘴部高度','Lip height',.4,1.7);
  slider('shape','headSize','头部范围','Head area',.82,1.32);
  slider('params','AngleX','左右转头','Turn',-30,30,1,'°');
  slider('params','AngleY','抬头低头','Nod',-30,30,1,'°');
  slider('params','AngleZ','侧倾','Tilt',-30,30,1,'°');
  slider('params','EyeROpen','画面左眼','Left lid',0,1);
  slider('params','EyeLOpen','画面右眼','Right lid',0,1);
  slider('params','MouthOpenY','张嘴','Talk',0,1);
  slider('params','MouthForm','嘴角','Smile',-1,1);
  const switches=['eyes','lips','removeBg','guard'];
  for(const key of switches)$(key).onchange=()=>{
    settings[key]=$(key).checked;
    if(mode!=='edit')probe='';
    if(mode!=='edit'&&O.reason(settings)){
      settings[key]=!settings[key];say(...messages[O.reason({...settings,[key]:!settings[key]})]);
    }else if(mode!=='edit'||probe)repaintSoon();
    refresh();
  };

  function refresh(){
    const edit=mode==='edit', err=O.reason(settings);
    const locked=busy||loading||!file;
    editor.hidden=mode==='live'||(edit&&!!probe);
    screen.hidden=!editor.hidden;
    $('editPanel').hidden=$('applyRow').hidden=!edit;
    $('livePanel').hidden=$('saveRow').hidden=edit;
    $('playControls').hidden=mode!=='live';
    $('editGuide').hidden=!edit;
    $('manual').hidden=clip!=='Manual'||mode!=='live';
    $('tol').hidden=!settings.removeBg;
    $('warning').hidden=!err||mark>=0;
    $('warning').textContent=err?lang(...messages[err]):'';
    $('apply').disabled=locked||!!err||mark>=0;
    $('cancel').disabled=locked||!draft;
    $('import').disabled=$('sample').disabled=busy||loading;
    for(const id of ['export','psd','save'])$(id).disabled=locked||!!err||!!updateArt;
    for(const name of switches)$(name).checked=settings[name];
    for(const row of sliders.values())updateSlider(row);
    for(const b of all('[data-mode]')){
      pressed(b,mode===b.dataset.mode);b.disabled=locked||(edit&&b.dataset.mode!=='edit'&&(!!err||mark>=0));
    }
    for(const b of all('[data-back]'))pressed(b,b.dataset.back===(stage.dataset.tone||'grid'));
    for(const b of all('[data-clip]'))pressed(b,clip===b.dataset.clip);
    for(const b of all('[data-point]'))pressed(b,selected===b.dataset.point);
    for(const b of all('[data-test],[data-probe]')){
      const tag=b.dataset.test||b.dataset.probe;
      pressed(b,probe===tag);
      b.disabled=locked||!!err||mark>=0||!(tag==='voice'?settings.lips:settings.eyes);
    }
    $('playToggle').disabled=clip==='Manual'||!!probe;
    $('playIcon').setAttribute('href',still?'#play':'#pause');
    $('playToggle').title=still?lang('播放','Play'):lang('暂停','Pause');
    $('playToggle').setAttribute('aria-label',$('playToggle').title);
    $('pct').textContent=Math.round(zoom*100)+'%';
    if(edit){
      $('editGuide').textContent=mark>=0?
        (mark+1)+'/3  '+[lang('点画面左边的眼睛中心','Click the left eye on screen'),lang('点画面右边的眼睛中心','Click the right eye on screen'),lang('点嘴唇中心','Click the mouth center')][mark]:
        probe?lang('调整范围看效果，再点检查按钮返回。','Adjust size here. Tap the test again to return.'):
        lang('拖动圆心，点缩放百分比看脸部。','Drag a center. Tap the zoom % for a close-up.');
    }
    if(file){
      $('name').textContent=file.demo?(file.cover?lang('明日香 · 来信','Asuka · Letter'):lang('Mira · 示例','Mira · Demo')):file.name;
      $('name').title=$('name').textContent;
      $('dimensions').textContent=file.dim;
      $('alignStatus').textContent=file.manual?lang('已应用标点，可随时重新调整。','Anchors applied. Adjust any time.'):
        file.demo?lang('示例已对齐。点击下方按钮检查眼口。','Demo aligned. Try the tests below.'):
        lang('自动估算，请检查眼睛和嘴的位置。','Estimated positions. Check both eyes and lips.');
    }
    dirty=true;
  }

  function compile(){
    rig=O.compile(settings);player=new O.Player(rig);dirty=true;
  }
  function repaint(){
    clearTimeout(updateArt);updateArt=0;
    if(!file||O.reason(settings)){refresh();return}
    source=settings.removeBg?O.matte(file,settings.tolerance):file.source;
    if(settings.removeBg&&source===file.source){
      settings.removeBg=false;
      say('没有检测到一致的纯色背景，已保留原图。','No consistent solid background. Kept the original.');
    }
    art=O.paint(source,settings);renderer.load(art);compile();refresh();
  }
  function repaintSoon(){
    clearTimeout(updateArt);updateArt=setTimeout(repaint,95);refresh();
  }
  function setMode(next) {
    if(!file||loading||busy)return;
    if(next===mode){mark=-1;probe='';refresh();return}
    if(mode==='edit'&&next!=='edit'){
      if(O.reason(settings)||mark>=0)return;
      file.manual=true;draft=null;
      repaint();
    }
    if(next==='edit'&&mode!=='edit'){
      if(updateArt)repaint();
      draft={file,values:structuredClone(settings)};
      mark=-1;selected='right';
    }
    mode=next;probe='';refresh();
    const scroll=document.querySelector('.controls');scroll.scrollTop=0;
    if(next==='edit')focusFace();else fit();
  }
  function syncFile(newFile,newSettings,edit) {
    clearTimeout(updateArt);updateArt=0;
    const last=mode==='edit'?draft:file&&{file,values:structuredClone(settings)};
    file=newFile;Object.assign(settings,newSettings);
    source=file.source;selected='right';mark=-1;probe='';
    mode=edit?'edit':'live';clip='Idle';time=0;
    Object.assign(manual,O.neutral);
    draft=edit?last:null;
    const thumb=$('thumb').getContext('2d');thumb.clearRect(0,0,108,108);
    thumb.drawImage(source,0,0,108,108);
    if(!edit)repaint();
    fit();refresh();
    document.querySelector('.controls').scrollTop=0;
    clearTimeout(tipTimer);$('alert').hidden=true;
    if(edit)say('先检查标点，位置不对可重新点三处。','Check the markers or set three points manually.',1700);
  }
  async function decode(url){
    const img=new Image();img.src=url;
    try{await img.decode()}catch{throw Error('decode')}
    if(Math.min(img.width,img.height)<64||Math.max(img.width,img.height)>8192||img.width*img.height>32000000)throw Error('dim');
    return img;
  }
  let webCover;
  async function demo(){
    if(busy||loading)return;
    loading=true;refresh();
    try{
      if(typeof DecompressionStream==='undefined')throw Error('unsupported');
      if(/^https?:$/.test(location.protocol)&&document.querySelector('script[src^="src/app.js"]')){
        try{
          webCover??=await decode('showcase/asuka.webp');
          const aligned={...O.defaults(),right:[470,274],left:[583,264],mouth:[533,347],
            eyeWidth:.95,eyeHeight:.91,mouthWidth:.95};
          syncFile({...O.normalized(webCover),demo:true,cover:true,dim:'1024 × 1146'},aligned,false);
          return;
        }catch{ /* Fall back to the bundled drawing on a partial mirror. */ }
      }
      const data=Uint8Array.from(atob(O.demo),c=>c.charCodeAt(0));
      const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'));
      const img=await decode('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(await new Response(stream).text()));
      syncFile({...O.normalized(img),demo:true,dim:'960 × 1200'},structuredClone(preset),false);
    }catch(e){fail(e)}finally{loading=false;refresh()}
  }
  async function loadProject(input){
    try {
      const data=JSON.parse(await input.text());
      if(data.format!=='OnePicLive/1'||typeof data.png!=='string'||!data.png.startsWith('data:image/png;base64,iVBORw0KGgo'))throw Error();
      const s=O.defaults();
      for(const key of Object.keys(s)){
        const v=data.settings[key];
        if(Array.isArray(s[key])){
          if(!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))throw Error();
        }else if(typeof v!==typeof s[key])throw Error();
        if(sliders.has(key)){
          const input=sliders.get(key).input;
          if(!Number.isFinite(v)||v<Number(input.min)||v>Number(input.max))throw Error();
        }
        s[key]=v;
      }
      if(O.reason(s))throw Error();
      const rect=data.rect;
      if(!Array.isArray(rect)||rect.length!==4||!rect.every(Number.isInteger)||Math.min(...rect)<0||Math.min(rect[2],rect[3])<1||
        rect[0]+rect[2]>2048||rect[1]+rect[3]>2048)throw Error();
      const img=await decode(data.png);
      if(img.width!==2048||img.height!==2048)throw Error();
      const source=O.canvas(2048);source.getContext('2d').drawImage(img,0,0);
      syncFile({source,rect,name:input.name,dim:'2048 × 2048',manual:true},s,false);
    }catch{throw Error('invalid')}
  }
  async function openFile(input) {
    if(!input||loading||busy)return;
    loading=true;refresh();
    let url;
    try{
      if(input.size>32*1024*1024)throw Error('size');
      if(/\.onepic$/i.test(input.name)){await loadProject(input);return}
      const magic=String.fromCharCode(...new Uint8Array(await input.slice(0,12).arrayBuffer()));
      if(!/^(?:\x89PNG\r\n\x1a\n|\xff\xd8\xff|RIFF....WEBP)/s.test(magic))throw Error('type');
      url=URL.createObjectURL(input);
      const img=await decode(url),imgData=O.normalized(img);
      const s=O.estimate(imgData.source);
      syncFile({...imgData,name:input.name,dim:img.width+' × '+img.height},s,true);
    }catch(e){fail(e)}
    finally{if(url)URL.revokeObjectURL(url);loading=false;refresh()}
  }

  function fit(){zoom=1;pan=[512,512];viewport()}
  function focusFace(){
    const f=O.faceInfo(settings);
    if(f.d<28||O.reason(settings)==='eyes'){fit();return}
    zoom=O.clamp(1024/(f.d*2.94),1,7);
    pan=[f.cx,f.cy+f.d*.23];viewport();
  }
  function viewport(){
    width=stage.clientWidth;height=stage.clientHeight;
    const pixels=renderer instanceof O.Software?Math.min(1,720/Math.max(width,height)):Math.min(2,window.devicePixelRatio||1);
    const fitSize=Math.max(80,Math.min(width-8,height-(height>550?96:64)));
    cam={k:fitSize*zoom/1024,x:pan[0],y:pan[1]};
    for(const el of [editor,screen]){
      const w=Math.max(1,Math.round(width*pixels)),h=Math.max(1,Math.round(height*pixels));
      if(el.width!==w||el.height!==h){el.width=w;el.height=h}
    }
    $('pct').textContent=Math.round(zoom*100)+'%';dirty=true;
  }
  function at(x,y){return [(x-cam.x)*cam.k+width/2,(y-cam.y)*cam.k+height/2]}
  function local(e){
    const b=stage.getBoundingClientRect();
    return [(e.clientX-b.left-width/2)/cam.k+cam.x,(e.clientY-b.top-height/2)/cam.k+cam.y];
  }
  function zoomBy(k,e){
    const anchor=e?local(e):pan,prev=zoom;
    zoom=O.clamp(zoom*k,1,8);
    if(zoom<=1){fit();return}
    pan=pan.map((p,i)=>O.clamp(anchor[i]+(p-anchor[i])*prev/zoom,0,1024));viewport();
  }
  function drawAlignment(){
    const scale=editor.width/width;
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,width,height);
    const [x,y]=at(0,0);ctx.drawImage(mode==='original'?file.source:source,x,y,cam.k*1024,cam.k*1024);
    if(mode==='original')return;
    const f=O.faceInfo(settings);
    pointerOrder.forEach((key,i)=>{
      if(mark>=0&&i>=mark)return;
      const a=f.areas[['R','L','M'][i]], [u,v]=at(...settings[key]);
      const on=key===selected;
      if(mark<0&&f.d>5){
        ctx.beginPath();
        ctx.ellipse(u,v,a.w*cam.k/2,a.h*cam.k/2,Math.atan2(a.sn,a.c),0,2*Math.PI);
        ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();
        ctx.strokeStyle=on?'#0059a3':'#00746b';ctx.lineWidth=2;ctx.stroke();
      }
      ctx.beginPath();ctx.arc(u,v,on?8:6.5,0,Math.PI*2);
      ctx.fillStyle=on?'#0059a3':'#00746b';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.arc(u,v,1.8,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
    });
  }
  function currentPose(){
    if(probe)return {...O.neutral,...(probe==='voice'?{MouthOpenY:1}:probe==='wink'?O.faces.Wink:{EyeLOpen:0,EyeROpen:0})};
    if(clip==='Manual')return manual;
    if(clip==='Track'){
      const p=O.pose(time%8);
      follow.x=O.mix(follow.x,follow.tx,.27);follow.y=O.mix(follow.y,follow.ty,.27);
      p.AngleX=follow.x*24;p.AngleY=follow.y*22;p.AngleZ=-follow.x*5;
      p.EyeBallX=follow.tx;p.EyeBallY=follow.ty;
      p.HairFront=O.clamp((follow.tx-follow.x)*1.8,-1,1);return p;
    }
    return O.pose(time%(clip==='Idle'?8:4),clip);
  }
  function tick(now){
    requestAnimationFrame(tick);
    if(!file||!width||document.hidden)return;
    const moving=!still&&!probe&&mode==='live'&&clip!=='Manual';
    if(!dirty&&(!moving||now-previous<(renderer instanceof O.Software?48:31)))return;
    if(moving)time+=Math.min(.075,(now-previous)/1000);
    if(clip==='Hello'&&time>=4){
      clip='Idle';time=0;refresh();
    }
    previous=now;dirty=false;
    if(!editor.hidden)drawAlignment();
    else if(player)renderer.draw(player.pose(currentPose()),{...cam,k:cam.k*screen.width/width});
  }

  function placePoint(key,p){
    settings[key]=p.map(x=>O.clamp(x,1,1023));selected=key;dirty=true;
  }
  function down(e){
    if(!file||drag||e.button!==0)return;
    const q=local(e);const [sx,sy]=at(...q);
    if(mode==='edit'&&!probe&&mark>=0){
      placePoint(pointerOrder[mark],q);
      mark=mark===2?-1:mark+1;
      if(mark<0&&!O.reason(settings))focusFace();
      refresh();return;
    }
    let key=null;
    if(mode==='edit'&&!probe){
      let distance=26;
      for(const id of pointerOrder){
        const [x,y]=at(...settings[id]),d=Math.hypot(x-sx,y-sy);
        if(d<distance){key=id;distance=d}
      }
      if(key){selected=key;refresh()}
      if(!key&&zoom===1){placePoint(selected,q);refresh();return}
    }
    if(mode==='live'&&clip==='Track')return;
    drag={id:e.pointerId,key,base:key?settings[key].slice():pan.slice(),x:e.clientX,y:e.clientY};
    e.currentTarget.setPointerCapture(e.pointerId);
    stage.classList.add('dragging');
  }
  function move(e){
    if(!file)return;
    if(clip==='Track'&&mode==='live'&&!still){
      const f=O.faceInfo(settings),[x,y]=local(e);
      follow.tx=O.clamp((x-f.cx)/330,-1,1);follow.ty=O.clamp((f.cy-y)/310,-1,1);
    }
    if(!drag||drag.id!==e.pointerId)return;
    const dx=(e.clientX-drag.x)/cam.k,dy=(e.clientY-drag.y)/cam.k;
    if(drag.key)placePoint(drag.key,[drag.base[0]+dx,drag.base[1]+dy]);
    else{pan=[O.clamp(drag.base[0]-dx,0,1024),O.clamp(drag.base[1]-dy,0,1024)];viewport()}
  }
  function up(e){
    if(drag?.id===e.pointerId){drag=null;stage.classList.remove('dragging');refresh()}
  }
  function bind(el){
    el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,up);
    el.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.0015),e)},{passive:false});
  }
  bind(screen);bind(editor);
  screen.addEventListener('webglcontextlost',e=>{
    e.preventDefault();const newCanvas=screen.cloneNode(false);
    screen.replaceWith(newCanvas);screen=newCanvas;bind(screen);
    renderer=new O.Software(screen);if(art)renderer.load(art);viewport();
  });
  editor.onkeydown=e=>{
    if(mode!=='edit'||mark>=0)return;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(delta){e.preventDefault();placePoint(selected,settings[selected].map((n,i)=>n+delta[i]*(e.shiftKey?4:1)));refresh()}
  };
  function pause(){still=!still;previous=performance.now();refresh()}
  for(const el of all('[data-mode]'))el.onclick=()=>setMode(el.dataset.mode);
  for(const el of all('[data-back]'))el.onclick=()=>{stage.dataset.tone=el.dataset.back;refresh()};
  for(const el of all('[data-clip]'))el.onclick=()=>{
    clip=el.dataset.clip;probe='';still=false;time=0;previous=performance.now();refresh();
    if(clip==='Manual')document.querySelector('.controls').scrollTop=0;
  };
  for(const el of all('[data-point]'))el.onclick=()=>{
    selected=el.dataset.point;probe='';mark=-1;refresh();editor.focus({preventScroll:true});
  };
  for(const el of all('[data-test],[data-probe]'))el.onclick=()=>{
    const name=el.dataset.test||el.dataset.probe;
    probe=probe===name?'':name;
    if(mode==='edit'&&probe)repaint();
    if(mode==='original')mode='live';
    refresh();
  };
  $('import').onclick=()=>$('pick').click();
  $('pick').onchange=()=>{const f=$('pick').files[0];$('pick').value='';openFile(f)};
  $('sample').onclick=demo;
  $('calibrate').onclick=()=>setMode('edit');
  $('apply').onclick=()=>setMode('live');
  $('cancel').onclick=()=>{
    if(draft)syncFile(draft.file,draft.values,false);
  };
  $('triple').onclick=()=>{mark=0;probe='';selected='right';fit();refresh()};
  $('auto').onclick=()=>{
    try{
      const s=O.estimate(source);
      for(const k of [...pointerOrder,'eyeWidth','eyeHeight','mouthWidth','mouthHeight','rightScale','leftScale'])
        settings[k]=s[k];
      mark=-1;probe='';fit();refresh();
    }catch(e){fail(e)}
  };
  $('in').onclick=()=>zoomBy(1.3);$('out').onclick=()=>zoomBy(1/1.3);
  $('pct').onclick=()=>zoom>1?fit():focusFace();
  $('faceZoom').onclick=focusFace;$('fitBtn').onclick=fit;
  $('rest').onclick=()=>{Object.assign(manual,O.neutral);probe='';refresh()};
  $('reset').onclick=()=>{settings.strength=1;settings.hair=1;compile();refresh()};
  $('playToggle').onclick=pause;
  $('guide').onclick=()=>$('helpBox').showModal();
  $('closeHelp').onclick=()=>$('helpBox').close();
  $('lang').onclick=()=>{en=!en;updateText()};
  document.addEventListener('keydown',e=>{
    if($('helpBox').open||busy||loading)return;
    if(e.key==='Escape'){mark=-1;probe='';refresh()}
    if(e.code==='Space'&&mode==='live'&&!e.target.matches('input,button,a')){e.preventDefault();pause()}
  });
  document.addEventListener('paste',e=>{if(e.clipboardData.files.length)openFile(e.clipboardData.files[0])});
  document.addEventListener('dragover',e=>{e.preventDefault();$('dropHint').hidden=false});
  document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('dropHint').hidden=true});
  document.addEventListener('drop',e=>{e.preventDefault();$('dropHint').hidden=true;openFile(e.dataTransfer.files[0])});

  async function save(kind) {
    if(!file||loading||busy||updateArt||mode==='edit'||O.reason(settings))return;
    busy=true;refresh();
    const prev=still;still=true;
    const panel=document.querySelector('.controls');
    panel.inert=true;
    say('正在本机打包…','Preparing files locally…',0);
    try{
      await new Promise(r=>setTimeout(r,40));
      const blob=kind==='model'?await O.exportModel(rig,art):
        kind==='psd'?O.psd(settings,art):new Blob([JSON.stringify({format:'OnePicLive/1',settings,
          png:file.source.toDataURL('image/png'),rect:file.rect})],{type:'application/json'});
      const filename={model:'OnePicLive.zip',psd:'Portrait.psd',project:'Portrait.onepic'}[kind];
      O.download(blob,filename);
      say('已生成 '+filename+'，请在下载列表查看。',filename+' generated. Check your downloads.');
    }catch(e){
      console.error('Export failed',e);
      say('导出失败，请换用新版浏览器或缩小图片。','Export failed. Use a recent browser or a smaller image.',5200);
    }finally{panel.inert=false;still=prev;busy=false;refresh()}
  }
  $('export').onclick=()=>save('model');$('psd').onclick=()=>save('psd');$('save').onclick=()=>save('project');
  new ResizeObserver(viewport).observe(stage);
  window.addEventListener('resize',viewport);
  document.addEventListener('visibilitychange',()=>{previous=performance.now();dirty=true});
  viewport();updateText();requestAnimationFrame(tick);demo();
})();
