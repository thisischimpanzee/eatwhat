'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

type Mood = 'setup' | 'loading' | 'countdown' | 'spinning' | 'result';

function painting(kind: 'worker' | 'friend' | 'noodles' | 'rice' | 'sign' | 'dice', text = '') {
  const canvas = document.createElement('canvas');
  canvas.width = kind === 'sign' ? 768 : 256; canvas.height = kind === 'sign' ? 192 : 384;
  const ctx = canvas.getContext('2d')!;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const shape = (color: string, draw: () => void, line = 7) => {
    ctx.beginPath(); draw(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = '#382619'; ctx.lineWidth = line; ctx.stroke();
  };
  const ellipse = (color: string, x: number, y: number, rx: number, ry: number) => shape(color, () => ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2));
  if (kind === 'sign') {
    ctx.fillStyle = '#eff6db'; ctx.fillRect(0,0,768,192);
    ctx.strokeStyle = '#62834a'; ctx.lineWidth = 12; ctx.strokeRect(14,14,740,164);
    ctx.fillStyle = '#33553d'; ctx.font = '900 73px "Microsoft YaHei", sans-serif'; ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,384,98);
  } else if (kind === 'worker' || kind === 'friend') {
    // Original hand-drawn paper characters, with a white cutout edge.
    const friend = kind === 'friend';
    ellipse('#49352a',94,337,34,13); ellipse('#49352a',158,337,33,13);
    shape('#31566d',()=>ctx.roundRect(85,277,33,56,10));shape('#31566d',()=>ctx.roundRect(136,277,33,56,10));
    ellipse('#efb888',69,233,16,40);ellipse('#efb888',185,237,16,38);
    shape(friend?'#729875':'#6c9c78',()=>{ctx.moveTo(84,195);ctx.lineTo(170,195);ctx.lineTo(186,282);ctx.quadraticCurveTo(128,307,68,282);ctx.closePath();});
    if(friend)shape('#ffe4a0',()=>ctx.roundRect(95,220,61,66,10));
    else shape('#f7e7bd',()=>{ctx.moveTo(108,194);ctx.lineTo(128,215);ctx.lineTo(147,193);ctx.lineTo(137,245);ctx.lineTo(119,245);ctx.closePath();});
    ellipse('#f6c696',127,137,59,68);ellipse('#f6c696',67,146,11,17);ellipse('#f6c696',187,146,11,17);
    if(friend){ellipse('#6b8c4a',124,80,70,30);shape('#afd17d',()=>{ctx.moveTo(63,83);ctx.quadraticCurveTo(70,25,127,29);ctx.quadraticCurveTo(184,25,195,84);ctx.closePath();});ellipse('#afd17d',128,88,80,15);}
    else shape('#47332c',()=>{ctx.moveTo(70,135);ctx.lineTo(65,91);ctx.quadraticCurveTo(81,36,143,59);ctx.quadraticCurveTo(191,62,188,113);ctx.lineTo(166,100);ctx.lineTo(142,107);ctx.lineTo(109,95);ctx.lineTo(94,132);ctx.closePath();});
    ellipse('#382b22',110,142,5,9);ellipse('#382b22',151,142,5,9);
    ctx.strokeStyle='#69432c';ctx.lineWidth=4;ctx.beginPath();ctx.arc(130,162,15,.2,Math.PI-.2);ctx.stroke();
    ctx.fillStyle='#e9a080';ctx.beginPath();ctx.ellipse(92,163,10,5,0,0,7);ctx.ellipse(168,163,10,5,0,0,7);ctx.fill();
    if(!friend){shape('#c9924f',()=>ctx.roundRect(176,259,39,47,7));ctx.strokeStyle='#68452c';ctx.lineWidth=6;ctx.beginPath();ctx.arc(195,261,11,Math.PI,0);ctx.stroke();}
  } else if(kind === 'dice') {
    canvas.height=256;ctx.fillStyle='#f0f7dc';ctx.fillRect(0,0,256,256);ctx.fillStyle='#426643';
    for(const [x,y] of [[70,70],[186,70],[128,128],[70,186],[186,186]]){ctx.beginPath();ctx.arc(x,y,19,0,7);ctx.fill();}
  } else {
    ctx.fillStyle='#729878';ctx.fillRect(0,0,256,384);ctx.fillStyle='#c1d9ac';ctx.fillRect(15,15,226,354);
    ellipse('#efe1b4',128,218,99,71);
    ellipse('#bd6136',128,207,84,57);ellipse('#fae3ac',128,188,87,42);
    if(kind === 'noodles'){
      ctx.strokeStyle='#d3903d';ctx.lineWidth=9;
      for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(65,175+i*8);ctx.bezierCurveTo(102,148+i*8,156,212+i*6,192,178+i*5);ctx.stroke();}
      ctx.strokeStyle='#64482e';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(172,152);ctx.lineTo(218,65);ctx.moveTo(184,159);ctx.lineTo(234,77);ctx.stroke();
    }else{ellipse('#659068',90,181,20,15);ellipse('#d56f38',145,184,22,13);ellipse('#f8d174',165,160,23,16);}
    ctx.strokeStyle='#f6e9c4';ctx.lineWidth=6;
    for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(78+i*40,135);ctx.bezierCurveTo(65+i*40,111,101+i*40,94,82+i*40,76);ctx.stroke();}
    ctx.fillStyle='#644b32';ctx.font='900 31px "Microsoft YaHei",sans-serif';ctx.textAlign='center';ctx.fillText(kind==='noodles'?'好好吃面':'好好吃饭',128,327);
  }
  if(kind==='worker'||kind==='friend'){
    const original=document.createElement('canvas');original.width=canvas.width;original.height=canvas.height;
    original.getContext('2d')!.drawImage(canvas,0,0);
    const silhouette=document.createElement('canvas');silhouette.width=canvas.width;silhouette.height=canvas.height;
    const edge=silhouette.getContext('2d')!;edge.drawImage(canvas,0,0);edge.globalCompositeOperation='source-in';edge.fillStyle='#fff8df';edge.fillRect(0,0,canvas.width,canvas.height);
    ctx.clearRect(0,0,canvas.width,canvas.height);
    for(let i=0;i<16;i++)ctx.drawImage(silhouette,Math.cos(i*Math.PI/8)*6,Math.sin(i*Math.PI/8)*6);
    ctx.drawImage(original,0,0);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

export default function LunchScene3D({ phase, people }: { phase: Mood; people: number }) {
  const host = useRef<HTMLDivElement>(null);
  const mood = useRef({ phase, people });
  const [status, setStatus] = useState<'loading'|'ready'|'fallback'>('loading');
  useEffect(()=>{mood.current={phase,people};},[phase,people]);

  useEffect(() => {
    const container=host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'}); }
    catch { const id=requestAnimationFrame(()=>setStatus('fallback'));return()=>cancelAnimationFrame(id); }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));
    renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap;
    renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;
    renderer.domElement.setAttribute('aria-label','可拖动旋转的三维午饭街景');
    container.appendChild(renderer.domElement);
    const scene=new THREE.Scene();scene.background=new THREE.Color('#c6ddb6');scene.fog=new THREE.Fog('#c6ddb6',17,35);
    const camera=new THREE.PerspectiveCamera(36,1,.1,60);
    const world=new THREE.Group();scene.add(world);
    const textures:THREE.Texture[]=[];
    const materials:THREE.Material[]=[];
    const toon=(color:string)=>{const material=new THREE.MeshToonMaterial({color});materials.push(material);return material;};
    const colors={wood:toon('#4b6950'),dark:toon('#293d30'),orange:toon('#83a76c'),gold:toon('#bdd4a0'),cream:toon('#edf2cf'),green:toon('#4e8754'),red:toon('#55874b'),blue:toon('#95bba4')};
    function box(w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number,parent:THREE.Group=world,outline=true){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
      if(outline){const edgeMaterial=new THREE.LineBasicMaterial({color:'#314a35',transparent:true,opacity:.8});materials.push(edgeMaterial);const edges=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry),edgeMaterial);mesh.add(edges);}
      return mesh;
    }
    function picture(kind:Parameters<typeof painting>[0],text:string,w:number,h:number,x:number,y:number,z:number,parent=world){
      const texture=painting(kind,text);textures.push(texture);
      const material=new THREE.MeshBasicMaterial({map:texture,transparent:true,alphaTest:.15,side:THREE.DoubleSide});materials.push(material);
      const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
    // A full modeled diorama: tiles, shop depth, columns, canopy, furniture and shadows.
    box(15,.32,8,colors.wood,0,-.2,0);
    for(let x=0;x<15;x++)for(let z=0;z<8;z++)box(.98,.07,.98,(x+z)%3===0?colors.orange:colors.gold,x-7,.0,z-3.5,world,false);
    box(15,4.4,.25,colors.orange,0,2.15,-3.9);
    box(15,.2,.45,colors.dark,0,4.4,-3.78);
    box(15,.35,.35,colors.wood,0,.25,-3.68);
    for(const x of [-7.2,-4.65,-1.8,1.8,4.65,7.2]){
      box(.25,4.25,.52,colors.wood,x,2.1,-3.55);box(.46,.2,.67,colors.gold,x,4.16,-3.5);box(.45,.3,.67,colors.gold,x,.22,-3.5);
    }
    for(const x of [-5.8,-3.25,3.25,5.8]){
      box(1.85,2.85,.22,colors.dark,x,2.05,-3.55);box(1.64,2.62,.13,colors.gold,x,2.05,-3.38);
      picture(x<0?'noodles':'rice','',1.48,2.44,x,2.05,-3.29);
    }
    // The center shop has real depth, a shaded doorway, and a striped fabric awning.
    box(3.4,3.25,1.2,colors.red,0,1.63,-3.1);
    box(2.65,2.6,.2,colors.dark,0,1.3,-2.45);box(1.15,2.4,.12,colors.blue,-.65,1.25,-2.3);
    box(1.15,2.4,.12,colors.blue,.65,1.25,-2.3);box(.1,2.6,.15,colors.wood,0,1.3,-2.19);
    for(let i=0;i<8;i++){const stripe=box(.45,.12,1.45,i%2?colors.red:colors.cream,-1.575+i*.45,2.9,-1.9);stripe.rotation.x=.15;box(.45,.26,.08,i%2?colors.red:colors.cream,-1.575+i*.45,2.65,-1.17);}
    box(3.9,.85,.2,colors.wood,0,3.7,-2.41);picture('sign','午 光 食 堂',3.67,.69,0,3.7,-2.28);
    for(const x of [-6.7,6.7]){
      const pot=new THREE.Mesh(new THREE.CylinderGeometry(.38,.26,.55,8),colors.red);pot.position.set(x,.33,-1.35);world.add(pot);pot.castShadow=true;
      for(let i=0;i<5;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.38,6,5),colors.green);leaf.scale.set(.65,1.6,.8);leaf.position.set(x+Math.sin(i*2)*.22,.96+(i%2)*.22,-1.35+Math.cos(i*2)*.18);leaf.rotation.z=Math.sin(i)*.6;world.add(leaf);leaf.castShadow=true;}
    }
    const table=new THREE.Group();table.position.set(3.8,0,.55);world.add(table);
    box(2.0,.18,1.5,colors.cream,0,1.07,0,table);
    for(const x of [-.78,.78])for(const z of [-.5,.5])box(.13,1,.13,colors.wood,x,.52,z,table);
    for(const x of [2.5,5.1]){box(.72,.13,.7,colors.red,x,.57,1.4);for(const dx of [-.25,.25])box(.1,.53,.1,colors.wood,x+dx,.28,1.4);}
    const bowl=new THREE.Mesh(new THREE.SphereGeometry(.32,16,8,0,Math.PI*2,0,Math.PI/2),colors.red);bowl.rotation.x=Math.PI;bowl.position.set(3.35,1.34,.4);world.add(bowl);
    const rice=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),colors.cream);rice.scale.y=.5;rice.position.set(3.35,1.33,.4);world.add(rice);
    const lanterns:THREE.Mesh[]=[];
    for(const x of [-2.5,2.5]){
      const lantern=new THREE.Mesh(new THREE.SphereGeometry(.36,12,10),colors.red);lantern.scale.set(1,1.28,1);lantern.position.set(x,3.45,-1.9);world.add(lantern);lanterns.push(lantern);
      box(.05,.7,.05,colors.dark,x,4.12,-1.9);box(.08,.3,.06,colors.gold,x,2.87,-1.9);
    }
    const worker=new THREE.Group();worker.position.set(-1.25,0,1.3);world.add(worker);
    const buddy=new THREE.Group();buddy.position.set(.42,0,1.58);world.add(buddy);
    picture('worker','',1.15,1.85,0,.94,0,worker);picture('friend','',1.03,1.68,0,.85,0,buddy);
    for(const character of [worker,buddy]){
      const shadowMaterial=new THREE.MeshBasicMaterial({color:'#4b2d1c',transparent:true,opacity:.22,depthWrite:false});materials.push(shadowMaterial);
      const shadow=new THREE.Mesh(new THREE.CircleGeometry(.48,28),shadowMaterial);shadow.rotation.x=-Math.PI/2;shadow.scale.y=.43;shadow.position.y=.07;character.add(shadow);
    }
    // A chunky three-dimensional lunch dice, floating over a wooden quest pedestal.
    box(1.3,.28,1.2,colors.wood,-3.75,.18,.45);box(1.05,.6,.9,colors.orange,-3.75,.61,.45);box(1.42,.16,1.3,colors.cream,-3.75,.98,.45);
    const diceTexture=painting('dice');textures.push(diceTexture);
    const diceMaterial=new THREE.MeshToonMaterial({map:diceTexture,color:'#f0f7df'});materials.push(diceMaterial);
    const dice=box(.8,.8,.8,diceMaterial,-3.75,1.73,.45);dice.rotation.set(.2,.5,.1);
    const sign=picture('sign','今天吃啥？',1.75,.44,-.6,2.36,1.45);sign.rotation.z=.045;
    scene.add(new THREE.HemisphereLight('#f0ffe3','#648057',2.2));
    const sunlight=new THREE.DirectionalLight('#f4ffe6',3.2);sunlight.position.set(-3,8,7);sunlight.castShadow=true;sunlight.shadow.mapSize.set(1024,1024);sunlight.shadow.camera.left=-9;sunlight.shadow.camera.right=9;sunlight.shadow.camera.top=7;sunlight.shadow.camera.bottom=-7;sunlight.shadow.normalBias=.04;scene.add(sunlight);
    const glow=new THREE.PointLight('#badd87',6,9,2);glow.position.set(1.4,2.8,1.7);scene.add(glow);
    const rayMaterial=new THREE.MeshBasicMaterial({color:'#ecffcf',transparent:true,opacity:.055,depthWrite:false,side:THREE.DoubleSide});materials.push(rayMaterial);
    for(const x of [-4,3]){const ray=new THREE.Mesh(new THREE.PlaneGeometry(1.1,8),rayMaterial);ray.position.set(x,2.5,.5);ray.rotation.set(.05,0,-.5);world.add(ray);}
    let width=1,height=1,angle=.1,targetAngle=.1,dragging=false,previousX=0,frame=0,visible=true;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const resize=()=>{width=container.clientWidth;height=container.clientHeight;renderer.setSize(width,height);camera.aspect=width/height;camera.updateProjectionMatrix();};
    const observer=new ResizeObserver(resize);observer.observe(container);resize();
    const onDown=(event:PointerEvent)=>{dragging=true;previousX=event.clientX;renderer.domElement.setPointerCapture(event.pointerId);};
    const onMove=(event:PointerEvent)=>{if(!dragging)return;targetAngle=THREE.MathUtils.clamp(targetAngle+(event.clientX-previousX)*.004,-.42,.42);previousX=event.clientX;};
    const onUp=()=>{dragging=false;};
    const onVisibility=()=>{visible=!document.hidden;};
    renderer.domElement.addEventListener('pointerdown',onDown);renderer.domElement.addEventListener('pointermove',onMove);renderer.domElement.addEventListener('pointerup',onUp);renderer.domElement.addEventListener('pointercancel',onUp);document.addEventListener('visibilitychange',onVisibility);
    const lost=(event:Event)=>{event.preventDefault();cancelAnimationFrame(frame);setStatus('fallback');};renderer.domElement.addEventListener('webglcontextlost',lost);
    let elapsed=0,previousTime=performance.now();
    const draw=()=>{
      frame=requestAnimationFrame(draw);
      const now=performance.now(),delta=Math.min((now-previousTime)/1000,.05);previousTime=now;
      if(!visible)return;
      elapsed+=delta;const t=elapsed;
      angle+=(targetAngle-angle)*.07;
      const narrow=width/height<1.5;const distance=narrow?17.5:15.5;
      camera.position.set(Math.sin(angle)*distance,width<600?5.8:7.0,Math.cos(angle)*distance);camera.lookAt(0,1.45,-.5);
      worker.rotation.y=angle;buddy.rotation.y=angle;sign.rotation.y=angle;
      const active=mood.current.phase==='spinning'||mood.current.phase==='countdown';
      if(!reduced.matches){dice.rotation.y+=active?.10:.008;dice.rotation.x+=active?.055:.002;dice.position.y=1.72+Math.sin(t*(active?9:2))*(active?.18:.08);worker.position.y=Math.sin(t*2)*.025;buddy.position.y=Math.sin(t*2+.8)*.025;lanterns.forEach((l,i)=>l.rotation.z=Math.sin(t*1.4+i)*.045);}
      buddy.visible=mood.current.people>1;
      const desired=mood.current.phase==='result'?10:active?8:5;
      glow.intensity+=(desired-glow.intensity)*Math.max(.035,delta);
      renderer.render(scene,camera);
    };
    draw();const ready=requestAnimationFrame(()=>setStatus('ready'));
    return()=>{
      cancelAnimationFrame(frame);cancelAnimationFrame(ready);observer.disconnect();
      document.removeEventListener('visibilitychange',onVisibility);renderer.domElement.removeEventListener('pointerdown',onDown);renderer.domElement.removeEventListener('pointermove',onMove);renderer.domElement.removeEventListener('pointerup',onUp);renderer.domElement.removeEventListener('pointercancel',onUp);renderer.domElement.removeEventListener('webglcontextlost',lost);
      scene.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments)object.geometry.dispose();});textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());renderer.dispose();renderer.domElement.remove();
    };
  },[]);

  return <div className="lunch-scene" aria-label="纸片角色与立体店铺组成的三维午饭街">
    <div ref={host} className="three-viewport"/>
    <div className="scene-badge"><span>✦</span><div><b>午光街</b><small>一场好好吃饭的冒险</small></div></div>
    <div className="scene-party"><span>♡</span> 饭量 {people} / 20</div>
    <div className="scene-instruction">{status==='ready'?'↔ 拖动街景，换个角度看看':status==='loading'?'正在布置你的午饭街…':'立体街景暂不可用，选饭功能仍可使用'}</div>
    {status==='fallback'&&<div className="scene-fallback"><span>🍜</span><b>午光食堂</b><p>热腾腾的午饭正在等你</p></div>}
  </div>;
}
