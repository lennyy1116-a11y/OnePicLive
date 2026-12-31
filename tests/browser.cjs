/* SPDX-License-Identifier: MIT
 * Optional end-to-end test. Only the bundled drawing and a canvas fixture are used.
 * Install Playwright separately. Pass a local file or the public HTTPS app as argv[2].
 */
'use strict';
const {chromium}=require('playwright');
const {readFileSync,mkdirSync}=require('node:fs');
const {resolve,join}=require('node:path');
const {pathToFileURL}=require('node:url');
const {inflateRawSync}=require('node:zlib');
const assert=require('node:assert/strict');
const dest=process.argv[2]||'dist/OnePicLive.html';
const online=dest.startsWith('https://');
const target=online?new URL(dest):pathToFileURL(resolve(dest));
const out=process.env.ONEPIC_TEST_OUTPUT;
if(out)mkdirSync(out,{recursive:true});

function unpack(data){
  const files={};
  let i=0;
  while(data.readUInt32LE(i)===0x04034b50){
    const size=data.readUInt32LE(i+18),len=data.readUInt16LE(i+26);
    const key=data.toString('utf8',i+30,i+30+len);
    const z=i+30+len+data.readUInt16LE(i+28);
    const content=data.subarray(z,z+size);
    files[key]=data.readUInt16LE(i+8)===8?inflateRawSync(content):content;
    assert.equal(files[key].length,data.readUInt32LE(i+22));
    i=z+size;
  }
  assert.equal(data.readUInt32LE(i),0x02014b50);
  assert.equal(data.readUInt16LE(data.length-12),Object.keys(files).length);
  return files;
}

async function exercise(browser){
  const page=await browser.newPage({offline:!online,viewport:{width:1320,height:880},
    reducedMotion:'reduce',locale:'zh-CN',acceptDownloads:true});
  page.setDefaultTimeout(15000);
  const errors=[],requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',ms=>{if(ms.type()==='error')errors.push(ms.text())});
  page.on('request',r=>{
    const u=new URL(r.url());
    if(u.protocol==='https:' || u.protocol==='http:')requests.push([r.method(),u.origin,u.pathname]);
  });
  const click=s=>page.locator(s).click();
  async function take(selector,name) {
    const [download]=await Promise.all([page.waitForEvent('download'),click(selector)]);
    assert.equal(download.suggestedFilename(),name);
    assert.equal(await download.failure(),null);
    if(out)await download.saveAs(join(out,name));
    return readFileSync(await download.path());
  }
  const file=async(name,buffer,mimeType='application/octet-stream')=>
    page.locator('#pick').setInputFiles({name,mimeType,buffer});
  const ready=()=>page.waitForFunction(()=>!document.getElementById('export').disabled
    && !document.getElementById('preview').hidden && !document.getElementById('saveRow').hidden);
  const response=await page.goto(target.href);
  if(online)assert.equal(response.status(),200);
  await ready();
  assert.match(await page.locator('#name').textContent(),online?/明日香/:/Mira/);
  if(online)assert.ok(requests.every(([m,o,path])=>m==='GET'&&o===target.origin&&path.startsWith(target.pathname)));
  else assert.deepEqual(requests,[]);
  const available=await page.locator('#offline').count();
  if(online)assert.equal(available,1);
  if(available) {
    const offline=await take('#offline','OnePicLive.html');
    assert.ok(offline.equals(readFileSync('dist/OnePicLive.html')),'offline build differs');
  }
  const initial=requests.length;
  // Cut the network after the first load, including when checking the public site.
  await page.context().setOffline(true);
  await click('#guide');await click('#closeHelp');await click('#lang');
  assert.equal(await page.locator('html').getAttribute('lang'),'en');await click('#lang');
  await click('[data-clip="Hello"]');await click('[data-test="wink"]');
  await click('[data-mode="edit"]');await click('[data-probe="closed"]');
  await click('#cancel');await ready();

  // Independent, off-center portrait with an opaque backdrop.
  const png=await page.evaluate(()=>{
    const c=document.createElement('canvas');c.width=600;c.height=800;
    const g=c.getContext('2d');
    g.fillStyle='#91e8c6';g.fillRect(0,0,600,800);
    function oval(x,y,w,h,color){
      g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fill();
    }
    oval(260,345,225,252,'#2b4355');oval(260,375,205,210,'#eec7a8');
    for(const x of [175,345]){
      oval(x,340,46,30,'#fff');oval(x,340,22,29,'#202636');oval(x-6,330,6,6,'#fff');
    }
    oval(260,450,35,5,'#743e36');
    return c.toDataURL().split(',')[1];
  });
  await file('example.png',Buffer.from(png,'base64'),'image/png');
  await page.waitForFunction(()=>document.getElementById('name').textContent==='example.png');
  await click('#triple');
  const box=await page.locator('#editor').boundingBox();
  const unit=Math.min(box.width-8,box.height-96)*.90625/800;
  for(const [x,y]of [[175,340],[345,340],[260,450]])
    await page.mouse.click(box.x+box.width/2+(x-300)*unit,box.y+box.height/2+(y-400)*unit);
  await click('#faceCuts');
  await click('[data-owner="0"]');
  const zone=await page.locator('#faceView').boundingBox();
  const paint=()=>page.mouse.click(zone.x+zone.width*.51,zone.y+zone.height*.1);
  await paint();await click('#faceUndo');
  assert.ok(await page.locator('#faceUndo').isDisabled());
  await paint();await click('[data-view="lift"]');await click('[data-view="blink"]');
  await click('#faceApply');
  await click('[data-probe="voice"]');
  await page.locator('#range-mouthHeight').press('ArrowRight');
  await click('#apply');await ready();
  await click('#removeBg');await ready();
  assert.equal(await page.locator('#removeBg').isChecked(),true);
  await click('[data-clip="Manual"]');
  await page.locator('#range-AngleX').press('End');
  const project=await take('#save','Portrait.onepic');
  const data=JSON.parse(project);
  assert.equal(data.format,'OnePicLive/3');
  assert.equal(data.settings.mouthHeight,1.01);
  assert.ok(data.face.guide.startsWith('data:image/png;base64,'));
  assert.deepEqual(data.face.frame,[...data.settings.right,...data.settings.left]);
  assert.ok(Math.abs(data.settings.mouth[0]-465.6)<1);
  await click('#sample');
  await page.waitForFunction(()=>/Mira|明日香/.test(document.getElementById('name').textContent));
  await file('again.onepic',project);
  await page.waitForFunction(()=>document.getElementById('name').textContent==='again.onepic');
  await ready();
  assert.equal(await page.locator('#removeBg').isChecked(),true);
  const files=unpack(await take('#export','OnePicLive.zip'));
  const root='OnePicLive/',refs=JSON.parse(files[root+'Portrait.model3.json']).FileReferences;
  assert.equal(files[root+refs.Moc].toString('ascii',0,4),'MOC3');
  for(const path of [...refs.Textures,refs.Physics,refs.DisplayInfo,...refs.Expressions.map(e=>e.File),
    ...Object.values(refs.Motions).flat().map(m=>m.File)])assert.ok(files[root+path],path);
  const psd=await take('#psd','Portrait.psd');
  assert.equal(psd.toString('ascii',0,4),'8BPS');
  assert.equal(psd.readUInt32BE(14),2048);
  assert.equal(psd.readInt16BE(42),-10);

  // The hand-off and free rig are independent exports. Both work offline.
  await click('[data-template="letter"]');await ready();
  const hand=unpack(await take('#export','OnePicLive.zip'));
  const letter=JSON.parse(hand[root+'Portrait.model3.json']).FileReferences;
  assert.equal(letter.Textures.length,3);assert.ok(hand[root+letter.Motions.Letter[0].File]);
  const pageData=await take('#scene','Letter.html');
  assert.match(pageData.toString(),/id="portrait"/);
  await click('#bonesOpen');await click('[data-rig=mask]');
  await click('#bindMask');await click('#kitR');await click('#kitL');
  await click('#rigKey');
  await page.locator('#rigTime').press('End');
  await page.locator('#jointName').selectOption('IndexRCurl');
  await page.locator('#jointValue').press('End');await click('#rigKey');
  const rig=unpack(await take('#rigZip','OnePicLive-Rig.zip'));
  const model=JSON.parse(rig[root+'Portrait.model3.json']).FileReferences;
  assert.equal(model.Textures.length,3);
  const action=JSON.parse(rig[root+model.Motions.Action[0].File]);
  assert.equal(action.Curves.find(c=>c.Id==='ParamIndexRCurl').Segments.at(-1),1);
  const saved=JSON.parse(await take('#rigSave','Portrait.onepic'));
  assert.ok(saved.body.kitR&&saved.body.kitL);
  assert.equal(saved.body.keys.length,2);
  await click('#rigExit');
  await click('[data-template="portrait"]');await ready();

  await file('bad.onepic',Buffer.from('{"format":"unrelated"}'));
  await page.waitForFunction(()=>document.getElementById('alert').textContent.includes('工程内容无效'));
  assert.equal(await page.locator('#name').textContent(),'again.onepic');
  await page.setViewportSize({width:360,height:790});
  await click('#lang');await click('#calibrate');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await click('#cancel');await ready();
  assert.equal(requests.length,initial,'unexpected network request after startup');
  assert.deepEqual(errors,[]);
  console.log('OK:',online?'HTTPS':'offline',target.pathname.endsWith('.html')&&!target.pathname.endsWith('index.html')?'single file':'website',
    process.env.ONEPIC_CPU?'CPU fallback':'default renderer',Object.keys(files).length,'portrait entries, PSD, project, letter HTML, rig Action, mobile');
}

(async()=>{
  const args=process.env.ONEPIC_CPU?['--disable-webgl']:['--use-angle=swiftshader'];
  const browser=await chromium.launch({executablePath:process.env.BROWSER_PATH,
    headless:true,args:[...args,'--disable-gpu','--disable-background-networking']});
  try{await exercise(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
