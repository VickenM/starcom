"use strict";
const colors = ["#45edff","#ff665b"];
const controls = [["KeyA","KeyD","KeyW","Space"],["ArrowLeft","ArrowRight","ArrowUp","Enter"]];
const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
const wrap = (x,w)=>x-w*Math.floor(x/w);
const delta = (x,w)=>wrap(x+w/2,w)-w/2;

class Arena {
  constructor(aspect,effect=()=>{}){
    this.effect=effect;
    this.w=2000;
    this.h=this.w/aspect;
    this.score=[0,0];
    this.reset();
  }
  reset(){
    this.finished=false;
    this.delay=0;
    this.bullets=[];
    this.ships=[0,1].map(i=>({
      x:this.w*(i ? .636 : .364), y:this.h*(i ? .548 : .452),
      a:Math.atan2(.096*this.h,.272*this.w)+i*Math.PI,
      vx:0,vy:0,hp:10,cool:0,flash:0,thrust:false
    }));
    this.cam={x:this.w/2,y:this.h/2,z:1.65};
  }
  resize(aspect){
    const h=this.w/aspect;
    for(const obj of [...this.ships,...this.bullets,this.cam])obj.y*=h/this.h;
    this.h=h;
  }
  move(p,dt){
    p.x=wrap(p.x+p.vx*dt,this.w);
    p.y=wrap(p.y+p.vy*dt,this.h);
  }
  camera(dt){
    const [a,b]=this.ships,c=this.cam;
    const spread=Math.max(Math.abs(a.x-b.x)/this.w,Math.abs(a.y-b.y)/this.h);
    const edge=Math.min(...this.ships.map(s=>Math.min(s.x,this.w-s.x,s.y,this.h-s.y)));
    // Ease out before a crossing so the opposite edge is already visible.
    const t=clamp((edge-45)/Math.min(275,this.h*.32),0,1);
    const target=1+(clamp(.93/(spread+.292),1,2.45)-1)*t*t*(3-2*t);
    c.z+=(target-c.z)*(1-Math.exp(-(target<c.z?13:5)*dt));
    c.z=Math.min(c.z,1+1.45*(edge/120)**2);
    // Keep both ships inside the frame even when they separate rapidly.
    c.z=Math.min(c.z,1/Math.min(1,spread+.14));
    for(const axis of ["x","y"]){
      const size=axis==="x"?this.w:this.h, half=size/(2*c.z);
      const mid=(a[axis]+b[axis])/2;
      c[axis]+=(mid-c[axis])*(1-Math.exp(-9*dt));
      const slack=Math.max(0,half-Math.abs(a[axis]-b[axis])/2-55);
      c[axis]=clamp(clamp(c[axis],mid-slack,mid+slack),half,size-half);
    }
  }
  step(dt,keys){
    if(this.finished)return;
    if(this.delay>0){
      this.delay-=dt;
      if(this.delay<=0){
        if(this.score.includes(5))this.finished=true;
        else this.reset();
      }
      return;
    }
    this.ships.forEach((s,i)=>{
      const [l,r,t,f]=controls[i];
      s.a+=(Number(keys.has(r))-Number(keys.has(l)))*3.65*dt;
      const dx=Math.cos(s.a),dy=Math.sin(s.a);
      s.thrust=keys.has(t);
      if(s.thrust){
        s.vx+=dx*320*dt; s.vy+=dy*320*dt;
        const limit=Math.max(1,Math.hypot(s.vx,s.vy)/405);
        s.vx/=limit;s.vy/=limit;
      }
      this.move(s,dt);
      s.cool-=dt;s.flash-=dt;
      if(keys.has(f)&&s.cool<=0){
        const p={x:s.x+dx*32,y:s.y+dy*32,vx:s.vx+dx*790,vy:s.vy+dy*790,life:1.55,i};
        this.move(p,0);
        this.bullets.push(p);
        s.cool=.18;this.effect("shoot",p,i);
      }
    });
    this.bullets=this.bullets.filter(p=>{
      this.move(p,dt);
      const s=this.ships[1-p.i];
      if(Math.hypot(delta(s.x-p.x,this.w),delta(s.y-p.y,this.h))<25){
        s.hp=Math.max(0,s.hp-1);s.flash=.08;
        this.effect("hit",p,1-p.i);
        return false;
      }
      return (p.life-=dt)>0;
    });
    this.camera(dt);
    if(this.ships.some(s=>!s.hp)){
      this.delay=1.7;
      this.ships.forEach((s,i)=>{
        if(s.hp)this.score[i]++;
        else this.effect("boom",s,i);
      });
    }
  }
}
if(typeof module!=="undefined")module.exports=Arena;
