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

