"use strict";
const glyphs={
 A:"0e11111f111111",B:"1e11111e11111e",C:"0f10101010100f",D:"1e11111111111e",
 E:"1f10101e10101f",F:"1f10101e101010",G:"0f10101311110f",H:"1111111f111111",
 I:"1f04040404041f",J:"0702020212120c",K:"11121418141211",L:"1010101010101f",
 M:"111b1515111111",N:"11191513111111",O:"0e11111111110e",P:"1e11111e101010",
 Q:"0e11111115120d",R:"1e11111e141211",S:"0f10100e01011e",T:"1f040404040404",
 U:"1111111111110e",V:"11111111110a04",W:"11111115151b11",X:"11110a040a1111",
 Y:"11110a04040404",Z:"1f01020408101f",0:"0e11131519110e",1:"040c040404040e",
 2:"1e01010e10101f",3:"1e01010e01011e",4:"02060a121f0202",5:"1f10101e01011e",
 6:"0e10101e11110e",7:"1f010204080808",8:"0e11110e11110e",9:"0e11110f01010e"
};
function label(str,x,y,size,color,spacing=1,italic=false){
  ctx.save();ctx.translate(Math.round(x),Math.round(y));
  if(italic)ctx.transform(1,0,-.2,1,0,0);
  ctx.fillStyle=color;
  const start=-(str.length*(5+spacing)-spacing)/2;
  [...str].forEach((ch,j)=>{
    if(!glyphs[ch])return;
    for(let row=0;row<7;row++){
      let bits=parseInt(glyphs[ch].slice(row*2,row*2+2),16);
      for(let col=0;col<5;col++)if(bits&(16>>col))
        ctx.fillRect((start+j*(5+spacing)+col)*size,(row-3.5)*size,size+.48,size+.48);
    }
  });ctx.restore();
}
const keys=new Set(),particles=[];
let audio,muted=false,paused=false;
function enableAudio(){
  if(!muted&&window.AudioContext){
    audio??=new AudioContext();
    if(audio.state==="suspended")audio.resume();
  }
}
function effect(type,p,i){
  const boom=type==="boom",shot=type==="shoot";
  if(!shot)for(let n=0;n<(boom?75:10);n++){
    const a=Math.random()*tau,v=Math.random()*(boom?275:125);
    particles.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,i,life:Math.random()*(boom ? .86 : .3)});
  }
  if(!audio||muted)return;
  const osc=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime,len=boom ? .45 : .105;
  osc.type=shot?"triangle":"sawtooth";
  osc.frequency.setValueAtTime(shot?(i?770:960):boom?126:230,t);
  osc.frequency.exponentialRampToValueAtTime(shot?170:29,t+len);
  g.gain.setValueAtTime(shot ? .08 : .055,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  osc.connect(g).connect(audio.destination);osc.start(t);osc.stop(t+len);
}
let game;
function resize(){
  W=innerWidth;H=innerHeight;
  const d=Math.min(devicePixelRatio,2);
  canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);
  unit=Math.min(W/1280,H/670,1.55);
  topEdge=Math.ceil(89*unit);
  // On narrow screens the Online button sits above the other controls.
  const controlsTop=Math.min(document.querySelector("nav").getBoundingClientRect().top,
                             document.getElementById("online").getBoundingClientRect().top);
  bottomEdge=Math.floor(Math.min(H-Math.max(56,83*unit),controlsTop-10));
  const aspect=W/Math.max(100,bottomEdge-topEdge);
  if(!game)game=new Arena(aspect,effect);
  else if(!online.role)game.resize(aspect);
}
resize();addEventListener("resize",resize);
function hud(){
  ctx.save();ctx.translate(W/2,0);ctx.scale(unit,unit);
  for(const shadow of [true,false]){
    label("STAR",-51,39+(shadow?4:0),4.8,shadow?"#364974":"#f3f8ff",1,true);
    label("COM",66,39+(shadow?4:0),4.8,shadow?"#303e72":"#8c9fff",1,true);
  }
  label(online.role?(online.role==="host"?"ONLINE P1":"ONLINE P2"):"LOCAL DUEL",0,72,1.52,"#a1adce",2.25);
  for(const i of [0,1]){
    const dir=i?-1:1,col=colors[i],edge=-dir*(W/(2*unit)-38);
    ctx.fillStyle="#424e70";ctx.fillRect(70*dir,71,45*dir,1.5);
    label("PLAYER "+(i+1),edge+dir*56,36,2.35,col,1.45);
    label("0"+game.score[i],edge+dir*248,36,2.65,"#edf3ff");
    ctx.save();ctx.translate(edge,56);ctx.scale(dir,1);
    ctx.shadowColor=col;ctx.shadowBlur=7;
    for(let j=0;j<10;j++){
      const x=j*27;
      polygon(ctx,j<game.ships[i].hp?col:"#26304b",[x+4,0,x+27,0,x+23,13,x,13]);
    }
    ctx.restore();
  }
  ctx.restore();
}
function draw(time){
  ctx.fillStyle="#000";ctx.fillRect(0,0,W,H);
  const {cam,w,h,ships,bullets}=game,scale=Math.min(W/w,(bottomEdge-topEdge)/h),k=scale*cam.z;
  const X=x=>W/2+(x-cam.x)*k,Y=y=>(topEdge+bottomEdge)/2+(y-cam.y)*k;
  ctx.save();ctx.beginPath();ctx.rect((W-w*scale)/2,(topEdge+bottomEdge-h*scale)/2,w*scale,h*scale);ctx.clip();
  drawStars(cam,w,h);
  const planet=game.planet;
  drawPlanet(X(planet.x),Y(planet.y),planet.r*k);
  for(const p of bullets){
    ctx.save();ctx.translate(X(p.x),Y(p.y));ctx.rotate(Math.atan2(p.vy,p.vx));
    ctx.shadowColor=ctx.fillStyle=colors[p.i];ctx.shadowBlur=11;
    ctx.fillRect(-20*k,-2.6*k,23*k,5.2*k);ctx.fillStyle="white";ctx.fillRect(-14*k,-k,17*k,2*k);ctx.restore();
  }
  for(const p of particles){
    ctx.globalAlpha=Math.min(1,p.life*6);ctx.fillStyle=colors[p.i];ctx.fillRect(X(p.x),Y(p.y),3*k,3*k);
  }
  ctx.globalAlpha=1;
  ships.forEach((s,i)=>{
    if(!s.hp)return;
    const x=X(s.x),y=Y(s.y),col=colors[i];
    // Show the part of a ship crossing the seam on the opposite edge.
    for(const dx of [-w,0,w])for(const dy of [-h,0,h]){
      const px=x+dx*k,py=y+dy*k;
      if(px>=-70*k&&px<=W+70*k&&py>=topEdge-70*k&&py<=bottomEdge+70*k)
        ship(i,px,py,s.a,k,s.thrust,time,s.flash>0);
    }
    const u=Math.max(.65,unit),ty=y-37*k;
    if(ty>topEdge+23*u){
      label("P"+(i+1),x,ty-16*u,1.8*u,col);
      polygon(ctx,col,[x-5*u,ty-5*u,x+5*u,ty-5*u,x,ty]);
    }
  });
  ctx.restore();
  hud();
  if(paused||game.finished||game.delay>0){
    const winner=ships.findIndex(s=>s.hp);
    const title=paused?"PAUSED":winner<0?"DRAW":"P"+(winner+1)+(game.finished?" WINS":" SCORES");
    ctx.fillStyle="rgba(3,6,20,.61)";ctx.fillRect(0,topEdge,W,bottomEdge-topEdge);
    const sz=Math.min(W/400,H/300,1.4);
    label(title,W/2,H/2-14*sz,5*sz,paused||winner<0?"white":colors[winner]);
    label(paused?"ESC TO RESUME":game.finished?"R TO REMATCH":"FIRST TO FIVE",W/2,H/2+28*sz,1.8*sz,"#d0d9ff",2);
  }
}
const pauseButton=document.querySelector("#pause"),soundButton=document.querySelector("#sound");
function clearKeys(){
  keys.clear();document.querySelectorAll("kbd").forEach(el=>el.classList.remove("on"));
}
function togglePause(){
  if(game.finished)return;
  if(online.role==="guest"){online.send({type:"pause",value:!paused});return}
  paused=!paused;clearKeys();syncPause();online.update(true);
}
function restart(){
  if(online.role==="guest"){online.send({type:"restart"});return}
  game.score=[0,0];game.reset();clearKeys();online.update(true);
}
function syncPause(){
  pauseButton.title=(paused?"Resume":"Pause")+" (Esc)";
  pauseButton.setAttribute("aria-label",paused?"Resume":"Pause");
  pauseButton.querySelector("path").setAttribute("d",paused?"M3 1L16 9L3 17Z":"M3 2h4v14H3zm8 0h4v14h-4z");
}
function toggleSound(){
  muted=!muted;enableAudio();
  soundButton.title=(muted?"Unmute":"Mute")+" (M)";
  soundButton.setAttribute("aria-label",muted?"Unmute":"Mute");
  document.querySelector("#waves").setAttribute("d",muted?"M11 6l6 6m0-6l-6 6":"M11 5q4 4 0 8M14 2q6 7 0 14");
}
pauseButton.onclick=()=>{togglePause();pauseButton.blur()};
soundButton.onclick=()=>{toggleSound();soundButton.blur()};
const caps=new Map([...document.querySelectorAll("kbd")].map(el=>[el.dataset.key,el]));
addEventListener("keydown",e=>{
  if(online.waiting||e.ctrlKey||e.metaKey||e.altKey)return;
  if(caps.has(e.code))e.preventDefault();
  if(e.repeat)return;
  enableAudio();
  if(e.code==="Escape")togglePause();
  if(e.code==="KeyM")toggleSound();
  if(e.code==="KeyR"&&game.finished)restart();
  if(!paused&&caps.has(e.code)){keys.add(e.code);caps.get(e.code).classList.add("on");online.update()}
});
addEventListener("keyup",e=>{keys.delete(e.code);caps.get(e.code)?.classList.remove("on");online.update()});
addEventListener("blur",()=>{
  clearKeys();
  if(online.role)online.update(true);
  else if(!online.waiting&&!paused&&!game.finished&&game.ships.some(s=>s.hp<10||s.vx||s.vy))togglePause();
});
let last=performance.now(),acc=0;
function frame(t){
  acc+=Math.max(0,Math.min(.08,(t-last)/1000));last=t;
  const dt=1/120;
  while(acc>=dt){
    if(!paused&&!online.waiting){
      if(online.role!=="guest")game.step(dt,online.role?online.input():keys);
      for(let j=particles.length-1;j>=0;j--){
        const p=particles[j];game.move(p,dt);
        if((p.life-=dt)<=0)particles.splice(j,1);
      }
    }
    acc-=dt;
  }
  online.update();draw(t);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

