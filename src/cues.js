/* SPDX-License-Identifier: MIT */
/* Hand-authored acting cues. Time is in seconds. A click simply changes
 * ownership of the letter, with a short catch-up if she has pulled it back.
 * Negative X looks to screen left, positive Y looks up. */
'use strict';
OnePic.cues=(()=>{
const cut=(x,l=0,h=1)=>Math.max(l,Math.min(h,x)),mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>{t=cut(t);return t*t*(3-2*t)};
const rise=(t,a,b)=>ease((t-a)/(b-a));
const curve=(t,...ks)=>{
  if(t<=ks[0])return ks[1];
  for(let i=2;i<ks.length;i+=2)if(t<ks[i])return mix(ks[i-1],ks[i+1],rise(t,ks[i-2],ks[i]));
  return ks.at(-1)
};
const span=(t,a,b,c,d)=>rise(t,a,b)*(1-rise(t,c,d));
const blink=(t,...ts)=>ts.reduce((v,a)=>v*(1-span(t,a-.075,a,a+.025,a+.142)),1);
const pulse=(t,mid,w)=>Math.exp(-(((t-mid)/w)**2));
const turn=Math.PI*2;
function base(t){
  const x=t*turn/7.6;
  return {AngleX:0,AngleY:0,AngleZ:0,BodyAngleX:0,BodyAngleY:0,BodyAngleZ:0,
    Breath:.48+.4*Math.sin(2*x-.67)+.055*Math.sin(4*x+.3),
    Shift:0,Shrug:0,Tap:0,EyeLOpen:1,EyeROpen:1,EyeBallX:0,EyeBallY:0,
    BrowLY:0,BrowRY:0,BrowSoft:0,MouthOpenY:0,MouthForm:0,Cheek:0,
    Reach:0,Flick:0,Release:0,Lower:0,Take:0,
    Wind:.51*Math.sin(2*x+.2)+.26*Math.sin(x-1.4)+.12*Math.sin(5*x+.5),
    Sway:.55*Math.sin(2*x-1.3)+.22*Math.sin(3*x-2.1)+.10*Math.sin(x+.82)};
}
function living(p,t,amount=1){
  const a=t*turn/7.6;
  p.AngleX+=1.43*Math.sin(a+.86)*amount;p.AngleY+=1.45*Math.sin(2*a-.48)*amount;
  p.AngleZ+=1.03*Math.sin(2*a-1.46)*amount;
  p.Shift+=.068*Math.sin(a-.78)*amount;
  p.BodyAngleX+=.92*Math.sin(a)*amount;p.BodyAngleZ+=.66*Math.sin(a-1.8)*amount;
  p.Shrug+=.09*Math.cos(a*2+.85)*amount;
  p.Flick+=.08*Math.cos(2*a+.1)*amount;
  return p
}
function expression(p,blinkL,op,blinkR=blinkL){
  p.EyeLOpen=blinkL*op;p.EyeROpen=blinkR*op;return p
}
function idle(t){
  const p=base(t),u=t%7.6;
  p.Reach=-.53+.046*Math.sin(turn*t/3.8);p.AngleX=6.4-8.8*span(u,2.2,3.1,4.6,5.3);
  p.AngleY=-5-4*span(u,1.87,2.72,4.61,5.4);
  p.EyeBallY=-.55*span(u,1.6,1.83,4.3,4.61);
  p.EyeBallX=.41*span(u,5.4,5.62,6.65,6.84);
  p.BrowSoft=.55;p.MouthForm=.22;
  expression(p,blink(u,1.81,4.62,6.94),.99);
  return living(p,t)
}
function approach(t){
  const p=base(t),f=(...a)=>curve(t,...a);
  // Notice. The saccade precedes head by .14 s; shoulders follow another .16 s later.
  // She looks away to collect her nerve before offering the letter.
  p.AngleX=f(0,15,.37,14,.94,-7,1.28,-2.2,1.68,-3,2.04,5,2.6,-1,3.36,1.6,4.3,1,5.49,-4,6.02,-3,6.52,-9,7.06,-4,7.88,2,8.37,0,8.88,11,9.45,19,10.1,16);
  p.AngleY=f(0,-12,.36,-13,.8,6,1.17,2,1.7,4,2.07,-7,2.37,-8,2.77,3,3.18,-1,3.65,1,5.21,2,5.75,-2,6.35,7,6.69,-5,7.13,-1,7.53,5,8.08,3,8.64,-8,9.05,9,9.65,5);
  p.AngleZ=f(0,-5,.44,-6,1,4,1.62,2.2,2.19,-4,2.91,-1,3.54,-3,5.19,-4.5,6.34,5,6.88,1.7,7.66,6.6,8.53,5,9.24,-6.8,9.81,-4);
  p.BodyAngleX=f(0,7,.56,6.7,1.29,-3.2,1.95,-1,2.28,2.5,3.14,-6.5,3.87,-5,5.4,-5,6.42,-8.2,7.07,-6.4,8.11,-3.1,8.8,3,9.69,8.3);
  p.BodyAngleY=f(0,-3,.86,-3.6,1.34,0,2.16,-1,2.88,6.4,3.55,4,5.72,3,6.76,7,7.48,4.6,8.52,2,9.1,-4,9.65,-2);
  p.BodyAngleZ=f(0,-2,.58,-1.8,1.31,1.8,2.26,-1.5,3.14,1.7,4.6,.95,6.4,2.4,7.34,1.7,8.34,.35,9.38,-2.9);
  p.Shift=f(0,.27,.64,.3,1.35,-.21,2.24,.05,3.12,-.28,4.1,-.18,6.38,-.31,7.08,-.19,8.38,-.25,9.56,.36);
  p.EyeBallX=f(0,-.07,.20,0,.34,-.53,.61,-.44,.91,.105,1.6,.15,1.74,.54,2.12,.12,2.38,.06,2.54,-.14,3.02,0,4.68,0,4.85,.1,5.19,.07,5.37,.4,5.89,.2,6.13,-.12,6.71,.07,7.89,-.07,8.26,.03,8.57,.74,9.27,.28);
  p.EyeBallY=f(0,-.68,.21,-.7,.36,.28,.68,.18,.95,0,1.49,.04,1.74,-.3,1.95,-.67,2.35,-.48,2.54,.13,3.03,0,4.81,.05,5.01,-.15,5.29,.02,6.19,.1,6.66,.06,7.26,-.11,7.59,.07,8.43,0,8.64,-.32,9.16,.25,9.75,.09);
  const palpebral=f(0,.85,.32,.83,.56,1.10,1.31,1,1.91,.85,2.46,.96,2.71,1.06,3.6,.99,5.17,.94,5.86,.83,6.34,1.07,6.93,1,7.47,.84,8.22,.84,8.57,.63,8.82,.0,9.34,0,9.66,.84);
  expression(p,blink(t,.463,1.968,3.894,5.71,7.288),palpebral,blink(t,.476,1.981,3.906,5.718,7.30));
  p.BrowSoft=f(0,.93,.29,.89,.89,.18,1.63,.32,2.1,.78,2.87,.27,4.93,.4,5.96,.06,8.47,.03,9.66,.2);
  p.BrowRY=f(0,.18,.3,.09,.62,.8,1.17,.14,1.94,-.2,2.71,.43,3.13,.15,4.9,.24,5.48,.79,6.3,-.55,7.15,.03,7.63,-.34,8.6,-.56,9.26,-.21);
  p.BrowLY=f(0,-.06,.33,0,.66,.62,1.13,.08,2.2,.11,2.62,.39,3.14,.07,4.56,-.02,5.22,-.24,6.2,.46,6.81,.17,7.5,.65,8.29,.02,8.86,-.56,9.55,-.23);
  p.MouthForm=f(0,.04,.45,-.46,1.05,.0,1.42,.48,1.9,-.45,2.46,-.28,2.97,.64,3.76,.47,4.5,.26,5.9,-.68,6.4,-.66,7.19,-.43,8.39,-.71,9.3,-.93);
  p.MouthOpenY=f(0,0,.49,0,.64,.26,.77,.07,.84,.04,.974,.48,1.08,.23,1.18,.35,1.31,0,
    1.84,0,2,.27,2.14,.06,2.28,.39,2.42,.12,2.48,0,2.67,0,2.8,.41,2.94,.19,3.13,.36,3.27,0,
    5.69,0,5.98,.12,6.16,.0,6.3,.0,6.45,.63,6.61,.14,6.73,.52,6.86,.31,6.98,.5,7.11,0,7.45,.01,7.58,.55,7.72,.3,7.85,.65,7.96,.18,8.08,.56,8.23,.0,8.77,0,8.93,.20,9.1,0);
  p.Cheek=f(0,.15,1.25,.02,2.18,.32,3.08,.39,4.2,.29,6.12,.5,8.7,.67,9.66,.49);
  // Anticipation, acceleration, small overshoot, compensation at the wrist.
  p.Reach=f(0,-.46,.51,-.5,.91,-.66,1.61,-.61,2.17,-.86,2.36,-.76,2.95,.97,3.22,.82,3.54,.89,4.83,.85,5.71,.67,6.14,.46,6.5,.995,6.81,.78,7.15,.89,7.9,.79,8.46,.59,9.05,-.96,9.56,-.69,9.94,-.73);
  p.Flick=f(0,-.15,.62,-.43,1.14,.23,1.95,.27,2.19,-.62,2.79,.35,3.06,-.21,3.38,.12,4.06,0,5.31,-.26,5.86,.10,6.38,-.75,6.63,.63,6.85,-.2,7.21,.22,8.33,-.31,8.86,-.72,9.28,.24,9.86,.07);
  p.Shrug=f(0,-.14,.4,-.18,.83,.46,1.46,.03,2.29,.32,2.93,-.08,4.49,-.04,5.83,.18,6.40,.71,6.95,.22,7.59,.51,8.22,.08,8.87,.76,9.47,-.24,9.95,.03);
  p.Tap=span(t,5.21,5.35,5.38,5.46)+span(t,5.56,5.67,5.71,5.83)+span(t,7.18,7.4,7.45,7.6);
  if(t>9.95){
    const u=(t-9.95)%7.6,v=span(u,.69,.87,4.75,5.23);
    p.EyeBallX-=v*.95;p.EyeBallY-=.28*span(u,1.8,2.02,2.43,2.61);
    p.AngleX-=v*7;p.AngleY-=v*3.1;p.Shrug+=v*.24;
    p.MouthForm+=v*.53;p.BrowSoft+=v*.43;p.BrowLY+=v*.45;
    expression(p,blink(u,1.42,4.89,6.55),.84+.145*v);
  }
  return living(p,t)
}
function accept(t,at){
  const u=t-at;
  if(u<0)return approach(t);
  const delayed=at>7.98 || at<2.91;
  const lead=delayed?.60:.23;
  // Pre-roll advances through exactly the pose that the player touched.
  const from=approach(at);
  const r=u-lead,f=(...a)=>curve(r,...a),p=base(t);
  p.Reach=f(-1,.95,0,.97,.37,.92,.68,.71,1.26,-.08,1.69,.03,2.6,0);
  p.Release=f(-.12,0,0,.08,.175,.71,.34,1,.77,.97,1.42,.71,1.85,.88,2.6,.80);
  p.Take=f(0,0,.12,.044,.25,.21,.39,.43,.59,.78,.79,1);
  p.Lower=f(0,0,.43,.015,1.19,.87,1.55,.69,2.28,.91,3.36,.83);
  p.Flick=f(-.21,-.37,.13,.27,.46,-.42,.69,.19,1.42,-.19,2.25,.04);
  p.AngleX=f(-.24,1.3,.31,-3,.66,-2,1.16,15,1.69,19,2.37,15,2.89,3,3.35,2,4.11,7);
  p.AngleY=f(-.19,2,.42,-12,.74,-11,1.23,8,1.6,5,1.96,7,2.39,3,2.94,-3,3.26,1,3.83,2);
  p.AngleZ=f(-.39,-2.3,.5,-4,1.14,3,1.48,1.5,2.3,1.9,2.97,-4,3.54,-6,4.15,-3.2);
  p.BodyAngleX=f(0,-6,.54,-7.4,1.21,5,1.79,6,2.73,3,3.12,0,4,1.7);
  p.BodyAngleY=f(-.3,5,.47,6,1.18,-5,1.65,-2,2.65,-2.4,3.16,1.6,3.96,.3);
  p.BodyAngleZ=f(0,1.5,.5,2.3,1.27,-2.4,1.93,-1.1,2.9,-.2,3.42,-1.5);
  p.Shift=f(-.23,-.28,.63,-.37,1.45,.35,1.97,.29,2.73,.19,3.34,-.07,4.1,.1);
  p.EyeBallX=f(-.33,-.11,.03,-.09,.28,-.25,.66,-.42,.81,.73,1.32,.43,2,.38,2.17,-.62,2.52,-.51,2.88,.10,3.54,.05,3.87,-.18);
  p.EyeBallY=f(-.3,.03,.03,-.12,.29,-.65,.53,-.82,.84,.15,1.19,.03,1.85,-.21,2.1,-.25,2.41,.06,3.3,-.02);
  const op=f(-.15,1.03,.18,1.09,.64,.86,1.06,0,1.26,0,1.5,.92,2.2,.89,2.51,.98,3.06,0,3.54,0,3.86,.98);
  expression(p,op,1);
  p.BrowSoft=f(-.24,.39,.45,.84,.91,.12,1.24,.02,1.97,.36,2.82,.96,3.95,.6);
  p.BrowLY=f(-.18,.4,.41,.7,1.07,-.39,1.52,-.19,2.4,.22,3.15,.22,3.86,.1);
  p.BrowRY=f(-.2,.08,.31,.46,1.05,-.24,1.7,.28,2.04,.61,2.44,.39,3.17,.22,3.84,.07);
  p.Cheek=f(-.21,delayed?.63:.38,.21,.60,1.24,.97,2.18,.88,3.56,.71,5,.43);
  p.Shrug=f(-.12,.21,.33,.44,.73,.12,1,.86,1.75,.06,2.46,.11,3.03,-.19,3.83,-.01);
  p.Tap=span(r,1.77,2.04,2.15,2.26);
  p.MouthForm=f(-.2,-.15,.49,-.27,1.29,-.85,1.75,-.63,2.49,-.2,2.92,.85,3.47,.99,3.91,.47);
  p.MouthOpenY=f(-.28,0,.18,.14,.37,.01,.79,0,.93,.56,1.1,.09,1.22,.43,1.37,.24,1.53,.56,1.69,.0,1.83,.0,1.96,.47,2.09,.23,2.27,.37,2.44,.0,2.94,.0,3.06,.21,3.34,.0);
  if(r>4){
    const u=(r-4)%7.6,v=span(u,1.06,1.65,2.81,3.68);
    p.EyeBallX+=.6*span(u,.85,1.01,2.69,2.91);
    p.AngleX+=3.4*v;p.MouthForm-=.28*v;p.Lower+=.078*v;
    expression(p,blink(u,.7,3.14,6.68),.98);
  }
  living(p,t);
  for(const k of Object.keys(p)){
    const a=/^(Eye|Brow|Mouth)/.test(k)?.60:/^(Body|Shift)/.test(k)?1.24:1;
    p[k]=mix(from[k],p[k],rise(u,0,lead*a));
  }
  return p
}
function react(p,t,side=1){
  if(t<0||t>1.98)return p;
  const w=span(t,0,.21,.61,1.38),v=span(t,.20,.44,.85,1.76);
  p.EyeBallX=mix(p.EyeBallX,side*.4,w);p.EyeBallY=mix(p.EyeBallY,.69,w);
  p.AngleZ=mix(p.AngleZ,-7*side,v);p.AngleY=mix(p.AngleY,5,v);
  p.AngleX=mix(p.AngleX,side*4,v);p.BrowRY=mix(p.BrowRY,.77,w);
  p.BrowLY=mix(p.BrowLY,.48,w);p.Cheek=mix(p.Cheek,.83,v);
  p.Shrug=mix(p.Shrug,.57,w);p.MouthForm=mix(p.MouthForm,.72,v);
  p.MouthOpenY=mix(p.MouthOpenY,.30,span(t,.12,.29,.43,.55));
  p[side>0?'EyeLOpen':'EyeROpen']*=1-span(t,.36,.49,.85,1.06);
  return p
}
const tracks={
  Offer:[3.6,approach],
  Letter:[7.6,t=>accept(t,3.68)],
  Hesitate:[7.6,t=>approach(t+3.6)],
  Belated:[7.6,t=>accept(t+9.54,10.82)],
  Smile:[7.6,t=>accept(t+11.83,3.6)],
  React:[2.4,t=>react(idle(t),t-.17)]
};
// Map the performance cues onto the published portrait and hand axes.
// The portrait has no separate brow/cheek rig: never export fictitious channels.
function mapped(p) {
  const raw={...p,BodyAngleX:p.BodyAngleX*.73+p.Shift*6,
    AngleZ:p.AngleZ+p.BodyAngleZ*.55,
    AngleY:p.AngleY+.32*p.BodyAngleY,
    Breath:p.Breath+.18*p.Shrug,
    HairFront:p.Wind*.34+p.Sway*.21+.025*p.AngleZ};
  const out={};
  for(const [name,[lo,hi,def]]of Object.entries(OnePic.letterSpec.ids))
    out[name]=cut(raw[name]??def,lo,hi);
  return out;
}
return {approach,accept,react,idle,tracks,mapped}
})();
