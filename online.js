"use strict";
// Only the host simulates the arena. The guest sends four input bits and
// renders snapshots in a common coordinate system, regardless of window size.
const online=(()=>{
  const el=id=>document.getElementById(id);
  const dialog=el("lobby"),button=el("online"),prefix="starcom-v1-";
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let peer,link,role="",timer,heartbeat,localMatch,lastReceived,lastSent=0;
  let remoteMask=0,previous=-1,events=[];
  const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>alphabet[x%32]).join("");
  function show(message,setup=true,room=""){
    el("choices").hidden=!setup;
    el("sharing").hidden=!room;
    el("code").textContent=room;
    el("copy").textContent="Copy code";
    el("status").textContent=message;
    if(!dialog.open)dialog.showModal();
  }
  function stop(message){
    clearTimeout(timer);clearInterval(heartbeat);
    const old=peer;
    peer=link=null;role="";remoteMask=0;previous=-1;events=[];
    old?.destroy();
    if(localMatch){
      game=localMatch.game;paused=localMatch.paused;localMatch=null;
      particles.length=0;resize();syncPause();
    }
    clearKeys();button.textContent="Online";
    if(message)show(message);else dialog.close();
  }
  function send(data){
    if(link?.open)link.send(data);
  }
  function mask(){
    let bits=0;
    for(const layout of controls)layout.forEach((key,i)=>{if(keys.has(key))bits|=1<<i});
    return bits;
  }
  function input(){
    const bits=mask();
    const pressed=new Set();
    controls[0].forEach((key,i)=>{
      if(bits&1<<i)pressed.add(key);
      if(remoteMask&1<<i)pressed.add(controls[1][i]);
    });
    return pressed;
  }
  function update(force=false){
    if(!role)return;
    const now=performance.now();
    if(role==="guest"){
      const bits=mask();
      if(force||bits!==previous||now-lastSent>200){
        send({type:"keys",bits});previous=bits;lastSent=now;
      }
    }else if(force||now-lastSent>=24){
      const {ships,bullets,score,cam,finished,delay}=game;
      send({type:"state",ships,bullets,score,cam,finished,delay,paused,events});
      lastSent=now;events=[];
    }
  }
  function receive(m){
    if(!m||!role)return;
    lastReceived=performance.now();
    if(role==="host"){
      if(m.type==="keys"&&Number.isInteger(m.bits))remoteMask=m.bits&15;
      if(m.type==="pause"&&typeof m.value==="boolean"&&paused!==m.value)togglePause();
      if(m.type==="restart"&&game.finished)restart();
      return;
    }
    if(m.type!=="state")return;
    const {ships,bullets,score,cam,finished,delay}=m;
    if(!Array.isArray(ships)||ships.length!==2||!Array.isArray(bullets)||bullets.length>100||
       !Array.isArray(score)||score.length!==2||!cam||!Number.isFinite(cam.z)||cam.z<1||cam.z>4||
       !Number.isFinite(cam.x)||!Number.isFinite(cam.y)||!Array.isArray(m.events))return;
    if(!ships.concat(bullets).every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))return;
    Object.assign(game,{ships,bullets,score,cam,finished,delay});
    if(paused!==!!m.paused){paused=!!m.paused;clearKeys();syncPause()}
    for(const [type,x,y,i] of m.events.slice(0,20))effect(type,{x,y},i);
  }
  function attach(conn,side){
    if(link){conn.on("open",()=>conn.close());return}
    link=conn;
    const lost=()=>{if(link===conn)stop("Connection closed. Host a new room or join again.")};
    conn.on("close",lost);conn.on("error",lost);
    conn.on("data",m=>{if(link===conn)receive(m)});
    conn.on("open",()=>{
      if(link!==conn)return;
      clearTimeout(timer);
      localMatch={game,paused};
      role=side;paused=false;syncPause();clearKeys();particles.length=0;
      game=new Arena(2.3,(type,p,i)=>{
        effect(type,p,i);
        events.push([type,p.x,p.y,i]);
      });
      button.textContent="Leave";
      dialog.close();button.blur();
      lastReceived=performance.now();
      heartbeat=setInterval(()=>{
        if(performance.now()-lastReceived>15000)lost();
        else update(true);
      },1000);
      update(true);
    });
  }
  function connect(room){
    if(typeof Peer==="undefined"||!window.RTCPeerConnection)return show("This browser could not load WebRTC. Try another browser.");
    enableAudio();
    show(room?"Joining room…":"Creating room…",false);
    const id=code();
    const current=peer=new Peer(prefix+(room?"guest-":"")+id,{secure:true});
    timer=setTimeout(()=>stop("Could not connect. Check the code and your network, then try again."),20000);
    current.on("error",error=>{
      if(current!==peer||role)return;
      stop(error.type==="peer-unavailable"?"Room not found. Check the code and try again.":"Connection failed. Check your network and try again.");
    });
    current.on("disconnected",()=>{
      if(current===peer&&!role)stop("Lost contact with matchmaking. Please try again.");
    });
    current.on("connection",conn=>{
      if(current!==peer||room||!conn.peer.startsWith(prefix+"guest-"))return conn.close();
      attach(conn,"host");
    });
    current.on("open",()=>{
      if(current!==peer)return;
      if(room)attach(current.connect(prefix+room,{reliable:true,serialization:"json"}),"guest");
      else{
        clearTimeout(timer);
        show("Share this code with Player 2. The duel starts when they connect.",false,id);
      }
    });
  }
  button.onclick=()=>{
    button.blur();
    if(role){stop();return}
    clearKeys();show("Host a match or enter a friend's room code.");
  };
  el("back").onclick=()=>stop();
  dialog.oncancel=e=>{e.preventDefault();stop()};
  el("host").onclick=()=>connect();
  el("join").onsubmit=e=>{
    e.preventDefault();
    const room=el("room").value.trim().toUpperCase();
    if(room.length!==8||[...room].some(c=>!alphabet.includes(c)))return show("Enter the eight characters shown by the host.");
    connect(room);
  };
  el("copy").onclick=async()=>{
    try{await navigator.clipboard.writeText(el("code").textContent);el("copy").textContent="Copied!"}
    catch{el("copy").textContent="Select the code above to copy"}
  };
  addEventListener("pagehide",()=>stop());
  return {get role(){return role},get waiting(){return dialog.open},input,update,send};
})();
