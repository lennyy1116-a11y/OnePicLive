/* SPDX-License-Identifier: MIT */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.OnePic = {};
require('../src/reference.js');
const {readReference, projectReference} = OnePic;

// Fixtures stay in memory. No loaders, filesystem access or third-party models.
function glb(model, bin) {
  const json = Buffer.from(JSON.stringify({asset:{version:'2.0'}, ...model}));
  const padded = n => (n+3)&~3;
  const size = 20+padded(json.length)+(bin ? 8+padded(bin.length) : 0);
  const bytes = Buffer.alloc(size);
  bytes.write('glTF');
  bytes.writeUInt32LE(2,4);
  bytes.writeUInt32LE(size,8);
  bytes.writeUInt32LE(padded(json.length),12);
  bytes.write('JSON',16);
  const end = 20+padded(json.length);
  json.copy(bytes,20);
  bytes.fill(32,20+json.length,end);
  if (bin) {
    bytes.writeUInt32LE(padded(bin.length),end);
    bytes.write('BIN\0',end+4);
    bin.copy(bytes,end+8);
  }
  return bytes.buffer;
}

test('static Mixamo skeleton includes unnamed ancestors and the original world transform', async () => {
  const data = glb({nodes:[
    {matrix:[0,2,0,0, -3,0,0,0, 0,0,1,0, 10,20,1,1], children:[1]},
    {name:'mixamorig:Hips', translation:[1,0,2], children:[2]},
    {translation:[0,2,0], children:[3]},
    {name:'Armature|mixamorig1:LeftArm', translation:[1,0,0], children:[4]},
    {name:'mixamorigLeftForeArm', translation:[1,0,0], children:[5]},
    {name:'mixamorig_LeftHand', translation:[1,0,0], children:[6,7]},
    {name:'mixamorig:LeftHandPinky1', translation:[0,0,1]},
    {name:'mixamorig:LeftHandPinky2', translation:[0,0,2]}
  ]});
  assert.deepEqual(await readReference(data), {duration:0, frames:[{t:0, points:{
    hips:[10,22,3], leftUpperArm:[4,24,3], leftLowerArm:[4,26,3],
    leftHand:[4,28,3], leftLittleProximal:[4,28,4], leftLittleIntermediate:[4,28,5]
  }}]});
});

test('VRM 0 and 1 humanBones take precedence over misleading node names', async () => {
  const ids={hips:0,spine:1,chest:2,neck:3,head:4,rightHand:5,rightIndexProximal:6};
  const nodes=Object.keys(ids).map((_,i)=>({
    name:i===5?'leftHand':'joint'+i, translation:[0,1,0], children:i===6?[]:[i+1]
  }));
  const old=Object.entries(ids).map(([bone,node])=>({bone,node}));
  const modern=Object.fromEntries(old.map(({bone,node})=>[bone,{node}]));
  for (const extensions of [
    {VRM:{humanoid:{humanBones:old}}},
    {VRMC_vrm:{specVersion:'1.0',humanoid:{humanBones:modern}}}
  ]) {
    const {frames:[{points}]}=await readReference(glb({extensions,nodes}));
    assert.deepEqual(points,{
      hips:[0,1,0],spine:[0,2,0],chest:[0,3,0],neck:[0,4,0],head:[0,5,0],
      rightHand:[0,6,0],rightIndexProximal:[0,7,0]
    });
  }
});

test('prefers skin joints and recognizes sides, toes and proximal fingers without VRM metadata', async () => {
  const names={
    hips:'pelvis',spine:'mixamorig:Spine',chest:'mixamorig:Spine1',head:'J_Bip_C_Head',
    leftUpperLeg:'mixamorig:LeftUpLeg',leftLowerLeg:'mixamorig:LeftLeg',
    leftFoot:'mixamorig:LeftFoot',leftToes:'mixamorig:LeftToeBase',
    rightUpperLeg:'thigh.R',rightLowerLeg:'calf_r',rightFoot:'foot.R',rightToes:'ball_r',
    rightUpperArm:'upper_arm.R',rightLowerArm:'lowerarm_r',rightHand:'J_Bip_R_Hand',
    rightThumbProximal:'thumb.01.R',rightIndexProximal:'f_index.01.R',rightMiddleProximal:'RightHandMiddle1',
    rightRingProximal:'ring_01_r',rightLittleProximal:'RightLittleProximal'
  };
  const nodes=[{name:'Head',mesh:0}, ...Object.values(names).map((name,i)=>({name,translation:[i+1,1,0]}))];
  const {frames:[{points}]}=await readReference(glb({nodes,skins:[{joints:nodes.slice(1).map((_,i)=>i+1)}]}));
  assert.deepEqual(Object.keys(points).sort(),Object.keys(names).sort());
  for (const [i,key] of Object.keys(names).entries()) assert.deepEqual(points[key],[i+1,1,0],key);
});

function movie(nodes,tracks) {
  const bufferViews=[], accessors=[], chunks=[];
  let offset=0;
  function add(type,data,stride) {
    const width={SCALAR:1,VEC3:3,VEC4:4}[type], count=data.length/width;
    // Exercise nonzero view and accessor offsets, and optional interleaving.
    const step=stride || width*4, bytes=Buffer.alloc(4+count*step,255);
    data.forEach((v,i)=>bytes.writeFloatLE(v,4+Math.floor(i/width)*step+4*(i%width)));
    const view={buffer:0,byteOffset:offset,byteLength:bytes.length};
    if (stride) view.byteStride=step;
    chunks.push(bytes);
    offset+=bytes.length;
    const bufferView=bufferViews.push(view)-1;
    return accessors.push({bufferView,byteOffset:4,componentType:5126,count,type})-1;
  }
  const channels=[], samplers=[];
  for (const {node,path,times,values,interpolation,stride} of tracks) {
    const input=add('SCALAR',times);
    const output=add(path==='rotation'?'VEC4':'VEC3',values,stride);
    channels.push({sampler:samplers.length,target:{node,path}});
    samplers.push({input,output,interpolation});
  }
  const doc={nodes,bufferViews,accessors,buffers:[{byteLength:offset}],animations:[{channels,samplers}]};
  return {doc,bin:Buffer.concat(chunks)};
}
function near(actual,want) {
  assert.equal(actual.length,want.length);
  want.forEach((v,i)=>assert.ok(Math.abs(actual[i]-v)<1e-5,actual+' vs '+want));
}

test('24 Hz TRS: animated ancestor, shortest-arc quaternion, scale, and STEP key boundaries', async () => {
  const {doc,bin}=movie([
    {children:[1,3],translation:[99,0,0]},
    {name:'hips',children:[2],translation:[1,2,3]},
    {name:'leftHand',translation:[1,0,0]},
    {name:'rightHand'}
  ],[
    {node:0,path:'translation',times:[0,1],values:[0,0,0, 4,0,0],stride:16},
    {node:1,path:'rotation',times:[0,1],values:[0,0,0,1, 0,0,-Math.sqrt(3)/2,-.5]},
    {node:1,path:'scale',times:[0,1],values:[1,1,1, 3,1,1]},
    {node:3,path:'translation',times:[.25,.5],values:[1,1,1, -1,2,1],interpolation:'STEP'}
  ]);
  const {duration,frames}=await readReference(glb(doc,bin));
  assert.equal(duration,1);
  assert.equal(frames.length,25);
  assert.equal(frames[0].t,0);
  assert.equal(frames[6].t,.25);
  assert.equal(frames.at(-1).t,1);
  assert.deepEqual(frames[0].points,{hips:[1,2,3],leftHand:[2,2,3],rightHand:[1,1,1]});
  near(frames[6].points.leftHand,[2+Math.sqrt(3)*.75,2.75,3]);
  near(frames[12].points.leftHand,[4,2+Math.sqrt(3),3]);
  near(frames[24].points.leftHand,[3.5,2+1.5*Math.sqrt(3),3]);
  assert.deepEqual(frames[6].points.rightHand,[2,1,1]);
  assert.deepEqual(frames[12].points.rightHand,[1,2,1]);
  assert.deepEqual(frames[24].points.rightHand,[3,2,1]);
});

test('a lone hand needs no hips; bending one finger moves the distal joint and tip', async () => {
  const names=['Left_Forearm','Left_Hand','Left_Index_Metacarpal','Left_Index_Proximal',
    'Left_Index_Intermediate','Left_Index_Distal','Left_Index_Tip'];
  const nodes=names.map((name,i)=>({name,translation:[i?1:0,0,0],children:i<6?[i+1]:[]}));
  const {doc,bin}=movie(nodes,[
    {node:4,path:'rotation',times:[0,1],values:[0,0,0,1, 0,0,Math.SQRT1_2,Math.SQRT1_2]}
  ]);
  const {frames}=await readReference(glb(doc,bin));
  assert.deepEqual(frames[0].points,{
    leftLowerArm:[0,0,0],leftHand:[1,0,0],leftIndexMetacarpal:[2,0,0],
    leftIndexProximal:[3,0,0],leftIndexIntermediate:[4,0,0],leftIndexDistal:[5,0,0],leftIndexTip:[6,0,0]
  });
  near(frames.at(-1).points.leftIndexIntermediate,[4,0,0]);
  near(frames.at(-1).points.leftIndexDistal,[4,1,0]);
  near(frames.at(-1).points.leftIndexTip,[4,2,0]);
});

test('Mixamo finger chains retain four distinct joints, including pinky tips', async () => {
  const nodes=['Index','Pinky','Thumb'].flatMap(f=>[1,2,3,4].map(i=>({
    name:'mixamorig:RightHand'+f+i,translation:[0,i,0]
  })));
  const {frames:[{points}]}=await readReference(glb({nodes}));
  for (const finger of ['Index','Little','Thumb']) {
    assert.deepEqual(points['right'+finger+'Proximal'],[0,1,0]);
    assert.deepEqual(points['right'+finger+'Intermediate'],[0,2,0]);
    assert.deepEqual(points['right'+finger+'Distal'],[0,3,0]);
    assert.deepEqual(points['right'+finger+'Tip'],[0,4,0]);
  }
});

test('orthographic yaw preserves anatomical names, including crossed hands and fingers', () => {
  const points={leftHand:[2,4,3], rightHand:[-1,1,-4], leftIndexTip:[3,5,2]};
  assert.deepEqual(projectReference(points),{leftHand:[2,-4],rightHand:[-1,-1],leftIndexTip:[3,-5]});
  const side=projectReference(points,90);
  near(side.leftHand,[3,-4]);
  near(side.rightHand,[-4,-1]);
  near(projectReference(points,180).leftIndexTip,[-3,-5]);
  assert.deepEqual(projectReference({leftHand:points.rightHand,rightHand:points.leftHand}),
    {leftHand:[-1,-1],rightHand:[2,-4]});
  assert.deepEqual(points.leftHand,[2,4,3]);
});

test('CUBICSPLINE scales derivatives by segment length and normalizes the interpolated rotation', async () => {
  const nodes=[{name:'hips',children:[1]}, {name:'leftHand',translation:[1,0,0]}];
  const {doc,bin}=movie(nodes,[
    {node:0,path:'translation',times:[0,2],interpolation:'CUBICSPLINE',values:[
      0,0,0, 0,0,0, 2,0,0,  0,0,0, 4,0,0, 0,0,0
    ]},
    {node:0,path:'rotation',times:[0,2],interpolation:'CUBICSPLINE',values:[
      0,0,0,0, 0,0,0,1, 0,0,0,0,  0,0,0,0, 0,0,1,0, 0,0,0,0
    ]}
  ]);
  const {frames}=await readReference(glb(doc,bin));
  near(frames[0].points.leftHand,[1,0,0]);
  near(frames[24].points.hips,[2.5,0,0]);
  near(frames[24].points.leftHand,[2.5,1,0]);
  near(frames[48].points.leftHand,[3,0,0]);
});

test('normalized integer rotations use the component width, not float offsets', async () => {
  for (const [componentType,bytes,max] of [[5120,1,127],[5121,1,255],[5122,2,32767],[5123,2,65535]]) {
    const {doc,bin}=movie([{name:'hips',children:[1]},{name:'head',translation:[0,1,0]}],[
      {node:0,path:'rotation',times:[0,1],values:Array(8).fill(0)}
    ]);
    const a=doc.accessors[1], start=doc.bufferViews[a.bufferView].byteOffset+a.byteOffset;
    Object.assign(a,{componentType,normalized:true});
    bin.writeUIntLE(max,start+3*bytes,bytes);
    bin.writeUIntLE(max,start+6*bytes,bytes);
    const {frames}=await readReference(glb(doc,bin));
    near(frames[12].points.head,[-1,0,0]);
    near(frames[24].points.head,[0,-1,0]);
  }
});

test('sparse translation keys can override an implicit zero base, with ordered in-range indices', async () => {
  const nodes=[{name:'hips',children:[1]},{name:'head',translation:[0,1,0]}];
  const {doc,bin}=movie(nodes,[{node:0,path:'translation',times:[0,1,2],values:[4,0,0, 2,0,0]}]);
  const a=doc.accessors[1], indices=doc.bufferViews.push({buffer:0,byteOffset:bin.length,byteLength:2})-1;
  a.sparse={count:2,indices:{bufferView:indices,componentType:5121},
    values:{bufferView:a.bufferView,byteOffset:a.byteOffset}};
  delete a.bufferView;
  delete a.byteOffset;
  a.count=3;
  doc.buffers[0].byteLength+=2;
  const fixture=ids=>glb(doc,Buffer.concat([bin,Buffer.from(ids)]));
  const {frames}=await readReference(fixture([1,2]));
  assert.deepEqual(frames[0].points.head,[0,1,0]);
  assert.deepEqual(frames[24].points.head,[4,1,0]);
  assert.deepEqual(frames[36].points.head,[3,1,0]);
  await rejects(fixture([1,1]));
  await rejects(fixture([0,3]));
});

test('only the first clip plays; long clips are cut, not squeezed, and short ones keep the endpoint', async () => {
  const {doc,bin}=movie([{name:'hips',children:[1]},{name:'head'}],[
    {node:0,path:'translation',times:[0,30],values:[0,0,0, 30,0,0]},
    {node:1,path:'translation',times:[0,.0625],values:[0,1,0, 0,2,0]}
  ]);
  const {channels,samplers}=doc.animations[0];
  doc.animations=channels.map(channel=>({channels:[channel],samplers}));
  const long=await readReference(glb(doc,bin));
  assert.equal(long.duration,20);
  assert.equal(long.frames.length,481);
  assert.equal(long.frames.at(-1).t,20);
  assert.deepEqual(long.frames.at(-1).points.head,[20,0,0]);
  doc.animations.reverse();
  const short=await readReference(glb(doc,bin));
  assert.equal(short.duration,.0625);
  assert.deepEqual(short.frames.map(f=>f.t),[0,1/24,.0625]);
  assert.deepEqual(short.frames.at(-1).points.head,[0,2,0]);
});

test('float32 timestamps on the 24 Hz grid do not delay STEP or duplicate the endpoint', async () => {
  const {doc,bin}=movie([{name:'hips'},{name:'neck'}],[
    {node:0,path:'translation',times:[0,1/24,2/24],values:[0,0,0, 1,0,0, 2,0,0],interpolation:'STEP'}
  ]);
  const {frames}=await readReference(glb(doc,bin));
  assert.deepEqual(frames.map(f=>f.points.hips[0]),[0,1,2]);
});

const rejects=(data,message='reference')=>assert.rejects(async()=>readReference(data),{name:'Error',message});

test('valid containers without a usable skeleton have a separate error', async () => {
  await rejects(glb({}),'skeleton');
  await rejects(glb({nodes:[{name:'Cube'},{name:'Camera'}]}),'skeleton');
  await rejects(glb({nodes:[{name:'Head'}]}),'skeleton');
});

test('rejects truncated containers, URI resources, invalid bindings and non-tree hierarchies', async () => {
  const nodes=[{name:'hips',children:[1]}, {name:'head'}];
  const input=glb({nodes});
  await rejects(new ArrayBuffer(3));
  await rejects(input.slice(0,-1));
  for (const [offset,n] of [[0,0],[4,1],[12,0xfffffff0],[16,0]]) {
    const data=input.slice(0);
    new DataView(data).setUint32(offset,n,true);
    await rejects(data);
  }
  await rejects(glb({nodes,images:[{uri:'image.png'}]}));
  await rejects(glb({nodes,buffers:[{uri:'data:application/octet-stream;base64,AA==',byteLength:1}]}));
  await rejects(glb({nodes,extensions:{VRMC_vrm:{humanoid:{humanBones:{head:{node:8}}}}}}));
  await rejects(glb({nodes:[...nodes,{children:[1]}]}));
  await rejects(glb({nodes:[nodes[0],{name:'head',children:[0]}]}));
  await rejects(glb({nodes:[nodes[0],{name:'head',rotation:[0,0,0,0]}]}));
  await rejects(glb({nodes:[nodes[0],{name:'head',matrix:[1,0,0,1, 0,1,0,0, 0,0,1,0, 0,0,0,1]}]}));
});

test('invalid timing, accessors, interpolation and repeated TRS targets never yield a partial pose', async () => {
  const nodes=[{name:'hips',children:[1]},{name:'neck'}];
  for (const breakIt of [
    (d,b)=>b.writeFloatLE(0,8),
    (d,b)=>b.writeFloatLE(NaN,d.bufferViews[1].byteOffset+4),
    d=>d.accessors[1].count=0x7fffffff,
    d=>d.accessors[1].count=1,
    d=>d.accessors[0].byteOffset=3,
    d=>d.bufferViews[0].byteLength=8,
    d=>d.bufferViews[1].byteOffset+=4,
    d=>d.animations[0].samplers[0].interpolation='UNKNOWN',
    d=>d.animations[0].channels.push(d.animations[0].channels[0])
  ]) {
    const {doc,bin}=movie(nodes,[{node:0,path:'translation',times:[0,1],values:[0,0,0, 1,1,1]}]);
    breakIt(doc,bin);
    await rejects(glb(doc,bin));
  }
});
