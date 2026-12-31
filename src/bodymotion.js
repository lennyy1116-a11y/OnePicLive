/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  const O=OnePic,B=O.body;
  function runtime(rig) {
    const files=O.runtime(O.freeSpec),refs=files['Portrait.model3.json'].FileReferences;
    refs.Textures.push('textures/hand.png');
    const {keys,pose}=rig.body;
    const frames=keys.length?keys:[{t:0,pose}];
    const seconds=Math.max(.5,frames.at(-1).t);
    const steps=Math.ceil(seconds*30);
    const samples=Array.from({length:steps+1},(_,i)=>B.poseAt(frames,i*seconds/steps));
    let total=0;
    const Curves=Object.keys(B.params).map(k=>{
      const seg=[0,samples[0][k]];
      for(let i=1;i<=steps;i++){
        const v=samples[i][k];
        if(i<steps&&samples[i-1][k]===v&&samples[i+1][k]===v)continue;
        seg.push(0,+(seconds*i/steps).toFixed(6),+v.toFixed(6));total++;
      }
      return {Target:'Parameter',Id:'Param'+k,Segments:seg};
    });
    const File='motions/Action.motion3.json';
    files[File]={Version:3,Meta:{Duration:seconds,Fps:30,Loop:false,AreBeziersRestricted:true,
      CurveCount:Curves.length,TotalSegmentCount:total,TotalPointCount:total+Curves.length,
      UserDataCount:0,UserDataSize:0,TotalUserDataSize:0,FadeInTime:0,FadeOutTime:0},Curves};
    refs.Motions.Action=[{File,FadeInTime:0,FadeOutTime:0}];
    return files;
  }
  const length=v=>Math.hypot(...v);
  const sub=(u,v)=>u.map((x,i)=>x-v[i]);
  function bend(a,b,c){
    const u=sub(b,a),v=sub(c,b);
    return Math.acos(O.clamp(u.reduce((s,x,i)=>s+x*v[i],0)/(length(u)*length(v)||1),-1,1));
  }
  // Transfer directions rather than bone lengths. A GLB/VRM supplies a
  // skeleton reference, never hidden textures for a different drawing.
  function referencePose(joints,points,yaw=0,prior={}) {
    const p={...B.rest,...prior};
    const q=O.projectReference(points,yaw);
    const x=q.leftUpperArm||q.leftUpperLeg,y=q.rightUpperArm||q.rightUpperLeg;
    if(x&&y&&x[0]<y[0])for(const v of Object.values(q))v[0]*=-1;
    let hits=0;
    function apply(id,from,to) {
      if(!q[from]||!q[to]||B.dist(q[from],q[to])<1e-6)return;
      B.aim(joints,p,id,B.angle(q[from],q[to]));hits++;
    }
    apply('Spine','hips','spine');
    apply('Chest','spine','neck');
    apply('Head','neck','head');
    for(const d of B.sides){
      const side=d==='R'?'right':'left';
      for(const [id,a,b] of [
        ['Thigh','UpperLeg','LowerLeg'],['Shin','LowerLeg','Foot'],['Foot','Foot','Toes'],
        ['Arm','UpperArm','LowerArm'],['Forearm','LowerArm','Hand'],['Hand','Hand','MiddleProximal']
      ])apply(id+d,side+a,side+b);
      for(const digit of B.digits){
        const key=side+(digit==='Small'?'Little':digit);
        const seq=['Metacarpal','Proximal','Intermediate','Distal','Tip'].map(k=>points[key+k]).filter(Boolean);
        if(seq.length<3)continue;
        let sum=0;
        for(let i=2;i<seq.length;i++)sum+=bend(seq[i-2],seq[i-1],seq[i]);
        p[digit+d+'Curl']=O.clamp(sum/(seq.length-2)/1.18);
        hits++;
      }
    }
    if(!hits)throw Error('skeleton');
    return p;
  }
  Object.assign(B,{runtime,referencePose});
})();
