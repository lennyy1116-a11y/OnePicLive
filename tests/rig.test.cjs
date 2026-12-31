/* SPDX-License-Identifier: MIT */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {inflateRawSync} = require('node:zlib');
for (const name of ['rig', 'portrait', 'motion', 'basis', 'moc', 'export']) require('../src/'+name+'.js');
const O = globalThis.OnePic;

test('validation follows screen order and separates facial features', () => {
  const s = O.defaults();
  assert.equal(O.reason(s), '');
  assert.equal(O.reason({...s, right:s.left}), 'eyes');
  assert.equal(O.reason({...s, left:s.right, right:s.left}), 'eyes');
  assert.equal(O.reason({...s, mouth:[512,316]}), 'mouth');
  assert.equal(O.reason({...s, mouth:[512,505]}), 'height');
  assert.equal(O.reason({...s, eyeWidth:1.35}), 'width');
  assert.equal(O.reason({...s, left:[NaN,0]}), 'eyes');
});

function checkMesh(m) {
  const vertices = m.world, stride = 2*(m.nx+1);
  function area(a,b,c) {
    return (vertices[b]-vertices[a])*(vertices[c+1]-vertices[a+1])
         - (vertices[b+1]-vertices[a+1])*(vertices[c]-vertices[a]);
  }
  assert.ok(m.opacity>=0 && m.opacity<=1);
  if (!m.opacity) return;
  for (let y=0;y<m.ny;y++) for (let x=0;x<m.nx;x++) {
    const a = y*stride+2*x, b = a+2, c = a+stride;
    if (!(area(a,b,c)>0 && area(c+2,c,b)>0)) assert.fail(m.id+' folded at '+x+', '+y);
  }
}

test('art meshes keep their winding throughout the greeting and control extremes', () => {
  for (const d of [48,205,480]) {
    const s = {...O.defaults(),right:[512-d/2,340],left:[512+d/2,340+d*.05],
      mouth:[512,340+.68*d],headSize:.82,hair:1.4,strength:1.3};
    const player = new O.Player(O.compile(s));
    for (let i=0;i<=120;i++) player.pose(O.pose(i/30,'Hello')).forEach(checkMesh);
    for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1])
      for (const open of [0,.23,1]) {
        player.pose({AngleX:30*x,AngleY:30*y,AngleZ:30*z,Breath:1,BodyAngleX:10*y,
          HairFront:x,EyeLOpen:open,EyeROpen:open,EyeBallX:x,EyeBallY:-y,
          MouthOpenY:open,MouthForm:z}).forEach(checkMesh);
      }
    const parts = Object.fromEntries(player.pose({EyeROpen:0,MouthOpenY:1}).map(m=>[m.id,m.opacity]));
    assert.deepEqual(parts,{Portrait:1,EyeR:0,LashR:1,EyeL:1,LashL:0,Lips:0,Voice:1});
  }
});

test('the blank layout is populated with this portrait’s keyforms', async () => {
  const a = O.compile(O.defaults());
  const bytes = await O.moc(a);
  assert.equal(Buffer.from(bytes.subarray(0,4)).toString(),'MOC3');
  assert.equal(bytes.length,O.basis.length);
  const view = new DataView(bytes.buffer);
  for (const node of O.spec.tree) {
    for (const [k,offset] of O.basis.slots[node.id].entries()) {
      const points = a.grids[node.id][k];
      for (const j of [0,1,points.length-1]) {
        const v = node.parent ? points[j] : points[j]/O.spec.size-.5;
        assert.equal(view.getFloat32(4*(offset+j),true),Math.fround(v));
      }
    }
  }
  const b = await O.moc(O.compile({...O.defaults(),mouth:[510,578]}));
  assert.ok(bytes.some((x,i)=>x!==b[i]));
  a.grids.Body[0][1]=NaN;
  await assert.rejects(O.moc(a),/coordinate/);
});

test('motions fit the published parameters, idle loops and all references resolve', () => {
  const files = JSON.parse(JSON.stringify(O.runtime())), refs = files['Portrait.model3.json'].FileReferences;
  assert.ok(files[refs.Physics] && files[refs.DisplayInfo]);
  for (const {File} of refs.Expressions) assert.ok(files[File]);
  for (const [key,[{File}]] of Object.entries(refs.Motions)) {
    const {Meta,Curves} = files[File];
    let n=0;
    for (const {Id,Segments:s} of Curves) {
      const [lo,hi] = O.spec.ids[Id.slice(5)];
      assert.equal(s[0],0);
      assert.equal(s.at(-2),Meta.Duration);
      if (key==='Idle') assert.equal(s[1],s.at(-1));
      for (let i=1;i<s.length;i+=3) {
        assert.ok(s[i]>=lo && s[i]<=hi,Id);
        if (i===1) continue;
        assert.equal(s[i-2],0);
        assert.ok(s[i-1]>s[i-4]);
        n++;
      }
    }
    assert.equal(n,Meta.TotalSegmentCount);
    assert.equal(Curves.length,Meta.CurveCount);
    assert.equal(Meta.TotalPointCount,n+Curves.length);
  }
});

test('ZIP headers, compressed content and CRC-32 check value', async () => {
  const zip=await O.zip({'test':'123456789','long':'hello'.repeat(200)});
  const buf=Buffer.from(await zip.arrayBuffer());
  assert.equal(buf.readUInt32LE(0),0x04034b50);
  assert.equal(buf.readUInt32LE(14),0xcbf43926);
  const next=30+4+buf.readUInt32LE(18), start=next+30+4;
  const chunk=buf.subarray(start,start+buf.readUInt32LE(next+18));
  const out=buf.readUInt16LE(next+8)===8?inflateRawSync(chunk):chunk;
  assert.equal(out.toString(),'hello'.repeat(200));
  assert.equal(buf.readUInt32LE(buf.length-22),0x06054b50);
  assert.equal(buf.readUInt16LE(buf.length-12),2);
});
