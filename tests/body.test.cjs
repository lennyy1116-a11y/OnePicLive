/* SPDX-License-Identifier: MIT */
'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
for(const name of ['rig','hands','cues','skeleton','bodyrig','bodymotion','portrait','motion',
  'reference','handbasis','freebasis','moc'])require('../src/'+name+'.js');
const O=OnePic,B=O.body;
const make=()=>B.blank(B.landmarks([200,50,624,920]));
const length=(xy,bone)=>B.dist(xy[bone.start],xy[bone.end]);

test('two-link IK reaches the pointer without stretching either side',()=>{
  const {joints,pose}=make();
  for(const d of B.sides){
    for(const [end,root,dx,dy] of [['wrist','shoulder',156,90],['ankle','hip',69,331]]){
      const [x,y]=joints[root+d],target=[x+(d==='R'?-dx:dx),y+dy];
      B.drag(joints,pose,end+d,target);
      const {xy}=B.forward(joints,pose);
      assert.ok(B.dist(xy[end+d],target)<1e-5,end+d);
      for(const b of B.boneList.filter(b=>b.end))assert.ok(Math.abs(length(joints,b)-length(xy,b))<1e-5);
    }
  }
});
test('custom pose, timeline and finger replacement survive native export',async()=>{
  const cfg=make();
  cfg.kitR=true;cfg.kitL=true;cfg.keys=B.sampleMove('wave');
  const boxes=Object.fromEntries(B.boneList.map(b=>[b.id,[320,200,320,350]]));
  const rig=B.compile(O.defaults(),cfg,boxes,20);
  const p=new O.Player(rig),meshes=p.pose({}),get=id=>meshes.find(m=>m.id===id).world.slice();
  const before=['DigitIndexR','DigitIndexL','DigitPalmR'].map(get);
  p.pose({IndexRCurl:1});
  assert.notDeepEqual(get('DigitIndexR'),before[0]);
  assert.deepEqual(get('DigitIndexL'),before[1]);
  assert.deepEqual(get('DigitPalmR'),before[2]);
  const moc=await O.moc(rig);
  assert.equal(Buffer.from(moc).toString('ascii',0,4),'MOC3');
  const files=B.runtime(rig);
  const action=files[files['Portrait.model3.json'].FileReferences.Motions.Action[0].File];
  assert.equal(action.Meta.Duration,3.25);
  assert.equal(action.Meta.CurveCount,Object.keys(B.params).length);
  assert.ok(action.Curves.some(c=>c.Id==='ParamForearmR'&&c.Segments.length>10));
  cfg.keys=[];cfg.pose.HandR=40;
  const fixed=B.runtime(rig)['motions/Action.motion3.json'];
  assert.equal(fixed.Curves.find(c=>c.Id==='ParamHandR').Segments[1],40);
});
test('reject invalid joint projects and ensure generated presets stay within bounds',()=>{
  for(const id of ['wave','step','bow']){
    const cfg=make();cfg.keys=B.sampleMove(id);
    for(let i=0;i<60;i++){
      cfg.pose=B.poseAt(cfg.keys,i/15);
      assert.equal(B.checkProject(cfg),cfg);
    }
    cfg.keys[1].t=0;
    assert.throws(()=>B.checkProject(cfg));
  }
  const cfg=make();cfg.joints.wristL[1]=Infinity;assert.throws(()=>B.checkProject(cfg));
});
test('letter model uses a single wrist and the envelope releases before withdrawal',async()=>{
  const rig=O.compile({...O.defaults(),letter:true});
  const p=new O.Player(rig);
  assert.equal(p.pose({}).length,18);
  const files=O.runtime(rig.spec),refs=files['Portrait.model3.json'].FileReferences;
  assert.equal(Object.keys(refs.Motions).length,8);
  assert.equal(refs.Textures.length,3);
  assert.ok(p.pose({Take:1}).find(m=>m.id==='Letter').opacity===0);
  assert.ok((await O.moc(rig)).length>0);
  for(const t of [0,1.2,3.5,4.7,6,7.6]){
    for(const m of p.pose(O.pose(t,'Letter',true)))assert.ok(m.world.every(Number.isFinite));
  }
});
