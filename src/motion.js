/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  const {neutral,smooth,mix}=OnePic;
  const circle=Math.PI*2;
  const range=(x,a,b)=>smooth((x-a)/(b-a));
  function pulse(t,a,b,c,d){return range(t,a,b)*(1-range(t,c,d))}
  function curve(t,...ks) {
    for(let j=2;j<ks.length;j+=2)if(t<=ks[j])return mix(ks[j-1],ks[j+1],range(t,ks[j-2],ks[j]));
    return ks.at(-1);
  }
  function pose(t,clip='Idle',letter=false) {
    if (letter && OnePic.cues.tracks[clip])return OnePic.cues.mapped(OnePic.cues.tracks[clip][1](t));
    const hello=clip==='Hello',d=hello?4:8;
    const u=circle*t/d,a=hello?.52:1;
    const p={...neutral,Breath:.45-.41*Math.cos(hello?u:u*2)};
    p.AngleX=a*(6*Math.sin(u)+2.6*Math.sin(3*u));
    p.AngleY=a*(3.5*Math.sin(2*u)+1.35*Math.sin(u));
    p.AngleZ=a*(2.5*Math.sin(u-.5)+1.8*Math.sin(2*u+.7));
    p.BodyAngleX=a*1.7*Math.sin(u-.52);
    p.EyeBallX=.55*pulse(t,1.02,1.21,2.14,2.38)-.6*pulse(t,4.42,4.7,5.59,5.85);
    p.EyeBallY=-.38*pulse(t,4.32,4.55,5.5,5.81);
    let blink=1;
    for(const m of (hello?[.37,2.75]:[1.67,4.04,4.41,7.05]))
      blink*=1-pulse(t,m-.084,m,m+.048,m+.174);
    p.EyeROpen=p.EyeLOpen=blink;
    p.MouthForm=.21+.15*Math.sin(u);
    p.BrowRY=.095*Math.sin(u)+.05*(1-blink);p.BrowLY=.08*Math.sin(u)+.05*(1-blink);
    p.BrowSoft=.23+.09*Math.sin(u);
    if(hello){
      const f=(...ks)=>curve(t,...ks);
      p.EyeBallX=f(0,-.5,.25,-.46,.41,.1,.7,0,2.7,0,2.95,.36,3.65,0);
      p.AngleX+=f(0,-9,.38,-9,.91,5,1.4,2,2.1,-2,3.18,8,4,0);
      p.AngleY+=f(0,-6,.27,-5,.8,9,1.25,-8,1.64,4,2.35,1,2.87,-3,4,0);
      p.AngleZ+=f(0,-4,.62,-5,1.13,8,1.79,4,2.4,3,3.06,-10,4,0);
      p.BodyAngleX+=f(0,-2,.49,-2,1.05,3,1.68,1,2.43,0,3.32,-2,4,0);
      p.MouthForm=f(0,0,.47,-.11,.98,.5,1.69,.73,2.6,.96,3.27,.86,4,.21);
      p.MouthOpenY=f(0,0,.78,0,.96,.49,1.19,.09,1.42,.82,1.62,.21,1.81,.46,2.14,0);
      p.EyeLOpen*=1-pulse(t,2.02,2.13,2.44,2.61);
      p.BrowRY+=.4*pulse(t,.46,.79,1.13,1.58)+.22*pulse(t,1.98,2.26,2.54,2.96);
      p.BrowLY+=.34*pulse(t,.58,.9,1.31,1.66)-.26*pulse(t,1.98,2.16,2.41,2.85);
    }
    // The browser approximation is not baked into motions; the runtime uses physics3.
    p.HairFront=.22*Math.sin(2*u-.7)+.025*p.AngleZ;
    if(letter)Object.assign(p,OnePic.handRest,{Reach:-.5+.047*Math.sin(2*u),Flick:.11*Math.sin(2*u)});
    return p;
  }
  function duration(id) {
    return id==='Idle'?8:id==='Hello'?4:OnePic.cues.tracks[id][0];
  }
  function motion(id,letter=false) {
    const seconds=duration(id),fps=30,steps=Math.round(fps*seconds);
    const frames=Array.from({length:steps+1},(_,i)=>pose(i/fps,id,letter));
    const curves=[];let n=0;
    for(const k of Object.keys(frames[0])){
      if(k==='HairFront')continue;
      const val=frames.map(v=>+v[k].toFixed(5));
      const seg=[0,val[0]];
      for(let i=1;i<=steps;i++){
        if(i<steps && val[i-1]===val[i] && val[i]===val[i+1])continue;
        seg.push(0,+(i/fps).toFixed(7),val[i]);n++;
      }
      curves.push({Target:'Parameter',Id:'Param'+k,Segments:seg});
    }
    return {Version:3,Meta:{Duration:seconds,Fps:fps,Loop:id==='Idle',AreBeziersRestricted:true,
      CurveCount:curves.length,TotalSegmentCount:n,TotalPointCount:n+curves.length,
      UserDataCount:0,TotalUserDataSize:0,FadeInTime:.2,FadeOutTime:.2},Curves:curves};
  }
  function physics() {
    const link=id=>({Target:'Parameter',Id:'Param'+id});
    const input=(id,Type,Weight)=>({Source:link(id),Type,Weight,Reflect:false});
    const span=n=>({Minimum:-n,Default:0,Maximum:n});
    const Id='PhysicsSetting1';
    return {Version:3,Meta:{PhysicsSettingCount:1,TotalInputCount:3,TotalOutputCount:1,VertexCount:2,
      Fps:30,EffectiveForces:{Gravity:{X:0,Y:-1},Wind:{X:0,Y:0}},PhysicsDictionary:[{Id,Name:'Fringe'}]},
      PhysicsSettings:[{Id,Input:[input('AngleX','X',70),input('BodyAngleX','X',30),input('AngleZ','Angle',100)],
        Output:[{Destination:link('HairFront'),VertexIndex:1,Scale:3.2,Weight:100,Type:'Angle',Reflect:true}],
        Vertices:[{Position:{X:0,Y:0},Mobility:1,Delay:1,Acceleration:1,Radius:0},
          {Position:{X:0,Y:6},Mobility:.74,Delay:.72,Acceleration:1.23,Radius:6}],
        Normalization:{Position:span(1.7),Angle:span(5)}}]};
  }
  const faces={Smile:{MouthForm:.96},Wink:{EyeLOpen:0,MouthForm:.65},Surprise:{MouthForm:-.64,MouthOpenY:.76}};
  function runtime(spec=OnePic.spec) {
    const hand=!!spec.handRest;
    const groups={EyeBlink:['EyeLOpen','EyeROpen'],LipSync:['MouthOpenY']};
    const refs={Moc:'Portrait.moc3',Textures:['textures/portrait.png','textures/face.png'],
      Physics:'Portrait.physics3.json',DisplayInfo:'Portrait.cdi3.json',Expressions:[],Motions:{}};
    if(hand)refs.Textures.push('textures/hand.png');
    const files={'Portrait.model3.json':{Version:3,FileReferences:refs,
      Groups:Object.entries(groups).map(([Name,v])=>({Name,Target:'Parameter',Ids:v.map(x=>'Param'+x)})),HitAreas:[]},
      'Portrait.physics3.json':physics(),
      'Portrait.cdi3.json':{Version:3,ParameterGroups:[],Parts:[{Id:'PartPortrait',Name:'Portrait'}],
        Parameters:Object.keys(spec.ids).map(Name=>({Id:'Param'+Name,Name,GroupId:''})),
        Drawables:spec.layers.map(({id:Name})=>({Id:'ArtMesh_'+Name,Name})),
        CombinedParameters:[['ParamAngleX','ParamAngleY'],['ParamEyeBallX','ParamEyeBallY']]}};
    const ids=hand?['Idle','Hello',...Object.keys(OnePic.cues.tracks)]:['Idle','Hello'];
    for(const id of ids){
      const File='motions/'+id+'.motion3.json';
      refs.Motions[id]=[{File,FadeInTime:.2,FadeOutTime:.2}];files[File]=motion(id,hand);
    }
    for(const [Name,vals]of Object.entries(faces)) {
      const File='expressions/'+Name+'.exp3.json';refs.Expressions.push({Name,File});
      files[File]={Type:'Live2D Expression',FadeInTime:.18,FadeOutTime:.22,
        Parameters:Object.entries(vals).map(([k,Value])=>({Id:'Param'+k,Value,Blend:'Overwrite'}))};
    }
    return files;
  }
  Object.assign(OnePic,{pose,motion,faces,runtime,duration});
})();
