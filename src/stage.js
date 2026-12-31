/* SPDX-License-Identifier: MIT
 * Runs in the exported HTML. No editor, network calls, SDK or camera.
 */
'use strict';
(() => {
  const $=id=>document.getElementById(id),O=OnePic;
  const {settings:s,images,body,lang}=JSON.parse($('portrait').textContent);
  const lines={
    'zh-CN':['未寄出的信','等一下。','这个……给你。','接过信','手都举酸了，你到底接不接？','那我收回去了。','向我伸手','……再给你一次机会。','不许当着我的面拆！','……记得回信。','拆开信封','明天见。约好了哦。','再读一遍','收好信','明天下午四点半，来阅览室。\n\n靠窗的两个位子，我都占好了。\n\n要是你早到了，也可以先看书。……不准自己先看日落！','暂停','继续','重来','先看信啦！','无法加载画面。请在浏览器中打开完整的 HTML 文件。'],
    'zh-TW':['未寄出的信','等一下。','這個……給你。','接過信','手都舉痠了，到底要不要接呀？','那我收回去了。','伸出手','……再給你一次機會。','不准當著我的面拆！','……記得回信。','拆開信封','明天見。說好了喔。','再讀一遍','收好信','明天下午四點半，來閱覽室。\n\n靠窗的兩個位子，我都佔好了。\n\n要是你早到了，也可以先看書。……不准自己先看夕陽！','暫停','繼續','重來','先看信啦！','無法載入畫面。請在瀏覽器中開啟完整的 HTML 檔案。'],
    en:['The Unsent Letter','Wait a second.','This… is for you.','Take the letter','My arm’s getting tired. Well?','Fine. I’ll take it back.','Reach out','…One more chance.','Don’t open it in front of me!','…Write back, okay?','Open the letter','See you tomorrow. Promise?','Read again','Keep it','Come to the reading room at 4:30 tomorrow afternoon.\n\nI saved us two seats by the window.\n\nIf you get there early, you can read a little. Just don’t watch the sunset without me!','Pause','Resume','Replay','The letter first!','Unable to load. Open the complete HTML file in a browser.'],
    ja:['出せなかった手紙','ちょっと待って。','これ……あげる。','手紙を受け取る','腕が疲れちゃうよ。まだ？','じゃあ、返してもらうから。','手を伸ばす','……もう一回だけね。','目の前で開けないでよ！','……返事、忘れないでね。','封を開ける','また明日。約束だよ。','もう一度読む','大切にしまう','明日の午後４時半、閲覧室に来て。\n\n窓際の席、二つ取っておいたから。\n\n早く着いたら、本でも読んでてね。……夕焼け、先に一人で見ちゃだめだよ！','一時停止','再開','最初から','手紙が先！','読み込めません。完全な HTML ファイルをブラウザで開いてください。'],
    ko:['부치지 못한 편지','잠깐만.','이거…… 너한테 주는 거야.','편지 받기','팔 아파. 받을 거야, 말 거야?','그럼 다시 가져갈게.','손 내밀기','……한 번 더 기회를 줄게.','내 앞에서 열어 보지 마!','……답장 잊지 마.','편지 열기','내일 봐. 약속한 거다?','다시 읽기','편지 간직하기','내일 오후 네 시 반에 열람실로 와.\n\n창가 자리 두 개는 맡아 뒀어.\n\n일찍 오면 책이라도 먼저 읽고 있어. ……혼자 먼저 노을 보면 안 돼!','일시 정지','계속','다시 시작','편지부터 봐!','불러오지 못했습니다. 브라우저에서 전체 HTML 파일을 열어 주세요.']
  };
  const L=lines[lang]||lines.en;
  document.documentElement.lang=lang;
  document.title=$('title').textContent=L[0];
  $('keep').textContent=L[13];$('note').textContent=body.trim()||L[14];
  $('actor').setAttribute('aria-label',L[0]);
  const player=new O.Player(O.compile(s));
  const f=O.faceInfo(s),screen=$('actor'),view=O.renderer(screen),paper=$('letter');
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let t=0,taken=Infinity,react=-10,kept=false,paused=false,last=0,frame=0;
  let env,cam,ready=false;
  const pauseButton=$('pause'),cue=$('cue');
  function labels(){
    pauseButton.title=L[paused?16:15];
    pauseButton.setAttribute('aria-label',pauseButton.title);
    pauseButton.textContent=paused?'▶':'Ⅱ';
    $('restart').title=L[17];$('restart').setAttribute('aria-label',L[17]);
  }
  function caption(){
    const u=t-taken;
    let [line,verb]=t<react+1.46?[18]:t<taken?
      (t<1.88?[1]:t<2.56?[2]:t<5.86?[2,3]:t<8.45?[4,3]:t<10.2?[5,6]:[7,6]):
      (kept?[11,12]:u<2.7?[8]:u<3.3?[9]:[9,10]);
    if($('words').textContent!==L[line])$('words').textContent=L[line];
    cue.disabled=!verb;
    if(verb&&cue.textContent!==L[verb])cue.textContent=L[verb];
  }
  function fit(){
    const w=innerWidth,h=innerHeight,narrow=w<=h*1.10;
    const display=Math.min(w,Math.ceil(1.28*h)),offset=(narrow?.5:.621)*w;
    const left=O.clamp(Math.round(offset-display/2),0,w-display);
    const px=view instanceof O.Software?Math.min(1,740/Math.max(display,h)):Math.min(2,devicePixelRatio||1,1730/Math.max(display,h));
    screen.style.left=left+'px';screen.style.width=display+'px';screen.style.height=h+'px';
    screen.width=Math.round(display*px);screen.height=Math.round(h*px);
    const size=narrow?Math.min(w*1.57,h*.94):Math.min(h*1.12,w*.81);
    const target=narrow?Math.min(h*.54,size*.59+h*.10):h*.506;
    cam={k:size*px/1024,x:512-(offset-left-display*.5)*1024/size,y:512-(target-h*.5)*1024/size};
    draw();
  }
  function draw(){
    if(!ready)return;
    const p=O.cues.accept(t,taken);
    if(t-react<1.98)O.cues.react(p,t-react,s.mirror?-1:1);
    if(reduce){p.Wind=0;p.Sway=0;p.AngleZ*=.6}
    const parts=player.pose(O.cues.mapped(p));
    view.draw(parts,cam);
    env=parts.find(m=>m.id==='Letter');
    caption();
  }
  function schedule(){
    if(ready&&!frame&&!paused&&!paper.open&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  function tick(now){
    frame=0;
    if(paused||paper.open||document.hidden)return;
    if(!last||now-last>=(view instanceof O.Software?45:29)){
      if(last)t+=Math.min(.10,(now-last)/1000);
      last=now;draw();
    }
    schedule();
  }
  function pause(on){
    paused=on;labels();last=0;schedule();
  }
  function replay(){
    if(!ready)return;
    if(paper.open)paper.close();
    t=0;taken=Infinity;react=-10;kept=false;
    draw();pause(false);
  }
  function next(){
    if(!ready||paper.open)return;
    if(taken===Infinity){
      if(t<1.8)return;
      react=-10;taken=t;pause(false);draw();
    }else if(t-taken>=3.3){
      paper.showModal();$('keep').focus();
    }
  }
  function hit(e){
    const b=screen.getBoundingClientRect();
    const x=cam.x+((e.clientX-b.left)/b.width-.5)*screen.width/cam.k;
    const y=cam.y+((e.clientY-b.top)/b.height-.5)*screen.height/cam.k;
    if(env&&taken===Infinity&&t>=1.8){
      const v=env.world,xs=v.filter((_,i)=>i%2===0),ys=v.filter((_,i)=>i%2);
      if(x>=Math.min(...xs)-8&&x<=Math.max(...xs)+8&&y>=Math.min(...ys)-8&&y<=Math.max(...ys)+8)return 'letter';
    }
    if(Math.hypot(x-f.cx,y-f.cy)<f.d*1.3)return 'face';
    return '';
  }
  screen.onpointermove=e=>screen.style.cursor=hit(e)?'pointer':'default';
  screen.onclick=e=>{
    const h=hit(e);
    if(h==='letter')next();
    else if(h==='face'&&t-react>1.4){react=t;pause(false)}
  };
  $('keep').onclick=()=>paper.close();
  paper.onclose=()=>{kept=Number.isFinite(taken);last=0;draw();schedule()};
  $('restart').onclick=replay;pauseButton.onclick=()=>pause(!paused);cue.onclick=next;
  document.addEventListener('keydown',e=>{
    if(!ready||e.repeat||e.altKey||e.ctrlKey||e.metaKey||paper.open)return;
    const key=e.key.toLowerCase();
    if(key==='r')replay();
    if(key==='p')pause(!paused);
    if((key===' '||key==='enter')&&!(e.target instanceof HTMLButtonElement)){
      e.preventDefault();next();
    }
  });
  addEventListener('resize',fit);
  document.addEventListener('visibilitychange',()=>{last=0;schedule()});
  labels();
  Promise.all(images.map(async data=>{
    const i=new Image();i.src=data;await i.decode();
    const c=document.createElement('canvas');c.width=i.width;c.height=i.height;
    c.getContext('2d').drawImage(i,0,0);return c;
  })).then(([base,atlas,hand])=>{
    view.load({base,atlas,hand});ready=true;$('loading').hidden=true;fit();schedule();
  }).catch(()=>$('loading').textContent=L[19]);
})();
