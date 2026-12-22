(function(){
 'use strict';
 const dao=globalThis.Dao??={models:{}};
 dao.order=["void","infinity","symmetry","conservation","recursion","nonlocality","chance","irreversibility","selfReference","transcendence"];
 dao.limit=16;
 const tau=2*Math.PI;
 // Both worlds start with no particles. Geometry is a measuring frame, not
 // part of either population. Values are signed units, not physical energy.
 function run(t,[rate,life]){
  const active=Math.min(t,life)*rate,ended=(t-Math.min(t,life))*rate;
  const state=n=>({t,rate,life,positive:n,negative:n,net:n-n,count:2*n});
  const states=[state(0),state(active)];
  let finding='净值相同，粒子数量不同';
  let detail='乙累计生成 '+(rate*t)+' 对，已消去 '+ended+' 对。余下正负各 '+active+' 个，合计为零。甲从未出现粒子。';
  if(!t){
   finding='两个世界都从空态出发';
   detail='此刻没有粒子。甲只允许空态延续，乙允许同时出现等量的正负粒子。两边的净值始终为零。'
  }else if(!rate){
   finding='允许生成，也可以一无所有';
   detail='生成率为零。即使乙允许成对出现，也没有触发任何生成事件。把每拍生成调到 1 对，比较数量与净值。'
  }else if(ended){
   finding='不断生灭，净值依然为零';
   detail='乙每拍生成和消去各 '+rate+' 对，已累积消去 '+ended+' 对。眼下正负各 '+active+' 个，净值与空无一物的甲相同。'
  }
  return {states,readings:states.map(s=>s.count+' 个 · 净值 '+s.net),finding,detail}
 }

 function draw({c,ink,glow,rnd,line,tone,pale},s,b,phase){
  const rim=b?'#ff9659':'#4c9eff',minus='#a59bff',r=78;
  const point=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
  c.save();
  glow(0,0,112,rim+'54');
  c.globalCompositeOperation='lighter';
  for(let i=0;i<47;i++){
   const start=rnd()*tau,len=.11+rnd()*2.4,offset=(rnd()-.47)*13;
   const trail=[];
   for(let j=0;j<=52;j++){
    const f=j/52,a=start+len*f;
    trail.push(point(a,r+offset*(1-f)+Math.sin(4*a+phase*.18)*1.5))
   }
   line(trail,tone+(i%3?'26':'47'),.31+rnd()*.63)
  }
  for(let k=0;k<580;k++){
   const a=rnd()*tau,dist=r+2+Math.pow(rnd(),2.6)*18;
   const p=point(a,dist);
   ink(...p,.1+rnd()**3*.63,tone+'89')
  }
  c.globalCompositeOperation='source-over';
  ink(0,0,r-1,'#030611');
  const gradient=c.createRadialGradient(0,0,0,0,0,r);
  gradient.addColorStop(0,'#02030b');gradient.addColorStop(.84,'#040713');gradient.addColorStop(1,rim+'2c');
  ink(0,0,r,gradient);
  for(let i=0;i<60;i++){
   const a=i*tau/60;
   line([point(a,95),point(a,i%5===0?100:96.5)],tone+(i%5?'44':'a8'),i%5 ? .5 : 1)
  }
  c.globalCompositeOperation='lighter';
  for(let i=0;i<2;i++){
   const a=i*Math.PI-.53+phase*.04,p=point(a,r);
   glow(...p,19,rim+'88');glow(...p,8,tone+'c8');ink(...p,1.27,pale)
  }
  if(s.count){
   const age=phase-s.t;
   glow(0,0,50,'#7c4bbb60');glow(0,0,16,'#ff994184');
   for(let j=0;j<s.positive;j++){
    const birth=s.t-Math.floor(j/s.rate);
    const q=(s.t-birth+age+.45)/(s.life+.5);
    const angle=(j%s.rate)*Math.PI/s.rate+birth*2.39996;
    for(let sign=0;sign<2;sign++){
     const base=angle+sign*Math.PI,col=sign?minus:tone;
     const spiral=v=>point(base+v*3.65,7+64*Math.pow(v,.72));
     const p=spiral(q),trail=[];
     for(let k=0;k<=28;k++)trail.push(spiral(Math.max(0,q-(28-k)*.0075)));
     line(trail,col+'37',.8);line(trail.slice(20),col+'91',1.1);
     glow(...p,9.4,col+'9e');glow(...p,4.8,col+'ff');ink(...p,1.03,pale)
    }
   }
  }
  c.restore()
 }

 dao.models.void={
  title:'虚无',question:'如果净值永远是零，世界里能有东西吗？',
  worlds:['空态延续','成对生成'],metric:'粒子数',start:8,
  controls:[{label:'每拍生成',min:0,max:6,value:4,unit:'对'},{label:'每对寿命',min:1,max:12,value:8,unit:'拍'}],
  run,draw,
  guide:'把每拍生成拉到零，再慢慢调大。盯住净值，看看它能否告诉你世界里有多少粒子。',
  method:'两个世界都从没有粒子的空态出发。甲不允许生成。乙每拍生成指定对数，每对含一个 +1 和一个 −1，寿命到期同时消去。外圈只是刻度，圈内的金色和紫色点才计数。这里的零指带符号的量相加为零。模型已经假定了时间、计数和生成规则，无法证明绝对虚无会自行诞生万物。',
  link:'existence',bridge:'若一对粒子消失后净值仍是零，世界还能留下什么证据？'
 };
})();
