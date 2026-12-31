"use strict";
const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d");

let W,H,topEdge,bottomEdge,unit;
const tau=Math.PI*2;
function polygon(c,fill,points,stroke,width=1){
  c.beginPath();
  for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
  c.closePath();c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
const tileSize=1024;
function starPlane(depth,count,seed){
  const tile=document.createElement("canvas");
  tile.width=tile.height=tileSize*2;
  const c=tile.getContext("2d");
  c.scale(2,2);
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<count;i++){
    const x=random()*tileSize,y=random()*tileSize;
    const brightness=random();
    const radius=.45+depth*.48+brightness**5*.46;
    c.fillStyle=["#b8d1ff","#f4f7ff","#96baff","#fff1db"][i%4];
    c.globalAlpha=.22+depth*.36+brightness*.41;
    c.beginPath();c.arc(x,y,radius,0,tau);c.fill();
  }
  return {tile,depth};
}
const starfield=[starPlane(.14,1360,713),starPlane(.58,530,3481)];
function drawStars(cam,w,h){
  ctx.fillStyle="#030611";ctx.fillRect(0,0,W,H);
  ctx.imageSmoothingEnabled=true;
  const centerY=(topEdge+bottomEdge)/2;
  for(const {tile,depth} of starfield){
    // Both planes share the ships' zoom center. Distant stars move less.
    const zoom=1+(cam.z-1)*depth;
    const pan=depth*zoom*W/w;
    const size=tileSize*zoom;
    const left=wrap(W/2-(cam.x-w/2)*pan,size)-size;
    const top=wrap(centerY-(cam.y-h/2)*pan,size)-size;
    for(let x=left;x<W;x+=size)for(let y=top;y<H;y+=size)
      ctx.drawImage(tile,x,y,size,size);
  }
}
function ship(i,x,y,angle,scale,thrust,time,flash=false){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);
  const color=colors[i],base=i?"#d33745":"#008dd5",light=i?"#ffac7b":"#88faff";
  const poly=(f,p,s,l)=>polygon(ctx,f,p,s,l);
  ctx.lineJoin="round";
  ctx.shadowColor=color;ctx.shadowBlur=13;
  const flame=thrust?43:16;
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);
    const tail=-21-flame*(.85+.16*Math.sin(time*.026+side));
    poly(base,[-17,5,tail,8,-17,12]);poly(light,[-18,6,tail+5,8,-18,10]);
    ctx.restore();
  }
  ctx.shadowBlur=0;
  for(const side of [-1,1]){
    ctx.save();ctx.scale(1,side);
    poly("#0c1835",i?[19,0,7,8,15,17,3,16,-19,23,-14,13,-22,11,-22,4,-12,0]:[28,0,5,8,-19,22,-15,12,-22,11,-22,4,-12,0],color,1.35);
    poly(base,i?[11,15,-15,20,-9,9,2,6]:[5,7,-16,19,-10,8],light,.8);
    poly("#34466e",[-19,5,-6,4,-10,11,-19,11]);
    poly(color,[-21,5,-18,5,-18,11,-21,11]);
    poly("#edfaff",[30,0,-11,0,-15,5,3,7]);
    poly(color,[30,0,3,7,-4,6,5,3]);
    poly(base,[10,0,-13,0,-15,4,-7,4]);
    poly("#081938",[11,0,0,3,-5,2,-6,0]);
    poly(light,[9,0,1,1.6,-2,1,0,0]);
    ctx.restore();
  }
  if(flash)poly("#ffffffdd",[31,0,-19,-20,-14,0,-19,20]);
  ctx.restore();
}


// Cache the lit sphere once. Its projected radius follows the same camera as the ships.
const planetArt=(()=>{
  const tile=document.createElement("canvas");
  tile.width=tile.height=256;
  const c=tile.getContext("2d");
  c.translate(128,128);
  const glow=c.createRadialGradient(0,0,78,0,0,126);
  glow.addColorStop(0,"#ff9c5480");glow.addColorStop(.25,"#fe744437");glow.addColorStop(1,"#e5564800");
  c.fillStyle=glow;c.fillRect(-128,-128,256,256);
  const bands=[[254,188,104],[255,216,146],[218,109,74],[255,164,84],[255,196,120],[195,79,66],[235,135,70],[255,205,144]];
  for(let y=-80;y<80;y++)for(let x=-80;x<80;x++){
    const u=(x+.5)/80,v=(y+.5)/80,r2=u*u+v*v;
    if(r2>1)continue;
    const z=Math.sqrt(1-r2);
    const lat=.93*v+.36*u+.21*z;
    const lon=Math.atan2(.93*u-.36*v,z);
    const storm=Math.hypot((lon+.23)*.52,(lat-.29)*1.6);
    let stripe=lat*17+.36*Math.sin(6*lon+lat*9)+.16*Math.cos(17*lon-13*lat);
    if(storm<.17)stripe=storm*39;
    const rgb=bands[Math.floor(stripe+48)%8];
    const sun=-.72*u-.56*v+.39*z;
    const light=Math.round(Math.pow(clamp(sun+.055,0,1),.62)*12)/12;
    const rim=Math.pow(1-z,3);
    const haze=clamp(1-Math.abs(sun)*3,0,1);
    const red=25+rgb[0]*light+85*haze+rim*155;
    const green=16+rgb[1]*light+14*haze+rim*125;
    const blue=49+rgb[2]*light*.83+30*haze+rim*140;
    c.fillStyle='rgb('+red+' '+green+' '+blue+')';
    c.fillRect(x,y,1,1);
  }
  return tile;
})();
function drawPlanet(x,y,r){
  ctx.imageSmoothingEnabled=false;
  const half=r*128/80;
  ctx.drawImage(planetArt,x-half,y-half,2*half,2*half);
}
