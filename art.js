"use strict";
const canvas=document.querySelector("canvas"),ctx=canvas.getContext("2d");
const sky=document.createElement("canvas");
let W,H,topEdge,bottomEdge,unit;
const tau=Math.PI*2;
function polygon(c,fill,points,stroke,width=1){
  c.beginPath();
  for(let j=0;j<points.length;j+=2)c.lineTo(points[j],points[j+1]);
  c.closePath();c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function background(){
  const w=sky.width=Math.ceil(W/2),h=sky.height=Math.ceil(H/2);
  const c=sky.getContext("2d");
  let seed=713;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grid=Array.from({length:65536},rand);
  function noise(x,y){
    let i=Math.floor(x),j=Math.floor(y);
    const sample=(a,b)=>grid[(a&255)+256*(b&255)];
    x-=i;y-=j;
    return (sample(i,j)*(1-x)+sample(i+1,j)*x)*(1-y)+(sample(i,j+1)*(1-x)+sample(i+1,j+1)*x)*y;
  }
  const field=(x,y)=>noise(x,y)*.48+noise(x*2,y*2)*.26+noise(x*5,y*5)*.15+noise(x*13,y*13)*.08+rand()*.03;
  const pixels=c.createImageData(w,h),d=pixels.data;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x/w,v=y/h,k=(y*w+x)*4;
    const a=field(5*u+4,6*v),b=field(11*u+a*2,10*v+a*3);
    const band=Math.exp(-Math.pow((v+u*.67-.87+(a-.5)*.83)*4.6,2));
    const n=band*Math.max(0,b-.27)**2*5+.11*a;
    const violet=noise(u*4+9,v*4);
    const fade=Math.min(1,Math.min(v,1-v)*6);
    d[k]=4+fade*(3+5*a+n*(10+56*violet));
    d[k+1]=7+fade*(4+5*a+18*n);
    d[k+2]=20+fade*(11+14*a+85*n);
    d[k+3]=255;
  }
  c.putImageData(pixels,0,0);
  for(let i=0;i<w*h/185;i++){
    const x=Math.floor(rand()*w),y=Math.floor(rand()*h),r=rand();
    c.fillStyle=["#a9beff","#c5b7fc","#64abff","#fff6ea"][i%4];
    c.globalAlpha=(.19+rand()*.78)*clamp((Math.min(y,h-y)/h-.05)*12,.1,1);
    c.fillRect(x,y,1,1);
    if(r>.976 && y>h*.13 && y<h*.87){
      c.globalAlpha=.45;c.fillRect(x-2,y,5,1);c.fillRect(x,y-2,1,5);
      c.globalAlpha=1;c.fillStyle="white";c.fillRect(x,y,1,1);
    }
  }
  c.globalAlpha=1;
  // A banded planet with concentric rings, drawn in two passes for occlusion.
  const R=Math.min(w*.079,h*.135),cx=Math.floor(.794*w),cy=Math.floor(.286*h);
  c.save();c.translate(cx,cy);
  const halo=c.createRadialGradient(0,0,R*.9,0,0,R*1.65);
  halo.addColorStop(0,"#6951da66");halo.addColorStop(1,"#564fde00");
  c.fillStyle=halo;c.fillRect(-2*R,-2*R,4*R,4*R);
  function rings(angle){
    c.save();c.rotate(-.32);
    for(const [r,width,color] of [[1.49,.16,"#66569a"],[1.67,.09,"#a088d0"],[1.82,.026,"#7664a9"],[1.31,.05,"#443775"]]){
      c.beginPath();c.ellipse(0,0,R*r,R*r*.19,0,angle,angle+Math.PI);
      c.lineWidth=R*width;c.strokeStyle=color;c.stroke();
    }c.restore();
  }
  rings(Math.PI);
  for(let y=-Math.floor(R);y<=R;y++)for(let x=-Math.floor(R);x<=R;x++){
    const u=x/R,v=y/R,z=1-u*u-v*v;
    if(z<0)continue;
    const light=clamp(-.63*u-.74*v+.24*Math.sqrt(z),0,1);
    const stripe=Math.floor((v+.32*u+.14*z)*17);
    const scale=(.8+.35*grid[stripe+80])*Math.floor(light*8)/8;
    c.fillStyle=z<.054&&light>.34?"#c3abfc":'rgb('+(22+scale*102)+' '+(19+scale*69)+' '+(57+scale*140)+')';
    c.fillRect(x,y,1,1);
  }
  rings(0);c.restore();
  function rock(x,y,r){
    c.save();c.translate(x*w,y*h);
    const pts=[];
    for(let i=0;i<9;i++){
      const a=tau*i/9,rad=r*(.69+rand()*.4);
      pts.push([Math.cos(a)*rad,Math.sin(a)*rad*.84]);
    }
    for(let i=0;i<9;i++){
      polygon(c,["#181a34","#14162c","#161831","#222340","#303154","#505078","#63628d","#434669","#272947"][i],[...pts[i],...pts[(i+1)%9],-r*.29,-r*.33]);
    }
    polygon(c,"#222442",[-r*.29,-r*.33,...pts[8],r*.29,r*.24,...pts[3]]);
    c.restore();
  }
  for(const [x,y,r] of [[.077,.738,.69],[.135,.79,.21],[.045,.632,.14],[.109,.677,.09],[.946,.59,.29],[.97,.642,.1],[.174,.239,.23],[.149,.273,.08],[.678,.85,.14]])rock(x,y,r*R);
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

