
const {THREE,OrbitControls,RoundedBoxGeometry}=window.__T3, {mergeVertices}=window.__T3.BGU;
// algunos navegadores (pantalla táctil, lápiz, escritorio remoto, cambio de foco con un panel) dan por terminado el puntero antes de que los controles lo capturen:
// se ignora ese fallo concreto para que el giro de la vista siga funcionando y no salte el aviso de error
for(const k of ['setPointerCapture','releasePointerCapture']){const f=Element.prototype[k]; if(f) Element.prototype[k]=function(id){try{return f.call(this,id);}catch(e){if(e&&e.name==='NotFoundError') return; throw e;}};}

// ===== Estado incorporado al exportar en HTML =====
// Al exportar se guarda aquí todo el estado de la página (financiación, licitación, presupuesto, instalaciones, escenarios y casillas de vista).
// La primera vez que se abre un archivo exportado, ese estado se carga aunque el navegador ya tuviera otros datos; los escenarios se suman a los del navegador sin repetir.
// Después manda lo que se guarde en ese navegador, hasta que se abra otra exportación distinta.
const EXPORT_STATE=/*EXP*/null/*EXP*/;
{const X=EXPORT_STATE; window.__EXP=null;
 if(X&&X.id){let seen=null; try{seen=localStorage.getItem('rc24-export-id');}catch(e){}
  if(seen!==X.id){window.__EXP={...X,fresh:true};
   try{const key=sc=>sc.n+'|'+(sc.t||'');
     for(const [k,v] of Object.entries(X.ls||{})){
       if(k==='rc24-escenarios'||k==='rc24-lic-escenarios'){let loc=[]; try{loc=JSON.parse(localStorage.getItem(k)||'[]');}catch(e){} if(!Array.isArray(loc)) loc=[];
         const emb=JSON.parse(v), have=new Set(loc.map(key)), all=loc.concat(emb.filter(sc=>!have.has(key(sc)))); localStorage.setItem(k,JSON.stringify(all));
         const cur=(X.cur||{})[k], ix=cur?all.findIndex(sc=>key(sc)===cur):-1; localStorage.setItem(k+'-actual',String(ix));}
       else localStorage.setItem(k,v);}
     localStorage.setItem('rc24-export-id',X.id);}catch(e){}}}}
let PAGE_SRC=''; async function needSrc(){if(!PAGE_SRC){pdfMsg('Descargando el archivo completo…'); try{const r=await fetch('completo.html'); if(!r.ok) throw new Error('No se pudo descargar el archivo completo'); PAGE_SRC=await r.text();} finally{pdfMsg(null);}}}   // copia de la página tal como se cargó, para «Exportar HTML»
const TEX_SAT='img/sat-3741bdc1.jpg', TEX_PB='img/pb-e6bbb3a3.jpg', TEX_PA='img/pa-740ec005.jpg';
const DOORS=[], ELREG=[], FURN=[];   // puertas y elementos eléctricos del modelo (luminarias, mecanismos, unidades de clima), para el chequeo normativo y la instalación   // puertas del modelo, para el chequeo normativo
const RE=5.43, RR=6.55;   // alero a 1,78 m y cumbrera a 2,90 m sobre el suelo del altillo (sección A-A)
const FL1=3.65;  // forjado del altillo: cara inferior a 3,50 m y 15 cm de canto; falso techo de la planta baja a 2,73 m
const CX=11.4, CZ=4.46;   // centro de la parcela (22,88 × 8,90 m)
const FN='Cerrillo24_CabezaDelBuey', SITE_T='C/ Cerrillo 24 · Cabeza del Buey', SITE_L='Calle Cerrillo 24, 06600 Cabeza del Buey (Badajoz)', SITE_RC='7187160UH0878N';
const INFO={
 all:{t:'Vivienda completa',d:'Vivienda entre medianeras en planta baja con cochera, patio al fondo y altillo bajo cubierta a dos aguas. Acceso peatonal y de vehículos por la calle Cerrillo.'},
 pb:{t:'Planta baja · 140 m²',d:'Cochera con la escalera al altillo; salón y comedor en continuidad con la cocina; dormitorio con armario, distribuidor y baño 1. El baño 2 y la lavandería se abren solo al patio.'},
 est:{t:'Estructura',d:'Fachada de termoarcilla de 50 cm y muros al patio de 25 cm, de carga; tres pilares de ladrillo y un cargadero de viguetas pretensadas junto a la medianera noroeste; losa de hormigón de 15 cm; cercha central, dos pórticos IPE 180 y correas ZF cada metro. Cálculo en el panel «Estructura».'},
 pa:{t:'Altillo · 110 m²',d:'Espacio diáfano bajo cubierta, con 1,78 m de altura en el alero y 2,90 m en la cumbrera. Una sola cercha en la mitad, con el cordón inferior a 1,60 m del suelo, y pórticos de vigas IPE en las dos medianeras. Dos ventanas de 0,80 × 0,40 m al patio y tres de 0,50 × 0,75 m a la calle.'}
};
const LEG=[['#c49a6c','Interior · laminado'],['#9db0bb','Cocina y baños · gres hidráulico'],['#a9a59c','Cochera · hormigón pulido'],['#e2d3b8','Patio · barro beige claro']];

const LOW=matchMedia('(pointer:coarse)').matches||(navigator.maxTouchPoints>1&&Math.min(screen.width,screen.height)<1100);   // móvil o tableta
// cada luz de punto o foco solo se calcula en los píxeles que caen dentro de su alcance: el resultado es el mismo y el coste baja mucho
{const C=THREE.ShaderChunk, k='lights_fragment_begin'; let s=C[k]; const wrap=(v,get)=>{const a=s.indexOf(v+' = '+v+'s[ i ];'); if(a<0) return; const b=s.indexOf(get,a), re='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', c=s.indexOf(re,b); if(b<0||c<0) return;
   s=s.slice(0,b)+'if ( '+v+'.color != vec3( 0.0 ) && ( '+v+'.distance == 0.0 || distance( '+v+'.position, geometryPosition ) < '+v+'.distance ) ) {\n'+s.slice(b,c+re.length)+'\n}\n;'+s.slice(c+re.length);};
 wrap('pointLight','getPointLightInfo('); wrap('spotLight','getSpotLightInfo('); C[k]=s.replace('#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )','#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct ) && ! defined( SIN_PUNTOS )');}
const canvas=document.getElementById('c'), stage=document.getElementById('stage');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,LOW?1.75:2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=LOW?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.0;
const scene=new THREE.Scene(); scene.background=new THREE.Color('#d6e4ee');
const camera=new THREE.PerspectiveCamera(40,1,0.1,500);
const controls=new OrbitControls(camera,canvas); controls.enableDamping=true; controls.maxPolarAngle=Math.PI*0.495;
 canvas.addEventListener('wheel',e=>{ if((window.devicePixelRatio|0)>=1||!controls.enabled||!controls.enableZoom) return; e.preventDefault(); e.stopImmediatePropagation(); if(!e.deltaY) return;
   const d=Math.abs(e.deltaY)*(e.deltaMode===1?16:e.deltaMode===2?100:1), k=Math.pow(0.95,controls.zoomSpeed*Math.min(d,300)/100), off=camera.position.clone().sub(controls.target);
   const r=Math.max(controls.minDistance,Math.min(controls.maxDistance,off.length()*(e.deltaY<0?k:1/k))); if(!isFinite(r)||r<=0) return; off.setLength(r); camera.position.copy(controls.target).add(off); controls.update();},{capture:true,passive:false});

// ===== Realismo: cielo, luz solar y materiales con proyección triplanar en coordenadas reales =====
let _s2=11; const r2=()=>(_s2=(_s2*16807)%2147483647)/2147483647;
function tcv(size,draw){const cv=document.createElement('canvas'); cv.width=cv.height=size; const c=cv.getContext('2d'); draw(c,size);
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;}
function wrapAt(s,x,y,r,fn){for(const dx of [-s,0,s])for(const dy of [-s,0,s]){const X=x+dx,Y=y+dy; if(X>-r&&X<s+r&&Y>-r&&Y<s+r) fn(X,Y);}}
function blots(c,s,n,rmin,rmax,rgb,amin,amax){for(let i=0;i<n;i++){const x=r2()*s,y=r2()*s,r=rmin+r2()*(rmax-rmin),a=amin+r2()*(amax-amin);
  wrapAt(s,x,y,r,(X,Y)=>{const g=c.createRadialGradient(X,Y,0,X,Y,r); g.addColorStop(0,`rgba(${rgb},${a})`); g.addColorStop(1,`rgba(${rgb},0)`); c.fillStyle=g; c.fillRect(X-r,Y-r,2*r,2*r);});}}
function dots(c,s,n,rmin,rmax,rgb,amin,amax){for(let i=0;i<n;i++){const x=r2()*s,y=r2()*s,r=rmin+r2()*(rmax-rmin); c.fillStyle=`rgba(${rgb},${(amin+r2()*(amax-amin)).toFixed(3)})`;
  wrapAt(s,x,y,r,(X,Y)=>{c.beginPath(); c.arc(X,Y,r,0,6.2832); c.fill();});}}
function grid(c,s,n,w,col){c.fillStyle=col; const st=s/n; for(let i=0;i<=n;i++){c.fillRect(i*st-w/2,0,w,s); c.fillRect(0,i*st-w/2,s,w);}}
// enfoscado de cal
const T_PLASTER=tcv(512,(c,s)=>{c.fillStyle='#f6f5f2'; c.fillRect(0,0,s,s); blots(c,s,70,30,120,'120,110,95',0.025,0.06); blots(c,s,40,20,80,'255,255,255',0.05,0.12);
  dots(c,s,7000,0.4,1.1,'90,85,75',0.04,0.12); dots(c,s,2500,0.4,1.0,'255,255,255',0.1,0.3);});
// teja árabe (canal y cobija): 1 m = 5 canales × 3 hiladas
function roofTex(rot){return tcv(512,(c,s)=>{const cw=s/5, rh=s/3; c.fillStyle='#5e2c19'; c.fillRect(0,0,s,s); if(rot){c.translate(s,0); c.rotate(Math.PI/2);}
  for(let r=0;r<3;r++) for(let i=0;i<5;i++){const h=12+r2()*12, sa=40+r2()*18, l=34+r2()*12, x=i*cw, y=r*rh+(i%2?rh*0.5:0);
    for(const yy of [y-s,y]){const g=c.createLinearGradient(x,0,x+cw,0); g.addColorStop(0,`hsl(${h},${sa}%,${l*0.5}%)`); g.addColorStop(0.35,`hsl(${h},${sa}%,${l*1.15}%)`); g.addColorStop(0.62,`hsl(${h},${sa}%,${l}%)`); g.addColorStop(1,`hsl(${h},${sa}%,${l*0.45}%)`);
      c.fillStyle=g; c.fillRect(x+1,yy,cw-2,rh); const sg=c.createLinearGradient(0,yy+rh-16,0,yy+rh); sg.addColorStop(0,'rgba(30,12,5,0)'); sg.addColorStop(1,'rgba(30,12,5,0.6)'); c.fillStyle=sg; c.fillRect(x,yy+rh-16,cw,16);}}
  c.setTransform(1,0,0,1,0,0); blots(c,s,30,10,50,'40,30,20',0.05,0.15); blots(c,s,20,5,22,'160,160,120',0.08,0.22); dots(c,s,3000,0.4,1.2,'30,15,8',0.05,0.15);});}
// panel sándwich de chapa grecada: 1 m = 4 grecas; rot: grecas a lo largo de x
function ribTex(alongX){return tcv(512,(c,s)=>{   // panel con perfil de teja: 5 ondas y 3 hiladas por metro
  const n=5, h=3, w=s/n, l=s/h; for(let y=0;y<s;y+=1){const u=(y/w)%1, v=Math.cos(u*6.2832), g=Math.round(196+44*v+(u>0.5?-14:8)); c.fillStyle=`rgb(${g},${g-3},${g-6})`; alongX?c.fillRect(0,y,s,1):c.fillRect(y,0,1,s);}
  for(let j=0;j<h;j++) for(let y=0;y<s;y+=2){const u=(y/w)%1, d=10*(0.5-0.5*Math.cos(u*6.2832)), p=j*l+l*0.5+d; for(const [a,b,q] of [[0,5,'rgba(40,18,10,.55)'],[5,12,'rgba(60,28,16,.22)'],[-9,8,'rgba(255,244,232,.32)']]){c.fillStyle=q; alongX?c.fillRect(p+a,y,b,2):c.fillRect(y,p+a,2,b);}}
  blots(c,s,20,30,90,'90,70,60',0.04,0.10);});}
const T_GRASS=tcv(512,(c,s)=>{c.fillStyle='#62803a'; c.fillRect(0,0,s,s); blots(c,s,50,30,120,'50,75,25',0.15,0.3); blots(c,s,30,30,100,'160,160,80',0.08,0.18);
  for(let i=0;i<16000;i++){const x=r2()*s,y=r2()*s,l=3+r2()*6,a=r2()*6.28; c.strokeStyle=`rgba(${70+r2()*70|0},${105+r2()*65|0},${25+r2()*35|0},0.55)`; c.lineWidth=1; c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); c.stroke();}});
const T_EARTH=tcv(512,(c,s)=>{c.fillStyle='#b4a079'; c.fillRect(0,0,s,s); blots(c,s,60,30,140,'120,100,60',0.1,0.25); blots(c,s,40,20,90,'110,125,60',0.08,0.2); dots(c,s,5000,0.5,1.8,'90,75,55',0.08,0.25); dots(c,s,1500,0.5,1.5,'235,225,200',0.1,0.3);});
const T_CONC=tcv(512,(c,s)=>{c.fillStyle='#c4c0b7'; c.fillRect(0,0,s,s); blots(c,s,50,30,120,'110,105,95',0.05,0.12); dots(c,s,8000,0.4,1.0,'80,78,72',0.05,0.18); grid(c,s,1,3,'rgba(80,75,70,0.45)');});
const T_POLC=tcv(512,(c,s)=>{c.fillStyle='#a3a09a'; c.fillRect(0,0,s,s); blots(c,s,70,30,140,'90,88,84',0.05,0.12); blots(c,s,40,20,90,'200,198,192',0.04,0.1); dots(c,s,9000,0.3,0.8,'70,68,64',0.04,0.12); dots(c,s,3000,0.3,0.8,'230,228,222',0.05,0.15); grid(c,s,1,2,'rgba(60,58,55,0.55)');});   // hormigón pulido con juntas de retracción cada 4 m
const T_PAVER=tcv(512,(c,s)=>{const n=8, st=s/n; for(let i=0;i<n;i++)for(let j=0;j<n;j++){const l=60+r2()*12; c.fillStyle=`hsl(35,5%,${l}%)`; c.fillRect(i*st,j*st,st,st);}
  blots(c,s,40,20,80,'70,65,60',0.06,0.15); dots(c,s,6000,0.4,1.0,'60,58,55',0.05,0.18); grid(c,s,n,4,'rgba(70,66,60,0.7)');});
const T_ASPH=tcv(512,(c,s)=>{c.fillStyle='#55585b'; c.fillRect(0,0,s,s); blots(c,s,50,30,130,'30,30,32',0.08,0.2); dots(c,s,12000,0.4,1.1,'170,168,160',0.08,0.3); dots(c,s,6000,0.4,1.1,'20,20,22',0.1,0.3);});
const T_PARQ=tcv(512,(c,s)=>{const rows=8, ph=s/rows; for(let r=0;r<rows;r++){const y=r*ph; let x=-r2()*s*0.6; while(x<s){const L=s*(0.35+r2()*0.45), l=50+r2()*12, h=28+r2()*8, sa=38+r2()*12;
    const gr=[...Array(6)].map(()=>[y+4+r2()*(ph-8),1+r2()*2.5,0.01+r2()*0.03,r2()*6,0.06+r2()*0.1,0.6+r2()*1.4]);
    for(const X of [x,x-s,x+s]){if(X>s||X+L<0) continue; c.fillStyle=`hsl(${h},${sa}%,${l}%)`; c.fillRect(X,y,L,ph);
      for(const [yy,amp,f,p0,a,lw] of gr){c.strokeStyle=`rgba(90,55,25,${a.toFixed(3)})`; c.lineWidth=lw; c.beginPath(); for(let t=0;t<=L;t+=6){const Y=yy+Math.sin(t*f+p0)*amp; t?c.lineTo(X+t,Y):c.moveTo(X,Y);} c.stroke();}
      c.fillStyle='rgba(50,30,15,0.55)'; c.fillRect(X,y,1.5,ph); c.fillRect(X,y+ph-1.5,L,1.5);}
    x+=L;}}});
const T_CERAM=tcv(512,(c,s)=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){c.fillStyle=`hsl(40,7%,${82+r2()*5}%)`; c.fillRect(i*256,j*256,256,256);} blots(c,s,40,20,80,'150,140,125',0.05,0.12); dots(c,s,5000,0.4,1.0,'120,115,105',0.05,0.15); grid(c,s,2,3,'#a9a59d');});
const T_TERRA=tcv(512,(c,s)=>{for(let i=0;i<2;i++)for(let j=0;j<2;j++){c.fillStyle=`hsl(${36+r2()*6},${22+r2()*8}%,${76+r2()*5}%)`; c.fillRect(i*256,j*256,256,256);} blots(c,s,50,15,70,'150,130,100',0.05,0.12); blots(c,s,30,15,60,'255,250,240',0.05,0.12); dots(c,s,5000,0.4,1.2,'120,100,75',0.04,0.12); grid(c,s,2,6,'#b9ab95');});
const T_STONE=tcv(512,(c,s)=>{c.fillStyle='#f0ebe2'; c.fillRect(0,0,s,s); blots(c,s,40,20,90,'150,140,120',0.05,0.12); dots(c,s,6000,0.4,1.2,'110,100,90',0.05,0.2);});
const T_MOSAIC=tcv(512,(c,s)=>{const n=32, st=s/n; for(let i=0;i<n;i++)for(let j=0;j<n;j++){c.fillStyle=`hsl(${192+r2()*14},${55+r2()*15}%,${46+r2()*14}%)`; c.fillRect(i*st,j*st,st,st);} grid(c,s,n,1.5,'rgba(235,240,240,0.9)');});
const T_LEAF=tcv(512,(c,s)=>{c.fillStyle='#2f4a1e'; c.fillRect(0,0,s,s); for(let i=0;i<9000;i++){const x=r2()*s,y=r2()*s; c.fillStyle=`hsl(${85+r2()*30},${35+r2()*25}%,${18+r2()*22}%)`; c.beginPath(); c.ellipse(x,y,2+r2()*3,1+r2()*1.6,r2()*3.14,0,6.2832); c.fill();}});
// material con textura proyectada en coordenadas de mundo (sin estirarse al escalar las cajas)
const TPM=new WeakMap();   // datos de la textura proyectada de cada material, para la exportación 3D
function tri(tex,scale,o={},grime=false,inner=null){const m=new THREE.MeshStandardMaterial(Object.assign({color:'#ffffff',roughness:0.9,envMapIntensity:0.35},o));
  TPM.set(m,{tex,scale,inner});
  const tpInU=inner?{value:new THREE.Color(inner)}:null; m.userData.tpInU=tpInU;
  m.onBeforeCompile=sh=>{sh.uniforms.tpMap={value:tex}; sh.uniforms.tpS={value:scale}; if(inner) sh.uniforms.tpIn=tpInU;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vTpP; varying vec3 vTpN;')
      .replace('#include <project_vertex>','#include <project_vertex>\nvTpP=(modelMatrix*vec4(transformed,1.0)).xyz; vTpN=normalize(mat3(modelMatrix)*objectNormal);');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tpMap; uniform float tpS; varying vec3 vTpP; varying vec3 vTpN;'+(inner?' uniform vec3 tpIn;':''))
      .replace('#include <map_fragment>',`vec3 tpB=pow(abs(normalize(vTpN)),vec3(4.0)); tpB/=(tpB.x+tpB.y+tpB.z);
        vec4 tpC=texture2D(tpMap,vTpP.zy*tpS)*tpB.x+texture2D(tpMap,vTpP.xz*tpS)*tpB.y+texture2D(tpMap,vTpP.xy*tpS)*tpB.z; diffuseColor*=tpC;`
        +(grime?'\nfloat tpH=0.0;\ndiffuseColor.rgb*=mix(0.9,1.0,smoothstep(tpH+0.02,tpH+0.5,vTpP.y));':'')+(inner?`
vec3 tpQ=vTpP+normalize(vTpN)*0.06; float qx=tpQ.x+11.4, qz=tpQ.z+4.46;
if((qx>0.0&&qx<12.75&&qz>0.0&&qz<8.9&&tpQ.y<6.6)||(qx>12.6&&qz>5.11&&qz<8.9&&tpQ.y<3.6&&qx<22.88-0.4554*qz)) diffuseColor.rgb=tpIn*mix(0.97,1.0,tpC.r);`:''));};
  m.customProgramCacheKey=()=>'tp'+(grime?1:0)+(inner?'i':''); return m;}
const TM={
  wall:tri(T_PLASTER,1/3,{color:'#ffffff',roughness:0.92},true,'#d4d5d3'),   // fachadas enfoscadas en blanco; caras interiores pintadas en gris claro
  fence:tri(T_PLASTER,1/3,{color:'#ffffff',roughness:0.94},true),             // muros de parcela en blanco,
  roofZ:tri(ribTex(true),1,{color:'#c06a48',roughness:0.6,metalness:0.15,envMapIntensity:0.5}), roofX:tri(ribTex(false),1,{color:'#c06a48',roughness:0.6,metalness:0.15,envMapIntensity:0.5}),
  grass:tri(T_GRASS,1/2,{roughness:1,envMapIntensity:0.2}), earth:tri(T_EARTH,1/6,{roughness:1,envMapIntensity:0.2}),
  conc:tri(T_CONC,1/2,{roughness:0.95}), paver:tri(T_POLC,1/4,{color:'#ffffff',roughness:0.28,envMapIntensity:0.75}), asph:tri(T_ASPH,1/3,{roughness:0.95,envMapIntensity:0.2}),
  parq:tri(T_PARQ,1/1.2,{roughness:0.5,envMapIntensity:0.45}), ceram:tri(T_CERAM,1/1.2,{roughness:0.28,envMapIntensity:0.6}), terra:tri(T_TERRA,1/0.8,{roughness:0.85}),
  stone:tri(T_STONE,1,{color:'#f4efe6',roughness:0.45,envMapIntensity:0.5}), mosaic:tri(T_MOSAIC,1/0.64,{roughness:0.25,envMapIntensity:0.6}), leaf:tri(T_LEAF,1/0.8,{roughness:1,envMapIntensity:0.2})
};
// baldosa hidráulica dibujada por motivos con simetría a cuatro (diseños originales)
function hydTile(c,x,y,S,type,P,rot){c.save(); c.translate(x+S/2,y+S/2); c.rotate(rot*Math.PI/2); c.translate(-S/2,-S/2);
  c.fillStyle=P.bg; c.fillRect(0,0,S,S); const h=S/2, L=(w)=>{c.lineWidth=w;}, circ=(cx,cy,r,f)=>{c.beginPath(); c.arc(cx,cy,r,0,6.2832); f?c.fill():c.stroke();};
  c.strokeStyle=P.a; c.fillStyle=P.a; L(S*0.025);
  if(type===0){ // estrella de ocho puntas con esquinas
    c.beginPath(); for(let k=0;k<16;k++){const r=k%2?S*0.17:S*0.38, a=k*Math.PI/8; c.lineTo(h+Math.cos(a)*r,h+Math.sin(a)*r);} c.closePath(); c.fill(); c.fillStyle=P.bg; circ(h,h,S*0.08,1);
    c.fillStyle=P.b; for(const [cx,cy] of [[0,0],[S,0],[0,S],[S,S]]){c.beginPath(); c.arc(cx,cy,S*0.2,0,6.2832); c.fill();}}
  else if(type===1){ // flor de cuatro pétalos
    c.fillStyle=P.b; for(let k=0;k<4;k++){c.save(); c.translate(h,h); c.rotate(k*Math.PI/2+Math.PI/4); c.beginPath(); c.ellipse(0,-S*0.2,S*0.08,S*0.2,0,0,6.2832); c.fill(); c.restore();}
    c.fillStyle=P.a; for(let k=0;k<4;k++){c.save(); c.translate(h,h); c.rotate(k*Math.PI/2); c.beginPath(); c.ellipse(0,-S*0.24,S*0.05,S*0.14,0,0,6.2832); c.fill(); c.restore();}
    circ(h,h,S*0.07,1); c.strokeStyle=P.a; L(S*0.02); c.strokeRect(S*0.06,S*0.06,S*0.88,S*0.88);
    for(const [cx,cy] of [[0,0],[S,0],[0,S],[S,S]]) circ(cx,cy,S*0.14,0);}
  else if(type===2){ // triángulos en damero
    const n=4, st=S/n; for(let a=0;a<n;a++)for(let b=0;b<n;b++){c.fillStyle=(a+b)%2?P.a:P.b; c.beginPath(); c.moveTo(a*st,b*st); c.lineTo(a*st+st,b*st); c.lineTo(a*st,b*st+st); c.fill();}}
  else if(type===3){ // rombo con cruz
    c.fillStyle=P.b; c.beginPath(); c.moveTo(h,S*0.08); c.lineTo(S*0.92,h); c.lineTo(h,S*0.92); c.lineTo(S*0.08,h); c.closePath(); c.fill();
    c.fillStyle=P.bg; c.beginPath(); c.moveTo(h,S*0.2); c.lineTo(S*0.8,h); c.lineTo(h,S*0.8); c.lineTo(S*0.2,h); c.closePath(); c.fill();
    c.fillStyle=P.a; c.fillRect(h-S*0.04,S*0.22,S*0.08,S*0.56); c.fillRect(S*0.22,h-S*0.04,S*0.56,S*0.08); circ(h,h,S*0.1,1);}
  else if(type===4){ // copo
    c.strokeStyle=P.a; L(S*0.03); for(let k=0;k<8;k++){const a=k*Math.PI/4; c.beginPath(); c.moveTo(h,h); c.lineTo(h+Math.cos(a)*S*0.4,h+Math.sin(a)*S*0.4); c.stroke();
      for(const t of [0.22,0.32]){const px=h+Math.cos(a)*S*t, py=h+Math.sin(a)*S*t; for(const d of [-0.6,0.6]){c.beginPath(); c.moveTo(px,py); c.lineTo(px+Math.cos(a+d)*S*0.08,py+Math.sin(a+d)*S*0.08); c.stroke();}}}
    c.fillStyle=P.b; circ(h,h,S*0.09,1); for(const [cx,cy] of [[0,0],[S,0],[0,S],[S,S]]){c.fillStyle=P.b; c.beginPath(); c.arc(cx,cy,S*0.12,0,6.2832); c.fill();}}
  else if(type===5){ // cuadrifolio
    c.fillStyle=P.b; for(let k=0;k<4;k++){const a=k*Math.PI/2; circ(h+Math.cos(a)*S*0.16,h+Math.sin(a)*S*0.16,S*0.16,1);} c.fillStyle=P.bg; circ(h,h,S*0.1,1); c.fillStyle=P.a; circ(h,h,S*0.05,1);
    c.strokeStyle=P.a; L(S*0.03); c.strokeRect(S*0.04,S*0.04,S*0.92,S*0.92); for(const [cx,cy] of [[0,0],[S,0],[0,S],[S,S]]){c.beginPath(); c.moveTo(cx,cy); c.lineTo(cx+(cx?-1:1)*S*0.2,cy+(cy?-1:1)*S*0.2); c.stroke();}}
  else { // flor de lis en cruz
    c.fillStyle=P.a; for(let k=0;k<4;k++){c.save(); c.translate(h,h); c.rotate(k*Math.PI/2); c.beginPath(); c.moveTo(0,-S*0.06); c.quadraticCurveTo(S*0.1,-S*0.22,0,-S*0.42); c.quadraticCurveTo(-S*0.1,-S*0.22,0,-S*0.06); c.fill();
      c.fillStyle=P.b; c.beginPath(); c.ellipse(S*0.1,-S*0.26,S*0.035,S*0.09,0.7,0,6.2832); c.fill(); c.beginPath(); c.ellipse(-S*0.1,-S*0.26,S*0.035,S*0.09,-0.7,0,6.2832); c.fill(); c.fillStyle=P.a; c.restore();}
    circ(h,h,S*0.06,1);}
  c.restore();}
function hydTex(n,types,pals,seed){let q=seed; const R=()=>(q=(q*16807)%2147483647)/2147483647; const S=1024/n;
  return tcv(1024,(c,s)=>{for(let i=0;i<n;i++)for(let j=0;j<n;j++){const t=types[Math.floor(R()*types.length)], P=pals[Math.floor(R()*pals.length)]; hydTile(c,i*S,j*S,S,t,P,Math.floor(R()*4));}
    blots(c,s,60,10,50,'90,80,70',0.03,0.08); dots(c,s,9000,0.4,1.2,'60,55,50',0.03,0.12); grid(c,s,n,2.5,'rgba(150,145,138,0.9)');});}
TM.hydK=tri(hydTex(8,[0,1,2,3,4,5,6],[{bg:'#ece6d9',a:'#5e7686',b:'#9db0bb'},{bg:'#e6e2d8',a:'#7d93a0',b:'#c3cdd0'},{bg:'#eee9df',a:'#4d6372',b:'#aab8bf'},{bg:'#dfe3e2',a:'#6a7f8c',b:'#f0ece3'}],101),1/1.6,{roughness:0.45,envMapIntensity:0.5});   // cocina: 20 × 20 cm, azul grisáceo
TM.hydB=tri(hydTex(4,[1,2,4,6,3],[{bg:'#efe9df',a:'#9a928a',b:'#c9b9a6'},{bg:'#ebe5db',a:'#8a857f',b:'#d6c9b8'},{bg:'#f1ece4',a:'#a59a8c',b:'#c4a98f'}],57),1/1.2,{roughness:0.45,envMapIntensity:0.5});   // baños: 30 × 30 cm, gris cálido y beige
// recorta la foto aérea y el terreno genérico dentro de la parcela (trapecio de la medianera de fondo inclinada)
const XBO=z=>22.88-0.4554*z, XBI=z=>22.45-0.4554*(z-0.30);   // muro de fondo inclinado: cara exterior e interior (x según z)
const PZ=8.90, PMH=3.00;                                       // ancho de la parcela y altura supuesta de los muros del patio
const PN=0.30, PS=8.60, PW=PS-PN;   // los muros medianeros laterales del plano (30 cm) son de las parcelas colindantes: se construye entre sus caras interiores
const PARCEL=[[0,PN],[XBO(PN),PN],[XBO(PS),PS],[0,PS]], PARCEL_A=(XBO(PN)+XBO(PS))/2*PW;
// ===== Piel de calle: calzada y acera frente a la fachada (x, z del modelo) =====
const SK_ROAD=[[-8.6,-0.80,-62,24]], SK_WALK=[[-0.80,0,-62,24]];
const SKIN_U={value:1};
const SKIN_GLSL=[...SK_ROAD,...SK_WALK].map(([a,b,c,d])=>`(lr.x>${a.toFixed(2)}&&lr.x<${b.toFixed(2)}&&lr.y>${c.toFixed(2)}&&lr.y<${d.toFixed(2)})`).join('||');
function addHole(m){const prev=m.onBeforeCompile; m.onBeforeCompile=(sh,r)=>{if(prev) prev.call(m,sh,r); sh.uniforms.uSkin=SKIN_U;
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vHw;').replace('#include <project_vertex>','#include <project_vertex>\nvHw=(modelMatrix*vec4(transformed,1.0)).xyz;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vHw;\nuniform float uSkin;').replace('void main() {','void main() {\n vec2 lr=vHw.xz+vec2('+CX.toFixed(2)+','+CZ.toFixed(2)+'); if(lr.x>0.02&&lr.y>0.32&&lr.y<8.58&&lr.x<22.86-0.4554*lr.y) discard;\n if(uSkin>0.5&&('+SKIN_GLSL+')) discard;');};
  const k=m.customProgramCacheKey.bind(m); m.customProgramCacheKey=()=>k()+'h'; return m;}
addHole(TM.earth);
// ===== Niveles (cota 0 = acerado de la calle Cerrillo) =====
// calzada −0,12 · planta baja enrasada con el acerado y patio 10 cm más bajo (la sección del plano no dibuja escalón); el suelo acabado interior se modela a +0,02
const HY=0.02;
const inHouse=(x,z)=>(x>=0&&x<=12.75&&z>=PN&&z<=PS)||(x>12.75&&z>=5.11&&z<=PS&&x<=XBO(z));
const inPatio=(x,z)=>x>12.75&&z>PN&&z<5.11&&x<XBO(z);
const PDY=-0.10;   // solado del patio: 10 cm por debajo del acerado, para dejar umbral en las puertas
const tH=x=>0, siteH=(x,z)=>inHouse(x,z)?HY:inPatio(x,z)?PDY:(x<-0.8?-0.12:0);

// casas simuladas de la misma acera, de la calle perpendicular del noroeste a la del sureste: frente y fondo medidos sobre la ortofoto PNOA (y sobre la cartografía catastral en las dos colindantes);
// cubiertas a dos aguas con la cumbrera paralela a la calle, como la vivienda. Huecos, balcones, zócalos y alturas, estimados sobre las dos fotografías de la calle aportadas.
// huecos: [posición desde el extremo A (m), ancho, cota inferior, cota superior, reja]; balcones: [desde, hasta, cota del vuelo, vuelo]
const NB_DEF=[
 // lado noroeste, de lejos a cerca: alturas y huecos tomados de la fotografía de la calle hacia el noroeste
 {he:6.3,hr:7.5,al:0.40,P:[[0,-61.8],[0,-48.5],[11,-48.5],[11,-58.2]],H:[[11.4,1.0,0.9,2.3,1],[8.9,1.1,0,2.2,0],[6.2,1.0,0.9,2.3,1],[2.4,1.0,0.9,2.3,1],[11.2,0.95,3.35,5.4,0],[8.6,0.95,3.35,5.4,0],[2.6,0.95,4.0,5.3,0]],B:[[7.6,12.3,3.35,0.55]]},
 {he:4.5,hr:5.7,al:0.35,zoc:0.6,P:[[0,-48.4],[0,-38.6],[12.8,-38.6],[12.8,-48.4]],H:[[8.2,0.95,0.7,2.2,1],[5.0,1.05,0,2.15,0],[1.9,0.95,0.7,2.2,1],[7.4,0.75,3.1,3.85,0],[2.6,0.75,3.1,3.85,0]]},
 {he:5.4,hr:6.6,al:0.35,zoc:0.7,P:[[0,-38.4],[0,-28.8],[12.7,-28.8],[12.7,-38.4]],H:[[8.2,0.9,0.5,2.4,1],[5.2,1.0,0,2.3,0],[2.0,0.9,0.5,2.4,1],[6.9,0.85,3.5,4.9,0],[2.7,0.85,3.5,4.9,0]]},
 {he:5.6,hr:6.8,al:0.35,zoc:0.7,P:[[0,-28.7],[0,-19.1],[12.7,-19.1],[12.7,-28.7]],H:[[8.5,0.9,0.5,2.4,1],[6.2,0.9,0.5,2.4,1],[3.9,1.0,0,2.35,0],[1.5,0.9,0.5,2.4,1],[8.0,0.85,3.45,5.0,0],[4.9,0.85,3.45,5.0,0],[1.8,0.85,3.45,5.0,0]]},
 {he:7.7,hr:8.9,al:0.50,zoc:1.0,P:[[0,-19.0],[0,-10.2],[12.4,-10.2],[12.4,-19.0]],H:[[7.7,0.95,1.05,2.6,1],[5.2,1.0,0,2.5,0],[2.3,1.4,1.05,2.6,1],[7.4,0.95,3.50,5.95,0],[4.7,0.95,3.50,5.95,0],[1.9,0.95,3.50,5.95,0]],B:[[0.5,8.4,3.50,0.50]],bj:1},
 {he:5.6,hr:6.8,al:0.40,zoc:0.5,P:[[0.01,-10.14],[0.03,0.28],[13.26,0.28],[13.11,-9.94]],H:[[8.65,0.95,0.52,2.40,1],[5.73,1.05,0,2.40,0],[3.10,0.95,0.52,2.40,1],[5.73,0.90,3.50,5.00,0]]},
 {he:5.6,hr:6.8,pet:6.1,zoc:1.0,P:[[0.04,8.62],[-0.39,18.79],[11.62,18.82],[12.05,8.62]],H:[[2.5,1.15,0.97,2.55,1],[5.6,1.15,0,2.20,0],[8.1,1.15,0.95,2.35,1],[2.45,0.95,3.75,5.05,0],[5.3,0.80,3.30,5.05,0],[7.4,0.80,3.95,5.05,0]],B:[[1.4,9.6,3.30,0.75]]},
 {he:5.8,hr:7.0,al:0.45,P:[[-0.4,18.95],[-1.24,30.0],[8.0,29.2],[9.3,19.3]],H:[[0.55,0.90,0,2.15,0],[4.5,1.0,0,2.25,0],[1.45,0.95,3.25,5.0,0],[3.5,0.85,3.95,5.0,0],[5.6,0.95,3.25,5.0,0],[7.85,0.85,3.95,5.0,0],[1.8,0.2,2.45,2.65,0],[2.3,0.2,2.45,2.65,0],[6.1,0.2,2.45,2.65,0],[6.6,0.2,2.45,2.65,0],[8.6,0.2,2.45,2.65,0],[9.1,0.2,2.45,2.65,0]],B:[[0.6,2.35,3.25,0.45],[4.7,6.5,3.25,0.45]]},
 {he:4.7,hr:4.7,P:[[-1.24,30.02],[-1.45,33.0],[7.6,32.2],[8.0,29.22]],H:[[1.7,0.6,1.9,2.6,0]]},
 // cuerpos de los patios: a un agua, con el lado alto en la medianera y caída del 20 % hacia el patio propio (za: medianera)
 {he:2.8,za:0.28,P:[[13.3,0.28],[22.7,0.28],[23.9,-3.4],[13.3,-3.45]]},{he:2.8,za:8.62,P:[[12.1,8.62],[18.85,8.62],[17.45,11.85],[11.95,11.94]]},{he:2.8,za:-28.9,P:[[12.8,-28.9],[25.0,-28.9],[25.0,-32.9],[12.8,-32.9]]},{he:2.8,za:-19.2,P:[[12.8,-19.2],[25.0,-19.2],[25.0,-23.0],[12.8,-23.0]]},{he:2.8,za:-18.8,P:[[12.5,-18.8],[25.0,-18.8],[25.0,-14.9],[12.5,-14.9]]}];
function terrain(x0,z0,x1,z1,m,hf,step=0.1,hole=null){MEAS.terr.push({m,area:(x1-x0)*(z1-z0)-(hole?(hole[2]-hole[0])*(hole[3]-hole[1]):0)});const nx=Math.max(1,Math.round((x1-x0)/step)), nz=Math.max(1,Math.round((z1-z0)/step)), pos=[], idx=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx, z=z0+(z1-z0)*j/nz; pos.push(x,hf(x,z),z);}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){if(hole){const cx=x0+(x1-x0)*(i+0.5)/nx, cz=z0+(z1-z0)*(j+0.5)/nz; if(cx>hole[0]&&cx<hole[2]&&cz>hole[1]&&cz<hole[3]) continue;}
    const a=j*(nx+1)+i, b=a+1, c=a+nx+1, d=c+1; idx.push(a,c,b,b,c,d);}
  const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setIndex(idx); ge.computeVertexNormals();
  const me=new THREE.Mesh(ge,m); me.receiveShadow=true; return me;}
// mapa de normales para la lámina de agua
const waterN=(()=>{const s=256, cv=document.createElement('canvas'); cv.width=cv.height=s; const c=cv.getContext('2d'); c.fillStyle='#808080'; c.fillRect(0,0,s,s);
  blots(c,s,90,8,40,'255,255,255',0.08,0.2); blots(c,s,90,8,40,'0,0,0',0.08,0.2);
  const d=c.getImageData(0,0,s,s).data, o=c.createImageData(s,s), H=(x,y)=>d[(((y+s)%s)*s+((x+s)%s))*4]/255;
  for(let y=0;y<s;y++)for(let x=0;x<s;x++){const dx=(H(x+1,y)-H(x-1,y))*3, dy=(H(x,y+1)-H(x,y-1))*3, l=Math.hypot(dx,dy,1), i=(y*s+x)*4;
    o.data[i]=(-dx/l*0.5+0.5)*255; o.data[i+1]=(-dy/l*0.5+0.5)*255; o.data[i+2]=(1/l*0.5+0.5)*255; o.data[i+3]=255;}
  c.putImageData(o,0,0); const t=new THREE.CanvasTexture(cv); t.wrapS=t.wrapT=THREE.RepeatWrapping; return t;})();
// cielo con degradado y disco solar; también genera el entorno de reflejos
const SUNDIR=new THREE.Vector3(-16,30,22).normalize();
const skyU={top:{value:new THREE.Color('#3d74c0')},hor:{value:new THREE.Color('#d3e1ec')},bot:{value:new THREE.Color('#8b8270')},sun:{value:SUNDIR}};
function skyMat(sunI){return new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:skyU.top,hor:skyU.hor,bot:skyU.bot,sun:skyU.sun,sunI:{value:sunI}},
  vertexShader:'varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`uniform vec3 top,hor,bot,sun; uniform float sunI; varying vec3 vD;
void main(){vec3 d=normalize(vD); float h=d.y; vec3 c=h>0.0?mix(hor,top,pow(h,0.55)):mix(hor,bot,pow(min(-h*3.0,1.0),0.6));
float s=max(dot(d,sun),0.0); c+=vec3(1.0,0.92,0.78)*(pow(s,800.0)*sunI*30.0+pow(s,12.0)*0.25); gl_FragColor=vec4(c,1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});}
const envScene=new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50,48,24),skyMat(1)));
const pmrem=new THREE.PMREMGenerator(renderer); let envRT=null;
function updateEnv(){const rt=pmrem.fromScene(envScene,0); scene.environment=rt.texture; if(envRT) envRT.dispose(); envRT=rt;}
updateEnv();
const skyDome=new THREE.Mesh(new THREE.SphereGeometry(450,48,24),skyMat(0.3)); skyDome.frustumCulled=false; skyDome.renderOrder=-1; scene.add(skyDome);
scene.fog=new THREE.Fog(skyU.hor.value.clone(),140,480);
const hemi=new THREE.HemisphereLight('#dfeaff','#9c8f78',0.6); scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff0d8',2.6); sun.position.copy(SUNDIR).multiplyScalar(40); sun.castShadow=true;
sun.target.position.set(0,0,7); sun.position.add(sun.target.position); sun.shadow.mapSize.set(LOW?2048:4096,LOW?2048:4096); Object.assign(sun.shadow.camera,{left:-34,right:34,top:34,bottom:-34,near:1,far:110}); sun.shadow.bias=-0.0003; sun.shadow.normalBias=0.02;
scene.add(sun); scene.add(sun.target);
const ground=(()=>{const ge=new THREE.PlaneGeometry(260,260,130,130); ge.rotateX(-Math.PI/2); const p=ge.attributes.position;
  for(let i=0;i<p.count;i++) p.setY(i,-0.16); ge.computeVertexNormals(); const m=new THREE.Mesh(ge,TM.earth); m.receiveShadow=true; return m;})(); scene.add(ground);

const MAT={};
function mat(c,o={}){const k=c+JSON.stringify(o); if(!MAT[k]) MAT[k]=new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.75,envMapIntensity:0.3},o)); return MAT[k];}
const wallMat=TM.wall, fenceMat=TM.fence;
const edgeMat=new THREE.LineBasicMaterial({color:'#6b655c',transparent:true,opacity:0.5}); edgeMat.visible=false;
const glassMat=new THREE.MeshPhysicalMaterial({color:'#a9c4cf',metalness:0,roughness:0.03,transparent:true,opacity:0.3,envMapIntensity:1.8,depthWrite:false});
const matteGlass=new THREE.MeshPhysicalMaterial({color:'#eef2f3',roughness:0.9,transparent:true,opacity:0.93,envMapIntensity:0.6});   // vidrio translúcido: pasa la luz, no la vista
const frameMat=mat('#383e42',{roughness:0.45,metalness:0.25,envMapIntensity:0.6});   // carpinterías y protecciones en gris antracita RAL 7016
const EXT_DOOR_M=mat('#383e42',{metalness:0.3,roughness:0.55});   // hojas de las puertas exteriores: mismo color que la puerta de la cochera
const sillMat=TM.stone;
const UB=new THREE.BoxGeometry(1,1,1), UE=new THREE.EdgesGeometry(UB);
const C={wood:'#c8a27a',woodD:'#9c7651',white:'#fbfbf8',ceram:'#f4f6f7',steel:'#b9c0c6',dark:'#2f3338',fab:'#7f8c9a',fabL:'#a9b5c0',bed:'#eceae4',glass:'#9cc9e6',top:'#6e6a64',door:'#d8b88c',doorE:'#7a4f33'};

// ---------- primitivas ----------
function bx(g,w,h,d,x,y,z,c,o){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='string'?mat(c,o):c); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; g.add(m); return m;}
function cy(g,r,h,x,y,z,c,sx=1,sz=1,seg=20){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,seg),typeof c==='string'?mat(c):c); m.position.set(x,y,z); m.scale.set(sx,1,sz); m.castShadow=true; m.receiveShadow=true; g.add(m); return m;}
// caja en coordenadas de plano (x0..x1, z0..z1, y0..y1); 'cut' = recortable por la altura de corte
const CUT=[];
// ---------- calidades con efecto físico (se leen al cargar la página): espesor y peso de fachada, transmitancias de la envolvente y peso de la cubierta ----------
const CAL0=(()=>{try{return JSON.parse(localStorage.getItem('rc24-calidades')||'{}')||{};}catch(e){return {};}})();
// por elemento y alternativa (mismo orden que en Calidades): dt = engrose hacia dentro (m), dw = peso (kN/m²), dR = resistencia térmica (m²K/W)
const CAL_PHYS={facRev:[{},{},{},{},{dt:0.07,dw:0.10,dR:1.94},{dt:0.03,dw:0.55,dR:0.01}],
 facHoja:[{},{dt:0.075,dw:0.35,dR:0.47},{dt:0.085,dw:1.05,dR:-0.03}],
 facAis:[{},{dt:0.012,dw:0.12,dR:0.05},{dt:-0.035,dw:-0.10,dR:-0.55},{dw:0.03,dR:0.08}],
 cub:[{cw:0.14,Ur:0.40},{cw:0.17,Ur:0.26},{cw:0.12,Ur:0.40},{cw:0.75,Ur:0.35}],
 vent:[{Uf:1.3},{Uf:1.0},{Uf:2.2},{Uf:1.5},{Uf:1.4}],
 vid:[{Ug:1.9,g:0.60},{Ug:1.1,g:0.40},{Ug:1.6,g:0.55},{Ug:0.7,g:0.50}]};
function calPhysOf(el){el=el||{}; const P=k=>(CAL_PHYS[k][+(el[k]||0)]||{}), F=['facRev','facHoja','facAis'], c=P('cub'), v=P('vent'), gl=P('vid'), Uf=v.Uf??1.3, Ug=gl.Ug??1.9;
  const dt=F.reduce((s,k)=>s+(P(k).dt||0),0), W=2.40+F.reduce((s,k)=>s+(P(k).dw||0),0), R=2.19+F.reduce((s,k)=>s+(P(k).dR||0),0);
  return {dt,e:0.50+dt,W,R,U:1/R,Uf,Ug,Uw:0.7*Ug+0.3*Uf+0.15,g:gl.g??0.60,cw:c.cw??0.12,Ur:c.Ur??0.40};}
const PHYS=calPhysOf(CAL0.el), FAC_DT=PHYS.dt;
// engrose de fachada: crece hacia fuera en las caras al patio; en la alineación de la calle y en las medianeras
// no puede salir (acerado y parcela vecina) y crece hacia dentro (cara interior). Lo que se apoya en esas caras se desplaza con ellas.
const FAC_LINES={x:[[0.50,1],[12.50,-1]],z:[[5.36,1]]};
const SITE_LL=[38.7240,-5.2211];   // latitud y longitud aproximadas de la parcela
function fr(v,ax){if(!FAC_DT||typeof v!=='number') return v; for(const [c,sg] of FAC_LINES[ax]) if(Math.abs(v-c)<0.03) return v+sg*FAC_DT; return v;}
// piezas delgadas pegadas a la cara (plaqueta, trasdosados, cajeados): se desplazan enteras, sin cambiar de grueso
function frBox(a,b,ax){const da=fr(a,ax)-a, db=fr(b,ax)-b; if(da&&!db&&Math.abs(b-a)<0.2) return [a+da,b+da]; if(db&&!da&&Math.abs(b-a)<0.2) return [a+db,b+db]; return [a+da,b+db];}
function block(g,x0,z0,x1,z1,y0,y1,m,floor,edges=true){[x0,x1]=frBox(x0,x1,'x'); [z0,z1]=frBox(z0,z1,'z');
  const me=new THREE.Mesh(UB,m); me.scale.set(x1-x0,y1-y0,z1-z0); me.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  me.castShadow=m!==glassMat; me.receiveShadow=true;
  if(edges&&m!==glassMat){const e=new THREE.LineSegments(UE,edgeMat); me.add(e);}
  me.userData={y0,y1,floor}; if(floor) CUT.push(me); g.add(me); return me;
}
// muro recto con huecos: ops = [{a,b,y0,y1,glass}] a lo largo del eje largo
// ===== Mediciones automáticas para el presupuesto: cada elemento se apunta al construirse =====
const MEAS={walls:[],zones:[],terr:[],tiles:[],furn:{},furnM:{},main:{splitWall:0,cassette:0,radElem:0,radN:0,towel:0,mech:0,awning:0},roofs:[],gables:[],rails:[],foot:[],ridge:0,steps:0,slabPA:0,wingSlab:0,hedge:0};
function wall(g,x0,z0,x1,z1,y0,y1,ops=[],floor='g',m=wallMat){[x0,x1]=frBox(x0,x1,'x'); [z0,z1]=frBox(z0,z1,'z');
  const alongX=(x1-x0)>=(z1-z0); const A0=alongX?x0:z0, A1=alongX?x1:z1;
  MEAS.walls.push({floor,len:A1-A0,h:y1-y0,y0,th:alongX?(z1-z0):(x1-x0),mx:(x0+x1)/2,x0,x1,z0,z1,ops:ops.map(o=>({...o}))});
  const seg=(a,b,ya,yb,mm=m)=>{ if(b-a<0.005||yb-ya<0.005)return; alongX?block(g,a,z0,b,z1,ya,yb,mm,floor):block(g,x0,a,x1,b,ya,yb,mm,floor); };
  ops=[...ops].sort((p,q)=>p.a-q.a); let s=A0;
  for(const o of ops){ seg(s,o.a,y0,y1); seg(o.a,o.b,y0,o.y0); seg(o.a,o.b,o.y1,y1);
    if(o.glass&&!o.own){ // carpintería de aluminio con marco perimetral, parteluz y vierteaguas de piedra
      const th=alongX?(z1-z0):(x1-x0), cc=alongX?(z0+z1)/2:(x0+x1)/2, ft=0.07, fw=0.05;
      const B=(a,b,ya,yb,tt,mm)=>alongX?block(g,a,cc-tt/2,b,cc+tt/2,ya,yb,mm,floor,false):block(g,cc-tt/2,a,cc+tt/2,b,ya,yb,mm,floor,false);
      B(o.a+fw,o.b-fw,o.y0+fw,o.y1-fw,0.024,o.frost?matteGlass:glassMat);
      B(o.a,o.b,o.y0,o.y0+fw,ft,(o.fm||frameMat)); B(o.a,o.b,o.y1-fw,o.y1,ft,(o.fm||frameMat)); B(o.a,o.a+fw,o.y0+fw,o.y1-fw,ft,(o.fm||frameMat)); B(o.b-fw,o.b,o.y0+fw,o.y1-fw,ft,(o.fm||frameMat));
      if(o.b-o.a>1.0) B((o.a+o.b)/2-0.03,(o.a+o.b)/2+0.03,o.y0+fw,o.y1-fw,ft,(o.fm||frameMat));
      if(o.y0>0.3) B(o.a-0.04,o.b+0.04,o.y0-0.04,o.y0+0.005,th+0.08,sillMat); }
    s=o.b; }
  seg(s,A1,y0,y1);
}
const W=(a,b,y0,y1)=>({a,b,y0,y1,glass:true}), D=(a,b,y1=2.1)=>({a,b,y0:0,y1});

// ---------- mobiliario (marco local: ancho w en x, fondo d en z, trasera en z=-d/2) ----------
const MODELS={
 armario(g,w,d){bx(g,w,2.1,d,0,1.05,0,C.wood); for(let i=1;i<Math.round(w/0.5);i++) bx(g,0.008,2.0,0.005,-w/2+i*w/Math.round(w/0.5),1.05,d/2+0.003,C.woodD);},
 despensa(g,w,d){bx(g,w,2.2,d,0,1.1,0,C.white); bx(g,w*0.96,0.008,0.005,0,1.1,d/2+0.003,'#cfcac2');},
 encimera(g,w,d){bx(g,w,0.84,d-0.02,0,0.42,-0.01,C.white); bx(g,w,0.04,d,0,0.88,0,C.top);},
 baldas(g,w,d){for(const y of [1.5,1.9]){bx(g,w,0.035,0.28,0,y,-d/2+0.14,C.wood); for(const x of [-w/2+0.15,w/2-0.15]) bx(g,0.02,0.12,0.2,x,y-0.07,-d/2+0.1,C.dark);}},
 fregadero(g,w,d){MODELS.encimera(g,w,d); bx(g,w*0.7,0.02,d*0.6,0,0.895,0.02,'#c9ced2',{metalness:0.7,roughness:0.25}); cy(g,0.015,0.25,0,1.0,-d/2+0.06,C.steel);},
 cocina(g,w,d){MODELS.encimera(g,w,d); bx(g,w*0.85,0.01,d*0.8,0,0.905,0,'#111316',{roughness:0.15}); for(const [a,b] of [[-1,-1],[1,-1],[-1,1],[1,1]]) cy(g,0.08,0.012,a*w*0.22,0.912,b*d*0.18,'#3a3d42'); bx(g,w*0.9,0.35,d*0.8,0,1.95,-d*0.05,C.steel,{metalness:0.6,roughness:0.3});},
 isla(g,w,d){bx(g,w-0.1,0.86,d-0.15,0,0.43,-0.05,C.woodD); bx(g,w,0.04,d,0,0.9,0,'#e8e4dc',{roughness:0.3});},
 frigo(g,w,d){bx(g,w-0.02,2.0,d-0.02,0,1.0,0,'#e9ecee',{roughness:0.3,metalness:0.2}); bx(g,w*0.9,0.006,0.005,0,1.25,d/2,C.dark); bx(g,0.02,0.4,0.02,w/2-0.07,1.4,d/2+0.01,C.steel);},
 micro(g,w,d){bx(g,w,0.28,d,0,1.04,0,'#d9dcdf'); bx(g,w*0.6,0.18,0.005,-w*0.12,1.04,d/2+0.003,'#222');},
 lavaseca(g,w,d){for(const y of [0.42,1.27]){bx(g,w-0.02,0.83,d-0.02,0,y,0,C.white); const m=cy(g,0.16,0.03,0,y,d/2,'#7a848c'); m.rotation.x=Math.PI/2;}},
 pila(g,w,d){bx(g,w,0.85,d,0,0.425,0,C.white); bx(g,w*0.75,0.02,d*0.7,0,0.86,0.02,'#c9ced2');},
 caldera(g,w,d){bx(g,w*0.8,0.75,d*0.6,0,1.6,-d*0.2,C.white); bx(g,w,0.85,d,0,0.425,0,C.white);},
 inodoro(g,w,d){const tw=Math.min(w,0.4); bx(g,tw,0.38,0.17,0,0.62,-d/2+0.085,C.ceram,{roughness:0.25}); const bl=Math.max(d-0.2,0.35); cy(g,0.19,0.4,0,0.2,-d/2+0.17+bl/2,C.ceram,tw/0.42,bl/0.38); cy(g,0.19,0.03,0,0.415,-d/2+0.17+bl/2,'#ffffff',tw/0.42,bl/0.38);},
 bidet(g,w,d){const tw=Math.min(w,0.38); cy(g,0.18,0.4,0,0.2,0,C.ceram,tw/0.38,d/0.4);},
 lavabo(g,w,d){bx(g,w,0.5,d,0,0.55,0,C.woodD); bx(g,w,0.06,d,0,0.83,0,C.ceram,{roughness:0.25}); cy(g,Math.min(w,d)*0.3,0.02,0,0.865,0.02,'#cfd8de',1,0.8); cy(g,0.015,0.16,0,0.94,-d/2+0.05,C.steel); bx(g,w*0.9,0.7,0.015,0,1.5,-d/2+0.008,mat('#cfe3ef',{metalness:0.6,roughness:0.05}));},
 ducha(g,w,d){bx(g,w-0.02,0.04,d-0.02,0,0.02,0,'#e6e9ea'); cy(g,0.015,1.3,0,1.3,-d/2+0.04,C.steel); cy(g,0.1,0.02,0,2.0,-d/2+0.15,C.steel); bx(g,0.01,1.9,d*0.7,w/2-0.01,0.99,d*0.15,mat(C.glass,{transparent:true,opacity:0.35}));},
 mesa(g,w,d,h=0.75){bx(g,w,0.04,d,0,h-0.02,0,C.wood); for(const sx of [-1,1])for(const sz of [-1,1]) bx(g,0.05,h-0.04,0.05,sx*(w/2-0.06),(h-0.04)/2,sz*(d/2-0.06),'#5f5f5f');},
 mesaext(g,w,d){bx(g,w,0.04,d,0,0.73,0,'#d7d2c8'); for(const sx of [-1,1])for(const sz of [-1,1]) bx(g,0.05,0.71,0.05,sx*(w/2-0.06),0.355,sz*(d/2-0.06),'#3b3d40');},
 escritorio(g,w,d){MODELS.mesa(g,w,d); bx(g,0.5,0.32,0.03,0,0.95,-d/2+0.1,'#1c1c1c');},
 mesabaja(g,w,d){MODELS.mesa(g,w,d,0.42);},
 mesaredonda(g,w,d){cy(g,Math.min(w,d)/2,0.04,0,0.72,0,C.wood); cy(g,0.04,0.7,0,0.35,0,'#555');},
 silla(g,w,d){const s=Math.min(w,d,0.45); bx(g,s,0.04,s,0,0.45,0,'#6b5a48'); bx(g,s,0.42,0.03,0,0.68,-s/2+0.015,'#6b5a48'); for(const sx of [-1,1])for(const sz of [-1,1]) bx(g,0.025,0.43,0.025,sx*(s/2-0.03),0.215,sz*(s/2-0.03),'#444');},
 taburete(g,w,d){cy(g,0.18,0.05,0,0.66,0,'#3b3d40'); cy(g,0.025,0.64,0,0.32,0,C.steel);},
 sofa(g,w,d){bx(g,w,0.42,d,0,0.21,0,C.fab); bx(g,w,0.42,0.2,0,0.63,-d/2+0.1,C.fab); for(const sx of [-1,1]) bx(g,0.16,0.22,d,sx*(w/2-0.08),0.53,0,C.fab); const n=Math.max(1,Math.round((w-0.32)/0.65)); for(let i=0;i<n;i++) bx(g,(w-0.32)/n-0.02,0.1,d-0.22,-w/2+0.16+((w-0.32)/n)*(i+0.5),0.47,0.08,C.fabL);},
 sillon(g,w,d){bx(g,w,0.4,d,0,0.2,0,'#8a6f5a'); bx(g,w,0.45,0.15,0,0.62,-d/2+0.075,'#8a6f5a'); for(const sx of [-1,1]) bx(g,0.12,0.2,d,sx*(w/2-0.06),0.5,0,'#8a6f5a');},
 cama(g,w,d){bx(g,w,0.3,d,0,0.15,0,C.woodD); bx(g,w-0.04,0.2,d-0.04,0,0.4,0.01,C.bed); bx(g,w,0.9,0.06,0,0.45,-d/2+0.03,C.woodD); const n=w>1.2?2:1; for(let i=0;i<n;i++) bx(g,w/n-0.12,0.1,0.32,n==1?0:(i-0.5)*w/2,0.55,-d/2+0.27,'#ffffff'); bx(g,w-0.02,0.05,d*0.55,0,0.52,d*0.2,'#b9c7d6');},
 mesilla(g,w,d){bx(g,w,0.5,d,0,0.25,0,C.wood); cy(g,0.07,0.3,0,0.65,0,'#e8d9b8');},
 vitrina(g,w,d){bx(g,w,0.9,d,0,0.45,0,C.woodD); bx(g,w,1.1,d*0.9,0,1.45,-d*0.05,mat(C.glass,{transparent:true,opacity:0.4})); bx(g,w,0.04,d,0,2.02,0,C.woodD);},
 libreria(g,w,d){bx(g,w,2.2,0.03,0,1.1,-d/2+0.015,C.woodD); for(let i=0;i<6;i++) bx(g,w,0.03,d,0,0.02+i*0.43,0,C.wood); const n=Math.round(w/0.8); for(let i=0;i<=n;i++) bx(g,0.03,2.2,d,-w/2+i*w/n,1.1,0,C.wood); for(let i=0;i<5;i++) bx(g,w*0.85,0.3,d*0.7,0,0.2+i*0.43,0,'#7b6a8c');},
 piano(g,w,d){bx(g,w,1.25,d*0.6,0,0.625,-d*0.2,'#1b1b1d',{roughness:0.25}); bx(g,w*0.95,0.08,d*0.45,0,0.72,d*0.25,'#1b1b1d',{roughness:0.25}); bx(g,w*0.9,0.02,d*0.3,0,0.77,d*0.25,'#f4f4f0');},
 tv(g,w,d){bx(g,w*0.85,0.7,0.05,0,1.1,-d/2+0.06,'#111');},
 estufa(g,w,d){bx(g,w,0.6,d,0,0.3,0,'#2b2b2b',{metalness:0.4}); bx(g,w*0.6,0.3,0.01,0,0.32,d/2+0.006,'#f08a2c',{emissive:'#c2410c',emissiveIntensity:0.6}); },
 zapatero(g,w,d){bx(g,w,1.0,d,0,0.5,0,C.wood);},
 barbacoa(g,w,d){bx(g,w,0.9,d,0,0.45,0,'#8b8680'); bx(g,w*0.8,0.5,d*0.8,0,1.2,0,'#2b2b2b',{metalness:0.4});},
 puf(g,w,d){cy(g,Math.min(w,d)/2,0.42,0,0.21,0,'#a6876b');}
};
// ===== Realismo: texturas procedurales, piezas redondeadas y modelos detallados =====
let _seed=7; const rnd=()=>(_seed=(_seed*16807)%2147483647)/2147483647;
function cvTex(fn,size=256,rep=[1,1]){const cv=document.createElement('canvas'); cv.width=cv.height=size; fn(cv.getContext('2d'),size);
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy=4; return t;}
const TX={};
function woodM(base,rough=0.55){const k='w'+base; if(!TX[k]) TX[k]=new THREE.MeshStandardMaterial({envMapIntensity:0.45,roughness:rough,map:cvTex((c,s)=>{c.fillStyle=base; c.fillRect(0,0,s,s);
  for(let i=0;i<70;i++){const y=rnd()*s, a=0.03+rnd()*0.09, amp=2+rnd()*5, f=0.01+rnd()*0.03; c.strokeStyle=`rgba(60,35,15,${a})`; c.lineWidth=0.6+rnd()*2.2; c.beginPath();
    for(let x=0;x<=s;x+=8){const yy=y+Math.sin(x*f+i)*amp; x?c.lineTo(x,yy):c.moveTo(x,yy);} c.stroke();}
  for(let i=0;i<5;i++){c.fillStyle='rgba(70,40,20,0.10)'; c.beginPath(); c.ellipse(rnd()*s,rnd()*s,4+rnd()*6,2+rnd()*3,0,0,Math.PI*2); c.fill();}})}); return TX[k];}
function fabM(base,rough=0.95){const k='f'+base; if(!TX[k]) TX[k]=new THREE.MeshStandardMaterial({envMapIntensity:0.15,roughness:rough,map:cvTex((c,s)=>{c.fillStyle=base; c.fillRect(0,0,s,s);
  for(let i=0;i<6000;i++){const v=rnd()>0.5?255:0; c.fillStyle=`rgba(${v},${v},${v},${0.03+rnd()*0.05})`; c.fillRect(rnd()*s,rnd()*s,1.5,1.5);}
  c.strokeStyle='rgba(0,0,0,0.04)'; for(let i=0;i<s;i+=3){c.beginPath(); c.moveTo(0,i); c.lineTo(s,i); c.stroke();}},128,[3,3])}); return TX[k];}
const stoneM=new THREE.MeshStandardMaterial({envMapIntensity:0.6,roughness:0.25,map:cvTex((c,s)=>{c.fillStyle='#ebe8e2'; c.fillRect(0,0,s,s); for(let i=0;i<1500;i++){c.fillStyle=`rgba(120,115,105,${rnd()*0.25})`; c.fillRect(rnd()*s,rnd()*s,1+rnd()*2,1+rnd()*2);}})});
const steelM=new THREE.MeshStandardMaterial({color:'#c9cdd1',metalness:0.9,roughness:0.28,envMapIntensity:1.0});
const chromeM=new THREE.MeshStandardMaterial({color:'#e8eaec',metalness:1,roughness:0.12,envMapIntensity:1.2});
const blackM=new THREE.MeshStandardMaterial({color:'#1d1f21',roughness:0.55,envMapIntensity:0.3});
const ceramM=new THREE.MeshPhysicalMaterial({color:'#f7f8f8',roughness:0.15,clearcoat:0.6,envMapIntensity:0.7});
const lacqM=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:0.35,clearcoat:0.3,envMapIntensity:0.5});
const glossBlack=new THREE.MeshPhysicalMaterial({color:'#0c0c0d',roughness:0.12,clearcoat:1,clearcoatRoughness:0.05,envMapIntensity:1});
const WARM='#ffbf75';   // iluminación interior cálida (≈2700 K)
const lampM=new THREE.MeshStandardMaterial({color:'#f3e6cc',emissive:WARM,emissiveIntensity:0.35,roughness:0.9,side:THREE.DoubleSide});
const kitM=lacqM('#63686b');   // frentes de cocina, despensa e isla: gris pizarra
const encimM=new THREE.MeshPhysicalMaterial({color:'#f4f3ef',roughness:0.38,clearcoat:0.2,envMapIntensity:0.4});   // encimera blanca
const zocM=lacqM('#f4f3ef');   // zócalo de los muebles de cocina, blanco
const glassClear=new THREE.MeshPhysicalMaterial({color:'#cfe6f2',transparent:true,opacity:0.28,roughness:0.03,envMapIntensity:1,depthWrite:false});
const mirrorM=new THREE.MeshStandardMaterial({color:'#dfe9ee',metalness:1,roughness:0.04,envMapIntensity:1.3});
function rb(g,w,h,d,x,y,z,m,r=0.03,seg=3){r=Math.min(r,w/2-0.001,h/2-0.001,d/2-0.001); const me=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,seg,Math.max(r,0.001)),typeof m==='string'?mat(m):m);
  me.position.set(x,y,z); me.castShadow=true; me.receiveShadow=true; g.add(me); return me;}
function cyl(g,rt,rb_,h,x,y,z,m,seg=20){const me=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb_,h,seg),typeof m==='string'?mat(m):m); me.position.set(x,y,z); me.castShadow=true; me.receiveShadow=true; g.add(me); return me;}
function lathe(g,pts,x,y,z,m,sx=1,sz=1){const me=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),28),m); me.position.set(x,y,z); me.scale.set(sx,1,sz); me.castShadow=true; me.receiveShadow=true; g.add(me); return me;}
const legs=(g,w,d,h,inset,m,r0=0.022,r1=0.015)=>{for(const sx of [-1,1])for(const sz of [-1,1]) cyl(g,r0,r1,h,sx*(w/2-inset),h/2,sz*(d/2-inset),m,12);};
const TLAMP=lampM.clone(), TBULB=new THREE.MeshStandardMaterial({color:'#fff3dc',emissive:WARM,emissiveIntensity:3}); TLAMP.emissiveIntensity=1.15;
function lamp(g,x,y,z){cyl(g,0.06,0.07,0.03,x,y+0.015,z,steelM); cyl(g,0.008,0.008,0.28,x,y+0.17,z,steelM,8);
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.08,0.12,0.17,24,1,true),lampM); sh.material=TLAMP; sh.position.set(x,y+0.36,z); g.add(sh); const b=new THREE.Mesh(new THREE.SphereGeometry(0.03,14,10),TBULB); b.position.set(x,y+0.35,z); g.add(b); const pl=new THREE.PointLight(WARM,1.3,3.2,2); pl.position.set(x,y+0.37,z); g.add(pl);}   // lámpara de mesa, encendida por defecto
function books(g,w,y,z,d){   // libros variados: grosores, alturas y profundidades distintas, lomos con rótulo, alguna pila tumbada y huecos
  const cols=['#7b3b33','#2f4f6f','#556b3f','#c9b27c','#3c3c44','#8a6e9e','#b7553b','#e3dccb','#1f3b4d','#6b2e3a','#a68a5b','#2e5e4e','#d4a94f','#4a4a52','#9c4f2f','#e8e1d1','#365a7a','#7f6a4b'], band=['#d7b46a','#efe6cf','#1d1d1d','#b9c2c8'];
  let x=-w/2+0.02;
  while(x<w/2-0.04){const r=rnd();
    if(r<0.1&&x<w/2-0.25){const bw=0.17+rnd()*0.07; let yy=y; const n=2+Math.floor(rnd()*4);
      for(let k=0;k<n;k++){const th=0.022+rnd()*0.03, bl=bw*(0.82+rnd()*0.18), bd=d*(0.6+rnd()*0.25); rb(g,bl,th,bd,x+bw/2,yy+th/2,z+(d-bd)/2-0.0,mat(cols[Math.floor(rnd()*cols.length)],{roughness:0.75}),0.003,1); yy+=th;}
      x+=bw+0.012; continue;}
    if(r<0.15){x+=0.03+rnd()*0.07; continue;}
    const bw=0.014+rnd()*0.046, bh=0.16+rnd()*0.15, bd=d*(0.55+rnd()*0.38), zc=z+(d-bd)/2, cc=cols[Math.floor(rnd()*cols.length)];
    rb(g,bw-0.0015,bh,bd,x+bw/2,y+bh/2,zc,mat(cc,{roughness:0.7}),0.003,1);
    if(rnd()<0.7){const bc=band[Math.floor(rnd()*band.length)]; bx(g,bw-0.004,0.01+rnd()*0.02,0.0015,x+bw/2,y+bh*(0.62+rnd()*0.22),zc+bd/2+0.0008,mat(bc,{roughness:0.5,metalness:bc==='#d7b46a'?0.6:0}));
      if(rnd()<0.5) bx(g,bw-0.004,0.006,0.0015,x+bw/2,y+bh*0.15,zc+bd/2+0.0008,mat(bc,{roughness:0.5}));}
    x+=bw;}}
function cabinet(g,w,h,d,y0,m,doorW=0.6){rb(g,w,h,d,0,y0+h/2,0,m,0.008,2); const n=Math.max(1,Math.round(w/doorW));
  for(let i=1;i<n;i++) bx(g,0.004,h-0.02,0.004,-w/2+i*w/n,y0+h/2,d/2+0.001,'#2f3335');
  for(let i=0;i<n;i++) bx(g,0.12,0.012,0.02,-w/2+(i+0.5)*w/n,y0+h-0.06,d/2+0.012,steelM);}

Object.assign(MODELS,{
 armario(g,w,d){const m=woodM('#cfae86'), H=FT-0.01; rb(g,w,H,d,0,H/2,0,m,0.01,2); bx(g,w,0.08,d-0.04,0,0.04,-0.01,blackM);   // hasta el falso techo
   const n=Math.max(1,Math.round(w/0.5)); for(let i=1;i<n;i++) bx(g,0.004,H-0.12,0.004,-w/2+i*w/n,H/2+0.04,d/2+0.001,'#7a5a3e'); bx(g,w,0.004,0.004,0,2.25,d/2+0.001,'#7a5a3e');
   for(let i=0;i<n;i++){const x=-w/2+(i+0.5)*w/n+(i%2?-1:1)*(w/n/2-0.05); bx(g,0.015,0.5,0.02,x,1.1,d/2+0.015,steelM);}},
 despensa(g,w,d){const H=KFT-0.01; rb(g,w,H-0.1,d,0,0.1+(H-0.1)/2,0,kitM,0.006,2); bx(g,w,0.1,d-0.06,0,0.05,-0.03,zocM);   // de suelo a techo
   const n=Math.max(1,Math.round(w/0.55)), dw=w/n; for(let i=1;i<n;i++) bx(g,0.004,H-0.12,0.004,-w/2+i*dw,0.1+(H-0.1)/2,d/2+0.001,'#2f3335');
   bx(g,w-0.01,0.004,0.004,0,2.15,d/2+0.001,'#2f3335');   // altillo
   for(const f of [1,-1]){const fz=f*(d/2+0.001), hz=f*(d/2+0.012);   // puertas a la cocina y al pasillo de la ventana
     if(f<0){for(let i=1;i<n;i++) bx(g,0.004,H-0.12,0.004,-w/2+i*dw,0.1+(H-0.1)/2,fz,'#2f3335'); bx(g,w-0.01,0.004,0.004,0,2.15,fz,'#2f3335');}
     for(let i=0;i<n;i++){const x=-w/2+(i+0.5)*dw+(i%2?-1:1)*(dw/2-0.05); bx(g,0.015,0.45,0.02,x,1.15,hz,steelM); bx(g,0.12,0.015,0.02,-w/2+(i+0.5)*dw,2.21,hz,steelM);}}},
 cava(g,w,d){ // botellero de suelo a techo con botellas tumbadas a doble cara y luz cálida
   const H=KFT-0.01, fw=woodM('#4a3424',0.4), t=0.02, cols=3, pitchY=0.095, rows=Math.floor((H-0.16)/pitchY), px=(w-2*t)/cols;
   bx(g,t,H,d,-w/2+t/2,H/2,0,fw); bx(g,t,H,d,w/2-t/2,H/2,0,fw); bx(g,w,0.08,d,0,0.04,0,fw); bx(g,w,0.04,d,0,H-0.02,0,fw); bx(g,w-2*t,H-0.12,0.012,0,H/2,0,fw);
   for(let r=0;r<rows;r++){const y=0.1+r*pitchY; for(const zz of [-d/2+0.05,-0.06,0.06,d/2-0.05]) bx(g,w-2*t,0.008,0.014,0,y,zz,fw);}
   const prof=[[0,0],[0.036,0],[0.037,0.004],[0.037,0.2],[0.031,0.226],[0.0145,0.252],[0.0145,0.3],[0,0.3]].map(p=>new THREE.Vector2(p[0],p[1]));
   const bg=new THREE.LatheGeometry(prof,20); bg.rotateX(Math.PI/2);   // eje de la botella a lo largo de +z
   const fg2=new THREE.CylinderGeometry(0.0155,0.0155,0.05,14); fg2.rotateX(Math.PI/2);
   const n=rows*cols*2, glass=new THREE.InstancedMesh(bg,new THREE.MeshPhysicalMaterial({color:'#ffffff',roughness:0.12,clearcoat:1,envMapIntensity:1.2}),n), foil=new THREE.InstancedMesh(fg2,new THREE.MeshStandardMaterial({color:'#ffffff',metalness:0.6,roughness:0.35}),n);
   const GC=['#1d3a22','#2b0c12','#3e2410','#16261a','#3a0f18'].map(c=>new THREE.Color(c)), FC=['#a8862e','#8c1a1f','#1c1c1c','#b9bcc0','#5a1228'].map(c=>new THREE.Color(c));
   const m4=new THREE.Matrix4(), v=new THREE.Vector3(), one=new THREE.Vector3(1,1,1), id=new THREE.Quaternion(), flip=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI); let k=0;
   for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) for(const side of [1,-1]){const x=-w/2+t+(c+0.5)*px, y=0.1+r*pitchY+0.042, z0=side*0.012, q=side>0?id:flip;
     v.set(x,y,z0); m4.compose(v,q,one); glass.setMatrixAt(k,m4); glass.setColorAt(k,GC[Math.floor(rnd()*GC.length)]);
     v.set(x,y,z0+side*0.275); m4.compose(v,q,one); foil.setMatrixAt(k,m4); foil.setColorAt(k,FC[Math.floor(rnd()*FC.length)]); k++;}
   glass.castShadow=true; g.add(glass); g.add(foil);
   const led=new THREE.MeshStandardMaterial({color:'#fff3df',emissive:WARM,emissiveIntensity:2.6});
   for(const sx of [-1,1]) for(const sz of [-1,1]) bx(g,0.006,H-0.16,0.012,sx*(w/2-t-0.004),H/2,sz*(d/2-0.015),led);
   for(const sz of [-1,1]){const pl=new THREE.PointLight(WARM,1.6,1.8,2); pl.position.set(0,1.4,sz*(d/2+0.12)); g.add(pl);}},
 encimera(g,w,d){cabinet(g,w,0.76,d-0.04,0.1,kitM); bx(g,w,0.1,d-0.1,0,0.05,-0.04,zocM); rb(g,w,0.04,d,0,0.88,0,encimM,0.006,2);},
 baldas(g,w,d){const m=woodM('#b58d62'); for(const y of [1.5,1.9]){rb(g,w,0.035,0.28,0,y,-d/2+0.14,m,0.006,2); for(const x of [-w/2+0.15,w/2-0.15]) bx(g,0.015,0.1,0.2,x,y-0.06,-d/2+0.1,blackM);
   let x=-w/2+0.15; while(x<w/2-0.2){const t=rnd(); if(t<0.4){cyl(g,0.045,0.045,0.14,x,y+0.088,-d/2+0.14,glassClear); cyl(g,0.047,0.047,0.02,x,y+0.17,-d/2+0.14,woodM('#8a6446'));}
     else if(t<0.7){cyl(g,0.09,0.06,0.05,x,y+0.043,-d/2+0.14,ceramM);} else rb(g,0.18,0.24,0.2,x,y+0.14,-d/2+0.14,mat(['#d9d2c3','#a65e3e','#3e5a6e'][Math.floor(rnd()*3)],{roughness:0.8}),0.01,1); x+=0.22+rnd()*0.15;}}},
 fregadero(g,w,d){   // fregadero multifunción de acero negro nano con plataforma superior: cascada, grifo extraíble, lavavasos, dispensador, pantalla, mando y grifo de agua filtrada
   const D2=(d-0.04)/2;
   // mueble hueco por arriba para alojar la cubeta (mismo frente que el resto de la cocina)
   rb(g,w,0.56,d-0.04,0,0.38,0,kitM,0.008,2); bx(g,w,0.1,d-0.1,0,0.05,-0.04,zocM);
   bx(g,w,0.2,0.018,0,0.76,D2-0.009,kitM); bx(g,w,0.2,0.018,0,0.76,-D2+0.009,kitM); for(const sx of [-1,1]) bx(g,0.018,0.2,d-0.04,sx*(w/2-0.009),0.76,0,kitM);
   bx(g,0.12,0.012,0.02,0,0.8,D2+0.012,steelM);
   // encimera con el hueco de 74 × 50 cm
   const X1=0.37, ZB=-0.25, ZF=0.25;
   bx(g,w,0.04,d/2+ZB,0,0.88,(-d/2+ZB)/2,encimM); bx(g,w,0.04,d/2-ZF,0,0.88,(d/2+ZF)/2,encimM);
   for(const sx of [-1,1]) bx(g,w/2-X1,0.04,ZF-ZB,sx*(w/2+X1)/2,0.88,(ZB+ZF)/2,encimM);
   const nano=new THREE.MeshStandardMaterial({color:'#2b2d31',metalness:0.75,roughness:0.36,envMapIntensity:0.9});
   const gun=new THREE.MeshStandardMaterial({color:'#5d6166',metalness:0.9,roughness:0.28,envMapIntensity:1.1});
   const led=new THREE.MeshStandardMaterial({color:'#6a5cff',emissive:'#4a3bff',emissiveIntensity:2.2});
   // reborde superior
   bx(g,0.76,0.006,0.016,0,0.903,ZB-0.004,nano); bx(g,0.76,0.006,0.016,0,0.903,ZF+0.004,nano);
   for(const sx of [-1,1]) bx(g,0.016,0.006,ZF-ZB+0.024,sx*(X1+0.004),0.903,(ZB+ZF)/2,nano);
   // plataforma trasera de 9 cm con tapa de vidrio negro y línea de luz azul
   const PZ0=ZB+0.005, PZ1=ZB+0.095, pz=(PZ0+PZ1)/2;
   bx(g,0.73,0.055,0.09,0,0.8875,pz,nano); bx(g,0.72,0.004,0.086,0,0.917,pz,glossBlack); bx(g,0.72,0.004,0.004,0,0.9175,PZ1-0.006,led);
   // cubeta de 72 × 38 × 22 cm
   const BZ0=PZ1, BZ1=ZF-0.005, bz=(BZ0+BZ1)/2, bl=BZ1-BZ0;
   bx(g,0.72,0.01,bl,0,0.675,bz,nano); for(const sx of [-1,1]) bx(g,0.01,0.225,bl,sx*0.36,0.7875,bz,nano);
   bx(g,0.73,0.225,0.01,0,0.7875,BZ1,nano); bx(g,0.73,0.19,0.01,0,0.77,BZ0,nano);
   for(const z of [BZ0+0.008,BZ1-0.008]) bx(g,0.7,0.006,0.014,0,0.857,z,gun);   // escalones laterales para la tabla y las bandejas
   {const rg=new THREE.Mesh(new THREE.TorusGeometry(0.055,0.008,8,28),gun); rg.rotation.x=Math.PI/2; rg.position.set(-0.08,0.683,bz+0.07); g.add(rg); cyl(g,0.05,0.05,0.004,-0.08,0.682,bz+0.07,blackM,24);}
   // tabla de corte apoyada en los escalones
   rb(g,0.34,0.02,bl-0.004,-0.17,0.87,bz,woodM('#9b4b2c'),0.008,2); cyl(g,0.018,0.018,0.022,-0.31,0.87,BZ1-0.04,blackM,16);
   // salida en cascada bajo el borde de la plataforma y botonera
   bx(g,0.2,0.022,0.02,-0.11,0.875,PZ1+0.006,gun); bx(g,0.18,0.004,0.004,-0.11,0.865,PZ1+0.016,blackM);
   for(const x of [-0.13,-0.095,-0.06]) bx(g,0.03,0.008,0.024,x,0.923,PZ1-0.02,gun);
   // lavavasos con vaso boca abajo y dispensador de jabón
   bx(g,0.07,0.006,0.07,-0.315,0.922,pz,mat('#8a8e93',{roughness:0.5})); cyl(g,0.034,0.03,0.12,-0.315,0.985,pz,glassClear,24);
   cyl(g,0.018,0.018,0.03,-0.245,0.934,pz,steelM,16); {const sp=new THREE.Mesh(new THREE.TorusGeometry(0.03,0.005,6,12,Math.PI/2),steelM); sp.rotation.y=Math.PI/2; sp.position.set(-0.245,0.95,pz+0.03); g.add(sp);}
   // grifo extraíble de cuello de cisne en gris grafito
   const TX=0.04, TZ=pz-0.01, TH=1.27, TR=0.12;
   cyl(g,0.026,0.026,0.03,TX,0.934,TZ,gun,24); cyl(g,0.017,0.017,TH-0.949,TX,(TH+0.949)/2,TZ,gun,20);
   {const a=new THREE.Mesh(new THREE.TorusGeometry(TR,0.017,12,32,Math.PI),gun); a.rotation.y=Math.PI/2; a.position.set(TX,TH,TZ+TR); g.add(a);}
   cyl(g,0.021,0.019,0.13,TX,TH-0.065,TZ+2*TR,gun,20); cyl(g,0.01,0.01,0.004,TX,TH-0.132,TZ+2*TR,blackM,16);
   for(const y of [TH-0.03,TH-0.055]) bx(g,0.012,0.012,0.01,TX,y,TZ+2*TR+0.019,blackM);
   cyl(g,0.008,0.008,0.07,TX+0.04,1.0,TZ,gun,10).rotation.z=Math.PI/2;
   // pantalla de temperatura y hora
   {const cv=document.createElement('canvas'); cv.width=128; cv.height=32; const c=cv.getContext('2d'); c.fillStyle='#000'; c.fillRect(0,0,128,32); c.fillStyle='#dfe6ff'; c.font='bold 22px monospace'; c.textAlign='center'; c.fillText('20:00 ℃',64,24);
    const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; const pl=new THREE.Mesh(new THREE.PlaneGeometry(0.08,0.02),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));
    pl.rotation.x=-Math.PI/2; pl.position.set(0.15,0.9195,pz+0.01); g.add(pl);}
   // mando moleteado y grifo fino de agua filtrada
   cyl(g,0.026,0.026,0.04,0.235,0.939,pz,gun,32); cyl(g,0.02,0.02,0.003,0.235,0.96,pz,blackM,24);
   const FX=0.315, FH=1.17, FR=0.06; cyl(g,0.012,0.012,0.02,FX,0.929,pz,steelM,16); cyl(g,0.006,0.006,FH-0.939,FX,(FH+0.939)/2,pz,steelM,10);
   {const a=new THREE.Mesh(new THREE.TorusGeometry(FR,0.006,8,24,Math.PI),steelM); a.rotation.y=Math.PI/2; a.position.set(FX,FH,pz+FR); g.add(a);} cyl(g,0.007,0.006,0.035,FX,FH-0.0175,pz+2*FR,steelM,10);},
 cocina(g,w,d){MODELS.encimera(g,w,d); rb(g,w*0.85,0.008,d*0.8,0,0.904,0,glossBlack,0.003,1);
   for(const [a,b,r] of [[-1,-1,0.09],[1,-1,0.07],[-1,1,0.07],[1,1,0.1]]){const t=new THREE.Mesh(new THREE.TorusGeometry(r,0.004,6,28),mat('#555a60')); t.rotation.x=Math.PI/2; t.position.set(a*w*0.21,0.91,b*d*0.18); g.add(t);}
   // campana piramidal de pared: banda perimetral recta, faldón de cuatro aguas y chimenea cuadrada hasta el techo, en acero inoxidable cepillado
   const cu=new THREE.MeshPhysicalMaterial({color:'#c6cace',metalness:1,roughness:0.34,clearcoat:0.25,clearcoatRoughness:0.3,envMapIntensity:1.3,side:THREE.DoubleSide}), dkk=mat('#3a3330',{roughness:0.5});
   const zb=-d/2, W=Math.max(w,0.60)+0.38, D=0.50, y0=1.545, y1=1.595, y2=1.90, cw=0.24, cd=0.22, zc=zb+cd/2;
   rb(g,W,y1-y0,D,0,(y0+y1)/2,zb+D/2,cu,0.004,2);
   {const B=[[-W/2,y1,zb],[W/2,y1,zb],[W/2,y1,zb+D],[-W/2,y1,zb+D]], T=[[-cw/2,y2,zb],[cw/2,y2,zb],[cw/2,y2,zb+cd],[-cw/2,y2,zb+cd]], v=[]; for(let i=0;i<4;i++){const j=(i+1)%4; v.push(...B[i],...T[i],...T[j],...B[i],...T[j],...B[j]);} const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); ge.computeVertexNormals(); const c2=cu.clone(); c2.metalness=0.55; c2.roughness=0.42; c2.color.set('#c9d2d0'); c2.metalness=0.3; c2.clearcoat=0.08; c2.envMapIntensity=0.55; const m=new THREE.Mesh(ge,c2); m.castShadow=true; m.receiveShadow=true; g.add(m);}
   {const c3=cu.clone(); c3.color.set('#a3b4c4'); c3.metalness=0.25; c3.roughness=0.7; c3.clearcoat=0; c3.envMapIntensity=0.7; rb(g,cw,KFT-y2+0.01,cd,0,(KFT+y2)/2,zc,c3,0.003,2);}   // embellecedor del tubo, de acero inoxidable cepillado bx(g,cw+0.004,0.003,cd+0.004,0,2.36,zc,mat('#8b8f92',{metalness:1,roughness:0.4}));
   for(const x of [-W/4+0.008,W/4-0.008]){bx(g,W/2-0.05,0.006,D-0.12,x,y0-0.001,zb+D/2-0.01,mat('#8b8f92',{metalness:0.8,roughness:0.4})); for(let i=0;i<14;i++) bx(g,0.003,0.004,D-0.14,x-(W/2-0.07)/2+i*(W/2-0.07)/13,y0-0.005,zb+D/2-0.01,dkk);}
   for(const x of [-W*0.3,W*0.3]) bx(g,0.09,0.005,0.03,x,y0-0.003,zb+D-0.03,new THREE.MeshStandardMaterial({color:'#fff3df',emissive:WARM,emissiveIntensity:2.4}));
   for(let b=0;b<5;b++) cyl(g,0.007,0.007,0.006,-0.05+b*0.025,(y0+y1)/2,zb+D+0.002,dkk,14).rotation.x=Math.PI/2;},
 isla(g,w,d){cabinet(g,w-0.12,0.78,d-0.3,0.08,kitM,0.55); bx(g,w-0.16,0.08,d-0.34,0,0.04,-0.0,blackM); rb(g,w,0.05,d,0,0.885,0,stoneM,0.008,2);
   const p=new THREE.Mesh(new THREE.SphereGeometry(0.12,20,12,0,Math.PI*2,0,Math.PI/2),glossBlack); p.position.set(-w*0.25,2.1,0); g.add(p); const p2=p.clone(); p2.position.x=w*0.25; g.add(p2);
   for(const x of [-w*0.25,w*0.25]) cyl(g,0.004,0.004,0.6,x,2.4,0,blackM,6);
   // cafetera de cápsulas compacta en rojo brillante, con cabezal y palanca negros y vaso de cristal (genérica, sin marca)
   {const c=new THREE.Group(); c.position.set(-w*0.5+0.3,0.91,-0.06); g.add(c);
    const red=new THREE.MeshPhysicalMaterial({color:'#c4161c',roughness:0.22,clearcoat:1,clearcoatRoughness:0.08,envMapIntensity:1.1}), blk=mat('#18191b',{roughness:0.45}), ww=0.12;
    rb(c,ww,0.2,0.27,0,0.115,-0.02,red,0.03,4);                                  // cuerpo
    rb(c,ww-0.006,0.05,0.12,0,0.245,0.035,red,0.025,4);                          // lomo superior
    rb(c,ww-0.01,0.09,0.07,0,0.2,0.13,blk,0.03,4);                               // cabezal
    const sp=cyl(c,0.018,0.012,0.04,0,0.145,0.155,blk,16);                       // salida de café
    const lever=new THREE.Mesh(new THREE.TorusGeometry(0.075,0.006,8,24,Math.PI),blk); lever.rotation.y=Math.PI/2; lever.rotation.z=-0.25; lever.position.set(0,0.2,0.07); c.add(lever);
    for(const sx of [-1,1]) cyl(c,0.008,0.008,0.006,sx*(ww/2+0.002),0.2,0.07,blk,12).rotation.z=Math.PI/2;
    rb(c,ww-0.005,0.012,0.11,0,0.006,0.12,blk,0.004,2); rb(c,ww-0.012,0.01,0.09,0,0.03,0.125,mat('#2b2c2f',{roughness:0.5}),0.004,1);   // base y rejilla
    for(let i=0;i<6;i++) bx(c,0.004,0.06,0.004,-0.04+i*0.016,0.065,0.093,blk);  // frente rejado
    rb(c,ww-0.01,0.17,0.06,0,0.12,-0.175,new THREE.MeshPhysicalMaterial({color:'#e9f0f2',transparent:true,opacity:0.35,roughness:0.05,depthWrite:false}),0.01,2);   // depósito de agua
    for(const x of [-0.016,0.016]) cyl(c,0.007,0.007,0.004,x,0.272,0.06,mat('#1f8a3a',{roughness:0.3}),12);   // botones
    const cupG=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[0.026,0],[0.028,0.004],[0.03,0.065],[0.028,0.065],[0.026,0.006],[0,0.006]].map(p=>new THREE.Vector2(p[0],p[1])),24),new THREE.MeshPhysicalMaterial({color:'#eef6f8',transparent:true,opacity:0.3,roughness:0.03,depthWrite:false,side:THREE.DoubleSide}));
    cupG.position.set(0,0.036,0.13); c.add(cupG);
    cyl(c,0.026,0.026,0.04,0,0.058,0.13,mat('#3a1f12',{roughness:0.3}),20); cyl(c,0.0265,0.0265,0.006,0,0.081,0.13,mat('#c9925a',{roughness:0.6}),20);   // café con crema
    const hd=new THREE.Mesh(new THREE.TorusGeometry(0.014,0.004,6,12,Math.PI),new THREE.MeshPhysicalMaterial({color:'#eef6f8',transparent:true,opacity:0.4,roughness:0.03})); hd.rotation.z=-Math.PI/2; hd.position.set(0.032,0.07,0.13); c.add(hd);}},
 frigo(g,w,d){rb(g,w-0.02,2.14,d,0,1.075,0,steelM,0.02,3); bx(g,w*0.95,0.006,0.006,0,1.25,d/2+0.001,'#666'); for(const [y,hh] of [[0.65,0.5],[1.6,0.6]]) cyl(g,0.012,0.012,hh,w/2-0.08,y,d/2+0.03,chromeM,10);
   bx(g,0.14,0.22,0.01,-w/2+0.15,1.5,d/2+0.001,'#2a2f35');},
 micro(g,w,d){rb(g,w,0.29,d,0,1.05,0,'#2b2e31',0.015,2); bx(g,w*0.62,0.19,0.005,-w*0.1,1.05,d/2+0.001,glossBlack);},
 lavaseca(g,w,d){for(const y of [0.43,1.29]){rb(g,w-0.02,0.84,d-0.02,0,y,0,lacqM('#f6f6f4'),0.02,3);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(0.17,0.02,10,28),chromeM); ring.position.set(0,y-0.03,d/2-0.005); g.add(ring);
   const gl=cyl(g,0.155,0.155,0.02,0,y-0.03,d/2-0.01,glossBlack,28); gl.rotation.x=Math.PI/2; bx(g,w*0.8,0.08,0.01,0,y+0.33,d/2-0.004,'#d7d9db');}},
 pila(g,w,d){rb(g,w,0.85,d,0,0.425,0,lacqM('#f6f6f4'),0.01,2); bx(g,w*0.75,0.015,d*0.68,0,0.855,0.02,steelM); cyl(g,0.012,0.012,0.25,0,0.98,-d/2+0.06,chromeM,10);},
 caldera(g,w,d){rb(g,w*0.8,0.72,d*0.6,0,1.6,-d*0.2,lacqM('#f8f8f6'),0.03,3); bx(g,w*0.3,0.06,0.01,0,1.35,d*0.1+0.005,'#333'); MODELS.pila(g,w,d);},
 inodoro(g,w,d){rb(g,Math.min(w,0.38),0.38,0.17,0,0.62,-d/2+0.09,ceramM,0.03,3);
   lathe(g,[[0.0,0],[0.13,0],[0.15,0.15],[0.19,0.34],[0.2,0.4],[0.0,0.4]],0,0,-d/2+0.42,ceramM,1,1.3);
   const lid=cyl(g,0.2,0.2,0.025,0,0.415,-d/2+0.42,ceramM,28); lid.scale.z=1.3;},
 bidet(g,w,d){lathe(g,[[0.0,0],[0.12,0],[0.14,0.14],[0.18,0.36],[0.19,0.4],[0.0,0.4]],0,0,0,ceramM,1,1.25); cyl(g,0.012,0.012,0.08,0,0.44,-d/2+0.08,chromeM,10);},
 lavabo(g,w,d){const m=woodM('#7d5a3e'); rb(g,w,0.5,d,0,0.55,0,m,0.01,2); bx(g,w*0.96,0.004,0.004,0,0.55,d/2+0.001,'#4d3826');
   rb(g,w,0.05,d,0,0.825,0,ceramM,0.012,2); const bs=cyl(g,Math.min(w,d)*0.3,Math.min(w,d)*0.26,0.02,0,0.845,0.02,mat('#d9dfe3',{roughness:0.2}),28); bs.scale.z=0.75;
   cyl(g,0.018,0.02,0.05,0,0.875,-d/2+0.06,chromeM,12); bx(g,0.02,0.02,0.11,0,0.9,-d/2+0.1,chromeM);
   // espejo con retroiluminación LED cálida: halo detrás del espejo y luz frontal suave
   bx(g,w*0.9+0.03,0.78,0.01,0,1.55,-d/2+0.006,new THREE.MeshStandardMaterial({color:'#fff1da',emissive:WARM,emissiveIntensity:3}));
   rb(g,w*0.9,0.75,0.02,0,1.55,-d/2+0.025,mirrorM,0.01,2);
   },
 ducha(g,w,d){rb(g,w-0.02,0.04,d-0.02,0,0.02,0,lacqM('#eceeef'),0.01,2); bx(g,0.15,0.006,0.15,0,0.042,0,steelM);
   cyl(g,0.012,0.012,1.4,0,1.35,-d/2+0.03,chromeM,10); const h=cyl(g,0.13,0.13,0.012,0,2.05,-d/2+0.2,chromeM,28); bx(g,0.015,0.015,0.18,0,2.05,-d/2+0.11,chromeM);
   bx(g,0.06,0.1,0.04,0,1.1,-d/2+0.02,chromeM);
   bx(g,0.01,1.95,d*0.6,w/2-0.02,1.0,d*0.18,glassClear); bx(g,0.02,0.02,d*0.6,w/2-0.02,1.98,d*0.18,chromeM);},
 mesa(g,w,d,h=0.75){const m=woodM('#b58d62'); rb(g,w,0.045,d,0,h-0.0225,0,m,0.01,2); legs(g,w,d,h-0.045,0.08,woodM('#8a6446'),0.028,0.018); bx(g,w-0.2,0.06,d-0.2,0,h-0.075,0,woodM('#8a6446'));},
 mesaext(g,w,d){const m=woodM('#9a7350',0.7); for(let i=0;i<6;i++) rb(g,w,0.03,d/6-0.012,0,0.735,-d/2+(i+0.5)*d/6,m,0.006,1); legs(g,w,d,0.72,0.06,mat('#3b3d40',{metalness:0.6,roughness:0.4}),0.02,0.02);},
 escritorio(g,w,d){MODELS.mesa(g,w,d); rb(g,0.55,0.33,0.02,0,1.02,-d/2+0.12,glossBlack,0.008,2); cyl(g,0.012,0.012,0.18,0,0.84,-d/2+0.14,steelM,8); bx(g,0.18,0.01,0.14,0,0.755,-d/2+0.14,steelM);
   rb(g,0.42,0.015,0.14,0,0.76,0.05,mat('#d6d8da',{metalness:0.5,roughness:0.4}),0.004,1); lamp(g,w/2-0.15,0.75,-d/2+0.12);},
 mesabaja(g,w,d){rb(g,w,0.03,d,0,0.42,0,glassClear,0.01,2); rb(g,w*0.9,0.03,d*0.9,0,0.12,0,woodM('#8a6446'),0.01,2); legs(g,w,d,0.42,0.06,blackM,0.015,0.015);
   rb(g,0.25,0.04,0.18,w*0.15,0.455,0.05,mat('#a3472e',{roughness:0.8}),0.005,1); cyl(g,0.06,0.04,0.1,-w*0.2,0.485,0,ceramM);},
 mesaredonda(g,w,d){const r=Math.min(w,d)/2; cyl(g,r,r,0.035,0,0.72,0,woodM('#b58d62'),32); cyl(g,0.03,0.03,0.68,0,0.36,0,blackM,12); cyl(g,0.22,0.24,0.03,0,0.015,0,blackM,24);},
 silla(g,w,d){const s=Math.min(w,d,0.46), m=woodM('#8a6446'); rb(g,s,0.04,s,0,0.45,0,m,0.012,2); rb(g,s*0.9,0.04,s*0.82,0,0.485,0.01,fabM('#d8cfbf'),0.015,2);
   legs(g,s,s,0.43,0.035,m,0.017,0.013); for(const sx of [-1,1]) cyl(g,0.015,0.015,0.42,sx*(s/2-0.035),0.68,-s/2+0.035,m,10);
   const bk=rb(g,s*0.9,0.16,0.025,0,0.8,-s/2+0.03,m,0.01,2); bk.rotation.x=-0.08;},
 taburete(g,w,d){const s=cyl(g,0.18,0.17,0.06,0,0.68,0,fabM('#5b4636',0.6),24);
   for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4; const l=cyl(g,0.012,0.012,0.68,Math.cos(a)*0.13,0.33,Math.sin(a)*0.13,blackM,8); l.rotation.set(Math.sin(a)*0.18,0,-Math.cos(a)*0.18);}
   const ring=new THREE.Mesh(new THREE.TorusGeometry(0.14,0.008,6,24),blackM); ring.rotation.x=Math.PI/2; ring.position.y=0.25; g.add(ring);},
 sofa(g,w,d){const f=fabM('#7f8c9a'), fl=fabM('#94a0ad');
   rb(g,w,0.22,d,0,0.24,0,f,0.04,3); for(const sx of [-1,1])for(const sz of [-1,1]) cyl(g,0.025,0.02,0.13,sx*(w/2-0.08),0.065,sz*(d/2-0.08),woodM('#5a3e2a'),10);
   for(const sx of [-1,1]) rb(g,0.18,0.34,d,sx*(w/2-0.09),0.47,0,f,0.07,4);
   const n=Math.max(1,Math.round((w-0.36)/0.7)), cw=(w-0.36)/n;
   for(let i=0;i<n;i++){const x=-w/2+0.18+cw*(i+0.5); rb(g,cw-0.015,0.16,d-0.24,x,0.43,0.1,fl,0.06,4); const b=rb(g,cw-0.015,0.46,0.2,x,0.66,-d/2+0.16,fl,0.08,4); b.rotation.x=-0.13;}
   for(const sx of [-1,1]){const p=rb(g,0.42,0.38,0.12,sx*(w/2-0.42),0.68,-d/2+0.32,fabM('#c9a46b'),0.06,4); p.rotation.set(-0.25,sx*0.25,0);}},
 sillon(g,w,d){const f=fabM('#8a6f5a',0.8); rb(g,w,0.22,d,0,0.24,0,f,0.05,3); rb(g,w-0.26,0.15,d-0.22,0,0.42,0.08,f,0.06,4);
   const b=rb(g,w,0.5,0.18,0,0.62,-d/2+0.09,f,0.07,4); b.rotation.x=-0.12; for(const sx of [-1,1]) rb(g,0.13,0.3,d,sx*(w/2-0.065),0.45,0,f,0.06,4);
   for(const sx of [-1,1])for(const sz of [-1,1]) cyl(g,0.02,0.015,0.13,sx*(w/2-0.07),0.065,sz*(d/2-0.07),woodM('#5a3e2a'),10);},
 cama(g,w,d){const wd=woodM('#8a6446'); rb(g,w,0.25,d,0,0.2,0,wd,0.02,2); rb(g,w-0.04,0.22,d-0.06,0,0.43,0.02,mat('#f4f3ef',{roughness:0.9}),0.06,4);
   rb(g,w+0.02,0.06,d*0.62,0,0.555,d*0.18,fabM('#9fb1c4'),0.03,3); rb(g,w+0.03,0.05,0.35,0,0.585,d*0.47-0.17,fabM('#5d6f86'),0.025,3);
   const n=w>1.2?2:1; for(let i=0;i<n;i++){const p=rb(g,w/n-0.14,0.13,0.36,n==1?0:(i-0.5)*w/2,0.6,-d/2+0.28,fabM('#fbfaf6'),0.06,4); p.rotation.x=-0.25;}
   rb(g,w+0.06,1.05,0.1,0,0.53,-d/2-0.02,fabM('#b9a993'),0.04,3);},
 mesilla(g,w,d){const m=woodM('#b58d62'); rb(g,w,0.5,d,0,0.27,0,m,0.01,2); bx(g,w*0.92,0.004,0.004,0,0.32,d/2+0.001,'#6d4f36'); bx(g,0.1,0.012,0.02,0,0.42,d/2+0.01,steelM);
   legs(g,w,d,0.03,0.04,blackM,0.012,0.012); lamp(g,0,0.52,-0.03);},
 vitrina(g,w,d){const m=lacqM('#f6f5f1'), seam='#c9c6bf', n=Math.max(2,Math.round(w/0.6)), dw=w/n, gl=new THREE.MeshPhysicalMaterial({color:'#e6f1f5',transparent:true,opacity:0.22,roughness:0.02,envMapIntensity:1.2,depthWrite:false,side:THREE.DoubleSide});
   // cuerpo bajo con puertas ciegas
   rb(g,w,0.8,d,0,0.5,0,m,0.008,2); bx(g,w-0.02,0.1,d-0.06,0,0.05,-0.03,blackM); rb(g,w+0.02,0.03,d+0.02,0,0.915,0,m,0.006,2);
   for(let i=1;i<n;i++) bx(g,0.004,0.76,0.004,-w/2+i*dw,0.5,d/2+0.001,seam);
   for(let i=0;i<n;i++) cyl(g,0.012,0.012,0.02,-w/2+(i+0.5)*dw+(i%2?-1:1)*(dw/2-0.06),0.8,d/2+0.012,chromeM,12).rotation.x=Math.PI/2;
   // cuerpo alto acristalado: laterales, fondo, techo y baldas de vidrio
   const ud=d*0.8, uz=-d/2+ud/2, y0=0.93, y1=2.08;
   bx(g,w,y1-y0,0.02,0,(y0+y1)/2,-d/2+0.01,m); for(const sx of [-1,1]) bx(g,0.025,y1-y0,ud,sx*(w/2-0.0125),(y0+y1)/2,uz,m); rb(g,w+0.02,0.04,ud+0.03,0,y1+0.02,uz,m,0.006,2);
   const shelves=[y0,1.31,1.69]; for(const y of shelves.slice(1)) bx(g,w-0.05,0.01,ud-0.04,0,y,uz-0.01,gl);
   // puertas con palillería
   const fz=uz+ud/2-0.012, fr=0.035, pb=0.014;
   for(let i=0;i<n;i++){const xc=-w/2+(i+0.5)*dw, a=-dw/2+0.004, b=dw/2-0.004, hh=y1-y0-0.01, yc=(y0+y1)/2;
     bx(g,b-a,fr,0.022,xc,y0+0.005+fr/2,fz,m); bx(g,b-a,fr,0.022,xc,y1-0.005-fr/2,fz,m); bx(g,fr,hh,0.022,xc+a+fr/2,yc,fz,m); bx(g,fr,hh,0.022,xc+b-fr/2,yc,fz,m);
     bx(g,b-a-2*fr,hh-2*fr,0.006,xc,yc,fz,gl);
     bx(g,pb,hh-2*fr,0.016,xc,yc,fz+0.002,m); for(let r=1;r<4;r++) bx(g,b-a-2*fr,pb,0.016,xc,y0+0.005+fr+(hh-2*fr)*r/4,fz+0.002,m);
     cyl(g,0.01,0.01,0.018,xc+(i%2?-1:1)*(dw/2-0.05),1.3,fz+0.02,chromeM,12).rotation.x=Math.PI/2;}
   // contenido: vasos abajo, tazas con plato en medio y copas arriba
   const cup=new THREE.MeshPhysicalMaterial({color:'#f4f2ec',roughness:0.18,clearcoat:0.7,envMapIntensity:0.7}), cup2=new THREE.MeshPhysicalMaterial({color:'#8fa3b4',roughness:0.2,clearcoat:0.7}), glassW=new THREE.MeshPhysicalMaterial({color:'#e8f3f6',transparent:true,opacity:0.35,roughness:0.02,envMapIntensity:1.4,depthWrite:false,side:THREE.DoubleSide});
   const rowsZ=[uz-ud*0.22,uz+ud*0.12];
   const tumbler=(x,y,z,r,h)=>{const me=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[r*0.95,0],[r*0.95,0.008],[r,h]].map(p=>new THREE.Vector2(p[0],p[1])),20),glassW); me.position.set(x,y,z); g.add(me);};
   const goblet=(x,y,z,s)=>{const me=new THREE.Mesh(new THREE.LatheGeometry([[0,0],[0.035*s,0],[0.035*s,0.004],[0.005,0.012],[0.004,0.09*s],[0.026*s,0.105*s],[0.04*s,0.15*s],[0.037*s,0.2*s]].map(p=>new THREE.Vector2(p[0],p[1])),24),glassW); me.position.set(x,y,z); g.add(me);};
   const mug=(x,y,z,mm)=>{lathe(g,[[0,0],[0.038,0],[0.04,0.006],[0.042,0.085],[0.04,0.085],[0.036,0.01],[0,0.01]],x,y+0.01,z,mm); lathe(g,[[0,0],[0.07,0],[0.075,0.01],[0,0.008]],x,y,z,mm);
     const hd=new THREE.Mesh(new THREE.TorusGeometry(0.025,0.006,8,14,Math.PI),mm); hd.rotation.z=-Math.PI/2; hd.position.set(x+0.042,y+0.055,z); g.add(hd);};
   for(let x=-w/2+0.09;x<w/2-0.07;x+=0.11){const k=Math.floor((x+w/2)/0.11)%3; tumbler(x,y0+0.012,rowsZ[0],0.035,k===0?0.14:0.11); tumbler(x+0.03,y0+0.012,rowsZ[1],k===2?0.04:0.033,k===1?0.15:0.09);}
   for(let x=-w/2+0.12;x<w/2-0.1;x+=0.17){const j=Math.round((x+w/2)/0.17); mug(x,shelves[1]+0.006,rowsZ[0],j%3===0?cup2:cup); mug(x+0.05,shelves[1]+0.006,rowsZ[1],cup);}
   for(let x=-w/2+0.09;x<w/2-0.07;x+=0.105){const j=Math.round((x+w/2)/0.105); goblet(x,shelves[2]+0.006,rowsZ[0],j%2?1.12:1); goblet(x+0.045,shelves[2]+0.006,rowsZ[1],j%3===0?0.85:1.05);}},
 libreria(g,w,d){const m=lacqM('#f6f5f1'), n=Math.max(1,Math.round(w/0.8));   // blanca, con luz cálida detrás de los libros en cada estante
   bx(g,w,2.2,0.02,0,1.1,-d/2+0.01,new THREE.MeshStandardMaterial({color:'#f6f1e6',emissive:WARM,emissiveIntensity:0.18,roughness:0.9}));
   for(let i=0;i<=n;i++) rb(g,0.03,2.2,d,-w/2+i*w/n+(i==0?0.015:i==n?-0.015:0),1.1,0,m,0.004,1);
   for(let j=0;j<6;j++) rb(g,w,0.03,d,0,0.03+j*0.43,0,m,0.004,1);
   const led=new THREE.MeshStandardMaterial({color:'#fff3df',emissive:WARM,emissiveIntensity:2.6});
   for(let j=0;j<5;j++){bx(g,w-0.06,0.012,0.012,0,0.43*(j+1)-0.01,-d/2+0.03,led);
     for(let i=0;i<n;i++){const gg=new THREE.Group(); gg.position.set(-w/2+(i+0.5)*w/n,0,0.035); g.add(gg); books(gg,w/n-0.04,0.045+j*0.43,0.02,d-0.09);}}
   const pl=new THREE.PointLight(WARM,1.4,2.6,2); pl.position.set(0,1.2,d/2+0.15); g.add(pl);},
 piano(g,w,d){const PW=new THREE.MeshPhysicalMaterial({color:'#f6f5f1',roughness:0.12,clearcoat:1,clearcoatRoughness:0.04,envMapIntensity:1}); rb(g,w,1.25,d*0.55,0,0.625,-d*0.22,PW,0.015,2); rb(g,w*0.96,0.07,d*0.4,0,0.7,d*0.2,PW,0.01,2);
   const keys=new THREE.Group(); keys.position.set(0,0.745,d*0.2); g.add(keys); const kw=(w*0.88)/52;
   for(let i=0;i<52;i++) bx(keys,kw*0.92,0.02,d*0.3,-w*0.44+(i+0.5)*kw,0,0.02,'#f7f6f1');
   for(let i=0;i<52;i++){if([0,3].includes(i%7))continue; bx(keys,kw*0.55,0.03,d*0.18,-w*0.44+i*kw,0.012,-0.03,'#111');}
   for(const sx of [-1,1]) rb(g,0.05,0.7,0.06,sx*(w/2-0.04),0.35,d*0.32,PW,0.01,2);
   rb(g,w*0.5,0.46,0.34,0,0.23,d*0.055+0.18,PW,0.02,2); for(const x of [-0.1,0.1]) cyl(g,0.012,0.012,0.06,x,0.08,-d*0.05,chromeM,8).rotation.x=Math.PI/2;},
 tv(g,w,d){/* solo la tele, colgada en la pared; sin mueble bajo */ /* 65 pulgadas: panel visible de 1,439 × 0,809 m */ rb(g,1.45,0.83,0.03,0,1.33,-d/2+0.05,glossBlack,0.008,2); bx(g,1.439,0.809,0.002,0,1.333,-d/2+0.066,tvMat());},
 estufa(g,w,d){ // estufa de leña de acero con puerta acristalada y fuego, sobre base de piedra
   const st=mat('#1e1f21',{metalness:0.55,roughness:0.5}); rb(g,0.8,0.05,0.62,0,0.025,-d/2+0.31,TM.stone,0.01,2);
   for(const sx of [-1,1])for(const sz of [-1,1]) cyl(g,0.015,0.015,0.14,sx*0.2,0.12,-d/2+0.25+sz*0.17,st,8);
   rb(g,0.5,0.66,0.44,0,0.52,-d/2+0.26,st,0.03,3); rb(g,0.54,0.03,0.48,0,0.865,-d/2+0.26,st,0.01,2);
   const fz=-d/2+0.26+0.221; rb(g,0.42,0.42,0.012,0,0.54,fz,st,0.01,2);
   bx(g,0.34,0.32,0.006,0,0.54,fz+0.008,new THREE.MeshPhysicalMaterial({color:'#2a1a10',transparent:true,opacity:0.35,roughness:0.05,envMapIntensity:1.2}));
   bx(g,0.32,0.3,0.01,0,0.54,fz-0.03,new THREE.MeshStandardMaterial({color:'#1a0e08',emissive:'#ff5a10',emissiveIntensity:0.35}));
   const fl=new THREE.MeshStandardMaterial({color:'#ffb347',emissive:'#ff7a1a',emissiveIntensity:2.2,transparent:true,opacity:0.9});
   for(const [x,h] of [[-0.08,0.16],[0,0.22],[0.08,0.14],[0.04,0.1],[-0.04,0.12]]){const c=new THREE.Mesh(new THREE.ConeGeometry(0.035,h,10),fl); c.position.set(x,0.4+h/2,fz-0.06); g.add(c);}
   for(const x of [-0.07,0.07]){const lg=cyl(g,0.03,0.03,0.3,x,0.4,fz-0.08,woodM('#4a2e1c'),10); lg.rotation.x=Math.PI/2;}
   rb(g,0.03,0.12,0.03,0.17,0.62,fz+0.02,chromeM,0.01,2);
   const pl=new THREE.PointLight('#ff9a4a',3,5,2); pl.position.set(0,0.55,fz+0.25); g.add(pl);
   cyl(g,0.085,0.085,0.1,0,0.93,-d/2+0.26,st,20);},
 zapatero(g,w,d){cabinet(g,w,0.95,d,0.05,woodM('#cfae86'),0.5); legs(g,w,d,0.05,0.04,blackM,0.012,0.012);},
 barbacoa(g,w,d){rb(g,w,0.85,d,0,0.425,0,mat('#9c5a3c',{roughness:0.95}),0.01,1); for(let y=0.08;y<0.85;y+=0.08) bx(g,w+0.004,0.008,d+0.004,0,y,0,'#d9cbb8');
   rb(g,w+0.06,0.05,d+0.06,0,0.875,0,stoneM,0.01,2); rb(g,w*0.8,0.35,d*0.7,0,1.08,0,mat('#2a2b2d',{metalness:0.6,roughness:0.4}),0.06,3); bx(g,w*0.5,0.02,0.03,0,1.15,d*0.36,chromeM);},
 vestidor(g,w,d,hang=true){const m=woodM('#cfae86'), H=FT-0.01, n=Math.max(1,Math.round(w/0.8)), cw=w/n, back=woodM('#ebe3d6');
   bx(g,w,0.025,d,0,H-0.0125,0,m); bx(g,w,0.02,d,0,0.1,0,m); bx(g,w-0.02,0.09,d-0.05,0,0.045,-0.025,blackM); bx(g,w,H,0.015,0,H/2,-d/2+0.008,back);
   bx(g,w-0.04,0.012,0.03,0,H-0.035,d/2-0.05,lampM);
   bx(g,w,0.022,d,0,2.3,0,m); for(let x=-w/2+0.2;x<w/2-0.15;x+=0.42) rb(g,0.36,0.24,d*0.8,x,2.43,0,mat(['#d8cfc0','#b9c6d6','#c9b79a'][Math.floor(rnd()*3)],{roughness:0.8}),0.01,2);   // altillo con cajas hasta el falso techo
   for(let i=0;i<=n;i++) bx(g,0.022,H,d,Math.min(Math.max(-w/2+i*cw,-w/2+0.011),w/2-0.011),H/2,0,m);
   const cols=['#2f3e55','#e9e6df','#8c2f2a','#56606a','#c9b79a','#1f2124','#6d7f5a','#b9c6d6','#7a5a44','#f2efe8'];
   for(let i=0;i<n;i++){const x0=-w/2+i*cw+0.011, x1=x0+cw-0.022, xc=(x0+x1)/2, iw=x1-x0;
     if(hang&&i%3!==2){ // barra con prendas colgadas y cajonera baja
       bx(g,iw,0.02,d-0.02,xc,1.98,0,m); const rail=cyl(g,0.012,0.012,iw,xc,1.9,0,chromeM,10); rail.rotation.z=Math.PI/2;
       let x=x0+0.04; while(x<x1-0.05){const t=0.02+rnd()*0.035, h=0.65+rnd()*0.45, c=cols[Math.floor(rnd()*cols.length)];
         const gm=rb(g,t,h,d*0.72,x+t/2,1.86-h/2,0.01,fabM(c,0.9),0.008,1); gm.rotation.z=(rnd()-0.5)*0.05;
         const hk=new THREE.Mesh(new THREE.TorusGeometry(0.02,0.003,4,10,Math.PI),chromeM); hk.rotation.y=Math.PI/2; hk.position.set(x+t/2,1.9,0); g.add(hk); x+=t+0.006;}
       for(const [y,h] of [[0.32,0.2],[0.54,0.2]]){bx(g,iw-0.01,h-0.01,0.02,xc,y,d/2-0.01,m); bx(g,0.14,0.012,0.02,xc,y+h/2-0.04,d/2+0.008,chromeM);}
     } else { // baldas con ropa doblada y zapatos
       for(let k=0;k<6;k++){const y=0.12+k*0.36; if(k) bx(g,iw,0.02,d-0.02,xc,y,0,m);
         if(k<2){let x=x0+0.04; while(x<x1-0.14){const c=cols[Math.floor(rnd()*cols.length)]; for(const dz of [-0.06,0.06]) rb(g,0.09,0.09,0.25,x+0.05,y+0.055,dz*0.4+0.02,mat(c,{roughness:0.6}),0.035,3); x+=0.22;}}
         else if(k<5){let x=x0+0.03; while(x<x1-0.2){const c=cols[Math.floor(rnd()*cols.length)], nH=2+Math.floor(rnd()*4);
           for(let j=0;j<nH;j++) rb(g,0.26,0.045,Math.min(d-0.08,0.3),x+0.13,y+0.035+j*0.047,0.01,fabM(c,0.95),0.015,2); x+=0.3;}}}
     }}},
 billar(g,w,d){const wood=woodM('#5a3524',0.35), felt=fabM('#1f6a8a',0.95), H=0.8, pk=mat('#151515',{roughness:0.6});
   rb(g,w-0.12,0.22,d-0.12,0,H-0.2,0,wood,0.03,3);
   for(const sx of [-1,1])for(const sz of [-1,1]){rb(g,0.16,0.6,0.16,sx*(w/2-0.2),0.32,sz*(d/2-0.2),wood,0.03,3); rb(g,0.22,0.06,0.22,sx*(w/2-0.2),0.03,sz*(d/2-0.2),wood,0.02,2);}
   bx(g,w-0.24,0.04,d-0.24,0,H-0.06,0,felt);
   for(const sz of [-1,1]){rb(g,w,0.06,0.12,0,H-0.02,sz*(d/2-0.06),wood,0.02,3); for(const sx of [-1,1]) bx(g,w/2-0.32,0.045,0.05,sx*(w/4),H-0.03,sz*(d/2-0.145),felt);}
   for(const sx of [-1,1]){rb(g,0.12,0.06,d,sx*(w/2-0.06),H-0.02,0,wood,0.02,3); bx(g,0.05,0.045,d-0.42,sx*(w/2-0.145),H-0.03,0,felt);}
   for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1],[0,-1],[0,1]]) cyl(g,0.062,0.055,0.07,x*(w/2-0.12),H-0.015,z*(d/2-0.12),pk,20);
   for(const sz of [-1,1]) for(let i=1;i<8;i++){if(i===4) continue; cyl(g,0.008,0.008,0.004,-w/2+0.12+(w-0.24)*i/8,H+0.011,sz*(d/2-0.06),'#f3efe6',8);}
   const cols=['#f2c230','#1d4fa8','#c8302a','#5b2a86','#e5711f','#1f7a3c','#7a1f1f','#111111'], r=0.0285, y=H-0.04+r;
   const ballM=c=>new THREE.MeshPhysicalMaterial({color:c,roughness:0.12,clearcoat:1,envMapIntensity:1});
   // posición de salida (bola 8): triángulo con la 1 en el punto de pie, la 8 en el centro y una lisa y una rayada en las esquinas de atrás
   const Lp=w-0.34, RACK=[[1],[11,5],[2,8,10],[9,7,14,4],[6,15,13,3,12]], numCol=n=>n===8?'#111111':cols[n>8?n-9:n-1];
   RACK.forEach((rw,row)=>rw.forEach((n,j)=>{const striped=n>8, b=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),ballM(striped?'#f6f3ea':numCol(n)));
     b.position.set(Lp/4+row*r*1.74,y,(j-row/2)*r*2.02); b.castShadow=true; g.add(b);
     if(striped){const st=new THREE.Mesh(new THREE.CylinderGeometry(r*1.005,r*1.005,r*1.1,20),ballM(numCol(n))); st.position.copy(b.position); st.rotation.z=Math.PI/2; g.add(st);}}));
   const cb=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),ballM('#fbf9f2')); cb.position.set(-Lp/4,y,0); cb.castShadow=true; g.add(cb);   // bola blanca en el punto de cabeza
   // dos tacos apoyados sobre el tapete
   for(const [x,z,a,c] of [[-0.12,d/2-0.27,0.04,'#c9a173'],[0.05,d/2-0.36,-0.05,'#8b5a3a']]){const cue=cyl(g,0.0065,0.0145,1.47,x,H-0.04+0.0145,z,woodM(c,0.3),14); cue.rotation.z=Math.PI/2; cue.rotation.y=a;
     const bt=cyl(g,0.0148,0.0148,0.3,0,0,0,blackM,14); bt.position.set(x+Math.cos(a)*0.585,H-0.04+0.0148,z-Math.sin(a)*0.585); bt.rotation.z=Math.PI/2; bt.rotation.y=a;}
   // lámpara de billar colgada del forjado de la doble altura
   const shade=mat('#1d3b2e',{roughness:0.4,metalness:0.3}); rb(g,1.5,0.05,0.16,0,1.95,0,shade,0.02,2);
   for(const x of [-0.5,0,0.5]){const s=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.17,0.17,24,1,true),new THREE.MeshStandardMaterial({color:'#1d3b2e',roughness:0.4,metalness:0.3,side:THREE.DoubleSide})); s.position.set(x,1.84,0); g.add(s);
     const bulb=new THREE.Mesh(new THREE.SphereGeometry(0.045,12,8),new THREE.MeshStandardMaterial({color:'#fff6e0',emissive:WARM,emissiveIntensity:3.6})); bulb.position.set(x,1.8,0); g.add(bulb);}
   {const sl=new THREE.SpotLight(WARM,14,4,1.05,0.55,2); sl.position.set(0,1.78,0); sl.target.position.set(0,0.8,0); g.add(sl); g.add(sl.target);}   // luz cenital sobre el tapete
   for(const x of [-0.6,0.6]) cyl(g,0.003,0.003,3.89,x,1.97+1.945,0,blackM,6);},
 descalzador(g,w,d){const f=fabM('#b9a184',0.85), wd=woodM('#6b4a32',0.4);   // butaca pequeña tipo descalzador
   rb(g,w-0.06,0.1,d-0.08,0,0.39,0.02,f,0.04,4); rb(g,w-0.1,0.3,0.09,0,0.6,-d/2+0.07,f,0.04,4); rb(g,w-0.04,0.06,d-0.04,0,0.33,0,wd,0.01,2);
   for(const sx of [-1,1])for(const sz of [-1,1]){const l=cyl(g,0.018,0.012,0.31,sx*(w/2-0.06),0.155,sz*(d/2-0.06),wd,10); l.rotation.z=sx*0.08; l.rotation.x=-sz*0.08;}},
 perchero(g,w,d){const oak=woodM('#b58a5a',0.4); rb(g,w,0.12,0.025,0,0,-d/2+0.0125,oak,0.006,2); rb(g,w,0.022,0.24,0,0.28,-d/2+0.12,oak,0.006,2);
   for(const sx of [-1,1]) {const b=rb(g,0.02,0.16,0.18,sx*(w/2-0.06),0.19,-d/2+0.1,blackM,0.004,1); b.rotation.x=0.0;}
   const n=5; for(let i=0;i<n;i++){const x=-w/2+0.08+i*(w-0.16)/(n-1); const hk=cyl(g,0.008,0.008,0.07,x,0.0,-d/2+0.06,blackM,8); hk.rotation.x=Math.PI/2.6; cyl(g,0.012,0.012,0.015,x,0.025,-d/2+0.09,blackM,10);}
   // un abrigo y un bolso colgados
   const coat=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.2,0.85,16,1),fabM('#3e4a5c',0.9)); coat.scale.z=0.45; coat.position.set(-w/2+0.08,-0.45,-d/2+0.1); coat.castShadow=true; g.add(coat);
   const bag=rb(g,0.26,0.22,0.09,w/2-0.08-(w-0.16)/4,-0.2,-d/2+0.07,mat('#8a5a3c',{roughness:0.6}),0.03,3);
   const strap=new THREE.Mesh(new THREE.TorusGeometry(0.11,0.008,6,20,Math.PI),mat('#6e4630',{roughness:0.6})); strap.position.set(w/2-0.08-(w-0.16)/4,-0.09,-d/2+0.07); g.add(strap);},
 baldasVest(g,w,d){MODELS.vestidor(g,w,d,false);},
 puf(g,w,d){const r=Math.min(w,d)/2; lathe(g,[[0,0],[r*0.9,0],[r,0.05],[r,0.37],[r*0.9,0.42],[0,0.42]],0,0,0,fabM('#a6876b',0.8));}
});

// ===== Vehículo: SUV compacto con carrocería curva (superficies solevadas) =====
function loft(x0,x1,nu,t0,t1,nv,sec,sc=1,off=0){const pos=[],idx=[];
  for(let i=0;i<=nu;i++){const x=x0+(x1-x0)*i/nu; for(let j=0;j<=nv;j++){const t=t0+(t1-t0)*j/nv, [y,z,yc]=sec(x,t); pos.push(x,yc+(y-yc)*sc+off,z*sc);}}
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1; idx.push(a,b,c,b,d,c);}
  const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setIndex(idx); ge.computeVertexNormals(); return ge;}
const sgp=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e), smst=(a,b,v)=>{const t=Math.min(Math.max((v-a)/(b-a),0),1); return t*t*(3-2*t);};
function suv(g,cx,cz,L,Wd,H,body,roof,metal=0.5){
  const gg=new THREE.Group(), DS=THREE.DoubleSide;
  const paint=new THREE.MeshPhysicalMaterial({color:body,metalness:metal,roughness:0.3,clearcoat:1,clearcoatRoughness:0.05,envMapIntensity:1.3,side:DS});
  const roofM=roof?new THREE.MeshPhysicalMaterial({color:roof,metalness:0.4,roughness:0.28,clearcoat:1,clearcoatRoughness:0.05,envMapIntensity:1.2,side:DS}):paint;
  const glass=new THREE.MeshPhysicalMaterial({color:'#141c24',metalness:0.2,roughness:0.03,clearcoat:1,envMapIntensity:1.6,side:DS});
  const trim=new THREE.MeshStandardMaterial({color:'#17191b',roughness:0.75,envMapIntensity:0.25,side:DS});
  const L2=L/2, bt=H*0.585, xf=L2-0.86, xr=-L2+0.96, wy=0.36, ra=0.45, xws=L2-1.0, xa=L2-1.85, xc=-L2+0.42, xe=-L2+0.1;
  // planta redondeada, perfil lateral (bajos con pasos de rueda, capó, techo) y sección con laterales abombados
  const hw=x=>Wd/2*Math.pow(Math.max(1-Math.pow(Math.abs(x/L2),5),0),1/5);
  const yBot=x=>{let y=0.3+0.14*smst(0.72,1,x/L2)+0.18*smst(0.7,1,-x/L2); for(const w of [xf,xr]){const d=Math.abs(x-w); if(d<ra) y=Math.max(y,wy+Math.sqrt(ra*ra-d*d)*0.98);} return y;};
  const yTop=x=>x>xws?bt-0.24*Math.pow((x-xws)/(L2-xws),1.5):x<-L2+0.35?bt-0.06*((-L2+0.35-x)/0.35)**2:bt+0.01*Math.cos((x-xws)/(xws+L2)*Math.PI);
  const yRoof=x=>{if(x>xws||x<xe) return bt; if(x>xa){const f=(xws-x)/(xws-xa); return bt+(H-bt)*Math.sin(f*Math.PI/2)**0.8;}
    if(x<xc){const f=(x-xe)/(xc-xe); return bt+(H-bt)*Math.pow(f,0.45);} const m=(xa+xc)/2; return H-0.035*((x-m)/((xa-xc)/2))**2;};
  const lower=(x,t)=>{const yb=yBot(x), ytp=Math.max(yTop(x),yb+0.02), yc=(yb+ytp)/2; return [yc+(ytp-yb)/2*sgp(Math.sin(t),0.5), hw(x)*sgp(Math.cos(t),0.6), yc];};
  const cabin=(x,t)=>{const yr=yRoof(x), y0=bt-0.06, f=(sgp(Math.sin(t),0.38)+1)/2, y=y0+(yr-y0)*f, w=hw(x)*(0.95-0.24*f); return [y, w*sgp(Math.cos(t),0.38), (y0+yr)/2];};
  const add=(ge,m,cast=true)=>{const me=new THREE.Mesh(ge,m); me.castShadow=cast; me.receiveShadow=true; gg.add(me); return me;};
  const T0=-Math.PI/2, T1=Math.PI*1.5;
  add(loft(-L2,L2,120,T0,T1,48,lower),paint);
  add(loft(xe,xws,90,T0,T1,40,cabin),glass);
  // techo y montantes traseros pintados; revestimientos negros en bajos y pasos de rueda
  add(loft(xa-0.04,xc+0.06,70,0.95,Math.PI-0.95,16,cabin,1.012),roofM);
  for(const [a,b] of [[-0.25,0.9],[Math.PI-0.9,Math.PI+0.25]]) add(loft(xe+0.02,xc+0.2,24,a,b,10,cabin,1.01),roofM);
  for(const [a,b] of [[-Math.PI/2-0.9,-Math.PI/2+0.9]]) add(loft(-L2,L2,120,a,b,14,lower,1.006),trim);
  // montante B y molduras de las ventanillas
  for(const sz of [-1,1]){const wB=hw(-0.05)*(0.95-0.24*0.5);
    const pb=bx(gg,0.1,H-bt-0.02,0.02,-0.05,(bt+H)/2-0.02,sz*(wB+0.004),trim); pb.rotation.x=sz*0.12;
    const m1=bx(gg,xws-xe-0.5,0.02,0.02,(xws+xe)/2-0.12,bt+0.005,sz*(hw(0)*0.95+0.006),chromeM);}
  // puertas, tiradores y retrovisores
  for(const sz of [-1,1]){
    for(const x of [0.12,-0.98]) bx(gg,0.006,bt-0.5,0.004,x,(bt+0.5)/2+0.02,sz*(hw(x)+0.001),'#2a2c2e');
    for(const x of [0.42,-0.66]) rb(gg,0.16,0.03,0.025,x,bt-0.08,sz*(hw(x)-0.004),chromeM,0.012,2);
    const mr=rb(gg,0.22,0.12,0.17,xws-0.08,bt+0.09,sz*(hw(xws)+0.06),roofM,0.05,4); mr.rotation.y=sz*0.15;
    rb(gg,0.06,0.03,0.08,xws-0.06,bt+0.02,sz*(hw(xws)+0.01),trim,0.01,2);
    rb(gg,L-2.4,0.03,0.03,-0.35,H+0.045,sz*(hw(0)*0.71-0.08),chromeM,0.014,2);}
  // frontal: faros, parrilla y entradas de aire (genéricos, sin logotipos)
  const tipX=z=>L2*Math.pow(Math.max(1-Math.pow(Math.abs(z)/(Wd/2),5),0),1/5);
  const lightM=new THREE.MeshPhysicalMaterial({color:'#e9f1f6',emissive:'#ffffff',emissiveIntensity:0.35,roughness:0.05,clearcoat:1});
  const tailM=new THREE.MeshPhysicalMaterial({color:'#8e1812',emissive:'#6e0f0a',emissiveIntensity:0.6,roughness:0.08,clearcoat:1});
  for(const sz of [-1,1]){const z=sz*0.56;
    const hl=rb(gg,0.12,0.075,0.36,tipX(0.56)-0.07,yTop(L2-0.12)-0.07,z,lightM,0.03,3); hl.rotation.y=-sz*0.35;
    rb(gg,0.02,0.02,0.3,tipX(0.6)-0.04,yTop(L2-0.1)-0.12,sz*0.58,new THREE.MeshStandardMaterial({color:'#fff',emissive:'#ffffff',emissiveIntensity:0.9}),0.008,2).rotation.y=-sz*0.35;
    const tl=rb(gg,0.12,0.09,0.42,-tipX(0.6)+0.06,bt-0.08,sz*0.6,tailM,0.03,3); tl.rotation.y=sz*0.4;}
  rb(gg,0.06,0.2,0.78,tipX(0.39)-0.03,yTop(L2-0.05)-0.25,0,trim,0.04,3);
  for(let i=0;i<4;i++) bx(gg,0.012,0.008,0.72,tipX(0.36)-0.002,yTop(L2-0.05)-0.33+i*0.05,0,chromeM);
  rb(gg,0.05,0.1,1.0,tipX(0.5)-0.04,0.4,0,trim,0.04,3);
  rb(gg,0.02,0.11,0.5,tipX(0.25)+0.005,0.58,0,'#f2f2ee',0.01,1); rb(gg,0.02,0.11,0.5,-tipX(0.25)-0.005,0.66,0,'#f2f2ee',0.01,1);
  const sp=rb(gg,0.22,0.03,hw(xe)*1.4+0.5,xe+0.08,bt+(H-bt)*0.93,0,roofM,0.015,2); sp.rotation.z=0.18;
  for(const sz of [-1,1]) cyl(gg,0.035,0.035,0.08,-tipX(0.4)+0.02,0.32,sz*0.4,chromeM,12).rotation.z=Math.PI/2;
  // ruedas: neumático, llanta de radios, buje y disco de freno
  const tireM=new THREE.MeshStandardMaterial({color:'#151617',roughness:0.85,envMapIntensity:0.15}), rimM=new THREE.MeshStandardMaterial({color:'#b7bcc1',metalness:0.85,roughness:0.25,envMapIntensity:1.1});
  const tp=[[0.24,-0.12],[0.33,-0.125],[0.36,-0.09],[0.37,0],[0.36,0.09],[0.33,0.125],[0.24,0.12]].map(p=>new THREE.Vector2(p[0],p[1]));
  for(const x of [xf,xr]) for(const sz of [-1,1]){
    const w=new THREE.Group(); w.position.set(x,wy,sz*(Wd/2-0.14)); gg.add(w);
    const t=new THREE.Mesh(new THREE.LatheGeometry(tp,36),tireM); t.rotation.x=Math.PI/2; t.castShadow=true; w.add(t);
    const disc=cyl(w,0.24,0.24,0.2,0,0,0,mat('#3a3d40',{metalness:0.6,roughness:0.5}),28); disc.rotation.x=Math.PI/2;
    const face=new THREE.Group(); face.position.z=sz*0.1; w.add(face);
    const rim=new THREE.Mesh(new THREE.TorusGeometry(0.225,0.022,8,32),rimM); face.add(rim);
    for(let i=0;i<5;i++){const a=i*Math.PI*2/5; const sp2=new THREE.Mesh(new THREE.BoxGeometry(0.2,0.045,0.025),rimM); sp2.position.set(Math.cos(a)*0.115,Math.sin(a)*0.115,0); sp2.rotation.z=a; face.add(sp2);
      const sp3=sp2.clone(); sp3.rotation.z=a+0.22; sp3.position.set(Math.cos(a+0.22)*0.115,Math.sin(a+0.22)*0.115,0); face.add(sp3);}
    const hub=cyl(face,0.05,0.05,0.04,0,0,0,rimM,20); hub.rotation.x=Math.PI/2;
    const cal=rb(w,0.12,0.09,0.06,0.12,0.12,sz*0.03,mat('#5b5f63',{metalness:0.5}),0.02,2); cal.rotation.z=-0.7;
    // interior oscuro del paso de rueda
    const ar=new THREE.Mesh(new THREE.CylinderGeometry(ra,ra,Wd*0.32,24,1,true,0,Math.PI),trim); ar.rotation.x=Math.PI/2; ar.rotation.y=Math.PI/2; ar.position.set(x,wy,sz*(Wd/2-0.17)); gg.add(ar);}
  // sombra de contacto
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(L+0.3,Wd+0.3),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:0.22,depthWrite:false}));
  sh.rotation.x=-Math.PI/2; sh.position.y=0.012; gg.add(sh);
  gg.position.set(cx,0,cz); g.add(gg); return gg;
}

function F(g,t,x0,z0,x1,z1,back='n',y=0){{const dx=(fr(x0,'x')-x0)||(fr(x1,'x')-x1), dz=(fr(z0,'z')-z0)||(fr(z1,'z')-z1); x0+=dx; x1+=dx; z0+=dz; z1+=dz;}FURN.push({t,x0:Math.min(x0,x1),x1:Math.max(x0,x1),z0:Math.min(z0,z1),z1:Math.max(z0,z1),back,fl:y>FL1-0.5?'pa':'pb'});MEAS.furn[t]=(MEAS.furn[t]||0)+1; if(Math.min(x0,x1)>=22.94) MEAS.furnM[t]=(MEAS.furnM[t]||0)+1;
  const gg=new THREE.Group(); const sx=x1-x0, sz=z1-z0; const ns=(back==='n'||back==='s');
  (MODELS[t]||MODELS.armario)(gg,ns?sx:sz,ns?sz:sx);
  gg.rotation.y={n:0,s:Math.PI,w:Math.PI/2,e:-Math.PI/2}[back]; gg.position.set((x0+x1)/2,y,(z0+z1)/2); g.add(gg); return gg;
}
// SUV compacto genérico: L largo, Wd ancho, H alto (m); frontal hacia +x
function makeLabel(text,kind){
  const fs=44, pad=16, cv=document.createElement('canvas'), cx=cv.getContext('2d');
  cx.font=`600 ${fs}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  const tw=Math.ceil(cx.measureText(text).width); cv.width=tw+pad*2; cv.height=fs+pad*1.4;
  cx.font=`600 ${fs}px system-ui,-apple-system,Segoe UI,Roboto,sans-serif`;
  const r=12,w=cv.width,h=cv.height; cx.beginPath(); cx.moveTo(r,0); cx.arcTo(w,0,w,h,r); cx.arcTo(w,h,0,h,r); cx.arcTo(0,h,0,0,r); cx.arcTo(0,0,w,0,r); cx.closePath();
  const bg={ent:'rgba(31,35,40,0.92)',out:'rgba(236,246,232,0.94)',st:'rgba(181,86,31,0.92)'}[kind]||'rgba(255,255,255,0.92)';
  cx.fillStyle=bg; cx.fill(); cx.lineWidth=2; cx.strokeStyle='rgba(0,0,0,0.18)'; cx.stroke();
  cx.fillStyle=(kind==='ent'||kind==='st')?'#ffffff':'#1f2328'; cx.textBaseline='middle'; cx.textAlign='center'; cx.fillText(text,w/2,h/2+2);
  const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace; tex.anisotropy=4;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}));
  const H=kind==='st'?0.5:0.3; sp.scale.set(H*w/h,H,1); sp.center.set(0.5,0); sp.renderOrder=10; return sp;
}

// ---------- escena ----------
const root=new THREE.Group(); root.position.set(-CX,0,-CZ); scene.add(root);
const STAIR={};
const G={}; for(const n of ['site','fence','ground','gfurn','tfurn','glab','wingTop','fceil','upper','ufurn','ulab','roofMain','roofWing','olab']){G[n]=new THREE.Group(); G[n].name=n; root.add(G[n]);}
G.upper.add(G.ufurn); G.upper.add(G.ulab);
for(const n of ['ground','gfurn','glab','wingTop','fceil','upper','roofMain','roofWing']) G[n].position.y=HY; // planta baja a +0,10

const VADO=[1.50,2.10,5.50,6.10];   // rebaje del acerado frente a la cochera: ala, tramo bajo y ala (z)
// suelo: plano (textura) o materiales
const loader=new THREE.TextureLoader();
const tPB=loader.load(TEX_PB); tPB.colorSpace=THREE.SRGBColorSpace; tPB.anisotropy=8;
const planPB=(()=>{const ge=new THREE.PlaneGeometry(22.88,9.0); ge.rotateX(-Math.PI/2); ge.translate(11.44,HY+0.02,4.5);
  const m=new THREE.Mesh(ge,new THREE.MeshStandardMaterial({map:tPB,roughness:0.95})); m.receiveShadow=true; return m;})(); G.site.add(planPB);
const zones=new THREE.Group(); G.site.add(zones);
// superficie horizontal poligonal [x,z]…, para el patio, la lavandería y los faldones trapezoidales
function flatPoly(pts,y,m,down=false){const sh=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z))), ge=new THREE.ShapeGeometry(sh); ge.rotateX(-Math.PI/2); const me=new THREE.Mesh(ge,typeof m==='string'?mat(m,{roughness:0.95}):m); me.position.y=y; me.receiveShadow=true; if(down) me.material.side=THREE.DoubleSide; return me;}
const polyA=p=>Math.abs(p.reduce((s,[x,z],i)=>{const [a,b]=p[(i+1)%p.length]; return s+x*b-a*z;},0)/2);
function zone(x0,z0,x1,z1,c,y=0.003){x0=fr(x0,'x'); x1=fr(x1,'x'); z0=fr(z0,'z'); z1=fr(z1,'z');MEAS.zones.push({c,mx:(x0+x1)/2,area:(x1-x0)*(z1-z0),per:2*((x1-x0)+(z1-z0))});const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),typeof c==='string'?mat(c,{roughness:0.95}):c); m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,y,(z0+z1)/2); m.receiveShadow=true; zones.add(m);}
// patio: baldosa cerámica sobre solera, 10 cm por debajo del acerado
const PATIO=[[12.75,0.30],[XBI(0.30),0.30],[XBI(5.11),5.11],[12.75,5.11]], PATIO_A=polyA(PATIO);
{const sh=new THREE.Shape(PATIO.map(([x,z])=>new THREE.Vector2(x,z))), ge=new THREE.ExtrudeGeometry(sh,{depth:0.5,bevelEnabled:false}); ge.rotateX(Math.PI/2); const m=new THREE.Mesh(ge,TM.terra); m.position.y=PDY; m.receiveShadow=true; G.site.add(m); MEAS.tiles.push(PATIO_A);}
function footprint(pts){MEAS.foot.push(polyA(pts)); const sh=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,z))), ge=new THREE.ExtrudeGeometry(sh,{depth:0.6,bevelEnabled:false}); ge.rotateX(Math.PI/2); const m=new THREE.Mesh(ge,wallMat); m.position.y=HY; m.receiveShadow=true; G.site.add(m);}
const FOOT_M=[[0,PN],[12.75,PN],[12.75,PS],[0,PS]], FOOT_R=[[12.75,5.11],[XBO(5.11),5.11],[XBO(PS),PS],[12.75,PS]];
footprint(FOOT_M); footprint(FOOT_R);
// pavimentos interiores del modelo
zone(0.50,0.30,8.57,5.38,TM.paver,HY+0.005);                      // cochera: hormigón pulido
zone(0.50,5.60,8.80,8.60,TM.parq,HY+0.005); zone(8.80,5.38,12.50,8.60,TM.parq,HY+0.005);   // salón y comedor
zone(8.80,0.30,12.50,5.38,TM.parq,HY+0.004);                      // dormitorio y distribuidor
zone(12.50,5.36,15.94,8.60,TM.hydK,HY+0.005);                     // cocina
zone(8.80,3.24,10.42,5.38,TM.hydB,HY+0.012); zone(16.15,5.36,17.80,8.60,TM.hydB,HY+0.005);   // baños
const LAV=[[17.90,5.36],[XBI(5.36),5.36],[XBI(8.60),8.60],[17.90,8.60]], LAV_A=polyA(LAV);
{const m=flatPoly(LAV,HY+0.005,TM.ceram); zones.add(m); MEAS.zones.push({c:TM.ceram,mx:18.6,area:LAV_A,per:10});}
// calle: acera y calzada
const streetM=TM.asph, walkM=TM.conc;
const fakeStreets=new THREE.Group(); G.site.add(fakeStreets);
for(const [x0,x1,m,y] of [[-0.8,0,walkM,-0.01],[-8.6,-0.8,streetM,-0.13]]){const p=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,86),m); p.rotation.x=-Math.PI/2; p.position.set((x0+x1)/2,y,-19); p.receiveShadow=true; fakeStreets.add(p);}
const skinG=new THREE.Group(); skinG.name='calles y aceras'; G.site.add(skinG);
{const T_TILE=tcv(512,(c,s)=>{const n=5, w=s/n; c.fillStyle='#bdb7ac'; c.fillRect(0,0,s,s); for(let i=0;i<n;i++) for(let j=0;j<n;j++){const v=Math.round((r2()-0.5)*12); c.fillStyle=`rgb(${214+v},${209+v},${200+v})`; c.fillRect(i*w+1.5,j*w+1.5,w-3,w-3);} dots(c,s,9000,0.4,1.1,'110,104,96',0.05,0.16);});
 const tileM=tri(T_TILE,1/2,{roughness:0.82,envMapIntensity:0.3}), kerbM=mat('#c6c3bc',{roughness:0.62});
 const slab=(x0,x1,z0,z1,y0,y1,m)=>{const me=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),m); me.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2); me.receiveShadow=true; skinG.add(me); return me;};
 for(const [a,b,c,d] of SK_ROAD) slab(a,b,c,d,-0.35,-0.12,TM.asph); for(const [a,b,c,d] of SK_WALK){slab(a+0.12,b,c,VADO[0],-0.35,-0.002,tileM); slab(a+0.12,b,VADO[3],d,-0.35,-0.002,tileM);}
 slab(-0.80,-0.68,-62,VADO[0],-0.35,0.0,kerbM); slab(-0.80,-0.68,VADO[3],24,-0.35,0.0,kerbM);
 // vado: el acerado baja desde la puerta hasta quedar 2 cm por encima de la calzada, con alas laterales de 60 cm
 {const D=0.10, w=z=>z<=VADO[0]||z>=VADO[3]?0:z<VADO[1]?(z-VADO[0])/(VADO[1]-VADO[0]):z>VADO[2]?(VADO[3]-z)/(VADO[3]-VADO[2]):1, Y=(x,z)=>-0.002-D*w(z)*(-x/0.80);
  for(const [xa,xb,m] of [[-0.68,0,tileM],[-0.80,-0.68,kerbM]]){const v=[], q=(a,b,c,d)=>v.push(...a,...b,...c,...a,...c,...d); for(let i=0;i<3;i++){const z0=VADO[i], z1=VADO[i+1]; q([xa,Y(xa,z0),z0],[xa,Y(xa,z1),z1],[xb,Y(xb,z1),z1],[xb,Y(xb,z0),z0]); if(m===kerbM) q([xa,-0.35,z0],[xa,-0.35,z1],[xa,Y(xa,z1),z1],[xa,Y(xa,z0),z0]);}
   const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(v.length/3*2).fill(0),2)); ge.computeVertexNormals(); const me=new THREE.Mesh(ge,m); me.receiveShadow=true; me.name='vado'; skinG.add(me);}}
 // firme de C/ Cerrillo según la fotografía: losa de hormigón envejecido, con juntas transversales, fisuras, manchas y una franja de árido visto a lo largo del lado de la vivienda; sin marcas viales
 {let q=4711; const R=()=>(q=(q*48271)%2147483647)/2147483647, W=1024, H=1712, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d'), px=W/7.8;   // 7,80 × 13,04 m; x crece hacia la vivienda
  c.fillStyle='#a39e94'; c.fillRect(0,0,W,H); const wrapY=(y,r,f)=>{f(y); if(y-r<0) f(y+H); if(y+r>H) f(y-H);};
  const blot=(n,a,b,rgb,al,sx=1)=>{for(let k=0;k<n;k++){const x=R()*W,y=R()*H,r=a+R()*(b-a),o=al*(0.4+0.6*R()); wrapY(y,r*2.4,Y=>{c.save(); c.translate(x,Y); c.scale(sx,1/sx); const g=c.createRadialGradient(0,0,0,0,0,r); g.addColorStop(0,`rgba(${rgb},${o})`); g.addColorStop(1,`rgba(${rgb},0)`); c.fillStyle=g; c.fillRect(-r,-r,2*r,2*r); c.restore();});}};
  blot(70,70,240,'196,190,178',0.32); blot(60,60,220,'116,110,101',0.24); blot(34,50,150,'150,132,106',0.22); blot(40,30,110,'92,88,82',0.20,0.6);
  for(let k=0;k<34000;k++){const v=R(); c.fillStyle=v<0.5?`rgba(74,70,64,${0.06+R()*0.16})`:`rgba(222,216,204,${0.05+R()*0.16})`; const r=0.5+R()*1.3; c.fillRect(R()*W,R()*H,r,r);}
  // rodadas algo más claras y borde oscuro junto al bordillo
  for(const x of [0.20,0.44,0.80]){const g=c.createLinearGradient((x-0.07)*W,0,(x+0.07)*W,0); g.addColorStop(0,'rgba(205,199,187,0)'); g.addColorStop(0.5,'rgba(205,199,187,.20)'); g.addColorStop(1,'rgba(205,199,187,0)'); c.fillStyle=g; c.fillRect((x-0.07)*W,0,0.14*W,H);} {const g=c.createLinearGradient(W-46,0,W,0); g.addColorStop(0,'rgba(80,74,64,0)'); g.addColorStop(1,'rgba(80,74,64,.42)'); c.fillStyle=g; c.fillRect(W-46,0,46,H);}
  // franja de árido visto, de borde irregular
  const S0=y=>W*0.615+14*Math.sin(y/H*6.2832*2)+5*Math.sin(y/H*6.2832*7+1)+2*Math.sin(y/H*6.2832*19), S1=y=>W*0.735+16*Math.sin(y/H*6.2832*3+2)+5*Math.sin(y/H*6.2832*8)+2*Math.sin(y/H*6.2832*23+1);
  c.save(); c.beginPath(); for(let y=0;y<=H;y+=4) c.lineTo(S0(y),y); for(let y=H;y>=0;y-=4) c.lineTo(S1(y),y); c.closePath(); c.fillStyle='rgba(150,136,113,.85)'; c.fill(); c.clip();
  for(let k=0;k<30000;k++){const y=R()*H, x=W*0.58+R()*W*0.19, r=0.7+R()*R()*2.3, t=['#8f7a5f','#b39d7d','#6f6151','#c7b597','#a08a6c','#7f7467','#d2c6b0','#94694c'][Math.floor(R()*8)]; c.fillStyle='rgba(50,42,32,.30)'; c.beginPath(); c.ellipse(x+0.8,y+0.9,r,r*0.8,R()*3,0,7); c.fill(); c.fillStyle=t; c.beginPath(); c.ellipse(x,y,r,r*0.78,R()*3,0,7); c.fill();} c.fillStyle='rgba(163,154,138,.38)'; c.fillRect(0,0,W,H); c.restore();
  for(const F of [S0,S1]){c.strokeStyle='rgba(80,72,61,.30)'; c.lineWidth=2; c.beginPath(); for(let y=0;y<=H;y+=4) c.lineTo(F(y),y); c.stroke();}
  // juntas transversales y longitudinal, y fisuras
  const line=(x0,y0,x1,y1,w,a,jit)=>{c.strokeStyle=`rgba(62,57,51,${a})`; c.lineWidth=w; c.beginPath(); c.moveTo(x0,y0); const n=Math.max(4,Math.round(Math.hypot(x1-x0,y1-y0)/26)); for(let k=1;k<=n;k++) c.lineTo(x0+(x1-x0)*k/n+(R()-0.5)*jit,y0+(y1-y0)*k/n+(R()-0.5)*jit); c.stroke();};
  for(const y of [0.12,0.45,0.79]){line(0,y*H,S0(y*H),y*H+8,3.2,0.62,3); line(0,y*H+3.5,S0(y*H),y*H+11.5,1.4,0.20,3); line(S1(y*H),y*H+12,W,y*H+15,2.8,0.55,3);} for(let y=0;y<H;y+=H/8) line(W*0.375+Math.sin(y)*0,y,W*0.375,y+H/8,2.2,0.40,2.5);
  for(let k=0;k<15;k++){let x=R()*W, y=60+R()*(H-320), a=R()*6.28; c.strokeStyle=`rgba(58,53,47,${0.28+R()*0.30})`; c.lineWidth=0.8+R()*1.1; c.beginPath(); c.moveTo(x,y); const n=8+Math.floor(R()*18); for(let i=0;i<n;i++){a+=(R()-0.5)*0.9; x+=Math.cos(a)*15; y+=Math.sin(a)*15; if(y<4||y>H-4) break; c.lineTo(x,y);} c.stroke();}
  // registro de fundición
  {const x=W*0.30,y=H*0.62,r=0.31*px; c.fillStyle='rgba(120,114,105,.9)'; c.beginPath(); c.arc(x,y,r+7,0,7); c.fill(); c.fillStyle='#55534f'; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); c.strokeStyle='#77746e'; c.lineWidth=2; for(let k=1;k<4;k++){c.beginPath(); c.arc(x,y,r*k/4,0,7); c.stroke();} for(let k=0;k<12;k++){c.beginPath(); c.moveTo(x+Math.cos(k*0.5236)*r*0.25,y+Math.sin(k*0.5236)*r*0.25); c.lineTo(x+Math.cos(k*0.5236)*r*0.96,y+Math.sin(k*0.5236)*r*0.96); c.stroke();}}
  const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=16; tx.wrapS=tx.wrapT=THREE.RepeatWrapping; const L=86, D=H/px; tx.repeat.set(1,L/D); tx.offset.y=0.35;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(7.8,L),new THREE.MeshStandardMaterial({map:tx,bumpMap:tx,bumpScale:0.6,roughness:0.95,envMapIntensity:0.22})); m.rotation.x=-Math.PI/2; m.position.set(-4.70,-0.117,-19); m.receiveShadow=true; skinG.add(m);}}
// ---------- ortofoto PNOA (IGN) situada con las coordenadas UTM del catastro ----------
// imagen de 200 × 200 m, 980 px, centrada en E 306.925 N 4.288.490 (ETRS89, huso 30); origen del modelo (esquina oeste de la fachada) en E 306.915,54 N 4.288.487,81; eje x del modelo a 35,47° del este hacia el norte
const SAT={s:4.9, nw:[443.6,500.7], th:-35.47*Math.PI/180, W:980, H:980};
const satG=new THREE.Group(); root.add(satG);
{const t=loader.load(TEX_SAT); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8;
 const Wm=SAT.W/SAT.s, Hm=SAT.H/SAT.s; const ge=new THREE.PlaneGeometry(Wm,Hm); ge.rotateX(-Math.PI/2); const p=new THREE.Mesh(ge,addHole(new THREE.MeshStandardMaterial({map:t,roughness:1,envMapIntensity:0.2})));
 p.position.set(Wm/2,0,Hm/2); p.receiveShadow=true; satG.add(p); satG.rotation.y=SAT.th; satG.userData.p=p;}
// flecha del norte real
const northG=new THREE.Group(); root.add(northG);
{const m=mat('#b5561f'); const sh=new THREE.Shape([new THREE.Vector2(0,-1.6),new THREE.Vector2(0.7,0.6),new THREE.Vector2(0,0.2),new THREE.Vector2(-0.7,0.6)]);
 const a=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:0.06,bevelEnabled:false}),m); a.rotation.x=Math.PI/2; a.position.y=0.07; northG.add(a);
 const lb=makeLabel('N','st'); lb.position.set(0,0.1,-2.6); northG.add(lb); northG.position.set(-5.5,-0.10,-5); northG.rotation.y=SAT.th;}
function placeSat(){const c=Math.cos(SAT.th), sn=Math.sin(SAT.th), ex=[c,sn], ez=[-sn,c], P0=SAT.nw;
  satG.position.set(-(P0[0]*ex[0]+P0[1]*ex[1])/SAT.s,-0.14,-(P0[0]*ez[0]+P0[1]*ez[1])/SAT.s);}
// coches de la cochera: turismos de 4,63 m, con el morro hacia la calle como en el plano
// ===== Iluminación exterior rasante (bañadores empotrados en el suelo) =====
// Recorrido lateral junto a la medianera sur.
const EXT={wash:[],lens:[],glow:[],k:1};
const washTex=(()=>{const cv=document.createElement('canvas'); cv.width=128; cv.height=256; const c=cv.getContext('2d');
  c.save(); c.translate(64,256); c.scale(1,3.2); const g=c.createRadialGradient(0,0,0,0,0,64); g.addColorStop(0,'rgba(255,214,150,1)'); g.addColorStop(0.18,'rgba(255,205,140,0.75)'); g.addColorStop(0.55,'rgba(255,190,120,0.22)'); g.addColorStop(1,'rgba(255,180,110,0)');
  c.fillStyle=g; c.fillRect(-64,-80,128,80); c.restore(); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return t;})();
const glowTex=(()=>{const cv=document.createElement('canvas'); cv.width=cv.height=64; const c=cv.getContext('2d'); const g=c.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,210,150,0.9)'); g.addColorStop(1,'rgba(255,200,140,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; return t;})();
const extG=new THREE.Group(); root.add(extG);
function uplight(x,z,gy,wallZ,top,face){ELREG.push({k:'ext',x,z,y:gy-HY});   // face: +1 la cara del muro mira a +Z, −1 a −Z
  const ring=cyl(extG,0.065,0.065,0.025,x,gy+0.006,z,mat('#3a3d40',{metalness:0.7,roughness:0.35}),20); ring.userData.noCol=true;
  const lm=new THREE.MeshStandardMaterial({color:'#fff1d8',emissive:'#ffc98a',emissiveIntensity:3}); EXT.lens.push(lm);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(0.045,20),lm); lens.rotation.x=-Math.PI/2; lens.position.set(x,gy+0.02,z); lens.userData.noCol=true; extG.add(lens);
  const h=Math.max(0.6,top-gy-0.05), wm=new THREE.MeshBasicMaterial({map:washTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0.9,fog:false}); EXT.wash.push(wm);
  const w=new THREE.Mesh(new THREE.PlaneGeometry(1.5,h),wm); w.position.set(x,gy+h/2,wallZ+face*0.012); if(face<0) w.rotation.y=Math.PI; w.userData.noCol=true; w.renderOrder=2; extG.add(w);
  const gm=new THREE.MeshBasicMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0.5,fog:false}); EXT.glow.push(gm);
  const gl=new THREE.Mesh(new THREE.PlaneGeometry(1.1,0.8),gm); gl.rotation.x=-Math.PI/2; gl.position.set(x,gy+0.015,(z+wallZ)/2); gl.userData.noCol=true; extG.add(gl);}
// pasillo lateral sur: de la verja (X≈29) a la puerta de vehículos (X≈1)
// bañadores de la fachada y del patio
for(const [x,z] of [[13.6,0.55],[16.2,0.55],[18.8,0.55]]) uplight(x,z,PDY,0.30,PMH,1);
for(const x of [15.6,17.55]) uplight(x,4.87,PDY,5.11,3.4,-1);
function setExtK(day){EXT.k=1-0.9*day; for(const m of EXT.wash) m.opacity=0.95*EXT.k; for(const m of EXT.glow) m.opacity=0.55*EXT.k; for(const m of EXT.lens) m.emissiveIntensity=0.6+3*EXT.k; if(typeof setNumK==='function') setNumK(EXT.k); {const a=Math.min(1,Math.max(0,(EXT.k-0.45)/0.4)); if(EXT.alumM) EXT.alumM.emissiveIntensity=4*a; for(const m of EXT.ceil||[]) m.emissiveIntensity=0.30-0.22*a; for(const m of EXT.farM||[]) m.emissiveIntensity=(m.transparent?0.15+1.4*a:0.3+3*a); for(const l of EXT.far||[]) l.intensity=6*a; for(const [l,I] of EXT.alum||[]){l.intensity=I*a; if(l.castShadow) l.shadow.autoUpdate=a>0;}}}

// ===== Toldos de palillería con lona a rayas blancas y gris claro (como los recercos), sobre guías de aluminio blanco; se recogen contra la fachada =====
const AWN=[]; MEAS.awning=0;
function makeAwning(par,P0,P1,xAxis,W,N,posts){
  const dir=P1.clone().sub(P0), L=dir.length(), z=dir.normalize(), x=xAxis.clone().normalize(), y=new THREE.Vector3().crossVectors(z,x).normalize();
  const g=new THREE.Group(); g.position.copy(P0); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z)); par.add(g);
  const al=mat('#f4f4f1',{roughness:0.35,metalness:0.3});
  bx(g,W,0.2,0.15,0,0.02,0.075,al);                                                     // soporte y cofre en la fachada
  const ng=Math.max(2,Math.round(W/3.3)+1); for(let i=0;i<ng;i++) bx(g,0.05,0.09,L,-W/2+0.025+i*(W-0.05)/(ng-1),0.075,L/2,al);   // guías, por encima de la lona
  for(let i=0;i<ng;i++){const gx=-W/2+0.025+i*(W-0.05)/(ng-1), px=Math.min(W/2-0.045,Math.max(-W/2+0.045,gx)); bx(g,0.09,0.17,0.010,px,0.075,L+0.002,al); for(const k of [-1,1]){const t=cyl(g,0.009,0.009,0.008,px,0.075+k*0.066,L-0.006,mat('#8f9396',{metalness:0.8,roughness:0.35}),6); t.rotation.x=Math.PI/2;}}   // placas de anclaje de las guías al muro
  const tex=new THREE.CanvasTexture((()=>{const cv=document.createElement('canvas'); cv.width=256; cv.height=8; const c=cv.getContext('2d'); for(let i=0;i<8;i++){c.fillStyle=i%2?'#aeb1b1':'#f7f5ef'; c.fillRect(i*32,0,32,8);} return cv;})());
  tex.colorSpace=THREE.SRGBColorSpace; tex.wrapS=THREE.RepeatWrapping; tex.repeat.x=W/2;   // franjas de 25 cm
  const fab=new THREE.MeshStandardMaterial({map:tex,roughness:0.9,side:THREE.DoubleSide,envMapIntensity:0.3});
  const bars=[], strips=[], SEG=10;
  for(let i=1;i<=N;i++){const b=bx(g,W,i===N?0.05:0.03,i===N?0.07:0.045,0,0.012,0,al); bars.push(b);}
  for(let k=0;k<N;k++){const ge=new THREE.BufferGeometry(), pos=new Float32Array(2*(SEG+1)*3), uv=new Float32Array(2*(SEG+1)*2), idx=[];
    for(let j=0;j<=SEG;j++){uv.set([0,j/SEG,1,j/SEG],j*4); if(j<SEG){const a=j*2; idx.push(a,a+2,a+1,a+1,a+2,a+3);}}
    ge.setAttribute('position',new THREE.BufferAttribute(pos,3)); ge.setAttribute('uv',new THREE.BufferAttribute(uv,2)); ge.setIndex(idx);
    const me=new THREE.Mesh(ge,fab); me.castShadow=true; me.receiveShadow=true; me.frustumCulled=false; g.add(me); strips.push(me);}
  if(posts) for(const pz of posts){const wp=P1.clone().add(x.clone().multiplyScalar(pz)), top=wp.y-0.14;
    block(par,wp.x-0.04,wp.z-0.04,wp.x+0.04,wp.z+0.04,0,top,al,null,false); block(par,wp.x-0.08,wp.z-0.08,wp.x+0.08,wp.z+0.08,0,0.012,al,null,false);}
  MEAS.awning+=W*L; if(P0.x>22.5) MEAS.main.awning+=W*L; AWN.push({g,L,W,N,bars,strips,SEG});}
function setAwnings(){const o=Math.min(1,Math.max(0,(+document.getElementById('tl').value||0)/100));
  for(const A of AWN){const Lo=0.12+o*(A.L-0.16), s0=A.L/A.N, zs=[0.14];
    for(let i=1;i<=A.N;i++) zs.push(Math.max(0.14+i*0.045,0.14+(Lo-0.14)*i/A.N));
    A.bars.forEach((b,i)=>{b.position.z=zs[i+1];});
    A.strips.forEach((m,k)=>{const za=zs[k], zb=zs[k+1], sp=zb-za, h=sp<s0*0.98?-Math.sqrt(Math.max(0,(s0/2)**2-(sp/2)**2)):-0.02, P=m.geometry.attributes.position;
      for(let j=0;j<=A.SEG;j++){const u=j/A.SEG, yy=-0.012+h*Math.sin(Math.PI*u), zz=za+sp*u; P.setXYZ(j*2,-A.W/2,yy,zz); P.setXYZ(j*2+1,A.W/2,yy,zz);}
      P.needsUpdate=true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();});}}
// toldo de palillería del patio (propuesta, no figura en el plano): se recoge contra la fachada de la cocina y los baños
makeAwning(G.site,new THREE.Vector3(15.45,2.95,5.09),new THREE.Vector3(15.45,2.75,0.31),new THREE.Vector3(-1,0,0),5.2,11,null);   // llega al muro opuesto, donde se fija; caída de 0,20 m (4 %)
setAwnings();
// sumidero sifónico de PVC gris en el centro del patio
const SUMP=(()=>{let A=0,X=0,Z=0; PATIO.forEach(([x,z],i)=>{const [a,b]=PATIO[(i+1)%PATIO.length], c=x*b-a*z; A+=c; X+=(x+a)*c; Z+=(z+b)*c;}); return [X/(3*A),Z/(3*A)];})();
const SUMC=[6.56,4.71];   // sumidero de la cochera, bajo la rueda trasera izquierda del coche oscuro
for(const [x0,z0,gr] of [[...SUMP,G.site],[...SUMC,G.ground]]){const s=new THREE.Group(); s.name='sumidero'; s.position.set(x0,gr===G.site?PDY:0.002,z0); gr.add(s); const pv=mat('#8b9094',{roughness:0.55}), dk=mat('#24272a',{roughness:0.9}), W=0.30;
 bx(s,W-0.02,0.004,W-0.02,0,0.003,0,dk); for(const k of [-1,1]){bx(s,W,0.012,0.025,0,0.006,k*(W/2-0.0125),pv); bx(s,0.025,0.012,W,k*(W/2-0.0125),0.006,0,pv);}
 for(let i=-5;i<=5;i++) bx(s,0.012,0.009,W-0.05,i*0.0225,0.0055,0,pv); bx(s,W-0.05,0.0095,0.014,0,0.0055,0,pv);}
const vegG=new THREE.Group(); root.add(vegG);
// macetón de olivo en el patio (ambientación)
{const pot=mat('#8d8f8c',{roughness:0.9}), bark=mat('#6b5a48',{roughness:0.95}), olive=new THREE.MeshStandardMaterial({color:'#7f8f68',roughness:0.95,flatShading:true,envMapIntensity:0.2});
 for(const [x,z] of [[13.15,0.80]]){const g=new THREE.Group(); g.position.set(x,PDY,z); vegG.add(g); cyl(g,0.24,0.19,0.42,0,0.21,0,pot,20); cyl(g,0.03,0.04,0.95,0,0.85,0,bark,8);
  for(let i=0;i<9;i++){const a=r2()*6.283, r=r2()*0.28, m=new THREE.Mesh(new THREE.IcosahedronGeometry(0.17+r2()*0.09,1),olive); m.position.set(Math.cos(a)*r,1.35+r2()*0.4,Math.sin(a)*r); m.castShadow=true; g.add(m);}}}
// ===== Números de la casa, retroiluminados, junto a las puertas de calle =====
const NUMS={plates:[],key:'rc24v-numeros-2'};
{let saved={}; try{saved=JSON.parse(localStorage.getItem(NUMS.key)||'{}')||{};}catch(e){}
 NUMS.val={cer:saved.cer??'24'};}
function numPlate(id,x,y,z,ry){
  const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; root.add(g);
  const W=0.34,H=0.2;
  const plate=new THREE.Mesh(new THREE.BoxGeometry(W,H,0.012),new THREE.MeshStandardMaterial({color:'#2b2d30',metalness:0.75,roughness:0.35,envMapIntensity:0.8})); plate.position.z=0.03; plate.castShadow=true; g.add(plate);
  for(const sx of [-1,1]) for(const sy of [-1,1]){const p=cyl(g,0.006,0.006,0.03,sx*(W/2-0.025),sy*(H/2-0.025),0.015,chromeM,8); p.rotation.x=Math.PI/2;}   // separadores: la placa flota 3 cm sobre el muro
  const cv=document.createElement('canvas'); cv.width=512; cv.height=300; const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(W*0.92,H*0.86),new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:'#ffd9a6',emissiveIntensity:1.5,transparent:true,roughness:0.4})); face.position.z=0.0375; g.add(face);
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(W*2.2,H*2.6),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0.6,fog:false})); halo.position.z=0.004; halo.renderOrder=2; g.add(halo);
  for(const m of [plate,face,halo]) m.userData.noCol=true;
  const P={id,cv,tex,face,halo}; NUMS.plates.push(P); drawNum(P); return P;}
function drawNum(P){const c=P.cv.getContext('2d'), t=String(NUMS.val[P.id]||'').trim()||'S/N'; c.clearRect(0,0,512,300);
  let fs=230; c.font=`600 ${fs}px "Helvetica Neue",Arial,sans-serif`; while(c.measureText(t).width>460&&fs>60){fs-=10; c.font=`600 ${fs}px "Helvetica Neue",Arial,sans-serif`;}
  c.fillStyle='#fff3e0'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(t,256,160); P.tex.needsUpdate=true;}
// ===== coches de la cochera: volumen, color y medidas reales de los dos modelos indicados por el cliente, sin logotipos ni matrícula =====
// s: L, W, H largo, ancho y alto sin retrovisores; wb batalla; fo voladizo delantero; R radio de rueda; top, roof, belt: siluetas [x desde el centro, y]; win: ventanillas laterales [x0,x1]
const plin=P=>x=>{if(x<=P[0][0]) return P[0][1]; for(let i=1;i<P.length;i++) if(x<=P[i][0]){const [a,b]=P[i-1],[c,d]=P[i], t=(x-a)/(c-a), m=k=>{const p=P[Math.max(0,k-1)], q=P[Math.min(P.length-1,k+1)]; return (q[1]-p[1])/(q[0]-p[0]);}, h=c-a, t2=t*t, t3=t2*t; return (2*t3-3*t2+1)*b+(t3-2*t2+t)*h*m(i-1)+(-2*t3+3*t2)*d+(t3-t2)*h*m(i);} return P[P.length-1][1];};
function coche(g,cx,cz,s){const gg=new THREE.Group(), DS=THREE.DoubleSide, {L,W,H,R}=s, L2=L/2, ra=R+0.065, wy=R, xf=L2-s.fo, xr=xf-s.wb;
 const paint=new THREE.MeshPhysicalMaterial({color:s.col,metalness:s.met,roughness:0.28,clearcoat:1,clearcoatRoughness:0.05,envMapIntensity:1.15,side:DS}), glass=new THREE.MeshPhysicalMaterial({color:'#0e141a',metalness:0.15,roughness:0.04,clearcoat:1,envMapIntensity:1.5,side:DS}), trim=new THREE.MeshStandardMaterial({color:'#17191b',roughness:0.72,envMapIntensity:0.25,side:DS}), seam=new THREE.MeshBasicMaterial({color:s.seam});
 const lamp=new THREE.MeshPhysicalMaterial({color:s.lamp,emissive:'#ffffff',emissiveIntensity:0.10,metalness:0.25,roughness:0.08,clearcoat:1,envMapIntensity:1.6,side:DS}), tail=new THREE.MeshPhysicalMaterial({color:'#9c1a14',emissive:'#5a0c08',emissiveIntensity:0.5,roughness:0.08,clearcoat:1,side:DS}), rimM=new THREE.MeshStandardMaterial({color:'#c3c8cc',metalness:0.85,roughness:0.26,envMapIntensity:1.1}), tireM=new THREE.MeshStandardMaterial({color:'#151617',roughness:0.85,envMapIntensity:0.15});
 const top=plin(s.top), roof=plin(s.roof), belt=plin(s.belt), xe=s.roof[0][0], xw=s.roof[s.roof.length-1][0];
 const hw=x=>{const u=x/L2, f=u>0?1-0.11*Math.pow(u,4)-0.0*u:1-0.07*Math.pow(-u,5); return W/2*f*Math.pow(Math.max(1-Math.pow(Math.abs(u),u>0?14:20),0),0.42);};
 const yBot=x=>{let y=s.sill+0.05*smst(0.86,1,x/L2)+0.07*smst(0.80,1,-x/L2); for(const w of [xf,xr]){const d=Math.abs(x-w); if(d<ra) y=Math.max(y,wy+Math.sqrt(ra*ra-d*d)*0.97);} return y;};
 // carrocería: costados con hombro y ligera inclinación hacia dentro
 const lower=(x,t)=>{const yb=yBot(x), yt=Math.max(top(x),yb+0.03), yc=(yb+yt)/2, sn=Math.sin(t), y=yc+(yt-yb)/2*sgp(sn,0.42), k=(y-s.sill)/(1.0-s.sill); return [y,hw(x)*sgp(Math.cos(t),0.34)*(1-0.035*Math.max(0,k-0.55)-0.02*Math.max(0,0.4-k)),yc];};
 const cabin=(x,t)=>{const yr=roof(x), y0=Math.min(top(x),yr)-0.05, sn=Math.sin(t), f=(sgp(sn,0.40)+1)/2, y=y0+(yr-y0)*f, w=hw(x)*(s.k0-s.k1*Math.max(0,(y-belt(x)))/(H-1.0)); return [y,w*sgp(Math.cos(t),0.30),(y0+yr)/2];};
 const add=(ge,m,c=true)=>{const me=new THREE.Mesh(ge,m); me.castShadow=c; me.receiveShadow=true; gg.add(me); return me;}, T0=-Math.PI/2, T1=Math.PI*1.5;
 add(loft(-L2,L2,170,T0,T1,64,lower),paint); add(loft(xe,xw,120,T0,T1,56,cabin),paint);
 add(loft(-L2,L2,170,-Math.PI/2-1.05,-Math.PI/2+1.05,14,lower,s.clad?1.008:1.003),trim);
 // parabrisas y luneta, sobre la propia superficie del habitáculo
 const [wa,wb]=s.ws, [ra0,rb0]=s.rw; add(loft(wa,wb,40,Math.PI/2-1.33,Math.PI/2+1.33,34,cabin,1,0.005),glass,false); add(loft(ra0,rb0,30,Math.PI/2-1.25,Math.PI/2+1.25,30,cabin,1,0.006),glass,false);
 // ventanillas: banda entre la línea de cintura y el techo, con montantes
 const side=(x,y)=>hw(x)*(s.k0-s.k1*Math.max(0,(y-belt(x)))/(H-1.0));
 for(const sz of [-1,1]){for(const [x0,x1,c0,c1] of s.win){const pos=[],idx=[],n=34,m=8; for(let i=0;i<=n;i++){const u=i/n, x=x0+(x1-x0)*u, lo=belt(x)+0.035, hi0=Math.min(roof(x)-0.085,s.wt(x)), hi=lo+Math.max(0.004,(hi0-lo)*Math.min(1,Math.pow(Math.min(1,u/(c0||1e-3)),0.55),Math.pow(Math.min(1,(1-u)/(c1||1e-3)),0.55))); for(let j=0;j<=m;j++){const y=lo+(hi-lo)*j/m; pos.push(x,y,sz*(side(x,y)+0.004));}} for(let i=0;i<n;i++) for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+1,c=a+m+1,d=c+1; idx.push(a,b,c,b,d,c);} const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setIndex(idx); ge.computeVertexNormals(); add(ge,glass,false);}
  // juntas de puertas, tiradores, retrovisores y molduras
  const line=(P,w=0.0045,m=seam)=>{const c=new THREE.CatmullRomCurve3(P.map(([x,y])=>new THREE.Vector3(x,y,sz*((y<belt(x)?lowZ(x,y):side(x,y))+0.001))),false,'catmullrom',0.1); add(new THREE.TubeGeometry(c,40,w,5,false),m,false);};
  for(const P of s.doors) line(P); for(const [x,y] of s.hnd){const h=rb(gg,0.17,0.026,0.026,x,y,sz*(lowZ(x,y)+0.012),paint,0.011,2); h.castShadow=false;}
  line([[s.win[s.win.length-1][0]+0.02,belt(s.win[s.win.length-1][0])+0.022],[(s.win[0][1]+s.win[s.win.length-1][0])/2,belt((s.win[0][1]+s.win[s.win.length-1][0])/2)+0.022],[s.win[0][1]-0.02,belt(s.win[0][1])+0.022]],0.009,trim);
  const mx=s.mir, mr=rb(gg,0.13,0.135,0.19,mx,belt(mx)+0.10,sz*(hw(mx)+0.075),paint,0.05,4); mr.rotation.y=sz*0.12; bx(gg,0.05,0.03,0.10,mx+0.01,belt(mx)+0.035,sz*(hw(mx)-0.01),trim); bx(gg,0.004,0.10,0.15,mx-0.066,belt(mx)+0.10,sz*(hw(mx)+0.075),glass);
  if(s.rails){const c=new THREE.CatmullRomCurve3([[0.05,roof(0.05)-0.02],[-0.10,H-0.012],[-0.7,H-0.004],[-1.35,roof(-1.35)+0.028],[-1.55,roof(-1.55)-0.012]].map(([x,y])=>new THREE.Vector3(x,y,sz*(hw(-0.6)*0.80)))); add(new THREE.TubeGeometry(c,40,0.014,8,false),trim);}
  // faros y pilotos: piezas ajustadas a la esquina de la carrocería
  for(const [a,b,t0,t1,m] of [[...s.hl,lamp],[...s.tl,tail]]) add(loft(a,b,18,sz>0?t0:Math.PI-t1,sz>0?t1:Math.PI-t0,10,lower,1.006),m,false);
  const fg0=cyl(gg,0.05,0.05,0.02,xT(0.60)+0.002,s.fogY,sz*0.60,lamp,22); fg0.rotation.z=Math.PI/2;}
 function lowZ(x,y){const yb=yBot(x), yt=top(x), yc=(yb+yt)/2, q=Math.min(0.999,Math.abs((y-yc)/((yt-yb)/2))), sn=Math.pow(q,1/0.42), cs=Math.sqrt(1-sn*sn), k=(y-s.sill)/(1.0-s.sill); return hw(x)*Math.pow(cs,0.34)*(1-0.035*Math.max(0,k-0.55)-0.02*Math.max(0,0.4-k));}
 function xB(z){let x=L2; for(let i=0;i<200&&hw(-x)<Math.abs(z)/0.93;i++) x-=0.004; return x;}
 function xT(z){let x=L2; for(let i=0;i<200&&hw(x)<Math.abs(z)/0.93;i++) x-=0.004; return x;}
 // frontal y zaga: calandra, tomas y paragolpes, sin emblemas
 const gy=s.gr[0]; rb(gg,0.05,s.gr[1],s.gr[2],xT(s.gr[2]/2)-0.012,gy,0,trim,0.02,3); for(let i=1;i<=s.gr[3];i++) bx(gg,0.012,0.010,s.gr[2]*0.94,xT(s.gr[2]/2)+0.012,gy-s.gr[1]/2+s.gr[1]*i/(s.gr[3]+1),0,s.grM==='cr'?chromeM:trim);
 rb(gg,0.05,s.lo[1],s.lo[2],xT(s.lo[2]/2)-0.012,s.lo[0],0,trim,0.03,3); rb(gg,0.012,0.10,0.50,xT(0.25)+0.016,s.pl[0],0,'#ececE8',0.006,1); rb(gg,0.012,0.10,0.50,-xB(0.25)-0.012,s.pl[1],0,'#ececE8',0.006,1); if(s.clad){rb(gg,0.06,0.17,1.30,-xB(0.65)+0.004,0.42,0,trim,0.03,3);}
 if(!s.clad){const a=xe+0.05, sp=rb(gg,0.15,0.022,hw(xe)*1.30,s.sp[0],s.sp[1],0,paint,0.012,2); sp.rotation.z=s.sp[2]; void a;} const an=cyl(gg,0.004,0.006,0.36,s.sp[0]+0.42,H+0.12,0,trim,6); an.rotation.z=0.75;
 // interior de los pasos y ruedas de cinco radios
 for(const x of [xf,xr]) for(const sz of [-1,1]){const w=new THREE.Group(); w.position.set(x,wy,sz*(s.tr/2)); gg.add(w); const rw=s.rim, tw=s.tw/2, tp=[[rw,-tw],[R-0.035,-tw-0.004],[R-0.008,-tw+0.03],[R,0],[R-0.008,tw-0.03],[R-0.035,tw+0.004],[rw,tw]].map(p=>new THREE.Vector2(p[0],p[1])), t=new THREE.Mesh(new THREE.LatheGeometry(tp,44),tireM); t.rotation.x=Math.PI/2; t.castShadow=true; w.add(t);
  const dk=cyl(w,rw-0.01,rw-0.01,0.10,0,0,-sz*0.02,mat('#2d2f31',{metalness:0.4,roughness:0.6}),30); dk.rotation.x=Math.PI/2; const di=cyl(w,rw*0.68,rw*0.68,0.02,0,0,sz*0.045,mat('#8f9499',{metalness:0.8,roughness:0.35}),30); di.rotation.x=Math.PI/2;
  const f=new THREE.Group(); f.position.z=sz*(tw-0.02); w.add(f); f.add(new THREE.Mesh(new THREE.TorusGeometry(rw-0.008,0.014,10,44),rimM));
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5+Math.PI/2, sh=new THREE.Shape(), r0=0.035, r1=rw-0.012, a0=s.spk[0], a1=s.spk[1]; [[r0,-a0],[r1*0.55,-a1*0.62],[r1,-a1],[r1,a1],[r1*0.55,a1*0.62],[r0,a0]].forEach(([r,k],i)=>{const X=r, Y=k; i?sh.lineTo(X,Y):sh.moveTo(X,Y);}); const ge=new THREE.ExtrudeGeometry(sh,{depth:0.022,bevelEnabled:true,bevelSize:0.004,bevelThickness:0.004,bevelSegments:2}), m=new THREE.Mesh(ge,rimM); m.rotation.z=a; m.position.z=-0.011-sz*0.006; f.add(m);}
  const hb=cyl(f,0.042,0.042,0.036,0,0,0,rimM,22); hb.rotation.x=Math.PI/2;
  const ar=new THREE.Mesh(new THREE.CylinderGeometry(ra-0.01,ra-0.01,0.34,28,1,true,0,Math.PI),trim); ar.rotation.x=Math.PI/2; ar.rotation.y=Math.PI/2; ar.position.set(x,wy,sz*(W/2-0.20)); gg.add(ar);
  if(s.clad){const c=[]; for(let i=0;i<=24;i++){const a=i/24*Math.PI, X=x+Math.cos(a)*(ra+0.012), Y=wy+Math.sin(a)*(ra+0.012); c.push(new THREE.Vector3(X,Y,sz*(lowZ(X,Math.max(Y,yBot(X)+0.02))+0.002)));} add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),48,0.024,8,false),trim);}}
 const und=bx(gg,L*0.86,0.06,W*0.70,0,s.sill+0.02,0,trim); void und; const sd=new THREE.Mesh(new THREE.PlaneGeometry(L+0.3,W+0.3),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:0.22,depthWrite:false})); sd.rotation.x=-Math.PI/2; sd.position.y=0.012; gg.add(sd);
 gg.position.set(cx,0,cz); g.add(gg); return gg;}
// crossover de cinco puertas, azul oscuro metalizado: 4.315 × 1.783 × 1.606 mm, batalla 2.631 mm
const COCHE_A={L:4.315,W:1.783,H:1.606,wb:2.631,fo:0.865,R:0.343,rim:0.222,tw:0.215,tr:1.545,sill:0.27,col:'#10163f',met:0.55,seam:'#05070f',lamp:'#dfe7ec',clad:1,rails:1,k0:0.955,k1:0.155,
 top:[[-2.158,0.98],[-2.02,1.08],[-1.5,1.13],[-0.5,1.09],[0.5,1.055],[1.02,1.05],[1.45,0.985],[1.85,0.88],[2.05,0.76],[2.158,0.62]], roof:[[-2.08,1.03],[-1.98,1.20],[-1.80,1.43],[-1.55,1.525],[-1.0,1.578],[-0.45,1.592],[0.0,1.555],[0.30,1.44],[0.72,1.22],[1.08,1.045]], belt:[[-2.0,1.175],[-1.4,1.145],[-0.5,1.09],[0.5,1.05],[1.1,1.03]],
 ws:[0.20,1.03],rw:[-1.99,-1.72],wt:x=>1.50,win:[[-0.30,0.70,0,0.62],[-1.20,-0.38,0.10,0],[-1.62,-1.29,0.75,0]],doors:[[[0.72,1.02],[0.76,0.80],[0.74,0.42]],[[-0.34,1.48],[-0.34,1.08],[-0.35,0.42]],[[-1.24,1.12],[-1.14,0.86],[-0.93,0.62],[-0.90,0.42]],[[0.74,0.42],[-0.05,0.41],[-0.90,0.42]]],hnd:[[-0.18,0.93],[-1.02,0.965]],mir:0.66,
 hl:[1.62,2.09,0.16,0.80],tl:[-2.10,-1.80,0.10,0.95],fogY:0.40,gr:[0.72,0.13,0.72,3],grM:'cr',lo:[0.44,0.13,1.0],pl:[0.56,0.80],sp:[-1.74,1.475,0.35],spk:[0.030,0.040]};
// compacto deportivo de tres puertas, blanco: 4.290 × 1.753 × 1.435 mm, batalla 2.614 mm
const COCHE_B={L:4.290,W:1.753,H:1.435,wb:2.614,fo:0.885,R:0.316,rim:0.222,tw:0.215,tr:1.50,sill:0.19,col:'#e4e6e6',met:0.0,seam:'#7e8386',lamp:'#7f8a92',clad:0,rails:0,k0:0.955,k1:0.175,
 top:[[-2.145,0.88],[-2.02,0.985],[-1.5,1.005],[-0.5,0.965],[0.5,0.925],[1.02,0.91],[1.45,0.845],[1.82,0.745],[2.03,0.64],[2.145,0.52]], roof:[[-2.06,0.955],[-1.88,1.09],[-1.60,1.235],[-1.15,1.345],[-0.65,1.408],[-0.20,1.420],[0.10,1.375],[0.42,1.245],[0.80,1.055],[1.12,0.905]], belt:[[-2.0,1.035],[-1.3,1.005],[-0.5,0.955],[0.5,0.915],[1.1,0.89]],
 ws:[0.26,1.08],rw:[-1.93,-1.50],wt:x=>1.335,win:[[-0.52,0.78,0,0.62],[-1.42,-0.60,0.80,0]],doors:[[[0.80,0.89],[0.84,0.66],[0.80,0.33]],[[-0.56,1.33],[-0.57,0.95],[-0.55,0.55],[-0.48,0.33]],[[0.80,0.33],[0.15,0.32],[-0.48,0.33]]],hnd:[[-0.36,0.83]],mir:0.72,
 hl:[1.52,2.06,0.18,0.85],tl:[-2.09,-1.78,0.12,0.95],fogY:0.36,gr:[0.565,0.10,0.86,1],grM:'cr',lo:[0.36,0.14,1.05],pl:[0.46,0.62],sp:[-1.46,1.288,0.42],spk:[0.026,0.038]};
numPlate('cer',-0.025,2.36,(5.31+5.80)/2,-Math.PI/2);   // C/ Cerrillo, entre la puerta de la cochera y la de entrada
function setNumK(k){for(const P of NUMS.plates){P.face.material.emissiveIntensity=0.35+2.2*k; P.halo.material.opacity=0.75*k;}}
// ===== Edificios vecinos simulados: huellas y número de plantas del Catastro (planta de la cartografía, alturas supuestas de 3,1 m por planta) =====
const ctxG=new THREE.Group(); satG.add(ctxG); ctxG.userData.items=[];
const nbG=new THREE.Group(); nbG.name='edificios vecinos simulados'; root.add(nbG);
const NB_BOX=[];   // volúmenes para el cálculo de sombras sobre la fotovoltaica: [x0,x1,y0,y1,z0,z1]
{const tr=(c,o,r=1)=>new THREE.MeshStandardMaterial({color:c,transparent:true,opacity:o,roughness:r,envMapIntensity:0.3,side:THREE.DoubleSide}), gh=tr('#b4b8bb',0.55), ghR=tr('#999ea2',0.62), dk=tr('#6d7378',0.70,0.7), rc=tr('#c6c9cb',0.60), rj=tr('#4f5559',0.80,0.6);   // todo en gris traslúcido, cubiertas incluidas
 const mesh=(v,m)=>{const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(v.flat(),3)); ge.computeVertexNormals(); const me=new THREE.Mesh(ge,m); me.castShadow=true; me.receiveShadow=true; nbG.add(me);}, q=(a,b,c,d)=>[a,b,c,a,c,d], at=(p,y)=>[p[0],y,p[1]];
 for(const N of NB_DEF){const {he,P}=N, [A,B,C,D]=P, X=P.map(p=>p[0]), Z=P.map(p=>p[1]), z0=Math.min(...Z)+0.1, z1=Math.max(...Z)-0.1, xa=Math.min(...X)+0.1, xb=Math.max(...X)-0.1;
  if(N.za!=null){   // un agua: lado alto en la medianera, caída al patio
   const h=p=>he+0.20*(3.45-Math.min(3.45,Math.abs(p[1]-N.za))), T=p=>at(p,h(p)), e=(p,o)=>[p[0]+(p[0]-o[0])*0.05,h(p)+0.03-0.05*(h(o)-h(p)),p[1]+(p[1]-o[1])*0.05];
   for(const [a,b] of [[A,B],[B,C],[C,D],[D,A]]) mesh(q(at(a,0),at(b,0),T(b),T(a)),gh);
   mesh(q(at(A,h(A)+0.03),at(B,h(B)+0.03),e(C,B),e(D,A)),ghR); const m=(z0+z1)/2; NB_BOX.push([xa,xb,0,(h(A)+he)/2,z0,z1]); void m; continue;}
  const {hr}=N, mid=(p,r,t)=>[p[0]+(r[0]-p[0])*t,p[1]+(r[1]-p[1])*t], R0=mid(A,D,0.52), R1=mid(B,C,0.52), al=N.al||0.18;
  mesh([...q(at(A,0),at(B,0),at(B,he),at(A,he)),...q(at(C,0),at(D,0),at(D,he),at(C,he)),...q(at(D,0),at(A,0),at(A,he),at(D,he)),at(A,he),at(R0,hr),at(D,he),...q(at(B,0),at(C,0),at(C,he),at(B,he)),at(B,he),at(C,he),at(R1,hr)],gh);
  const ov=(p,r,e)=>{const L=Math.hypot(p[0]-r[0],p[1]-r[1]); return [p[0]+(p[0]-r[0])/L*e,he+0.03-e*(hr-he)/L,p[1]+(p[1]-r[1])/L*e];}, r0=at(R0,hr+0.03), r1=at(R1,hr+0.03), ef=N.pet?0:al;
  mesh([...q(ov(A,R0,ef),ov(B,R1,ef),r1,r0),...q(ov(C,R1,0.18),ov(D,R0,0.18),r0,r1)],ghR);
  for(let k=0;k<6;k++){const t=(k+0.5)/6, f=t<0.52?t/0.52:(1-t)/0.48; NB_BOX.push([xa+(xb-xa)*k/6,xa+(xb-xa)*(k+1)/6,0,he+(hr-he)*f,z0,z1]);}
  // fachada: caja de largo w, centrada en s a lo largo del frente, que sobresale de o0 a o1 hacia la calle
  const L=Math.hypot(B[0]-A[0],B[1]-A[1]), ux=(B[0]-A[0])/L, uz=(B[1]-A[1])/L, nx=-uz, nz=ux, ry=Math.atan2(-uz,ux), F=(s,w,y0,y1,o0,o1,m)=>{const o=(o0+o1)/2, me=new THREE.Mesh(new THREE.BoxGeometry(w,y1-y0,o1-o0),m); me.position.set(A[0]+ux*s+nx*o,(y0+y1)/2,A[1]+uz*s+nz*o); me.rotation.y=ry; nbG.add(me); return me;};
  if(N.pet) F(L/2,L,he,N.pet,-0.25,0,gh).castShadow=true; if(N.pet) F(L/2,L,N.pet,N.pet+0.06,-0.28,0.05,ghR);
  if(N.zoc){let s=0; const ds=(N.H||[]).filter(h=>h[2]===0).sort((a,b)=>a[0]-b[0]); for(const h of [...ds,[L+0.5,1]]){const b=Math.min(L,h[0]-h[1]/2); if(b>s) F((s+b)/2,b-s,0,N.zoc,0,0.04,rc); s=h[0]+h[1]/2;}}
  if(N.al) for(let s=0.25;s<L;s+=0.55) F(s,0.12,he-0.28,he-0.08,0,N.al-0.08,rc);   // canecillos del alero
  const H=N.H||[[L*0.5,0.95,0,2.15,0],[L*0.2,1.1,1.0,2.2,0],L>8.5?[L*0.8,2.6,0,2.5,0]:[L*0.8,1.1,1.0,2.2,0],...[0.2,0.5,0.8].map(f=>[L*f,1.0,3.75,4.85,0])];
  for(const [s,w,a,b,r] of H){F(s,w,a,b,0,0.03,dk); const e=w>0.3?0.1:0; if(e){F(s,w+2*e,b,b+e,0,0.02,rc); for(const k of [-1,1]) F(s+k*(w+e)/2,e,a,b,0,0.02,rc);}
   if(r){for(let u=-w/2;u<=w/2+0.01;u+=w/9) F(s+u,0.014,a-0.05,b+0.05,0.10,0.114,rj); for(let v=a;v<=b+0.01;v+=(b-a)/8) F(s,w,v,v+0.014,0.10,0.114,rj);}}
  for(const [a,b,y,vo] of N.B||[]){F((a+b)/2,b-a,y-0.22,y,0,vo,gh).castShadow=true; const n=Math.round((b-a)/0.14); for(let i=0;i<=n;i++) F(a+0.02+(b-a-0.04)*i/n,0.016,y,y+0.98,vo-0.05,vo-0.034,rj);
   for(const v of [0.04,0.22,0.98]) F((a+b)/2,b-a,y+v,y+v+0.03,vo-0.06,vo-0.02,rj); for(const s of [a+0.02,b-0.02]){F(s,0.03,y+0.98,y+1.01,0,vo-0.02,rj); F(s,0.03,y+0.04,y+0.07,0,vo-0.02,rj); for(let o=0.1;o<vo-0.06;o+=0.13) F(s,0.016,y,y+0.98,o,o+0.016,rj);}}}}
function placeCtx(){}

// ===== Recercos =====
const RC=mat('#aeb1b1',{roughness:0.85,envMapIntensity:0.25});   // recercos y zócalo en gris medio
function recerco(gr,floor,xf,dir,a,b,y0,y1,bottom){   // muro paralelo a Z con cara exterior en x=xf, mirando a dir (±1); hueco [a,b] × [y0,y1]
  const t=0.02, W=0.28, xa=dir>0?xf:xf-t, xb=dir>0?xf+t:xf, B=(z0,z1,ya,yb)=>block(gr,xa,z0,xb,z1,ya,yb,RC,floor,false);
  B(a-W,a,y0,y1); B(b,b+W,y0,y1); B(a-W,b+W,y1,y1+W);}
const HG=2.60, HE=2.60;   // alturas supuestas de los huecos de cochera y entrada
// fachada de la vivienda: conjunto de entrada a 20 cm del muro de la cochera y ventana del recibidor a 20 cm de la entrada y de la medianera
const ENT={a:5.80,b:7.42,d0:6.18,d1:7.06}, VREC={a:7.62,b:8.40,y0:1.00,y1:HE};
for(const [a,b,y0,y1] of [[2.02,2.30,0,HG],[5.31,ENT.a,0,HG],[ENT.b,VREC.a,0,HG],[VREC.b,PS,0,HG],[2.02,PS,HG,HG+0.28]]) block(G.ground,-0.02,a,0,b,y0,y1,RC,'g',false);   // recercos unidos en una sola banda
for(const [a,b] of [[PN,2.02],[VREC.a,VREC.b]]) block(G.ground,-0.02,a,0,b,0,1.0-HY-(a>7?0.03:0),RC,'g',false);   // zócalo de 1 m de altura, del color de los recercos
block(G.upper,-0.03,PN,0,PS,5.16,5.34,RC,'u',false);   // imposta bajo el alero
// cortes de materiales para las plantas
renderer.localClippingEnabled=true;
const chamClip=new THREE.Plane(new THREE.Vector3(0,-1,0),1000);
const chamMat=tri(T_PLASTER,1/3,{color:'#ffffff',roughness:0.94,clippingPlanes:[chamClip],clipShadows:true},true);
const chamEdge=new THREE.LineBasicMaterial({color:'#6b655c',transparent:true,opacity:0.5,clippingPlanes:[chamClip]}); chamEdge.visible=false;
const celG=new THREE.Group(); G.fence.add(celG);

// ---------- prisma de planta poligonal recortable por la altura de corte ----------
function prism(gr,pts,y0,y1,m,floor){const sh=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z))), ge=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false}); ge.rotateX(-Math.PI/2); ge.translate(0,-0.5,0);
  const me=new THREE.Mesh(ge,m); me.scale.y=y1-y0; me.position.y=(y0+y1)/2; me.castShadow=true; me.receiveShadow=true; me.add(new THREE.LineSegments(new THREE.EdgesGeometry(ge),edgeMat)); me.userData={y0,y1,floor}; if(floor) CUT.push(me); gr.add(me); return me;}
const PRISMS=[];   // muros inclinados, para los planos en DXF y SVG

// ---------- planta baja ----------
const WS=0.20, WY=z=>3.50+WS*(z-5.11);   // cubierta del cuerpo trasero: a un agua, del 20 %, desde la medianera sureste hacia el patio; cara inferior del panel
const WT=0.08, WL=(PS-5.11)*Math.hypot(1,WS);
const g=G.ground, HF=3.50;   // cara inferior del forjado del altillo
const FT=2.73, KFT=2.73, fceilM=new THREE.MeshStandardMaterial({color:'#f8f7f3',roughness:0.95,side:THREE.DoubleSide}), ceilM=mat('#f8f7f3',{roughness:0.95});
// muro de la parcela colindante: gris traslúcido, con el revestimiento propio por la cara interior
const nbM=new THREE.MeshStandardMaterial({color:'#b4b8bb',transparent:true,opacity:0.55,roughness:1,envMapIntensity:0.3});
function nbWall(gr,x0,x1,s,y0,y1,fl,m=wallMat){const a=s<0?0:PS, b=s<0?PN:PZ; wall(gr,x0,a,x1,b,y0,y1,[],fl,nbM); MEAS.walls[MEAS.walls.length-1].nb=true; s<0?block(gr,x0,PN-0.015,x1,PN,y0,y1,m,fl,false):block(gr,x0,PS,x1,PS+0.015,y0,y1,m,fl,false);}
// fachada a C/ Cerrillo (0,50 m), entre las medianeras de las parcelas colindantes (0,30 m)
wall(g,0,PN,0.50,PS,0,HF,[{a:2.30,b:5.31,y0:0,y1:HG},{a:ENT.a,b:ENT.b,y0:0,y1:HE},{...W(VREC.a,VREC.b,VREC.y0,VREC.y1),own:true}]);
nbWall(g,0,12.75,-1,0,HF,'g'); nbWall(g,0,12.75,1,0,HF,'g'); nbWall(g,12.75,XBO(PS)+0.04,1,0,WY(8.60),'g');   // la medianera sube hasta la parte alta de la cubierta del cuerpo trasero
// carpintería de entrada: puerta central de 0,88 m y dos fijos de vidrio translúcido: pasa la luz, no la vista
const entMat=matteGlass;
{const B=(z0,z1,y0,y1,m,t=0.07)=>block(g,0.44-t/2,z0,0.44+t/2,z1,y0,y1,m,'g',false);
 for(const [a,b] of [[ENT.a,ENT.d0],[ENT.d1,ENT.b]]){B(a+0.05,b-0.05,0.08,HE-0.05,entMat,0.024); B(a,a+0.05,0,HE,frameMat); B(b-0.05,b,0,HE,frameMat); B(a+0.05,b-0.05,0,0.08,frameMat); B(a+0.05,b-0.05,HE-0.05,HE,frameMat);}
 B(ENT.d0,ENT.d1,2.29,2.35,frameMat); B(ENT.d0,ENT.d1,2.35,HE-0.05,entMat,0.024); B(ENT.d0,ENT.d1,HE-0.05,HE,frameMat);}
// ventana oscilante del recibidor: marco fijo, hoja abatible sobre el lado inferior y reja enrasada con la fachada, por fuera de la persiana
const VOSC=new THREE.Group(); VOSC.name='hoja oscilante del recibidor'; G.ground.add(VOSC);
{const {a,b,y0,y1}=VREC, c=0.455, f=0.05, B=(xa,xb,za,zb,ya,yb,m)=>block(g,xa,za,xb,zb,ya,yb,m,'g',false), FX=(za,zb,ya,yb)=>B(c-0.035,c+0.035,za,zb,ya,yb,frameMat);
 FX(a,b,y0,y0+f); FX(a,b,y1-f,y1); FX(a,a+f,y0+f,y1-f); FX(b-f,b,y0+f,y1-f); B(-0.04,c-0.035,a,b,y0-0.04,y0+0.005,sillMat);   // carpintería enrasada con el interior; vierteaguas en todo el fondo del hueco
 const w=b-a-2*f-0.006, h=y1-y0-2*f-0.006, s=0.055; VOSC.position.set(c+0.012,y0+f+0.003,(a+b)/2);
 bx(VOSC,0.06,s,w,0,s/2,0,frameMat); bx(VOSC,0.06,s,w,0,h-s/2,0,frameMat); for(const k of [-1,1]) bx(VOSC,0.06,h-2*s,s,0,h/2,k*(w/2-s/2),frameMat); bx(VOSC,0.024,h-2*s,w-2*s,0,h/2,0,glassMat).castShadow=false;
 bx(VOSC,0.02,0.03,0.12,0.045,h-s/2,0,chromeM);   // maneta en el travesaño superior
 // reja de forja: bastidor, dos cenefas de anillas, barrotes cuadrados torsionados y lisos alternos con nudos, y volutas a los lados del barrote central
 const rm=mat('#33383c',{metalness:0.55,roughness:0.46}), n=8, x=0.050, W=b-a, dz=W/n, add=(ge,y,z)=>{const m=new THREE.Mesh(ge,rm); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; g.add(m); return m;};
 const R1=y0+0.045, R2=R1+dz+0.012, R4=y1-0.045, R3=R4-dz-0.012, ym=(R2+R3)/2, H=R3-R2;
 for(const y of [R1,R2,R3,R4]) B(x-0.009,x+0.009,a,b,y-0.006,y+0.006,rm); for(const z of [a+0.006,b-0.006]) B(x-0.009,x+0.009,z-0.006,z+0.006,R1,R4,rm);
 const ring=new THREE.TorusGeometry(dz/2-0.005,0.005,10,36); ring.rotateY(Math.PI/2); for(let i=0;i<n;i++) for(const y of [(R1+R2)/2,(R3+R4)/2]) add(ring,y,a+dz*(i+0.5));
 const bar=tw=>{const q=new THREE.BoxGeometry(0.013,H,0.013,1,tw?120:1,1).toNonIndexed(), p=q.attributes.position; if(tw) for(let i=0;i<p.count;i++){const y=p.getY(i), t=Math.min(1,Math.max(0,(y+0.40)/0.80))*Math.PI*7, c1=Math.cos(t), s1=Math.sin(t), X=p.getX(i), Z=p.getZ(i); p.setX(i,X*c1-Z*s1); p.setZ(i,X*s1+Z*c1);} q.computeVertexNormals(); return q;}, bT=bar(true), bL=bar(false), knob=new THREE.SphereGeometry(0.0165,18,12), col=new THREE.BoxGeometry(0.021,0.012,0.021);
 for(let i=1;i<n;i++){const z=a+dz*i, t=i%2===1; add(t?bT:bL,ym,z); if(t) for(const k of [-1,1]) add(col,ym+k*0.42,z); else if(i!==n/2){add(knob,ym,z); for(const k of [-1,1]) add(col,ym+k*0.026,z);}}
 // voluta en C: dos espirales unidas por un tramo curvo, apoyada en el barrote central
 const vol=sg=>{const P=[], r=0.036, h=0.118, N=26; for(let i=0;i<=N;i++){const u=i/N, t=-Math.PI*2.6*(1-u), q=0.007+(r-0.007)*u; P.push([r-q*Math.cos(t),h-r+q*Math.sin(-t)]);} const L=P.length, M=P.slice().reverse().map(([p,q])=>[p,-q]); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3([...P,...M].map(([p,q])=>new THREE.Vector3(0,q,sg*p))),150,0.0048,8,false);};
 for(const sg of [-1,1]) add(vol(sg),ym,a+W/2+sg*0.011); for(const k of [-1,0,1]) add(col,ym+k*0.055,a+W/2);}
// cochera: separación con salón y con dormitorio y baño
wall(g,0.50,5.38,8.80,5.60,0,HF,[{a:0.94-0.276,b:0.94+0.276,y0:1.33,y1:2.00},D(1.38,2.25)]);   // la puerta queda junto a la celosía y se abre sobre ella
{const w=MEAS.walls[MEAS.walls.length-1]; w.ops=w.ops.filter(o=>o.b>1.3); block(g,0.94-0.276,5.38,0.94+0.276,5.498,1.33,2.00,wallMat,'g',false);}   // nicho de 10 cm para el cuadro eléctrico: detrás quedan 12 cm de fábrica hacia la cochera
wall(g,8.57,0.30,8.80,5.38,0,HF);
// muro posterior del cuerpo de dos alturas, con las ventanas de dormitorio y distribuidor al patio
wall(g,12.50,0.30,12.75,5.11,0,HF,[W(1.37,2.56,1.00,2.14),W(3.61,5.00,0.12,2.14)]);
// fachada del cuerpo trasero al patio
wall(g,12.50,5.11,XBI(5.235),5.36,0,HF,[D(12.78,13.65,2.14),W(13.91,15.11,1.10,2.14),D(16.20,17.07,2.14),{...W(17.14,17.73,1.10,2.14),frost:true},{...W(18.01,18.63,1.10,2.14),frost:true},D(18.82,19.72,2.14)]);
wall(g,15.94,5.36,16.15,8.60,0,HF); wall(g,17.80,5.36,17.90,8.60,0,HF);
// baño 1 y dormitorio
wall(g,8.80,3.14,10.42,3.24,0,HF); wall(g,10.42,3.14,10.54,5.50,0,HF,[D(3.55,4.40)]); wall(g,8.80,5.38,10.42,5.50,0,HF-0.29);
// IPE 270 bajo la losa, sobre el baño 1 y el paso del distribuidor: del muro de 22 cm al muro del patio, oculto por el falso techo
{const m=mat('#7b3a2a',{metalness:0.3,roughness:0.6}); for(const [w,a,b] of [[0.135,HF-0.0102,HF],[0.135,HF-0.27,HF-0.2598],[0.0066,HF-0.2598,HF-0.0102]]) block(g,8.60,5.49-w/2,12.70,5.49+w/2,a,b,m,'g',false);}
wall(g,10.54,3.41,12.50,3.51,0,HF,[D(11.61,12.46)]);
// muro de fondo inclinado: alto en la lavandería y bajo en el patio
{const seg=(z0,z1)=>[[XBI(z0),z0],[XBO(z0),z0],[XBO(z1),z1],[XBI(z1),z1]], L=(z0,z1)=>(z1-z0)*Math.hypot(1,0.4554);
 for(const [gr,z0,z1,h,m,fl] of [[g,5.11,PS,HF,wallMat,'g'],[G.fence,PN,5.11,PMH,fenceMat,'f']]){const p=seg(z0,z1); prism(gr,p,fl==='f'?PDY:0,h,m,fl); PRISMS.push({p,h,fl}); MEAS.slant=MEAS.slant||[]; MEAS.slant.push({len:L(z0,z1),h:fl==='g'?(HF+WY(PS))/2:h-PDY,fl});}
 const cu=(x,zz,yy)=>[x(zz),yy,zz], v=[], Q=(a,b,c,d)=>v.push(...a,...b,...c,...a,...c,...d); for(const x of [XBI,XBO]) v.push(...cu(x,5.11,HF),...cu(x,PS,HF),...cu(x,PS,WY(PS))); Q(cu(XBI,PS,HF),cu(XBO,PS,HF),cu(XBO,PS,WY(PS)),cu(XBI,PS,WY(PS)));   // cuña del muro de fondo bajo la cubierta inclinada
 const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); ge.computeVertexNormals(); const wm=wallMat.clone(); wm.side=THREE.DoubleSide; wm.onBeforeCompile=wallMat.onBeforeCompile; wm.customProgramCacheKey=wallMat.customProgramCacheKey; const wq=new THREE.Mesh(ge,wm); wq.castShadow=wq.receiveShadow=true; G.wingTop.add(wq);
 const cp=[[XBI(PN)-0.03,PN],[XBO(PN)+0.03,PN],[XBO(5.11)+0.03,5.11],[XBI(5.11)-0.03,5.11]]; prism(G.fence,cp,PMH,PMH+0.05,TM.stone,'f');}
nbWall(G.fence,12.75,XBI(0.15),-1,PDY,PMH,'f',fenceMat); block(G.fence,12.75,-0.03,XBI(0.15),0.33,PMH,PMH+0.05,TM.stone,'f',false);
// correas ZF de la cubierta del cuerpo trasero, paralelas a la medianera: apoyan sobre el cargadero comedor–cocina, el muro cocina–baño 2 y el muro trasero medianero
const CORW=[5.47,6.47,7.47,8.47], CWX=16.045;
{const zm=mat('#a9b0b5',{metalness:0.65,roughness:0.38}); for(const z of CORW){const p=new THREE.Group(), xa=12.54, xb=XBI(z)+0.18, L=xb-xa; p.position.set((xa+xb)/2,WY(z)-0.062,z); p.rotation.x=-Math.atan(WS); G.wingTop.add(p); bx(p,L,0.12,0.004,0,0,0,zm); bx(p,L,0.004,0.05,0,0.058,0.025,zm); bx(p,L,0.004,0.05,0,-0.058,-0.025,zm);}
 const sh=new THREE.Shape([[5.36,HF],[PS,HF],[PS,WY(PS)],[5.36,WY(5.36)]].map(([z,y])=>new THREE.Vector2(-z,y))), ge=new THREE.ExtrudeGeometry(sh,{depth:0.21,bevelEnabled:false}); ge.rotateY(Math.PI/2); const m=new THREE.Mesh(ge,wallMat); m.position.x=15.94; m.castShadow=m.receiveShadow=true; G.wingTop.add(m);}   // el muro cocina–baño 2 sube hasta las correas
// celosía de lamas de madera que separa el recibidor del salón (trazo discontinuo del plano), con paso libre de 1,20 m hasta la medianera
{const m=woodM('#b58d62'); const ze=PS-1.20, n=17; for(let i=0;i<n;i++) bx(G.gfurn,0.05,2.70,0.035,2.33,1.35,5.6375+(ze-0.0175-5.6375)*i/(n-1),m); bx(G.gfurn,0.06,0.05,ze-5.61,2.33,0.025,(ze+5.61)/2,m);}
FURN.push({t:'macetero',x0:2.30,x1:2.63,z0:5.62,z1:7.40,back:'n',fl:'pb'});   // celosía y macetero: cuentan como obstáculo en el plano
// macetero rectangular y enredadera por la cara del salón, sujeta a la trasera de las lamas: tupida abajo y más suelta arriba, para dar intimidad y dejar pasar la luz
{const P=new THREE.Group(); P.name='macetero con enredadera'; G.gfurn.add(P); let sd=7; const rn=()=>{sd=(sd*16807)%2147483647; return sd/2147483647;}, z0=5.66, z1=PS-1.20, L=z1-z0, zc=(z0+z1)/2, xa=2.385, w=0.24, xc=xa+w/2, h=0.42;
 const pot=mat('#3b4045',{roughness:0.62,metalness:0.12}), lip=mat('#2f3337',{roughness:0.55,metalness:0.15}), soil=mat('#3a2a1e',{roughness:1}), stem=mat('#5b6b35',{roughness:0.85});
 bx(P,w-0.03,0.03,L-0.05,xc,0.015,zc,lip); for(const k of [-1,1]){bx(P,0.018,h-0.03,L,xc+k*(w/2-0.009),0.03+(h-0.03)/2,zc,pot); bx(P,w-0.036,h-0.03,0.018,xc,0.03+(h-0.03)/2,zc+k*(L/2-0.009),pot); bx(P,0.03,0.022,L+0.012,xc+k*(w/2-0.009),h,zc,lip); bx(P,w-0.03,0.022,0.03,xc,h,zc+k*(L/2-0.009),lip);} bx(P,w-0.036,0.01,L-0.036,xc,h-0.05,zc,soil);
 const pts=[], S=13; for(let i=0;i<S;i++){const zb=z0+0.07+(L-0.14)*(i+0.5*rn()+0.25)/S, top=1.75+0.85*rn(), C=[new THREE.Vector3(xc+(rn()-0.5)*0.08,h-0.05,zb)], ph=rn()*6.28, am=0.05+0.05*rn(); for(let y=h+0.08;y<top;y+=0.12) C.push(new THREE.Vector3(xa-0.012+0.016*rn(),y,Math.min(z1-0.03,Math.max(z0-0.02,zb+am*Math.sin(y*3.1+ph)+0.03*(rn()-0.5)))));
  const cu=new THREE.CatmullRomCurve3(C), t=new THREE.Mesh(new THREE.TubeGeometry(cu,C.length*4,0.0042,5,false),stem); t.castShadow=true; t.userData.noCol=true; P.add(t); const nl=Math.round((top-h)*36); for(let k=0;k<nl;k++){const u=Math.pow(rn(),1.25), p=cu.getPoint(0.04+0.96*u); pts.push([p,u]);}}
 for(let k=0;k<70;k++) pts.push([new THREE.Vector3(xc+(rn()-0.5)*w*0.95,h+0.01+0.10*rn(),z0+0.05+(L-0.1)*rn()),0.05]);   // mata baja sobre el macetero, con hojas que asoman por el borde
 const sh=new THREE.Shape(); sh.moveTo(0,0); sh.bezierCurveTo(-0.018,0.020,-0.050,0.012,-0.046,-0.022); sh.bezierCurveTo(-0.042,-0.052,-0.014,-0.072,0,-0.094); sh.bezierCurveTo(0.014,-0.072,0.042,-0.052,0.046,-0.022); sh.bezierCurveTo(0.050,0.012,0.018,0.020,0,0); const lg=new THREE.ShapeGeometry(sh,5), lp=lg.attributes.position; for(let i=0;i<lp.count;i++){const X=lp.getX(i), Y=lp.getY(i); lp.setZ(i,-Math.abs(X)*0.35-Y*Y*2.2);} lg.computeVertexNormals();
 const lm=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:0.48,side:THREE.DoubleSide,envMapIntensity:0.45}), I=new THREE.InstancedMesh(lg,lm,pts.length), o=new THREE.Object3D(), c=new THREE.Color(), PAL=['#3f7a35','#4f8d3d','#2f6530','#6a9f48','#578f45']; o.rotation.order='YXZ';
 pts.forEach(([p,u],i)=>{o.position.set(p.x+0.008+0.045*rn(),p.y+0.03,p.z+(rn()-0.5)*0.09); o.rotation.set(-0.25-0.55*rn(),Math.PI/2+(rn()-0.5)*1.5,(rn()-0.5)*1.1); o.scale.setScalar((0.62+0.55*rn())*(1-0.25*u)); o.updateMatrix(); I.setMatrixAt(i,o.matrix); I.setColorAt(i,c.set(PAL[Math.floor(rn()*5)]).multiplyScalar(0.85+0.3*rn()));});
 I.castShadow=I.receiveShadow=true; I.userData.noCol=true; I.name='hojas de la enredadera'; I.computeBoundingSphere(); P.add(I);}
// techos en blanco: compensa el tono tostado que les da la luz rebotada del suelo; de noche se atenúa
fceilM.color.set('#ffffff'); ceilM.color.set('#ffffff'); EXT.ceil=[fceilM,ceilM]; for(const m of EXT.ceil){m.emissive.set('#eef2f8'); m.emissiveIntensity=0.30;}
// ===== Tres farolillos en la medianera norte del patio, a 2,20 m del suelo =====
EXT.far=[];
{const y=2.20, z0=PN, bm=mat('#26292c',{metalness:0.55,roughness:0.45}), gl=new THREE.MeshStandardMaterial({color:'#ffe9c4',emissive:WARM,emissiveIntensity:1.5,transparent:true,opacity:0.55,roughness:0.2,depthWrite:false}), bu=new THREE.MeshStandardMaterial({color:'#fff3dc',emissive:'#ffd9a0',emissiveIntensity:3}); EXT.farM=[gl,bu];
 for(const x of [15.0,17.8,20.6]){const z=z0+0.17; ELREG.push({k:'ext',x,z:z0,y:y-HY,sub:'farol'});
  bx(extG,0.09,0.20,0.014,x,y+0.10,z0+0.007,bm); {const c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x,y+0.08,z0+0.01),new THREE.Vector3(x,y+0.27,z0+0.05),new THREE.Vector3(x,y+0.215,z)), t=new THREE.Mesh(new THREE.TubeGeometry(c,18,0.008,8,false),bm); extG.add(t);}
  cyl(extG,0.012,0.018,0.05,x,y+0.19,z,bm,10); const cap=cyl(extG,0.022,0.105,0.075,x,y+0.135,z,bm,4); cap.rotation.y=Math.PI/4; const base=cyl(extG,0.062,0.050,0.022,x,y-0.110,z,bm,4); base.rotation.y=Math.PI/4;
  const v=cyl(extG,0.085,0.058,0.195,x,y,z,gl,4); v.rotation.y=Math.PI/4; v.castShadow=false; for(const sx of [-1,1]) for(const sz of [-1,1]){const p=new THREE.Vector3(x+sx*0.041,y-0.098,z+sz*0.041), q=new THREE.Vector3(x+sx*0.060,y+0.098,z+sz*0.060), m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(p,q),1,0.005,6,false),bm); extG.add(m);}
  const b=new THREE.Mesh(new THREE.SphereGeometry(0.024,14,10),bu); b.position.set(x,y-0.01,z); extG.add(b);
  const l=new THREE.PointLight(WARM,0,6,2); l.userData.int=false; l.position.set(x,y-0.02,z+0.10); extG.add(l); EXT.far.push(l);}}
// ===== Alumbrado público: luminarias LED de luz blanca sobre brazo, en las fachadas. La contigua (z 9,2) está tomada de la fotografía; las demás, supuestas a intervalos parecidos =====
EXT.alum=[]; EXT.alumM=new THREE.MeshStandardMaterial({color:'#f4f7ff',emissive:'#eaf1ff',emissiveIntensity:0,roughness:0.3});
{const gM=mat('#6d7277',{metalness:0.45,roughness:0.5}), dM=mat('#3a3e42',{metalness:0.4,roughness:0.5});
 for(const [xf,z,yf,yh,main] of [[0.02,9.20,4.35,5.95,1],[0,-14.55,6.35,7.25,0],[0,-34.0,4.75,5.75,0],[-1.24,29.6,4.75,5.85,0]]){const xh=xf-1.25, g=new THREE.Group(); g.name='alumbrado público'; nbG.add(g);
  const c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(xf-0.05,yf,z),new THREE.Vector3(xf-0.30,yh-0.12,z),new THREE.Vector3(xh+0.22,yh,z)), t=new THREE.Mesh(new THREE.TubeGeometry(c,24,0.021,10,false),gM); t.castShadow=true; g.add(t);
  bx(g,0.05,0.24,0.14,xf-0.025,yf,z,gM); const H=new THREE.Group(); H.position.set(xh,yh+0.02,z); H.rotation.z=-0.10; g.add(H); rb(H,0.56,0.065,0.24,0,0,0,dM,0.030,3); rb(H,0.20,0.075,0.11,0.30,-0.002,0,dM,0.028,3); const p=bx(H,0.36,0.008,0.17,-0.05,-0.036,0,EXT.alumM); p.castShadow=false;
  const l=new THREE.SpotLight('#eef3ff',0,main?28:20,main?1.34:1.12,0.55,2); l.userData.int=false; l.position.set(xh-0.05,yh-0.08,z); l.target.position.set(xh-1.1,0,z); g.add(l,l.target);
  if(main){l.castShadow=true; l.shadow.mapSize.set(LOW?1024:2048,LOW?1024:2048); l.shadow.camera.near=0.3; l.shadow.camera.far=28; l.shadow.bias=-0.0015; l.shadow.normalBias=0.03; l.shadow.autoUpdate=false;}
  g.traverse(o=>{o.userData.noCol=true;}); EXT.alum.push([l,main?230:160]);}}
// ===== Contadores empotrados en la fachada, a la izquierda de la puerta de la cochera =====
// dos puertas enrasadas y a la misma línea: la de abajo, del color del zócalo; la de arriba, revocada como el muro. La junta coincide con el remate del zócalo
const ARM={x:0,z0:1.38,z1:1.92,y0:0.35,y1:1.75,ag:{z0:1.38,z1:1.92,y0:0.35,y1:0.995},el:{z0:1.38,z1:1.92,y0:1.005,y1:1.75}};
{const Y=a=>a-HY, jm=mat('#8d9090',{roughness:0.9}), km=mat('#9b9d9b',{metalness:0.5,roughness:0.5});
 for(const [c,m,x] of [[ARM.ag,RC,-0.020],[ARM.el,wallMat,0]]){block(g,x-0.003,c.z0-0.004,x+0.004,c.z1+0.004,Y(c.y0)-0.004,Y(c.y1)+0.004,jm,'g',false); block(g,x-0.007,c.z0,x+0.004,c.z1,Y(c.y0),Y(c.y1),m,'g',false);
  const k=cyl(g,0.011,0.011,0.006,x-0.009,(Y(c.y0)+Y(c.y1))/2,c.z1-0.045,km,16); k.rotation.z=Math.PI/2;}}   // cerradura de compañía
// mirilla obligatoria en la puerta de electricidad, para leer el contador: vidrio con marco fino
{const m=mat('#5d6a6e',{metalness:0.2,roughness:0.15}), f=mat('#9b9d9b',{metalness:0.5,roughness:0.5}), zc=(ARM.el.z0+ARM.el.z1)/2, ya=ARM.el.y1-0.27-HY, yb=ya+0.13; block(g,-0.010,zc-0.10,0.004,zc+0.10,ya,yb,f,'g',false); block(g,-0.012,zc-0.09,0.004,zc+0.09,ya+0.01,yb-0.01,m,'g',false);}
// ===== Cornisa bajo el alero de la calle: moldura de tres escalones, del color de los recercos =====
for(const [v,a,b] of [[0.05,5.085,5.145],[0.10,5.145,5.225],[0.15,5.225,5.305]]) block(G.ground,-v,PN,0,PS,a,b,RC,'g',false);
MEAS.corn=PS-PN;
// ===== Apliques de fachada a los lados de la entrada, con luz hacia arriba y hacia abajo =====
for(const z of [(5.31+ENT.a)/2,(ENT.b+VREC.a)/2]){const y=2.02, x0=-0.02, bm=mat('#2b2e31',{metalness:0.5,roughness:0.42}); ELREG.push({k:'ext',x:x0,z,y:y-HY,sub:'aplique'});
 bx(extG,0.012,0.12,0.07,x0-0.006,y,z,bm); cyl(extG,0.042,0.042,0.20,x0-0.060,y,z,bm,28);
 for(const s of [1,-1]){const lm=new THREE.MeshStandardMaterial({color:'#fff1d8',emissive:'#ffc98a',emissiveIntensity:3}); EXT.lens.push(lm); const l=new THREE.Mesh(new THREE.CircleGeometry(0.034,20),lm); l.rotation.x=-s*Math.PI/2; l.position.set(x0-0.060,y+s*0.1015,z); extG.add(l);
  const h=s>0?2.75:1.85, wm=new THREE.MeshBasicMaterial({map:washTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:0.9,fog:false}); EXT.wash.push(wm);
  const w=new THREE.Mesh(new THREE.PlaneGeometry(0.56,h),wm); w.position.set(x0-0.004,y+s*(0.10+h/2),z); w.rotation.order='YXZ'; w.rotation.y=-Math.PI/2; if(s<0) w.rotation.z=Math.PI; w.renderOrder=2; w.userData.noCol=true; extG.add(w);}}
// ---------- escalera de la cochera al altillo: arranca junto a la puerta del salón (z 4,31) y desembarca al norte (z 1,32) ----------
const STQ={x0:7.67,x1:8.57,z0:1.32,z1:4.31,n:16}, STX=[7.685,8.55];   // 16 tabicas; 15 huellas de 0,20 m dibujadas en el plano
{const n=STQ.n, run=(STQ.z1-STQ.z0)/(n-1), rise=FL1/n, st=mat('#3a3d40',{metalness:0.5,roughness:0.5}); MEAS.steps=n; STQ.run=run; STQ.rise=rise;
 // peldaños de chapa de acero lagrimada de 4 mm, plegada delante y detrás, lacada en gris
 const T_LAG=tcv(512,(c,s)=>{c.fillStyle='#8b9297'; c.fillRect(0,0,s,s); const k=8, w=s/k; c.lineCap='round'; for(let i=0;i<k;i++) for(let j=0;j<k;j++){const x=(i+0.5)*w, y=(j+0.5)*w, d=(i+j)%2?1:-1, r=w*0.30; for(const [o,col,lw] of [[3,'rgba(40,45,50,.55)',11],[0,'#b9c0c4',9]]){c.strokeStyle=col; c.lineWidth=lw; c.beginPath(); c.moveTo(x-r+o,y-d*r+o); c.lineTo(x+r+o,y+d*r+o); c.stroke();}}});
 const lag=tri(T_LAG,1/0.24,{roughness:0.45,metalness:0.35,envMapIntensity:0.6}), pl=mat('#7d858a',{metalness:0.4,roughness:0.45,envMapIntensity:0.6});
 for(let i=1;i<n;i++){const za=STQ.z1-i*run-0.03, zb=STQ.z1-(i-1)*run, y=i*rise, xa=STQ.x0+0.03, xb=STQ.x1; block(g,xa,za,xb,zb,y-0.004,y,lag,'g',false).userData.step=true; block(g,xa,zb-0.004,xb,zb,y-0.045,y-0.004,pl,'g',false).userData.step=true; block(g,xa,za,xb,za+0.004,y-0.045,y-0.004,pl,'g',false).userData.step=true;}
 const L=Math.hypot(STQ.z1-STQ.z0,FL1-rise), a=Math.atan2(FL1-rise,STQ.z1-STQ.z0); for(const x of STX){const m=bx(G.gfurn,0.03,0.22,L,x,(FL1)/2,(STQ.z0+STQ.z1)/2,st); m.rotation.x=a;}
 // desembarco: las dos zancas continúan en horizontal bajo el suelo del altillo hasta la medianera, donde se anclan con placa
 for(const x of STX){bx(G.gfurn,0.03,0.22,STQ.z0+0.13-0.30,x,HF-0.112,(0.30+STQ.z0+0.13)/2,st); bx(G.gfurn,0.11,0.30,0.012,x+(x<8?0.02:-0.02),HF-0.15,0.306,st); for(const dy of [-0.05,-0.25]) for(const dx of [-0.035,0.035]) cyl(G.gfurn,0.009,0.009,0.012,x+(x<8?0.02:-0.02)+dx,HF+dy,0.317,chromeM,8).rotation.x=Math.PI/2;}
 {const m=bx(G.gfurn,0.04,0.04,L,STQ.x0+0.02,FL1/2+0.95,(STQ.z0+STQ.z1)/2,frameMat); m.rotation.x=a;} for(let i=1;i<n;i+=3) bx(G.gfurn,0.02,0.95,0.02,STQ.x0+0.02,i*rise+0.45,STQ.z1-(i-0.5)*run,frameMat);}
// ---------- forjado del cuerpo trasero, con su cubierta de chapa ----------
{const p=[[12.75,5.11],[XBO(5.11),5.11],[XBO(PS),PS],[12.75,PS]]; MEAS.wingSlab=polyA(p); const P2=[[12.75,5.01],[XBO(5.01)+0.03,5.01],[XBO(PS)+0.03,PS],[12.75,PS]], sl=(pp,o0,o1,m)=>{const v=[], T=pp.map(([x,z])=>[x,WY(z)+o1,z]), U=pp.map(([x,z])=>[x,WY(z)+o0,z]), Q=(a,b,c,d)=>v.push(...a,...b,...c,...a,...c,...d); Q(T[0],T[3],T[2],T[1]); Q(U[0],U[1],U[2],U[3]); for(let i=0;i<4;i++){const j=(i+1)%4; Q(U[i],T[i],T[j],U[j]);} const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); ge.computeVertexNormals(); const me=new THREE.Mesh(ge,m); me.castShadow=true; me.receiveShadow=true; me.add(new THREE.LineSegments(new THREE.EdgesGeometry(ge,20),edgeMat)); return me;};
 const mt=(m)=>{const c=m.clone(); c.side=THREE.DoubleSide; c.onBeforeCompile=m.onBeforeCompile; c.customProgramCacheKey=m.customProgramCacheKey; return c;}; G.wingTop.add(sl(P2,0,0.02,mt(ceilM))); G.roofWing.add(sl(P2,0.02,WT,mt(TM.roofX))); MEAS.roofs.push({L:WL,w:MEAS.wingSlab/(PS-5.11),kind:'wing'});
 G.roofWing.add(sl([[12.75,8.42],[XBO(8.42)+0.03,8.42],[XBO(PS)+0.03,PS],[12.75,PS]],WT,WT+0.03,TM.stone));   // remate en la medianera
 // la medianera sube hasta la cota del alero del cuerpo de dos alturas (5,26 m con la albardilla)
 const xe=XBO(PS)+0.04, y0=WY(8.60), y1=5.22; block(G.roofWing,12.75,PS+0.015,xe,PZ,y0,y1,nbM,'g',false); block(G.roofWing,12.75,PS,xe,PS+0.015,y0,y1,wallMat,'g',false); block(G.roofWing,xe,PS,xe+0.015,PZ,0,y1,wallMat,'g',false); block(G.roofWing,12.75,PS-0.03,xe+0.045,PZ+0.03,y1,y1+0.04,TM.stone,'g',false);}
// falsos techos de placa de yeso a 2,73 m (cota del plano); la cochera queda con la losa vista a 3,50 m
{const C=(a,b,c,d)=>{block(G.fceil,a,c,b,d,FT,FT+0.015,fceilM,null,false); return (b-a)*(d-c);};
 MEAS.fceil=C(0.50,12.50,5.60,8.60)+C(8.80,12.50,0.30,5.60)+C(12.50,15.94,5.36,8.60)+C(16.15,17.80,5.36,8.60)+LAV_A; const m=flatPoly(LAV,FT,fceilM); G.fceil.add(m); MEAS.fceilM=MEAS.fceil;}

// mobiliario planta baja (posiciones del plano)
const fg=G.gfurn;
coche(fg,6.20,1.72,COCHE_B).rotation.y=Math.PI; coche(fg,5.22,3.94,COCHE_A).rotation.y=Math.PI;
// remolque de carga de un eje con caja galvanizada y toldo gris, arrimado al frente del coche blanco, con la lanza hacia la pared de la calle (local: +x hacia la lanza)
{const c=new THREE.Group(); c.position.set(3.06,0,1.72); c.rotation.y=Math.PI; fg.add(c); const zn=mat('#b4babd',{metalness:0.7,roughness:0.38}), zd=mat('#8d9498',{metalness:0.65,roughness:0.45}), rub=mat('#1a1b1c',{roughness:0.92}), blk=mat('#26282a',{roughness:0.6}), rim=mat('#c7cbce',{metalness:0.75,roughness:0.3}), red=mat('#a3262a',{roughness:0.5}), amb=mat('#d9822b',{roughness:0.35});
 const LX=1.62, WZ=1.06, y0=0.50, yB=0.84, yT=1.50;
 // toldo: lona gris con caída, arrugas leves y dobladillo sobre la caja
 const lona=new THREE.MeshStandardMaterial({color:'#9b9ea2',roughness:0.88,side:THREE.DoubleSide,envMapIntensity:0.35}); const ge=new THREE.BoxGeometry(LX+0.02,yT-yB+0.06,WZ+0.02,34,14,24), p=ge.attributes.position; for(let i=0;i<p.count;i++){let x=p.getX(i), y=p.getY(i), z=p.getZ(i); const k=0.5-y/(yT-yB+0.06), w=0.006*Math.sin(x*17+y*6)+0.005*Math.sin(z*21+y*9+1)+0.004*Math.sin((x+z)*37); const sx=Math.abs(x)>LX/2, sz=Math.abs(z)>WZ/2; if(sx) x+=Math.sign(x)*(w+0.012*k*k); if(sz) z+=Math.sign(z)*(w+0.012*k*k); if(y>(yT-yB)/2) y+=w-0.012*Math.cos(x/LX*Math.PI*3)*Math.cos(z/WZ*Math.PI); p.setXYZ(i,x,y,z);} ge.computeVertexNormals();
 const L=new THREE.Mesh(ge,lona); L.position.set(0,(yT+yB-0.06)/2,0); L.castShadow=L.receiveShadow=true; c.add(L);
 for(const s of [-1,1]) for(const [x,h] of [[-LX/2+0.02,1],[0,1],[LX/2-0.02,1]]) bx(c,0.02,yT-yB,0.006,x,(yT+yB)/2,s*(WZ/2+0.016),lona);
 // caja: costados plegados, esquineras, suelo y bastidor
 bx(c,LX,0.02,WZ,0,y0,0,zd); for(const s of [-1,1]){bx(c,LX,yB-y0,0.022,0,(yB+y0)/2,s*(WZ/2),zn); for(const y of [y0+0.02,y0+0.17,yB-0.01]) bx(c,LX+0.01,0.03,0.034,0,y,s*(WZ/2+0.004),zn); bx(c,0.022,yB-y0,WZ,s*LX/2,(yB+y0)/2,0,zn); for(const y of [y0+0.02,yB-0.01]) bx(c,0.034,0.03,WZ+0.02,s*(LX/2+0.004),y,0,zn);
  for(const k of [-1,1]) bx(c,0.05,yB-y0+0.03,0.05,k*(LX/2),(yB+y0)/2,s*(WZ/2),zd); bx(c,LX,0.07,0.04,0,y0-0.05,s*0.36,zd); for(const k of [-0.62,0.62]) bx(c,0.045,0.028,0.008,k,yB-0.07,s*(WZ/2+0.024),amb); for(let i=0;i<7;i++) bx(c,0.018,0.012,0.018,-LX/2+0.10+i*(LX-0.2)/6,yB-0.035,s*(WZ/2+0.026),blk);}
 // ruedas con guardabarros
 const wheel=(x,y,z,R,ry)=>{const w=new THREE.Group(); w.position.set(x,y,z); w.rotation.y=ry; c.add(w); const t=new THREE.Mesh(new THREE.TorusGeometry(R-0.07,0.07,18,44),rub); t.scale.z=1.05; t.castShadow=true; w.add(t); for(const [r,h,m] of [[R-0.105,0.10,rim],[0.055,0.125,zd]]){const d=cyl(w,r,r,h,0,0,0,m,36); d.rotation.x=Math.PI/2;} for(let i=0;i<8;i++){const a=i/8*6.283; for(const s of [-1,1]) bx(w,0.032,0.032,0.004,Math.cos(a)*(R-0.15),Math.sin(a)*(R-0.15),s*0.052,blk);}};
 for(const s of [-1,1]){wheel(-0.06,0.28,s*(WZ/2+0.13),0.28,0); const pts=[[-0.40,0.40],[-0.30,0.60],[0.18,0.60],[0.28,0.40]]; for(let i=0;i<3;i++){const [a,b]=pts[i], [d,e]=pts[i+1], l=Math.hypot(d-a,e-b), m=bx(c,l,0.012,0.20,(a+d)/2,(b+e)/2,s*(WZ/2+0.13),zn); m.rotation.z=Math.atan2(e-b,d-a);}} const ax=cyl(c,0.026,0.026,WZ+0.22,-0.06,0.28,0,zd,14); ax.rotation.x=Math.PI/2; for(const s of [-1,1]){const m=bx(c,0.26,0.05,0.03,0.05,0.36,s*0.36,zd); m.rotation.z=0.6;}
 // lanza, enganche, rueda jockey y rueda de repuesto en el frente
 bx(c,1.35,0.07,0.07,LX/2+0.24,y0-0.05,0,zn); for(const s of [-1,1]){const m=bx(c,0.80,0.05,0.04,LX/2+0.16,y0-0.05,s*0.19,zn); m.rotation.y=s*0.46;} const hx=LX/2+0.92; bx(c,0.20,0.06,0.075,hx,y0-0.03,0,zd); const hd=new THREE.Mesh(new THREE.SphereGeometry(0.046,20,14),zd); hd.position.set(hx+0.10,y0-0.045,0); c.add(hd); const lv=bx(c,0.18,0.018,0.03,hx-0.01,y0+0.05,0,red); lv.rotation.z=0.35;
 const jx=LX/2+0.62, jz=0.08; cyl(c,0.021,0.021,0.62,jx,y0+0.02,jz,zn,16); const cr=cyl(c,0.008,0.008,0.14,jx+0.06,y0+0.35,jz,zn,8); cr.rotation.z=Math.PI/2; cyl(c,0.012,0.012,0.07,jx+0.13,y0+0.38,jz,red,10); const jw=cyl(c,0.095,0.095,0.05,jx,0.095,jz,rub,28); jw.rotation.x=Math.PI/2; bx(c,0.03,0.10,0.07,jx,0.15,jz,zd); bx(c,0.05,0.06,0.05,jx,y0-0.05,jz,zd);
 wheel(LX/2+0.11,0.86,-0.20,0.27,Math.PI/2); for(const s of [-1,1]){bx(c,0.012,0.10,0.18,-LX/2-0.02,y0+0.09,s*0.40,red); bx(c,0.012,0.04,0.18,-LX/2-0.022,y0+0.09,s*0.40,amb);}
 FURN.push({t:'remolque',x0:0.56,x1:2.98,z0:0.36,z1:2.63,back:'n',fl:'pb'});}
// mesa camilla rectangular del salón, de 72 cm de alto, con enaguillas hasta el suelo y tapete
MODELS.camilla=(g,w,d)=>{const H=0.72, R=0.09, n=360, P=[], per=2*(w-2*R)+2*(d-2*R)+2*Math.PI*R; for(let i=0;i<=n;i++){let s=i/n*per, a=w-2*R, b=d-2*R, q=Math.PI*R/2, x,z,nx,nz; const arc=(cx,cz,t0,u)=>{const t=t0+u/R; nx=Math.cos(t); nz=Math.sin(t); x=cx+R*nx; z=cz+R*nz;};
   if(s<a){x=-a/2+s; z=-d/2; nx=0; nz=-1;} else if((s-=a)<q) arc(a/2,-b/2,-Math.PI/2,s); else if((s-=q)<b){x=w/2; z=-b/2+s; nx=1; nz=0;} else if((s-=b)<q) arc(a/2,b/2,0,s); else if((s-=q)<a){x=a/2-s; z=d/2; nx=0; nz=1;} else if((s-=a)<q) arc(-a/2,b/2,Math.PI/2,s); else if((s-=q)<b){x=-w/2; z=b/2-s; nx=-1; nz=0;} else arc(-a/2,-b/2,Math.PI,Math.min(s-b,q)); P.push([x,z,nx,nz,i/n]);}
  const cloth=(c,r,tx)=>new THREE.MeshStandardMaterial({color:c,roughness:r,side:THREE.DoubleSide,envMapIntensity:0.25,map:tx||null}), weave=tcv(256,(c,s)=>{c.fillStyle='#f4f1ec'; c.fillRect(0,0,s,s); for(let y=0;y<s;y+=4) for(let x=0;x<s;x+=4){const v=((x*7+y*13)%11)/11; c.fillStyle=`rgba(40,30,26,${0.05+0.12*v})`; c.fillRect(x,y,(x+y)%8?3:2,(x+y)%8?2:3);}}); weave.wrapS=weave.wrapT=THREE.RepeatWrapping;
  // faldón: del borde del tablero al suelo, con pliegues que crecen hacia abajo
  const skirt=(y0,y1,out,amp,k,m,sc)=>{const M=22, pos=[], uv=[], idx=[]; for(let j=0;j<=M;j++){const v=j/M, y=y0+(y1-y0)*v, e=Math.min(1,v*9); for(const [x,z,nx,nz,u] of P){const f=(Math.sin(u*6.2832*k)+0.45*Math.sin(u*6.2832*(k*2+3)+1.3)+0.25*Math.sin(u*6.2832*7+v*2))*amp*Math.pow(v,0.75), o=0.004+0.010*e+out*v+f; pos.push(x+nx*o,y,z+nz*o); uv.push(u*per*sc,v*(y0-y1)*sc);}} const c=n+1; for(let j=0;j<M;j++) for(let i=0;i<n;i++){const a=j*c+i; idx.push(a,a+1,a+c,a+1,a+c+1,a+c);} const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); ge.setIndex(idx); ge.computeVertexNormals(); const me=new THREE.Mesh(ge,m); me.castShadow=me.receiveShadow=true; g.add(me);};
  const top=(y,e,m)=>{const sh=new THREE.Shape(P.slice(0,-1).map(([x,z,nx,nz])=>new THREE.Vector2(x+nx*e,-(z+nz*e)))), ge=new THREE.ShapeGeometry(sh); ge.rotateX(-Math.PI/2); const uvA=ge.attributes.uv, p=ge.attributes.position; for(let i=0;i<p.count;i++) uvA.setXY(i,p.getX(i)*6,p.getZ(i)*6); const me=new THREE.Mesh(ge,m); me.position.y=y; me.receiveShadow=true; g.add(me);};
  const A=cloth('#8c3f38',0.95,weave), B=cloth('#efe6d4',0.92,weave), br=cloth('#d9b36a',0.7);
  skirt(H-0.004,0.028,0.030,0.013,34,A,6); top(H-0.003,0.006,A); skirt(H,H-0.17,0.010,0.005,34,B,6); top(H,0.005,B);
  {const e=0.026, c=new THREE.CatmullRomCurve3(P.filter((_,i)=>i%4===0).slice(0,-1).map(([x,z,nx,nz,u])=>new THREE.Vector3(x+nx*(e+0.004*Math.sin(u*6.2832*34)),H-0.17,z+nz*(e+0.004*Math.sin(u*6.2832*34)))),true); g.add(new THREE.Mesh(new THREE.TubeGeometry(c,360,0.005,6,true),br));}   // ribete del tapete
  const bk=rb(g,0.20,0.028,0.14,w*0.27,H+0.015,d*0.10,mat('#2f4b63',{roughness:0.7}),0.004,1); bk.rotation.y=0.3; cyl(g,0.036,0.028,0.075,-w*0.16,H+0.038,d*0.12,mat('#f3f1ec',{roughness:0.35}),24); lathe(g,[[0,0],[0.055,0],[0.07,0.012],[0,0.006]],-w*0.16,H+0.001,d*0.12,'#f3f1ec');
  const vs=lathe(g,[[0,0],[0.045,0],[0.062,0.05],[0.040,0.12],[0.030,0.15],[0.036,0.165],[0,0.16]],0.06,H+0.001,-d*0.10,'#5f7f86'); void vs; for(let i=0;i<7;i++){const a=i*0.9, l=0.15+0.03*(i%3), st=cyl(g,0.0022,0.0022,l,0.06+Math.cos(a)*0.028,H+0.15+l/2,-d*0.10+Math.sin(a)*0.028,'#5b7142',6); st.rotation.set(Math.sin(a)*0.25,0,-Math.cos(a)*0.25); const fl=new THREE.Mesh(new THREE.IcosahedronGeometry(0.020,1),mat(i%2?'#e7c35a':'#f2efe6',{roughness:0.8})); fl.position.set(0.06+Math.cos(a)*(0.028+l*0.24),H+0.15+l,-d*0.10+Math.sin(a)*(0.028+l*0.24)); g.add(fl);}};
F(fg,'sofa',4.76,5.62,7.17,6.55,'n'); F(fg,'camilla',5.21,6.83,6.72,7.53,'n'); F(fg,'sillon',4.01,6.75,4.80,7.53,'w'); F(fg,'sillon',7.13,6.75,7.92,7.53,'e'); F(fg,'tv',5.24,8.52,6.69,8.60,'s');
// mesita redonda con lámpara junto al sofá, del lado del recibidor
{const m=new THREE.Group(), X=4.47, Z=5.89, R=0.225, H=0.54, ro=woodM('#8a6446'); m.name='mesita con lámpara'; m.position.set(X,0,Z); fg.add(m); cyl(m,R,R,0.028,0,H-0.014,0,ro,48); cyl(m,R*0.72,R*0.72,0.018,0,0.17,0,ro,40);
 for(let i=0;i<3;i++){const a=i*2.0944+0.5; cyl(m,0.013,0.010,H-0.028,Math.cos(a)*R*0.70,(H-0.028)/2,Math.sin(a)*R*0.70,blackM,12);}
 lamp(m,-0.03,H,-0.05); if(LOW) m.children.filter(o=>o.isPointLight).forEach(o=>m.remove(o));   // en móvil la pantalla brilla, pero no suma otra luz
 const b=rb(m,0.15,0.022,0.11,0.07,H+0.011,0.12,mat('#7a3b34',{roughness:0.7}),0.004,1); b.rotation.y=-0.35; FURN.push({t:'mesilla',x0:X-R,x1:X+R,z0:Z-R,z1:Z+R,back:'n',fl:'pb'});}
F(fg,'mesa',9.75,6.675,11.78,7.525,'n'); for(const x of [10.42,11.11]){F(fg,'silla',x-0.22,6.625,x+0.22,7.065,'n'); F(fg,'silla',x-0.22,7.135,x+0.22,7.575,'s');} F(fg,'silla',9.70,6.88,10.14,7.32,'w'); F(fg,'silla',11.39,6.88,11.83,7.32,'e');   // centrada entre el muro de la cochera (5,60) y la medianera (8,60), con las sillas recogidas
// cocina en U: fregadero bajo la ventana, placa en el lateral y frente de despensa, frigorífico y microondas
F(fg,'encimera',13.68,5.36,14.06,5.96,'n'); F(fg,'fregadero',14.06,5.36,14.86,5.96,'n'); F(fg,'encimera',14.86,5.36,15.94,5.96,'n');
F(fg,'encimera',15.34,5.96,15.94,6.53,'e'); F(fg,'cocina',15.34,6.53,15.94,7.15,'e'); F(fg,'encimera',15.34,7.15,15.94,8.00,'e');
F(fg,'despensa',12.98,8.00,14.58,8.60,'s'); F(fg,'frigo',14.58,8.00,15.18,8.60,'s'); F(fg,'encimera',15.18,8.00,15.94,8.60,'s'); F(fg,'micro',15.33,8.20,15.83,8.60,'s');   // retranqueada 24 cm para alojar la corredera detrás de la pilastra
// zócalo continuo: una sola línea a lo largo de la U, con las dos esquinas cerradas
for(const [x0,z0,x1,z1] of [[13.68,5.80,15.445,5.873],[15.427,5.80,15.50,8.105],[15.18,8.087,15.50,8.15]]) bx(fg,x1-x0,0.104,z1-z0,(x0+x1)/2,0.052,(z0+z1)/2,zocM);
// altillo de la despensa prolongado sobre el frigorífico y la encimera hasta la pared, enrasado con ella
{const u=new THREE.Group(); u.position.set(15.26,0,8.30); u.rotation.y=Math.PI; fg.add(u); const H=KFT-0.01, w=1.36, d=0.60, y0=2.15, yc=(H+y0)/2;
 rb(u,w,H-y0,d,0,yc,0,kitM,0.006,2);
 for(const x of [0.08,-0.30]) bx(u,0.004,H-y0-0.02,0.004,x,yc,d/2+0.001,'#2f3335');
 for(const x of [0.38,-0.11,-0.49]) bx(u,0.12,0.015,0.02,x,2.21,d/2+0.012,steelM);}
// dormitorio
F(fg,'armario',8.80,0.67,9.40,3.14,'w'); F(fg,'cama',10.21,0.30,11.58,2.23,'n'); F(fg,'mesilla',9.74,0.30,10.17,0.72,'n'); F(fg,'mesilla',11.62,0.30,12.05,0.72,'n');   // colchón de 1,35 × 1,90: deja 0,80 m a cada lado y a los pies
// baño 1
F(fg,'lavabo',8.80,3.34,9.20,4.20,'w'); F(fg,'ducha',8.80,4.58,9.62,5.38,'w'); F(fg,'inodoro',9.84,4.72,10.28,5.38,'s');
// baño 2 y lavandería
F(fg,'lavabo',17.38,5.60,17.80,6.42,'e'); F(fg,'inodoro',17.12,6.80,17.80,7.24,'e'); F(fg,'ducha',16.15,7.82,17.76,8.60,'s');
F(fg,'lavaseca',17.90,5.38,18.50,5.98,'w'); F(fg,'pila',17.90,6.00,18.45,6.46,'w');
// umbrales de piedra en las tres puertas al patio, con vuelo de 3 cm y goterón
for(const [a,b] of [[12.78,13.65],[16.20,17.07],[18.82,19.72]]){block(G.ground,a,5.08,b,5.36,-0.026,0.004,TM.stone,'g',false); block(G.ground,a-0.03,5.08,b+0.03,5.11,-0.026,0.004,TM.stone,'g',false);}
// patio: cenador para ocho y barbacoa redonda
G.tfurn.position.y=PDY;
{const tf=G.tfurn; F(tf,'mesaext',18.22,1.42,19.10,3.24,'w'); for(const z of [1.75,2.33,2.91]){F(tf,'silla',17.98,z-0.22,18.42,z+0.22,'w'); F(tf,'silla',18.90,z-0.22,19.34,z+0.22,'e');} F(tf,'silla',18.44,1.16,18.88,1.60,'n'); F(tf,'silla',18.44,3.06,18.88,3.50,'s');
 const bg=new THREE.Group(); bg.position.set(21.55,0,0.95); tf.add(bg); const blk=mat('#26292c',{metalness:0.5,roughness:0.4}); lathe(bg,[[0,0.45],[0.18,0.48],[0.29,0.60],[0.33,0.76],[0.33,0.79]],0,0,0,blk); lathe(bg,[[0.33,0.80],[0.30,0.94],[0.17,1.05],[0,1.08]],0,0,0,blk); for(const a of [0.5,2.6,4.7]){const l=cyl(bg,0.014,0.014,0.62,Math.cos(a)*0.2,0.30,Math.sin(a)*0.2,steelM,8); l.rotation.set(Math.sin(a)*0.2,0,-Math.cos(a)*0.2);} FURN.push({t:'barbacoa',x0:21.22,x1:21.88,z0:0.62,z1:1.28,back:'n',fl:'pb'});}

// textura de ladrillo (alternativa de acabado en Calidades)
const T_BRICK=tcv(512,(c,s)=>{const rows=16, rh=s/rows, bw=s/4; c.fillStyle='#cdbfae'; c.fillRect(0,0,s,s);
  for(let r=0;r<rows;r++){const off=(r%2)*bw/2; for(let i=-1;i<5;i++){const x=i*bw+off, l=30+r2()*12, h=8+r2()*9, sa=48+r2()*14;
    for(const X of [x,x-s,x+s]){if(X>s||X+bw<0) continue; c.fillStyle=`hsl(${h},${sa}%,${l}%)`; c.fillRect(X+2,r*rh+2,bw-4,rh-4);}}}
  blots(c,s,60,4,18,'40,15,8',0.08,0.25); dots(c,s,6000,0.4,1.2,'30,10,5',0.06,0.2);});
const brickM=tri(T_BRICK,1/0.96,{roughness:0.9,envMapIntensity:0.25}); MEAS.brick=0;
// lámparas
function pendant(gr,x,z,y,kind){ELREG.push({k:'luz',x,z,y,sub:kind}); const top=FT, warm=new THREE.MeshStandardMaterial({color:'#fff3dc',emissive:WARM,emissiveIntensity:1.6});
  const sh=new THREE.Mesh(new THREE.CylinderGeometry(0.30,0.30,0.22,40,1,true),new THREE.MeshStandardMaterial({color:'#e9e1d2',roughness:0.95,side:THREE.DoubleSide,emissive:'#ffcf8a',emissiveIntensity:0.25})); sh.position.set(x,y,z); gr.add(sh);
  const df=new THREE.Mesh(new THREE.CircleGeometry(0.28,40),warm); df.rotation.x=Math.PI/2; df.position.set(x,y-0.08,z); gr.add(df); cyl(gr,0.003,0.003,top-y-0.1,x,(top+y+0.1)/2,z,blackM,6);
  const pl=new THREE.PointLight(WARM,4,7,2); pl.position.set(x,y-0.2,z); gr.add(pl);}
const lampsG=new THREE.Group(); fg.add(lampsG);
function roomLight(gr,x,z,cy,I=3.2,dist=6){ELREG.push({k:'luz',x,z,y:cy-0.01,sub:'downlight'});const rim=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.075,0.012,24),mat('#e9e7e2',{roughness:0.5})); rim.position.set(x,cy-0.006,z); gr.add(rim);
  const dsk=new THREE.Mesh(new THREE.CircleGeometry(0.055,24),new THREE.MeshStandardMaterial({color:'#fff3df',emissive:WARM,emissiveIntensity:3})); dsk.rotation.x=Math.PI/2; dsk.position.set(x,cy-0.013,z); gr.add(dsk);
  const pl=new THREE.PointLight(WARM,I,dist,2); pl.position.set(x,cy-0.25,z); gr.add(pl);}
for(const [x,z,cy,I] of [[1.4,7.1,FT,2.4],[4.2,7.3,FT,2.8],[7.6,7.3,FT,2.8],[10.6,2.7,FT,3.0],[9.7,4.2,FT,2.4],[11.5,4.5,FT,2.4],[13.9,6.9,FT,3.0],[16.9,6.9,FT,2.4],[18.6,6.4,FT,2.4],[3.6,2.8,HF,3.4],[6.4,2.8,HF,3.0]]) roomLight(lampsG,x,z,cy,I);
// lámpara colgante sobre la mesa de comedor: tres campanas de cobre en línea; se ve también en la pestaña «Planta baja»
{const X=10.765, Z=7.10, Y=1.72, cu=new THREE.MeshStandardMaterial({color:'#b8733f',metalness:0.75,roughness:0.32,side:THREE.DoubleSide}), warm=new THREE.MeshStandardMaterial({color:'#fff3dc',emissive:WARM,emissiveIntensity:2.2});
 ELREG.push({k:'luz',x:X,z:Z,y:Y,sub:'drum'}); bx(fg,1.30,0.03,0.09,X,FT-0.015,Z,blackM);
 for(const dx of [-0.52,0,0.52]){const x=X+dx; cyl(fg,0.004,0.004,FT-0.03-(Y+0.24),x,(FT-0.03+Y+0.24)/2,Z,blackM,8); cyl(fg,0.022,0.022,0.07,x,Y+0.215,Z,blackM,16);
  cyl(fg,0.035,0.17,0.19,x,Y+0.095,Z,cu,40).material=cu; const b=new THREE.Mesh(new THREE.SphereGeometry(0.05,20,14),warm); b.position.set(x,Y+0.045,Z); fg.add(b);}
 const pl=new THREE.PointLight(WARM,4,7,2); pl.position.set(X,Y-0.12,Z); lampsG.add(pl);}

// ---------- altillo ----------
const u=G.upper;
// tres ventanas en la fachada del altillo: repartidas a la misma distancia, la central en el eje de la casa y la derecha en el eje de la entrada
const VALT=[1.77,4.45,7.13].map(c=>[c-0.25,c+0.25,FL1+0.50,FL1+1.25]);
wall(u,0,PN,0.50,PS,HF,5.36,VALT.map(v=>W(...v)),'u');
for(const [a,b,y0,y1] of VALT){const t=0.02, w=0.10, B=(z0,z1,ya,yb)=>block(u,-t,z0,0,z1,ya,yb,RC,'u',false); B(a-w,a,y0-0.04,y1); B(b,b+w,y0-0.04,y1); B(a-w,b+w,y1,y1+w);}
 nbWall(u,0,12.75,-1,HF,RE,'u'); nbWall(u,0,12.75,1,HF,RE,'u'); wall(u,12.50,PN,12.75,PS,HF,RE,[W(1.49,2.29,FL1+0.90,FL1+1.30),W(3.07,3.87,FL1+0.90,FL1+1.30)].map(o=>({...o,fm:mat('#f4f5f3',{roughness:0.4,envMapIntensity:0.5})})),'u');   // dos ventanas de 0,80 × 0,40 m, en el tramo que dejan libre las unidades exteriores
let tPA=loader.load(TEX_PA); tPA.colorSpace=THREE.SRGBColorSpace; tPA.anisotropy=8;
tPA.repeat.set(1/22.88,-1/9.0); tPA.offset.set(0,1); tPA.wrapS=tPA.wrapT=THREE.ClampToEdgeWrapping;
const slabTex=new THREE.MeshStandardMaterial({map:tPA,roughness:0.95}), slabPlain=(TM.psf=tri(tcv(512,(c,s)=>{c.fillStyle='#c6c5c0'; c.fillRect(0,0,s,s); blots(c,s,60,30,120,'120,118,112',0.03,0.08); blots(c,s,40,20,80,'240,240,236',0.04,0.10);}),1/2.4,{roughness:0.82,envMapIntensity:0.3})), slabSide=ceilM;
{const V2=(x,z)=>new THREE.Vector2(x,z), sh=new THREE.Shape([V2(0.50,0.30),V2(12.50,0.30),V2(12.50,8.60),V2(0.50,8.60)]);
 sh.holes.push(new THREE.Path([V2(STQ.x0,STQ.z0),V2(STQ.x0,4.35),V2(STQ.x1,4.35),V2(STQ.x1,STQ.z0)]));
 const ar=x=>Math.abs(THREE.ShapeUtils.area(x.getPoints())); MEAS.slabPA=ar(sh)-sh.holes.reduce((a,h)=>a+ar(h),0);
 const geo=new THREE.ExtrudeGeometry(sh,{depth:FL1-HF,bevelEnabled:false}); geo.rotateX(Math.PI/2);
 const slab=new THREE.Mesh(geo,[slabTex,slabSide]); slab.position.y=FL1; slab.castShadow=true; slab.receiveShadow=true; slab.name='slab'; u.add(slab);
 const cg=new THREE.ShapeGeometry(sh); cg.rotateX(Math.PI/2); const ceil=new THREE.Mesh(cg,ceilM); ceil.position.y=HF-0.002; ceil.receiveShadow=true; u.add(ceil);}
// barandilla de acero lacado: montantes y pasamanos de perfil, travesaño inferior y barrotes verticales de Ø14 con menos de 10 cm libres; sin travesaños intermedios, para que no se pueda escalar
function railing(gr,x0,z0,x1,z1,y){const ax=(x1-x0)>(z1-z0), L=ax?x1-x0:z1-z0, c=ax?(z0+z1)/2:(x0+x1)/2, a0=ax?x0:z0; MEAS.rails.push({len:L,facade:false}); const B=(a,b,ya,yb,t)=>ax?block(gr,a,c-t/2,b,c+t/2,y+ya,y+yb,frameMat,null,false):block(gr,c-t/2,a,c+t/2,b,y+ya,y+yb,frameMat,null,false);
  B(a0,a0+L,0.96,1.00,0.05); B(a0,a0+L,0.07,0.10,0.03); const n=Math.max(1,Math.ceil(L/1.05)), s=(L-0.04)/n;
  for(let i=0;i<=n;i++){const p=a0+i*s; B(p,p+0.04,0,0.96,0.04); B(p-0.03,p+0.07,0,0.008,0.10); if(i<n){const g=s-0.04, k=Math.ceil((g+0.014)/0.112)-1, d=(g-k*0.014)/(k+1); for(let q=0;q<k;q++){const u=p+0.04+d+q*(d+0.014)+0.007; cyl(gr,0.007,0.007,0.86,ax?u:c,y+0.53,ax?c:u,frameMat,10);}}}}
railing(u,7.63,1.32,7.67,4.39,FL1); railing(u,8.57,1.32,8.61,4.39,FL1); railing(u,7.67,4.35,8.57,4.39,FL1);
const uf=G.ufurn, lampsU=new THREE.Group(); uf.add(lampsU);
for(const [x,z] of [[3.1,2.4],[3.1,6.5],[6.6,6.5],[10.03,2.4],[10.03,6.5]]) roomLight(lampsU,x,z,(x<=6.615?RE+(RR-RE)*(x-0.5)/6.115:RE+(RR-RE)*(12.5-x)/5.885)-0.03,3.0,8);   // pegados a la cara interior del panel, entre correas
// estructura de cubierta: una cercha en la mitad de la vivienda, dos pórticos de vigas IPE a dos aguas junto a las medianeras y correas ZF cada metro
const trussG=new THREE.Group(); trussG.name='cercha, pórticos y correas'; u.add(trussG);
const TRZ=[4.45], PRZ=[0.38,8.52], TR={xa:0.50,xb:12.50,xr:6.615,yb:FL1+1.60,dy:0.10,hp:0.18,bp:0.091};   // dy: eje del cordón superior bajo la línea de cubierta; hp, bp: canto y ala del IPE de los pórticos
const COR=[];   // posición en planta de las correas
{const sm=mat('#4a5058',{metalness:0.55,roughness:0.45}), zm=mat('#a9b0b5',{metalness:0.65,roughness:0.38}), yT=x=>x<=TR.xr?RE+(RR-RE)*(x-TR.xa)/(TR.xr-TR.xa):RE+(RR-RE)*(TR.xb-x)/(TR.xb-TR.xr), bar=(x0,y0,x1,y1,z,w=0.07)=>{const L=Math.hypot(x1-x0,y1-y0), m=bx(trussG,L,w,w,(x0+x1)/2,(y0+y1)/2,z,sm); m.rotation.z=Math.atan2(y1-y0,x1-x0);};
 const xs=[0.50,1.61,2.61,3.61,4.61,5.61,6.615,7.61,8.61,9.61,10.61,11.61,12.50], D=TR.dy; TR.xs=xs; TR.yT=yT;
 for(const z of TRZ){bar(TR.xa,TR.yb,TR.xb,TR.yb,z,0.08); bar(TR.xa,RE-D,TR.xr,RR-D,z,0.08); bar(TR.xr,RR-D,TR.xb,RE-D,z,0.08);
  xs.forEach((x,i)=>{if(i&&i<xs.length-1) bar(x,TR.yb,x,yT(x)-D,z,0.05); if(i<6) bar(xs[i],yT(xs[i])-D,xs[i+1],TR.yb,z,0.05); else if(i<xs.length-1) bar(xs[i],TR.yb,xs[i+1],yT(xs[i+1])-D,z,0.05);});}
 // pórticos: dos vigas IPE por pórtico con la pendiente de la cubierta, unidas en la cumbrera
 for(const z of PRZ) for(const [xa,xb] of [[TR.xa,TR.xr],[TR.xr,TR.xb]]){const ya=yT(xa)-0.06, yb=yT(xb)-0.06, L=Math.hypot(xb-xa,yb-ya), a=Math.atan2(yb-ya,xb-xa), p=new THREE.Group(); p.position.set((xa+xb)/2,(ya+yb)/2,z); p.rotation.z=a; trussG.add(p);
   bx(p,L+0.04,0.011,TR.bp,0,-0.0055,0,sm); bx(p,L+0.04,0.011,TR.bp,0,-TR.hp+0.0055,0,sm); bx(p,L+0.04,TR.hp-0.02,0.008,0,-TR.hp/2,0,sm);}
 // correas ZF: alma y dos alas en sentidos opuestos, separadas 1 m sobre el faldón
 for(const [xa,xb,s] of [[0.62,TR.xr-0.12,1],[TR.xr+0.12,12.38,-1]]){const n=Math.round(Math.hypot(xb-xa,yT(xb)-yT(xa))/1.0); for(let k=0;k<=n;k++){const x=xa+(xb-xa)*k/n, p=new THREE.Group(); COR.push(x); p.position.set(x,yT(x)+0.005,4.45); p.rotation.z=Math.atan(s*(RR-RE)/(s>0?TR.xr-TR.xa:TR.xb-TR.xr)); trussG.add(p);
   bx(p,0.004,0.12,8.30,0,0,0,zm); bx(p,0.05,0.004,8.30,0.025*s,0.058,0,zm); bx(p,0.05,0.004,8.30,-0.025*s,-0.058,0,zm);}}}
// conducto de la campana: Ø125 por la cámara y salida por la cubierta del cuerpo trasero, 1 m por encima de ella, con sombrerete
{const x=15.83, z=6.84, R=0.0625, inx=mat('#c9ced2',{metalness:0.85,roughness:0.28}), yr=WY(z)+WT; cyl(G.fceil,R,R,3.45-FT,x,(3.45+FT)/2,z,inx,24); const r=new THREE.Group(); G.roofWing.add(r);
 cyl(r,R,R,yr+1.0-3.45,x,(yr+1.0+3.45)/2,z,inx,28); const b=bx(r,0.36,0.012,0.36,x,yr+0.012,z,inx); b.rotation.x=-Math.atan(WS); const c=cyl(r,R+0.012,0.13,0.10,x,yr+0.06,z,inx,28); c.castShadow=true; for(const y of [yr+0.14,yr+0.62]) cyl(r,R+0.006,R+0.006,0.025,x,y,z,inx,28);   // babero, cono y abrazaderas
 for(let i=0;i<4;i++){const a=i*Math.PI/2+0.78; cyl(r,0.005,0.005,0.10,x+Math.cos(a)*(R-0.004),yr+1.045,z+Math.sin(a)*(R-0.004),inx,8);} cyl(r,0.020,0.145,0.085,x,yr+1.13,z,inx,32); cyl(r,0.145,0.145,0.012,x,yr+1.083,z,inx,32);}
// ventilación natural de la cocina: una rejilla alta de 20 × 20 cm que atraviesa el muro sobre la puerta del patio y otra baja en el zócalo de la puerta (56_doors.js), sin extractor
const VCO={hi:[13.215,2.50], s:0.20, zi:5.36, ze:5.11};
{const wh=mat('#f2f2ef',{roughness:0.5}), dk=mat('#3a3d40',{roughness:0.8}), al=mat('#c4c8ca',{metalness:0.3,roughness:0.5}), s=VCO.s;
 const rej=(gr,x,y,z,d,m)=>{const o=new THREE.Group(); o.name='rejilla cocina'; o.position.set(x,y,z); gr.add(o); bx(o,s-0.03,s-0.03,0.006,0,0,d*0.003,dk); for(const k of [-1,1]){bx(o,s,0.02,0.018,0,k*(s/2-0.01),d*0.009,m); bx(o,0.02,s,0.018,k*(s/2-0.01),0,d*0.009,m);} for(let i=-3;i<=3;i++){const l=bx(o,s-0.036,0.005,0.020,0,i*0.0225,d*0.011,m); l.rotation.x=d*0.6;}};
 {const [x,y]=VCO.hi; rej(G.gfurn,x,y,VCO.zi+0.010,1,wh); rej(G.ground,x,y,VCO.ze,-1,al);}
 // aireador de admisión en el marco superior de la ventana del recibidor: entrada de aire del salón
 const ya=VREC.y1-0.025, zc=(VREC.a+VREC.b)/2; bx(G.ground,0.022,0.034,0.46,0.500,ya,zc,wh); bx(G.ground,0.004,0.016,0.42,0.5125,ya,zc,dk); for(let i=-10;i<=10;i++) bx(G.ground,0.006,0.018,0.004,0.5135,ya,zc+i*0.02,wh);}
// (va con el falso techo: no aparece en la planta, que se mira por debajo de él)
// ventilación del baño 1: boca en el falso techo, conducto Ø125 por la cámara (sobre el falso techo y bajo el forjado), extractor en línea y salida por la pared del patio
const VB1={y:3.12, z:4.10, x0:9.95, xe:11.25, x1:12.75};
{const v=new THREE.Group(); G.fceil.add(v); const gal=mat('#b9bfc4',{metalness:0.7,roughness:0.35}), wh=mat('#f2f2ef',{roughness:0.5}), y=VB1.y, z=VB1.z, R=0.0625;
 const h=(a,b)=>{const c=cyl(v,R,R,b-a,(a+b)/2,y,z,gal,24); c.rotation.z=Math.PI/2; for(let x=a+0.35;x<b-0.1;x+=0.45){const j=cyl(v,R+0.004,R+0.004,0.03,x,y,z,gal,24); j.rotation.z=Math.PI/2;}};
 cyl(v,R,R,y-FT,VB1.x0,(y+FT)/2,z,gal,24); const el=new THREE.Mesh(new THREE.SphereGeometry(R+0.002,20,14),gal); el.position.set(VB1.x0,y,z); v.add(el);
 h(VB1.x0,VB1.xe-0.17); h(VB1.xe+0.17,VB1.x1); const bd=cyl(v,0.095,0.095,0.20,VB1.xe,y,z,wh,28); bd.rotation.z=Math.PI/2;
 for(const s of [-1,1]){const co=cyl(v,s>0?R:0.095,s>0?0.095:R,0.07,VB1.xe-s*0.135,y,z,wh,28); co.rotation.z=-Math.PI/2; } bx(v,0.10,0.05,0.08,VB1.xe,y+0.11,z,mat('#3a3d40',{roughness:0.6}));
 cyl(v,0.085,0.085,0.012,VB1.x0,FT-0.006,z,wh,32); cyl(v,0.05,0.05,0.016,VB1.x0,FT-0.014,z,mat('#d9d9d5',{roughness:0.6}),28);   // boca de extracción
 bx(G.fceil,0.42,0.006,0.42,VB1.xe,FT-0.003,z,mat('#ecebe6',{roughness:0.9}));   // registro del extractor en el falso techo del distribuidor
 const o=new THREE.Group(); o.position.set(VB1.x1,y,z); G.fceil.add(o); const gr=mat('#c4c8ca',{metalness:0.3,roughness:0.5}); bx(o,0.02,0.20,0.20,0.01,0,0,gr); bx(o,0.004,0.16,0.16,0.021,0,0,'#2a2d30'); for(let i=-3;i<=3;i++){const l=bx(o,0.03,0.006,0.16,0.03,i*0.024,0,gr); l.rotation.z=-0.6;}}
// ===== Cuadros (obra abstracta original generada) y galería de arte en la pasarela =====
function artTex(seed,w,h){let q=seed*9301+49297; const R=()=>(q=(q*16807)%2147483647)/2147483647;   // óleos originales de paisajes y ciudades
  const W=512, H=Math.round(512*h/w), cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
  const lin=(y0,y1,stops)=>{const g=c.createLinearGradient(0,y0,0,y1); stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s)); return g;};
  const ridge=(y,amp,col,step=W/14,jag=0.5)=>{c.fillStyle=col; c.beginPath(); c.moveTo(0,H); let yy=y; for(let x=0;x<=W+step;x+=step){yy=y+(R()-0.5)*amp+(R()-0.5)*amp*jag; c.lineTo(x,yy);} c.lineTo(W,H); c.closePath(); c.fill();};
  const blob=(x,y,rx,ry,col)=>{c.fillStyle=col; c.beginPath(); c.ellipse(x,y,rx,ry,0,0,6.283); c.fill();};
  const sky=(a,b,d)=>{c.fillStyle=lin(0,H*0.75,[a,b,d]); c.fillRect(0,0,W,H);};
  const clouds=(n,y0,y1,col)=>{for(let i=0;i<n;i++){const x=R()*W, y=y0+R()*(y1-y0); c.globalAlpha=0.55; for(let k=0;k<5;k++) blob(x+(R()-0.5)*60,y+(R()-0.5)*12,25+R()*35,8+R()*10,col);} c.globalAlpha=1;};
  const skyline=(base,minH,maxH,col,lit,winCol)=>{let x=-10; while(x<W){const bw=18+R()*42, bh=minH+R()*(maxH-minH); c.fillStyle=col; c.fillRect(x,base-bh,bw,bh+2);
      if(R()<0.15){c.fillRect(x+bw*0.4,base-bh-18-R()*30,bw*0.2,40);}
      if(lit) for(let yy=base-bh+6;yy<base-6;yy+=9) for(let xx=x+4;xx<x+bw-4;xx+=7) if(R()<lit){c.fillStyle=winCol; c.fillRect(xx,yy,3.5,4.5); c.fillStyle=col;}
      x+=bw+R()*3;}};
  const st=seed%8;
  if(st===0){ // montañas y lago
    sky('#7fa7cf','#cfe0ea','#eef2ee'); clouds(4,H*0.05,H*0.3,'#ffffff');
    ridge(H*0.42,60,'#8798ad',W/10,1); ridge(H*0.5,45,'#5f7488',W/12,1); ridge(H*0.58,25,'#3f5a4a',W/18);
    c.fillStyle=lin(H*0.62,H,['#6f93b0','#3a5a72']); c.fillRect(0,H*0.62,W,H*0.38);
    c.save(); c.globalAlpha=0.35; c.translate(0,H*1.24); c.scale(1,-1); c.drawImage(cv,0,H*0.38,W,H*0.24,0,H*0.38,W,H*0.24); c.restore();
    ridge(H*0.9,18,'#2f4a32',W/30);}
  else if(st===1){ // dehesa extremeña con encinas
    sky('#5f8fc4','#a9c8e0','#f0e6cf'); clouds(5,H*0.06,H*0.35,'#fbfaf5');
    ridge(H*0.55,20,'#9a9c6a',W/8); c.fillStyle=lin(H*0.58,H,['#d7b768','#b8913f']); c.fillRect(0,H*0.6,W,H*0.4); ridge(H*0.62,10,'#c9a75a',W/6);
    for(let i=0;i<14;i++){const y=H*0.6+R()*H*0.32, sc=0.4+(y-H*0.6)/(H*0.4)*1.2, x=R()*W; c.fillStyle='#4a3a2a'; c.fillRect(x-1.5*sc,y-14*sc,3*sc,14*sc);
      for(let k=0;k<6;k++) blob(x+(R()-0.5)*26*sc,y-18*sc+(R()-0.5)*8*sc,12*sc,8*sc,['#2f4a2a','#3d5a33','#24391f'][k%3]); c.globalAlpha=0.25; blob(x+6*sc,y+1,18*sc,3*sc,'#5a4320'); c.globalAlpha=1;}}
  else if(st===2){ // costa al atardecer
    sky('#3f4f86','#e98b5a','#f7c873'); blob(W*0.62,H*0.5,W*0.07,W*0.07,'#fff0b8');
    c.fillStyle=lin(H*0.55,H,['#f0a060','#4a4f7a','#28305a']); c.fillRect(0,H*0.55,W,H*0.45);
    for(let i=0;i<70;i++){c.globalAlpha=0.5; c.fillStyle='#ffd99a'; c.fillRect(W*0.62-20-R()*60+R()*80,H*0.56+R()*H*0.4,8+R()*30,2);} c.globalAlpha=1;
    c.fillStyle='#2a2230'; c.beginPath(); c.moveTo(0,H*0.38); for(let x=0;x<W*0.38;x+=12) c.lineTo(x,H*0.38+x*0.35+(R()-0.5)*10); c.lineTo(W*0.42,H); c.lineTo(0,H); c.fill();}
  else if(st===3){ // olivar
    sky('#8db3d6','#d7e3e8','#efe8d6'); ridge(H*0.45,30,'#a1a98e',W/8); ridge(H*0.52,18,'#8c9a72',W/10);
    c.fillStyle=lin(H*0.55,H,['#c9a978','#a6774b']); c.fillRect(0,H*0.55,W,H*0.45);
    for(let r=0;r<7;r++){const y=H*0.58+Math.pow(r/6,1.6)*H*0.38, sc=0.35+r*0.28; for(let x=(r%2)*20*sc;x<W+30;x+=55*sc){c.fillStyle='#5a4733'; c.fillRect(x-1.5*sc,y-10*sc,3*sc,10*sc);
      for(let k=0;k<5;k++) blob(x+(R()-0.5)*22*sc,y-15*sc+(R()-0.5)*7*sc,11*sc,7*sc,['#7f8d63','#96a37a','#6b7a52'][k%3]);}}}
  else if(st===4){ // ciudad al anochecer junto al río
    sky('#2c2f5a','#a35a7a','#f2a772'); skyline(H*0.62,H*0.12,H*0.4,'#2a2c45',0.35,'#ffd27a');
    c.fillStyle=lin(H*0.62,H,['#3a3a5e','#1c1d33']); c.fillRect(0,H*0.62,W,H*0.38);
    c.save(); c.globalAlpha=0.3; c.translate(0,H*1.24); c.scale(1,-1); c.drawImage(cv,0,H*0.3,W,H*0.32,0,H*0.3,W,H*0.32); c.restore();
    for(let i=0;i<60;i++){c.globalAlpha=0.55; c.fillStyle='#ffcf7a'; c.fillRect(R()*W,H*0.64+R()*H*0.33,6+R()*14,1.5);} c.globalAlpha=1;}
  else if(st===5){ // calle de una ciudad en perspectiva
    c.fillStyle=lin(0,H*0.5,['#9cc0dd','#e9eef0']); c.fillRect(0,0,W,H); const vx=W*(0.4+R()*0.2), vy=H*0.48;
    for(const side of [-1,1]){let x0=side<0?0:W; for(let i=0;i<6;i++){const x1=x0+(vx-x0)*0.32, col=['#d8b48a','#c98c62','#e6d5b8','#b77c5a','#efe4cf','#a9b3b9'][Math.floor(R()*6)];
      const top0=H*0.08+R()*H*0.12, top1=vy-(vy-top0)*0.68; c.fillStyle=col; c.beginPath(); c.moveTo(x0,top0); c.lineTo(x1,top0+(vy-top0)*0.32); c.lineTo(x1,H-(H-vy)*0.32); c.lineTo(x0,H); c.fill();
      c.fillStyle='rgba(60,50,45,0.55)'; for(let k=1;k<5;k++){const t=k/5, xx=x0+(x1-x0)*t; for(let m=1;m<5;m++){const yA=top0+(vy-top0)*0.32*t+((H-(H-vy)*0.32*t)-(top0+(vy-top0)*0.32*t))*m/5; c.fillRect(xx-2,yA,4*(1-t*0.3),8*(1-t*0.3));}}
      x0=x1;}}
    c.fillStyle='#8a8478'; c.beginPath(); c.moveTo(W*0.2,H); c.lineTo(vx,vy); c.lineTo(W*0.8,H); c.fill();}
  else if(st===6){ // ciudad de noche con luna
    c.fillStyle=lin(0,H,['#0b1430','#1d2a55','#2a2f4a']); c.fillRect(0,0,W,H); for(let i=0;i<120;i++){c.fillStyle='rgba(255,255,240,'+(0.3+R()*0.6)+')'; c.fillRect(R()*W,R()*H*0.5,1.4,1.4);}
    blob(W*0.75,H*0.18,W*0.05,W*0.05,'#f7f1d6'); skyline(H*0.78,H*0.15,H*0.5,'#141a30',0.45,'#ffcf6e'); c.fillStyle='#10131f'; c.fillRect(0,H*0.78,W,H*0.22);}
  else { // pueblo blanco en la ladera
    sky('#4f86c6','#a8c9e6','#eef3f4'); clouds(3,H*0.05,H*0.25,'#ffffff');
    c.fillStyle=lin(H*0.35,H,['#b9a36f','#8d7a4a']); c.beginPath(); c.moveTo(0,H); c.lineTo(0,H*0.55); c.quadraticCurveTo(W*0.5,H*0.25,W,H*0.5); c.lineTo(W,H); c.fill();
    for(let i=0;i<70;i++){const x=W*0.12+R()*W*0.76, top=H*0.32+Math.abs(x-W*0.5)/W*H*0.45+R()*H*0.35, bw=16+R()*22, bh=10+R()*14;
      c.fillStyle=['#f6f3ec','#ece6da','#fbfaf6'][i%3]; c.fillRect(x,top,bw,bh); c.fillStyle='#b65a35'; c.beginPath(); c.moveTo(x-2,top); c.lineTo(x+bw/2,top-5); c.lineTo(x+bw+2,top); c.fill();
      c.fillStyle='#3a3a3a'; if(R()<0.6) c.fillRect(x+bw*0.3,top+bh*0.4,3,4);}
    c.fillStyle='#f3efe6'; c.fillRect(W*0.47,H*0.18,14,46); c.fillStyle='#b65a35'; c.beginPath(); c.moveTo(W*0.47-2,H*0.18); c.lineTo(W*0.47+7,H*0.12); c.lineTo(W*0.47+16,H*0.18); c.fill();}
  // pincelada al óleo: toques cortos del color de debajo
  const img=c.getImageData(0,0,W,H).data;
  for(let i=0;i<6500;i++){const x=Math.floor(R()*W), y=Math.floor(R()*H), k=(y*W+x)*4; c.fillStyle=`rgba(${img[k]},${img[k+1]},${img[k+2]},0.6)`;
    c.beginPath(); c.ellipse(x,y,2.2+R()*3.8,1+R()*1.6,(R()-0.5)*0.9,0,6.283); c.fill();}
  for(let i=0;i<3000;i++){c.fillStyle=`rgba(${R()<0.5?'0,0,0':'255,255,255'},0.05)`; c.fillRect(R()*W,R()*H,1.5,1.5);}
  const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;}
const FRAMES={black:mat('#151515',{roughness:0.5}),oak:woodM('#b58a5a',0.5),gold:mat('#b08d4f',{metalness:0.8,roughness:0.35}),white:lacqM('#f4f3ef')};
const brass=mat('#b8955a',{metalness:0.85,roughness:0.3});
let artSeed=3;
// lámpara de cuadro: brazo y barra de latón con difusor cálido y baño de luz sobre el cuadro y la pared (sin foco real, para no cargar el dibujo en el móvil)
const PICL=[];
let PICTX=null;
function picLamp(g,w,h,L,art){const y=h/2+0.06;
  const bar=cyl(g,0.014,0.014,L,0,y+0.012,0.15,brass,14); bar.rotation.z=Math.PI/2; for(const x of L>1.2?[-L*0.35,0,L*0.35]:[0]){cyl(g,0.006,0.006,0.15,x,y+0.012,0.075,brass,8).rotation.x=Math.PI/2; const r=cyl(g,0.022,0.022,0.01,x,y+0.012,0.006,brass,16); r.rotation.x=Math.PI/2;}
  const em=new THREE.MeshStandardMaterial({color:'#fff2dc',emissive:WARM,emissiveIntensity:2.6}); bx(g,L*0.96,0.004,0.014,0,y-0.003,0.15,em).castShadow=false;
  if(!PICTX){const cv=document.createElement('canvas'); cv.width=cv.height=128; const c=cv.getContext('2d'); c.save(); c.scale(1,1.7); const gr=c.createRadialGradient(64,8,4,64,8,64); gr.addColorStop(0,'rgba(255,214,150,1)'); gr.addColorStop(0.45,'rgba(255,200,130,0.45)'); gr.addColorStop(1,'rgba(255,190,120,0)'); c.fillStyle=gr; c.fillRect(0,0,128,128); c.restore(); PICTX=new THREE.CanvasTexture(cv); PICTX.colorSpace=THREE.SRGBColorSpace;}
  const wm=new THREE.MeshBasicMaterial({map:PICTX,transparent:true,opacity:0.55,blending:THREE.AdditiveBlending,depthWrite:false}), wash=new THREE.Mesh(new THREE.PlaneGeometry(w+0.7,h+0.75),wm); wash.position.set(0,-0.18,0.005); wash.renderOrder=2; g.add(wash);
  art.emissive=new THREE.Color('#ffe2bd'); art.emissiveMap=art.map; art.emissiveIntensity=0.38; PICL.push({wash,em,art});}
function picOn(on){TLAMP.emissiveIntensity=on?1.15:0; TBULB.emissiveIntensity=on?3:0; for(const p of PICL){p.wash.visible=on; p.em.emissiveIntensity=on?2.6:0; p.art.emissiveIntensity=on?0.38:0;}}
function painting(gr,x,y,z,ry,w,h,frame='black',lit=false){x=fr(x,'x'); z=fr(z,'z');const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; gr.add(g);
  const fm=FRAMES[frame], f=0.035, dp=0.035, mount=frame==='black'||frame==='white';
  bx(g,w,f,dp,0,h/2-f/2,dp/2,fm); bx(g,w,f,dp,0,-h/2+f/2,dp/2,fm); bx(g,f,h-2*f,dp,-w/2+f/2,0,dp/2,fm); bx(g,f,h-2*f,dp,w/2-f/2,0,dp/2,fm);
  const iw=w-2*f, ih=h-2*f; if(mount) bx(g,iw,ih,0.004,0,0,0.012,'#f7f5ef');
  const aw=mount?iw*0.78:iw, ah=mount?ih*0.78:ih, cm=new THREE.Mesh(new THREE.PlaneGeometry(aw,ah),new THREE.MeshStandardMaterial({map:artTex(artSeed++,aw,ah),roughness:0.85}));
  cm.position.z=mount?0.0145:0.02; g.add(cm);
  if(lit){ELREG.push({k:'luz',x,z,y:y+h/2+0.1,sub:'cuadro'}); // lámpara de cuadro de latón con foco cálido individual
    picLamp(g,w,h,w*0.55,cm.material);}
  return g;}
function shelfWall(gr,x,y,z,ry,w){x=fr(x,'x'); z=fr(z,'z'); // baldas flotantes con libros y tira LED cálida bajo cada balda
  const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; gr.add(g); const m=woodM('#cfae86',0.4), led=new THREE.MeshStandardMaterial({color:'#fff3df',emissive:WARM,emissiveIntensity:2.4});
  for(const yy of [0.95,1.4,1.85]){rb(g,w,0.035,0.24,0,yy,0.12,m,0.006,2); bx(g,w-0.08,0.008,0.012,0,yy-0.022,0.2,led);
    const bg=new THREE.Group(); bg.position.z=0.1; g.add(bg); books(bg,w-0.18,yy+0.018,0,0.2); cyl(g,0.04,0.035,0.14,w/2-0.08,yy+0.088,0.12,ceramM,16);}
  bx(g,w+0.04,1.05,0.006,0,1.4,0.004,new THREE.MeshStandardMaterial({color:'#efe9de',emissive:WARM,emissiveIntensity:0.12,roughness:0.95}));
  return g;}
// ===== televisión encendida: documental de naturaleza de La Serena y La Siberia extremeña (la primera escena es la fotografía del cliente; las demás, dibujadas) =====
function tvMat(){return tvMat.m||(tvMat.m=new THREE.MeshBasicMaterial({color:'#d8dde0',toneMapped:false}));}
const TV=(()=>{const W=960,H=540, cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d'), tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8; const m=tvMat(); m.map=tx; m.needsUpdate=true;
 const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647, DUR=11, FADE=1.2;
 const grad=(y0,y1,L)=>{const g=c.createLinearGradient(0,y0,0,y1); L.forEach(([k,col])=>g.addColorStop(k,col)); return g;}, sky=(L,y=H)=>{c.fillStyle=grad(0,y,L); c.fillRect(0,0,W,y);};
 const ridge=(y,a,s,col,dx=0)=>{c.fillStyle=col; c.beginPath(); c.moveTo(0,H); for(let x=0;x<=W;x+=6){const u=(x+dx)/W*6.283; c.lineTo(x,y-a*(0.5*Math.sin(u*1.3+s)+0.3*Math.sin(u*3.1+s*2.3)+0.14*Math.sin(u*7.7+s*4.1)+0.06*Math.sin(u*19+s)));} c.lineTo(W,H); c.fill();};
 const oak=(x,y,r,q,col=['#2f3d22','#43552d','#5a6c3a'])=>{c.fillStyle='#3b2d20'; c.beginPath(); c.moveTo(x-r*0.10,y); c.lineTo(x-r*0.05,y-r*0.8); c.lineTo(x+r*0.06,y-r*0.8); c.lineTo(x+r*0.11,y); c.fill(); c.fillStyle='rgba(20,24,10,.28)'; c.beginPath(); c.ellipse(x+r*0.3,y+r*0.04,r*1.15,r*0.13,0,0,7); c.fill();
  for(let k=0;k<3;k++){c.fillStyle=col[k]; for(let i=0;i<16;i++){const a=q()*6.283, d=Math.sqrt(q())*r*(0.80-k*0.12); c.beginPath(); c.ellipse(x+Math.cos(a)*d*1.15-k*r*0.10,y-r*1.12+Math.sin(a)*d*0.55-k*r*0.10,r*(0.34-k*0.08),r*(0.25-k*0.06),0,0,7); c.fill();}}};
 const bird=(x,y,s,f,col)=>{const w=Math.sin(f)*0.5; c.strokeStyle=col; c.lineWidth=s*0.13; c.lineCap='round'; c.beginPath(); c.moveTo(x-s,y-s*w); c.quadraticCurveTo(x-s*0.45,y-s*(0.22+w*0.5),x,y); c.quadraticCurveTo(x+s*0.45,y-s*(0.22+w*0.5),x+s,y-s*w); c.stroke();};
 const crane=(x,y,s,f,col)=>{bird(x,y,s,f,col); c.lineWidth=s*0.09; c.beginPath(); c.moveTo(x-s*0.75,y+s*0.10); c.lineTo(x+s*0.72,y-s*0.10); c.stroke(); c.lineWidth=s*0.17; c.beginPath(); c.moveTo(x-s*0.2,y+0.02*s); c.lineTo(x+s*0.2,y-0.03*s); c.stroke();};
 const vult=(x,y,s,a)=>{c.save(); c.translate(x,y); c.rotate(a); c.fillStyle='#2c231c'; c.beginPath(); c.moveTo(-s,-s*0.10); c.quadraticCurveTo(-s*0.5,-s*0.34,-s*0.1,-s*0.14); c.lineTo(s*0.1,-s*0.14); c.quadraticCurveTo(s*0.5,-s*0.34,s,-s*0.10); c.lineTo(s*0.93,s*0.10); c.quadraticCurveTo(s*0.5,s*0.10,s*0.16,s*0.12); c.lineTo(s*0.1,s*0.30); c.lineTo(-s*0.1,s*0.30); c.lineTo(-s*0.16,s*0.12); c.quadraticCurveTo(-s*0.5,s*0.10,-s*0.93,s*0.10); c.fill(); c.restore();};
 const sheep=(x,y,s,q,t)=>{const b=Math.sin(t*0.9+x)*s*0.04; c.fillStyle='rgba(40,34,10,.25)'; c.beginPath(); c.ellipse(x,y,s*0.75,s*0.10,0,0,7); c.fill(); c.strokeStyle='#4b4036'; c.lineWidth=s*0.10; for(const k of [-0.42,-0.26,0.24,0.40]){c.beginPath(); c.moveTo(x+k*s,y-s*0.35); c.lineTo(x+k*s,y); c.stroke();}
  c.fillStyle='#d8cdb4'; for(let i=0;i<9;i++){const a=i/9*6.283; c.beginPath(); c.ellipse(x+Math.cos(a)*s*0.40,y-s*0.56+Math.sin(a)*s*0.17,s*0.24,s*0.20,0,0,7); c.fill();} c.fillStyle='#e8dfc9'; c.beginPath(); c.ellipse(x-s*0.05,y-s*0.64,s*0.46,s*0.20,0,0,7); c.fill(); c.fillStyle='#b9a88c'; c.beginPath(); c.ellipse(x+s*0.72,y-s*0.36+b,s*0.19,s*0.12,0.9,0,7); c.fill();};
 const S=[
  ['La Serena','Sierras, olivares y berrocales',t=>{const im=TV.ph; if(im&&im.width){const h=im.height, w=h*W/H, x=(im.width-w)*(0.08+0.84*t/DUR); c.drawImage(im,x,0,w,h,0,0,W,H);} else sky([[0,'#2f74c0'],[1,'#dfe9ee']]);}],
  ['Embalse de La Serena','Grullas al dormidero, al caer la tarde',t=>{sky([[0,'#3b4a7a'],[0.45,'#d9865a'],[0.62,'#f6c987']]); c.fillStyle='#fff1c9'; c.beginPath(); c.arc(650,300+t*2.2,26,0,7); c.fill(); ridge(335,46,1.2,'#6d5a6b',t*1.5); ridge(352,26,3.4,'#4a4152',t*2.5);
    c.fillStyle=grad(350,H,[[0,'#eeb67c'],[0.4,'#b97765'],[1,'#3d4469']]); c.fillRect(0,352,W,H-352); const q=rnd(7); for(let i=0;i<90;i++){const y=356+Math.pow(q(),1.6)*180, w=20+q()*90*(y-340)/120, x=(q()*W+Math.sin(t*0.7+i)*10)%W; c.fillStyle=i%3?'rgba(255,226,170,.16)':'rgba(50,45,80,.16)'; c.fillRect(x,y,w,1.5+(y-350)*0.014);} c.fillStyle='rgba(255,240,200,.35)'; for(let i=0;i<26;i++){const y=358+i*6.8; c.fillRect(650-(8+i*1.1)*(1+0.35*Math.sin(t*2+i*1.7)),y,(16+i*2.2),2.4);}
    for(let i=0;i<17;i++){const k=i-8, x=-60+t*62+(-Math.abs(k)*36)+260, y=150+k*13+Math.sin(t*0.8+i)*3; crane(x,y,17,t*5.2+i*0.6,'#2b2436');} for(let i=0;i<9;i++){const k=i-4; crane(-180+t*50-Math.abs(k)*24+260,250+k*9,10,t*5.6+i,'#4a3a48');} ridge(545,34,5.1,'#231f2a');}],
  ['La Serena','Dehesa y oveja merina, camino de la trashumancia',t=>{sky([[0,'#5f9bd3'],[0.55,'#dcebf2']]); ridge(262,52,0.7,'#8aa0ab',t*2); ridge(285,30,2.6,'#7f9180',t*3); c.fillStyle=grad(270,H,[[0,'#b9b06a'],[0.45,'#a79a4c'],[1,'#7d7a35']]); c.fillRect(0,290,W,H-290); const q=rnd(23); for(let i=0;i<15;i++){const z=i/14, x=((i*173+40)%1100)-60-t*(3+z*7); oak(x,300+z*62,14+z*30,q);} const g=rnd(5); for(let i=0;i<260;i++){const y=330+g()*210; c.fillStyle=i%2?'rgba(214,200,120,.45)':'rgba(84,92,38,.40)'; c.fillRect(g()*W,y,1.6,3+(y-320)*0.045);}
    for(let i=0;i<13;i++){const z=(i%5)/4, x=60+((i*211)%860)+t*(5+z*7)-30; sheep(x,392+z*112+(i%3)*5,30+z*34,q,t);}}],
  ['La Siberia extremeña','Reserva de la Biosfera · buitres leonados sobre el Guadiana',t=>{sky([[0,'#3f86c6'],[0.6,'#d8e8ee']]); ridge(270,70,4.2,'#93a7b2',t*1.4); ridge(315,64,1.9,'#6f8576',t*2.2); c.fillStyle=grad(330,440,[[0,'#7fb0c6'],[1,'#2f6d8a']]); c.fillRect(0,338,W,130); const q=rnd(11); for(let i=0;i<50;i++){c.fillStyle='rgba(235,248,252,.20)'; c.fillRect((q()*W+t*6)%W,344+q()*110,20+q()*70,1.6);}
    const rock=(sx,x0,h,s)=>{const r=rnd(s); for(let k=0;k<3;k++){c.fillStyle=['#7a6c5b','#98876f','#b3a084'][k]; c.beginPath(); c.moveTo(sx>0?0:W,H); let y=H-h+k*34; c.lineTo(sx>0?0:W,y); for(let i=1;i<=9;i++){const x=i/9*(x0-k*46); y+=h/9*(0.6+r()*0.8); c.lineTo(sx>0?x-r()*14:W-x+r()*14,y-r()*20); c.lineTo(sx>0?x:W-x,Math.min(H,y+r()*16));} c.lineTo(sx>0?x0-k*46:W-x0+k*46,H); c.fill();} for(let i=0;i<14;i++){const x=r()*x0*0.8; oak(sx>0?x:W-x,H-h*(1-x/x0)+36+r()*40,7+r()*9,r,['#33421f','#48592c','#5d6f3a']);}}; rock(1,430,330,3); rock(-1,360,250,9);
    for(let i=0;i<5;i++){const a=t*(0.30+i*0.03)+i*1.35, R=120+i*26, x=520+Math.cos(a)*R, y=165+Math.sin(a)*R*0.30+i*7; vult(x,y,i?20+i*4:44,Math.cos(a)*0.35);}}],
  ['La Siberia extremeña','Amanecer en la dehesa · tiempo de berrea',t=>{sky([[0,'#7d8fb0'],[0.4,'#f0b98d'],[0.62,'#fbe3b8']]); ridge(300,60,2.2,'#a88b8c',t*1.6); ridge(330,34,4.4,'#7d6a6b',t*2.6); for(let k=0;k<4;k++){c.fillStyle=`rgba(255,236,206,${0.20-k*0.03})`; c.beginPath(); c.ellipse(260+k*190+Math.sin(t*0.2+k)*40,352+k*16,360,22,0,0,7); c.fill();} const q=rnd(31), dk=['#2d2620','#3a3026','#4a3c2d']; for(let i=0;i<7;i++) oak(60+i*150-t*4,392+(i%3)*14,34+(i%3)*12,q,dk); ridge(438,18,1.1,'#2a231d');
    const x=560+t*3.2,y=440,s=1.25; c.save(); c.translate(x,y); c.scale(s,s); c.fillStyle=c.strokeStyle='#1d1713'; c.lineCap='round'; c.lineJoin='round'; c.beginPath(); c.ellipse(0,-52,38,15,-0.04,0,7); c.fill(); c.beginPath(); c.moveTo(24,-62); c.quadraticCurveTo(38,-84,46,-96); c.lineTo(58,-90); c.quadraticCurveTo(50,-66,38,-46); c.fill(); const up=-0.45-0.12*Math.sin(t*1.4); c.save(); c.translate(52,-95); c.rotate(up); c.beginPath(); c.ellipse(11,0,15,6,0,0,7); c.fill(); c.restore();
    c.lineWidth=5; for(const [a,b] of [[-30,-34],[-24,-20],[24,22],[31,36]]){c.beginPath(); c.moveTo(a,-46); c.lineTo(b-2,-22); c.lineTo(b,0); c.stroke();} c.lineWidth=2.6; for(const k of [0,1]){const o=k*7; c.beginPath(); c.moveTo(50+o*0.4,-100); c.bezierCurveTo(36+o,-114,30+o,-132,40+o*1.6,-150); c.stroke(); for(const [px,py,ex,ey] of [[42,-110,56,-120],[35,-122,24,-136],[35,-134,48,-146]]){c.beginPath(); c.moveTo(px+o,py); c.lineTo(ex+o,ey); c.stroke();}} c.restore();
    c.fillStyle='rgba(255,240,215,.35)'; for(let k=0;k<3;k++){const u=((t*0.7+k/3)%1); c.globalAlpha=(1-u)*0.5; c.beginPath(); c.arc(x+92+u*46,y-128-u*22,5+u*15,0,7); c.fill();} c.globalAlpha=1; const g=rnd(8); for(let i=0;i<170;i++){c.strokeStyle='#17120e'; c.lineWidth=1.5; const gx=g()*W, h=14+g()*34; c.beginPath(); c.moveTo(gx,H); c.quadraticCurveTo(gx+4,H-h*0.6,gx+8+Math.sin(t+gx)*3,H-h-26); c.stroke();}}]];
 const cap=(i,t)=>{const a=Math.min(1,Math.max(0,(t-1)/0.8),Math.max(0,(DUR-0.8-t)/0.8)); if(a<=0) return; c.globalAlpha=a; c.fillStyle=grad(400,H,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.62)']]); c.fillRect(0,400,W,H-400); c.fillStyle='#fff'; c.font='600 34px "Helvetica Neue",Arial,sans-serif'; c.fillText(S[i][0],44,476); c.font='400 21px "Helvetica Neue",Arial,sans-serif'; c.fillText(S[i][1],44,507); c.globalAlpha=1;};
 let last=-1; const O=new THREE.Vector3(5.965-CX,1.33,8.5-CZ);
 const draw=T=>{const n=S.length, k=Math.floor(T/DUR)%n, t=T%DUR; c.globalAlpha=1; S[k][2](t); cap(k,t); if(t<FADE){c.fillStyle=`rgba(0,0,0,${1-t/FADE})`; c.fillRect(0,0,W,H);} else if(t>DUR-FADE*0.5){c.fillStyle=`rgba(0,0,0,${(t-DUR+FADE*0.5)/(FADE*0.5)})`; c.fillRect(0,0,W,H);} tx.needsUpdate=true;};
 const near=()=>G.gfurn.visible&&camera.position.distanceTo(O)<9;
 return {ph:null,draw,near,tick(t){const s=t/1000; if(s-last<(near()?0.045:0.9)) return; last=s; draw(s);}};})();
window.__TV=TV;
{const gl=new THREE.PointLight('#bcd4e6',1.6,4,2); gl.position.set(5.965,1.35,8.15); lampsG.add(gl);}   // resplandor de la pantalla sobre el salón
painting(G.gfurn,10.895,1.62,0.305,0,1.1,0.62,'oak',true);            // dormitorio: sobre el cabecero
painting(G.gfurn,8.35,1.60,5.605,0,0.62,0.9,'black',true); painting(G.gfurn,3.35,1.60,8.595,Math.PI,1.1,0.8,'oak',true);
// pared del sofá: cinco cuadros centrados sobre él, a la misma altura (el del extremo derecho es el anterior)
for(const [x,w,h,f] of [[3.58,0.62,0.9,'black'],[4.93,0.62,0.9,'black'],[5.965,1.1,0.8,'oak'],[7.0,0.62,0.9,'black']]) painting(G.gfurn,x,1.60,5.605,0,w,h,f,true);   // salón
// cuadro mural del comedor: panorámica del cliente a todo el ancho del paño de la medianera, sin recortar
{const TEX_MUR='img/mur-7dcab50d.jpg';
 const t=loader.load(TEX_MUR); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; const w=3.52, h=1.063; t.wrapT=THREE.ClampToEdgeWrapping; t.repeat.y=h/1.663; t.offset.y=0.30/1.663; {const im=new Image(); im.onload=()=>{TV.ph=im;}; im.src=TEX_MUR;}   // panorámico: 30 cm menos por arriba y 30 cm menos por abajo
 const ed=mat('#2b2e31',{roughness:0.8}), im=new THREE.MeshStandardMaterial({map:t,roughness:0.85,envMapIntensity:0.35});
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,0.03),[ed,ed,ed,ed,im,ed]); m.position.set((8.53+12.05)/2,0.88+h/2,8.583); m.rotation.y=Math.PI; m.castShadow=true; m.receiveShadow=true; G.gfurn.add(m);
 const q=new THREE.Group(); q.position.set((8.53+12.05)/2,0.88+h/2,8.598); q.rotation.y=Math.PI; G.gfurn.add(q); picLamp(q,w,h,2.6,im); ELREG.push({k:'luz',x:(8.53+12.05)/2,z:8.598,y:0.88+h+0.06,sub:'cuadro'});}
// ===== Climatización (multisplit), aerotermia de ACS y cuadro eléctrico =====
MEAS.acOut=0; MEAS.dhwOut=0; MEAS.splitWall=0; MEAS.cassette=0;
const unitM=new THREE.MeshPhysicalMaterial({color:'#e9eae6',roughness:0.42,metalness:0.12,clearcoat:0.3,envMapIntensity:0.6}), grilleM=mat('#2b2e31',{roughness:0.6,metalness:0.4}), bracketM=mat('#3a3d40',{roughness:0.5,metalness:0.6}), pipeM=mat('#f2f1ec',{roughness:0.85});
function outUnit(gr,x,y,z,ry,w,h,d,kind){const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; gr.add(g);   // local: espalda en z=0 contra la pared, frente hacia +z
  rb(g,w,h,d,0,h/2,d/2,unitM,0.015,2);
  const fr=Math.min(h*0.42,w*0.3), fx=-w/2+fr+0.05;
  const disc=new THREE.Mesh(new THREE.CircleGeometry(fr,32),grilleM); disc.position.set(fx,h/2,d+0.002); g.add(disc);
  for(const k of [0.3,0.55,0.8,1]){const t=new THREE.Mesh(new THREE.TorusGeometry(fr*k,0.004,6,40),unitM); t.position.set(fx,h/2,d+0.006); g.add(t);}
  for(let i=0;i<6;i++) bx(g,fr*2,0.005,0.005,fx,h/2,d+0.007,unitM).rotation.z=i*Math.PI/6;
  for(let i=0;i<7;i++) bx(g,w*0.3,0.006,0.004,w/2-0.03-w*0.15,h*0.2+i*h*0.09,d+0.002,grilleM);
  rb(g,0.13,0.17,0.06,w/2-0.08,0.13,d-0.01,unitM,0.01,2);
  for(const [py,r] of [[0.1,0.014],[0.15,0.01]]){const pp=cyl(g,r,r,d*0.5+0.08,w/2+0.025,py,d*0.25-0.04,pipeM,10); pp.rotation.x=Math.PI/2;}
  for(const sx of [-1,1]){const bxx=sx*w*0.34; bx(g,0.03,0.03,d+0.1,bxx,-0.015,d/2-0.03,bracketM); bx(g,0.03,0.42,0.03,bxx,-0.2,-0.015,bracketM);
    const dg=bx(g,0.025,0.42,0.025,bxx,-0.17,d*0.45,bracketM); dg.rotation.x=0.62; cyl(g,0.018,0.018,0.02,bxx,0.01,d/2,blackM,10);}
  if(kind==='dhw') bx(g,0.12,0.04,0.004,w/2-0.12,h-0.07,d+0.003,new THREE.MeshStandardMaterial({color:'#7fc8ff',emissive:'#2e8ae6',emissiveIntensity:0.5}));
  ELREG.push({k:kind==='dhw'?'dhw':'ue',x:x-d/2,y:y+h/2,z}); if(kind==='dhw') MEAS.dhwOut++; else MEAS.acOut++; return g;}
function splitWall(gr,x,y,z,ry,w=0.85){const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; gr.add(g); const h=0.29,d=0.21;   // y = parte inferior
  rb(g,w,h,d,0,h/2,d/2,unitM,0.045,4); bx(g,w*0.9,0.012,0.02,0,0.035,d-0.012,grilleM); const lv=rb(g,w*0.88,0.05,0.012,0,0.035,d+0.006,unitM,0.004,1); lv.rotation.x=0.45;
  bx(g,0.05,0.01,0.004,w*0.33,h*0.55,d+0.002,new THREE.MeshStandardMaterial({color:'#bfe6ff',emissive:'#58b6ff',emissiveIntensity:0.6})); ELREG.push({k:'ui',x,y:y+0.15,z}); MEAS.splitWall++; if(x>=22.94) MEAS.main.splitWall++; return g;}
function cassette(gr,x,ceil,z){const g=new THREE.Group(); g.position.set(x,ceil,z); gr.add(g); const s=0.62;
  rb(g,s,0.035,s,0,-0.0175,0,unitM,0.01,2); bx(g,s*0.42,0.004,s*0.42,0,-0.037,0,grilleM);
  for(let i=1;i<6;i++){bx(g,s*0.42,0.002,0.004,0,-0.04,-s*0.21+i*s*0.07,unitM);}
  for(const a of [-1,1]){bx(g,s*0.6,0.004,0.05,0,-0.037,a*s*0.38,grilleM); bx(g,0.05,0.004,s*0.6,a*s*0.38,-0.037,0,grilleM);} ELREG.push({k:'ui',x,y:ceil-0.03,z}); MEAS.cassette++; if(x>=22.94) MEAS.main.cassette++;}
// unidades sobre la cubierta del cuerpo trasero, contra el muro posterior del cuerpo de dos alturas: bomba de calor de la aerotermia y exterior del multisplit
outUnit(G.upper,12.80,FL1+0.80,7.55,Math.PI/2,0.80,0.55,0.29,'ac'); outUnit(G.upper,12.80,FL1+0.55,6.15,Math.PI/2,1.10,0.80,0.38,'dhw');
splitWall(lampsG,8.45,2.28,8.595,Math.PI);          // salón y comedor
splitWall(lampsG,11.08,2.28,3.405,Math.PI);         // dormitorio, junto a la puerta
// cuadro general de mando y protección empotrado: caja de chapa galvanizada, tapa transparente; canalizaciones por el interior del muro
function buildCuadro(ROWS){const g=new THREE.Group(); if(buildCuadro.g){buildCuadro.g.parent&&buildCuadro.g.parent.remove(buildCuadro.g); disposeKids(buildCuadro.g);} buildCuadro.g=g; fg.add(g);
 // empotrado en el muro de la cochera, a la izquierda de la puerta de paso, con puerta transparente ahumada;
 // filas de 24 módulos con exactamente los aparatos del esquema unifilar; la parte alta queda a 2,00 m y crece hacia abajo con las filas
 const MODS=24, MOD=0.018, W=MODS*MOD+0.12, H=Math.max(0.67,0.12+ROWS.length*0.165+0.05), D=0.13, YT=2.00, steel=mat('#9aa0a4',{metalness:0.85,roughness:0.42}), dk=mat('#2a2d30',{roughness:0.6}), white=mat('#f1f1ee',{roughness:0.5});
 g.position.set(0.94,YT-H,5.50); g.scale.z=0.77;
 bx(g,W,H,0.01,0,H/2,0.005,steel); for(const sx of [-1,1]) bx(g,0.012,H,D,sx*(W/2-0.006),H/2,D/2,steel); for(const yy of [0.006,H-0.006]) bx(g,W,0.012,D,0,yy,D/2,steel);
 ROWS.forEach((row,ri)=>{const yr=H-0.12-ri*0.165; bx(g,MODS*MOD+0.03,0.035,0.006,0,yr,0.016,steel);
   const cv=document.createElement('canvas'); cv.width=1024; cv.height=48; const c=cv.getContext('2d'); c.fillStyle='#f4f1e6'; c.fillRect(0,0,1024,48); c.fillStyle='#222'; c.font='bold 17px monospace'; c.textAlign='center'; c.textBaseline='middle';
   let xx=-MODS/2*MOD; for(const [lab,n,ty] of row){const wd=n*MOD, xc=xx+wd/2;
     if(ty==='blank'){bx(g,wd-0.001,0.045,0.006,xc,yr,0.085,white);} else {
       bx(g,wd-0.001,0.085,0.06,xc,yr,0.05,white); bx(g,wd-0.003,0.045,0.014,xc,yr,0.087,white);
       const lc=ty==='iga'?'#3a3d40':ty==='rcd'?'#2f6fb3':ty==='spd'?'#8a9096':'#23262a'; bx(g,Math.min(wd*0.45,0.012),0.02,0.014,xc,yr+0.007,0.1,mat(lc,{roughness:0.5}));
       if(ty==='rcd') cyl(g,0.004,0.004,0.006,xc+wd*0.28,yr-0.012,0.096,'#f2c230',8).rotation.x=Math.PI/2;
       if(ty==='spd') for(const k of [-1,1]) bx(g,0.01,0.008,0.004,xc+k*0.018,yr-0.012,0.095,mat('#3fb34f',{roughness:0.4}));
       c.fillText(lab,512+(xc/(MODS*MOD))*1024,24);}
     xx+=wd;}
   const lt=new THREE.CanvasTexture(cv); lt.colorSpace=THREE.SRGBColorSpace; const lm=new THREE.Mesh(new THREE.PlaneGeometry(MODS*MOD,0.016),new THREE.MeshStandardMaterial({map:lt,roughness:0.8})); lm.position.set(0,yr-0.063,0.095); g.add(lm);});
 // puerta de policarbonato transparente ligeramente ahumada, con marco y maneta
 for(const [w2,h2,x2,y2] of [[W,0.03,0,0.015],[W,0.03,0,H-0.015],[0.03,H,-W/2+0.015,H/2],[0.03,H,W/2-0.015,H/2]]) bx(g,w2,h2,0.012,x2,y2,D+0.006,dk);
 bx(g,W-0.06,H-0.06,0.004,0,H/2,D+0.004,new THREE.MeshPhysicalMaterial({color:'#59636a',transparent:true,opacity:0.32,roughness:0.05,envMapIntensity:1.3,depthWrite:false}));
 rb(g,0.02,0.09,0.02,W/2-0.04,H/2,D+0.02,blackM,0.006,1);
 for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]) cyl(g,0.006,0.006,0.006,sx*(W/2-0.015),H/2+sy*(H/2-0.015),D+0.014,steel,8).rotation.x=Math.PI/2;
 // tapajuntas blanco alrededor, sobre el paramento
 for(const [w2,h2,x2,y2] of [[W+0.12,0.04,0,-0.02],[W+0.12,0.04,0,H+0.02],[0.06,H+0.08,-W/2-0.03,H/2],[0.06,H+0.08,W/2+0.03,H/2]]) bx(g,w2,h2,0.008,x2,y2,D+0.004,white);}
// fotovoltaica de autoconsumo (propuesta): módulos coplanares en el faldón a C/ Cerrillo, orientado al suroeste
const FVP={W:1.722,Hs:1.134,Wp:430,Voc:39.6,Vmp:33.0,Imp:13.0,Isc:13.8,beta:-0.27};      // módulo monocristalino de 430 Wp
const FV_N=4, FV_Z0=0.95, FV_ROWS=[[1.70,2.83],[2.86,3.99]];                              // dos filas de cuatro, con el lado largo paralelo a la fachada
const HSL=(RR-RE)/(6.615-0.50), hRoofX=x=>RE+(x<=6.615?(x-0.5)*HSL:(12.5-x)*(RR-RE)/(12.5-6.615))+0.12;   // cota local de la cara superior del panel
{const a=Math.atan(HSL), W=FVP.W, Hs=FVP.Hs, cv=document.createElement('canvas'); cv.width=512; cv.height=336; const c=cv.getContext('2d'); c.fillStyle='#1b2433'; c.fillRect(0,0,512,336);
 for(let i=0;i<24;i++) for(let j=0;j<12;j++){c.fillStyle=(i+j)%2?'#23314a':'#202d44'; c.fillRect(4+i*21.1,4+j*27.3,19.5,25.7);}
 const tx=new THREE.CanvasTexture(cv); tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8;
 const cellM=new THREE.MeshStandardMaterial({map:tx,roughness:0.25,metalness:0.4,envMapIntensity:1.0}), frM=mat('#151719',{metalness:0.5,roughness:0.4});
 for(const [xa,xb] of FV_ROWS) for(let i=0;i<FV_N;i++){const zc=FV_Z0+i*(W+0.02)+W/2, xc=(xa+xb)/2, p=new THREE.Group(); p.position.set(xc,hRoofX(xc)+0.07,zc); p.rotation.z=a; G.roofMain.add(p);
   const top=new THREE.Mesh(new THREE.BoxGeometry(Hs,0.035,W),[frM,frM,cellM,frM,frM,frM]); top.castShadow=true; top.receiveShadow=true; p.add(top);}
 bx(fg,0.40,0.52,0.17,18.30,1.95,8.50,'#e9eae6');}   // inversor en la lavandería
// ===== Calefacción: radiadores de aluminio color cobre y toalleros en los baños =====
const copM=new THREE.MeshStandardMaterial({color:'#b87333',metalness:0.8,roughness:0.32,envMapIntensity:0.9});
MEAS.radElem=0; MEAS.radN=0; MEAS.towel=0; MEAS.mech=0; const HREG=[];   // emisores para el cálculo de calefacción
function instBoxes(g,geo,m,list){const im=new THREE.InstancedMesh(geo,m,list.length), d=new THREE.Object3D(); list.forEach((p,i)=>{d.position.set(p[0],p[1],p[2]); d.updateMatrix(); im.setMatrixAt(i,d.matrix);}); im.castShadow=true; im.receiveShadow=true; g.add(im); return im;}
function valves(g,xs,y,z){for(const [i,x] of xs.entries()){const v=cyl(g,0.012,0.012,0.05,x,y,z,chromeM,12); v.rotation.z=Math.PI/2;
   cyl(g,0.008,0.008,y,x+(i?0.02:-0.02),y/2,z-0.01,'#f2f2ef',10);
   if(!i){cyl(g,0.022,0.022,0.065,x-0.02,y+0.045,z,'#f4f3ef',18); cyl(g,0.012,0.012,0.02,x-0.02,y+0.085,z,'#f4f3ef',12);}}}
function radiator(gr,x,z,ry,n,H=0.58,y0=0.13){x=fr(x,'x'); z=fr(z,'z');HREG.push({x,z,ry,n,W:n*0.08,kind:'rad'}); const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; gr.add(g); const E=0.08, W=n*E, F=[], B=[], Hb=[];
  for(let i=0;i<n;i++){const ex=-W/2+E/2+i*E; F.push([ex-0.019,y0+H/2,0.088],[ex+0.019,y0+H/2,0.088]); B.push([ex,y0+H/2,0.05]); Hb.push([ex,y0+0.03,0.05],[ex,y0+H-0.03,0.05]);}
  instBoxes(g,new THREE.BoxGeometry(0.034,H,0.012),copM,F); instBoxes(g,new THREE.BoxGeometry(0.03,H-0.04,0.06),copM,B); instBoxes(g,new THREE.BoxGeometry(0.079,0.05,0.07),copM,Hb);
  for(const s of [-1,1]) cyl(g,0.014,0.014,0.025,s*(W/2+0.012),y0+H-0.03,0.05,chromeM,10).rotation.z=Math.PI/2;   // tapones / purgador
  valves(g,[-(W/2+0.05),W/2+0.05],y0+0.03,0.05); MEAS.radElem+=n; MEAS.radN++; if(x>=22.94){MEAS.main.radElem+=n; MEAS.main.radN++;}}
function towel(gr,x,z,ry,W=0.5,H=1.2,y0=0.3){x=fr(x,'x'); z=fr(z,'z');HREG.push({x,z,ry,n:0,W,kind:'tow'}); const g=new THREE.Group(); g.position.set(x,0,z); g.rotation.y=ry; gr.add(g);
  for(const s of [-1,1]){cyl(g,0.016,0.016,H,s*W/2,y0+H/2,0.06,copM,14); cyl(g,0.016,0.016,0.03,s*W/2,y0+H,0.06,copM,14);
    for(const yy of [y0+0.08,y0+H-0.08]) cyl(g,0.007,0.007,0.05,s*W/2,yy,0.035,chromeM,8).rotation.x=Math.PI/2;}
  const bars=[]; for(const [a,k] of [[0.1,6],[0.52,5],[0.9,5]]) for(let i=0;i<k;i++) bars.push([0,y0+a+i*0.055,0.06]);
  instBoxes(g,new THREE.BoxGeometry(W,0.024,0.014),copM,bars); valves(g,[-W/2,W/2],y0-0.05,0.06); MEAS.towel++; if(x>=22.94) MEAS.main.towel++;}
// suelo radiante y refrescante: circuitos en doble espiral desde el colector del distribuidor; rect = [x0,x1,z0,z1] del serpentín, T = paso (m), via = recorrido de la acometida
const UFH={V:40,R:35,Vc:17,Rc:20,CO:{x:10.60,z:4.95},KAL:{x:18.09,z:7.72}};
const UFC=[
 {id:'S1',room:'Salón y comedor',n:'Salón, lado calle',rect:[0.60,4.60,5.70,8.50],T:0.15,A:12.7,Rl:0.05,at:'br',via:[[10.70,5.62],[4.72,5.62]]},
 {id:'S2',room:'Salón y comedor',n:'Salón, centro',rect:[4.80,8.70,6.00,8.50],T:0.15,A:12.2,Rl:0.05,at:'br',via:[[10.78,5.72],[8.78,5.72]]},
 {id:'S3',room:'Salón y comedor',n:'Comedor',rect:[8.95,12.40,6.05,8.50],T:0.15,A:11.4,Rl:0.05,at:'br',via:[[12.00,5.70]]},
 {id:'S4',room:'Cocina',n:'Cocina',rect:[13.05,15.25,6.10,7.90],T:0.15,A:5.6,Rl:0.01,at:'tl',via:[[11.10,5.62],[12.75,5.62]]},
 {id:'S5',room:'Dormitorio',n:'Dormitorio',rect:[9.80,12.40,0.45,3.00],T:0.15,A:7.9,Rl:0.05,at:'br',via:[[11.00,5.40],[12.30,5.40],[12.30,3.10]]},
 {id:'S6',room:'Distribuidor',n:'Distribuidor',rect:[10.95,12.10,3.70,5.10],T:0.15,A:3.7,Rl:0.05,at:'bl',via:[[10.80,4.95]]},
 {id:'S7',room:'Baño 1',n:'Baño 1',rect:[8.95,10.30,3.35,5.25],T:0.10,A:3.1,Rl:0.01,at:'tr',via:[[10.72,3.85],[10.35,3.85]]},
 {id:'S8',room:'Baño 2',n:'Baño 2',rect:[16.25,17.70,5.45,8.45],T:0.10,A:5.0,Rl:0.01,at:'tl',via:[[11.20,5.52],[16.20,5.52]]}];
// doble espiral rectangular: ida hacia el centro con paso 2T y retorno intercalado; devuelve la ida y el retorno en planta
function ufSpiral(c){const [x0,x1,z0,z1]=c.rect, T=c.T, W=x1-x0, H=z1-z0, fx=c.at[1]==='r', fz=c.at[0]==='b';   // «br»: entra por la esquina de x mayor y z menor (lado de la acometida)
  const arm=o=>{const P=[]; let k=0; P.push([o,o]); for(;;){const d=o+k*2*T; if(W-2*d<T*0.9||H-2*d<T*0.9) break; P.push([W-d,d],[W-d,H-d],[d,H-d]); const e=d+2*T; if(H-d-e<T*0.9||W-2*e<T*0.5) break; P.push([d,e]); k++;} return P;};
  const m=([u,v])=>[fx?x1-u:x0+u,z0+v]; void fz; return {i:arm(0).map(m),r:arm(T).map(m)};}
const ufL=p=>p.slice(1).reduce((s,q,i)=>s+Math.abs(q[0]-p[i][0])+Math.abs(q[1]-p[i][1]),0);
const ufhG=new THREE.Group(); ufhG.name='suelo radiante'; ufhG.visible=false; root.add(ufhG);
MEAS.ufh=0; MEAS.ufN=UFC.length; MEAS.ufL=0;
{const y=HY+0.016, mi=new THREE.MeshStandardMaterial({color:'#d9482b',roughness:0.45}), mr=new THREE.MeshStandardMaterial({color:'#2f6fc0',roughness:0.45}), geC=new THREE.CylinderGeometry(0.009,0.009,1,8,1), geJ=new THREE.SphereGeometry(0.009,8,6);
 const ins=[new THREE.MeshStandardMaterial({color:'#e9edf0',roughness:0.9})], seg=[[],[]], jt=[[],[]];
 UFC.forEach((c,k)=>{const S=ufSpiral(c), a=[[UFH.CO.x+0.06,UFH.CO.z+(k-3.5)*0.055],...c.via], o=0.035, L=a[a.length-1], e=S.i[0], e2=S.r[0], F=[];
  for(let i=0;i<a.length;i++){if(i&&a[i][0]!==a[i-1][0]&&a[i][1]!==a[i-1][1]) F.push([a[i-1][0]===a[0][0]&&i===1?a[i][0]:a[i][0],a[i-1][1]]); F.push(a[i]);}   // tramos en escuadra
  const P=[[...F,[e[0],L[1]],...S.i],[...F.map(([x,z])=>[x+o,z+o]),[e2[0],L[1]+o],...S.r]]; const ce=[S.i[S.i.length-1],S.r[S.r.length-1]]; P[1].push([ce[1][0],ce[0][1]],ce[0]);
  c.pt=P; c.Ls=ufL(S.i)+ufL(S.r); c.Lf=ufL(P[0])+ufL(P[1])-c.Ls; c.L=c.Ls+c.Lf; MEAS.ufh+=c.A; MEAS.ufL+=c.L;
  P.forEach((p,s)=>{for(let i=1;i<p.length;i++){const q=p[i-1], r=p[i]; if(Math.hypot(r[0]-q[0],r[1]-q[1])>0.004) seg[s].push([q,r]); jt[s].push(r);}});});
 for(const n of ['Salón y comedor','Cocina','Dormitorio','Distribuidor','Baño 1','Baño 2']) for(const [x0,x1,z0,z1] of ({'Salón y comedor':[[0.50,8.80,5.60,8.60],[8.80,12.50,5.50,8.60]],'Cocina':[[12.50,15.94,5.36,8.60]],'Dormitorio':[[8.80,12.50,0.30,3.14],[10.54,12.50,3.14,3.41]],'Distribuidor':[[10.54,12.50,3.51,5.50]],'Baño 1':[[8.80,10.42,3.24,5.38]],'Baño 2':[[16.15,17.80,5.36,8.60]]})[n]){const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0),ins[0]); m.rotation.x=-Math.PI/2; m.position.set((x0+x1)/2,HY+0.004,(z0+z1)/2); m.receiveShadow=true; ufhG.add(m);}   // panel aislante
 [mi,mr].forEach((m,s)=>{const D=new THREE.Object3D(), I=new THREE.InstancedMesh(geC,m,seg[s].length); seg[s].forEach(([q,r],i)=>{D.position.set((q[0]+r[0])/2,y,(q[1]+r[1])/2); D.rotation.set(0,0,0); const dx=r[0]-q[0], dz=r[1]-q[1]; D.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(dx,0,dz).normalize()); D.scale.set(1,Math.hypot(dx,dz),1); D.updateMatrix(); I.setMatrixAt(i,D.matrix);}); ufhG.add(I);
  const J=new THREE.InstancedMesh(geJ,m,jt[s].length); D.quaternion.identity(); D.scale.set(1,1,1); jt[s].forEach((r,i)=>{D.position.set(r[0],y,r[1]); D.updateMatrix(); J.setMatrixAt(i,D.matrix);}); ufhG.add(J); I.frustumCulled=J.frustumCulled=false;});
 // armario del colector en el distribuidor
 bx(fg,0.012,0.62,0.72,10.546,0.55,UFH.CO.z,wallMat); bx(fg,0.004,0.57,0.67,10.553,0.55,UFH.CO.z,wallMat); bx(fg,0.006,0.02,0.05,10.557,0.55,UFH.CO.z+0.26,wallMat);}   // tapa enrasada y pintada como la pared
// opacidad del suelo interior: con menos del 100 % se ven los circuitos; al 0 % el suelo queda desactivado
const UFM=new Map();
function ufhApply(){const e=$('flo'); if(!e) return; const o=(+e.value)/100, est=$('est3d')&&$('est3d').checked, hy=$('hy')&&$('hy').checked&&['','cal'].includes($('hyn').value), pb=$('up')&&!$('up').checked;
  void pb; ufhG.visible=!est&&(o<1||hy); zones.position.y=o<1?0.032:0;
  for(const m of zones.children){if(m.userData.fm0===undefined) m.userData.fm0=m.material; const b=m.userData.fm0; if(b===TM.paver||b===TM.ceram){m.position.y+=0; continue;}
    if(o>=1){m.material=b; m.visible=true; continue;} if(!UFM.has(b)){const c=b.clone(); c.onBeforeCompile=b.onBeforeCompile; c.customProgramCacheKey=b.customProgramCacheKey; c.transparent=true; c.depthWrite=false; UFM.set(b,c);} const c=UFM.get(b); c.opacity=o; m.material=c; m.visible=o>0.01;}
  if(typeof CALV!=='undefined') try{CALV.pb.children.forEach(c=>{if(c.geometry&&c.position.y<0.03&&c.userData.suelo) c.visible=o>=1;});}catch(_){}}
// depósito de ACS e hidrokit de la aerotermia en la lavandería («AC» y «AERT» del plano)
{const wM=mat('#f4f4f1',{roughness:0.4,metalness:0.05}), gM=mat('#9aa0a4',{metalness:0.7,roughness:0.35});
 cyl(fg,0.27,0.27,1.50,18.20,0.79,6.90,wM,32); cyl(fg,0.24,0.27,0.06,18.20,1.57,6.90,wM,32); for(const y of [0.35,1.25]){const c=cyl(fg,0.012,0.012,0.08,18.20,y,7.19,gM,10); c.rotation.x=Math.PI/2;}
 rb(fg,0.36,0.72,0.46,18.09,1.30,7.72,wM,0.02,3); bx(fg,0.004,0.08,0.14,18.272,1.45,7.72,mat('#20262c',{roughness:0.2}));}
// ===== Mecanismos eléctricos color gris antracita: tomas (e), interruptores (i), TV (t), datos RJ45 (r) =====
const anthM=mat('#3a3d40',{roughness:0.45,metalness:0.15}), anthK=mat('#2d3033',{roughness:0.4,metalness:0.15}), holeM=mat('#0d0e0f',{roughness:0.9});
function elec(gr,x,y,z,ry,items,vert=false){x=fr(x,'x'); z=fr(z,'z');const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; gr.add(g); const n=items.length, P=0.086, L=P*n+0.004;
  rb(g,vert?0.088:L,vert?L:0.088,0.009,0,0,0.0045,anthM,0.0035,2);
  items.forEach((t,i)=>{const o=(i-(n-1)/2)*P, cx=vert?0:o, cy=vert?-o:0;
    if(t==='e'){const d=cyl(g,0.024,0.024,0.006,cx,cy,0.0115,anthK,24); d.rotation.x=Math.PI/2;
      for(const s of [-1,1]){cyl(g,0.0028,0.0028,0.002,cx+s*0.0095,cy,0.0147,holeM,8).rotation.x=Math.PI/2; bx(g,0.006,0.004,0.002,cx,cy+s*0.02,0.0147,chromeM);}}
    else if(t==='i'){rb(g,0.056,0.056,0.007,cx,cy,0.012,anthK,0.003,2); bx(g,0.006,0.002,0.001,cx,cy-0.02,0.0158,mat('#ffb44a',{emissive:'#ff9a2a',emissiveIntensity:1.2}));}
    else if(t==='t'){const d=cyl(g,0.022,0.022,0.006,cx,cy,0.0115,anthK,24); d.rotation.x=Math.PI/2; cyl(g,0.0055,0.0055,0.012,cx,cy,0.018,chromeM,12).rotation.x=Math.PI/2;}
    else if(t==='r'){rb(g,0.05,0.05,0.006,cx,cy,0.0115,anthK,0.002,2); bx(g,0.016,0.013,0.002,cx,cy,0.0148,holeM);}});
  items.forEach((t,i)=>{const o=(i-(n-1)/2)*P, cx=vert?0:o, cy=vert?-o:0; ELREG.push({k:t==='e'?'toma':t==='i'?'int':'tel',x:x+Math.cos(ry)*cx,y:y+cy,z:z-Math.sin(ry)*cx});});
  MEAS.mech+=n; if(x>=22.94) MEAS.main.mech+=n; if(items.includes('t')) MEAS.tvPoint=(MEAS.tvPoint||0)+1;}
{const r=fg, PX=Math.PI/2, NX=-Math.PI/2, PZ=0, NZ=Math.PI;
 // recibidor y salón-comedor
 elec(r,0.50,1.1,7.52,PX,['i','i']); elec(r,4.55,0.3,5.60,PZ,['e','e']); elec(r,7.40,0.3,5.60,PZ,['e','e']); elec(r,5.75,1.30,8.60,NZ,['e','e','t','r']); elec(r,7.35,0.3,8.60,NZ,['e','e']);
 elec(r,9.55,0.3,8.60,NZ,['e','e']); elec(r,9.10,1.1,5.50,PZ,['i','i']); elec(r,2.05,0.3,8.60,NZ,['e','e']);
 // cochera
 elec(r,1.22,1.1,5.38,NZ,['i','i']); elec(r,8.57,1.1,4.90,NX,['e','e']); elec(r,3.0,1.1,0.30,PZ,['e','e']);
 // dormitorio, distribuidor y baño 1
 elec(r,12.50,1.1,3.22,NX,['i','i']); elec(r,9.95,0.7,0.30,PZ,['i','e']); elec(r,11.84,0.7,0.30,PZ,['i','e']); elec(r,12.50,0.3,3.05,NX,['e','e','t']);
 elec(r,10.54,1.1,4.60,PX,['i','i']); elec(r,12.50,0.3,3.51,NX,['e']); elec(r,9.42,1.1,3.24,PZ,['e']);
 // cocina
 elec(r,12.635,1.1,5.36,PZ,['i','i']); elec(r,15.30,1.1,5.36,PZ,['e','e']); elec(r,15.94,1.1,7.45,NX,['e','e']); elec(r,15.40,1.1,8.60,NZ,['e','e']);
 // baño 2 y lavandería
 elec(r,17.80,1.1,5.50,NX,['i','e']); elec(r,17.90,1.1,6.60,PX,['e','e']); elec(r,18.72,1.1,5.36,PZ,['i']); elec(r,18.62,1.1,8.60,NZ,['e','e']);
 // altillo
 elec(uf,8.80,FL1+1.0,0.30,PZ,['i','i']); elec(uf,9.15,FL1+0.3,0.30,PZ,['e']);   // una sola toma, junto al desembarco de la escalera
}   // el patio no lleva toma de corriente
// ===== Gatita calicó acicalándose en la zona de estar (visible en el paseo virtual) =====
const CAT=(()=>{const cv=document.createElement('canvas'); cv.width=cv.height=256; const c=cv.getContext('2d'); c.fillStyle='#f6f2ea'; c.fillRect(0,0,256,256);
  let q=77; const R=()=>(q=(q*16807)%2147483647)/2147483647;
  for(const [col,n] of [['#e0741c',12],['#f09a45',5],['#2a2421',5]]) for(let i=0;i<n;i++){c.fillStyle=col; c.beginPath(); const x=R()*256,y=40+R()*150; c.ellipse(x,y,26+R()*38,18+R()*30,R()*3,0,6.283); c.fill(); c.beginPath(); c.ellipse(x+256*(x<128?1:-1),y,20+R()*30,14+R()*24,R()*3,0,6.283); c.fill();}
  const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace;
  const fur=new THREE.MeshStandardMaterial({map:tex,roughness:0.95}), white=mat('#f6f2ea',{roughness:0.95}), pink=mat('#e9a3a3',{roughness:0.7}), eye=new THREE.MeshPhysicalMaterial({color:'#5f8a3c',roughness:0.1,clearcoat:1}), dark=mat('#1b1714');
  const S=(r,m,sx,sy,sz,x,y,z,par)=>{const me=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),m); me.scale.set(sx,sy,sz); me.position.set(x,y,z); me.castShadow=true; (par||cat).add(me); return me;};
  const cat=new THREE.Group();
  S(1,fur,0.075,0.1,0.11,0,0.105,-0.01).rotation.x=-0.45;          // tronco
  S(1,fur,0.085,0.065,0.095,0,0.065,-0.05);                         // cuartos traseros
  S(1,white,0.055,0.07,0.05,0,0.12,0.05);                           // pecho blanco
  for(const sx of [-1,1]) S(1,white,0.03,0.02,0.05,sx*0.055,0.015,0.0);   // patas traseras
  cyl(cat,0.014,0.016,0.1,0.028,0.05,0.07,white,10); S(1,white,0.02,0.012,0.026,0.028,0.006,0.085);   // pata delantera apoyada
  const paw=new THREE.Group(); paw.position.set(-0.028,0.13,0.07); cat.add(paw);                     // pata que se lame
  {const lg=cyl(paw,0.014,0.015,0.09,0,-0.045,0,white,10); S(1,white,0.019,0.012,0.024,0,-0.092,0.006,paw);}
  const head=new THREE.Group(); head.position.set(0,0.2,0.06); cat.add(head);
  S(0.058,fur,1,0.92,0.95,0,0.03,0.0,head); S(1,white,0.03,0.022,0.024,0,0.012,0.05,head); S(0.007,pink,1,0.8,0.7,0,0.024,0.072,head);
  for(const sx of [-1,1]){S(0.0105,eye,1,1,0.6,sx*0.022,0.045,0.047,head); S(0.004,dark,1,1.6,0.5,sx*0.022,0.045,0.053,head);
    const ear=new THREE.Mesh(new THREE.ConeGeometry(0.022,0.045,12),sx<0?fur:mat('#2a2421',{roughness:0.95})); ear.position.set(sx*0.033,0.085,-0.005); ear.rotation.z=-sx*0.35; head.add(ear);
    const ie=new THREE.Mesh(new THREE.ConeGeometry(0.013,0.03,10),pink); ie.position.set(sx*0.033,0.082,0.006); ie.rotation.z=-sx*0.35; head.add(ie);
    for(const dy of [-0.004,0.004]){const wh=cyl(head,0.0008,0.0008,0.06,sx*0.045,0.012+dy,0.055,white,4); wh.rotation.z=Math.PI/2+sx*dy*20;}}
  const tc=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0.03,-0.12),new THREE.Vector3(0.09,0.015,-0.1),new THREE.Vector3(0.12,0.012,0.0),new THREE.Vector3(0.09,0.012,0.08),new THREE.Vector3(0.04,0.02,0.11)]);
  const tail=new THREE.Mesh(new THREE.TubeGeometry(tc,32,0.013,10,false),fur); tail.castShadow=true; cat.add(tail);
  cat.position.set(3.0,0,7.1); cat.rotation.y=Math.PI*0.62; cat.visible=false; G.gfurn.add(cat);
  return {cat,paw,head};})();
function catTick(t){if(!CAT.cat.visible) return; const s=t/1000, cyc=s%9, licking=cyc<6.5;
  const up=licking?Math.min(1,cyc/0.6):Math.max(0,1-(cyc-6.5)/0.5);
  CAT.paw.rotation.x=-1.9*up+(licking?Math.sin(s*5)*0.08:0);
  CAT.head.rotation.x=licking?0.35+Math.sin(s*14)*0.08:-0.05; CAT.head.rotation.y=licking?-0.25:Math.sin(s*0.9)*0.6; CAT.head.rotation.z=licking?0.15:0;}

// ---------- cubiertas ----------
function roofPlaneZ(gr,xa,xb,ya,yb,z0,z1){ // faldón con cumbrera paralela a Z, de (xa,ya) a (xb,yb)
  const L=Math.hypot(xb-xa,yb-ya), ang=Math.atan2(yb-ya,xb-xa); const m=new THREE.Mesh(UB,TM.roofZ); MEAS.roofs.push({L,w:z1-z0,kind:'main'});
  m.scale.set(L,0.12,z1-z0); m.rotation.z=ang; m.position.set((xa+xb)/2,(ya+yb)/2+0.06,(z0+z1)/2); m.castShadow=true; m.receiveShadow=true; m.add(new THREE.LineSegments(UE,edgeMat)); gr.add(m);}
function roofPlaneX(gr,za,zb,ya,yb,x0,x1){
  const L=Math.hypot(zb-za,yb-ya), ang=Math.atan2(yb-ya,zb-za); const m=new THREE.Mesh(UB,TM.roofX); MEAS.roofs.push({L,w:x1-x0,kind:'wing'});
  m.scale.set(x1-x0,0.12,L); m.rotation.x=-ang; m.position.set((x0+x1)/2,(ya+yb)/2+0.06,(za+zb)/2); m.castShadow=true; m.receiveShadow=true; m.add(new THREE.LineSegments(UE,edgeMat)); gr.add(m);}
function gable(gr,pts,a0,a1,axis){a0=fr(a0,axis); a1=fr(a1,axis); pts=pts.map(([t,y])=>[fr(t,axis==='z'?'x':'z'),y]); // triángulo extruido; pts en (eje transversal, y)
  const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))); MEAS.gables.push(Math.abs(THREE.ShapeUtils.area(sh.getPoints()))); const geo=new THREE.ExtrudeGeometry(sh,{depth:a1-a0,bevelEnabled:false});
  const m=new THREE.Mesh(geo,wallMat); m.castShadow=true; m.receiveShadow=true;
  if(axis==='z'){m.position.z=a0;} else {m.rotation.y=-Math.PI/2; geo.translate(0,0,-(a1-a0)); m.position.x=a0; }   // con el giro, el espesor queda entre a0 y a1 (antes se desplazaba hasta a1 + espesor y el hastial quedaba metido 38 cm)
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo),edgeMat)); gr.add(m);}
{const rm=G.roofMain, rx=6.615, s=HSL, s2=(RR-RE)/(12.5-rx);
 roofPlaneZ(rm,-0.20,rx,RE-s*0.70,RR,PN,PS); roofPlaneZ(rm,12.78,rx,RE-s2*0.28,RR,PN,PS);
 // cara interior del panel sándwich, lacada en blanco
 for(const [xa,xb,ya,yb] of [[0.5,rx,RE,RR],[rx,12.5,RR,RE]]){const m=bx(rm,Math.hypot(xb-xa,yb-ya),0.008,8.30,(xa+xb)/2,(ya+yb)/2-0.008,4.45,'#e8e9e6'); m.rotation.z=Math.atan2(yb-ya,xb-xa);}
 const pt=[[0,5.33],[12.75,RE-s2*0.2],[rx,RR]]; gable(rm,pt,PN-0.015,PN,'z'); gable(rm,pt,PS,PS+0.015,'z'); MEAS.gables.length=0;   // hastiales: solo el revestimiento interior; el muro es del colindante
 bx(rm,0.36,0.03,PW,rx,RR+0.135,4.45,TM.roofX); MEAS.ridge+=PW;
 // pluviales: el faldón a la calle vierte libre; los que dan al patio llevan canalón y bajante rectangular de aluminio lacado en blanco
 const cM=mat('#f6f7f7',{metalness:0.15,roughness:0.35,side:THREE.DoubleSide}), can=(gr,L,x,y,z,ry)=>{const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=ry; gr.add(g);   // local: largo en x, pared en −z
   const s=new THREE.Shape(); [[-0.065,0.055],[-0.065,-0.05],[0.035,-0.05],[0.065,-0.01],[0.065,0.045],[0.050,0.045],[0.050,0.038],[0.058,0.038],[0.058,-0.007],[0.032,-0.043],[-0.058,-0.043],[-0.058,0.055]].forEach(([u,v],i)=>i?s.lineTo(u,v):s.moveTo(u,v)); const ge=new THREE.ExtrudeGeometry(s,{depth:L,bevelEnabled:false}); ge.translate(0,0,-L/2); const m=new THREE.Mesh(ge,cM); m.rotation.y=-Math.PI/2; m.scale.x=-1; m.castShadow=m.receiveShadow=true; m.material=cM; g.add(m); for(const e of [-1,1]) bx(g,0.004,0.10,0.128,e*L/2,0,0,cM);
   for(let u=-L/2+0.25;u<L/2;u+=0.6) bx(g,0.025,0.006,0.17,u,0.052,-0.02,cM);},   // ganchos a la cubierta
  baj=(gr,x,y0,y1,z,ax)=>{bx(gr,ax==='x'?0.07:0.10,y1-y0,ax==='x'?0.10:0.07,x,(y0+y1)/2,z,cM); for(let y=y0+0.35;y<y1;y+=1.1) bx(gr,ax==='x'?0.078:0.13,0.025,ax==='x'?0.13:0.078,x,y,z,cM);};
 can(rm,PW,12.86,5.33,4.45,Math.PI/2); baj(G.upper,12.80,FL1,5.29,0.365,'x'); baj(G.ground,12.80,PDY-HY,FL1,0.365,'x');
 can(G.roofWing,7.7,16.55,3.45,4.93,Math.PI); bx(G.ground,0.10,0.07,0.16,20.02,3.37,5.02,cM); baj(G.ground,20.02,PDY-HY,3.40,5.06,'z');}

// ---------- puerta seccional de garaje (calle Cerrillo): sube en vertical y gira a horizontal ----------
const GAR={N:5,Hv:2.68,R:0.4,x:0.53,z0:2.30,z1:5.31,B:0,panels:[]};
{const gm=new THREE.MeshStandardMaterial({color:'#383e42',metalness:0.3,roughness:0.55,clippingPlanes:[chamClip],clipShadows:true});
 const gk=new THREE.MeshStandardMaterial({color:'#2b3034',metalness:0.4,roughness:0.6,clippingPlanes:[chamClip]});
 const h=GAR.Hv/GAR.N, W=GAR.z1-GAR.z0;
 for(let i=0;i<GAR.N;i++){const p=new THREE.Group(); const b=new THREE.Mesh(new THREE.BoxGeometry(0.045,h+0.002,W+0.034),gm); b.castShadow=true; b.receiveShadow=true; p.add(b);
   for(const y of [-h/4,h/4,...(i?[-h/2]:[])]){const k=new THREE.Mesh(new THREE.BoxGeometry(0.05,0.012,W*0.98),gk); k.position.y=y; p.add(k);}
   p.position.z=(GAR.z0+GAR.z1)/2; G.fence.add(p); GAR.panels.push(p);}
 // guías: verticales, curvas y horizontales
 const rm=new THREE.MeshStandardMaterial({color:'#3b3f44',metalness:0.5,roughness:0.5,clippingPlanes:[chamClip]}), L=GAR.Hv+GAR.R*Math.PI/2+GAR.Hv+0.1;
 for(const z of [GAR.z0-0.04,GAR.z1+0.04]){
   const v=new THREE.Mesh(new THREE.BoxGeometry(0.06,GAR.Hv,0.04),rm); v.position.set(GAR.x,GAR.B+GAR.Hv/2,z); G.fence.add(v);
   const a=new THREE.Mesh(new THREE.TorusGeometry(GAR.R,0.025,6,16,Math.PI/2),rm); a.rotation.z=Math.PI/2; a.position.set(GAR.x+GAR.R,GAR.B+GAR.Hv,z); G.fence.add(a);
   const hz=new THREE.Mesh(new THREE.BoxGeometry(GAR.Hv+0.1,0.06,0.04),rm); hz.position.set(GAR.x+GAR.R+(GAR.Hv+0.1)/2,GAR.B+GAR.Hv+GAR.R,z); G.fence.add(hz);}
}
function garPath(s){const {Hv,R,x}=GAR; if(s<=Hv) return [x,s,0]; const arc=R*Math.PI/2;
  if(s<=Hv+arc){const f=(s-Hv)/R; return [x+R-R*Math.cos(f),Hv+R*Math.sin(f),-f];} return [x+R+(s-Hv-arc),Hv+R,-Math.PI/2];}
function setGarage(){const k=(+document.getElementById('gd').value)/100, h=GAR.Hv/GAR.N, off=k*(GAR.Hv+GAR.R*Math.PI/2);
  GAR.panels.forEach((p,i)=>{const [x,y,a]=garPath(i*h+h/2+off); p.position.x=x; p.position.y=GAR.B+y; p.rotation.z=a;});}

// Baños y cocina hasta el techo; lavandería hasta 1,20 m. Se coloca en las caras de los muros que delimitan cada estancia, descontando huecos.
const tileClipU=new THREE.Plane(new THREE.Vector3(0,-1,0),1000);
MEAS.alicL=[]; var ALR='', ALYT=1e9, CAL_TILE_TX=null;
{const cv=document.createElement('canvas'); cv.width=540; cv.height=360; const c=cv.getContext('2d');   // 0,90 × 0,60 m: dos hileras a matajuntas de 1/2
 c.fillStyle='#c3c6c8'; c.fillRect(0,0,540,360);   // junta del mismo gris claro que la pieza; el despiece se lee por el leve cambio de tono entre hiladas
 const tile=(x,y,w,h,v=0)=>{c.fillStyle=`rgb(${195+v},${198+v},${200+v})`; c.fillRect(x+3,y+3,w-6,h-6);};
 tile(0,0,540,180,4); tile(-270,180,540,180,-5); tile(270,180,540,180,-5);
 const g=c.getImageData(0,0,540,360); for(let i=0;i<g.data.length;i+=4){const n=(Math.random()-0.5)*6; g.data[i]+=n; g.data[i+1]+=n; g.data[i+2]+=n;} c.putImageData(g,0,0);
 const tx=new THREE.CanvasTexture(cv); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.colorSpace=THREE.SRGBColorSpace; tx.anisotropy=8; CAL_TILE_TX=tx;
 const mG=new THREE.MeshStandardMaterial({map:tx,roughness:0.88,metalness:0,clippingPlanes:[chamClip],clipShadows:true}), mU=new THREE.MeshStandardMaterial({map:tx,roughness:0.88,metalness:0,clippingPlanes:[tileClipU],clipShadows:true});
 const quad=(g,side,c0,u0,u1,y0,y1,m,inward)=>{if(u1-u0<0.01||y1-y0<0.01) return; const P=[]; const pt=(u,y)=>side==='z'?[u,y,c0]:[c0,y,u];
   const A=pt(u0,y0), B=pt(u1,y0), C=pt(u1,y1), D=pt(u0,y1); const ge=new THREE.BufferGeometry(); const flip=(side==='z')!==(inward>0);
   ge.setAttribute('position',new THREE.Float32BufferAttribute([...A,...B,...C,...A,...C,...D],3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute([u0/0.9,y0/0.6,u1/0.9,y0/0.6,u1/0.9,y1/0.6,u0/0.9,y0/0.6,u1/0.9,y1/0.6,u0/0.9,y1/0.6],2));
   if(flip){const p=ge.attributes.position.array, uv=ge.attributes.uv.array; for(const [i,j] of [[1,2],[4,5]]){for(let k=0;k<3;k++){const t=p[i*3+k]; p[i*3+k]=p[j*3+k]; p[j*3+k]=t;} for(let k=0;k<2;k++){const t=uv[i*2+k]; uv[i*2+k]=uv[j*2+k]; uv[j*2+k]=t;}}}
   ge.computeVertexNormals(); const me=new THREE.Mesh(ge,m); me.receiveShadow=true; me.userData.noCol=true; g.add(me); MEAS.alicL.push({mx:side==='z'?(u0+u1)/2:c0,area:(u1-u0)*Math.max(0,Math.min(y1,ALYT)-y0),r:ALR});};
 // estancia: rectángulo [x0,x1,z0,z1], suelo yf y altura h (cotas locales de la planta)
 const room=(fl,[x0,x1,z0,z1],yf,h)=>{ALR=fl+x0+'_'+z0; ALYT=yf+h; x0=fr(x0,'x'); x1=fr(x1,'x'); z0=fr(z0,'z'); z1=fr(z1,'z'); const g=fl==='u'?G.upper:G.ground, m=fl==='u'?mU:mG, yt=yf+h, eps=0.004, tol=0.035;
   for(const [side,c0,a0,a1,inward] of [['z',z0,x0,x1,1],['z',z1,x0,x1,-1],['x',x0,z0,z1,1],['x',x1,z0,z1,-1]]){
     const ws=MEAS.walls.filter(w=>w.x0!=null&&(fl==='u'?w.floor==='u':w.floor!=='u')&&(side==='z'?(w.x1-w.x0)>=(w.z1-w.z0)&&Math.abs((inward>0?w.z1:w.z0)-c0)<tol:(w.z1-w.z0)>(w.x1-w.x0)&&Math.abs((inward>0?w.x1:w.x0)-c0)<tol));
     for(const w of ws){const b0=Math.max(a0,side==='z'?w.x0:w.z0), b1=Math.min(a1,side==='z'?w.x1:w.z1); if(b1-b0<0.02) continue;
       // alicatado hasta techo: también se dibuja por encima del falso techo hasta la coronación del tabique, para que en la vista de planta (sin falso techo) se vea hasta arriba; la medición se corta en el techo (ALYT)
       const yt=h>=2?Math.max(yf+h,w.y0+w.h):yf+h;
       const ops=w.ops.filter(o=>o.b>b0&&o.a<b1&&o.y1>yf&&o.y0<yt).sort((p,q)=>p.a-q.a), cc=c0+inward*eps; let s=b0;
       for(const o of ops){const oa=Math.max(o.a,b0), ob=Math.min(o.b,b1); quad(g,side,cc,s,oa,yf,yt,m,inward); quad(g,side,cc,oa,ob,yf,Math.max(yf,Math.min(yt,o.y0)),m,inward); quad(g,side,cc,oa,ob,Math.min(yt,Math.max(yf,o.y1)),yt,m,inward); s=Math.max(s,ob);}
       quad(g,side,cc,s,b1,yf,yt,m,inward);}}};
 room('g',[12.50,15.94,5.36,8.60],0,FT);   // cocina: hasta el falso techo
 room('g',[8.80,10.42,3.24,5.38],0,FT); room('g',[16.15,17.80,5.36,8.60],0,FT);   // baños 1 y 2
 room('g',[17.90,19.45,5.36,8.60],0,1.20);}   // lavandería: zócalo alicatado de 1,20 m
const flueClip=new THREE.Plane(new THREE.Vector3(0,-1,0),1000), flue=new THREE.Group(); root.add(flue);

// ---------- puertas ----------
const LEAVES=[]; const frostMat=matteGlass;   // vidrio translúcido
function door(gr,o,a,b,at,hinge,side,y0=0,h=2.08,ext=false,col,opt={}){DOORS.push({o,a,b,at,y0,ext,L:Math.abs(b-a)});
  const L=b-a; let hp,cdir,sdir;
  if(o==='h'){hp=[hinge==='a'?a:b,at]; cdir=[hinge==='a'?1:-1,0]; sdir=[0,side];}
  else {hp=[at,hinge==='a'?a:b]; cdir=[0,hinge==='a'?1:-1]; sdir=[side,0];}
  const piv=new THREE.Group(); piv.position.set(hp[0]+sdir[0]*0.03,y0,hp[1]+sdir[1]*0.03);
  if(col==='glass'||col==='frost'){ const fr=frameMat, f=0.06;
    const zc=opt.zoc||0;   // zócalo ciego inferior (p. ej. 40 cm para la gatera)
    bx(piv,L-0.02,zc||f,0.05,L/2,(zc||f)/2,0,fr); bx(piv,L-0.02,f,0.05,L/2,h-f/2,0,fr); bx(piv,f,h,0.05,f/2+0.01,h/2,0,fr); bx(piv,f,h,0.05,L-f/2-0.01,h/2,0,fr);
    if(zc) bx(piv,L-0.02,f*0.7,0.05,L/2,zc+f*0.35,0,fr);   // travesaño sobre el zócalo
    const g0=zc?zc+f*0.7:f, gh=h-f-g0, gp=new THREE.Mesh(new THREE.BoxGeometry(L-2*f,gh,0.012),col==='frost'?frostMat:glassMat); gp.position.set(L/2,g0+gh/2,0); piv.add(gp); }
  else bx(piv,L-0.02,h-0.02,0.045,L/2,h/2,0,col||(ext?EXT_DOOR_M:woodM('#cfae86')));   // exteriores en gris antracita RAL 7016, como la de la calle; interiores en madera clara, la misma del armario del dormitorio
  if(opt.cat){const cw=0.24, ch=0.26, cy=opt.catY||0.20, fm=mat('#2a2c2e',{roughness:0.5}), fl=mat('#e6eef0',{roughness:0.04,metalness:0,transparent:true,opacity:0.28});   // gatera de 4 posiciones con túnel
    for(const zz of [0.03,-0.03]){bx(piv,cw,0.03,0.012,L/2,cy+ch/2-0.015,zz,fm); bx(piv,cw,0.03,0.012,L/2,cy-ch/2+0.015,zz,fm); bx(piv,0.03,ch,0.012,L/2-cw/2+0.015,cy,zz,fm); bx(piv,0.03,ch,0.012,L/2+cw/2-0.015,cy,zz,fm);}
    bx(piv,cw-0.06,ch-0.06,0.004,L/2,cy,0.028,fl); bx(piv,0.05,0.012,0.008,L/2,cy+ch/2+0.012,0.034,fm);}
  bx(piv,0.12,0.02,0.02,L-0.12,1.0,0.035,chromeM); bx(piv,0.12,0.02,0.02,L-0.12,1.0,-0.035,chromeM);
  gr.add(piv); LEAVES.push({piv,cdir,sdir});
}
const dg=G.ground;
door(dg,'v',ENT.d0,ENT.d1,0.44,'a',1,0,2.29,true);                       // entrada desde C/ Cerrillo
door(dg,'h',1.38,2.25,5.49,'b',1);                                   // cochera – recibidor
door(dg,'v',3.55,4.40,10.48,'a',1);                                  // baño 1: abre al distribuidor
// dormitorio: corredera empotrada en el tabique de 10 cm, para no barrer el espacio libre a los pies de la cama
const PKT=new THREE.Group(); PKT.name='puerta corredera del dormitorio'; PKT.userData.L=0.85; dg.add(PKT); DOORS.push({o:'h',a:11.61,b:12.46,at:3.46,y0:0,ext:false,L:0.85,slide:true});
{const a=11.61, L=0.85; bx(PKT,L+0.01,2.12,0.040,a+L/2,1.065,3.46,woodM('#cfae86')); for(const s of [-1,1]) bx(PKT,0.035,0.16,0.004,a+0.07,1.02,3.46+s*0.021,chromeM);}
door(dg,'h',12.78,13.65,5.235,'b',1,0,2.12,true,'glass',{zoc:0.40});             // cocina – patio, con zócalo ciego de 40 cm
{const p=LEAVES[LEAVES.length-1].piv, o=new THREE.Group(), W=0.46, H=0.20, al=mat('#c4c8ca',{metalness:0.3,roughness:0.5}), dk=mat('#1d1f21',{roughness:0.8}); o.name='rejilla baja de la cocina'; o.position.set(0.435,0.21,0); p.add(o);   // rejilla baja en el zócalo: se mueve con la puerta
 for(const d of [-1,1]){bx(o,W-0.03,H-0.03,0.004,0,0,d*0.026,dk); for(const k of [-1,1]){bx(o,W,0.018,0.012,0,k*(H/2-0.009),d*0.031,al); bx(o,0.018,H,0.012,k*(W/2-0.009),0,d*0.031,al);} for(let i=-3;i<=3;i++){const l=bx(o,W-0.034,0.005,0.014,0,i*0.0225,d*0.032,al); l.rotation.x=d*0.6;}}}
door(dg,'h',16.20,17.07,5.235,'a',1,0,2.12,true,'frost',{zoc:0.40}); // baño 2: abre hacia dentro; solo accesible desde el patio
door(dg,'h',18.82,19.72,5.235,'b',-1,0,2.12,true,'frost',{zoc:0.40}); // lavandería, desde el patio
// ===== Persianas enrollables de aluminio, regulables con el control «Persianas bajadas» =====
const SHUT=[], SHUT_DEF=[
 {g:'ground',fl:'g',n:'x',f:12.75,s:1,a:1.37,b:2.56,y0:1.00,y1:2.14,t:'Ventana del dormitorio al patio'},
 {g:'ground',fl:'g',n:'x',f:12.75,s:1,a:3.61,b:5.00,y0:0.12,y1:2.14,t:'Ventana del distribuidor al patio'},
 {g:'ground',fl:'g',n:'z',f:5.11,s:-1,a:13.91,b:15.11,y0:1.10,y1:2.14,t:'Ventana de la cocina al patio'},
 {g:'ground',fl:'g',n:'z',f:5.11,s:-1,a:12.78,b:13.65,y0:0.005,y1:2.14,t:'Puerta de la cocina al patio'},
 {g:'ground',fl:'g',n:'z',f:5.11,s:-1,a:17.14,b:17.73,y0:1.10,y1:2.14,t:'Ventana del baño 2 al patio'},
 {g:'ground',fl:'g',n:'z',f:5.11,s:-1,a:18.01,b:18.63,y0:1.10,y1:2.14,t:'Ventana de la lavandería al patio'},
 {g:'ground',fl:'g',n:'x',f:0.34,s:-1,a:VREC.a,b:VREC.b,y0:VREC.y0,y1:VREC.y1,t:'Ventana del recibidor a la calle'},
 ...VALT.map(([a,b,y0,y1],i)=>({g:'upper',fl:'u',n:'x',f:0,s:-1,a,b,y0,y1,t:'Ventana '+['izquierda','central','derecha'][i]+' del altillo a la calle'}))];

// ===== puerta corredera telescópica de la cocina: cinco hojas de vidrio de 0,60 m; abierta, quedan apiladas entre la alacena y la pilastra, tras una lámina fija con el acabado de los muebles =====
const KIT={z0:5.36,zp:8.00,w:0.60,n:5,H:2.69,leaf:[]};
{const g=new THREE.Group(); g.name='puerta corredera cocina'; G.gfurn.add(g); const al=mat('#2b2e31',{metalness:0.5,roughness:0.42}), gl=new THREE.MeshPhysicalMaterial({color:'#dfe8ea',transparent:true,opacity:0.34,roughness:0.18,metalness:0,envMapIntensity:0.9,side:THREE.DoubleSide,depthWrite:false}); const {w,H,n}=KIT;
 bx(g,0.235,0.035,8.60-KIT.z0,12.865,FT-0.0175,(8.60+KIT.z0)/2,al); for(let i=0;i<=n;i++) bx(g,0.004,0.006,8.60-KIT.z0,12.7525+i*0.045,0.024,(8.60+KIT.z0)/2,steelM);   // carril de techo y guías de suelo
 for(let i=0;i<n;i++){const L=new THREE.Group(), x=12.775+i*0.045; L.position.set(x,0.03,0); g.add(L); KIT.leaf.push(L); const f=0.035, t=0.030, y=H-0.03; for(const z of [f/2,w-f/2]) bx(L,t,y,f,0,y/2,z,al); for(const yy of [f/2,1.02,y-f/2]) bx(L,t,yy===1.02?0.022:f,w-2*f,0,yy,w/2,al); const m=bx(L,0.008,y-2*f,w-2*f,0,y/2,w/2,gl); m.castShadow=false;
  if(i===0) for(const s of [-1,1]) rb(L,0.012,0.34,0.022,s*0.020,1.05,0.060,steelM,0.005,2);}}
// lámina fija que oculta las hojas recogidas, del mismo acabado que los muebles
{const m=block(G.gfurn,12.725,8.00,12.748,8.35,0.02,FT-0.005,kitM,null,false); m.name='lámina corredera';}
function setKit(){const v=Math.min(1,Math.max(0,(+document.getElementById('ck').value||0)/100)), s=(KIT.zp-KIT.w-KIT.z0)/(KIT.n-1); KIT.leaf.forEach((L,i)=>{L.position.z=KIT.zp+(KIT.z0+i*s-KIT.zp)*v;});}
setKit();

// ===== Baldas de madera cálida a ambos lados de la campana, con vajilla y botes =====
{const g=new THREE.Group(); g.name='baldas de cocina'; G.gfurn.add(g); const xw=15.94, wd=0.24, th=0.032, rnd=n=>{const v=Math.sin(n*12.9898)*43758.5453; return v-Math.floor(v);};
 const oak=woodM('#d8a07a'), ink=mat('#2b2e31',{metalness:0.5,roughness:0.42}), cer=new THREE.MeshPhysicalMaterial({color:'#f3f0e8',roughness:0.28,clearcoat:0.5,envMapIntensity:0.8}), blu=new THREE.MeshPhysicalMaterial({color:'#5e7686',roughness:0.3,clearcoat:0.5,envMapIntensity:0.8}), ter=mat('#b8694a',{roughness:0.6}),
  jar=new THREE.MeshPhysicalMaterial({color:'#e6f0f0',transparent:true,opacity:0.26,roughness:0.05,envMapIntensity:1.4,depthWrite:false}), cork=mat('#c39a68',{roughness:0.85}), FILL=['#d8b56a','#7a4a2a','#efe6cf','#a8492e','#6f7d3c','#3c2a20'].map(c=>mat(c,{roughness:0.9}));
 const plateG=new THREE.LatheGeometry([[0,0],[0.050,0],[0.058,0.004],[0.100,0.016],[0.101,0.019],[0.058,0.008],[0,0.005]].map(([a,b])=>new THREE.Vector2(a,b)),40), bowlG=new THREE.LatheGeometry([[0,0],[0.030,0],[0.052,0.018],[0.066,0.050],[0.068,0.058],[0.064,0.058],[0.050,0.022],[0,0.008]].map(([a,b])=>new THREE.Vector2(a,b)),36);
 const put=(ge,m,x,y,z,k=1)=>{const o=new THREE.Mesh(ge,m); o.position.set(x,y,z); o.scale.setScalar(k); o.castShadow=o.receiveShadow=true; g.add(o); return o;};
 const pila=(x,y,z,n,m,k=1)=>{for(let i=0;i<n;i++) put(plateG,m,x,y+i*0.0085*k,z,k);}, cuen=(x,y,z,n,m)=>{for(let i=0;i<n;i++) put(bowlG,m,x,y+i*0.017,z);};
 const depie=(y,z,m)=>{const o=put(plateG,m,xw-0.046,y+0.099,z,0.98); o.rotation.z=Math.PI/2-0.17;};   // plato de pie, apoyado en la pared
 const bote=(x,y,z,r,h,f)=>{cyl(g,r-0.003,r-0.003,h*0.74,x,y+0.004+h*0.37,z,FILL[f],24); const v=cyl(g,r,r,h,x,y+h/2,z,jar,28); v.castShadow=false; cyl(g,r*0.96,r*0.90,0.022,x,y+h+0.009,z,cork,24);};
 const taza=(x,y,z,m)=>{cyl(g,0.040,0.034,0.080,x,y+0.040,z,m,28); cyl(g,0.035,0.035,0.002,x,y+0.0805,z,FILL[5],24); const a=put(new THREE.TorusGeometry(0.022,0.0055,10,22),m,x-0.046,y+0.042,z); return a;};
 const xc=xw-wd/2-0.01;
 for(const [z0,z1,L] of [[5.40,6.27,0],[7.41,8.56,1]]) for(const [k,y] of [[0,1.50],[1,1.88]]){rb(g,wd,th,z1-z0,xw-wd/2,y-th/2,(z0+z1)/2,oak,0.004,2);
  for(const z of [z0+0.12,z1-0.12]){bx(g,0.012,0.13,0.022,xw-0.006,y-th-0.055,z,ink); bx(g,wd-0.03,0.006,0.022,xw-(wd-0.03)/2,y-th-0.003,z,ink);}
  if(!L&&!k){depie(y,z0+0.14,blu); pila(xc,y,z0+0.38,6,cer); bote(xc,y,z0+0.57,0.045,0.15,0); bote(xc,y,z0+0.68,0.045,0.15,1); bote(xc,y,z0+0.79,0.045,0.15,2);}
  if(!L&&k){bote(xc,y,z0+0.09,0.050,0.20,3); bote(xc,y,z0+0.21,0.050,0.17,4); cuen(xc,y,z0+0.38,4,blu); depie(y,z0+0.60,cer); taza(xc-0.02,y,z0+0.78,ter);}
  if(L&&!k){for(let i=0;i<3;i++) bote(xc,y,z0+0.08+i*0.11,0.045,0.15,(i+3)%6); pila(xc,y,z0+0.50,5,blu); pila(xc,y+5*0.0085,z0+0.50,3,cer,0.8); cuen(xc,y,z0+0.71,3,cer); taza(xc,y,z0+0.87,cer); taza(xc,y,z0+0.98,blu); taza(xc,y,z0+1.08,cer);}
  if(L&&k){depie(y,z0+0.13,cer); depie(y,z0+0.35,blu); pila(xc,y,z0+0.58,7,cer); bote(xc,y,z0+0.76,0.050,0.20,0); bote(xc,y,z0+0.88,0.050,0.17,5); cuen(xc,y,z0+1.05,3,ter);}}}

// ===== Placa de vado permanente en la puerta de la cochera, arriba a la izquierda vista desde la calle; se mueve con el panel superior =====
{const cv=document.createElement('canvas'); cv.width=420; cv.height=600; const c=cv.getContext('2d'), F='system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif'; c.fillStyle='#fff'; c.fillRect(0,0,420,600); c.strokeStyle='#1b1d20'; c.lineWidth=8; c.strokeRect(10,10,400,580);
 c.beginPath(); c.arc(210,205,135,0,7); c.fillStyle='#1c4fa0'; c.fill(); c.lineWidth=32; c.strokeStyle='#c8161d'; c.stroke(); c.beginPath(); c.moveTo(210-95,205-95); c.lineTo(210+95,205+95); c.stroke();
 c.fillStyle='#111'; c.textAlign='center'; c.font='800 76px '+F; c.fillText('VADO',210,440); c.font='800 46px '+F; c.fillText('PERMANENTE',210,495); c.font='600 28px '+F; c.fillText('Licencia n.º ________',210,555);
 const t=new THREE.CanvasTexture(cv); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; const m=new THREE.MeshStandardMaterial({map:t,roughness:0.45,envMapIntensity:0.35,clippingPlanes:[chamClip]}), e=new THREE.MeshStandardMaterial({color:'#d5d8da',roughness:0.4,metalness:0.4,clippingPlanes:[chamClip]});
 const p=GAR.panels[GAR.N-1], b=new THREE.Mesh(new THREE.BoxGeometry(0.004,0.40,0.28),[e,m,e,e,e,e]); b.name='placa de vado'; b.position.set(-0.029,-0.065,GAR.z0+0.27-(GAR.z0+GAR.z1)/2); b.castShadow=true; p.add(b);}
// funde en una sola malla por material todas las piezas de un grupo fijo, para no cargar el modelo
const FUSE_M=new THREE.MeshStandardMaterial({vertexColors:true,metalness:0.65,roughness:0.4,side:THREE.DoubleSide}), FUSE_P=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.62,side:THREE.DoubleSide});   // colores lisos: van en los vértices y se dibujan de una vez
function fuse(T,col=false){T.updateMatrixWorld(true); const inv=T.matrixWorld.clone().invert(), by=new Map(), old=[]; T.traverse(o=>{if(o.isMesh){old.push(o); const q=o.material, k=q.map||q.transparent?q:(q.metalness>0.4?FUSE_M:FUSE_P); (by.get(k)||by.set(k,[]).get(k)).push(o);}}); const out=[];
  for(const [m,L] of by){const P=[],N=[],U=[],C=[], vc=m===FUSE_M||m===FUSE_P, n3=new THREE.Matrix3(), v=new THREE.Vector3(); for(const o of L){const ge=o.geometry.index?o.geometry.toNonIndexed():o.geometry, M=inv.clone().multiply(o.matrixWorld), p=ge.attributes.position, n=ge.attributes.normal, u=ge.attributes.uv; n3.getNormalMatrix(M); const flip=M.determinant()<0, id=flip?[0,2,1]:[0,1,2]; for(let i=0;i<p.count;i+=3) for(const j of id){v.fromBufferAttribute(p,i+j).applyMatrix4(M); P.push(v.x,v.y,v.z); v.fromBufferAttribute(n,i+j).applyMatrix3(n3).normalize(); N.push(v.x,v.y,v.z); U.push(u?u.getX(i+j):0,u?u.getY(i+j):0); if(vc) C.push(o.material.color.r,o.material.color.g,o.material.color.b);}}
   const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); ge.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); if(vc) ge.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); const me=new THREE.Mesh(ge,m); me.castShadow=!LOW; me.receiveShadow=true; me.userData.noCol=!col; out.push(me);}
  T.clear(); T.add(...out);}
// ===== Rincón de taller en la esquina de la cochera: paneles de madera con herramientas y balda de esquina a 2 m para las de albañilería =====
const TALL={x0:0.50,z0:0.30,za:2.15,xb:2.85,y0:0.85,y1:1.90,yb:2.00,d:0.40};
{const T=new THREE.Group(); T.name='taller'; G.gfurn.add(T); const {x0:X0,z0:Z0,za,xb,y0,y1,yb,d}=TALL, LA=za-Z0, LB=xb-X0, PI=Math.PI;
 const wd=woodM('#c9a06c'), wh=woodM('#b07a45'), st=mat('#b9bec2',{metalness:0.75,roughness:0.35}), dk=mat('#2a2d30',{roughness:0.6}), red=mat('#b3282d',{roughness:0.45}), yel=mat('#e2b21b',{roughness:0.45}), blu=mat('#22598f',{roughness:0.45}), org=mat('#d96a1c',{roughness:0.5}), grn=mat('#2f6b45',{roughness:0.5}), blk=mat('#1b1c1e',{roughness:0.85}), zn=mat('#8f969b',{metalness:0.5,roughness:0.5}), cor=mat('#d8cfb8',{roughness:0.9}), gls=mat('#a8d84a',{roughness:0.2});
 // tableros: B en la medianera norte, A en la fachada. Cada grupo: x a lo largo, y hacia arriba, z hacia fuera de la pared
 const B=new THREE.Group(); B.position.set(X0,0,Z0); const A=new THREE.Group(); A.position.set(X0,0,za); A.rotation.y=PI/2; T.add(A,B);
 const PT=0.018, W0=0.022;
 bx(B,LB-PT,y1-y0,PT,PT+(LB-PT)/2,(y0+y1)/2,PT/2,wd); bx(A,LA,y1-y0,PT,LA/2,(y0+y1)/2,PT/2,wd);
 // --- piezas auxiliares ---
 const box=(g,w,h,t,x,y,m,z=W0+t/2,r=0)=>{const o=bx(g,w,h,t,x,y,z,m); o.rotation.z=r; return o;}, rod=(g,r,l,x,y,m,z=W0+r,a=0,r2)=>{const o=cyl(g,r,r2||r,l,x,y,z,m,12); o.rotation.z=a; return o;},
  ext=(g,pts,t,x,y,m,z=W0)=>{const sh=new THREE.Shape(pts.map(([a,b])=>new THREE.Vector2(a,b))), o=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false}),m); o.position.set(x,y,z); o.castShadow=true; g.add(o); return o;},
  tor=(g,R,r,x,y,m,arc=2*PI,a=0,z=W0+r)=>{const o=new THREE.Mesh(new THREE.TorusGeometry(R,r,6,18,arc),m); o.position.set(x,y,z); o.rotation.z=a; g.add(o); return o;}, peg=(g,x,y,l=0.045)=>{const o=cyl(g,0.003,0.003,l,x,y,PT+l/2,zn,6); o.rotation.x=PI/2;};
 // --- herramientas; (x,y) es el punto del que cuelgan ---
 const hammer=(g,x,y,s,hm,k)=>{rod(g,0.013*s,0.30*s,x,y-0.17*s,hm); const h=rod(g,0.017*s,0.085*s,x-0.012*s,y-0.012*s,k==='goma'?blk:st,W0+0.017*s,PI/2); if(k==='goma') h.scale.set(1.7,1.25,1.7); else if(k==='maza'){h.scale.set(1.8,1.3,1.8);} else ext(g,[[0,0.012],[0.055,-0.006],[0.052,-0.012],[0,-0.010]],0.022*s,x+0.028*s,y-0.012*s,st); for(const q of [-1,1]) peg(g,x+q*0.024*s,y-0.036*s,0.05);},
  wrench=(g,x,y,L,m=st)=>{const w=L*0.055+0.005; tor(g,w*0.95,w*0.38,x,y-w,m); box(g,w*0.95,L-w*4,0.006,x,y-L/2,m); tor(g,w*1.0,w*0.42,x,y-L+w*0.9,m,PI*1.35,PI*0.82-0.0); peg(g,x,y-w*0.6);},
  screw=(g,x,y,L,m)=>{rod(g,0.013,L*0.42,x,y-L*0.21,m,W0+0.016,0,0.011); rod(g,0.0032,L*0.58,x,y-L*0.71,st,W0+0.016);},
  plier=(g,x,y,m,s=1)=>{for(const q of [-1,1]){const a=box(g,0.014*s,0.115*s,0.012,x+q*0.021*s,y-0.115*s,m); a.rotation.z=q*0.16; const b=box(g,0.010*s,0.05*s,0.010,x+q*0.007*s,y-0.030*s,st); b.rotation.z=-q*0.06;} const c=rod(g,0.011*s,0.014,x,y-0.058*s,st,W0+0.007); c.rotation.x=PI/2; peg(g,x,y-0.075*s);},
  saw=(g,x,y,L,m)=>{ext(g,[[0,0],[L,-0.035],[L,-0.075],[0,-0.125]],0.0018,x,y,st,W0+0.010); ext(g,[[-0.10,0.012],[0.012,0.012],[0.020,-0.13],[-0.03,-0.135],[-0.045,-0.105],[-0.015,-0.09],[-0.015,-0.03],[-0.06,-0.03],[-0.065,-0.10],[-0.10,-0.10]],0.020,x,y,m); peg(g,x+0.03,y+0.004); peg(g,x+L*0.8,y-0.028);},
  hack=(g,x,y)=>{box(g,0.34,0.012,0.010,x+0.17,y-0.006,red); box(g,0.012,0.09,0.010,x+0.336,y-0.045,red); box(g,0.33,0.010,0.002,x+0.17,y-0.088,st); box(g,0.028,0.115,0.022,x-0.006,y-0.055,blk,undefined,0.2); peg(g,x+0.06,y-0.018); peg(g,x+0.28,y-0.018);},
  file=(g,x,y,L,m)=>{rod(g,0.012,0.10,x,y-0.05,m,W0+0.012); box(g,0.018,L-0.10,0.005,x,y-0.10-(L-0.10)/2,zn,W0+0.012);},
  chis=(g,x,y,L,w,m)=>{rod(g,0.013,0.11,x,y-0.055,m,W0+0.013,0,0.010); rod(g,0.005,0.04,x,y-0.13,st,W0+0.013); box(g,w,L-0.15,0.004,x,y-0.15-(L-0.15)/2,st,W0+0.013);},
  stil=(g,x,y,L)=>{box(g,0.022,L*0.72,0.016,x,y-L*0.60,red); box(g,0.050,0.034,0.020,x+0.006,y-L*0.24,red); box(g,0.018,L*0.24,0.018,x-0.012,y-L*0.12,st); box(g,0.046,0.022,0.018,x+0.004,y-0.012,st); box(g,0.034,0.016,0.018,x+0.010,y-L*0.20,st); peg(g,x+0.004,y-L*0.96);},
  adj=(g,x,y,L)=>{box(g,0.018,L*0.72,0.009,x,y-L*0.60,st); ext(g,[[-0.026,0],[-0.008,0],[-0.008,-0.030],[0.010,-0.030],[0.018,-0.004],[0.030,-0.010],[0.024,-0.055],[-0.018,-0.062]],0.013,x,y,st); peg(g,x,y-L*0.93);},
  clampT=(g,x,y,L)=>{box(g,0.022,L,0.007,x,y-L/2,st); box(g,0.085,0.022,0.018,x+0.036,y-0.012,dk); box(g,0.085,0.026,0.020,x+0.036,y-L*0.62,dk); rod(g,0.006,0.13,x+0.066,y-L*0.62-0.02,st,W0+0.010); rod(g,0.013,0.09,x+0.066,y-L*0.62-0.12,wh,W0+0.013);},
  level=(g,x,y,L,m)=>{box(g,L,0.052,0.022,x+L/2,y-0.026,m,W0+0.011); for(const k of L>0.5?[0.12,0.5,0.88]:[0.2,0.5]) box(g,0.046,0.022,0.024,x+L*k,y-(k===0.5?0.012:0.026),gls,W0+0.0118); for(const k of [0.25,0.72]) peg(g,x+L*k,y-0.056);},
  tape=(g,x,y,m)=>{rb(g,0.072,0.066,0.034,x,y-0.034,W0+0.017,m,0.012,2); const c=cyl(g,0.021,0.021,0.036,x,y-0.034,W0+0.0185,dk,20); c.rotation.x=PI/2; peg(g,x,y+0.002);},
  coil=(g,x,y,m)=>{for(let i=0;i<4;i++) tor(g,0.082-0.005*(i%2),0.0045,x,y-0.085,m,2*PI,0,W0+0.006+i*0.009); peg(g,x,y-0.004,0.07);},
  drill=(g,x,y,m)=>{const a=rod(g,0.031,0.16,x,y-0.035,m,W0+0.036,PI/2); void a; rod(g,0.018,0.05,x-0.10,y-0.035,dk,W0+0.036,PI/2,0.024); rod(g,0.004,0.07,x-0.155,y-0.035,st,W0+0.036,PI/2); box(g,0.036,0.115,0.040,x+0.040,y-0.115,dk,W0+0.036,0.12); rb(g,0.082,0.044,0.062,x+0.046,y-0.188,W0+0.036,m,0.006,2); peg(g,x,y+0.002,0.075);},
  grind=(g,x,y)=>{rod(g,0.028,0.20,x+0.03,y-0.05,blu,W0+0.034,PI/2); const h=box(g,0.055,0.060,0.055,x-0.095,y-0.05,zn,W0+0.034); void h; const q=cyl(g,0.060,0.060,0.004,x-0.098,y-0.05,W0+0.068,dk,28); q.rotation.x=PI/2; const c=cyl(g,0.013,0.013,0.010,x-0.098,y-0.05,W0+0.072,st,14); c.rotation.x=PI/2; peg(g,x+0.03,y-0.02,0.075);},
  axe=(g,x,y)=>{rod(g,0.015,0.42,x,y-0.21,wh); ext(g,[[-0.02,-0.012],[0.02,-0.008],[0.105,0.022],[0.118,-0.040],[0.105,-0.105],[0.02,-0.068],[-0.02,-0.065]],0.018,x,y-0.02,red); ext(g,[[0.088,0.017],[0.107,0.024],[0.121,-0.040],[0.107,-0.107],[0.088,-0.097]],0.020,x,y-0.02,st,W0-0.001);},
  crow=(g,x,y,L)=>{rod(g,0.009,L,x,y-L/2,blu); tor(g,0.024,0.009,x-0.024,y,blu,PI,0);},
  shear=(g,x,y)=>{for(const q of [-1,1]){const a=box(g,0.016,0.14,0.012,x+q*0.024,y-0.20,red); a.rotation.z=q*0.14; const b=ext(g,[[0,0],[0.014,-0.10],[0.020,-0.12],[-0.004,-0.12]],0.005,x,y,st,W0+0.004+(q+1)*0.002); b.scale.x=q;} peg(g,x,y-0.105);},
  brush=(g,x,y,w,m)=>{box(g,0.020,0.095,0.010,x,y-0.048,m); box(g,w,0.028,0.014,x,y-0.105,st); box(g,w*0.96,0.045,0.012,x,y-0.140,cor); peg(g,x,y-0.008);},
  sq=(g,x,y,a,b)=>{box(g,0.030,a,0.003,x,y-a/2,st); box(g,b,0.022,0.003,x+b/2,y-a+0.011,st); peg(g,x,y-0.012);};
 // --- panel B (medianera norte), de izquierda a derecha desde la esquina ---
 {const g=B; saw(g,0.16,1.865,0.42,wh); saw(g,0.72,1.865,0.36,org); saw(g,0.16,1.715,0.34,blu); hack(g,0.66,1.705); saw(g,1.17,1.865,0.24,wh); hack(g,1.10,1.705);
  [[1.0,wh],[1.12,wh],[0.9,red],[1.05,blk,'goma'],[1.0,wh,'maza'],[1.18,wh,'maza']].forEach(([s,m,k],i)=>hammer(g,1.60+i*0.125,1.865,s,m,k));
  for(let i=0;i<16;i++) wrench(g,0.07+i*0.052,1.545,0.30-i*0.0118); [red,blu,yel,blk,org,red,blu,grn].forEach((m,i)=>plier(g,0.96+i*0.088,1.555,m,1.05+0.12*((i*3)%3)));
  stil(g,1.72,1.475,0.36); stil(g,1.82,1.475,0.29); for(let i=0;i<4;i++) adj(g,1.93+i*0.085,1.475,0.29-i*0.04);
  box(g,0.86,0.022,0.045,0.47,1.205,wh); for(let i=0;i<20;i++) screw(g,0.07+i*0.0415,1.225,0.25-0.012*(i%10),[red,yel,blu,org,blk][Math.floor(i/4)]);
  box(g,0.62,0.022,0.045,1.27,1.205,wh); for(let i=0;i<7;i++) chis(g,1.00+i*0.043,1.245,0.25,0.008+0.004*i,i%2?wh:yel); for(let i=0;i<6;i++) file(g,1.33+i*0.045,1.235,0.27-0.012*i,i%2?grn:blk);
  for(let i=0;i<9;i++){const r=0.013-0.0008*i, s=cyl(g,r,r,0.030,1.66+i*0.033,1.115,W0+0.016,st,14); void s;} box(g,0.32,0.010,0.034,1.795,1.095,dk); for(let i=0;i<8;i++){const L=0.12-0.010*i, x=2.03+i*0.030; rod(g,0.0032-0.00025*i,L,x,1.115-L/2,dk); rod(g,0.0032-0.00025*i,0.022,x+0.011,1.115,dk,undefined,PI/2);}
  const n=20, bw=(LB-0.06)/n; for(let i=0;i<n;i++){const x=0.045+bw*(i+0.5), m=[red,blu,yel,grn][i%4]; box(g,bw-0.008,0.012,0.085,x,0.872,m,PT+0.0425); box(g,bw-0.008,0.052,0.006,x,0.892,m,PT+0.085); for(const q of [-1,1]) box(g,0.004,0.065,0.085,x+q*(bw/2-0.006),0.898,m,PT+0.0425); box(g,bw-0.02,0.020,0.070,x,0.888,i%3?zn:st,PT+0.043);}}
 // --- panel A (fachada), desde la puerta seccional hacia la esquina ---
 {const g=A; level(g,0.05,1.870,0.80,yel); level(g,0.05,1.785,0.60,red); level(g,0.05,1.700,0.40,blu); sq(g,0.52,1.700,0.24,0.16); sq(g,0.56,1.660,0.14,0.09); sq(g,0.74,1.765,0.34,0.20);
  for(let i=0;i<6;i++) clampT(g,1.00+i*0.120,1.870,0.46-0.035*i); 
  drill(g,0.22,1.565,grn); drill(g,0.50,1.400,yel); grind(g,0.20,1.300); axe(g,0.72,1.385); for(const [i,m] of [yel,org,blk,red].entries()) tape(g,1.02+i*0.095,1.345,m); crow(g,1.43,1.360,0.40); crow(g,1.50,1.330,0.30); shear(g,1.60,1.375); shear(g,1.72,1.375);
  coil(g,0.12,1.165,org); coil(g,0.31,1.165,blk); coil(g,0.50,1.165,blu); for(let i=0;i<7;i++) brush(g,0.99+i*0.062,1.205,0.022+0.005*i,i%2?wh:red);
  for(let i=0;i<4;i++) plier(g,1.51+i*0.080,1.150,[org,blk,yel,grn][i],1.0);
  box(g,LA-0.12,0.016,0.095,LA/2-0.03,0.875,wh,PT+0.0475); box(g,LA-0.12,0.035,0.010,LA/2-0.03,0.893,wh,PT+0.095); for(let i=0;i<13;i++){const x=0.10+i*0.125, r=0.030+0.004*(i%3), h=0.070+0.02*(i%2); cyl(g,r,r,h,x,0.883+h/2,PT+0.047,[st,red,blu,yel,zn][i%5],20); cyl(g,r*1.03,r*1.03,0.010,x,0.883+h,PT+0.047,dk,20);}}
 // --- balda de esquina a 2 m, de 40 cm de salida, con escuadras de acero ---
 const S=new THREE.Group(); S.position.set(X0,0,Z0); T.add(S); const yt=yb, th=0.03; bx(S,LB,th,d,LB/2,yt-th/2,d/2,wd); bx(S,d,th,LA-d,d/2,yt-th/2,d+(LA-d)/2,wd);
 const esc=(x,z,ax)=>{const L=d-0.05; ax?bx(S,0.03,0.006,L,x,yt-th-0.003,L/2,dk):bx(S,L,0.006,0.03,L/2,yt-th-0.003,z,dk); const D=Math.hypot(L-0.04,0.07), o=ax?bx(S,0.014,0.010,D,x,yt-th-0.045,(L-0.04)/2,dk):bx(S,D,0.010,0.014,(L-0.04)/2,yt-th-0.045,z,dk); ax?o.rotation.x=-Math.atan2(0.07,L-0.04):o.rotation.z=Math.atan2(0.07,L-0.04);}; for(const x of [0.60,1.35,2.15]) esc(x,0,1); for(const z of [0.75,1.25,LA-0.10]) esc(0,z,0);
 // herramientas de albañilería sobre la balda
 {const P=(x,z,r=0)=>{const g=new THREE.Group(); g.position.set(x,yt,z); g.rotation.y=r; S.add(g); return g;};
  const cubo=(x,z,m)=>{const g=P(x,z); const c=new THREE.Mesh(new THREE.CylinderGeometry(0.145,0.105,0.25,28,1,true),m.clone()); c.material.side=THREE.DoubleSide; c.position.y=0.127; c.castShadow=true; g.add(c); cyl(g,0.105,0.105,0.006,0,0.004,0,m,28); const b=new THREE.Mesh(new THREE.TorusGeometry(0.146,0.005,6,28),m); b.rotation.x=PI/2; b.position.y=0.252; g.add(b); const a=new THREE.Mesh(new THREE.TorusGeometry(0.145,0.003,6,24,PI),st); a.position.y=0.245; a.rotation.x=PI/2-0.25; g.add(a);};
  const paleta=(x,z,r,s=1,k)=>{const g=P(x,z,r), pts=k==='cuad'?[[-0.055,0],[0.055,0],[0.050,0.16],[-0.050,0.16]]:[[-0.062,0],[0.062,0],[0.030,0.13],[0,0.19],[-0.030,0.13]], sh=new THREE.Shape(pts.map(([a,b])=>new THREE.Vector2(a*s,b*s))), o=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:0.002,bevelEnabled:false}),st); o.rotation.x=-PI/2; o.position.y=0.004; o.castShadow=true; g.add(o); const n=cyl(g,0.005,0.005,0.07,0,0.028,0.012,st,8); n.rotation.x=-0.6; const h=cyl(g,0.014,0.017,0.12,0,0.050,0.090,wh,14); h.rotation.x=PI/2;};
  const llana=(x,z,r,m,y=0)=>{const g=P(x,z,r); bx(g,0.28,0.003,0.12,0,y+0.003,0,m); for(const q of [-0.06,0.06]) bx(g,0.012,0.045,0.012,q,y+0.026,0,zn); const h=cyl(g,0.014,0.014,0.15,0,y+0.055,0,wh,14); h.rotation.z=PI/2;};
  // brazo de la medianera norte
  cubo(0.62,0.19,blk); cubo(0.94,0.20,org); paleta(1.18,0.18,0.15); paleta(1.32,0.18,-0.10,0.9); paleta(1.45,0.17,0.05,0.8,'cuad'); llana(1.70,0.13,0.05,st); llana(1.70,0.29,-0.04,wh); llana(2.02,0.13,0,st); llana(2.02,0.13,0.02,blu,0.075);
  {const g=P(2.03,0.30); bx(g,0.26,0.045,0.055,0,0.024,0,yel); bx(g,0.05,0.047,0.057,0,0.024,0,gls);} 
  for(const [i,q] of [0.30,0.27,0.24,0.20].entries()){const g=P(2.26,0.10+i*0.055); const c=cyl(g,0.010,0.010,q*0.75,0,0.012,0,i%2?red:dk,8); c.rotation.z=PI/2;}
  // esquina: espuerta de goma con reglas y artesa
  {const g=P(0.20,0.20); const c=new THREE.Mesh(new THREE.CylinderGeometry(0.185,0.13,0.21,30,1,true),new THREE.MeshStandardMaterial({color:'#1f2022',roughness:0.95,side:THREE.DoubleSide})); c.position.y=0.107; c.castShadow=true; g.add(c); cyl(g,0.13,0.13,0.008,0,0.005,0,blk,28); for(const q of [-1,1]){const a=new THREE.Mesh(new THREE.TorusGeometry(0.045,0.009,8,16,PI),blk); a.position.set(q*0.182,0.205,0); a.rotation.y=PI/2; g.add(a);} for(const [a,b,l] of [[0.04,0.02,0.34],[-0.05,0.04,0.30],[0.0,-0.06,0.38]]){const h=cyl(g,0.012,0.012,l,a,0.02+l/2,b,wh,10); h.rotation.set(b*2,0,-a*3); bx(g,0.05,0.10,0.012,a*1.8,l-0.01,b*1.6,st);}}
  // brazo de la fachada
  {const g=P(0.20,0.66,0.05); bx(g,0.30,0.012,0.36,0,0.006,0,zn); for(const q of [-1,1]){bx(g,0.30,0.085,0.008,0,0.045,q*0.18,zn); bx(g,0.008,0.085,0.36,q*0.15,0.045,0,zn);} bx(g,0.27,0.02,0.33,0,0.022,0,cor);}   // gaveta con restos de mortero
  {const g=P(0.17,1.02,0.3); cyl(g,0.055,0.055,0.045,0,0.024,0,red,24); cyl(g,0.012,0.012,0.05,0,0.05,0,dk,12); const o=cyl(g,0.018,0.002,0.07,0.13,0.018,0.02,st,14); o.rotation.z=PI/2; rod(g,0.0015,0.07,0.075,0.020,cor,0.01,PI/2);}   // tiralíneas y plomada
  for(let i=0;i<3;i++){const g=P(0.27,1.12+i*0.075,PI/2-0.05*i); rod(g,0.016,0.20,0,0.022,wh,0,PI/2); rb(g,0.045,0.045,0.095,0.10,0.024,0,st,0.004,1);}   // macetas
  llana(0.17,1.42,PI/2,st); llana(0.17,1.42,PI/2,wh,0.075);
  {const g=P(0.18,1.68); const c=cyl(g,0.05,0.05,0.24,0,0.052,0,grn,22); c.rotation.x=PI/2; rod(g,0.009,0.02,0,0.052,st,0.13); const r=cyl(g,0.008,0.008,0.33,0.10,0.012,0,st,10); r.rotation.x=PI/2; const k=cyl(g,0.040,0.040,0.05,0.10,0.040,-0.13,st,14); k.rotation.x=PI/2;}}   // batidora de mortero con su varilla
 fuse(T);}

// ===== Cajas guardadas en el altillo: cartón con precinto y etiqueta, y cajas de plástico con tapa, en varios montones junto a los muros =====
{const K=new THREE.Group(); K.name='cajas del altillo'; K.position.y=FL1; G.ufurn.add(K);
 const NM=['LIBROS','NAVIDAD','ROPA','COCINA','FOTOS','JUGUETES','VARIOS','MANTAS'], tl=tcv(512,(c,s)=>{c.fillStyle='#fff'; c.fillRect(0,0,s,s); const h=s/8; NM.forEach((t,i)=>{c.fillStyle='#fbfaf5'; c.fillRect(0,i*h,s,h); c.strokeStyle='#9aa0a4'; c.lineWidth=3; c.strokeRect(6,i*h+5,s-12,h-10); c.fillStyle='#23272b'; c.font='bold 44px Arial'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(t,s/2,i*h+h/2+2);});});
 const lbM=new THREE.MeshStandardMaterial({map:tl,roughness:0.85}), cd=['#b98d5c','#a97c4c','#c79d6d'].map(q=>mat(q,{roughness:0.95})), tp=mat('#d9c39a',{roughness:0.45}), pl=['#dfe6ea','#3f6f9e'].map(q=>mat(q,{roughness:0.45})), tapa=mat('#2f4a63',{roughness:0.5}); let n=0;
 // caja: centro (x,z), base y, ancho × alto × fondo, giro; s: tipo (0–2 cartón, 3–4 plástico)
 const caja=(x,z,y,w,h,d,r,s)=>{const g=new THREE.Group(); g.position.set(x,y,z); g.rotation.y=r; K.add(g); const m=s<3?cd[s]:pl[s-3];
  if(s<3){bx(g,w,h,d,0,h/2,0,m); bx(g,w+0.002,0.0015,0.055,0,h,0,tp); for(const q of [-1,1]) bx(g,0.0015,h*0.28,0.055,q*(w/2),h*0.86,0,tp);}
  else {bx(g,w-0.03,h-0.03,d-0.03,0,(h-0.03)/2,0,m); bx(g,w,0.035,d,0,h-0.0175,0,tapa); for(const q of [-1,1]) bx(g,0.018,0.05,0.10,q*(w/2-0.006),h-0.05,0,tapa);}
  const i=n++%NM.length; for(const q of [1,-1]){const ge=new THREE.PlaneGeometry(0.20,0.05), u=ge.attributes.uv; for(let k=0;k<4;k++) u.setY(k,1-(i+1-u.getY(k))/8); const e=new THREE.Mesh(ge,lbM); e.position.set(0,h*0.55,q*(d/2-(s<3?0:0.015)+0.0015)); if(q<0) e.rotation.y=Math.PI; g.add(e);}};
 const M=(x,z,L)=>{for(const [dx,dz,y,w,h,d,r,s] of L) caja(x+dx,z+dz,y,w,h,d,r,s);};
 M(1.05,8.10,[[0,0,0,0.60,0.42,0.42,0.04,0],[0.68,0.03,0,0.55,0.40,0.40,-0.06,1],[0.02,0,0.42,0.50,0.35,0.38,-0.10,2],[1.35,0.02,0,0.60,0.34,0.42,0.02,3],[1.35,0.03,0.34,0.60,0.34,0.42,-0.03,4],[0.70,0.02,0.40,0.42,0.30,0.32,0.15,0]]);   // rincón sureste, a la calle
 M(1.00,0.78,[[0,0,0,0.62,0.45,0.45,0.03,1],[0.02,0.02,0.45,0.55,0.38,0.40,-0.05,0],[0.72,0,0,0.55,0.40,0.42,0.08,2],[0.05,0.58,0,0.50,0.32,0.36,0.35,0]]);                                            // rincón norte, a la calle
 M(4.30,8.16,[[0,0,0,0.60,0.34,0.42,0,4],[0.66,0,0,0.60,0.34,0.42,0.03,3],[0.32,0,0.34,0.60,0.34,0.42,-0.02,3],[1.32,-0.02,0,0.50,0.50,0.42,-0.08,1]]);                                                   // medianera sureste
 M(4.35,0.74,[[0,0,0,0.55,0.38,0.42,0.02,2],[0.64,0.02,0,0.60,0.44,0.42,-0.04,0],[0.30,0,0.44,0.45,0.28,0.34,0.12,1]]);                                                                                 // medianera norte, junto al pilar
 M(12.05,8.05,[[0,0,0,0.60,0.44,0.44,1.57,0],[-0.02,-0.68,0,0.60,0.40,0.42,1.52,1],[0,-0.02,0.44,0.55,0.36,0.40,1.66,2],[-0.62,0.10,0,0.50,0.34,0.40,0.05,3],[-0.02,-0.66,0.40,0.42,0.30,0.32,1.40,0]]);   // rincón al patio
 M(10.55,0.78,[[0,0,0,0.60,0.34,0.42,0.02,3],[0,0,0.34,0.60,0.34,0.42,-0.04,4],[0.70,0.02,0,0.58,0.42,0.42,-0.05,2],[1.36,0,0,0.50,0.38,0.40,0.10,0],[0.72,0.02,0.42,0.48,0.32,0.36,0.10,1]]);         // sobre el dormitorio
 M(7.55,6.75,[[0,0,0,0.60,0.42,0.44,0.25,1],[0.62,0.30,0,0.50,0.36,0.40,-0.35,0],[0.04,0.02,0.42,0.46,0.30,0.34,0.05,2]]);                                                                             // montón suelto en el centro
 fuse(K,true); K.position.y=FL1;}
{const cv=document.createElement('canvas'); cv.width=16; cv.height=128; const c=cv.getContext('2d');   // 8 lamas por tesela (8 × 33 mm)
 for(let i=0;i<8;i++){const y=i*16, gr=c.createLinearGradient(0,y,0,y+16); gr.addColorStop(0,'#5a6168'); gr.addColorStop(0.45,'#434a50'); gr.addColorStop(0.9,'#2c3136'); gr.addColorStop(1,'#1f2326'); c.fillStyle=gr; c.fillRect(0,y,16,16);}
 const tex=new THREE.CanvasTexture(cv); tex.colorSpace=THREE.SRGBColorSpace; tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.userData.carp=1;
 const gm=mat('#383e42',{metalness:0.3,roughness:0.5}), TILE=8*0.033;
 for(const d of SHUT_DEF){const gr=d.g==='upper'?G.upper:G.ground, W=d.b-d.a, H=d.y1-d.y0, top=d.surf?d.y1-0.16:d.y1;
   const pc=d.surf?d.f+d.s*0.045:d.f-d.s*0.05, gq=d.surf?[d.f,d.f+d.s*0.075]:[d.f-d.s*0.075,d.f-d.s*0.02];   // plano de la persiana y fondo de las guías
   const BB=(a0,a1,y0,y1,c0,c1,m)=>d.n==='x'?block(gr,Math.min(c0,c1),a0,Math.max(c0,c1),a1,y0,y1,m,d.fl,false):block(gr,a0,Math.min(c0,c1),a1,Math.max(c0,c1),y0,y1,m,d.fl,false);
   BB(d.a,d.a+0.028,d.y0,top,gq[0],gq[1],gm); BB(d.b-0.028,d.b,d.y0,top,gq[0],gq[1],gm);   // guías laterales
   if(d.surf) BB(d.a,d.b,top,d.y1,d.f,d.f+d.s*0.17,gm);                                      // cajón compacto visto (muro de 8 cm)
   const tx=tex.clone(); tx.needsUpdate=true; const cm=new THREE.MeshStandardMaterial({map:tx,metalness:0.25,roughness:0.55});
   const cur=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),cm), bar=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),gm); cur.castShadow=bar.castShadow=true; cur.receiveShadow=true; gr.add(cur); gr.add(bar);
   const wd=W-0.03, cx=(d.a+d.b)/2;
   if(d.n==='x'){cur.position.x=pc; cur.position.z=cx; bar.position.x=pc; bar.position.z=cx;} else {cur.position.z=pc; cur.position.x=cx; bar.position.z=pc; bar.position.x=cx;}
   SHUT.push({...d,W,H,top,cur,bar,tx,wd}); MEAS.shutA=(MEAS.shutA||0)+W*H; if(W>=1.5) MEAS.shutMot=(MEAS.shutMot||0)+1;}}
function setShutters(){const el=document.getElementById('psn'); if(!el) return; const o=Math.min(1,Math.max(0,(+el.value||0)/100));
  for(const S of SHUT){let lim=Infinity; if(typeof tab!=='undefined'){if(tab==='pb'&&S.fl==='g') lim=CUTH; if(tab==='pa'&&S.fl==='u') lim=FL1+CUTH;}
    const span=S.top-S.y0, h=o*span, bot=S.top-h, vis=o>0.005&&bot<lim, ytop=Math.min(S.top,lim), hh=Math.max(0.001,ytop-bot);
    S.cur.visible=vis&&hh>0.002; S.bar.visible=vis&&bot+0.04<=lim;
    const thin=0.014;
    if(S.n==='x'){S.cur.scale.set(thin,hh,S.wd); S.bar.scale.set(0.03,0.04,S.wd);} else {S.cur.scale.set(S.wd,hh,thin); S.bar.scale.set(S.wd,0.04,0.03);}
    S.cur.position.y=bot+hh/2; S.bar.position.y=bot+0.02;
    S.tx.repeat.set(1,Math.max(0.01,hh/TILE_SH)); S.tx.offset.set(0,0);}}
const TILE_SH=8*0.033;
function setDoors(){const t=(+document.getElementById('dr').value)*Math.PI/180;
  PKT.position.x=-PKT.userData.L*Math.min(1,t/1.5);   // corredera del dormitorio
  VOSC.rotation.z=-0.16*Math.min(1,t/1.5);   // hoja oscilante del recibidor, con el mismo control que las puertas
  for(const l of LEAVES){const t0=t; {const t=Math.min(t0,l.max??9); const dx=Math.cos(t)*l.cdir[0]+Math.sin(t)*l.sdir[0], dz=Math.cos(t)*l.cdir[1]+Math.sin(t)*l.sdir[1]; l.piv.rotation.y=Math.atan2(-dz,dx);}} }


// ---------- carpintería de fachada ----------
const steel=mat('#383e42',{metalness:0.35,roughness:0.5});
// ---------- rótulos ----------
function lab(gr,t,x,z,y,kind){const sp=makeLabel(t,kind); sp.position.set(x,y,z); gr.add(sp);}
for(const [t,x,z] of [['Cochera',4.6,2.8],['Escalera',8.12,2.8],['Recibidor',1.45,7.0],['Salón',5.9,7.5],['Comedor',10.75,7.1],['Dormitorio',11.0,1.9],['Distribuidor',11.5,4.6],['Baño 1',9.72,4.60],['Cocina',14.75,6.17],['Baño 2',16.9,6.9],['Lavandería',18.7,6.6]]) lab(G.glab,t,x,z,0.35);
for(const [t,x,z] of [['Altillo',3.6,4.5],['Escalera',8.12,2.8],['Altillo',10.6,4.5]]) lab(G.ulab,t,x,z,FL1+0.35);
for(const [t,x,z,k] of [['Patio',15.2,2.6,'out'],['Cenador',18.66,2.33,'out'],['Barbacoa',21.4,0.95,'out'],['Entrada',-0.4,6.62,'ent'],['Cochera',-0.4,3.8,'ent']]) lab(G.olab,t,x,z,siteH(x,z)+0.35,k);
lab(G.olab,'Calle Cerrillo',-3.4,4.5,0,'st');
// ---------- estado ----------
let tab='all', CUTH=2.7;
const $=id=>document.getElementById(id);
function apply(){
  const upOn=$('up').checked, roofs=$('rf').checked, fu=$('fu').checked, lb=$('lb').checked, fl=$('fl').checked;
  G.upper.visible = tab!=='pb' && upOn; celG.visible = tab!=='pb' && upOn;
  G.roofMain.visible = tab==='all' && roofs && upOn;
  G.roofWing.visible = tab!=='pb' && roofs;
  G.wingTop.visible = tab!=='pb' && roofs; G.fceil.visible = tab==='all' && (roofs || upOn || WALK.on);   // falso techo a 2,80 m: también en el paseo
  G.gfurn.visible = fu; G.ufurn.visible = fu; G.tfurn.visible = fu; ufhApply(); lampsG.visible = tab==='all'; lampsU.visible = tab==='all'; trussG.visible = tab!=='pb' && upOn;
  extG.visible=$('le').checked;
  {const on=$('li').checked; picOn(on); scene.traverse(o=>{if(o.isLight&&o!==sun&&o!==hemi&&o.userData.int!==false) o.visible=on;});}
  G.glab.visible = lb && (tab==='pb' || (tab!=='all'&&!upOn)); G.ulab.visible = lb && tab==='pa'; G.olab.visible = lb;
  planPB.visible=fl; zones.visible=!fl;
  edgeMat.visible=chamEdge.visible=$('ed').checked; eleApply(); hidApply(); nbG.visible=$('nb').checked; if(window.__sunOK) setSun();
  const sat=$('sat').checked, stk=$('stk').checked; satG.visible=sat; northG.visible=sat; fakeStreets.visible=!sat&&!stk; ground.visible=!sat; skinG.visible=stk; SKIN_U.value=stk?1:0; $('attr').style.display=sat?'':'none';
  u.children.forEach(o=>{if(o.name==='slab') o.material[0]=fl?slabTex:slabPlain;});   // forjado: plano o parquet en ambos
  chamClip.constant = tab==='pb' ? CUTH : 1000; tileClipU.constant = tab==='pa' ? HY+FL1+CUTH : 1000;
  flue.visible=fu; flueClip.constant = tab==='pb' ? HY+CUTH : !upOn ? HY+FL1-0.3 : tab==='pa' ? HY+FL1+CUTH : 1000;
  for(const m of CUT){const {y0,y1,floor}=m.userData; let lim=Infinity;
    if(tab==='pb'&&(floor==='g'||floor==='f')) lim=CUTH; if(tab==='pa'&&floor==='u') lim=FL1+CUTH;
    const top=Math.min(y1,lim); if(top<=y0+0.001){m.visible=false;continue;} m.visible=true; m.scale.y=top-y0; m.position.y=(y0+top)/2;}
  if(typeof setShutters==='function'&&typeof SHUT!=='undefined') setShutters();   // persianas: también recortadas por la altura de corte
  {const est=$('est3d').checked||tab==='est'; if(window.__stG) window.__stG.visible=est; for(const g of [G.ground,G.fence,vegG,...NUMS.plates.map(P=>P.face.parent)]) if(g) g.visible=!est;
   // de la parcela solo se ocultan sus superficies (dejan ver la cimentación); se mantienen la foto aérea, las calles y aceras y los edificios vecinos
   for(const c of G.site.children) if(c!==skinG&&c!==fakeStreets) c.visible=est?false:(c===planPB?fl:c===zones?!fl:true); if(est) trussG.visible=false; if(est) fakeStreets.visible=false;   // también fuera: jardín (árboles y plantas) y números de calle   // vista de la estructura: se oculta la arquitectura
   if(est) for(const g of [G.gfurn,G.glab,G.wingTop,G.fceil,G.upper,G.ufurn,G.ulab,G.roofMain,G.roofWing,G.tfurn,G.olab,lampsG,lampsU,flue,ground,extG,celG]) if(g) g.visible=false;}
  $('cutrow').classList.toggle('off',tab==='all'||tab==='est'); $('roofrow').classList.toggle('off',tab==='pb'); $('uprow').classList.toggle('off',tab==='pb');
  const inf=INFO[tab]; $('ptitle').textContent=inf.t; $('pdesc').textContent=inf.d;
  $('legend').innerHTML=fl?'':LEG.map(([c,t])=>`<div><span class="sw" style="background:${c}"></span>${t}</div>`).join('');
}
const views={iso:[[-24,17,9.5],[-1.2,1.0,-0.2]],top:[[0,31,0.01],[0,0,0]],east:[[-25,4.6,-1.2],[-6,2.4,0]],garden:[[8.6,6.6,-7.2],[3.6,1.0,0.4]],env:[[-48,58,46],[0,0,0]]};
function setView(v){const [p,t]=views[v]; controls.target.set(...t); camera.position.set(...p); const f=camera.aspect<1.15?Math.min(2,1.15/camera.aspect):1; if(f>1) camera.position.sub(controls.target).multiplyScalar(f).add(controls.target); controls.update();}   // en pantallas verticales, la cámara se aleja para que quepa la casa
function resize(){const w=stage.clientWidth,h=stage.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();}
addEventListener('resize',resize);
const tabs=[...document.querySelectorAll('.tab[data-k]')];
function select(k){tab=k; tabs.forEach(t=>t.setAttribute('aria-selected',t.dataset.k===k)); apply(); try{localStorage.setItem('rc24v-tab',k)}catch(e){} if(location.hash!=='#'+k){try{history.replaceState(null,'','#'+k);}catch(e){}}}   // en visores que no dejan cambiar la dirección (vista previa del chat) se sigue sin error
const cutMax=k=>k==='pa'?2.9:3.5;   // planta baja hasta el forjado (3,50); altillo hasta la cumbrera (2,90)
function setCutDefault(k){const r=$('h'); r.max=cutMax(k); r.value=2.70; CUTH=+r.value; $('hv').textContent=CUTH.toFixed(2)+' m';}
tabs.forEach(t=>t.onclick=()=>{setCutDefault(t.dataset.k); select(t.dataset.k);});
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>setView(b.dataset.v));
$('h').oninput=()=>{CUTH=+$('h').value; $('hv').textContent=CUTH.toFixed(2)+' m'; apply();};
for(const [id,k] of [['nh','cer']]){$(id).value=NUMS.val[k]; $(id).addEventListener('input',()=>{NUMS.val[k]=$(id).value; for(const P of NUMS.plates) if(P.id===k) drawNum(P); try{localStorage.setItem(NUMS.key,JSON.stringify(NUMS.val))}catch(e){}});}
$('gd').oninput=()=>{$('gv').textContent=$('gd').value+'%'; setGarage();};
$('flo').oninput=()=>{$('flov').textContent=$('flo').value+'%'; $('flr').checked=+$('flo').value<100; ufhApply();}; $('flr').onchange=()=>{$('flo').value=$('flr').checked?25:100; $('flo').oninput();};
$('tl').oninput=()=>{$('tlv').textContent=$('tl').value+'%'; setAwnings();};
$('psn').oninput=()=>{$('psnv').textContent=$('psn').value+'%'; setShutters();};
$('ck').oninput=()=>{$('ckv').textContent=$('ck').value+'%'; setKit();};
$('dr').oninput=()=>{$('dv').textContent=$('dr').value+'°'; setDoors();};
for(const id of ['up','rf','fu','lb','fl','sat','stk','ed','li','le','nb','est3d']) $(id).onchange=()=>{apply(); if(!$('hid').hidden&&typeof hRender==='function') hRender();};
$('toggle').onclick=()=>$('panel').classList.toggle('min');
addEventListener('hashchange',()=>{const k=location.hash.slice(1); if(INFO[k]) select(k);});
// ---------- paseo en primera persona con colisiones ----------
const WALK={on:false,yaw:0,pitch:0,feet:0,vy:0,keys:{},cols:[],joy:[0,0],saved:null,R:0.22,EYE:1.62};
const wRay=new THREE.Raycaster(), V3=THREE.Vector3, DOWN=new V3(0,-1,0), wP=new V3(), wD=new V3();
function chainVisible(o){for(;o;o=o.parent) if(!o.visible) return false; return true;}
function buildCols(){scene.updateMatrixWorld(true); WALK.cols=[];
  root.traverse(o=>{if(!o.isMesh||o.userData.noCol||!chainVisible(o)) return; for(let q=o;q;q=q.parent) if(q===satG) return;
    const ge=o.geometry; if(!ge.boundingSphere) ge.computeBoundingSphere(); const c=ge.boundingSphere.center.clone().applyMatrix4(o.matrixWorld);
    WALK.cols.push({o,c,r:ge.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()});});}
function nearCols(x,y,z,extra){const out=[]; wP.set(x,y,z); for(const e of WALK.cols) if(e.c.distanceTo(wP)<e.r+extra) out.push(e.o); return out;}
function blocked(near,x,feet,z,dx,dz,dist){const R=WALK.R, px=-dz, pz=dx, list=near.filter(o=>!o.userData.step);
  for(const h of [0.52,1.0,1.6]) for(const k of [-0.9,0,0.9]){wP.set(x+px*k*R,feet+h,z+pz*k*R); wD.set(dx,0,dz); wRay.set(wP,wD); wRay.far=dist; if(wRay.intersectObjects(list,false).length) return true;}
  return false;}
function groundAt(near,x,feet,z){wP.set(x,feet+0.42,z); wRay.set(wP,DOWN); wRay.far=60; const h=wRay.intersectObjects(near,false); return h.length?h[0].point.y:tH(x+CX);}
function walkStep(dt){const k=WALK.keys, run=k.ShiftLeft||k.ShiftRight;
  let f=(k.KeyW||k.ArrowUp?1:0)-(k.KeyS||k.ArrowDown?1:0)-WALK.joy[1], st=(k.KeyD||k.ArrowRight?1:0)-(k.KeyA||k.ArrowLeft?1:0)+WALK.joy[0];
  const m=Math.hypot(f,st); if(m>1){f/=m; st/=m;}
  const sp=(run?3.2:1.5)*dt, sy=Math.sin(WALK.yaw), cy=Math.cos(WALK.yaw);
  const mx=(-sy*f+cy*st)*sp, mz=(-cy*f-sy*st)*sp, p=camera.position, near=nearCols(p.x,WALK.feet+1,p.z,3);
  if(Math.abs(mx)>1e-5&&!blocked(near,p.x,WALK.feet,p.z,Math.sign(mx),0,Math.abs(mx)+WALK.R)) p.x+=mx;
  if(Math.abs(mz)>1e-5&&!blocked(near,p.x,WALK.feet,p.z,0,Math.sign(mz),Math.abs(mz)+WALK.R)) p.z+=mz;
  {const sx=p.x+CX, sz=p.z+CZ; if(sx>STQ.x0&&sx<STQ.x1&&sz>1.35&&sz<4.45&&WALK.feet<FL1-0.1) p.x+=(Math.min(Math.max(sx,7.93),8.31)-sx);}   // en la escalera se camina por el centro, sin rozar las zancas
  p.x=Math.min(Math.max(p.x,-60),60); p.z=Math.min(Math.max(p.z,-50),50);
  const gy=groundAt(near,p.x,WALK.feet,p.z);
  if(gy>=WALK.feet-0.06){WALK.feet+= (gy-WALK.feet)*Math.min(1,dt*18); WALK.vy=0;} else {WALK.vy-=9.8*dt; WALK.feet=Math.max(gy,WALK.feet+WALK.vy*dt); if(WALK.feet===gy) WALK.vy=0;}
  p.y=WALK.feet+WALK.EYE; camera.rotation.set(WALK.pitch,WALK.yaw,0,'YXZ');}
function startWalk(){if(WALK.on) return;
  WALK.saved={pos:camera.position.clone(),tgt:controls.target.clone(),fov:camera.fov,near:camera.near,lb:$('lb').checked,up:$('up').checked,rf:$('rf').checked,fu:$('fu').checked,tab};
  $('up').checked=true; $('rf').checked=true; $('fu').checked=true; $('lb').checked=false; select('all');
  WALK.on=true; CAT.cat.visible=true; controls.enabled=false; document.body.classList.add('walking'); $('walkui').classList.add('on'); resize(); document.querySelectorAll('#walkRooms .on').forEach(e=>e.classList.remove('on')); {const b0=document.querySelector('#walkRooms [data-wr]'); if(b0) b0.classList.add('on');}
  {const dock=$('walkdock'), rows=[$('dr').closest('.row'),$('ck').closest('.row'),$('gd').closest('.row'),$('tl').closest('.row'),$('psn').closest('.row')]; WALK.ctlHome=rows.map(r=>[r,r.parentNode,r.nextSibling]); for(const r of rows) dock.appendChild(r);   // puertas y toldo
   const sb=document.querySelector('.sunbox'); WALK.sunHome=[sb.parentNode,sb.nextSibling]; dock.appendChild(sb);}   // control solar también en el paseo
  camera.fov=70; camera.near=0.05; camera.updateProjectionMatrix(); buildCols();
  camera.position.set(-2.4-CX,0,6.62-CZ); WALK.feet=0; WALK.vy=0; WALK.yaw=-Math.PI/2; WALK.pitch=-0.05; walkStep(0); canvas.focus&&canvas.focus();}
function stopWalk(){if(!WALK.on) return; WALK.on=false; CAT.cat.visible=false; WALK.keys={}; WALK.joy=[0,0]; const S=WALK.saved;
  document.body.classList.remove('walking'); $('walkui').classList.remove('on'); resize();
  {const sb=document.querySelector('.sunbox'); if(WALK.sunHome) WALK.sunHome[0].insertBefore(sb,WALK.sunHome[1]);
   if(WALK.ctlHome) for(const [r,p,n] of [...WALK.ctlHome].reverse()) p.insertBefore(r,n&&n.parentNode===p?n:null); WALK.ctlHome=null;}
  $('lb').checked=S.lb; $('up').checked=S.up; $('rf').checked=S.rf; $('fu').checked=S.fu; select(S.tab);
  camera.fov=S.fov; camera.near=S.near; camera.updateProjectionMatrix(); camera.rotation.order='XYZ';
  camera.position.copy(S.pos); controls.target.copy(S.tgt); controls.enabled=true; controls.update();}
$('walkBtn').onclick=()=>{toggleBud(false); try{for(const c in SIDE) SIDE[c](false);}catch(_){} startWalk();}; $('walkExit').onclick=stopWalk;
// botones del paseo para ir directamente a cada estancia (x, z del plano; y: cota aproximada del suelo; yaw: 0 norte, π/2 oeste, π sur, −π/2 este)
const WALK_ROOMS=[['Planta baja',[
  ['Entrada',-2.4,6.62,-0.1,-Math.PI/2],['Recibidor',1.0,7.1,HY,-Math.PI/2],['Salón',3.1,7.2,HY,-Math.PI/2],['Comedor',9.3,6.6,HY,-Math.PI/2],['Cocina',13.3,7.1,HY,-Math.PI/2],
  ['Distribuidor',11.5,5.0,HY,0.3],['Dormitorio',12.0,2.7,HY,0.9],['Baño 1',10.0,4.2,HY,Math.PI/2+0.3],['Cochera',1.325,4.06,HY,-0.88,-0.10]]],
 ['Patio',[['Patio',19.6,3.0,0,Math.PI/2],['Baño 2',16.65,5.9,HY,Math.PI],['Lavandería',18.9,5.95,HY,Math.PI]]],
 ['Altillo',[['Altillo',9.6,4.4,FL1+HY,Math.PI/2],['Lado calle',2.0,4.4,FL1+HY,-Math.PI/2]]]];
{const box=$('walkRooms'); box.innerHTML=WALK_ROOMS.map(([g,L])=>`<span class="rg">${g}</span>`+L.map(([n],i)=>`<button class="btn" data-wr="${g}|${i}">${n}</button>`).join('')).join('');
 box.querySelectorAll('[data-wr]').forEach(b=>b.onclick=()=>{if(!WALK.on) return; const [g,i]=b.dataset.wr.split('|'), r=WALK_ROOMS.find(x=>x[0]===g)[1][+i];
   camera.position.set(r[1]-CX,0,r[2]-CZ); WALK.feet=r[3]+0.3; WALK.vy=0; WALK.yaw=r[4]; WALK.pitch=r[5]??-0.05; WALK.keys={}; walkStep(0);
   box.querySelectorAll('.on').forEach(e=>e.classList.remove('on')); b.classList.add('on'); b.blur(); canvas.focus&&canvas.focus();});}
addEventListener('keydown',e=>{if(!WALK.on) return; if(e.code==='Escape'){stopWalk(); return;} WALK.keys[e.code]=true; if(e.code.startsWith('Arrow')||e.code==='Space') e.preventDefault();});
addEventListener('keyup',e=>{WALK.keys[e.code]=false;});
addEventListener('blur',()=>{WALK.keys={};});
{let drag=null; canvas.addEventListener('pointerdown',e=>{if(!WALK.on) return; drag={id:e.pointerId,x:e.clientX,y:e.clientY}; canvas.setPointerCapture(e.pointerId);});
 canvas.addEventListener('pointermove',e=>{if(!WALK.on||!drag||e.pointerId!==drag.id) return; const k=e.pointerType==='touch'?0.006:0.0035;
   WALK.yaw-=(e.clientX-drag.x)*k; WALK.pitch=Math.max(-1.4,Math.min(1.4,WALK.pitch-(e.clientY-drag.y)*k)); drag.x=e.clientX; drag.y=e.clientY;});
 const end=e=>{if(drag&&e.pointerId===drag.id) drag=null;}; canvas.addEventListener('pointerup',end); canvas.addEventListener('pointercancel',end);}
{const joy=$('joy'), knob=$('knob'); let id=null;
 const mv=e=>{const r=joy.getBoundingClientRect(), R=r.width/2; let dx=e.clientX-r.left-R, dy=e.clientY-r.top-R; const l=Math.hypot(dx,dy); if(l>R){dx*=R/l; dy*=R/l;}
   knob.style.transform=`translate(${dx}px,${dy}px)`; WALK.joy=[dx/R,dy/R];};
 joy.addEventListener('pointerdown',e=>{id=e.pointerId; joy.setPointerCapture(id); mv(e);});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===id) mv(e);});
 const up=e=>{if(e.pointerId!==id) return; id=null; WALK.joy=[0,0]; knob.style.transform='';}; joy.addEventListener('pointerup',up); joy.addEventListener('pointercancel',up);}
for(const id of ['dr','gd','tl']) $(id).addEventListener('input',()=>{if(WALK.on) buildCols();});
// ---------- herramienta de medición: distancias y superficies (vista 3D y paseo virtual) ----------
// Solo trabaja al hacer clic: lanza un rayo hacia la superficie visible bajo el cursor (o la mirilla con la tecla E en el paseo),
// respeta la altura de corte y los planos de recorte, y se imanta a las esquinas cercanas. Las marcas van en la capa 1,
// que solo ve la cámara principal: no salen en los planos ni en las imágenes exportadas.
const MZ={on:false,mode:'d',snap:true,ortho:false,items:[],cur:null,g:new THREE.Group(),ray:new THREE.Raycaster(),down:null};
camera.layers.enable(1); scene.add(MZ.g); MZ.ray.params.Line.threshold=0.001; MZ.ray.params.Points.threshold=0.001;
{const dotTex=(()=>{const c=document.createElement('canvas'); c.width=c.height=32; const x=c.getContext('2d'); x.fillStyle='#fff'; x.beginPath(); x.arc(16,16,13,0,7); x.fill(); x.fillStyle='#d4572a'; x.beginPath(); x.arc(16,16,9,0,7); x.fill(); return new THREE.CanvasTexture(c);})();
 MZ.dotMat=new THREE.SpriteMaterial({map:dotTex,depthTest:false,sizeAttenuation:false}); MZ.lineMat=new THREE.LineBasicMaterial({color:'#d4572a',depthTest:false});
 MZ.fillMat=new THREE.MeshBasicMaterial({color:'#d4572a',transparent:true,opacity:0.22,side:THREE.DoubleSide,depthTest:false,depthWrite:false});}
const mzSet=o=>{o.layers.set(1); o.renderOrder=999; o.traverse&&o.traverse(c=>{c.layers.set(1); c.renderOrder=999;}); return o;};
function mzVisible(o){for(;o;o=o.parent) if(!o.visible) return false; return true;}
function mzPick(cx,cy){const r=canvas.getBoundingClientRect(), ndc=new THREE.Vector2((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);
  MZ.ray.setFromCamera(ndc,camera); MZ.ray.near=WALK.on?0.05:0.1; MZ.ray.far=400;
  const hits=MZ.ray.intersectObject(root,true);
  for(const h of hits){const o=h.object; if(!o.isMesh||o.isSprite||!mzVisible(o)||o.userData.noMeasure) continue; const m=Array.isArray(o.material)?o.material[0]:o.material; if(!m||m.visible===false||(m.opacity!==undefined&&m.opacity<0.05)) continue;
    if(m.clippingPlanes&&m.clippingPlanes.some(pl=>pl.distanceToPoint(h.point)<0)) continue;
    let p=h.point.clone(), snapped=false;
    if(MZ.snap){const cand=[]; if(h.face){const pos=o.geometry.attributes.position; for(const i of [h.face.a,h.face.b,h.face.c]) cand.push(new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));}
      for(const it of MZ.items.concat(MZ.cur?[MZ.cur]:[])) for(const q of it.pts) cand.push(q);
      let best=null, bd=14; for(const c of cand){const s=c.clone().project(camera), px=(s.x+1)/2*r.width, py=(1-s.y)/2*r.height, d=Math.hypot(px-(cx-r.left),py-(cy-r.top)); if(s.z<1&&d<bd){bd=d; best=c;}}
      if(best){p=best.clone(); snapped=true;}}
    return {p,snapped};}
  return null;}
const mzNewell=pts=>{const n=new THREE.Vector3(); for(let i=0;i<pts.length;i++){const a=pts[i], b=pts[(i+1)%pts.length]; n.x+=(a.y-b.y)*(a.z+b.z); n.y+=(a.z-b.z)*(a.x+b.x); n.z+=(a.x-b.x)*(a.y+b.y);} return n;};
function mzBuild(it){if(it.obj){MZ.g.remove(it.obj); it.obj.traverse(c=>{if(c.geometry) c.geometry.dispose();});}
  const g=new THREE.Group(); for(const p of it.pts){const s=new THREE.Sprite(MZ.dotMat); s.scale.set(0.014,0.014,1); s.position.copy(p); g.add(s);}
  const lp=it.pts.slice(); if(it.type==='a'&&it.closed&&lp.length>2) lp.push(lp[0]); if(lp.length>1) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(lp),MZ.lineMat));
  if(it.type==='a'&&it.pts.length>2){const n=mzNewell(it.pts).normalize(), u=new THREE.Vector3().subVectors(it.pts[1],it.pts[0]).normalize(), v=new THREE.Vector3().crossVectors(n,u);
    const p2=it.pts.map(p=>new THREE.Vector2(p.clone().sub(it.pts[0]).dot(u),p.clone().sub(it.pts[0]).dot(v))), tri=THREE.ShapeUtils.triangulateShape(p2,[]);
    const ge=new THREE.BufferGeometry().setFromPoints(it.pts); ge.setIndex(tri.flat()); g.add(new THREE.Mesh(ge,MZ.fillMat));}
  it.obj=mzSet(g); MZ.g.add(g); mzLabels();}
function mzVal(it){if(it.type==='d'){if(it.pts.length<2) return null; const [a,b]=it.pts, d=a.distanceTo(b), h=Math.hypot(b.x-a.x,b.z-a.z), v=Math.abs(b.y-a.y); return {txt:`${fmt(d)} m`,sub:`horizontal ${fmt(h)} · vertical ${fmt(v)}`,at:a.clone().add(b).multiplyScalar(0.5)};}
  if(it.pts.length<3) return null; const A=mzNewell(it.pts).length()/2; let P=0; for(let i=0;i<it.pts.length;i++) if(it.closed||i<it.pts.length-1) P+=it.pts[i].distanceTo(it.pts[(i+1)%it.pts.length]);
  const c=it.pts.reduce((s,p)=>s.add(p),new THREE.Vector3()).multiplyScalar(1/it.pts.length); return {txt:`${fmt(A)} m²`,sub:`perímetro ${fmt(P)} m${it.closed?'':' (abierto)'}`,at:c};}
function mzLabels(){const box=$('mzLab'); box.innerHTML=''; const list=MZ.items.concat(MZ.cur?[MZ.cur]:[]);
  for(const it of list){const v=mzVal(it); if(!v) continue; const d=document.createElement('div'); d.className='mzl'+(it===MZ.cur?' cur':''); d.innerHTML=`<b>${v.txt}</b><span>${v.sub}</span>`; d._at=v.at; box.appendChild(d);}
  const rs=list.map(mzVal).filter(Boolean); $('mzOut').innerHTML=rs.length?rs.map((v,i)=>`<div>${i+1}. <b>${v.txt}</b> <span>${v.sub}</span></div>`).join(''):`<div class="mut">${MZ.mode==='d'?'Marca dos puntos sobre cualquier superficie.':'Marca los vértices; cierra pulsando el primer punto o «Cerrar».'}</div>`;}
function mzTick(){if(!MZ.items.length&&!MZ.cur) return; const r=canvas.getBoundingClientRect(), sr=$('stage').getBoundingClientRect();
  for(const d of $('mzLab').children){const s=d._at.clone().project(camera); if(s.z>1||Math.abs(s.x)>1.2||Math.abs(s.y)>1.2){d.style.display='none'; continue;} d.style.display='';
    d.style.left=((s.x+1)/2*r.width+r.left-sr.left)+'px'; d.style.top=((1-s.y)/2*r.height+r.top-sr.top)+'px';}}
function mzAdd(cx,cy){const h=mzPick(cx,cy); if(!h) return; const p=h.p;
  if(!MZ.cur) MZ.cur={type:MZ.mode,pts:[],closed:false};
  const it=MZ.cur; if(it.type==='a'&&it.pts.length>2&&p.distanceTo(it.pts[0])<1e-4){it.closed=true; mzFinish(); return;}
  if(MZ.ortho&&it.pts.length){const q=it.pts[it.pts.length-1], d=p.clone().sub(q), ax=Math.abs(d.x)>=Math.abs(d.y)&&Math.abs(d.x)>=Math.abs(d.z)?'x':Math.abs(d.y)>=Math.abs(d.z)?'y':'z';   // orto: el tramo sigue el eje dominante (este-oeste, vertical o norte-sur)
    for(const k of ['x','y','z']) if(k!==ax) p[k]=q[k];}
  it.pts.push(p); mzBuild(it); if(it.type==='d'&&it.pts.length===2) mzFinish();}
function mzFinish(){const it=MZ.cur; if(!it) return; if((it.type==='d'&&it.pts.length<2)||(it.type==='a'&&it.pts.length<3)){if(it.obj) MZ.g.remove(it.obj); MZ.cur=null; mzLabels(); return;}
  if(it.type==='a') it.closed=true; MZ.items.push(it); MZ.cur=null; mzBuild(it);}
function mzUndo(){if(MZ.cur&&MZ.cur.pts.length){MZ.cur.pts.pop(); if(!MZ.cur.pts.length){if(MZ.cur.obj) MZ.g.remove(MZ.cur.obj); MZ.cur=null; mzLabels();} else mzBuild(MZ.cur); return;}
  const it=MZ.items.pop(); if(it){MZ.g.remove(it.obj); mzLabels();}}
function mzClear(){for(const it of MZ.items.concat(MZ.cur?[MZ.cur]:[])) if(it.obj) MZ.g.remove(it.obj); MZ.items=[]; MZ.cur=null; mzLabels();}
function mzUI(){const b=$('mzBtn'); b.classList.toggle('on',MZ.on); b.setAttribute('aria-pressed',MZ.on); $('mzBox').hidden=!MZ.on; canvas.style.cursor=MZ.on?'crosshair':'';
  document.querySelectorAll('#mzBox [data-mz]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.mz===MZ.mode)); $('mzClose').hidden=MZ.mode!=='a'; $('mzSnap').checked=MZ.snap; mzLabels();}
$('mzBtn').onclick=()=>{MZ.on=!MZ.on; if(!MZ.on) mzFinish(); mzUI();};
document.querySelectorAll('#mzBox [data-mz]').forEach(x=>x.onclick=()=>{mzFinish(); MZ.mode=x.dataset.mz; mzUI();});
$('mzUndo').onclick=mzUndo; $('mzClear').onclick=mzClear; $('mzClose').onclick=()=>mzFinish(); $('mzSnap').onchange=e=>{MZ.snap=e.target.checked;}; $('mzOrtho').onchange=e=>{MZ.ortho=e.target.checked;};
$('mzHide').onclick=()=>{MZ.g.visible=!MZ.g.visible; $('mzLab').hidden=!MZ.g.visible; $('mzHide').textContent=MZ.g.visible?'Ocultar':'Mostrar';};
canvas.addEventListener('pointerdown',e=>{if(MZ.on) MZ.down={x:e.clientX,y:e.clientY,t:performance.now(),id:e.pointerId};});
canvas.addEventListener('pointerup',e=>{const d=MZ.down; MZ.down=null; if(!MZ.on||!d||d.id!==e.pointerId) return; if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>6||performance.now()-d.t>600) return; mzAdd(e.clientX,e.clientY);});
canvas.addEventListener('dblclick',e=>{if(MZ.on&&MZ.cur&&MZ.cur.type==='a'){e.preventDefault(); mzFinish();}});
addEventListener('keydown',e=>{if(!MZ.on||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')) return;
  if(e.code==='KeyE'&&WALK.on){const r=canvas.getBoundingClientRect(); mzAdd(r.left+r.width/2,r.top+r.height/2);}   // en el paseo: punto en la mirilla
  else if(e.code==='KeyO'){MZ.ortho=!MZ.ortho; $('mzOrtho').checked=MZ.ortho;}
  else if(e.code==='Enter') mzFinish(); else if(e.code==='Backspace'||(e.code==='KeyZ'&&(e.ctrlKey||e.metaKey))){e.preventDefault(); mzUndo();}});
// ===================== ESTRUCTURA (predimensionado): muros de carga de termoarcilla, pilares de ladrillo, cargaderos de viguetas pretensadas, losa de hormigón y cubierta metálica =====================
// Sistema descrito por el cliente: fachada de termoarcilla de 50 cm y muros al patio de 25 cm, los dos de carga; tres pilares de ladrillo perforado de pie y medio junto a la medianera noroeste, con un cargadero continuo; panel sándwich de poliuretano de 150 mm
// transversal a la vivienda, del cargadero al muro de división y de este a un IPE 180 anclado a la medianera sureste cada metro; muro de división sobre solera de 20 cm; pórticos IPE 180; sin pilares ni zapatas intermedias, ni vigas paralelas a la fachada.
const STKEY='rc24-estructura'; let STS={sig:200}; try{const e=JSON.parse(localStorage.getItem(STKEY)||'null'); if(e) STS={...STS,...e};}catch(e){}
const SITE={alt:450,sk:0.30,zonaV:'A',qb:0.42,ce:1.6,cpcs:1.2,ab:0.05,K:1.1};   // Cabeza del Buey: altitud aproximada, nieve y viento del DB SE-AE (a contrastar con sus anejos), sismicidad baja
const ST_FYD=500/1.15, ST_FCD=25/1.5, ST_GH=25, SA={fy:275,g0:1.05,E:210000}; SA.fd=SA.fy/SA.g0;
const IPE=[['IPE 160',160,82,20.1,15.8,869,124,9.7],['IPE 180',180,91,23.9,18.8,1317,166,11.3],['IPE 200',200,100,28.5,22.4,1943,221,14.0],['IPE 220',220,110,33.4,26.2,2772,285,15.9],['IPE 240',240,120,39.1,30.7,3892,367,19.1],['IPE 270',270,135,45.9,36.1,5790,484,22.1],['IPE 300',300,150,53.8,42.2,8356,628,25.7],['IPE 330',330,160,62.6,49.1,11770,804,30.8],['IPE 360',360,170,72.7,57.1,16270,1019,35.1],['IPE 400',400,180,84.5,66.3,23130,1307,42.7]];   // h, b (mm), A (cm²), kg/m, Iy (cm⁴), Wpl (cm³), Av (cm²)
const SHS=[['SHS 60 × 60 × 4',60,8.79,6.90,2.27],['SHS 70 × 70 × 4',70,10.4,8.15,2.68],['SHS 80 × 80 × 4',80,12.0,9.41,3.09],['SHS 90 × 90 × 4',90,13.6,10.7,3.50],['SHS 100 × 100 × 4',100,15.2,11.9,3.91],['SHS 100 × 100 × 5',100,18.7,14.7,3.86]];   // lado, A, kg/m, i
const ST_ACC={
 al:{t:'Altillo sobre la vivienda (losa maciza de 15 cm)',items:[['Losa de hormigón armado de 15 cm',3.75],['Falso techo e instalaciones',0.20]],q:[['Trasteros, A2',3.00]]},
 ac:{t:'Altillo sobre la cochera (la misma losa, vista)',items:[['Losa de hormigón armado de 15 cm',3.75],['Instalaciones vistas',0.05]],q:[['Trasteros, A2',3.00]]},
 tr:{t:'Cubierta del cuerpo trasero (panel sándwich de 80 mm sobre correas ZF, pendiente 20 %)',items:[['Panel sándwich de 80 mm',0.13],['Correas ZF',0.05],['Falso techo e instalaciones',0.20]],q:[['Uso G1, cubierta ligera (solo conservación)',0.40]]},
 cu:{t:'Cubierta principal (panel sándwich sobre correas ZF, cercha central y pórticos)',items:[['Panel sándwich de 50 mm',0.12],['Correas ZF',0.05],['Cercha, pórticos y arriostramiento',0.15],['Módulos fotovoltaicos',0.15]],q:[[`Uso G1, cubierta ligera (0,40), no concomitante con la nieve (${String(SITE.sk.toFixed(2)).replace('.',',')})`,0.40]]}};
{const co=CAL_PHYS.cub[+((CAL0.el||{}).cub||0)]||{}, it=ST_ACC.cu.items[0]; it[1]=PHYS.cw; it[0]=['Panel sándwich imitación teja de 50 mm','Panel sándwich imitación teja de 80 mm','Panel sándwich grecado de 50 mm','Teja cerámica sobre tablero y placa ondulada'][+((CAL0.el||{}).cub||0)]||it[0]; void co;}
for(const k in ST_ACC){ST_ACC[k].G=ST_ACC[k].items.reduce((s,i)=>s+i[1],0); ST_ACC[k].Q=ST_ACC[k].q.reduce((s,i)=>s+i[1],0);}
const ST_PX=[3.50,6.50,9.50], ST_PA=0.365, ST_ZC=0.30+ST_PA, ST_YC=3.25, ST_YP=TR.yT(6.50-0.1825)-0.06-TR.hp;   // pilares: eje a 3, 6 y 9 m de la cara interior de la fachada; pie y medio (36,5 cm); cargadero de 3,25 a 3,50 m; el central sube hasta la cumbrera del pórtico noroeste
const ST_BI={x0:0.50,x1:12.50,z:8.55,P:IPE[1]};   // IPE bajo la losa, junto a la medianera sureste
const ST_VG={F:114,b:0.11};   // vigueta pretensada tipo: fuerza última de los tendones (kN) y ancho (m)
// huecos con cargadero: [hueco, eje, posición, desde, hasta, ancho del muro, cota inferior, carga que recibe]
const ST_HU=[['Puerta de la cochera','x',0.25,2.30,5.31,0.50,2.60,'fa'],['Entrada a la vivienda','x',0.25,5.80,7.42,0.50,2.60,'fa'],['Ventana del recibidor','x',0.25,7.62,8.40,0.50,2.60,'fa'],['Ventana del dormitorio','x',12.625,1.37,2.56,0.25,2.14,'pt'],['Ventana del distribuidor','x',12.625,3.61,5.00,0.25,2.14,'pt'],['Paso comedor – cocina','x',12.625,5.36,8.35,0.25,2.80,'pt'],
 ['Puerta de la cocina','z',5.235,12.78,13.65,0.25,2.14,'tr'],['Ventana de la cocina','z',5.235,13.91,15.11,0.25,2.14,'tr'],['Puerta del baño 2','z',5.235,16.20,17.07,0.25,2.14,'tr'],['Ventana del baño 2','z',5.235,17.14,17.73,0.25,2.14,'tr'],['Ventana de la lavandería','z',5.235,18.01,18.63,0.25,2.14,'tr'],['Puerta de la lavandería','z',5.235,18.82,19.72,0.25,2.14,'tr'],
 ['Puerta cochera – recibidor','z',5.49,1.38,2.25,0.22,2.10,'dv'],['Paso distribuidor – comedor y baño 1','z',5.49,8.80,12.50,0.22,2.80,'dv']];
const chiC=(l,al=0.49)=>{const f=0.5*(1+al*(l-0.2)+l*l); return l<=0.2?1:Math.min(1,1/(f+Math.sqrt(f*f-l*l)));};
const KG=0.00981;
// losa maciza de 15 cm, continua en dos vanos desiguales: cargadero noroeste, muro de división e IPE de la medianera sureste
const ST_LO={h:0.15,d:0.12,As:5.24,arm:'Ø10 cada 15 cm',a:30};
function stSlab(L1,L2,k){const A=ST_ACC[k], g=A.G, q=A.Q, {h,d,As}=ST_LO, qd=1.35*g+1.5*q, m1=L1**3/8/(L1+L2), m2=L2**3/8/(L1+L2), m=m1+m2, MB=qd*m, RA=qd*L1/2-(qd*m1+1.35*g*m2)/L1, M1=RA*RA/2/qd, VB=qd*(L1/2+m/L1), z=As*1e-4*ST_FYD*1000/(ST_FCD*1000), MRd=As*1e-4*ST_FYD*1000*(d-z/2), VRd=0.035*2**1.5*5*d*1000;
  const p=g+0.3*q, mb=p*m1+g*m2, Ec=10e6, n=20, a=As*1e-4, x=-n*a+Math.sqrt((n*a)**2+2*n*a*d), Icr=x**3/3+n*a*(d-x)**2, I0=h**3/12, Mcr=2600*(1.6-h)*h*h/6, ra=(g+q)*L1/2-((g+q)*m1+g*m2)/L1, Mm=ra*ra/2/(g+q), zt=Math.max(0,1-0.5*(Mcr/Mm)**2), fl=(5*p*L1**4/384-mb*L1*L1/16)/Ec*1000, dd=zt*fl/Icr+(1-zt)*fl/I0, lim=L1*4;
  const o={k,L1,L2,m1,m2,qd,MB,M1,VB,MRd,VRd,d:dd,lim,VBl0:L1/2+m/L1,VBr0:L2/2+m/L2,kA:L1/2-m/L1,kAq:L1/2-m1/L1,kB:L1/2+L2/2+m/L1+m/L2}; o.ok=MB<=MRd&&M1<=MRd&&VB<=VRd&&dd<=lim; return o;}
// muro de división cochera – vivienda: compresión con excentricidad, esbeltez, machón de la puerta, impacto de vehículo y prolongación por el baño 1
const phiF=(e,t,la)=>{const A=Math.max(0,1-2*e/t); if(!la) return A; const u=Math.max(0,la-2)/Math.max(1,23-37*e/t); return A*Math.exp(-u*u/2);};   // coeficiente reductor en cabeza o pie (sin λ) y en el centro del muro
function stWall(K,A,beam){const t=0.22, h=HF, fd=2000, gk=15, la=h/t, g=A.G, q=A.Q, pp=t*h*gk, ea=0.02, arm=t/3, W={t,h,la,fd,pp};
  const Gt=g*K.kB, Qt=q*K.kB, N=(y)=>1.35*(Gt+t*y*gk)+1.5*Qt; Object.assign(W,{Gt,Qt,Nk:Gt+Qt+pp,N0:N(0),Nm:N(h/2),N1:N(h)});
  const dg=(K.VBl0-K.VBr0)*g, m1l=K.m1/K.L1, m1r=K.m1/K.L2, Nq=(K.L1/2+m1l+m1r)*q, dq=(K.L1/2+m1l-m1r)*q; W.Nu=1.35*Gt+1.5*Nq; W.e0=(1.35*dg+1.5*dq)*arm/W.Nu+ea; W.em=Math.max(0.05*t,(W.e0-ea)*W.Nu/(W.Nu+1.35*pp/2)/2+ea); W.em+=0.002*la*Math.sqrt(t*W.em);   // carga solo en el vano grande: la mayor excentricidad
  W.f0=phiF(W.e0,t,0); W.fm=phiF(W.em,t,la); W.R0=W.f0*t*fd; W.Rm=W.fm*t*fd; W.ok0=W.N0<=W.R0; W.okm=W.Nm<=W.Rm; W.okl=la<=27; W.fp=phiF(Math.max(0.05*t,ea),t,0); W.Rp=W.fp*t*fd; W.okp=W.N1<=W.Rp;
  {const b=0.88, vd=0.87, tr=b+vd/2; W.mN=(1.35*(Gt+(h-2.10)*t*gk)+1.5*Qt)*tr+1.35*b*t*2.10*gk; const a=b*t-0.552*0.10; W.mR=W.fm*a*fd*Math.min(1,0.7+3*a); W.okj=W.mN<=W.mR;}
  {const P=25, a=0.60, b=1.5+2*a; W.iM=P*a*(h-a)/h/b; W.iR=(100/1.8+(Gt+(h-a)*t*gk)/t)*t*t/6; W.oki=W.iM<=W.iR;}   // 25 kN perpendiculares a la marcha, a 0,60 m del suelo; tracción de la fábrica fxk = 0,10 N/mm²
  W.vb=beam(12.50-8.80+0.20,Gt,Qt,IPE[5]); W.ok=W.ok0&&W.okm&&W.okl&&W.okp&&W.okj; return W;}
function stPanel(t,L,k,D=0.15,lim=200){   // panel sándwich biapoyado: arrugado de la chapa comprimida y flecha con deformación por cortante del núcleo
  const A=ST_ACC[k], e=D-0.0005, EI=210e6*0.0005*e*e/2, GA=3000*e, W=0.0005*e, s=q=>q*L*L/8/W/1000, f=q=>(5*q*L**4/(384*EI)+q*L*L/(8*GA))*1000, fd=88, qd=1.35*A.G+1.5*A.Q, qs=A.G+A.Q, li=L*1000/lim, r={t,L,k,D,qd,sg:s(qd),fd,d:f(qs),lim:li};
  r.Qa=Math.max(0,Math.min((fd/s(1)-1.35*A.G)/1.5,li/f(1)-A.G)); r.ok=r.sg<=fd&&r.d<=li; return r;}
function stLintel(t,L,b,h,g,q,PL=[]){   // cargadero biapoyado de viguetas pretensadas con relleno de hormigón
  const pp=b*h*24, Le=L+0.20, qd=1.35*(g+pp)+1.5*q; let M=qd*Le*Le/8, V=qd*Le/2; for(const [x,Pd] of PL){const a=Math.min(Le-0.05,x+0.10); M+=Pd*a*(Le-a)/Le; V+=Pd*Math.max(a,Le-a)/Le;} const d=h-0.05, m1=ST_VG.F*0.9*d, nx=Math.max(1,Math.floor(b/ST_VG.b)), n=Math.min(nx,Math.max(b>0.3?2:b>0.2?2:1,Math.ceil(M/m1))), MRd=n*m1, VRd=0.12*Math.min(2,1+Math.sqrt(200/(d*1000)))*Math.pow(100*0.01*25,1/3)*b*d*1000+n*6; return {t,L,b,bw:b,h,n,qd,M,V,MRd,VRd,ok:M<=MRd&&V<=VRd};}
function stCalc(){const sig=Math.max(50,+STS.sig||200);
  // cerchas
  const A=ST_ACC.cu, sT=(PRZ[1]-PRZ[0])/2, LT=TR.xb-TR.xa, qdT=(1.35*A.G+1.5*A.Q)*sT, dep=x=>TR.yT(x)-TR.dy-TR.yb; let Nc=0, xN=0; for(let x=0.8;x<LT-0.8;x+=0.1){const M=qdT*x*(LT-x)/2, n=M/Math.max(0.05,dep(TR.xa+x)); if(n>Nc){Nc=n; xN=x;}}
  let T=null; for(const s of SHS){const lam=100/s[4]/86.8, NbRd=chiC(lam,0.21)*s[2]*100*SA.fd/1000, h=dep(TR.xr), I=s[2]*h*h*1e4/2, w=(A.G+A.Q)*sT, d=1.2*5*w*Math.pow(LT*1000,4)/(384*SA.E*I*1e4); T={s,lam,NbRd,Nc,xN,h,d,lim:LT*1000/300,qd:qdT,sep:sT,L:LT,M:qdT*LT*LT/8,n:1,Rg:A.G*sT*LT/2,Rq:A.Q*sT*LT/2,ok:Nc<=NbRd&&d<=LT*1000/300}; if(T.ok) break;}
  // diagonales y montantes: equilibrio de nudos del cordón inferior y cortante de cada panel
  {let Dt=0,Vc=0; const nx=TR.xs, Nb=x=>{const u=x-TR.xa; return u<=0||u>=LT?0:qdT*u*(LT-u)/2/Math.max(0.05,dep(x));}; for(let i=0;i<nx.length-1;i++){const a=nx[i], b=nx[i+1], up=i<6, h=dep(up?a:b), l=Math.hypot(b-a,h), F=Math.abs(Nb(b)-Nb(a))*l/(b-a); Dt=Math.max(Dt,F); if(i) Vc=Math.max(Vc,Math.abs(Nb(b)-Nb(a))*h/(b-a));}
   for(const [n,a,Ar,ir,kg] of [['SHS 50 × 50 × 3',50,5.41,1.90,4.25],['SHS 50 × 50 × 4',50,6.95,1.86,5.45],['SHS 60 × 60 × 4',60,8.79,2.27,6.90],['SHS 70 × 70 × 4',70,10.4,2.68,8.15],['SHS 80 × 80 × 5',80,14.7,3.05,11.5]]){const lam=dep(TR.xr)*100/ir/86.8, Nt=Ar*100*SA.fd/1000, Nc2=chiC(lam,0.21)*Nt; T.dg={n,kg,Dt,Vc,Nt,Nc:Nc2,ok:Dt<=Nt&&Vc<=Nc2}; if(T.dg.ok) break;} T.ok=T.ok&&T.dg.ok;}
  // pórticos de medianera: dos IPE 180 a dos aguas, apoyados en los muros de fachada y posterior; en la cumbrera, el noroeste descansa en el pilar central y el sureste se sujeta a la medianera; cada faldón trabaja como viga biapoyada
  const twP=sT/2+PRZ[0]-0.05, Lp=(TR.xb-TR.xa)/2+0.12, P18=IPE[1], beam=(L,g,q,X=P18)=>{const pp=X[4]*0.0098, qd=1.35*(g+pp)+1.5*q, M=qd*L*L/8, V=qd*L/2, dd=5*(g+pp+q)*Math.pow(L*1000,4)/(384*SA.E*X[5]*1e4), MRd=X[6]*SA.fd/1000, VRd=X[7]*100*SA.fd/Math.sqrt(3)/1000; return {P:X,L,g:g+pp,q,qd,M,V,MRd,VRd,d:dd,lim:L*1000/300,ok:M<=MRd&&V<=VRd&&dd<=L*1000/300};};
  const PT=beam(Lp,A.G*twP,A.Q*twP); PT.tw=twP; PT.f=RR-RE;
  // correas ZF conformadas en frío S235, biapoyadas entre la cercha y los pórticos
  const zf=(Lz,spc,g0,q0,gw,num)=>{let Z=null; const g=g0*spc, q=q0*spc, qd=1.35*g+1.5*q, wu=Math.max(0,(1.5*SITE.qb*SITE.ce*1.0-0.8*gw)*spc), M=Math.max(qd*Lz*Lz/8,1.35*g*Lz*Lz/8+1.5*1.0*Lz/4), Mu=wu*Lz*Lz/8;
   for(const [h,b,c,t] of [[120,50,18,2],[140,50,18,2],[160,60,20,2],[160,60,20,2.5],[180,60,20,2.5],[200,60,20,2.5]]){const hm=h-t, bm=b-t, I=(t*hm**3/12+2*bm*t*(hm/2)**2+2*(c*c*c*t/12+c*t*(hm/2-c/2)**2))/1e4, Wz=0.9*I/(h/20), kg=t*(hm+2*bm+2*c)*0.00785, MRd=Wz*224/1000, d=5*(g+q)*Math.pow(Lz*1000,4)/(384*SA.E*I*1e4); Z={n:`ZF ${h} × ${t.toFixed(1).replace(".",",")}`,h,b,t,I,kg,MRd,M,Mu,MuRd:0.6*MRd,d,lim:Lz*1000/200,L:Lz,s:spc,num,R:qd*Lz/2,Rg:g*Lz/2,Rq:q*Lz/2,ok:M<=MRd&&Mu<=0.6*MRd&&d<=Lz*1000/200}; if(Z.ok) break;} return Z;};
  const Z=zf(sT,COR.length>2?Math.hypot(COR[1]-COR[0],TR.yT(COR[1])-TR.yT(COR[0])):1,A.items[0][1]+A.items[1][1]+A.items[3][1],A.Q,A.items[0][1]+A.items[1][1],COR.length);
  // correas ZF del cuerpo trasero: vano de la cocina y vano mayor de baño 2 y lavandería, junto al patio
  const At=ST_ACC.tr, sW=(CORW[1]-CORW[0])*Math.hypot(1,WS), LW1=CWX-12.625, LW2=XBI(CORW[0])+0.15-CWX, ZW=zf(Math.max(LW1,LW2),sW,At.G,At.Q,At.items[0][1]+At.items[1][1],CORW.length); ZW.L1=LW1; ZW.L2=LW2; const LWm=CORW.reduce((s,z)=>s+XBI(z)+0.15-CWX,0)/CORW.length; ZW.len=CORW.reduce((s,z)=>s+XBI(z)+0.18-12.54,0);
  // zancas de la escalera: pletina quebrada, inclinada y después horizontal hasta el cargadero de la medianera noroeste, biapoyada entre el arranque y el cargadero
  const ES={L:STQ.z1-ST_ZC,Lh:STQ.z0-ST_ZC,n:'2 pletinas 220 × 15'}; {const b=(STQ.x1-STQ.x0)/2, g=1.0*b+0.26, q=3.0*b, qd=1.35*g+1.5*q, I=1.5*22**3/12; ES.M=qd*ES.L**2/8; ES.R=qd*ES.L/2; ES.MRd=1.5*22*22/6*SA.fd/1000; ES.d=5*(g+q)*Math.pow(ES.L*1000,4)/(384*SA.E*I*1e4); ES.lim=ES.L*1000/300; ES.ok=ES.M<=ES.MRd&&ES.d<=ES.lim;}

  T.wup=1.5*SITE.qb*SITE.ce*1.0-0.8*(A.G-0.15); T.up=T.wup>0?T.wup*sT*LT/2:0;   // succión del viento en la cubierta ligera
  const RdT=1.35*T.Rg+1.5*T.Rq;
  // panel del altillo: luces entre ejes de apoyo
  const L1=5.43-(ST_ZC-0.05), L2=ST_BI.z-5.55, SL=[{t:'Losa sobre la cochera',L:L1,ok:true,fi:true},{t:'Losa sobre dormitorio y baño 1',L:L1,ok:true,fi:true},{t:'Losa sobre el salón',L:L2,ok:true,fi:true},stPanel('Cubierta del cuerpo trasero, entre correas ZF',sW,'tr',0.08)];
  const P3=[stSlab(L1,L2,'ac'),stSlab(L1,L2,'al')];
  const Aa=ST_ACC.al, K3=P3[1], gN=Aa.G*Math.max(K3.kA,L1/2), qN=Aa.Q*Math.max(K3.kAq,L1/2), gS=Aa.G*L2/2, qS=Aa.Q*L2/2, gD=Aa.G*K3.kB, qD=Aa.Q*K3.kB;   // el muro de división recibe más con la continuidad; en el cargadero y en el IPE no se cuenta la reducción, porque en el hueco de la escalera el panel no es continuo
  // cargadero continuo sobre los pilares (vanos de 3 m comprobados como biapoyados) y cargaderos de huecos
  const CG=[], NV=[0.50,...ST_PX,12.50]; for(let i=0;i<4;i++){const a=NV[i], b=NV[i+1], L=b-a-ST_PA*(i===0||i===3?0.5:1); const PL=STX.filter(x=>x>a&&x<b).map(x=>[x-a-ST_PA/2,ES.R]); CG.push({...stLintel(`Cargadero de la medianera noroeste, vano ${i+1}`+(PL.length?' (recibe las zancas)':''),L,ST_PA,0.25,gN,qN,PL),nw:true,x0:a,x1:b});}
  const wl={fa:5.5,pt:2.75,tr:2.75,dv:4.0}, gT=ST_ACC.tr.G*0.30, qT=ST_ACC.tr.Q*0.30, gK=At.G*LW1/2, qK=At.Q*LW1/2, gM=At.G*(LW1+LWm)/2, qM=At.Q*(LW1+LWm)/2;
  for(const [t,ax,c,a,b,w,y,k] of ST_HU){const h=b-a>2.5?0.30:0.20, up=k==='fa'?5.36-y-h:k==='pt'?RE-y-h:k==='tr'?3.5-y-h:Math.max(0,3.5-y-h), ck=t==='Paso comedor – cocina', g=wl[k]*up+(k==='tr'?gT:k==='dv'?gD:ck?gK:0), q=k==='tr'?qT:k==='dv'?qD:ck?qK:0, PL=k!=='tr'&&k!=='dv'?TRZ.filter(z=>z>a&&z<b).map(z=>[z-a,RdT]):[]; CG.push({...stLintel(t+(PL.length?' (recibe la cercha)':ck?' (recibe las correas del cuerpo trasero)':''),b-a,w,h,g,q,PL),ax,c,a,b,w,y}); if(t.startsWith('Paso distribuidor')){const c0=CG[CG.length-1], i=beam(12.50-8.80+0.20,gD,qD,IPE[5]); Object.assign(c0,{t:t+' (perfil)',ip:IPE[5][0],n:0,bw:0.135,w:0.135,h:0.27,y:3.23,qd:i.qd,M:i.M,V:i.V,MRd:i.MRd,VRd:i.VRd,ok:i.ok});}}
  // pilares de ladrillo perforado de pie y medio
  const P=ST_PX.map((x,i)=>{const H=i===1?ST_YP:ST_YC, pp=ST_PA*ST_PA*H*15, G=(gN+ST_PA*0.25*24)*3+pp+(i===1||i===2?ES.R/1.45:0)+(i===1?PT.g*Lp:0), Q=qN*3+(i===1?PT.q*Lp:0), Nd=1.35*G+1.5*Q, sl=ST_YC/ST_PA, fi=Math.max(0.4,1-2*0.05-0.0011*sl*sl), NRd=fi*ST_PA*ST_PA*2000; return {id:'P'+(i+1),x,z:0.30+ST_PA/2,a:ST_PA,g:i===1?'main':'low',H,G,Q,Nk:G+Q,Nd,sl,fi,NRd,u:Nd/NRd,ok:Nd<=NRd&&sl<=27};});
  // IPE bajo el panel, anclado a la medianera sureste cada metro
  const BI=beam(1.0,gS,qS); BI.R=BI.qd*1.0; BI.Rr=30; BI.ok=BI.ok&&BI.R<=BI.Rr;   // dos anclajes químicos M16 por punto
  // pilastra de ladrillo de 25 × 25 cm junto a la medianera sureste: apoyo del cargadero de paso a la cocina
  {const c=CG.find(c=>c.t.startsWith('Paso comedor')), a=0.25, H=2.80, pp=a*a*H*15, G=c.V/1.40*0.8+pp, Q=c.V/1.40*0.2, Nd=1.35*G+1.5*Q, sl=H/a, fi=Math.max(0.4,1-2*0.05-0.0011*sl*sl), NRd=fi*a*a*2000; P.push({id:'P4',x:12.625,z:PS-a/2,a,g:'low',H,G,Q,Nk:G+Q,Nd,sl,fi,NRd,u:Nd/NRd,ok:Nd<=NRd&&sl<=27});}
  // muros de carga: compresión en la base por metro
  const mu=(t,th,h,mat,fd,g,q)=>{const pp=th*h*(mat==='Termoarcilla'?11:mat==='Panal'?12:15), Nd=1.35*(pp+g)+1.5*q, sl=h/th, fi=Math.max(0.35,1-2*0.10-0.0011*Math.min(27,Math.min(h,3.5)/th)**2), NRd=fi*th*fd*1000; return {t,th,h,mat,Nk:pp+g+q,Nd,NRd,u:Nd/NRd,ok:Nd<=NRd&&Math.min(h,3.5)/th<=27,sl};};
  const MU=[mu('Fachada a C/ Cerrillo',0.50,5.36,'Termoarcilla',1.2,T.Rg/2,T.Rq/2),mu('Muro posterior de la vivienda, al patio',0.25,RE,'Termoarcilla',1.2,T.Rg/2,T.Rq/2),mu('Muro del cuerpo trasero, al patio',0.25,3.5,'Termoarcilla',1.2,gT,qT),mu('Muro de división cochera – vivienda',0.22,3.5,'Ladrillo perforado',2.0,gD,qD),mu('Muro cocina – baño 2',0.21,WY(7),'Ladrillo perforado',2.0,gM,qM),mu('Muro trasero medianero, bajo las correas',0.30,WY(7),'Ladrillo perforado',2.0,At.G*LWm/2,At.Q*LWm/2)];
  // machones de la fachada en la planta baja: peso del muro que descargan los huecos contiguos y reacción de la cubierta que les llega
  {const gF=0.50*11, m=(t,b,tr,G,Q)=>{const Nk=gF*5.36*tr+G+Q, Nd=1.35*(gF*5.36*tr+G)+1.5*Q, A=b*0.50, fi=MU[0].NRd/(0.50*1200), NRd=fi*A*1200*Math.min(1,0.7+3*A); MU.push({t,th:0.50,h:2.60,mat:'Termoarcilla',Nk:Nk/b,Nd:Nd/b,NRd:NRd/b,u:Nd/NRd,ok:Nd<=NRd,sl:2.60/0.50});};
   m('Fachada: machón entre cochera y entrada (49 cm)',0.49,0.49+3.01/2+1.62/2,T.Rg*0.75,T.Rq*0.75); m('Fachada: machón entre entrada y ventana (20 cm)',0.20,0.20+1.62/2+0.78/2,0,0); m('Fachada: machón entre ventana y medianera (20 cm)',0.20,0.20+0.78/2,PT.g*Lp/2,PT.q*Lp/2);}
  // muro de división sobre la solera de 20 cm: reparto a 45° por el canto de la losa
  const md=MU[3], SO={h:0.20,q:md.Nk,b:0.22+2*0.20,sig:0}; SO.sig=SO.q/SO.b+SO.h*25; const cs=(SO.b-0.22)/2, Mds=1.45*SO.q/SO.b*cs*cs/2; SO.M=Mds; SO.MRd=0.9*0.14*(1.88)*ST_FYD/10*1; SO.ok=SO.sig<=sig&&SO.M<=SO.MRd;   // mallazo 15 × 15 Ø6 inferior: 1,88 cm²/m
  // zapatas corridas bajo los muros
  const RUN=[], run=(t,x0,z0,x1,z1,th,h,qk,b0,med)=>{const L=Math.hypot(x1-x0,z1-z0), b=Math.max(b0,Math.ceil((med?1.5:1.1)*qk/sig/0.05)*0.05), e=med?Math.max(0,(b-th)/2-(med>1?0.12:0)):0; RUN.push({t,x0,z0,x1,z1,th,h,L,qk,b,hz:0.40,med,sig:(qk+b*0.4*ST_GH)/b*(1+6*Math.min(b/6,e)/b),arm:'4Ø12 longitudinales · Ø12 c/25 transversal'}); const r=RUN[RUN.length-1]; r.ok=r.sig<=sig*1.25;};
  run('Fachada a C/ Cerrillo',0.35,PN,0.35,PS,0.50,5.36,MU[0].Nk+T.Rg/4,0.70); run('Pilares P1 a P3, junto a la medianera noroeste',0.70,0.70,12.45,0.70,ST_PA,ST_YP,Math.max(...P.slice(0,3).map(p=>p.Nk))/1.165,0.80); {const r=RUN[1], e=(r.b-ST_PA)/2; r.sig=r.qk/r.b+r.hz*ST_GH; r.T=1.45*r.qk*e/0.60; r.TR=1.88*ST_FYD/10; r.arm='4Ø12 longitudinales · Ø12 c/25 transversal, anclado en la solera'; r.ok=r.sig<=sig&&r.T<=r.TR&&e/0.60<=0.5;}   // la solera centra la carga: par entre el tirante de la solera y el rozamiento de la base, con 0,60 m de brazo
  run('Muro posterior de la vivienda',12.625,0.90,12.625,PS,0.25,RE,MU[1].Nk,0.60);
  run('Muro del cuerpo trasero al patio',12.925,5.235,XBI(5.235)-0.1,5.235,0.25,3.5,MU[2].Nk,0.50); run('Muro de fondo del patio',XBO(PN)-0.27,PN,XBO(5.0)-0.27,5.0,0.30,PMH,0.30*PMH*15,0.50,1); run('Muro de fondo de la lavandería',XBO(5.0)-0.27,5.0,XBO(PS)-0.27,PS,0.30,4.2,MU[5].Nk,0.50,1); run('Muro cocina – baño 2',CWX,5.50,CWX,PS,0.21,WY(7),MU[4].Nk,0.50);
  const vol={zap:0,cor:RUN.reduce((s,r)=>s+r.b*r.hz*r.L,0),cen:0,at:0}; vol.limp=RUN.reduce((s,r)=>s+r.b*r.L,0); const mCG={nw:12.0,hu:CG.filter(c=>!c.nw&&!c.ip).reduce((s,c)=>s+c.L+0.4,0)}; mCG.v5=CG.filter(c=>c.w===0.50).reduce((s,c)=>s+c.L+0.4,0); mCG.v2=mCG.hu-mCG.v5;
  const kg={vig:12*P18[4]+4.10*IPE[5][4],pil:0,cer:2.05*T.L*T.s[3]+(13*0.8+12*1.3)*T.dg.kg,por:2*P18[4]*2*Math.hypot((TR.xb-TR.xa)/2,PT.f),cor:Z.num*8.6*Z.kg+ZW.len*ZW.kg}; kg.tot=(kg.vig+kg.cer+kg.por+kg.cor)*1.08;
  const WA=stWall(K3,Aa,beam);
  const S={sig,P,B:[],SL,P3,WA,cen:[],AT:[],RUN,vol,kg,T,PT,Z,ZW,ES,CG,MU,SO,BI,mCG,RdT}; S.bad=[...(P3.every(p=>p.ok)?[]:['losa del altillo']),...(WA.ok?[]:['muro de división']),...(WA.oki?[]:['muro de división frente al impacto de un vehículo']),...SL.filter(s=>!s.fi&&!s.ok).map(s=>'panel: '+s.t),...CG.filter(c=>!c.ok).map(c=>c.t),...P.filter(p=>!p.ok).map(p=>'pilar '+p.id),...MU.filter(m=>!m.ok).map(m=>m.t),...RUN.filter(r=>!r.ok).map(r=>'zapata: '+r.t)]; if(!T.ok) S.bad.push('cercha'); if(!PT.ok) S.bad.push('pórticos'); if(!Z.ok||!ZW.ok) S.bad.push('correas'); if(!ES.ok) S.bad.push('zancas'); if(!SO.ok) S.bad.push('solera'); if(!BI.ok) S.bad.push('IPE bajo la losa'); S.ok=!S.bad.length; return S;}
let STR=null; try{STR=stCalc();}catch(e){console.warn('Estructura:',e);} window.__STR=()=>STR;
// ---------- modelo 3D de la estructura ----------
const stG=new THREE.Group(); stG.name='estructura'; stG.visible=false; root.add(stG); window.__stG=stG;
const ST_BRM=tri(tcv(512,(c,s)=>{c.fillStyle='#b9aea0'; c.fillRect(0,0,s,s); const h=s/8, w=s/2; for(let j=0;j<8;j++) for(let i=-1;i<3;i++){const v=(i*7+j*13)%5; c.fillStyle=['#a5583f','#b0634a','#9c5139','#ab5e46','#b56b50'][(v+5)%5]; c.fillRect(i*w+(j%2?w/2:0)+5,j*h+5,w-10,h-10);}}),1/0.5,{roughness:0.92,envMapIntensity:0.25},true), ST_CNM=mat('#a9abaa',{roughness:0.9}), ST_STM=mat('#4a5058',{metalness:0.55,roughness:0.45});
const ST_BRW=tri(tcv(512,(c,s)=>{c.fillStyle='#dcdad5'; c.fillRect(0,0,s,s); const h=s/8, w=s/2; for(let j=0;j<8;j++) for(let i=-1;i<3;i++){const v=242+((i*7+j*13)%5+5)%5*2; c.fillStyle=`rgb(${v},${v},${v-3})`; c.fillRect(i*w+(j%2?w/2:0)+5,j*h+5,w-10,h-10); c.fillStyle='rgba(120,116,108,.20)'; c.fillRect(i*w+(j%2?w/2:0)+5,j*h+h-8,w-10,3);}}),1/0.5,{roughness:0.85,envMapIntensity:0.25},true);   // ladrillo pintado de blanco
function stInteg(){if(stInteg.done||!STR) return; stInteg.done=true;   // pilares, cargadero e IPE, a la vista en la cochera y sobre el falso techo en la vivienda
  for(const p of STR.P){const h=p.a/2, n=p.z<4, z0=p.z-h, z1=p.z+h; block(G.ground,p.x-h,z0,p.x+h,z1,0,Math.min(p.H,ST_YC),p.x<8.57?ST_BRW:wallMat,'g',false); if(p.H>4){block(G.upper,p.x-h,z0,p.x+h,z1,FL1,ST_YP-0.02,ST_BRW,'u',false); const z=n?PRZ[0]:PRZ[1]; block(G.upper,p.x-h+0.03,z-0.07,p.x+h-0.03,z+0.07,ST_YP-0.02,ST_YP+0.03,ST_STM,'u',false);}}   // pilar central hasta el pórtico, con placa de apoyo
  block(G.ground,0.50,0.30,12.50,ST_ZC,ST_YC,3.495,ST_CNM,'g',false);
  const b=ST_BI, f=0.0455; for(const [y0,y1,w] of [[3.489,3.497,f],[3.32,3.328,f],[3.328,3.489,0.0027]]) block(G.ground,b.x0,b.z-w,b.x1,b.z+w,y0,y1,ST_STM,'g',false);}
function stBuild(){stInteg(); for(const c of [...stG.children]){stG.remove(c); c.geometry&&c.geometry.dispose();} if(!STR) return; const S=STR;
  const cM=mat('#9aa0a6',{roughness:0.85}), sM=mat('#3f6f9e',{roughness:0.5,metalness:0.45}), tM=mat('#b5561f',{roughness:0.5,metalness:0.35}), lM=mat('#6f7479',{roughness:0.8}), gl=(c,o)=>new THREE.MeshStandardMaterial({color:c,roughness:0.85,transparent:true,opacity:o,depthWrite:false}), wM=gl('#c9805f',0.42), vM=gl('#b9785c',0.55), dM=gl('#eef1f3',0.55), oM=gl('#b8bcc0',0.35), tr0=new Set([wM,vM,dM,oM]);
  const add=m=>{m.castShadow=!tr0.has(m.material); m.receiveShadow=true; m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry),edgeMat)); stG.add(m); return m;}, BX=(x0,x1,y0,y1,z0,z1,m)=>{const me=new THREE.Mesh(new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0),m); me.position.set((x0+x1)/2,HY+(y0+y1)/2,(z0+z1)/2); return add(me);};
  const seg=(a,b,y0,y1,w,m)=>{const L=Math.hypot(b.x-a.x,b.z-a.z), me=new THREE.Mesh(new THREE.BoxGeometry(L,y1-y0,w),m); me.position.set((a.x+b.x)/2,(y0+y1)/2,(a.z+b.z)/2); me.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x); return add(me);};
  for(const r of S.RUN) seg({x:r.x0,z:r.z0},{x:r.x1,z:r.z1},HY-0.80,HY-0.40,r.b,cM); BX(0.5,12.5,-0.22,-0.02,0.3,8.6,oM);
  // muros de carga, con los huecos abiertos
  const wl=(ax,c,a,b,w,y1,ops,m)=>{let s=a; const q=(u,v,y0,yy)=>v-u>0.01&&yy-y0>0.01&&(ax==='x'?BX(c-w/2,c+w/2,y0,yy,u,v,m):BX(u,v,y0,yy,c-w/2,c+w/2,m)); for(const [u,v,y0,yt] of ops){q(s,u,0,y1); q(u,v,0,y0); q(u,v,yt,y1); s=v;} q(s,b,0,y1);};
  wl('x',0.25,PN,PS,0.50,3.50,[[2.30,5.31,0,2.90],[5.80,7.42,0,2.80],[7.62,8.40,1.00,2.80]],wM); {let s=PN; for(const [a,b,y0,y1] of VALT){BX(0,0.5,3.50,5.36,s,a,wM); BX(0,0.5,3.50,y0,a,b,wM); BX(0,0.5,y1,5.36,a,b,wM); s=b;} BX(0,0.5,3.50,5.36,s,PS,wM);} wl('x',12.625,0.30,8.60,0.25,RE,[[1.37,2.56,1.00,2.34],[3.61,5.00,0.12,2.34],[5.36,8.60,0,2.80]],wM);
  wl('z',5.235,12.75,XBI(5.235),0.25,3.50,[[12.78,13.65,0,2.34],[13.91,15.11,1.10,2.34],[16.20,17.07,0,2.34],[17.14,17.73,1.10,2.34],[18.01,18.63,1.10,2.34],[18.82,19.72,0,2.34]],wM); wl('z',5.49,0.50,8.80,0.22,3.50,[[1.38,2.25,0,2.30]],vM); 
  for(const c of S.CG) if(!c.nw) c.ax==='x'?BX(c.c-c.w/2,c.c+c.w/2,c.y,c.y+c.h,c.a-0.2,c.b+(c.b>8.4?0.14:0.2),lM):BX(c.a-(c.ip?0.2:c.a<12.6&&c.a>10.5?0.1:c.a>12.7&&c.a<12.8?0.03:0.03),Math.min(c.b+0.2,XBI(5.2)),c.y,c.y+c.h,c.c-c.w/2,c.c+c.w/2,lM);
  for(const p of S.P){const h=p.a/2; BX(p.x-h,p.x+h,-0.42,Math.min(p.H,ST_YC),p.z-h,p.z+h,ST_BRM); if(p.H>4) BX(p.x-h,p.x+h,3.50,p.H,p.z-h,p.z+h,ST_BRM);} BX(0.5,12.5,ST_YC,3.50,0.30,ST_ZC,lM);
  {const b=ST_BI; BX(b.x0,b.x1,3.49,3.50,b.z-0.0455,b.z+0.0455,sM); BX(b.x0,b.x1,3.32,3.33,b.z-0.0455,b.z+0.0455,sM); BX(b.x0,b.x1,3.33,3.49,b.z-0.003,b.z+0.003,sM); for(let x=1;x<=12;x++) BX(x-0.07,x+0.07,3.33,3.49,b.z,8.60,sM);}
  {const sh=(pts,hole,D)=>{const s=new THREE.Shape(pts.map(([x,z])=>new THREE.Vector2(x,-z))); if(hole) s.holes.push(new THREE.Path(hole.map(([x,z])=>new THREE.Vector2(x,-z)))); const ge=new THREE.ExtrudeGeometry(s,{depth:D,bevelEnabled:false}); ge.rotateX(-Math.PI/2); const m=new THREE.Mesh(ge,dM); add(m); return m;};
   sh([[0.5,0.3],[12.5,0.3],[12.5,8.6],[0.5,8.6]],[[7.67,1.32],[7.67,4.35],[8.57,4.35],[8.57,1.32]],0.15).position.y=HY+3.50; for(const z of CORW) BX(12.54,XBI(z)+0.18,WY(z)-0.13,WY(z)-0.01,z-0.025,z+0.025,sM); BX(15.94,16.15,0,WY(5.4)-0.12,5.36,PS,wM); const r=sh([[12.75,5.01],[XBO(5.01),5.01],[XBO(PS),PS],[12.75,PS]],null,WT); r.rotation.x=0; const p=r.geometry.attributes.position; for(let i=0;i<p.count;i++) p.setY(i,p.getY(i)+WY(p.getZ(i))+HY); r.geometry.computeVertexNormals(); r.children[0].geometry.dispose(); r.children[0].geometry=new THREE.EdgesGeometry(r.geometry);}
  for(const x of STX){BX(x-0.015,x+0.015,3.278,3.498,ST_ZC,STQ.z0+0.13,sM); const L=Math.hypot(STQ.z1-STQ.z0,FL1-STQ.rise), m=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.22,L),sM); m.position.set(x,HY+FL1/2,(STQ.z0+STQ.z1)/2); m.rotation.x=Math.atan2(FL1-STQ.rise,STQ.z1-STQ.z0); add(m);}
  const tr=trussG.clone(true); tr.position.y=HY; tr.visible=true; tr.traverse(o=>{if(o.isMesh) o.material=tM;}); stG.add(tr);}
stBuild();
// ---------- planos en SVG ----------
const ST_BB=[-0.8,23.6,-0.9,9.6];
function stPlan(which,print=false){if(!STR) return ''; const S=STR, k=print?52:34, [bx0,bx1,bz0,bz1]=ST_BB, X=x=>((x-bx0)*k).toFixed(1), Z=z=>((z-bz0)*k).toFixed(1), W=((bx1-bx0)*k).toFixed(0), H=((bz1-bz0+0.9)*k).toFixed(0), f=k/34;
  const R=(x0,z0,x1,z1,fl,st,sw=1,da='')=>`<rect x="${X(x0)}" y="${Z(z0)}" width="${((x1-x0)*k).toFixed(1)}" height="${((z1-z0)*k).toFixed(1)}" fill="${fl}" stroke="${st}" stroke-width="${sw}"${da?` stroke-dasharray="${da}"`:''}/>`, PY_=(p,fl,st,sw=1)=>`<polygon points="${p.map(([x,z])=>X(x)+','+Z(z)).join(' ')}" fill="${fl}" stroke="${st}" stroke-width="${sw}"/>`;
  const T=(x,z,t,sz=9,c='#222',an='middle',w=600,rot=0)=>`<text x="${X(x)}" y="${Z(z)}" font-size="${(sz*f).toFixed(1)}" fill="${c}" text-anchor="${an}" font-weight="${w}"${rot?` transform="rotate(${rot} ${X(x)} ${Z(z)})"`:''}>${t}</text>`;
  const SG=(a,b,w,fl,st,sw=0.8,da='')=>{const L=Math.hypot(b.x-a.x,b.z-a.z), ux=(b.x-a.x)/L, uz=(b.z-a.z)/L, n=[-uz*w/2,ux*w/2]; return `<polygon points="${[[a.x+n[0],a.z+n[1]],[b.x+n[0],b.z+n[1]],[b.x-n[0],b.z-n[1]],[a.x-n[0],a.z-n[1]]].map(([x,z])=>X(x)+','+Z(z)).join(' ')}" fill="${fl}" stroke="${st}" stroke-width="${sw}"${da?` stroke-dasharray="${da}"`:''}/>`;};
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Helvetica,Arial,sans-serif" style="max-width:100%;height:auto;background:#fff"><rect width="${W}" height="${H}" fill="#fff"/>`;
  s+=PY_(PARCEL,'none','#999'); for(const w of MEAS.walls.filter(w=>w.x0!=null&&(which==='cu'?w.floor==='u':w.floor!=='u'))) s+=R(w.x0,w.z0,w.x1,w.z1,'#f0eeea','#c4c0b8',0.5); if(which!=='cu') for(const q of PRISMS) s+=PY_(q.p,'#f0eeea','#c4c0b8',0.5);
  const PIL=()=>S.P.map(p=>R(p.x-p.a/2,p.z-p.a/2,p.x+p.a/2,p.z+p.a/2,'#b0634a','#5e2c1c')).join(''), foot=t=>T(bx0+0.2,bz1+0.45,t,8,'#333','start',400);
  if(which==='cim'){s+=R(0.5,0.3,12.5,8.6,'rgba(170,176,182,.16)','#b9bec3',0.6,'2 3'); for(const r of S.RUN) s+=SG({x:r.x0,z:r.z0},{x:r.x1,z:r.z1},r.b,'rgba(120,126,133,.42)','#3f454b'); s+=R(0.5,5.38,8.8,5.60,'rgba(201,128,95,.55)','#7a3d22',0.9)+R(0.5,5.18,8.8,5.80,'none','#7a3d22',0.8,'4 3')+PIL();
    for(const p of S.P) s+=T(p.x-(p.z<4?0:0.42),p.z<4?p.z+0.62:p.z,p.id,9,'#7a3d22'); s+=T(4.6,4.98,'Muro de división de 22 cm sobre la solera, sin zapata',7.4,'#7a3d22','middle',700)+T(4.6,7.3,'Solera de hormigón HA-25 de 20 cm con mallazo',8,'#444','middle',600);
    const lb=(i,x,z,rot=0)=>T(x,z,`b = ${fmt(S.RUN[i].b,2)} · h = ${fmt(S.RUN[i].hz,2)}`,7,'#111','middle',600,rot); s+=lb(0,0.40,1.55,-90)+lb(1,5.0,0.66)+lb(2,12.68,2.6,-90)+lb(3,16.0,5.30)+lb(4,21.50,2.6,-65)+lb(5,19.55,6.9,-65)+lb(6,16.08,7.3,-90)+foot('Zapatas corridas de HA-25 bajo los muros propios y bajo los pilares P1 a P3 (m); la pilastra P4 apoya en la del muro posterior. Los muros medianeros son de los colindantes. Sin zapatas intermedias ni vigas de atado.');}
  else if(which==='al'){s+=R(0.5,0.3,12.5,8.6,'rgba(47,95,138,.05)','none')+PY_([[12.75,5.01],[XBO(5.01),5.01],[XBO(PS),PS],[12.75,PS]],'rgba(47,138,95,.08)','none');  s+=R(7.67,1.32,8.57,4.35,'#fff','#999',0.8,'3 3')+T(8.12,2.9,'Hueco',7,'#666','middle',400);
    const wf='rgba(201,128,95,.55)', ws='#7a3d22'; s+=R(0,PN,0.5,PS,wf,ws,0.8)+R(12.5,0.3,12.75,8.6,wf,ws,0.8)+R(12.75,5.11,XBI(5.235),5.36,wf,ws,0.8)+R(0.5,5.38,8.8,5.60,wf,ws,0.8)+R(8.8,5.38,10.54,5.50,'rgba(150,150,150,.25)','#999',0.6);
    s+=R(0.5,0.3,12.5,ST_ZC,'rgba(110,116,122,.45)','#3f454b',1)+PIL(); for(const p of S.P) s+=T(p.x-(p.z<4?0:0.40),p.z<4?p.z+0.42:p.z+0.05,p.id,8,'#7a3d22'); for(const c of S.CG) if(!c.nw) s+=c.ax==='x'?R(c.c-c.w/2,c.a,c.c+c.w/2,c.b,'rgba(80,86,92,.55)','#3f454b',0.8):R(c.a,c.c-c.w/2,c.b,c.c+c.w/2,'rgba(80,86,92,.55)','#3f454b',0.8);
    s+=SG({x:0.5,z:ST_BI.z},{x:12.5,z:ST_BI.z},0.091,'#cfe0ee','#2f5f8a',1.1); for(let x=1;x<=12;x++) s+=R(x-0.05,8.55,x+0.05,8.72,'#2f5f8a','#2f5f8a',0.6); for(const x of STX) s+=SG({x,z:ST_ZC},{x,z:STQ.z0},0.05,'#2f5f8a','#2f5f8a',0.8)+SG({x,z:STQ.z0},{x,z:STQ.z1},0.05,'none','#2f5f8a',0.8,'4 2');
    s+=T(0.62,0.21,'Cargadero de viguetas pretensadas, continuo',7.2,'#222','start',700)+T(3.1,8.38,`${ST_BI.P[0]} anclado a la medianera cada 1,00 m`,7.6,'#1f3f5c','middle',700);
    const ar=(x,z0,z1,t)=>`<line x1="${X(x)}" y1="${Z(z0)}" x2="${X(x)}" y2="${Z(z1)}" stroke="#2f5f8a" stroke-width="1.2"/><path d="M${X(x)} ${Z(z0)} l-3.5 8 l7 0 Z M${X(x)} ${Z(z1)} l-3.5 -8 l7 0 Z" fill="#2f5f8a"/>`+T(x-0.12,(z0+z1)/2,t,7.4,'#1f3f5c','middle',700,-90); s+=ar(5.6,0.72,5.32,`Losa de 15 cm · L ${fmt(S.SL[0].L,2)}`)+ar(5.6,5.66,8.46,`L ${fmt(S.SL[2].L,2)}`)+ar(11.6,0.72,5.32,`Losa de 15 cm · L ${fmt(S.SL[1].L,2)}`)+R(15.94,5.36,16.15,PS,wf,ws,0.8)+T(14.4,7.0,'Cubierta sobre correas ZF',7,'#2f6b4a','middle',600)+T(14.4,7.35,'(ver plano de cubierta)',6.4,'#2f6b4a','middle',400);
    s+=foot('Losa maciza de 15 cm armada en el ancho de la vivienda, continua sobre el muro de división y apoyada en el cargadero noroeste y en el IPE 180 de la medianera sureste. En gris, cargaderos de huecos.');}
  else {s+=R(0,PN,12.75,PS,'rgba(181,86,31,.05)','#b5561f',0.8)+`<line x1="${X(TR.xr)}" y1="${Z(PN)}" x2="${X(TR.xr)}" y2="${Z(PS)}" stroke="#b5561f" stroke-width="1.2" stroke-dasharray="8 3 2 3"/>`+T(TR.xr+0.1,0.95,'Cumbrera',7.5,'#b5561f','start');
    for(const x of COR) s+=`<line x1="${X(x)}" y1="${Z(0.30)}" x2="${X(x)}" y2="${Z(8.60)}" stroke="#c9a27a" stroke-width="0.8"/>`;
    TRZ.forEach(z=>{s+=SG({x:TR.xa-0.25,z},{x:TR.xb+0.12,z},0.10,'#e7b99b','#8a3b12')+T(3.0,z+0.3,`Cercha central · cordones ${S.T.s[0]}`,7.6,'#8a3b12','middle',700);});
    PRZ.forEach((z,i)=>{s+=SG({x:TR.xa-0.25,z},{x:TR.xb+0.12,z},S.PT.P[2]/1000,'#cfe0ee','#2f5f8a',1.1)+(i?R(TR.xr-0.10,z,TR.xr+0.10,8.75,'#2f5f8a','#2f5f8a',0.6)+T(TR.xr+0.2,z-0.16,'anclado a la medianera',6.4,'#1f3f5c','start',400):R(ST_PX[1]-ST_PA/2,0.30,ST_PX[1]+ST_PA/2,ST_ZC,'#b0634a','#5e2c1c')+T(ST_PX[1]+0.30,0.62,'P2',8,'#7a3d22','start'))+T(3.3,z+(i?-0.16:0.36),`Pórtico ${i?'sureste':'noroeste'} · 2 × ${S.PT.P[0]} a dos aguas`,7.6,'#1f3f5c','middle',700);}); s+=T(9.4,2.4,`Correas ${S.Z.n} cada ${fmt(S.Z.s,2)} m`,7.6,'#7a5a3a','middle',700);
    s+=PY_([[12.75,5.01],[XBO(5.01),5.01],[XBO(PS),PS],[12.75,PS]],'rgba(47,138,95,.08)','#2f8a5f',0.8)+`<path d="M${X(16)} ${Z(8.2)} L${X(16)} ${Z(5.7)} l-4 9 m4 -9 l4 9" fill="none" stroke="#2f6b4a" stroke-width="1.4"/>`+T(16.35,7.0,'20 %',9,'#2f6b4a','start',700)+T(16.35,7.85,'un agua, hacia el patio',7,'#2f6b4a','start',400)+T(14.3,6.25,`${CORW.length} correas ${S.ZW.n}`,7.4,'#7a5a3a','middle',700); s+=R(12.5,5.36,12.75,8.60,'rgba(80,86,92,.55)','#3f454b',0.8)+R(15.94,5.36,16.15,PS,'rgba(201,128,95,.55)','#7a3d22',0.8)+PY_([[XBI(5.36),5.36],[XBO(5.36),5.36],[XBO(PS),PS],[XBI(PS),PS]],'rgba(201,128,95,.55)','#7a3d22',0.8); for(const z of CORW) s+=SG({x:12.54,z},{x:XBI(z)+0.18,z},0.05,'#d9b88f','#8a6236',0.8);
    s+=foot(`Correas ${S.Z.n} cada ${fmt(S.Z.s,2)} m, con vanos de ${fmt(S.Z.L,2)} m entre la cercha central y los pórticos. Cumbrera del pórtico noroeste en el pilar P2; la del sureste, anclada a la medianera.`)+T(bx0+0.2,bz1+0.78,'Cuerpo trasero: correas sobre el cargadero comedor – cocina, el muro cocina – baño 2 y el muro trasero medianero.',8,'#333','start',400);}
  return s+'</svg>';}
// ---------- detalles ----------
const DSP={F:'Helvetica,Arial,sans-serif',ink:'#1f2328',con:'#e6e8ea',bar:'#2f5f8a',st:'#9db8d1'};
const dT=(x,y,t,sz=12,an='start',w=400,c=DSP.ink)=>`<text x="${x}" y="${y}" font-size="${sz}" text-anchor="${an}" font-weight="${w}" fill="${c}">${t}</text>`, dR=(x,y,w,h,f=DSP.con,s=DSP.ink,sw=1.2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width="${sw}"/>`, dL=(a,b,c,d,s=DSP.bar,w=2.4)=>`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}" stroke-width="${w}"/>`;
const dspWrap=(W,H,b)=>({w:W,h:H,svg:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${DSP.F}" style="max-width:100%;height:auto"><rect width="${W}" height="${H}" fill="#fff"/>${b}</svg>`});
function stTruss(){const k=92, x0=70, y0=330, X=x=>x0+(x-TR.xa)*k, Y=y=>y0-(y-TR.yb)*k, S=STR, xs=TR.xs, tp=x=>TR.yT(x)-TR.dy; let s=dT(40,40,'Cercha central · alzado',17,'start',700,'#1f3f5c');
  const L=(a,b,c,d,w=3,col='#8a3b12')=>dL(X(a).toFixed(1),Y(b).toFixed(1),X(c).toFixed(1),Y(d).toFixed(1),col,w); s+=L(TR.xa,TR.yb,TR.xb,TR.yb,5)+L(TR.xa,tp(TR.xa+0.001),TR.xr,tp(TR.xr),5)+L(TR.xr,tp(TR.xr),TR.xb,tp(TR.xb-0.001),5);
  xs.forEach((x,i)=>{if(i&&i<xs.length-1) s+=L(x,TR.yb,x,tp(x),2.2); if(i<6) s+=L(xs[i],tp(xs[i]),xs[i+1],TR.yb,2); else if(i<xs.length-1) s+=L(xs[i],TR.yb,xs[i+1],tp(xs[i+1]),2);});
  s+=dL(X(TR.xa),y0+46,X(TR.xb),y0+46,'#555',1)+dT((X(TR.xa)+X(TR.xb))/2,y0+41,'Luz '+fmt(S.T.L,2)+' m',12,'middle')+dL(X(TR.xr)+16,Y(TR.yb),X(TR.xr)+16,Y(tp(TR.xr)),'#555',1)+dT(X(TR.xr)+22,Y(TR.yb+0.55),'h '+fmt(S.T.h,2)+' m',12);
  s+=dT(70,y0+84,`Cordones ${S.T.s[0]} · montantes y diagonales ${S.T.dg.n} · acero S275JR · uniones soldadas`,13,'start',700)+dT(70,y0+106,`qd = ${fmt(S.T.qd,2)} kN/m · Nmáx cordón ${fmt(S.T.Nc,1)} kN a ${fmt(S.T.xN,1)} m del apoyo ≤ NbRd ${fmt(S.T.NbRd,1)} kN · flecha ${fmt(S.T.d,1)} mm ≤ L/300 = ${fmt(S.T.lim,0)} mm`,12)+dT(70,y0+126,`Altura libre bajo el cordón inferior: ${fmt(TR.yb-FL1-0.035,2)} m sobre el suelo del altillo`,12,'start',400,'#8a3b12'); return dspWrap(1250,500,s);}
function stDet(){const S=STR, br='#e3b49f', con='#d5d8da', pn='#f7f3df'; let s='';
  const pan=(x,y,w)=>dR(x,y,w,30,con,'#555',1)+dL(x+4,y+24,x+w-4,y+24)+dL(x+4,y+6,x+w-4,y+6);
  {const x=60,y=90; s+=dT(40,46,'A · Apoyo junto a la medianera noroeste',15,'start',700,'#1f3f5c')+dR(x,y-10,60,330,'#dfe2e4','#8a9096')+dT(x+4,y+340,'colindante',10,'start',400,'#666')+dR(x+60,y+80,73,240,br)+dR(x+60,y+30,73,50,con); for(let i=0;i<3;i++) s+=`<path d="M${x+66+i*22} ${y+76} h18 v-8 h-6 v-24 h-6 v24 h-6 Z" fill="#8f969c" stroke="#333" stroke-width="1"/>`; s+=pan(x+62,y,240)+dR(x+60,y+320,120,80,con)+dR(x+180,y+300,150,40,con)
    +dT(x+145,y+62,`Cargadero ${fmt(ST_PA*100,1)} × 25 cm: ${S.CG[1].n} viguetas pretensadas`,12)+dT(x+145,y+78,'y relleno de hormigón HA-25',12)+dT(x+145,y+160,'Pilar de ladrillo perforado de pie y medio',12)+dT(x+145,y+176,`(${fmt(ST_PA*100,1)} × ${fmt(ST_PA*100,1)} cm), 3 uds. cada 3,00 m`,12)+dT(x+145,y+192,'El central sube hasta el pórtico',12)+dT(x+60,y-22,'Losa HA-25 de 15 cm, REI 90',12)+dT(x+190,y+326,'Solera 20 cm',11)+dT(x,y+420,`Zapata corrida ${fmt(S.RUN[1].b,2)} × ${fmt(S.RUN[1].hz,2)} m`,12);}
  {const x=600,y=90; s+=dT(480,46,'B · Muro de división sobre la solera',15,'start',700,'#1f3f5c')+dR(x,y+30,44,270,br)+pan(x-110,y,264)+dR(x-120,y+300,284,40,con)+dL(x-112,y+332,x+156,y+332)+dR(x-120,y+340,284,22,'#efe9dc')+dL(x,y+300,x-40,y+340,'#999',1)+dL(x+44,y+300,x+84,y+340,'#999',1)
    +dT(x-120,y+384,'Solera HA-25 de 20 cm con mallazo inferior',12)+dT(x-120,y+401,`σ terreno ${fmt(S.SO.sig,0)} kN/m² en ${fmt(S.SO.b,2)} m de reparto`,12)+dT(x+56,y+150,'Cochera',11,'start',400,'#666')+dT(x-60,y+150,'Salón',11,'start',400,'#666')
    +dT(x-110,y-12,'Losa continua: Ø10 cada 15 cm arriba y abajo',12)+dT(x+58,y+52,'Muro de 22 cm',12);}
  {const x=1150,y=90; s+=dT(880,46,'C · Apoyo en la medianera sureste',15,'start',700,'#1f3f5c')+dR(x,y-10,60,330,'#dfe2e4','#8a9096')+dT(x-6,y+340,'muro colindante',10,'start',400,'#666')+pan(x-260,y,256)+dR(x-32,y+32,20,4,DSP.st)+dR(x-24,y+36,4,30,DSP.st)+dR(x-32,y+66,20,4,DSP.st)+dR(x-12,y+36,12,30,DSP.st)+dL(x-14,y+44,x+40,y+44,'#333',2.4)+dL(x-14,y+58,x+40,y+58,'#333',2.4)
    +dT(x-250,y+56,`${ST_BI.P[0]} S275JR`,12,'start',700)+dT(x-250,y+100,'Placa soldada y 2 anclajes químicos M16',12)+dT(x-250,y+117,'cada 1,00 m, con tamiz en fábrica perforada',12)+dT(x-250,y+134,`Reacción por anclaje: ${fmt(S.BI.R,1)} kN`,12);}
  return dspWrap(1300,540,s);}
// ---------- tablas y panel ----------
function stTables(S){const ok=b=>b?'✓':'✕';
  return {acc:Object.values(ST_ACC).map(A=>[A.t,A.items.map(i=>i[0]+' '+fmt(i[1],2)).join(' · '),fmt(A.G,2),A.q.map(i=>i[0]).join(''),fmt(A.Q,2)]),
   wa:(()=>{const w=S.WA, c=(a,b,u,o,d=1)=>`${fmt(a,d)} ${o?'≤':'>'} ${fmt(b,d)} ${u}`; return [
     ['Esbeltez, altura entre espesor','3,50 / 0,22 m',c(w.la,27,'',w.okl),ok(w.okl)],
     ['Cabeza, bajo la losa',`e = ${fmt(w.e0*1000,0)} mm · Φ = ${fmt(w.f0,2)}`,c(w.N0,w.R0,'kN/m',w.ok0),ok(w.ok0)],
     ['Centro del muro, con pandeo',`e = ${fmt(w.em*1000,0)} mm · Φ = ${fmt(w.fm,2)}`,c(w.Nm,w.Rm,'kN/m',w.okm),ok(w.okm)],
     ['Pie, sobre la solera',`Φ = ${fmt(w.fp,2)}`,c(w.N1,w.Rp,'kN/m',w.okp),ok(w.okp)],
     ['Machón de 88 cm entre la fachada y la puerta, descontado el nicho del cuadro eléctrico','recibe media puerta de 0,87 m',c(w.mN,w.mR,'kN',w.okj),ok(w.okj)],
     ['Terreno bajo la solera de 20 cm',`reparto en ${fmt(S.SO.b,2)} m`,c(S.SO.sig,S.sig,'kN/m²',S.SO.sig<=S.sig,0),ok(S.SO.ok)],
     ['Impacto de un coche (accidental)','25 kN a 0,60 m del suelo',c(w.iM,w.iR,'kN·m/m',w.oki,2),ok(w.oki)],
     [`Prolongación sobre baño 1 y distribuidor: ${w.vb.P[0]} de 3,70 m`,`flecha ${fmt(w.vb.d,1)} ≤ ${fmt(w.vb.lim,1)} mm`,c(w.vb.M,w.vb.MRd,'kN·m',w.vb.M<=w.vb.MRd),ok(w.vb.ok)]];})(),
   p3:(()=>{const r=S.P3[1], c=(a,b,u,d=1)=>`${fmt(a,d)} ${a<=b?'≤':'>'} ${fmt(b,d)} ${u}`; return [
     ['Momento en el vano de 4,81 m',`${ST_LO.arm}, abajo`,c(r.M1,r.MRd,'kN·m/m'),ok(r.M1<=r.MRd)],
     ['Momento sobre el muro de división',`${ST_LO.arm}, arriba, prolongado 1,60 m a cada lado`,c(r.MB,r.MRd,'kN·m/m'),ok(r.MB<=r.MRd)],
     ['Cortante junto al muro, sin cercos','canto útil de 12 cm',c(r.VB,r.VRd,'kN/m'),ok(r.VB<=r.VRd)],
     ['Flecha a largo plazo, L/250','sección fisurada y fluencia (φ = 2)',c(r.d,r.lim,'mm'),ok(r.d<=r.lim)],
     ['Fuego, REI 90 (DB SI, tabla C.4)','mínimo: 100 mm y eje a 25 mm',`150 mm y eje a ${ST_LO.a} mm`,'✓']];})(),
   sl:S.SL.filter(r=>!r.fi).map(r=>r.fi?[r.t,fmt(r.L,2),`${fmt(r.sv,2)} ${r.ok?'≤':'>'} ${fmt(r.ad,2)} (${fmt(r.ad/KG,0)} kg/m²)`,fmt(r.Lm,2),fmt(r.Qa,2),ok(r.ok)]:[r.t,fmt(r.L,2),`${fmt(ST_ACC[r.k].G+ST_ACC[r.k].Q,2)} ${r.ok?'≤':'>'} ${fmt(ST_ACC[r.k].G+r.Qa,2)} (cálculo)`,'—',fmt(r.Qa,2),ok(r.ok)]),
   cg:S.CG.map(c=>[c.t,fmt(c.L,2),`${fmt(c.bw,3)} × ${fmt(c.h,2)}`,c.ip||`${c.n} viguetas`,fmt(c.qd,1),`${fmt(c.M,1)} ${c.M<=c.MRd?'≤':'>'} ${fmt(c.MRd,0)}`,`${fmt(c.V,1)} ${c.V<=c.VRd?'≤':'>'} ${fmt(c.VRd,0)}`,ok(c.ok)]),
   ce:[['Cercha central · cordones',S.T.s[0],`${fmt(S.T.Nc,1)} ≤ ${fmt(S.T.NbRd,1)} kN`,`${fmt(S.T.d,1)} ≤ ${fmt(S.T.lim,0)} mm`,ok(S.T.ok)],['Cercha central · montantes y diagonales',S.T.dg.n,`tracción ${fmt(S.T.dg.Dt,1)} ≤ ${fmt(S.T.dg.Nt,1)} kN · compresión ${fmt(S.T.dg.Vc,1)} ≤ ${fmt(S.T.dg.Nc,1)} kN`,'—',ok(S.T.dg.ok)],[`Pórtico noroeste, apoyado en el pilar central P2, y sureste, anclado a la medianera en la cumbrera (faldón de ${fmt(S.PT.L,2)} m, ancho ${fmt(S.PT.tw,2)} m)`,'2 × '+S.PT.P[0],`${fmt(S.PT.M,1)} ≤ ${fmt(S.PT.MRd,1)} kN·m`,`${fmt(S.PT.d,1)} ≤ ${fmt(S.PT.lim,0)} mm`,ok(S.PT.ok)],[`IPE bajo la losa, anclado a la medianera sureste cada 1,00 m`,ST_BI.P[0],`${fmt(S.BI.M,1)} ≤ ${fmt(S.BI.MRd,1)} kN·m · ${fmt(S.BI.R,1)} ≤ ${fmt(S.BI.Rr,0)} kN por anclaje`,`${fmt(S.BI.d,1)} ≤ ${fmt(S.BI.lim,1)} mm`,ok(S.BI.ok)],[`Correas cada ${fmt(S.Z.s,2)} m, vano ${fmt(S.Z.L,2)} m (${S.Z.num} ud)`,S.Z.n,`${fmt(S.Z.M,2)} ≤ ${fmt(S.Z.MRd,2)} kN·m · succión ${fmt(S.Z.Mu,2)} ≤ ${fmt(S.Z.MuRd,2)} kN·m`,`${fmt(S.Z.d,1)} ≤ ${fmt(S.Z.lim,0)} mm`,ok(S.Z.ok)],[`Correas del cuerpo trasero cada ${fmt(S.ZW.s,2)} m, vanos de ${fmt(S.ZW.L1,2)} y hasta ${fmt(S.ZW.L2,2)} m (${S.ZW.num} ud)`,S.ZW.n,`${fmt(S.ZW.M,2)} ≤ ${fmt(S.ZW.MRd,2)} kN·m · succión ${fmt(S.ZW.Mu,2)} ≤ ${fmt(S.ZW.MuRd,2)} kN·m`,`${fmt(S.ZW.d,1)} ≤ ${fmt(S.ZW.lim,0)} mm`,ok(S.ZW.ok)],[`Zancas de la escalera, prolongadas ${fmt(S.ES.Lh,2)} m en horizontal hasta el cargadero noroeste (luz ${fmt(S.ES.L,2)} m)`,S.ES.n,`${fmt(S.ES.M,1)} ≤ ${fmt(S.ES.MRd,0)} kN·m · reacción ${fmt(S.ES.R,1)} kN por zanca`,`${fmt(S.ES.d,1)} ≤ ${fmt(S.ES.lim,0)} mm`,ok(S.ES.ok)],['Succión del viento',S.T.wup>0?`tracción neta ${fmt(S.T.wup,2)} kN/m² (${fmt(S.T.up,1)} kN por apoyo): anclar la cercha a los dados de los muros`:'sin levantamiento neto','—','—','✓']],
   pl:S.P.map(p=>[p.id,`${fmt(p.x,2)} · ${fmt(p.z,2)}`,`${fmt(p.a*100,1)} × ${fmt(p.a*100,1)} cm`,fmt(p.H,2),fmt(p.G,1),fmt(p.Q,1),fmt(p.Nd,1),fmt(p.NRd,0),fmt(p.u,2),ok(p.ok)]),
   mu:S.MU.map(m=>[m.t,m.mat,fmt(m.th*100,0)+' cm',fmt(m.h,2),fmt(m.Nk,1),fmt(m.Nd,1),fmt(m.NRd,0),fmt(m.u,2),ok(m.ok)]),
   so:[['Muro de división cochera – vivienda',fmt(S.SO.q,1),fmt(S.SO.b,2),`${fmt(S.SO.sig,0)} ≤ ${fmt(S.sig,0)}`,`${fmt(S.SO.M,2)} ≤ ${fmt(S.SO.MRd,1)}`,'HA-25 de 20 cm, mallazo 15 × 15 Ø6 inferior',ok(S.SO.ok)]],
   fi:[['Losa del altillo, sobre la vivienda','REI 90 (C.4: 100 mm, eje a 25 mm)','15 cm con el eje de la armadura a 30 mm','✓'],
     ['Muros con el salón, el dormitorio y el baño 1','EI 90','Ladrillo perforado de 22 cm enlucido','✓'],
     ['Puerta al recibidor','EI2 45-C5','Puerta cortafuegos chapada en madera, con cierre automático','✓'],
     ['Pilares y muros de la zona','R 90','Fábrica de ladrillo y termoarcilla','✓'],
     ['Cargadero y viguetas vistos en la cochera','R 90','Enfoscar o forrar con placa: falta el dato de recubrimiento de la vigueta','Pendiente'],
     ['Cercha, pórticos y correas del altillo','a justificar como cubierta ligera','Acero sin proteger','Pendiente'],
     ['Cara interior de la cubierta','B-s1,d0','Panel de poliuretano: pedir la clase al fabricante o cambiar a lana de roca','Pendiente'],
     ['Pasos de instalaciones','EI 90','Sellados en la losa y en los muros','✓']],
   co:S.RUN.map(r=>[r.t,fmt(r.L,2),`${fmt(r.b,2)} × ${fmt(r.hz,2)}`,fmt(r.qk,1),fmt(r.sig,0),r.arm,ok(r.ok)])};}
const ST_H={fi:['Elemento','Exigencia','Solución','✓'],acc:['Elemento','Cargas permanentes','G','Sobrecarga','Q'],wa:['Comprobación del muro de división','Datos','Resultado','✓'],p3:['Comprobación de la losa','Datos','Resultado','✓'],sl:['Vano','L (m)','Carga ≤ admisible (kN/m²)','Luz máxima (m)','Sobrecarga máx. admisible (kN/m²)','✓'],cg:['Cargadero','Luz (m)','b × h (m)','Armadura','qd (kN/m)','Md (kN·m)','Vd (kN)','✓'],ce:['Elemento','Sección','Esfuerzo','Flecha','✓'],pl:['Pilar','x · z (m)','Sección','Altura (m)','G (kN)','Q (kN)','Nd (kN)','NRd (kN)','Aprov.','✓'],mu:['Muro','Fábrica','Espesor','Altura (m)','Nk (kN/m)','Nd (kN/m)','NRd (kN/m)','Aprov.','✓'],so:['Apoyo','q (kN/m)','Ancho de reparto (m)','σ (kN/m²)','Md (kN·m/m)','Solera','✓'],co:['Muro','L (m)','b × canto (m)','q (kN/m)','σ (kN/m²)','Armado','✓']};
const ST_NOTE=S=>{const a=S.P3[1]; return `La losa se calcula continua en dos vanos, de ${fmt(a.L1,2)} y ${fmt(a.L2,2)} m, con ${fmt(ST_ACC.al.G,2)} kN/m² permanentes y ${fmt(ST_ACC.al.Q,2)} kN/m² de uso como trastero.`;};
const ST_WA=S=>{const w=S.WA; return `Muro de ladrillo perforado de 22 cm, 3,50 m de alto y 8,30 m de largo, apoyado en la solera de 20 cm. Recibe la losa por los dos lados: le llega un ancho de carga de ${fmt(S.P3[1].kB,2)} m. Por metro: ${fmt(w.Gt,2)} kN permanentes, ${fmt(w.Qt,2)} kN de uso y ${fmt(w.pp,2)} kN de peso propio, ${fmt(w.Nk,1)} kN/m en total sin mayorar. Resistencia de cálculo de la fábrica: 2,0 N/mm² (fk = 5 N/mm² y γM = 2,5, a confirmar con el ladrillo y el mortero elegidos).`;};
const ST_WB='Sobre el baño 1 y el paso del distribuidor la línea de apoyo la forma un IPE 270 de 3,70 m, del muro de 22 cm al muro del patio, oculto sobre el falso techo. El tabique de 12 cm del baño 1 no recibe carga: se remata con una junta elástica de 2 cm bajo el perfil, para que la flecha no lo apriete. Impacto: por decisión de la propiedad no se dispone defensa del muro junto a los coches. El muro no resiste por sí solo el golpe accidental del DB SE-AE (4.3.2), así que el técnico autor del proyecto debe valorar ese riesgo o resolverlo de otra forma.';
const ST_CONT='El hueco de la escalera lleva un zuncho de borde armado que recoge la franja de losa interrumpida; su armado se calcula en el proyecto de ejecución. La losa se hormigona de una vez, apuntalada, con las cimbras hasta que el hormigón alcance su resistencia. Junto a la medianera sureste apoya en el IPE 180 anclado: la carga sobre ese muro es casi tres veces la que daba el panel sándwich, y hay que comprobarlo. La armadura superior sobre el muro se prolonga 1,60 m a cada lado, un tercio de la luz.';
const ST_COL='El IPE del altillo y la cumbrera del pórtico sureste se anclan a la medianera sureste, y las correas de la cubierta trasera apoyan en el muro trasero medianero: hay que comprobar el espesor y el estado de esos muros y acordarlo con sus propietarios.';
const ST_FIRE='La cochera es local de riesgo especial bajo (DB SI 1, tabla 2.1). Como la escalera queda abierta, el altillo forma con ella una sola zona, que se separa de la vivienda con la losa de 15 cm, los muros de 22 cm y una puerta EI2 45-C5.';
const ST_FIW='Condiciones de esta solución: el altillo solo puede ser trastero, sin camas ni uso habitable, y no puede abrirse a la vivienda. En un incendio en la cochera se llenaría de humo. El técnico debe aceptar este planteamiento y justificar la estructura metálica y el panel de la cubierta, que quedan dentro de la zona de riesgo.';
const estEl=$('est');
function stRender(){STR=stCalc(); const S=STR, T=stTables(S), tb=k=>`<div class="btw"><table class="bt"><thead><tr>${ST_H[k].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${T[k].map(r=>`<tr>${r.map((c,i)=>`<td${i&&/^[\d.,\s×+≤-]+$/.test(String(c))?' class="n"':''}>${String(c).replace('✓','<span style="color:#2f6b4a;font-weight:700">✓</span>').replace('✕','<span style="color:#c0392b;font-weight:700">✕</span>')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  estEl.innerHTML=`<div class="bhead"><div><h2>Estructura</h2></div><div style="display:flex;gap:6px"><button class="btn" id="estPdf" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Anejo de cálculo (PDF)</button><button class="btn" id="estClose">Cerrar</button></div></div>
  <p class="bsub">Predimensionado del sistema definido para la vivienda: fachada de termoarcilla de 50 cm y muros al patio de termoarcilla de 25 cm, ambos de carga; tres pilares de ladrillo perforado de pie y medio junto a la medianera noroeste, con un cargadero continuo de viguetas pretensadas, el central prolongado hasta el pórtico noroeste; losa maciza de hormigón de 15 cm, apoyada también en el muro de división y en un ${ST_BI.P[0]} anclado a la medianera sureste cada metro; cercha central, dos pórticos ${S.PT.P[0]} y correas ${S.Z.n} en la cubierta. Sin pilares ni zapatas intermedias.</p>
  <div class="bsum"><div><span>Estado</span><b style="color:${S.ok?'#2f6b4a':'#c0392b'}">${S.ok?'Todo cumple':'Revisar elementos en rojo'}</b></div><div><span>Acero laminado</span><b>${fmt(S.kg.tot,0)} kg</b></div><div><span>Hormigón en zapatas corridas</span><b>${fmt(S.vol.cor,1)} m³</b></div>
   <div><span>Tensión admisible del terreno (hipótesis)</span><b><input type="number" id="stSig" min="50" max="600" step="10" value="${S.sig}" style="width:70px;font:inherit;text-align:right;border:1px solid var(--line);border-radius:5px;padding:1px 4px"> kN/m²</b></div></div>
  <div class="bnote" style="margin-top:0">Predimensionado para el anteproyecto. El proyecto de ejecución debe calcularse con un programa de estructuras y firmarse por técnico competente, con estudio geotécnico y con el estado real de medianeras y fachada. Al cambiar la tensión admisible se recalcula todo, incluido el presupuesto.</div>
  ${S.ok?'':`<div class="bminote" style="border-color:#c0392b;background:#fbeaea"><b>No cumple:</b> ${(S.bad.join('; '))}. ${ST_NOTE(S)}</div>`}
  <div class="bnote">${ST_FIRE}</div>
  <div class="bnote">Más allá del muro de 22 cm, la línea de apoyo de la losa es un ${IPE[5][0]} de 3,70 m sobre el baño 1 y el paso del distribuidor al comedor; el tabique de 12 cm no recibe carga.</div>
  <div class="bnote">${ST_COL}</div>
  <label style="display:flex;gap:6px;align-items:center;margin:8px 0"><input type="checkbox" id="stView"${$('est3d').checked?' checked':''}> Ver la estructura en el modelo 3D</label>
  <h3 class="fh">Plano de cimentación</h3><div class="btw" style="background:#fff">${stPlan('cim')}</div><h3 class="fh">Altillo: losa, cargaderos y muros de carga</h3><div class="btw" style="background:#fff">${stPlan('al')}</div><h3 class="fh">Estructura de cubierta</h3><div class="btw" style="background:#fff">${stPlan('cu')}</div><div class="btw" style="background:#fff">${stTruss().svg}</div>
  <h3 class="fh">Acciones (kN/m²)</h3>${tb('acc')}<h3 class="fh">Losa del altillo</h3>${tb('p3')}<div class="bnote">${ST_NOTE(S)}</div><div class="bnote">${ST_CONT}</div><h3 class="fh">Panel de la cubierta trasera</h3>${tb('sl')}<h3 class="fh">Muro de división entre la cochera y la vivienda</h3><div class="bnote">${ST_WA(S)}</div>${tb('wa')}<div class="bnote">${ST_WB}</div><h3 class="fh">Protección contra incendios de cochera y altillo</h3>${tb('fi')}<div class="bnote">${ST_FIW}</div><h3 class="fh">Cargaderos de viguetas pretensadas</h3>${tb('cg')}<h3 class="fh">Cercha, pórticos, IPE, correas y escalera</h3>${tb('ce')}<h3 class="fh">Pilares de ladrillo perforado</h3>${tb('pl')}<h3 class="fh">Muros de carga</h3>${tb('mu')}
  <h3 class="fh">Solera bajo el muro de división</h3>${tb('so')}<h3 class="fh">Zapatas corridas</h3>${tb('co')}<h3 class="fh">Detalles</h3><div class="btw" style="background:#fff">${stDet().svg}</div>`;
  $('estClose').onclick=()=>SIDE.est(false); $('estPdf').onclick=exportEstPdf;
  $('stSig').onchange=e=>{STS.sig=Math.max(50,+e.target.value||200); try{localStorage.setItem(STKEY,JSON.stringify(STS));}catch(_){} STR=stCalc(); stBuild(); apply(); try{BM=computeM();}catch(_){} stRender(); try{if(!budEl.hidden) bRender();}catch(_){}};
  $('stView').onchange=e=>{$('est3d').checked=e.target.checked; apply();};}
async function exportEstPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el anejo de cálculo de la estructura…');
  try{STR=stCalc(); const S=STR, T=stTables(S), jsPDF=await pdfLibs(), doc=new jsPDF({unit:'mm',format:'a4',compress:true}), ACC=[47,95,138], today=new Date().toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});
    const foot=()=>{doc.setFontSize(7); doc.setTextColor(120); doc.text('Anejo de cálculo de la estructura · '+SITE_T+' · predimensionado',12,290); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,198,290,{align:'right'}); doc.setTextColor(0);};
    let y=18; const need=n=>{if(y+n>280){foot(); doc.addPage('a4','portrait'); y=18;}}, h1=t=>{need(30); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(...ACC); doc.text(pdfSafe(t),12,y); doc.setTextColor(0); doc.setFont('helvetica','normal'); y+=6;}, para=t=>{doc.setFontSize(8.8); const L=doc.splitTextToSize(pdfSafe(t),186); let i=0; while(i<L.length){let n=Math.floor((281-y)/3.8); if(n<L.length-i&&n<3){need(1e3); n=Math.floor((281-y)/3.8);} n=Math.min(n,L.length-i); doc.setFontSize(8.8); doc.text(L.slice(i,i+n),12,y); y+=n*3.8; i+=n; if(i<L.length) need(1e3);} y+=2.5;};
    const clean=x=>pdfSafe(String(x)).replace(/□/g,'SHS').replace('✓','Cumple').replace('✕','NO CUMPLE').replace(/Φ/g,'fi'), tab=(head,body)=>{need(26); doc.autoTable({startY:y,head:[head.map(clean).map(t=>t==='Cumple'?'Estado':t)],body:body.map(r=>r.map(clean)),theme:'grid',styles:{font:'helvetica',fontSize:7,cellPadding:1.1,lineColor:[220,216,208],lineWidth:0.1,valign:'top'},headStyles:{fillColor:ACC,textColor:255},margin:{left:12,right:12,top:14,bottom:14},didDrawPage:foot,didParseCell:d=>{if(d.section==='body'&&d.cell.raw==='NO CUMPLE'){d.cell.styles.textColor=[192,57,43]; d.cell.styles.fontStyle='bold';}}}); y=doc.lastAutoTable.finalY+6;};
    const img=async(svg,w,h)=>{let hh=186*h/w, ww=186; const av=279-y; if(hh+4>av&&av/hh>=0.52){hh=av-4; ww=hh*w/h;} else need(hh+4); doc.addImage(await svgPng(svg,w,h,2),'PNG',12+(186-ww)/2,y,ww,hh); y+=hh+5;}, plan=async w=>{const sv=stPlan(w,true), m=sv.match(/width="(\d+)" height="(\d+)"/); await img(sv,+m[1],+m[2]);};
    doc.setFillColor(...ACC); doc.rect(0,0,210,6,'F'); doc.setFont('helvetica','bold'); doc.setFontSize(20); doc.text('Anejo de cálculo de la estructura',12,30); doc.setFont('helvetica','normal'); doc.setFontSize(11); doc.text(SITE_L,12,39); doc.setFontSize(9); doc.setTextColor(90); doc.text(pdfSafe(`Muros de carga de termoarcilla, losa de hormigón y cubierta metálica · ${today}`),12,45); doc.setTextColor(0);
    doc.autoTable({startY:52,theme:'grid',styles:{fontSize:9,cellPadding:2.2},columnStyles:{0:{fontStyle:'bold',cellWidth:55,fillColor:[246,244,240]}},margin:{left:12,right:12},body:[['Promotor',''],['Emplazamiento',SITE_L],['Referencia catastral',SITE_RC],['Técnico autor del cálculo',''],['Titulación y colegiado nº',''],['Fecha',today],['Firma','\n\n']].map(r=>r.map(pdfSafe))}); y=doc.lastAutoTable.finalY+8;
    h1('1. Objeto y descripción'); para(`Predimensionado de la estructura de la vivienda con cochera y altillo. La fachada a C/ Cerrillo es un muro de carga de termoarcilla de 50 cm y los muros al patio son de termoarcilla de 25 cm. Junto a la medianera noroeste hay tres pilares de ladrillo perforado de pie y medio, separados 3 m, con un cargadero continuo de viguetas pretensadas; el central sube hasta sostener la cumbrera del pórtico noroeste. El suelo del altillo es una losa maciza de hormigón armado de 15 cm, armada en el ancho de la vivienda, que apoya en ese cargadero, en el muro de división con la cochera y en un ${ST_BI.P[0]} anclado cada metro a la medianera sureste, que también sujeta la cumbrera del pórtico de ese lado. La cubierta del cuerpo trasero, de panel de 80 mm a un agua del 20 %, va sobre ${S.ZW.num} correas ${S.ZW.n} que apoyan en el cargadero entre comedor y cocina, en el muro entre cocina y baño 2 y en el muro trasero medianero. La cubierta tiene una cercha central de ${fmt(S.T.L,2)} m de luz, dos pórticos ${S.PT.P[0]} a dos aguas y correas ${S.Z.n} cada ${fmt(S.Z.s,2)} m. El cargadero de paso a la cocina apoya en una pilastra de ladrillo de 25 × 25 cm junto a la medianera sureste. No hay pilares ni zapatas intermedias: el muro de división descansa en la solera de hormigón de 20 cm.`);
    if(!S.ok) para('RESULTADO: no cumple '+S.bad.join('; ')+'. '+ST_NOTE(S));
    para('Este documento debe revisarlo el técnico autor, contrastarlo con un cálculo matricial del conjunto y con el estudio geotécnico, y comprobar el estado de los muros medianeros antes de su firma.');
    h1('2. Bases de cálculo'); para('CTE DB SE, SE-AE, SE-C, SE-A y SE-F, y Código Estructural (RD 470/2021). Estados límite últimos con 1,35 G + 1,5 Q. Losa del altillo de 15 cm en flexión simple, continua en dos vanos, con sobrecarga de trastero de 3 kN/m² (DB SE-AE, tabla 3.1, A2) en la posición más desfavorable y flecha a largo plazo con la sección fisurada. Panel de cubierta de 80 mm calculado con valores tipo: tensión de arrugado de 88 N/mm², módulo de cortante del núcleo de 3 N/mm² y flecha total L/200. Fábrica de termoarcilla con fd = 1,2 N/mm² y de ladrillo perforado con fd = 2,0 N/mm², con reducción por esbeltez y excentricidad. Cargaderos biapoyados con viguetas pretensadas de 114 kN de fuerza última por vigueta (valor tipo). Pórticos IPE 180 comprobados por faldones, con apoyo en la cumbrera. Acero S275JR con fyd = 262 MPa; hormigón HA-25 y acero B500S.');
    tab(['Dato','Valor','Comentario'],[['Altitud',`${SITE.alt} m`,'Aproximada, Cabeza del Buey'],['Nieve',`sk = ${fmt(SITE.sk,2)} kN/m²`,'DB SE-AE, anejo E: a contrastar'],['Viento',`qb = ${fmt(SITE.qb,2)} kN/m² · ce = ${fmt(SITE.ce,1)}`,'DB SE-AE, anejo D: a contrastar'],['Terreno',`${fmt(S.sig,0)} kN/m²`,'Hipótesis, sin estudio geotécnico']]);
    h1('3. Acciones'); tab(ST_H.acc,T.acc); h1('4. Losa del altillo'); await plan('al');
    tab(ST_H.p3,T.p3); para(ST_NOTE(S)); para(ST_CONT); tab(ST_H.sl,T.sl); h1('5. Cargaderos'); tab(ST_H.cg,T.cg);
    h1('6. Cubierta y perfiles metálicos'); await plan('cu'); {const d=stTruss(); await img(d.svg.replace(/□/g,'SHS'),d.w,d.h);} tab(ST_H.ce,T.ce); h1('7. Pilares y muros de carga'); tab(ST_H.pl,T.pl); tab(ST_H.mu,T.mu); h1('7.1. Muro de división cochera – vivienda'); para(ST_WA(S)); para('Se comprueba en cabeza, centro y pie según el DB SE-F, con la sobrecarga solo en el vano grande para la excentricidad: cada reacción de la losa se aplica a un tercio del espesor desde el eje y se suman 20 mm por ejecución. En el centro se añade el efecto de la esbeltez.'); tab(ST_H.wa,T.wa); para(ST_WB);
    h1('8. Cimentación y solera'); await plan('cim'); tab(ST_H.co,T.co); tab(ST_H.so,T.so); {const d=stDet(); await img(d.svg,d.w,d.h);}
    para(ST_COL); h1('9. Resistencia al fuego'); para('Vivienda unifamiliar: R 30 (DB SI 6, tabla 3.1). '+ST_FIRE); tab(ST_H.fi,T.fi); para(ST_FIW);
    h1('10. Medición'); tab(['Concepto','Cantidad'],[['IPE 180 de la medianera e IPE 270 bajo la losa',fmt(S.kg.vig,0)+' kg'],['Losa maciza de 15 cm (sin el hueco de la escalera)',fmt((12.36*8.6-0.9*3.03)*0.15,1)+' m³'],['Cercha',fmt(S.kg.cer,0)+' kg'],['Pórticos IPE 180',fmt(S.kg.por,0)+' kg'],['Correas ZF',fmt(S.kg.cor,0)+' kg'],['Total con 8 % de uniones',fmt(S.kg.tot,0)+' kg'],['Cargadero continuo de la medianera noroeste',fmt(S.mCG.nw,2)+' m'],['Cargaderos de huecos',fmt(S.mCG.hu,2)+' m'],['Hormigón en zapatas corridas',fmt(S.vol.cor,2)+' m³']]); foot();
    pdfMsg(null); await saveFile(`${FN}_anejo_estructura_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ---------- estancias (rectángulos interiores [x0,x1,z0,z1]); la lavandería es trapezoidal: se usa el rectángulo de igual superficie ----------
const ROOM_AREAS={pb:[['Salón y comedor',[[0.50,8.80,5.60,8.60],[8.80,12.50,5.50,8.60]]],['Cocina',[[12.50,15.94,5.36,8.60]]],['Dormitorio',[[8.80,12.50,0.30,3.14],[10.54,12.50,3.14,3.41]]],['Distribuidor',[[10.54,12.50,3.51,5.50]]],
   ['Baño 1',[[8.80,10.42,3.24,5.38]]],['Baño 2',[[16.15,17.80,5.36,8.60]]],['Lavandería',[[17.90,17.90+LAV_A/3.24,5.36,8.60]]],['Cochera',[[0.50,8.57,0.30,5.38]]]],
  pa:[['Altillo',[[0.50,7.67,0.30,8.60],[7.67,8.57,4.35,8.60],[7.67,8.57,0.30,1.32],[8.57,12.50,0.30,8.60]]]]};
if(FAC_DT) for(const fl in ROOM_AREAS) for(const r of ROOM_AREAS[fl]) r[1]=r[1].map(([a,b,c,d])=>[fr(a,'x'),fr(b,'x'),fr(c,'z'),fr(d,'z')]);   // muro más grueso: las estancias pierden ese fondo
const CALH={Cochera:3.50,Altillo:1.78};
// ---------- presupuesto por capítulos con mediciones sacadas del modelo ----------
function computeM(only){const sum=(a,f)=>a.reduce((t,x)=>t+f(x),0), W=MEAS.walls, op=o=>(o.b-o.a)*(o.y1-o.y0), net=w=>w.len*w.h-sum(w.ops,op), M={}, main=only==='main';   // «main»: vivienda de planta baja terminada; el altillo queda sin acabados ni instalaciones
  M.parcela=PARCEL_A; M.pb=sum(MEAS.foot,a=>a); M.pa=MEAS.slabPA; M.built=M.pb+PA_CONS(); M.patio=PATIO_A;
  const by=(a,b)=>W.filter(w=>w.th>=a&&w.th<b&&w.x0!=null), sl=MEAS.slant||[];
  M.m50=sum(by(0.45,9),net); M.mnb=sum(by(0.28,0.45).filter(w=>w.nb&&w.floor!=='f'),net); M.m30=sum(by(0.28,0.45).filter(w=>!w.nb&&w.floor!=='f'),net)+sum(sl.filter(s=>s.fl!=='f'),s=>s.len*s.h); M.m25=sum(by(0.24,0.28),net); M.m22=sum(by(0.18,0.24),net); M.part=sum(by(0,0.18),net); M.fence=sum(by(0.28,0.45).filter(w=>!w.nb&&w.floor==='f'),net)+sum(sl.filter(s=>s.fl==='f'),s=>s.len*s.h); M.fenceLen=sum(W.filter(w=>!w.nb&&w.floor==='f'),w=>w.len)+sum(sl.filter(s=>s.fl==='f'),s=>s.len);
  const wF=W.filter(w=>w.x0===0&&w.th>0.4), wR=W.filter(w=>Math.abs(w.x1-12.75)<0.1&&w.x0>12.3&&w.th<0.4&&w.th>0.15), wP=W.filter(w=>Math.abs(w.z0-5.11)<0.1&&w.x1>19);
  M.fac=sum(wF,net)+sum(wR,net)*0.98+sum(wP,net); M.gab=sum(MEAS.gables,a=>a);
  let win=0,balc=0,sill=0,ed=0,id=0; for(const w of W) for(const o of w.ops||[]) if(o.glass){win+=op(o); sill+=o.b-o.a+0.08;} for(const d of DOORS) d.ext?ed++:id++; M.win=win; M.balc=2.4*0.87*0+0.87*2.12; M.sill=sill; M.extDoors=ed; M.intDoors=id;
  if(STR){const V=STR.vol; M.nPil=3; M.nAisl=0; M.zapAisl=0; M.zapCorr=V.cor; M.riostras=0; M.pilL=STR.P.slice(0,3).reduce((s,p)=>s+p.H,0); M.cgNW=STR.mCG.nw; M.cg50=STR.mCG.v5; M.cg25=STR.mCG.v2; M.ancl=12; M.limpieza=V.limp; M.kgV=(STR.kg.vig+STR.kg.por)*1.08; M.kgP=STR.kg.pil*1.08; M.kgC=(STR.kg.cer+STR.kg.cor)*1.08;}
  M.excav=(M.zapCorr+M.zapAisl+M.riostras)*1.2+M.pb*0.30; M.deckA=(12.36*8.6-0.9*3.03); M.deckT=MEAS.wingSlab; M.deckC=8.07*5.08-0.9*3.03; M.hueco=2*(0.90+3.03); M.solera=12*8.3;
  const rf=MEAS.roofs; M.roofMain=sum(rf.filter(r=>r.kind==='main'),r=>r.L*r.w); M.roofWing=MEAS.wingSlab; M.roof=M.roofMain; M.eave=PW+7.7; M.verge=2*12.9; M.ridge=PW;
  const Zn=MEAS.zones, za=c=>sum(Zn.filter(z=>z.c===c),z=>z.area); M.lam=za(TM.parq); M.psf=0; {const b1=1.62*2.14; M.lam-=b1;} M.gres=za(TM.hydK)+za(TM.hydB)+za(TM.ceram); M.paver=za(TM.paver);
  M.alic=sum(MEAS.alicL||[],t=>t.area)+3.56*1.2; let wi=0,ce=0; for(const k of ['pb','pa']) for(const [n,R] of ROOM_AREAS[k]){if(main&&k==='pa') continue; const h=CALH[n]||FT; for(const r of R){wi+=calWallA(k==='pa'?'u':'g',r,k==='pa'?FL1:0,h); if(n!=='Altillo'&&n!=='Cochera') ce+=(r[1]-r[0])*(r[3]-r[2]); else if(n==='Cochera') M.enl=(r[1]-r[0])*(r[3]-r[2])-2.7;}}
  M.ceil=ce; M.paint=Math.max(0,wi+ce+(M.enl||0)-M.alic); M.brick=0; M.yeso=wi*0.55; M.terra=PATIO_A;
  M.railInt=sum(MEAS.rails,r=>r.len)+4.7; M.steps=STQ.n-1; const f=MEAS.furn; M.wc=f.inodoro||0; M.lavabo=f.lavabo||0; M.ducha=f.ducha||0; M.pila=f.pila||0; M.beds=f.cama||0;
  for(const k of ['splitWall','cassette','ufh','ufN','mech','awning','acOut','dhwOut']) M[k]=MEAS[k]||0;
  M.fv=2*FV_N; M.poolDim=''; if(CALS) calApplyM(M,only); return M;}
const fmt=(v,d=2)=>v.toLocaleString('es-ES',{minimumFractionDigits:d,maximumFractionDigits:d});
const eur=v=>fmt(v)+' €';
// [partida, ud, medición (función del modelo o número fijo), precio unitario €, código de la base de precios de la Junta de Extremadura ('' = estimado, sin partida equivalente en la base)]
const BUD=[
 ['Movimiento de tierras y actuaciones previas',[
  ['Desbroce y limpieza del terreno por medios mecánicos','m²',M=>M.parcela,0.63,'E02AM010'],
  ['Explanación y nivelación del solar a la cota del acerado','m²',M=>M.parcela,2.40,''],
  ['Excavación en zanjas y pozos a máquina en terreno compacto','m³',M=>M.excav+M.terra*0.10,12.68,'E02ZM030'],
  ['Carga de tierras sobrantes con pala cargadora','m³',M=>M.excav*0.8,1.41,'G01C050'],
  ['Transporte de tierras a vertedero en camión, menos de 10 km','m³',M=>M.excav*0.8,5.70,'G01T080'],
  ['Protección y apeo puntual de las medianeras colindantes durante la excavación','ud',1,950,'']]],
 ['Saneamiento',[
  ['Tubería enterrada de PVC de Ø110 mm','m',()=>hSanL(),17.78,'E03CPE020'],
  ['Unión en Y o en T de PVC Ø110–160 en la red enterrada, con tapón de registro','ud',()=>hSanN(),27,''],
  ['Sifón en línea registrable de PVC Ø110 en la red de pluviales','ud',1,46,''],
  ['Bajante rectangular de aluminio lacado en blanco de 100 × 70 mm, en el patio','m',5.3+3.4,21.5,''],
  ['Acometida a la red general de saneamiento, hasta 8 m','ud',1,644.66,'E03M010'],
  ['Sumidero sifónico de PVC gris de 30 × 30 cm con rejilla, en el patio y en la cochera','ud',2,58,'']]],
 ['Cimentación',[
  ['Hormigón de limpieza HL-150/B/20 vertido con cubilote (10 cm)','m³',M=>M.limpieza*0.10,63.22,'E04CZN020'],
  ['Hormigón armado HA-25/B/32/IIa en zapatas corridas bajo muros (según el cuadro de cimentación)','m³',M=>M.zapCorr,97.20,'E04CA010'],
  ['Encachado de piedra 40/80 de 20 cm','m²',M=>M.pb,6.94,'E04SE020'],
  ['Impermeabilización de solera frente a la humedad capilar','m²',M=>M.pb,8.90,'E09IAW130'],
  ['Solera de HA-25/B/16/IIa de 20 cm con mallazo 15 × 15/6 inferior, apoyo del muro de división','m²',M=>M.solera,24.80,''],
  ['Solera de HA-25/B/16/IIa de 10 cm con mallazo 15 × 15/6 en el cuerpo trasero','m²',M=>M.deckT*0.86,12.41,'E04SA010']]],
 ['Estructura',[
  ['Pilar de ladrillo perforado de pie y medio (36,5 × 36,5 cm), recibido con mortero M-10','m',M=>M.pilL,68,''],
  ['Pilastra de ladrillo perforado de 25 × 25 cm en el paso a la cocina, enlucida y pintada','m',2.8,56,''],
  ['Cargadero continuo de 36,5 × 25 cm con viguetas pretensadas y relleno de hormigón, sobre los pilares','m',M=>M.cgNW,74,''],
  ['Cargadero de viguetas pretensadas en huecos de muros de 50 cm','m',M=>M.cg50,82,''],
  ['Cargadero de viguetas pretensadas sobre las tres ventanas del altillo a fachada','m',2.70,82,''],
  ['Cargadero de viguetas pretensadas en huecos de muros de 22 y 25 cm','m',M=>M.cg25,41,''],
  ['Acero laminado S275JR en pórticos IPE 180, IPE 180 de la medianera e IPE 270 bajo la losa, con cortes, soldaduras y pintura de imprimación','kg',M=>M.kgV,2.45,''],
  ['Anclaje del IPE a la medianera sureste cada metro: placa y dos varillas M16 con resina','ud',M=>M.ancl,38,''],
  ['Acero en cercha central de tubo estructural S275JR y correas ZF galvanizadas de cubierta, montadas','kg',M=>M.kgC,3.10,''],
  ['Losa maciza de hormigón armado HA-25 de 15 cm en el suelo del altillo (REI 90), Ø10 cada 15 cm abajo y sobre el muro y Ø8 cada 20 cm de reparto, con encofrado, apuntalado, bombeo y acabado fratasado','m²',M=>M.deckA,98,''],
  ['Zuncho de borde armado en el hueco de la escalera','m',M=>M.hueco,26,''],
  ['Sellado cortafuego EI 90 de pasos de instalaciones por la losa y los muros de la cochera','ud',1,240,''],
  ['Escalera recta de acero de 0,90 m, 16 tabicas, zancas de pletina prolongadas en horizontal bajo el altillo hasta el cargadero, con placas de anclaje, y soporte de peldaños','ud',1,2140,'']]],
 ['Cubiertas',[
  ['Cubierta principal de panel sándwich de poliuretano de 50 mm con acabado imitación teja, con remates y tornillería','m²',M=>M.roofMain,42.5,''],
  ['Cubierta del cuerpo trasero de panel sándwich de poliuretano de 80 mm con acabado imitación teja, sobre correas ZF, a un agua del 20 % hacia el patio, con remates','m²',M=>M.roofWing,52,''],
  ['Aislamiento de lana mineral de 100 mm sobre el falso techo de la planta baja','m²',M=>M.ceil,11.5,''],
  ['Remate de cumbrera, encuentros con medianeras y petos','m',M=>M.verge+M.ridge,18,''],
  ['Canalón de aluminio lacado en blanco de 250 mm de desarrollo, anclado a la cubierta, en los aleros al patio','m',M=>M.eave,23.68,'E12SNAL010']]],
 ['Fachadas y particiones',[
  ['Fachada a C/ Cerrillo de 50 cm: muro de carga de bloque de termoarcilla','m²',M=>M.m50,96,''],
  ['Muro de fondo del cuerpo trasero de 30 cm con fábrica de ladrillo perforado','m²',M=>M.m30+M.gab,41,''],
  ['Muro de carga de termoarcilla de 25 cm en las fachadas al patio, con piezas especiales','m²',M=>M.m25,52,''],
  ['Muros de 22 cm entre cochera y vivienda (EI 90), con fábrica de ladrillo perforado','m²',M=>M.m22,34,''],
  ['Trasdosado autoportante (70+18) con aislamiento de lana de roca en paredes exteriores','m²',M=>(M.m50*0.6+(M.m30+M.mnb)*0.62+(M.m22+M.m25)*0.4),29.05,'E06TA1040'],
  ['Tabique autoportante (15+70+15) con aislamiento','m²',M=>M.part*0.45,38.34,'E06DBYB440'],
  ['Tabique autoportante hidrófugo (15H+70+15H) con aislamiento en zonas húmedas','m²',M=>M.part*0.55,43.32,'E06DBYB460'],
  ['Vierteaguas de piedra artificial de 30 × 3 cm','m',M=>M.sill,21.84,'E11RVP020'],
  ['Ayudas de albañilería a instalaciones, vivienda unifamiliar','ud',1,1038.35,'E06A050']]],
 ['Revestimientos y falsos techos',[
  ['Revoco de cal aérea en fachadas, acabado liso fratasado fino, color blanco de cal','m²',M=>M.fac,26.5,''],
  ['Cornisa de fachada de tres escalones, de poliestireno revestido con mortero, bajo el alero de la calle','m',()=>MEAS.corn||0,42,''],
  ['Falso techo de placa de yeso laminado liso de 13 mm','m²',M=>M.ceil,22.15,'E08FAK010'],
  ['Alicatado con azulejo porcelánico rectificado gris mate de 90 × 30 cm (baños y cocina hasta el techo; lavandería hasta 1,20 m)','m²',M=>M.alic,39.5,''],
  ['Revestimiento con plaqueta cerámica imitación ladrillo visto rojo, recibida con cemento cola C2TE','m²',M=>M.brick,42,''],
  ['Pintura blanca sobre ladrillo visto en los pilares de la cochera y su prolongación en el altillo','m²',M=>(3.25+6.26-0.4)*0.365*3,6.5,''],
  ['Enlucido de yeso en paredes de fábrica','m²',M=>M.yeso,9.2,''],
  ['Pintura plástica lisa blanca mate en paredes y techos','m²',M=>M.paint,4.84,'E15IPA010']]],
 ['Solados',[
  ['Recrecido de 4 cm de mortero M-2,5, donde no hay suelo radiante','m²',M=>Math.max(0,M.lam+M.gres+(M.calF||0)-(M.ufh||0)),8.29,'E10CCF020'],
  ['Pavimento laminado AC4 con lámina base, con rodapié de MDF lacado en blanco incluido','m²',M=>M.lam,20,''],
  ['Solado de gres porcelánico: efecto baldosa hidráulica en cocina y baños y liso de 40 × 40 cm en la lavandería','m²',M=>M.gres,32.56,'E10EGO030'],
  ['Acabado de hormigón pulido con endurecedor en la cochera','m²',M=>M.paver,11.5,''],
  ['Peldaño de chapa de acero lagrimada de 4 mm, plegada y lacada en gris','m',M=>M.steps*0.87,43.40,'']]],
 ['Carpintería exterior y vidrios',[
  ['Ventana oscilobatiente de PVC de 1 o 2 hojas, color gris antracita RAL 7016 (blancas las dos del altillo al patio)','m²',M=>M.win,186.41,'E13PAB290'],
  ['Puerta balconera de PVC con vidrio, cocina – patio','m²',M=>M.balc,140.78,'E13PEB100'],
  ['Doble acristalamiento bajo emisivo 4/12/4','m²',M=>M.win+M.balc,57.36,'E14CB010'],
  ['Suplemento por vidrio translúcido en las ventanas del baño 2 y la lavandería','m²',1.26,14,''],
  ['Suplemento por vidrio laminado de seguridad 4+4 en las ventanas del altillo y del recibidor a fachada','m²',1.13+0.78*1.60,38,''],
  ['Reja de forja lacada RAL 7016, con barrotes torsionados, cenefas de anillas y volutas, enrasada en el hueco de la ventana del recibidor','m²',0.78*1.60,240,''],
  ['Puerta de PVC con vidrio translúcido y zócalo ciego de 40 cm (baño 2 y lavandería)','ud',2,560,''],
  ['Persiana enrollable de aluminio térmico lacado RAL 7016, lama de 33 mm, con guías y cajón','m²',()=>MEAS.shutA||0,43.32,'E13APP030'],
  ['Puerta de entrada blindada lacada en gris antracita RAL 7016','ud',1,664.85,'E13MPEB010'],
  ['Fijos laterales y superior de la entrada, vidrio laminado de seguridad 4+4/12/4+4 translúcido (butiral mate)','m²',1.55,185,'']]],
 ['Carpintería interior y barandillas',[
  ['Suplemento por armazón metálico y guía de puerta corredera empotrada en tabique de 10 cm, en el dormitorio','ud',1,260,''],
  ['Puerta de paso ciega chapada en madera clara, igual que el armario del dormitorio','ud',M=>M.intDoors-1,271.56,''],
  ['Puerta cortafuegos EI2 45-C5 entre cochera y vivienda, chapada en la misma madera clara','ud',1,420,''],
  ['Barandilla de perfiles y barrotes verticales de acero lacado RAL 7016 en el hueco del altillo y pasamanos de la escalera','m',M=>M.railInt,99,''],
  ['Celosía de lamas de madera entre recibidor y salón (1,79 × 2,70 m)','m²',1.79*2.70,145,''],
  ['Macetero rectangular de 1,74 × 0,24 × 0,42 m con drenaje interior, sustrato y enredadera de interior, sujeta a la celosía','ud',1,240,'']]],
 ['Cerrajería exterior',[
  ['Puerta seccional residencial de 3,00 × 2,60 m en la cochera, lacada en gris antracita','ud',1,2498.47,'E13CGS010'],
  ['Equipo de motorización para puerta seccional residencial','ud',1,1075.58,'E13JWE050']]],
 ['Fontanería y aparatos sanitarios',[
  ['Acometida de agua de acero galvanizado DN25','ud',1,227.09,'E12FAA020'],
  ['Armario de contadores empotrado en fachada (agua y electricidad), con puertas enrasadas, acabadas como el zócalo y el muro, y mirilla en la de electricidad','ud',1,560,''],
  ['Instalación de fontanería y saneamiento de baño completo con ducha (multicapa)','ud',M=>M.ducha,284.87,'E12FXEM040'],
  ['Instalación de fontanería y saneamiento de cocina completa (multicapa)','ud',1,234.78,'E12FXEM050'],
  ['Inodoro de tanque bajo, serie normal, blanco','ud',M=>M.wc,219.58,'E16SANB020'],
  ['Lavabo de 63 × 50 cm, serie media, con grifería monomando','ud',M=>M.lavabo,203.70,'E16SALA080'],
  ['Mueble lacado para lavabo','ud',M=>M.lavabo,249.81,'E16MB010'],
  ['Plato de ducha de resina de 90 × 120 cm con grifería termostática','ud',M=>M.ducha,511.24,'E16SADR010'],
  ['Mampara frontal de ducha','ud',M=>M.ducha,512.66,'E16BM020'],
  ['Lavadero de gres de 90 × 50 cm con grifo','ud',M=>M.pila,197.47,'E16SAWL020'],
  ['Contador de agua con llaves de corte, filtro, grifo de prueba y válvula de retención','ud',1,185,'']]],
 ['Calefacción y ACS por aerotermia',[
  ['Bomba de calor aire-agua reversible de 6 kW con hidrokit interior para suelo radiante, suelo refrescante y ACS, con válvula de tres vías, regulación y puesta en marcha','ud',M=>M.dhwOut||0,4700,''],
  ['Depósito de ACS de 200 l con serpentín, vaso de expansión y grupo de seguridad','ud',1,980,''],
  ['Suelo radiante y refrescante: panel aislante de tetones de 30 mm, zócalo perimetral y tubo PE-Xa de 16 × 2 mm con barrera de oxígeno, a 15 cm (10 cm en baños)','m²',M=>M.ufh||0,29,''],
  ['Mortero autonivelante de 5 cm sobre el suelo radiante','m²',M=>M.ufh||0,12.5,''],
  ['Circuito de suelo radiante: caudalímetro, actuador y equilibrado, con termostato y sonda de humedad por estancia','ud',M=>M.ufN||0,95,''],
  ['Armario con colector de 8 circuitos, circulador, vaso de expansión y centralita con control del punto de rocío','ud',1,980,''],
  ['Red de retorno de ACS en multicapa de 16 mm aislada y bomba de recirculación con temporizador','ud',1,420,'']]],
 ['Climatización y ventilación',[
  ['Unidad exterior multisplit 2x1 inverter con bomba de calor, sobre bancada','ud',M=>M.acOut||0,1150,''],
  ['Unidad interior mural de split','ud',M=>M.splitWall||0,290,''],
  ['Líneas frigoríficas, desagües de condensados y conexiones','ud',M=>M.splitWall||0,170,''],
  ['Extractor higrorregulable para el baño 2','ud',1,153.02,'E12HVG010'],
  ['Conducto y boca de extracción del baño 2 y aireadores de admisión, según CTE HS3; la lavandería ventila por su ventana','ud',1,900,''],
  ['Rejilla de ventilación natural de la cocina al patio, alta, de 20 × 20 cm, con pasamuros, lamas exteriores contra la lluvia y malla antiinsectos','ud',1,48,''],
  ['Zócalo ciego de 40 cm en la puerta de la cocina al patio, con rejilla de ventilación de 46 × 20 cm por las dos caras y malla antiinsectos','ud',1,95,''],
  ['Conducto de extracción de la campana de Ø125 hasta cubierta con sombrerete','ud',1,260,''],
  ['Ventilación natural de la cochera: rejillas alta y baja en la puerta y la fachada','ud',1,140,''],
  ['Extracción del baño 1: boca en falso techo, extractor en línea de Ø125, 3,2 m de conducto por la cámara y rejilla de salida al patio','ud',1,290,'']]],
 ['Electricidad y telecomunicaciones',[
  ['Caja general de protección de 80 A','ud',1,73.15,'E12EGP010'],
  ['Módulo para un contador monofásico','ud',1,50.70,'E12ENMM040'],
  ['Derivación individual','ud',1,180,''],
  ['Cuadro general de mando y protección, electrificación elevada, 8 circuitos','ud',1,525.97,'E12ESX011'],
  ['Ampliación del cuadro: sobretensiones, diferenciales y circuitos adicionales','ud',1,320,''],
  ['Canalizaciones, cajas de registro y cableado de los circuitos interiores','m²',M=>M.built,9,''],
  ['Punto de luz con cableado, caja y mecanismo de encendido, sin luminaria (listado de receptores)','ud',()=>eBudN().luz,36,''],
  ['Toma de corriente de 16 A con cableado y mecanismo (listado de receptores)','ud',()=>eBudN().toma,32,''],
  ['Línea y conexión de receptor específico (listado de receptores)','ud',()=>eBudN().esp,85,''],
  ['Toma de tierra independiente con pica','ud',1,221.23,'E12ETI020'],
  ['Punto de luz exterior estanco IP65, sin luminaria (listado de receptores)','ud',()=>eBudN().ext,58,''],
  ['Aplique de fachada de aluminio antracita IP54, con luz hacia arriba y hacia abajo','ud',2,75,''],
  ['Farolillo de pared de aluminio negro y vidrio, IP44, en el patio','ud',3,60,''],
  ['Telecomunicaciones (TV y datos)','ud',1,450,''],
  ['Portero electrónico para vivienda unifamiliar','ud',1,507.18,'E12TPE010'],
  ['Módulo fotovoltaico monocristalino de 430 Wp con marco negro, coplanar en el faldón a C/ Cerrillo, con anclaje a la correa','ud',M=>M.fv,205,''],
  ['Inversor monofásico de 3 kW para autoconsumo con monitorización','ud',1,850,''],
  ['Cableado solar, protecciones, puesta a tierra y conexión al cuadro general','ud',1,520,''],
  ['Legalización de la instalación de autoconsumo con compensación (RD 244/2019)','ud',1,350,'']]],
 ['Patio y cerramientos',[
  ['Muro de cerramiento del patio de 30 cm, 3,10 m de altura, con fábrica de bloque de hormigón','m²',M=>M.fence,38,''],
  ['Enfoscado fratasado M-10 en la cara interior del muro','m²',M=>M.fence,10.53,'E08EA090'],
  ['Pintura pétrea en la cara interior del muro','m²',M=>M.fence,8.85,'E15ES010'],
  ['Albardilla de hormigón prefabricado blanco','m',M=>M.fenceLen,13.38,'E11RAH010'],
  ['Umbral de piedra de 3 cm con goterón en las puertas del patio, para salvar los 12 cm de escalón','m',0.87+0.87+0.90,48,''],
  ['Solera de HA-25 de 10 cm bajo el solado del patio','m²',M=>M.terra,12.41,'E04SA010'],
  ['Solado de baldosa de barro beige claro de 30 × 30 cm con rodapié','m²',M=>M.terra,35.46,'E10ECB020'],
  ['Rebaje de acerado y bordillo para vado de vehículos, de 4,60 × 0,80 m, con alas laterales: demolición, solera y reposición','ud',1,480,''],
  ['Placa de vado permanente homologada, colocada (sin tasas municipales)','ud',1,35,'']]],
 ['Gestión de residuos',[['Gestión de residuos de construcción y demolición','ud',1,1100,'']]],
 ['Seguridad y salud',[['Medidas de seguridad y salud en obra','ud',1,1400,'']]],
 ['Control de calidad',[['Ensayos y control de calidad de materiales','ud',1,550,'']]],
 // mobiliario de cocina, calidad media, medido sobre el modelo: frente de ventana 2,26 m, lateral 2,04 m y frente de despensa 0,76 m de muebles bajos; despensa de 1,60 m
 ['Mobiliario',[
  ['Muebles bajos de cocina con puertas de madera lacada en gris pizarra, cajones y herrajes de cierre amortiguado, con zócalo continuo blanco','m',5.06,420,''],
  ['Despensa de suelo al falso techo con puertas lacadas y baldas regulables','m',1.60,800,''],
  ['Mueble columna lacado para frigorífico','ud',1,520,''],
  ['Encimera de cuarzo compacto blanco pulido de 2 cm con cantos y huecos','m',5.06,190,''],
  ['Fregadero de acero inoxidable de un seno con grifo extraíble','ud',1,220,''],
  ['Horno multifunción integrable, clase A','ud',1,450,''],
  ['Placa vitrocerámica de 60 cm','ud',1,300,''],
  ['Lavavajillas integrable de 60 cm','ud',1,480,''],
  ['Campana extractora mural y embellecedor del tubo de acero inoxidable, de 100 cm con salida al exterior','ud',1,390,''],
  ['Balda de madera maciza de tono rojizo claro, de 24 cm de fondo sobre escuadras de acero, a los lados de la campana (dos de 0,87 m y dos de 1,15 m)','ud',4,55,''],
  ['Panel de contrachapado de 18 mm para herramientas en la esquina de la cochera, atornillado a la pared, con ganchos y gavetas','m²',(TALL.za-TALL.z0+TALL.xb-TALL.x0)*(TALL.y1-TALL.y0),46,''],
  ['Balda de esquina de madera de 30 mm y 40 cm de salida, a 2 m de altura, con escuadras de acero','m',TALL.za-TALL.z0+TALL.xb-TALL.x0-TALL.d,48,''],
  ['Puerta corredera telescópica de la cocina, de cinco hojas de vidrio con perfil de aluminio (hueco de 2,64 × 2,70 m), con carril de techo, colocada','ud',1,2350,''],
  ['Lámina fija con el acabado de los muebles de cocina, de 0,35 × 2,70 m, delante de la corredera recogida','ud',1,165,''],
  ['Armario empotrado del dormitorio de 2,47 m, de suelo a falso techo','m',2.47,480,''],
  ['Armario alto lacado prolongando la despensa sobre el frigorífico y la encimera, hasta la pared','m',1.36,260,'']]],
 ['Toldos',[
  ['Toldo de palillería motorizado con lona acrílica y estructura de aluminio lacado blanco, en el patio, con las guías ancladas con placas a la fachada y al muro opuesto, sin perfil frontal','m²',M=>M.awning||0,95,'']]]];
const PA_CONS=()=>12.75*PW-0.90*3.03;   // altillo construido: contorno exterior del cuerpo de dos alturas menos el hueco de la escalera
const hSanL=()=>{try{const T=hTrees(); return ['res','plu'].reduce((s,k)=>s+T[k].slice(1).filter(n=>n.kind!=='app').reduce((q,n)=>q+hLenH(n.p0,n.pts),0),0);}catch(e){return 70;}}, hSanN=()=>{try{const T=hTrees(); return T.res.filter(n=>n.tp==='Y').length+T.plu.filter(n=>n.tp==='Y'&&n.arq!=='Y1').length;}catch(e){return 7;}};
let BM, BMm;
// «Punto mínimo habitable»: planta baja terminada; el altillo queda con la losa y la barandilla, sin pavimento, pintura ni mobiliario; sin toldo ni fotovoltaica
const MINR={'Revestimientos y falsos techos':['F','M','M','M','M','M'],'Solados':'M','Electricidad y telecomunicaciones':['F','F','F','F','F','F','F','F','F','F','F','F','F',0,0,0,0],'Toldos':0};
// «Completo sin exterior»: sin toldo ni solado del patio (queda la solera)
const NOEXR={'Toldos':0,'Patio y cerramientos':d=>/^Solado de baldosa/.test(d)?0:'F'};
const BMODES={full:'Presupuesto completo',noext:'Presupuesto completo sin exterior',min:'Punto mínimo habitable'};
let bMode='full'; try{const v=localStorage.getItem('rc24v-budmode'); if(v==='min'||v==='noext') bMode=v;}catch(e){}
BM=computeM(); BMm=computeM('main');
const BKEY='rc24v-precios-juntaex2021';
let bOver={}; try{bOver=JSON.parse(localStorage.getItem(BKEY)||'{}')||{};}catch(e){bOver={};}
const bPct={gg:13,bi:6,iva:10,act:0,imp:0,...(bOver._pct||{})};   // actualización de precios e imprevistos: 0 % por defecto
const code=(i,j)=>String(i+1).padStart(2,'0')+(j==null?'':'.'+String(j+1).padStart(2,'0'));
function bCalc(mode='full'){let pem=0; const ch=BUD.map(([name,items],i)=>{let t=0; const rows=items.map(([d,u,m,p0,jx],j)=>{const c=code(i,j), rr=MINR[name], nr=NOEXR[name], rule=mode==='full'?'F':mode==='noext'?(nr===undefined?'F':typeof nr==='function'?nr(items[j].od||d):nr):rr===undefined?'F':Array.isArray(rr)?(rr[j]??'M'):rr, src=rule==='M'?BMm:BM, q=rule===0?0:rule==='V'?Math.round((MEAS.park||0)*100)/100:typeof m==='function'?Math.round(m(src)*100)/100:Math.round(m*100)/100, p=jx?Math.round(p0*(1+bPct.act/100)*100)/100:p0, pr=bOver[c]??p, imp=Math.round(q*pr*100)/100; t+=imp; return {c,d,u,q,auto:typeof m==='function',pr,base:p,imp,jx};}).filter(r=>mode==='full'||r.q>0); pem+=t; return {c:code(i),name,t,rows};}).filter(c=>c.rows.length);
  const gg=Math.round(pem*bPct.gg)/100, bi=Math.round(pem*bPct.bi)/100, pec=pem+gg+bi, iva=Math.round(pec*bPct.iva)/100;
  const viv=ch.filter(c=>!/^Patio/.test(c.name)).reduce((a,c)=>a+c.t,0);
  const allRows=ch.flatMap(c=>c.rows); return {mode,ch,pem,gg,bi,pec,iva,tot:pec+iva,imp:Math.round((pec+iva)*bPct.imp)/100,totImp:pec+iva+Math.round((pec+iva)*bPct.imp)/100,viv,nJx:allRows.filter(r=>r.jx).length,nAll:allRows.length};}
const budEl=$('bud');
function bRender(){const R=bCalc(bMode), RF=bMode!=='full'?bCalc('full'):R, open=new Set([...budEl.querySelectorAll('details[open]')].map(d=>d.dataset.c));
  const esc=t=>String(t).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  budEl.innerHTML=`<div class="bhead"><div><h2>Presupuesto de ejecución</h2></div><button class="btn" id="budClose" aria-label="Cerrar presupuesto">Cerrar</button></div>
  <div class="bmode" role="group" aria-label="Alcance del presupuesto"><button data-m="full" aria-pressed="${bMode==='full'}">Presupuesto completo</button><button data-m="noext" aria-pressed="${bMode==='noext'}">Completo sin exterior</button><button data-m="min" aria-pressed="${bMode==='min'}">Punto mínimo habitable</button></div>
  ${bMode==='noext'?`<div class="bminote"><b>Presupuesto completo sin exterior</b> · la vivienda completa con su mobiliario y los muros del patio. Se quitan el toldo y el solado del patio, que queda con la solera de hormigón. Respecto al completo son <b>${eur(RF.tot-R.tot)}</b> menos con IVA (total completo ${eur(RF.tot)}).</div>`:''}
  ${bMode==='min'?`<div class="bminote"><b>Punto mínimo habitable</b> · lo mínimo para entrar a vivir y terminar el resto más adelante.<ul><li><b>Planta baja terminada</b>, con todas sus instalaciones, cocina y baños.</li><li><b>Altillo en bruto</b>: losa de hormigón, escalera y barandilla; sin pavimento, sin pintura y con su iluminación sin contar aparte.</li><li><b>Sin fotovoltaica ni toldo.</b> El patio queda cerrado y solado.</li></ul>Para terminar después faltarían <b>${eur(RF.tot-R.tot)}</b> con IVA.</div>`:''}
  <p class="bsub">Precios de la <b>Base de Precios de la Construcción de la Junta de Extremadura</b> en ${R.nJx} de ${R.nAll} partidas; el resto, marcadas como «estimado», no tienen partida equivalente en la base · las mediciones salen de la geometría del modelo y se recalculan cuando cambia la vivienda · el macetón y el mobiliario del patio quedan fuera del presupuesto</p>
  <div class="bmeas">Actualización de los precios de la base a hoy: <input type="number" step="0.5" min="0" data-p="act" value="${bPct.act}" aria-label="Actualización de precios %" style="width:52px;font:inherit;text-align:right;border:1px solid var(--line);border-radius:5px;padding:1px 4px"> % · se aplica solo a las partidas con código de la base</div>
  <div class="bsum"><div><span>Ejecución material (PEM)</span><b>${eur(R.pem)}</b></div><div><span>Contrata sin IVA</span><b>${eur(R.pec)}</b></div>
   <div class="tot"><span>${bMode==='min'?'Mínimo habitable con IVA':bMode==='noext'?'Completo sin exterior con IVA':'Total con IVA'}</span><b>${eur(R.tot)}</b></div><div><span>Contrata + IVA por m² construido${bMode==='min'?' (vivienda total)':''}</span><b>${fmt(R.tot/BM.built,0)} €/m²</b><small style="display:block;font-size:11px;color:var(--mut);margin-top:2px">Vivienda sola, sin el patio: ${fmt(R.viv*(1+(bPct.gg+bPct.bi)/100)*(1+bPct.iva/100)/BM.built,0)} €/m²</small></div></div>
  <div class="bmeas">Medido en el modelo: <b>${fmt(BM.built,1)} m²</b> construidos (planta baja ${fmt(BM.pb,1)} m² + altillo ${fmt(PA_CONS(),1)} m²) · fachadas netas <b>${fmt(BM.fac,1)} m²</b> · tabiquería <b>${fmt(BM.part,1)} m²</b> · ventanas <b>${fmt(BM.win,1)} m²</b> y balconeras <b>${fmt(BM.balc,1)} m²</b> · cubierta <b>${fmt(BM.roof,1)} m²</b> · <b>${BM.nPil}</b> pilares de ladrillo, <b>${fmt(BM.cgNW+BM.cg50+BM.cg25,1)} m</b> de cargaderos y <b>${fmt(BM.kgV+BM.kgP+BM.kgC,0)} kg</b> de acero laminado · muros del patio <b>${fmt(BM.fence,1)} m²</b></div>
  ${R.ch.map(c=>`<details data-c="${c.c}"${open.has(c.c)?' open':''}><summary><span class="c">${c.c}</span><span>${esc(c.name)}</span><span class="i">${eur(c.t)}</span></summary>
   <div class="btw"><table class="bt"><thead><tr><th>Código</th><th>Ref. JUNTAEX</th><th>Partida</th><th>Ud</th><th class="n">Medición</th><th class="n">Precio €</th><th class="n">Importe</th></tr></thead><tbody>
   ${c.rows.map(r=>`<tr><td>${r.c}</td><td>${r.jx?`<span class="jx">${r.jx.replace("+"," + ")}</span>`:'<span class="est">estimado</span>'}</td><td>${esc(r.d)}</td><td class="u">${r.u}</td><td class="n">${fmt(r.q)}${r.auto?'<span class="auto" title="Calculado a partir del modelo">MODELO</span>':''}</td>
    <td class="n"><input type="number" step="0.01" min="0" data-c="${r.c}" value="${r.pr}" class="${r.pr!==r.base?'chg':''}" aria-label="Precio de ${r.c}"></td><td class="n">${eur(r.imp)}</td></tr>`).join('')}
   </tbody></table></div></details>`).join('')}
  <table class="btot"><tr class="k"><td>Presupuesto de ejecución material (PEM)</td><td>${eur(R.pem)}</td></tr>
   <tr><td>Gastos generales (<input type="number" step="0.5" min="0" data-p="gg" value="${bPct.gg}" aria-label="Gastos generales %"> %)</td><td>${eur(R.gg)}</td></tr>
   <tr><td>Beneficio industrial (<input type="number" step="0.5" min="0" data-p="bi" value="${bPct.bi}" aria-label="Beneficio industrial %"> %)</td><td>${eur(R.bi)}</td></tr>
   <tr class="k"><td>Presupuesto de ejecución por contrata, sin IVA</td><td>${eur(R.pec)}</td></tr>
   <tr><td>IVA (<input type="number" step="1" min="0" data-p="iva" value="${bPct.iva}" aria-label="IVA %"> %)</td><td>${eur(R.iva)}</td></tr>
   <tr class="f"><td>Total con IVA</td><td>${eur(R.tot)}</td></tr>
   <tr><td>Imprevistos (<input type="number" step="0.5" min="0" data-p="imp" value="${bPct.imp}" aria-label="Imprevistos %"> %) · reserva, no forma parte del contrato</td><td>${eur(R.imp)}</td></tr>
   <tr class="k"><td>Total con imprevistos</td><td>${eur(R.totImp)}</td></tr></table>
  <div class="btns"><button class="btn" id="budXlsx" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Exportar a hoja de cálculo (.xlsx)</button><button class="btn" id="budBc3" title="Formato FIEBDC-3 para Presto, Arquímedes, TCQ y similares">Exportar a BC3</button><button class="btn" id="medXlsx">Mediciones sin precios (.xlsx)</button><button class="btn" id="medPdf">Mediciones sin precios (PDF)</button><button class="btn" id="budReset">Restablecer precios</button></div>
  <div class="bnote">Los precios que cambies se guardan solo en este navegador. No incluye:<ul><li>mobiliario suelto (el de cocina y el armario del dormitorio sí están)</li><li>derribos: el solar se supone libre de construcciones</li><li>honorarios técnicos (8–12 % del PEM), licencia e ICIO (≈5 %) y acometidas de las compañías</li><li>imprevistos (conviene reservar un 10 %)</li></ul>El gas natural no se usa: la calefacción y el ACS van con bomba de calor.</div>`;
  $('budClose').onclick=()=>toggleBud(false);
  budEl.querySelectorAll('.bmode button').forEach(b=>b.onclick=()=>{bMode=b.dataset.m; try{localStorage.setItem('rc24v-budmode',bMode);}catch(e){} bRender();});
  $('budXlsx').onclick=exportBudXlsx; $('budBc3').onclick=exportBc3; $('medXlsx').onclick=exportMedXlsx; $('medPdf').onclick=exportMedPdf;
  if(typeof HIDE!=='undefined'&&HIDE.includes('pre')){   // archivo exportado sin precios: el presupuesto se muestra como mediciones para pedir ofertas
    budEl.querySelector('h2').textContent='Mediciones del proyecto';
    const sb=budEl.querySelector('.bsub'); if(sb) sb.innerHTML='Mediciones obtenidas de la geometría del modelo, <b>sin precios</b>, para pedir ofertas. Descárgalas en hoja de cálculo o en PDF para que cada empresa rellene sus precios.';
    budEl.querySelectorAll('.bsum,.btot,#budReset,#budXlsx,input[data-p="act"]').forEach(e=>{const m=e.closest('.bmeas'); (m&&e.dataset.p==='act'?m:e).remove();});
    budEl.querySelectorAll('table.bt tr').forEach(tr=>{const cs=tr.children; for(const i of [6,5]) if(cs[i]) cs[i].remove();});
    budEl.querySelectorAll('details[data-c]').forEach(d=>{const c=R.ch.find(x=>x.c===d.dataset.c), i=d.querySelector('summary .i'); if(c&&i) i.textContent=c.rows.length+' partidas';});
    const mn=budEl.querySelector('.bminote'); if(mn){const ul=mn.querySelector('ul'); while(ul&&ul.nextSibling) ul.nextSibling.remove();}
    const nt=budEl.querySelector('.bnote'); if(nt) nt.innerHTML='Las mediciones salen del modelo 3D y deben comprobarse sobre el proyecto de ejecución.';}
  $('budReset').onclick=()=>{bOver={}; bPct.gg=13; bPct.bi=6; bPct.iva=10; bPct.act=0; bPct.imp=0; bSave(); bRender();};}
function bSave(){try{localStorage.setItem(BKEY,JSON.stringify({...bOver,_pct:{...bPct}}));}catch(e){}}
budEl.addEventListener('change',e=>{const t=e.target; if(t.dataset.c){const v=parseFloat(t.value); if(isFinite(v)&&v>=0) bOver[t.dataset.c]=v; else delete bOver[t.dataset.c];}
  else if(t.dataset.p){const v=parseFloat(t.value); if(isFinite(v)&&v>=0) bPct[t.dataset.p]=v;} else return; bSave(); bRender();});
function toggleBud(on){budEl.hidden=!on; $('budBtn').setAttribute('aria-expanded',on); if(on) bRender(); try{localStorage.setItem('rc24v-bud',on?'1':'0')}catch(e){}}
$('budBtn').onclick=()=>toggleBud(budEl.hidden);

// ===================== Exportación a hoja de cálculo (.xlsx) =====================
async function xlsxLib(){if(!window.XLSX) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'); return window.XLSX;}
async function saveFile(fname,blob,kind){if(PDFX.collect&&kind==='.pdf'){PDFX.collect.push({fname,blob}); return;}   // exportación conjunta: se guarda para unir
  const direct=()=>{const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);};
  let dl=PDFX.dl; if(!dl&&window.claude&&window.claude.use){try{dl=await window.claude.use('downloads');}catch(e){}}
  if(!dl){direct(); return;}
  try{await dl.save({filename:fname,data:blob});}
  catch(e){const c=e&&e.code; if(c==='declined') return; try{direct();}catch(_){}
    alertBox(c==='extension_not_enabled'||c==='rejected_extension'?`Esta vista de Claude no permite guardar archivos ${kind}; se ha intentado la descarga directa del navegador (${fname}).`:`No se pudo guardar el archivo (${c||e.message||e}); se ha intentado la descarga directa del navegador.`);}}
const XE='#,##0.00 "€"', XN='#,##0.00', XP='0.0 "%"';
const xc=(v,z)=>typeof v==='number'?{t:'n',v,z:z||XN}:v;           // celda numérica con formato
const xf=(f,v,z)=>({t:'n',f,v:v||0,z:z||XE});                       // celda con fórmula
function xStamp(){const d=new Date(), p=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}`;}
function budSheet(X,mode){const R=bCalc(mode), A=[], col=n=>String.fromCharCode(65+n);
  A.push([mode==='min'?'Presupuesto · punto mínimo habitable':mode==='noext'?'Presupuesto · completo sin exterior':'Presupuesto de ejecución · vivienda completa']);
  A.push(['Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey (Badajoz) · Base de Precios de la Junta de Extremadura y precios estimados']);
  A.push([]); A.push(['Código','Ref. JUNTAEX','Partida','Ud','Medición','Precio unitario','Importe']);
  const chRows=[];
  for(const c of R.ch){const r0=A.length+1; A.push([c.c,'',c.name.toUpperCase(),'','','',null]); chRows.push(r0);
    const first=A.length+1; for(const r of c.rows){const rr=A.length+1; A.push([r.c,r.jx||'estimado',r.d,r.u,xc(r.q),xc(r.pr,XE),xf(`E${rr}*F${rr}`,r.imp)]);}
    const last=A.length; A[r0-1][6]=xf(last>=first?`SUM(G${first}:G${last})`:'0',c.t);}
  A.push([]); const pem=A.length+1; A.push(['','','Presupuesto de ejecución material (PEM)','','','',xf(chRows.map(r=>'G'+r).join('+'),R.pem)]);
  const gg=A.length+1; A.push(['','','Gastos generales','%','',xc(bPct.gg,XN),xf(`G${pem}*F${gg}/100`,R.gg)]);
  const bi=A.length+1; A.push(['','','Beneficio industrial','%','',xc(bPct.bi,XN),xf(`G${pem}*F${bi}/100`,R.bi)]);
  const pec=A.length+1; A.push(['','','Presupuesto de ejecución por contrata, sin IVA','','','',xf(`G${pem}+G${gg}+G${bi}`,R.pec)]);
  const iva=A.length+1; A.push(['','','IVA','%','',xc(bPct.iva,XN),xf(`G${pec}*F${iva}/100`,R.iva)]);
  const trow=A.length+1; A.push(['','',mode==='min'?'TOTAL PUNTO MÍNIMO HABITABLE CON IVA':'TOTAL CON IVA','','','',xf(`G${pec}+G${iva}`,R.tot)]);
  const irow=A.length+1; A.push(['','','Imprevistos (reserva, no forma parte del contrato)','%','',xc(bPct.imp,XN),xf(`G${trow}*F${irow}/100`,R.imp)]);
  A.push(['','','TOTAL CON IMPREVISTOS','','','',xf(`G${trow}+G${irow}`,R.totImp)]);
  A.push([]); A.push(['','','Mediciones tomadas del modelo 3D. Cambia mediciones, precios o porcentajes y los importes se recalculan.']);
  const ws=X.utils.aoa_to_sheet(A); ws['!cols']=[{wch:8},{wch:14},{wch:78},{wch:5},{wch:11},{wch:14},{wch:15}];
  ws['!merges']=[{s:{r:0,c:0},e:{r:0,c:6}},{s:{r:1,c:0},e:{r:1,c:6}}]; return ws;}
// ---------- mediciones sin precios, para pedir ofertas ----------
function medSheet(X,mode){const R=bCalc(mode), A=[], chRows=[];
  A.push([mode==='min'?'Mediciones para oferta · punto mínimo habitable':mode==='noext'?'Mediciones para oferta · completo sin exterior':'Mediciones para oferta · vivienda completa']);
  A.push(['Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey (Badajoz) · mediciones del modelo 3D; el ofertante rellena los precios unitarios (columna F)']);
  A.push(['Empresa ofertante:','','','Fecha:','','Validez de la oferta:']); A.push([]); A.push(['Código','Ref. JUNTAEX','Partida','Ud','Medición','Precio unitario','Importe']);
  for(const c of R.ch){const r0=A.length+1; A.push([c.c,'',c.name.toUpperCase(),'','','',null]); chRows.push(r0);
    const first=A.length+1; for(const r of c.rows){const rr=A.length+1; A.push([r.c,r.jx||'',r.d,r.u,xc(r.q),'',xf(`E${rr}*F${rr}`,0,XE)]);}
    const last=A.length; A[r0-1][6]=xf(last>=first?`SUM(G${first}:G${last})`:'0',0,XE);}
  A.push([]); const pem=A.length+1; A.push(['','','Presupuesto de ejecución material (PEM)','','','',xf(chRows.map(r=>'G'+r).join('+'),0,XE)]);
  const gg=A.length+1; A.push(['','','Gastos generales','%','','',xf(`G${pem}*F${gg}/100`,0,XE)]);
  const bi=A.length+1; A.push(['','','Beneficio industrial','%','','',xf(`G${pem}*F${bi}/100`,0,XE)]);
  const pec=A.length+1; A.push(['','','Presupuesto de ejecución por contrata, sin IVA','','','',xf(`G${pem}+G${gg}+G${bi}`,0,XE)]);
  const iva=A.length+1; A.push(['','','IVA','%','','',xf(`G${pec}*F${iva}/100`,0,XE)]);
  A.push(['','','TOTAL DE LA OFERTA CON IVA','','','',xf(`G${pec}+G${iva}`,0,XE)]);
  const ws=X.utils.aoa_to_sheet(A); ws['!cols']=[{wch:8},{wch:14},{wch:70},{wch:5},{wch:11},{wch:14},{wch:15}]; return ws;}
async function exportMedXlsx(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando las mediciones…');
  try{const X=await xlsxLib(), wb=X.utils.book_new(); X.utils.book_append_sheet(wb,medSheet(X,'full'),'Mediciones'); X.utils.book_append_sheet(wb,medSheet(X,'noext'),'Completo sin exterior'); X.utils.book_append_sheet(wb,medSheet(X,'min'),'Mínimo habitable'); X.utils.book_append_sheet(wb,supSheet(X),'Superficies');
    const out=X.write(wb,{bookType:'xlsx',type:'array'}); pdfMsg(null);
    await saveFile(`${FN}_mediciones_sin_precios_${xStamp()}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'.xlsx');}
  catch(e){alertBox('No se pudo crear la hoja de mediciones: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
async function exportMedPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando las mediciones sin precios…');
  try{const jsPDF=await pdfLibs(), doc=new jsPDF({unit:'mm',format:'a4',compress:true}), ACC=[47,95,138], R=bCalc('full'), TITLE='Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey';
    const foot=()=>{const W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight(); doc.setFontSize(7); doc.setTextColor(120); doc.text('Mediciones para oferta · C/ Cerrillo 24 · Cabeza del Buey',12,H-7); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,W-12,H-7,{align:'right'}); doc.setTextColor(0);};
    doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.text('Mediciones para oferta',12,17); doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(80);
    doc.text(pdfSafe(TITLE),12,23); doc.text(doc.splitTextToSize(pdfSafe(`Mediciones obtenidas del modelo 3D (${R.nAll} partidas en ${R.ch.length} capítulos). El ofertante indica el precio unitario y el importe de cada partida, el total de cada capítulo y el resumen final. Las partidas con referencia JUNTAEX siguen la descripción de la Base de Precios de la Construcción de la Junta de Extremadura.`),186),12,28); doc.setTextColor(0);
    doc.autoTable({startY:38,body:[['Empresa ofertante','','CIF',''],['Persona de contacto','','Teléfono / correo',''],['Fecha de la oferta','','Validez','']],theme:'grid',styles:{font:'helvetica',fontSize:8.5,cellPadding:2.2,lineColor:[200,196,188],lineWidth:0.15},columnStyles:{0:{fontStyle:'bold',cellWidth:36,fillColor:[246,244,240]},1:{cellWidth:62},2:{fontStyle:'bold',cellWidth:30,fillColor:[246,244,240]},3:{cellWidth:'auto'}},margin:{left:12,right:12}});
    const body=[]; for(const c of R.ch){body.push([{content:c.c+'  '+pdfSafe(c.name.toUpperCase()),colSpan:5,styles:{fontStyle:'bold',fillColor:[246,240,232]}},{content:'',styles:{fillColor:[246,240,232]}},{content:'',styles:{fillColor:[246,240,232]}}]);
      for(const r of c.rows) body.push([r.c,r.jx||'',pdfSafe(r.d),r.u,fmt(r.q),'','']);
      body.push([{content:'Total capítulo '+c.c,colSpan:6,styles:{halign:'right',fontStyle:'bold'}},'']);}
    doc.autoTable({startY:doc.lastAutoTable.finalY+5,head:[['Código','Ref. JUNTAEX','Partida','Ud','Medición','Precio €','Importe €']],body,theme:'grid',
      styles:{font:'helvetica',fontSize:7.2,cellPadding:1.3,lineColor:[220,214,205],lineWidth:0.1,valign:'top'},headStyles:{fillColor:ACC,textColor:255,fontSize:7.5},
      columnStyles:{0:{cellWidth:13},1:{cellWidth:20,fontSize:6.5},2:{cellWidth:'auto'},3:{cellWidth:9,halign:'center'},4:{cellWidth:17,halign:'right'},5:{cellWidth:20},6:{cellWidth:22}},margin:{left:12,right:12,top:14,bottom:14},didDrawPage:foot});
    let y=doc.lastAutoTable.finalY+8; if(y>225){doc.addPage(); y=20;}
    doc.autoTable({startY:y,theme:'grid',styles:{fontSize:9,cellPadding:2,lineColor:[200,196,188],lineWidth:0.15},columnStyles:{0:{fontStyle:'bold'},1:{cellWidth:45}},margin:{left:70,right:12},
      body:[['Presupuesto de ejecución material (PEM)',''],['Gastos generales ( ___ %)',''],['Beneficio industrial ( ___ %)',''],['Presupuesto de ejecución por contrata, sin IVA',''],['IVA ( ___ %)',''],[{content:'TOTAL DE LA OFERTA CON IVA',styles:{fillColor:[255,247,241]}},{content:'',styles:{fillColor:[255,247,241]}}]],didDrawPage:foot});
    y=doc.lastAutoTable.finalY+14; if(y>262){doc.addPage(); y=24;} doc.setFontSize(8.5); doc.text('Firma y sello del ofertante:',12,y); doc.setDrawColor(150); doc.line(60,y+12,140,y+12); foot();
    pdfMsg(null); await saveFile(`${FN}_mediciones_sin_precios_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF de mediciones: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
async function exportBudXlsx(){if(typeof HIDE!=='undefined'&&HIDE.includes('pre')) return exportMedXlsx(); if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando la hoja de cálculo…');
  try{const X=await xlsxLib(), wb=X.utils.book_new();
    X.utils.book_append_sheet(wb,budSheet(X,'full'),'Presupuesto completo'); X.utils.book_append_sheet(wb,budSheet(X,'noext'),'Completo sin exterior'); X.utils.book_append_sheet(wb,budSheet(X,'min'),'Punto mínimo habitable');
    if(OFS.ofs.length) X.utils.book_append_sheet(wb,ofSheet(X),'Licitación'); X.utils.book_append_sheet(wb,supSheet(X),'Superficies');
    const out=X.write(wb,{bookType:'xlsx',type:'array'}); pdfMsg(null);
    await saveFile(`${FN}_presupuesto_${xStamp()}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'.xlsx');}
  catch(e){alertBox('No se pudo crear la hoja de cálculo: '+(e.message||e));}
  finally{pdfMsg(null); PDFX.busy=false;}}
// ===================== Paneles laterales: registro común, ofertas, superficies y normativa =====================
const SIDE={};   // id del panel → función abrir/cerrar; al abrir uno se cierran los demás
function sideOpen(id){for(const k in SIDE) if(k!==id) SIDE[k](false);}
SIDE.bud=on=>{if(!on&&!budEl.hidden) toggleBud(false);};
$('budBtn').addEventListener('click',()=>{if(!budEl.hidden) sideOpen('bud');});
function regSide(id,btn,render){const el=$(id), tog=on=>{el.hidden=!on; $(btn).setAttribute('aria-expanded',on); if(on){sideOpen(id); render();}}; SIDE[id]=tog; $(btn).onclick=()=>tog(el.hidden); return tog;}
const escH=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// ---------- licitación por lotes y comparador de ofertas ----------
// Lotes: paquetes de contratación a los que se asignan los capítulos. Seguridad y salud y gestión de residuos van siempre con el contratista principal.
// Ofertas: cada una pertenece a un lote; se adjudica una por lote y entre todas forman la oferta combinada.
const OKEY='rc24-licitacion';
const LIC_FORCED=/seguridad y salud|gesti[oó]n de residuos/i;
function licDef(){const L=[['L1','Contratista principal: obra civil y albañilería',true],['L2','Carpintería exterior'],['L3','Carpintería interior'],['L4','Instalaciones'],['L6','Mobiliario de cocina y electrodomésticos'],['L7','Cerrajería'],['L8','Toldos'],['L9','Calefacción y ACS']];
  const asg={}, rule=[[/^cerrajer/i,'L7'],[/^toldos/i,'L8'],[/^calefacci/i,'L9'],[/carpinter[ií]a exterior/i,'L2'],[/carpinter[ií]a interior/i,'L3'],[/fontaner|climatizaci|electricidad/i,'L4'],[/mobiliario/i,'L6']];
  BUD.forEach(([name],i)=>{const c=String(i+1).padStart(2,'0'), r=rule.find(([re])=>re.test(name)); asg[c]=r?r[1]:'L1';});
  return {lotes:L.map(([id,n,main])=>({id,n,main:!!main})),asg,ofs:[],adj:{}};}
let OFS=null; try{const o=JSON.parse(localStorage.getItem(OKEY)||'null'); if(o&&Array.isArray(o.lotes)&&o.lotes.length) OFS=o;}catch(e){}
if(!OFS) OFS=licDef();
{const ci=BUD.findIndex(b=>b[0]==='Mobiliario'), c=String(ci+1).padStart(2,'0'); if(ci>=0&&!OFS.asg[c]){if(!OFS.lotes.some(l=>l.id==='L6')) OFS.lotes.push({id:'L6',n:'Mobiliario de cocina y electrodomésticos',main:false}); OFS.asg[c]='L6';}}   // lote propio para el mobiliario
OFS.ofs=OFS.ofs||[]; OFS.adj=OFS.adj||{}; OFS.asg=OFS.asg||{}; OFS.lv=OFS.lv||{};
// cerrajería exterior, toldos y calefacción con ACS, cada uno a su lote (se busca el lote por su nombre y, si no existe, se crea); se aplica una sola vez
if(!OFS.mig2){for(const [cap,re,nm] of [[/^cerrajer[ií]a exterior$/i,/^\s*(lote\s+(de\s+)?)?cerrajer/i,'Cerrajería'],[/^toldos$/i,/^\s*(lote\s+(de\s+)?)?toldo/i,'Toldos'],[/^calefacci/i,/^\s*(lote\s+(de\s+)?)?calefacci/i,'Calefacción y ACS']]){
   const ci=BUD.findIndex(b=>cap.test(b[0])); if(ci<0) continue; let l=OFS.lotes.find(x=>re.test(x.n)); if(!l){l={id:'L'+nm.slice(0,3)+Date.now().toString(36),n:nm,main:false}; OFS.lotes.push(l);} OFS.asg[String(ci+1).padStart(2,'0')]=l.id;}
 OFS.mig2=true; try{localStorage.setItem(OKEY,JSON.stringify(OFS));}catch(e){}}
// estado de cada oferta: recibida → seleccionada → adjudicada → contratada (la de mayor estado de cada lote sustituye al presupuesto)
const EST=['recibida','seleccionada','adjudicada','contratada'], ESTL={recibida:'Recibida',seleccionada:'Seleccionada',adjudicada:'Adjudicada',contratada:'Contratada',presupuesto:'Presupuesto'}, erank=e=>Math.max(0,EST.indexOf(e));
for(const o of OFS.ofs) if(!o.est) o.est=OFS.adj[o.lote]===o.id?'adjudicada':'recibida'; OFS.adj={};
function licGov(lid){return OFS.ofs.filter(o=>o.lote===lid&&erank(o.est)>=1).sort((a,b)=>erank(b.est)-erank(a.est))[0]||null;}
const stBadge=e=>`<span class="stb st-${e}">${ESTL[e]||e}</span>`;
function licChapters(){const M=ofModel(); return M.caps.map(c=>{const lid=lotOf(c), l=OFS.lotes.find(x=>x.id===lid), o=licGov(lid), v=o?effCap(o,c).v:c.v, r=o?(+o.iva||0):bPct.iva;
  return {c:c.c,n:c.n,lote:l?l.n:'',st:o?o.est:'presupuesto',lic:o?(o.n||'Licitante sin nombre'):'—',mv:c.v,pec:v,iva:v*r/100,tot:v*(1+r/100)};});}
const LKEY='rc24-lic-escenarios';
let LSCN=[]; {const emb=LSCN; let loc=null; try{loc=JSON.parse(localStorage.getItem(LKEY)||'null');}catch(e){} if(Array.isArray(loc)){const key=sc=>sc.n+'|'+(sc.t||''), seen=new Set(loc.map(key)); LSCN=loc.concat(emb.filter(sc=>!seen.has(key(sc))));}}
let lCur=-1; try{lCur=+(localStorage.getItem(LKEY+'-actual')??-1);}catch(e){} if(!(lCur>=0&&lCur<LSCN.length)) lCur=-1; let lSel=lCur>=0?lCur:0;
const lscnSave=()=>{try{localStorage.setItem(LKEY,JSON.stringify(LSCN)); localStorage.setItem(LKEY+'-actual',String(lCur));}catch(e){}};
function lscnBar(){const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])), cur=LSCN[lCur], dirty=cur?JSON.stringify(cur.ofs)!==JSON.stringify(OFS):false, dis=LSCN.length?'':' disabled';
  return `<div class="scnbar" role="group" aria-label="Escenarios de licitación guardados">
   <label>Escenario de licitación <select id="lscnSel">${LSCN.length?'':'<option value="-1">— No hay escenarios guardados —</option>'}${LSCN.map((sc,j)=>`<option value="${j}"${j===lSel?' selected':''}>${esc(sc.n)}${sc.t?' · '+esc(sc.t):''}</option>`).join('')}</select></label>
   <button class="btn" id="lscnLoad"${dis}>Cargar</button><button class="btn" id="lscnOver"${dis}>Guardar cambios en el seleccionado</button><button class="btn" id="lscnDup"${dis}>Duplicar</button><button class="btn" id="lscnDel"${dis}>Borrar</button>
   <span style="flex-basis:100%;height:0"></span>
   <input type="text" id="lscnName" placeholder="Nombre del escenario" aria-label="Nombre del escenario de licitación"><button class="btn" id="lscnAdd" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Guardar como nuevo</button><button class="btn" id="lscnRen"${dis}>Renombrar el seleccionado</button>
   <span class="scnst">${cur?`Escenario cargado: <b>${esc(cur.n)}</b>${dirty?' · <span style="color:#a3261a">con cambios sin guardar</span>':' · sin cambios'}`:'Licitación sin guardar como escenario.'} Cada escenario guarda lotes, asignación de capítulos y ofertas con sus importes y estados. Se guardan en este navegador y se incluyen en el HTML exportado.</span></div>`;}
function lscnWire(){const stamp=()=>new Date().toLocaleString('es-ES',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}), snap=()=>JSON.parse(JSON.stringify(OFS));
  const load=j=>{const sc=LSCN[j]; if(!sc) return; OFS=JSON.parse(JSON.stringify(sc.ofs)); OFS.ofs=OFS.ofs||[]; OFS.adj=OFS.adj||{}; OFS.asg=OFS.asg||{}; OFS.lv=OFS.lv||{}; lCur=lSel=j; lscnSave(); oSave(); oRender();};
  $('lscnSel').onchange=e=>{lSel=+e.target.value;};
  $('lscnLoad').onclick=()=>load(lSel);
  $('lscnAdd').onclick=()=>{const n=($('lscnName').value||'').trim()||'Licitación '+(LSCN.length+1); LSCN.push({n,ofs:snap(),t:stamp()}); lCur=lSel=LSCN.length-1; lscnSave(); oRender();};
  $('lscnOver').onclick=()=>{const sc=LSCN[lSel]; if(!sc) return; sc.ofs=snap(); sc.t=stamp(); lCur=lSel; lscnSave(); oRender();};
  $('lscnDup').onclick=()=>{const sc=LSCN[lSel]; if(!sc) return; LSCN.splice(lSel+1,0,{...JSON.parse(JSON.stringify(sc)),n:sc.n+' (copia)',t:stamp()}); if(lCur>lSel) lCur++; lSel++; lscnSave(); oRender();};
  $('lscnRen').onclick=()=>{const sc=LSCN[lSel], n=($('lscnName').value||'').trim(); if(!sc) return; if(!n){$('lscnName').focus(); $('lscnName').placeholder='Escribe aquí el nuevo nombre'; return;} sc.n=n; lscnSave(); oRender();};
  {const b=$('lscnDel'); b.onclick=()=>{if(!LSCN[lSel]) return; if(b.dataset.arm){LSCN.splice(lSel,1); if(lCur===lSel) lCur=-1; else if(lCur>lSel) lCur--; lSel=Math.max(0,Math.min(lSel,LSCN.length-1)); lscnSave(); oRender(); return;}
    b.dataset.arm='1'; b.textContent='¿Borrar «'+LSCN[lSel].n+'»? Pulsa otra vez'; b.style.borderColor='#a3261a'; b.style.color='#a3261a'; setTimeout(()=>{if(b.isConnected){delete b.dataset.arm; b.textContent='Borrar'; b.style.borderColor=''; b.style.color='';}},4000);};}}
const oSave=()=>{try{localStorage.setItem(OKEY,JSON.stringify(OFS));}catch(e){} if(typeof window.__finRefresh==='function') window.__finRefresh();};   // el estudio financiero se actualiza con cada cambio de ofertas o lotes
function ofModel(){const R=bCalc('full'), k=1+(bPct.gg+bPct.bi)/100; return {R,k,caps:R.ch.map(c=>({c:c.c,n:c.name,v:c.t*k,rows:(c.rows||[]).map(r=>({c:r.c,d:r.d,u:r.u,q:r.q,p:r.pr*k,v:r.imp*k}))})),pec:R.pec,tot:R.tot};}
// importe de un capítulo en una oferta: si se han cargado precios por partida, suma precio × medición del modelo; si no, el importe global del capítulo
function effCap(o,c){const it=o.items||{}, set=r=>it[r.c]!=null&&it[r.c]!=='', has=c.rows.some(set);
  return has?{v:c.rows.reduce((s,r)=>s+(+it[r.c]||0)*r.q,0),par:true,miss:c.rows.filter(r=>!set(r)).length}:{v:+(o.caps||{})[c.c]||0,par:false,miss:0};}
const licLv=lid=>(OFS.lv||{})[lid]==='par'?'par':'cap';
const licMain=()=>(OFS.lotes.find(l=>l.main)||OFS.lotes[0]);
function lotOf(c){const m=licMain(); if(LIC_FORCED.test(c.n)) return m.id; const id=OFS.asg[c.c]; return OFS.lotes.some(l=>l.id===id)?id:m.id;}
function lotCaps(lid,M=ofModel()){return M.caps.filter(c=>lotOf(c)===lid);}
function ofTotal(o,M=ofModel()){const pec=lotCaps(o.lote,M).reduce((s,c)=>s+effCap(o,c).v,0), iva=pec*(+o.iva||0)/100; return {pec,iva,tot:pec+iva};}
function licCombo(){const M=ofModel(), lots=OFS.lotes.map(l=>{const caps=lotCaps(l.id,M), mp=caps.reduce((s,c)=>s+c.v,0), o=licGov(l.id);
    if(o){const t=ofTotal(o,M); return {l,o,est:false,mp,pec:t.pec,iva:t.iva,tot:t.tot,D:+o.D||0};}
    return {l,o:null,est:true,mp,pec:mp,iva:mp*bPct.iva/100,tot:mp*(1+bPct.iva/100),D:0};}).filter(x=>x.mp>0||x.o);
  const pec=lots.reduce((s,x)=>s+x.pec,0), iva=lots.reduce((s,x)=>s+x.iva,0), main=lots.find(x=>x.l.main);
  return {lots,pec,iva,tot:pec+iva,mtot:M.tot,nAdj:lots.filter(x=>!x.est).length,nSt:Object.fromEntries(EST.slice(1).map(e=>[e,lots.filter(x=>x.o&&x.o.est===e).length])),nLots:lots.length,D:(main&&main.D)||Math.max(0,...lots.map(x=>x.D)),n:'Presupuesto por lotes con ofertas'};}
const ofeEl=$('ofe');
function oRender(){const M=ofModel(), K=licCombo(), hasFin=typeof FS!=='undefined', mainL=licMain();
  const pct=(v,ref)=>{if(!ref||!v) return ''; const d=(v-ref)/ref*100; return `<small class="od" style="color:${d>2?'#a3261a':d<-2?'#2f6b4a':'#69707a'}">${d>0?'+':''}${fmt(d,1)} %</small>`;};
  const lotTot=lid=>lotCaps(lid,M).reduce((s,c)=>s+c.v,0);
  const ofHead=(o,l)=>{const j=OFS.ofs.indexOf(o); return `<th class="n oc"><input type="text" data-of="${j}" data-x="n" value="${escH(o.n)}" placeholder="Nombre del licitante" aria-label="Nombre del licitante" style="width:130px;text-align:left;font-weight:600">
       <div class="ofm">IVA <input type="number" step="1" data-of="${j}" data-x="iva" value="${o.iva}" style="width:40px"> % · plazo <input type="number" step="1" min="0" data-of="${j}" data-x="D" value="${o.D||''}" placeholder="—" style="width:40px"> m</div>
       <div class="ofm">Total <input type="number" step="500" data-of="${j}" data-x="glob" value="${o.glob||''}" placeholder="sin IVA" style="width:80px"> <button class="btn" data-orep="${j}">Repartir</button></div>
       <div class="ofm">Estado <select data-of="${j}" data-x="est" class="sts st-${o.est}" style="text-align:left">${EST.map((e,k)=>`<option value="${e}"${o.est===e?' selected':''}${k>erank(o.est)+1?' disabled':''}>${ESTL[e]}</option>`).join('')}</select> <button class="btn" data-odel="${j}" aria-label="Quitar oferta">✕</button></div></th>`;};
  const lotBlock=l=>{const caps=lotCaps(l.id,M), O=OFS.ofs.filter(o=>o.lote===l.id), T=O.map(o=>ofTotal(o,M)), mp=lotTot(l.id), best=T.length?Math.min(...T.map(t=>t.tot||Infinity)):0, lv=licLv(l.id);
    const tog=`<span class="bmode lvm" role="group" aria-label="Nivel de comparación"><button data-lv="${l.id}:cap" aria-pressed="${lv==='cap'}">Capítulos</button><button data-lv="${l.id}:par" aria-pressed="${lv==='par'}">Partidas</button></span>`;
    const foot=`<tr class="otk"><td colspan="${lv==='par'?4:1}">Total sin IVA</td><td class="n">${eur(mp)}</td>${T.map(t=>`<td class="n">${eur(t.pec)} ${pct(t.pec,mp)}</td>`).join('')}</tr>
      <tr class="otk"><td colspan="${lv==='par'?4:1}">Total con IVA</td><td class="n">${eur(mp*(1+bPct.iva/100))}</td>${T.map((t,k)=>`<td class="n" style="${t.tot===best&&O.length>1?'background:#e8f2ec':''}${licGov(l.id)===O[k]?';outline:2px solid #2f5f8a;outline-offset:-2px':''}">${eur(t.tot)}${t.tot===best&&O.length>1?' <small style="color:#2f6b4a">la más baja</small>':''}</td>`).join('')}</tr>`;
    let body;
    if(lv==='cap') body=`<thead><tr><th>Capítulo</th><th class="n">Modelo</th>${O.map(o=>ofHead(o,l)).join('')}</tr></thead><tbody>
      ${caps.map(c=>`<tr><td>${c.c} · ${escH(c.n)}</td><td class="n">${eur(c.v)}</td>${O.map(o=>{const j=OFS.ofs.indexOf(o), e=effCap(o,c);
        return e.par?`<td class="n">${eur(e.v)} ${pct(e.v,c.v)}<br><small style="color:var(--mut)">cargado por partidas${e.miss?` · ${e.miss} sin precio`:''}</small></td>`
          :`<td class="n"><input type="number" step="100" data-of="${j}" data-c="${c.c}" value="${e.v||''}" style="width:92px"> ${pct(e.v,c.v)}</td>`;}).join('')}</tr>`).join('')}${foot}</tbody>`;
    else body=`<thead><tr><th>Partida</th><th>Ud</th><th class="n">Medición</th><th class="n">Precio modelo</th><th class="n">Importe modelo</th>${O.map(o=>ofHead(o,l)).join('')}</tr></thead><tbody>
      ${caps.map(c=>`<tr class="otk"><td colspan="4">${c.c} · ${escH(c.n)}</td><td class="n">${eur(c.v)}</td>${O.map(o=>{const e=effCap(o,c); return `<td class="n">${eur(e.v)} ${pct(e.v,c.v)}${!e.par&&e.v?'<br><small style="color:var(--mut);font-weight:400">importe global del capítulo</small>':e.miss&&e.par?`<br><small style="color:#9a6a2a;font-weight:400">${e.miss} partidas sin precio</small>`:''}</td>`;}).join('')}</tr>
        ${c.rows.map(r=>`<tr><td><span style="color:var(--mut)">${r.c}</span> ${escH(r.d)}</td><td class="u">${r.u}</td><td class="n">${fmt(r.q)}</td><td class="n">${fmt(r.p)}</td><td class="n">${eur(r.v)}</td>${O.map(o=>{const j=OFS.ofs.indexOf(o), pv=(o.items||{})[r.c], has=pv!=null&&pv!=='';
          return `<td class="n"><input type="number" step="0.01" data-of="${j}" data-it="${r.c}" value="${has?pv:''}" placeholder="€/${r.u}" style="width:78px" aria-label="Precio unitario ${r.c}"> ${has?pct(+pv,r.p):''}${has?`<br><small style="color:var(--mut)">${eur(+pv*r.q)}</small>`:''}</td>`;}).join('')}</tr>`).join('')}`).join('')}${foot}</tbody>`;
    return `<div class="lotb"><div class="loth"><b>${escH(l.n)}</b>${l.main?' <span class="lmain">contratista principal</span>':''} <span style="color:var(--mut)">· modelo ${eur(mp)} sin IVA · ${caps.length} capítulos</span> ${caps.length?tog:''} <button class="btn" data-oadd="${l.id}" style="margin-left:auto;border-color:var(--acc);color:var(--acc)">Añadir oferta a este lote</button></div>
     ${!caps.length?'<p class="bsub">Este lote no tiene capítulos asignados.</p>':!O.length?'<p class="bsub" style="margin:6px 0 0">Sin ofertas todavía.</p>':`${lv==='par'?'<p class="bsub" style="margin:6px 0 4px">Introduce el precio unitario de cada ofertante (sin IVA). El importe se calcula con la medición del modelo y se compara con el precio del modelo a nivel de contrata.</p>':''}<div class="btw"><table class="bt ot">${body}</table></div>`}</div>`;};
  ofeEl.innerHTML=`<div class="bhead"><div><h2>Licitación y ofertas</h2></div><button class="btn" id="ofeClose">Cerrar</button></div>
  ${lscnBar()}
  <p class="bsub">La obra se divide en lotes de contratación. Cada lote recibe ofertas de distintos licitantes, que avanzan de recibida a seleccionada, adjudicada y contratada; la más avanzada de cada lote sustituye al presupuesto en el estudio financiero. Importes del modelo: ejecución por contrata (con gastos generales y beneficio industrial), sin IVA.</p>
  <h3 class="fh">1. Lotes de licitación</h3>
  <div class="btw"><table class="bt" style="min-width:560px"><thead><tr><th>Lote</th><th>Contratista principal</th><th class="n">Capítulos</th><th class="n">Importe del modelo</th><th></th></tr></thead><tbody>
   ${OFS.lotes.map((l,j)=>`<tr><td><input type="text" data-lot="${j}" value="${escH(l.n)}" style="width:100%;min-width:220px;text-align:left"></td><td><label style="cursor:pointer"><input type="radio" name="lmain" data-lmain="${j}"${l.main?' checked':''}> ${l.main?'Sí':''}</label></td>
    <td class="n">${lotCaps(l.id,M).length}</td><td class="n">${eur(lotTot(l.id))}</td><td>${l.main?'':`<button class="btn" data-ldel="${j}" aria-label="Quitar lote">✕</button>`}</td></tr>`).join('')}</tbody></table></div>
  <div class="btns"><button class="btn" id="lotAdd">Añadir lote</button><button class="btn" id="licReset">Restablecer lotes por defecto</button></div>
  <h3 class="fh">Asignación de capítulos a lotes</h3>
  <div class="btw"><table class="bt" style="min-width:560px"><thead><tr><th>Capítulo</th><th class="n">Importe del modelo</th><th>Lote</th></tr></thead><tbody>
   ${M.caps.map(c=>{const f=LIC_FORCED.test(c.n), lid=lotOf(c); return `<tr><td>${c.c} · ${escH(c.n)}</td><td class="n">${eur(c.v)}</td><td>${f?`<span class="lmain">${escH(mainL.n)}</span> <small style="color:var(--mut)">siempre con el contratista principal</small>`:`<select data-asg="${c.c}" style="text-align:left;max-width:320px">${OFS.lotes.map(l=>`<option value="${l.id}"${l.id===lid?' selected':''}>${escH(l.n)}</option>`).join('')}</select>`}</td></tr>`;}).join('')}</tbody></table></div>
  <h3 class="fh">2. Ofertas por lote</h3>
  <p class="bsub">Los porcentajes comparan con el modelo: rojo, más cara; verde, más barata. En cada lote eliges el nivel: <b>Capítulos</b> (un importe por capítulo) o <b>Partidas</b> (precio unitario por partida, sobre las mediciones del modelo). Un mismo ofertante puede tener unos capítulos por partidas y otros con importe global. Si solo da un total, escríbelo en «Total» y pulsa «Repartir»: se distribuye en proporción al modelo, por capítulos o por partidas según el nivel elegido.</p>
  ${OFS.lotes.map(lotBlock).join('')}
  <h3 class="fh">3. Presupuesto por lotes con ofertas</h3>
  <div class="btw"><table class="bt" style="min-width:600px"><thead><tr><th>Lote</th><th>Estado</th><th>Licitante</th><th class="n">Sin IVA</th><th class="n">IVA</th><th class="n">Con IVA</th><th class="n">Frente al modelo</th></tr></thead><tbody>
   ${K.lots.map(x=>`<tr><td>${escH(x.l.n)}</td><td>${stBadge(x.o?x.o.est:'presupuesto')}</td><td>${x.est?'<span style="color:var(--mut)">importe del presupuesto</span>':escH(x.o.n||'Licitante sin nombre')+(x.D?` <small style="color:var(--mut)">· ${x.D} meses</small>`:'')}</td><td class="n">${eur(x.pec)}</td><td class="n">${eur(x.iva)}</td><td class="n">${eur(x.tot)}</td><td class="n">${x.est?'':pct(x.pec,x.mp)}</td></tr>`).join('')}
   <tr class="otk"><td>Total</td><td colspan="2" style="font-weight:400">${EST.slice(1).map(e=>K.nSt[e]+' '+ESTL[e].toLowerCase()+(K.nSt[e]===1?'':'s')).join(' · ')} · ${K.nLots-K.nAdj} con presupuesto</td><td class="n">${eur(K.pec)}</td><td class="n">${eur(K.iva)}</td><td class="n">${eur(K.tot)}</td><td class="n">${pct(K.tot,K.mtot)}</td></tr></tbody></table></div>
  <div class="bnote">Cada lote toma el importe de su oferta contratada; si no la hay, el de la adjudicada; si no, el de la seleccionada; y si no hay ninguna, el del presupuesto. Solo una oferta por lote puede estar seleccionada, adjudicada o contratada: al avanzar una, las demás vuelven a «Recibida». El estudio financiero usa siempre este presupuesto por lotes. El plazo de obra es el de la oferta del contratista principal, si lo indica; si no, el mayor de los demás lotes. Comprueba que cada oferta incluye lo mismo que los capítulos de su lote antes de comparar.</div>`;
  $('ofeClose').onclick=()=>SIDE.ofe(false); lscnWire();
  $('lotAdd').onclick=()=>{OFS.lotes.push({id:'L'+Date.now().toString(36),n:'Nuevo lote',main:false}); oSave(); oRender();};
  $('licReset').onclick=()=>{const d=licDef(); OFS.lotes=d.lotes; OFS.asg=d.asg; OFS.ofs=OFS.ofs.filter(o=>d.lotes.some(l=>l.id===o.lote)); for(const k in OFS.adj) if(!d.lotes.some(l=>l.id===k)) delete OFS.adj[k]; oSave(); oRender();};
  ofeEl.querySelectorAll('[data-ldel]').forEach(b=>b.onclick=()=>{const l=OFS.lotes[+b.dataset.ldel]; OFS.lotes.splice(+b.dataset.ldel,1); OFS.ofs=OFS.ofs.filter(o=>o.lote!==l.id); delete OFS.adj[l.id]; for(const c in OFS.asg) if(OFS.asg[c]===l.id) OFS.asg[c]=licMain().id; oSave(); oRender();});
  ofeEl.querySelectorAll('[data-oadd]').forEach(b=>b.onclick=()=>{const n=OFS.ofs.filter(o=>o.lote===b.dataset.oadd).length; OFS.ofs.push({id:'of'+Date.now().toString(36),lote:b.dataset.oadd,n:'',est:'recibida',iva:10,D:'',caps:{}}); oSave(); oRender();});
  ofeEl.querySelectorAll('[data-odel]').forEach(b=>b.onclick=()=>{const o=OFS.ofs[+b.dataset.odel]; OFS.ofs.splice(+b.dataset.odel,1); if(OFS.adj[o.lote]===o.id) delete OFS.adj[o.lote]; oSave(); oRender();});
  ofeEl.querySelectorAll('[data-orep]').forEach(b=>b.onclick=()=>{const o=OFS.ofs[+b.dataset.orep], g=+o.glob||0, caps=lotCaps(o.lote,M), mp=caps.reduce((s,c)=>s+c.v,0); if(!g||!mp) return; o.caps=o.caps||{}; o.items=o.items||{};
    for(const c of caps){if(licLv(o.lote)==='par'){delete o.caps[c.c]; for(const r of c.rows) o.items[r.c]=Math.round(r.p*g/mp*100)/100;} else {o.caps[c.c]=Math.round(g*c.v/mp*100)/100; for(const r of c.rows) delete o.items[r.c];}} oSave(); oRender();});
  ofeEl.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{const [lid,v]=b.dataset.lv.split(':'); OFS.lv[lid]=v; oSave(); oRender();});
  if($('licUse')) $('licUse').onclick=()=>{FS.src='of'; fSave(); oRender();};}
ofeEl.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.lot!=null) OFS.lotes[+t.dataset.lot].n=t.value;
  else if(t.dataset.lmain!=null) OFS.lotes.forEach((l,j)=>l.main=j===+t.dataset.lmain);
  else if(t.dataset.asg) OFS.asg[t.dataset.asg]=t.value;
  else if(t.dataset.of!=null){const o=OFS.ofs[+t.dataset.of];
    if(t.dataset.c){o.caps=o.caps||{}; const v=parseFloat(t.value); if(isFinite(v)&&v>=0) o.caps[t.dataset.c]=v; else delete o.caps[t.dataset.c];}
    else if(t.dataset.it){o.items=o.items||{}; const v=parseFloat(t.value); if(isFinite(v)&&v>=0) o.items[t.dataset.it]=v; else delete o.items[t.dataset.it];}
    else if(t.dataset.x==='n') o.n=t.value;
    else if(t.dataset.x==='est'){o.est=t.value; if(erank(o.est)>=1) for(const x of OFS.ofs) if(x!==o&&x.lote===o.lote&&erank(x.est)>=1) x.est='recibida';}   // solo una oferta por lote en curso de contratación
    else o[t.dataset.x]=t.value===''?'':Math.max(0,+t.value||0);}
  else return; oSave(); oRender();});
regSide('ofe','ofeBtn',oRender);
function ofSheet(X){const M=ofModel(), K=licCombo(), A=[['Licitación por lotes · ejecución por contrata sin IVA'],[],['Asignación de capítulos'],['Capítulo','Importe del modelo','Lote']];
  for(const c of M.caps) A.push([c.c+' · '+c.n,xc(c.v,XE),(OFS.lotes.find(l=>l.id===lotOf(c))||{}).n||'']);
  for(const l of OFS.lotes){const caps=lotCaps(l.id,M), O=OFS.ofs.filter(o=>o.lote===l.id); if(!caps.length) continue;
    A.push([]); A.push(['Lote: '+l.n+(l.main?' (contratista principal)':'')]); A.push(['Capítulo','Modelo',...O.map(o=>(o.n||'Licitante sin nombre')+' · '+ESTL[o.est])]); const r0=A.length+1;
    if(licLv(l.id)==='par'){for(const c of caps){A.push([c.c+' · '+c.n.toUpperCase(),xc(c.v,XE),...O.map(o=>xc(effCap(o,c).v,XE))]); for(const r of c.rows) A.push(['   '+r.c+' '+r.d+' ('+fmt(r.q)+' '+r.u+' × '+fmt(r.p)+')',xc(r.v,XE),...O.map(o=>{const pv=(o.items||{})[r.c]; return pv!=null&&pv!==''?xc(+pv*r.q,XE):'';})]);}}
    else for(const c of caps) A.push([c.c+' · '+c.n,xc(c.v,XE),...O.map(o=>xc(effCap(o,c).v,XE))]);
    A.push(['Total sin IVA',xc(caps.reduce((s,c)=>s+c.v,0),XE),...O.map(o=>xc(ofTotal(o,M).pec,XE))]);
    A.push(['Total con IVA',xc(caps.reduce((s,c)=>s+c.v,0)*(1+bPct.iva/100),XE),...O.map(o=>xc(ofTotal(o,M).tot,XE))]);}
  A.push([]); A.push(['Presupuesto por lotes con ofertas']); A.push(['Lote','Licitante y estado','Sin IVA','IVA','Con IVA']); const k0=A.length+1;
  for(const x of K.lots) A.push([x.l.n,x.est?'Presupuesto (sin oferta)':(x.o.n||'Licitante sin nombre')+' · '+ESTL[x.o.est],xc(x.pec,XE),xc(x.iva,XE),xf(`C${A.length+1}+D${A.length+1}`,x.tot)]);
  const k1=A.length; A.push(['Total','',xf(`SUM(C${k0}:C${k1})`,K.pec),xf(`SUM(D${k0}:D${k1})`,K.iva),xf(`SUM(E${k0}:E${k1})`,K.tot)]);
  const ws=X.utils.aoa_to_sheet(A); ws['!cols']=[{wch:48},{wch:30},{wch:16},{wch:16},{wch:16},{wch:16},{wch:16}]; return ws;}
function supCalc(){const ar=r=>r.reduce((s,[a,b,c,d])=>s+(b-a)*(d-c),0), P={};
  for(const k of ['pb','pa']) P[k]=ROOM_AREAS[k].map(([n,r])=>({n,u:ar(r),minW:n==='Lavandería'?0.77:Math.min(...r.filter(([a,b,c,d])=>(b-a)*(d-c)>1.2).map(([a,b,c,d])=>Math.min(b-a,d-c)))}));
  const upb=P.pb.reduce((s,x)=>s+x.u,0), upa=P.pa.reduce((s,x)=>s+x.u,0), cpb=MEAS.foot.reduce((a,b)=>a+b,0), cpa=PA_CONS(), sol=PARCEL_A;
  return {P,upb,upa,cpb,cpa,ut:upb+upa,uv:upb-P.pb.find(x=>x.n==='Cochera').u,ct:cpb+cpa,sol};}
const supEl=$('sup');
function sRender(){const S=supCalc(), tb=k=>`<tr class="otk"><td colspan="2">${k==='pb'?'Planta baja':'Altillo'}</td></tr>${S.P[k].map(x=>`<tr><td>${x.n}</td><td class="n">${fmt(x.u,2)} m²</td></tr>`).join('')}
   <tr style="font-weight:600"><td>Superficie útil de ${k==='pb'?'planta baja':'altillo'}</td><td class="n">${fmt(k==='pb'?S.upb:S.upa,2)} m²</td></tr><tr><td>Superficie construida de ${k==='pb'?'planta baja':'altillo'}</td><td class="n">${fmt(k==='pb'?S.cpb:S.cpa,2)} m²</td></tr>`;
  supEl.innerHTML=`<div class="bhead"><div><h2>Cuadro de superficies</h2></div><div style="display:flex;gap:6px"><button class="btn" id="supXlsx" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Hoja de cálculo (.xlsx)</button><button class="btn" id="supClose">Cerrar</button></div></div>
  <p class="bsub">Superficies útiles por estancia medidas en el modelo de pared a pared. La cochera incluye la proyección de la escalera; el altillo descuenta su hueco y se mide entero, con 1,78 m de altura libre en el alero y 2,90 m en la cumbrera. El armario del dormitorio está incluido.</p>
  <div class="bsum"><div><span>Útil de vivienda en planta baja, sin cochera</span><b>${fmt(S.uv,2)} m²</b></div><div><span>Superficie útil total</span><b>${fmt(S.ut,2)} m²</b></div><div><span>Superficie construida total</span><b>${fmt(S.ct,2)} m²</b></div>
   <div><span>Parcela según el plano</span><b>${fmt(S.sol,2)} m²</b></div><div><span>Patio (útil)</span><b>${fmt(PATIO_A,2)} m²</b></div></div>
  <div class="btw"><table class="bt" style="min-width:0"><tbody>${tb('pb')}${tb('pa')}<tr class="otk"><td>Total útil</td><td class="n">${fmt(S.ut,2)} m²</td></tr><tr class="otk"><td>Total construida</td><td class="n">${fmt(S.ct,2)} m²</td></tr></tbody></table></div>
  <div class="bnote">Medido sobre el plano, no sobre el terreno. Para la memoria del proyecto conviene comprobar las dimensiones en un levantamiento del solar.</div>`;
  $('supClose').onclick=()=>SIDE.sup(false); $('supXlsx').onclick=exportSupXlsx;}
regSide('sup','supBtn',sRender);
regSide('est','estBtn',stRender);
// ---------- panel «Calidades»: formación de los elementos comunes y acabados de cada estancia, con alternativas que actualizan el presupuesto ----------
// La situación inicial es la del modelo. Las alternativas cambian la partida (descripción y precio) o trasladan la medición de la estancia a otra partida.
// Precios de las alternativas: estimados de mercado (no JUNTAEX); los que van como factor se aplican sobre el precio actual de la partida.
const CALKEY='rc24-calidades';
const CAL_EL=[
 {s:'Fachadas y cubierta'},
 {k:'facRev',t:'Acabado exterior de fachada',r:[/^Revoco de cal aérea en fachadas/],o:[
  {n:'Revoco de cal aérea liso, blanco de cal',i:'Revoco de cal aérea en dos capas sobre la fábrica, acabado liso fratasado fino en blanco de cal. Transpirable y tradicional de la zona.'},
  {n:'Mortero monocapa raspado, blanco',p:21.5,i:'Mortero monocapa coloreado en masa de 15 mm, acabado raspado. Más económico y rápido; menos transpirable que la cal.'},
  {n:'Enfoscado de cemento y pintura pétrea de siloxano',p:24,i:'Enfoscado maestreado de mortero de cemento y dos manos de pintura pétrea de siloxano blanca. Muy repintable; necesita mantenimiento cada 8–10 años.'},
  {n:'Estuco de cal tradicional bruñido',p:42,i:'Estuco de cal en tres capas, bruñido a llana. Acabado noble y duradero; mano de obra especializada.'},
  {n:'SATE: aislamiento exterior EPS 60 mm con acabado acrílico',p:68,i:'Aislamiento térmico por el exterior con placas de EPS grafitado de 60 mm, malla y acabado acrílico. Elimina puentes térmicos; engruesa la fachada 7 cm, que aquí crecen hacia dentro.'},
  {n:'Aplacado de piedra caliza de 2 cm',p:115,i:'Aplacado de piedra caliza abujardada de 2 cm recibida con adhesivo C2TE S1 y anclajes ocultos.'}]},
 {k:'facHoja',t:'Fábrica de la fachada a C/ Cerrillo',r:[/^Fachada a C\/ Cerrillo de 50 cm/],o:[
  {n:'Termoarcilla de 50 cm, muro de carga',i:'Muro estructural de bloque cerámico aligerado de 50 cm, con piezas especiales en jambas y esquinas y cargaderos de viguetas pretensadas.'},
  {n:'Ladrillo perforado, muro de carga de 50 cm',f:1.05,i:'Muro de carga de ladrillo perforado. Más resistente y pesado; aísla menos que la termoarcilla.'},
  {n:'Bloque de hormigón de 20 cm y hoja interior',f:0.85,i:'Más económico; peor comportamiento térmico, requiere más aislamiento.'}]},
 {k:'facAis',t:'Aislamiento y trasdosado interior de fachada',r:[/^Trasdosado autoportante \(70\+18\)/],o:[
  {n:'Trasdosado autoportante 70 + 18 con lana de roca',i:'Perfilería de 70 mm con lana de roca de 60 mm y placa de yeso laminado de 18 mm. Paso de instalaciones por la cámara.'},
  {n:'Trasdosado con doble placa (70 + 15 + 15) y lana mineral',f:1.3,i:'Con dos placas de 15 mm: más resistente a golpes y mejor aislamiento acústico.'},
  {n:'Trasdosado directo con placa y XPS de 40 mm',f:0.85,i:'Placa de yeso laminado con poliestireno extruido de 40 mm pegada a la fábrica. Ocupa menos; aísla menos y complica el paso de instalaciones.'},
  {n:'Celulosa insuflada en cámara y trasdosado de placa',f:1.15,i:'Aislamiento de celulosa insuflada en la cámara de 70 mm, con buena inercia térmica y acústica.'}]},
 {k:'cub',t:'Cubierta principal',r:[/^Cubierta principal de panel sándwich/],o:[
  {n:'Panel sándwich de poliuretano imitación teja, 50 mm',i:'Panel de doble chapa de acero lacada con perfil de teja y núcleo de poliuretano de 50 mm, atornillado a las correas. Imagen de teja con el peso de un panel.'},
  {n:'Panel sándwich imitación teja de 80 mm',f:1.25,d:'Cubierta principal de panel sándwich de poliuretano de 80 mm con acabado imitación teja, con remates y tornillería',i:'Mismo sistema con más aislamiento.'},
  {n:'Panel sándwich grecado de 50 mm',f:0.85,d:'Cubierta principal de panel sándwich de 50 mm, acabado grecado, con remates y tornillería',i:'Perfil trapecial, más económico y sin aspecto de teja.'},
  {n:'Teja cerámica curva sobre tablero y placa ondulada',f:2.1,d:'Cubierta principal de teja cerámica curva sobre placa ondulada, tablero y aislamiento, sobre las correas',i:'La cubierta tradicional. Pesa unas seis veces más: la estructura se recalcula al aplicar el cambio.'}]},
 {s:'Divisiones interiores'},
 {k:'tab',t:'Tabiquería de estancias secas',r:[/^Tabique autoportante \(15\+70\+15\)/],o:[
  {n:'Tabique autoportante 15 + 70 + 15 con aislamiento',i:'Perfilería de 70 mm, una placa de yeso laminado de 15 mm por cara y lana mineral de 60 mm en el alma.'},
  {n:'Tabique con doble placa por cara (2 × 13 + 70 + 2 × 13)',f:1.45,i:'Dos placas por cara: más rígido, permite colgar cargas y mejora el aislamiento acústico.'},
  {n:'Ladrillo hueco doble, guarnecido y enlucido de yeso',f:1.15,i:'Fábrica de ladrillo hueco doble de 7 cm con guarnecido y enlucido de yeso.'},
  {n:'Ladrillo cerámico de gran formato de 7 cm',f:0.95,i:'Pieza cerámica de gran formato recibida con pasta de yeso. Rápido y económico; requiere enlucido.'}]},
 {k:'tabH',t:'Tabiquería de zonas húmedas',r:[/^Tabique autoportante hidrófugo/],o:[
  {n:'Tabique autoportante hidrófugo 15H + 70 + 15H',i:'Placas hidrófugas (tipo H) en baños, cocina y lavandería, base para el alicatado.'},
  {n:'Tabique con doble placa hidrófuga por cara',f:1.45,i:'Dos placas hidrófugas por cara: más rígido para muebles suspendidos e inodoros murales.'},
  {n:'Ladrillo hueco doble enfoscado',f:1.15,i:'Fábrica de ladrillo hueco doble con enfoscado de mortero hidrófugo.'}]},
 {s:'Carpintería exterior'},
 {k:'vent',t:'Ventanas y puertas acristaladas al patio',r:[/^Ventana oscilobatiente de PVC/,/^Puerta balconera de PVC/,/^Puerta de PVC con vidrio translúcido/],o:[
  {n:'PVC color gris antracita RAL 7016',i:'Perfiles de PVC de 70 mm y 5 cámaras, foliados en gris antracita por las dos caras, herrajes oscilobatientes.'},
  {n:'PVC de gama alta (perfil de 82 mm, triple junta)',f:1.25,rep:[/de PVC/,'de PVC de gama alta (82 mm, triple junta)'],i:'Perfil de 82 mm y 6–7 cámaras con triple junta: más aislamiento y estanqueidad.'},
  {n:'Aluminio con rotura de puente térmico',f:1.2,rep:[/de PVC/,'de aluminio con rotura de puente térmico'],i:'Perfiles de aluminio lacado RAL 7016 con rotura de puente térmico de 24 mm. Perfiles más finos y más luz.'},
  {n:'Madera laminada de pino lacada',f:1.55,rep:[/de PVC/,'de madera laminada de pino'],i:'Madera laminada de 68 mm lacada en RAL 7016. Necesita lacado periódico.'},
  {n:'Mixta madera–aluminio',f:1.9,rep:[/de PVC/,'mixta de madera y aluminio'],i:'Madera por dentro y aluminio lacado por fuera.'}]},
 {k:'vid',t:'Vidrios',r:[/^Doble acristalamiento bajo emisivo 4\/12\/4/],o:[
  {n:'Doble acristalamiento bajo emisivo 4/12/4',i:'Vidrio exterior de 4 mm, cámara de 12 mm y vidrio interior bajo emisivo de 4 mm.'},
  {n:'4/16/4 bajo emisivo con argón y control solar',f:1.3,d:'Doble acristalamiento 4/16/4 bajo emisivo con control solar y cámara de argón',i:'Mejor aislamiento en invierno y menos calor en verano.'},
  {n:'Laminado acústico 4+4/16/4',f:1.8,d:'Doble acristalamiento acústico 4+4/16/4 bajo emisivo',i:'Más seguridad y menos ruido.'},
  {n:'Triple acristalamiento 4/12/4/12/4',f:2.2,d:'Triple acristalamiento 4/12/4/12/4 bajo emisivo con argón',i:'Tres vidrios y dos cámaras: máximo aislamiento, más peso.'}]},
 {k:'pers',t:'Persianas',r:[/^Persiana enrollable de aluminio térmico/],o:[
  {n:'Aluminio térmico lacado RAL 7016',i:'Lama de aluminio de 33 mm rellena de poliuretano, con guías y cajón.'},
  {n:'PVC',f:0.7,rep:[/de aluminio térmico lacado/,'de PVC'],i:'Más económica, menos resistente al sol y a los golpes.'},
  {n:'Aluminio extrusionado de seguridad',f:1.5,rep:[/de aluminio térmico lacado/,'de aluminio extrusionado de seguridad lacado'],i:'Lama extrusionada maciza, muy resistente a la intrusión.'}]},
 {k:'pEnt',t:'Puerta de entrada',r:[/^Puerta de entrada blindada/],o:[
  {n:'Blindada lacada en gris antracita RAL 7016',i:'Puerta blindada con chapa de acero interior, cerradura de seguridad de 3 puntos y bisagras antipalanca.'},
  {n:'Acorazada',f:1.8,d:'Puerta de entrada acorazada lacada en gris antracita RAL 7016',i:'Estructura y hoja de acero, grado de seguridad 3–4.'},
  {n:'Madera maciza de roble',f:1.5,d:'Puerta de entrada de madera maciza de roble con alma de acero',i:'Hoja maciza de roble barnizada con alma de seguridad.'},
  {n:'Aluminio con panel decorativo',f:1.2,d:'Puerta de entrada de aluminio con panel decorativo lacado RAL 7016',i:'Panel de aluminio con rotura de puente térmico.'}]},
 {k:'gar',t:'Puerta de la cochera',r:[/^Puerta seccional residencial/],o:[
  {n:'Seccional residencial lacada RAL 7016',i:'Paneles sándwich de 40 mm con acabado liso, con motor. No invade el acerado al abrir.'},
  {n:'Seccional con panel imitación madera',f:1.25,d:'Puerta seccional residencial de 3,00 × 2,60 m con panel imitación madera',i:'Acabado imitación madera.'},
  {n:'Basculante de chapa',f:0.6,d:'Puerta basculante de chapa de acero de 3,00 × 2,60 m lacada',i:'Más económica; ocupa espacio al abrir.'},
  {n:'Enrollable de lama de aluminio',f:0.85,d:'Puerta enrollable de lama de aluminio de 3,00 × 2,60 m lacada',i:'Libera el techo de la cochera; aísla menos.'}]},
 {s:'Carpintería interior y escalera'},
 {k:'pInt',t:'Puertas de paso',r:[/^Puerta de paso ciega chapada en madera clara/],o:[
  {n:'Madera clara, igual que el armario',i:'Hoja ciega chapada en madera clara barnizada, a juego con el armario empotrado del dormitorio, con precerco, tapajuntas y manillas de acero inoxidable.'},
  {n:'Madera clara, de suelo a techo',f:1.3,d:'Puerta de paso ciega chapada en madera clara de suelo a techo, sin tapajuntas',i:'Puertas altas sin dintel: más amplitud visual.'},
  {n:'Ciega lacada en blanco, serie media',f:0.714,d:'Puerta de paso ciega lacada en blanco, serie media',i:'Hoja ciega de DM lacada en blanco de 203 cm.'},
  {n:'Correderas en casoneto',f:1.3,d:'Puerta de paso corredera chapada en madera clara con casoneto empotrado',i:'La hoja se esconde dentro del tabique.'}]},
 {k:'bar',t:'Barandilla del altillo y pasamanos',r:[/^Barandilla de perfiles y barrotes verticales de acero/],o:[
  {n:'Perfiles y barrotes de acero',i:'Montantes, pasamanos y barrotes verticales de acero lacado en gris antracita: económica y resistente.'},
  {n:'Vidrio con pasamanos de acero',f:1.667,d:'Barandilla de vidrio y acero en el hueco del altillo y pasamanos de la escalera',i:'Vidrio laminado con pasamanos de acero lacado.'},
  {n:'Madera de roble y barrotes de acero',f:1.333,d:'Barandilla con pasamanos de roble y barrotes de acero lacado en el hueco del altillo y la escalera',i:'Pasamanos cálido al tacto.'}]},
 {k:'pel',t:'Peldaños de la escalera',r:[/^Peldaño de chapa de acero lagrimada de 4 mm/],o:[
  {n:'Chapa de acero lagrimada',i:'Chapa de 4 mm plegada y lacada, antideslizante y muy resistente; más ruidosa al pisar.'},
  {n:'Roble macizo de 4 cm',f:1.429,d:'Peldaño de madera maciza de roble de 4 cm',i:'Tablones de roble barnizado sobre zancas de acero.'},
  {n:'Pino laminado',f:0.857,d:'Peldaño de pino laminado de 4 cm barnizado',i:'Económico; se marca antes.'},
  {n:'Granito nacional',f:1.571,d:'Peldaño de granito nacional de 3 cm sobre bandeja de acero',i:'Pulido, con abocardado antideslizante.'}]},
 {s:'Exteriores'},
 {k:'balExt',t:'Solado del patio',r:[/^Solado de baldosa de barro beige/],o:[
  {n:'Baldosa de barro beige claro 30 × 30 con rodapié',i:'Baldosa de barro cocido beige claro de 30 × 30 cm recibida con mortero sobre solera, con rodapié.'},
  {n:'Barro cocido artesanal hecho a mano',f:1.5,d:'Solado de barro cocido artesanal de 30 × 30 cm con rodapié',i:'Piezas irregulares; requiere tratamiento hidrófugo.'},
  {n:'Gres porcelánico antideslizante C3 de 60 × 60',f:1.4,d:'Solado de gres porcelánico antideslizante C3 de 60 × 60 cm para exterior, con rodapié',i:'Sin mantenimiento y resistente a las heladas.'},
  {n:'Piedra natural (caliza) de 2 cm',f:2.0,d:'Solado de piedra caliza abujardada de 2 cm con rodapié',i:'Fresca al pie en verano.'},
  {n:'Hormigón impreso',f:0.8,d:'Pavimento de hormigón impreso en el patio',i:'Continuo y económico.'}]},
 {k:'coch',t:'Pavimento de la cochera',r:[/^Acabado de hormigón pulido/],o:[
  {n:'Hormigón pulido con endurecedor',i:'Fratasado mecánico de la solera con cuarzo y corindón.'},
  {n:'Pintura epoxi de dos componentes',f:1.4,d:'Pavimento de pintura epoxi en dos manos sobre la solera de la cochera',i:'Impermeable a aceites; se raya antes.'},
  {n:'Mortero epoxi multicapa antideslizante',f:3.2,d:'Pavimento multicapa epoxi antideslizante de 3 mm en la cochera',i:'Muy resistente a rodadura y manchas.'}]}];
// acabados de estancias: r = partida actual a la que pertenece la medición; sin r, la opción crea su propia partida
const CAL_F={psf:{n:'Losa de hormigón fratasada, sin pavimento',r:'psf',p:0,i:'La cara superior de la propia losa, fratasada; su coste está en el capítulo de estructura.'},lam:{n:'Laminado AC4 tono roble claro',r:'lam',i:'Laminado AC4 de 8 mm con lámina base, sobre recrecido de mortero.'},
 hyd:{n:'Gres porcelánico efecto baldosa hidráulica',r:'gres',i:'Gres porcelánico decorado imitación baldosa hidráulica, recibido con cemento cola.'},
 gres:{n:'Gres porcelánico liso de 40 × 40',r:'gres',i:'Gres porcelánico natural de 40 × 40 cm recibido con cemento cola.'},
 barroP:{n:'Baldosa de barro beige 30 × 30 (como el patio)',p:35.46,i:'La misma baldosa de barro beige claro del patio, con rodapié.'},
 vin:{n:'Vinílico SPC en lamas, 5 mm',p:28,i:'Lamas vinílicas rígidas impermeables con clic; cálidas y silenciosas.'},
 gmad:{n:'Gres porcelánico imitación madera 20 × 120',p:38,i:'Porcelánico rectificado efecto madera; apto para baños y suelo radiante.'},
 g120:{n:'Gres porcelánico gran formato 60 × 120',p:45,i:'Piezas rectificadas de gran formato con junta mínima.'},
 tar:{n:'Tarima flotante de roble, 14 mm',p:45,i:'Tarima multicapa con capa noble de roble de 3 mm, barnizada.'},
 parq:{n:'Parquet de roble macizo encolado',p:72,i:'Tablillas macizas de roble encoladas, lijadas y barnizadas in situ.'},
 hidr:{n:'Baldosa hidráulica auténtica 20 × 20',p:55,i:'Baldosa hidráulica de cemento hecha a molde; requiere tratamiento.'},
 micro:{n:'Microcemento continuo',p:65,i:'Revestimiento continuo de 3 mm sin juntas, sellado con barniz.'},
 barro:{n:'Barro cocido 30 × 30',p:40,i:'Baldosa de barro cocido tratada.'},
 marm:{n:'Mármol pulido',p:90,i:'Mármol nacional pulido en piezas de 60 × 40.'}};
const CAL_W={paint:{n:'Pintura plástica lisa mate',r:'paint',i:'Dos manos de pintura plástica lisa mate sobre placa de yeso.'},
 alic:{n:'Alicatado porcelánico 90 × 30 gris mate, hasta el techo',r:'alic',i:'Azulejo porcelánico rectificado gris mate colocado en horizontal con junta de 2 mm.'},
 alic120:{n:'Zócalo alicatado de 1,20 m y pintura encima',r:'alic120',i:'Alicatado porcelánico 90 × 30 gris mate hasta 1,20 m y pintura plástica blanca el resto.'},
 plaq:{n:'Plaqueta imitación ladrillo rojo',r:'brick',i:'Plaqueta cerámica imitación ladrillo visto rojo con cemento cola y rejuntada.'},
 col:{n:'Pintura plástica de color, lavable satinada',p:6.5,i:'Pintura de color lavable de acabado satinado.'},
 sil:{n:'Pintura mineral al silicato',p:8,i:'Pintura transpirable de base mineral, acabado mate profundo.'},
 pap:{n:'Papel pintado vinílico',p:18,i:'Papel vinílico lavable sobre imprimación.'},
 estu:{n:'Estuco de cal (veneciano)',p:35,i:'Estuco de cal pulido en varias capas.'},
 micro:{n:'Microcemento',p:55,i:'Revestimiento continuo impermeable, apto para duchas.'},
 cer:{n:'Azulejo cerámico de pasta blanca 30 × 60',p:28,i:'Azulejo cerámico brillo o mate de 30 × 60 cm.'},
 mad:{n:'Revestimiento de listones de madera',p:75,i:'Listones de madera de roble sobre rastrel.'},
 pie:{n:'Plaqueta de piedra natural',p:70,i:'Plaqueta de piedra natural de 2–3 cm.'}};
const CAL_C={ft:{n:'Falso techo de placa de yeso laminado, pintado',r:'ft',i:'Placa de yeso laminado de 13 mm sobre perfilería colgada y pintura plástica blanca.'},
 pan:{n:'Panel de cubierta visto, cara interior lacada en blanco',p:0,i:'La cara inferior del panel sándwich, las correas, la cercha y los pórticos quedan a la vista.'},
 enl:{n:'Losa vista, pintada de blanco',p:0,i:'La cara inferior de la losa del altillo queda vista a 3,50 m, pintada de blanco.'},
 fth:{n:'Falso techo de placa hidrófuga, pintado',p:30,i:'Placa de yeso laminado hidrófuga (tipo H) y pintura antimoho.'},
 reg:{n:'Falso techo registrable de 60 × 60',p:18,i:'Placas desmontables sobre perfilería vista; acceso a instalaciones.'},
 lis:{n:'Falso techo de listones de madera',p:65,i:'Listones de madera de pino o roble sobre rastrel, con fieltro acústico.'},
 vig:{n:'Vigas de madera vistas decorativas y pintura',p:45,i:'Vigas de madera maciza decorativas bajo el techo pintado.'},
 micro:{n:'Microcemento',p:40,i:'Revestimiento continuo de microcemento.'}};
// estancias: nombre del cuadro de superficies, planta, altura libre para la medición de paredes, rectángulo del alicatado y acabados del modelo
const CAL_R=[['Salón y comedor','pb',2.73,null,'lam','paint','ft'],['Cocina','pb',2.73,'g12.5_5.36','hyd','alic','ft'],['Dormitorio','pb',2.73,null,'lam','paint','ft'],['Distribuidor','pb',2.73,null,'lam','paint','ft'],
 ['Baño 1','pb',2.73,'g8.8_3.24','hyd','alic','ft'],['Baño 2','pb',2.73,'g16.15_5.36','hyd','alic','ft'],['Lavandería','pb',2.73,'g17.9_5.36','gres','alic120','ft'],['Altillo','pa',1.78,null,'psf','paint','pan']];
function calFacTxt(){const n=k=>{const e=CAL_EL.find(x=>x.k===k), o=e.o[+((CAL0.el||{})[k]||0)]||e.o[0]; return o.n.charAt(0).toLowerCase()+o.n.slice(1);}; return n('facHoja')+'; '+n('facAis')+'; '+n('facRev');}
const CAL_PK=['facRev','facHoja','facAis','cub','vent','vid'];   // calidades que cambian el modelo, la estructura o las instalaciones
function calPending(){const a=CALS.el||{}, b=CAL0.el||{}; return CAL_PK.some(k=>+(a[k]||0)!==+(b[k]||0));}
// ---- acabados elegidos en Calidades, dibujados en el modelo: suelos, paredes y techos de cada estancia (en vivo, sin recargar) ----
const CALV={pb:new THREE.Group(), pa:new THREE.Group(), cp:new THREE.Group(), cu:new THREE.Group(), mats:new Map()}; CALV.pb.name='calidades pb'; CALV.pa.name='calidades pa';
G.ground.add(CALV.pb); G.upper.add(CALV.pa); G.fceil.add(CALV.cp); G.roofMain.add(CALV.cu);
const CALV_FM={psf:TM.psf,lam:TM.parq,hyd:TM.hydK,gres:TM.ceram,barroP:TM.terra,vin:TM.parq,gmad:TM.parq,g120:TM.ceram,tar:TM.parq,parq:TM.parq,hidr:TM.hydK,micro:'#bdb8af',barro:TM.terra,marm:TM.stone};
const CALV_WM={paint:'#d4d5d3',alic:'tile',alic120:'tile',plaq:'brick',col:'#e7d8bf',sil:'#efe7d8',pap:'#e4dccb',estu:'#e9e3d7',micro:'#c9c4bb',cer:'ceram',mad:'parq',pie:'stone'};
const CALV_CM={ft:'#f6f5f2',pan:'#e8e9e6',enl:'#f6f5f2',fth:'#f2f3f2',reg:'#eeeeec',lis:'parq',vig:'#f6f5f2',micro:'#cbc6be'};
function calvMat(k,clip,col){const key=k+'|'+(clip?(clip===chamClip?'g':'u'):'')+'|'+(col||''); if(CALV.mats.has(key)) return CALV.mats.get(key); let m;
  const TK=k==='brick'?brickM:TM[k];
  if(k==='tile'||TK){let tx=k==='tile'?CAL_TILE_TX:TPM.get(TK).tex; if(tx&&tx.wrapS!==THREE.RepeatWrapping){tx=tx.clone(); tx.wrapS=tx.wrapT=THREE.RepeatWrapping; tx.needsUpdate=true;} m=new THREE.MeshStandardMaterial({map:tx,roughness:k==='tile'?0.88:0.6,metalness:0});}
  else m=new THREE.MeshStandardMaterial({color:k,roughness:k==='#bdb8af'||k==='#c9c4bb'||k==='#cbc6be'?0.55:0.92,metalness:0,envMapIntensity:0.35});   // mismo brillo que las paredes del modelo, para que un mismo RAL se vea igual
  m.envMapIntensity=0.35;
  m.polygonOffset=true; m.polygonOffsetFactor=-2; m.polygonOffsetUnits=-2;   // siempre por delante del acabado original
  if(col) m.color.set(col);
  if(clip){m.clippingPlanes=[clip]; m.clipShadows=true;} m.userData.tsc=k==='tile'?[1/0.9,1/0.6]:TK?[TPM.get(TK).scale,TPM.get(TK).scale]:[1,1]; CALV.mats.set(key,m); return m;}
function calvQuad(g,side,c0,u0,u1,y0,y1,m,inward){if(u1-u0<0.01||y1-y0<0.01) return; const pt=(u,y)=>side==='z'?[u,y,c0]:[c0,y,u], [su,sv]=m.userData.tsc;
  const A=pt(u0,y0), B=pt(u1,y0), C=pt(u1,y1), D=pt(u0,y1), flip=(side==='z')!==(inward>0), ge=new THREE.BufferGeometry();
  const P=flip?[...A,...C,...B,...A,...D,...C]:[...A,...B,...C,...A,...C,...D], U=flip?[u0,y0,u1,y1,u1,y0,u0,y0,u0,y1,u1,y1]:[u0,y0,u1,y0,u1,y1,u0,y0,u1,y1,u0,y1];
  ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(U.map((v,i)=>v*(i%2?sv:su)),2)); ge.computeVertexNormals();
  const me=new THREE.Mesh(ge,m); me.receiveShadow=true; me.userData.noCol=true; g.add(me);}
// paredes de un rectángulo de estancia: caras de muro menos huecos, a 'eps' de la cara (por delante del alicatado del modelo)
// suelo o techo horizontal con la textura anclada a las coordenadas del modelo (mismo dibujo y escala que el original, aunque cambie el color)
function calvFlat(x0,x1,z0,z1,y,m,down=false){const s=(m.userData&&m.userData.tsc)?m.userData.tsc[0]:1, ge=new THREE.BufferGeometry(), A=[x0,y,z0], B=[x0,y,z1], C=[x1,y,z1], D=[x1,y,z0];
  const P=down?[...A,...C,...B,...A,...D,...C]:[...A,...B,...C,...A,...C,...D], uv=(x,z)=>[(x-CX)*s,(z-CZ)*s], U=down?[...uv(x0,z0),...uv(x1,z1),...uv(x0,z1),...uv(x0,z0),...uv(x1,z0),...uv(x1,z1)]:[...uv(x0,z0),...uv(x0,z1),...uv(x1,z1),...uv(x0,z0),...uv(x1,z1),...uv(x1,z0)];
  ge.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); ge.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); ge.computeVertexNormals(); const me=new THREE.Mesh(ge,m); me.receiveShadow=true; me.userData.noCol=true; return me;}
function calvWalls(g,fl,[x0,x1,z0,z1],yf,h,m,eps=0.008,only=null,ext=false){const yt0=yf+h, tol=0.035;
  for(const [side,c0,a0,a1,inward,sd] of [['z',z0,x0,x1,1,'N'],['z',z1,x0,x1,-1,'S'],['x',x0,z0,z1,1,'O'],['x',x1,z0,z1,-1,'E']]){if(only&&sd!==only) continue;
    const ws=MEAS.walls.filter(w=>w.x0!=null&&(fl==='u'?w.floor==='u':w.floor!=='u'&&w.floor!=='f')&&(side==='z'?(w.x1-w.x0)>=(w.z1-w.z0)&&Math.abs((inward>0?w.z1:w.z0)-c0)<tol:(w.z1-w.z0)>(w.x1-w.x0)&&Math.abs((inward>0?w.x1:w.x0)-c0)<tol));
    for(const w of ws){const b0=Math.max(a0,side==='z'?w.x0:w.z0), b1=Math.min(a1,side==='z'?w.x1:w.z1); if(b1-b0<0.02) continue;
      const yt=ext?Math.max(yt0,w.y0+w.h):yt0;   // como el alicatado de origen: hasta la coronación del tabique (tapa el alicatado por encima del falso techo)
      const ops=(w.ops||[]).filter(o=>o.b>b0&&o.a<b1&&o.y1>yf&&o.y0<yt).sort((p,q)=>p.a-q.a), cc=c0+inward*eps; let s=b0;
      for(const o of ops){const oa=Math.max(o.a,b0), ob=Math.min(o.b,b1); calvQuad(g,side,cc,s,oa,yf,yt,m,inward); calvQuad(g,side,cc,oa,ob,yf,Math.max(yf,Math.min(yt,o.y0)),m,inward); calvQuad(g,side,cc,oa,ob,Math.min(yt,Math.max(yf,o.y1)),yt,m,inward); s=Math.max(s,ob);}
      calvQuad(g,side,cc,s,b1,yf,yt,m,inward);}}}
// carta RAL (aproximación en pantalla) para elegir colores por nombre
const RAL=[['9010','Blanco puro','#f1ece1'],['9016','Blanco tráfico','#f1f0ea'],['9001','Blanco crema','#e9e0d2'],['1013','Blanco perla','#e3d9c6'],['1015','Marfil claro','#e6d2b5'],['1014','Marfil','#dfcea1'],['1001','Beige','#d0b084'],['1019','Beige agrisado','#a48f7a'],
 ['7035','Gris luminoso','#cbd0cc'],['7044','Gris seda','#b9b9a8'],['7038','Gris ágata','#b0b0a9'],['7004','Gris señales','#969799'],['7037','Gris polvo','#7a7b7a'],['7039','Gris cuarzo','#6c6960'],['7016','Gris antracita','#383e42'],['7022','Gris sombra','#4b4d46'],['9005','Negro intenso','#0e0e10'],
 ['6009','Verde abeto','#31372b'],['6005','Verde musgo','#0f4336'],['6021','Verde pálido','#89ac76'],['6019','Verde blanquecino','#b9ceac'],['5024','Azul pastel','#5d9bb6'],['5014','Azul paloma','#637d96'],['5010','Azul genciana','#0e4c87'],['5011','Azul acero','#1a2b3c'],
 ['3009','Rojo óxido','#6d342d'],['3011','Rojo pardo','#792423'],['3012','Rojo beige','#c6846d'],['2001','Naranja rojizo','#c0451f'],['1006','Amarillo maíz','#e0a100'],['1034','Amarillo pastel','#efa94a'],['8017','Marrón chocolate','#442f29'],['8011','Marrón nuez','#5a3826'],['8001','Marrón ocre','#9d622b'],['8025','Marrón pálido','#765e4e'],['4009','Violeta pastel','#a38995']];
function ralName(hex){if(!hex) return ''; const r=RAL.find(x=>x[2].toLowerCase()===String(hex).toLowerCase()); return r?`RAL ${r[0]} ${r[1]}`:String(hex).toUpperCase();}
const CAL_COLS=[['fac','Fachadas (revestimiento exterior)','#ffffff'],['fence','Muros del patio','#ffffff'],['carp','Carpintería exterior, persianas y barandillas de la casa','#383e42'],['cerr','Puerta de la cochera','#383e42'],['int','Pintura interior general (paredes)','#d4d5d3']];
let CAL_CM=null;   // materiales gris antracita localizados en el modelo, separados en carpintería de la casa y cerrajería de parcela
function calColApply(){const C=(CALS&&CALS.col)||{};
  TM.wall.color.set(C.fac||'#ffffff'); TM.fence.color.set(C.fence||'#ffffff'); if(TM.wall.userData.tpInU) TM.wall.userData.tpInU.value.set(C.int||'#d4d5d3');
  if(!CAL_CM){CAL_CM={carp:new Set(),cerr:new Set(),tex:new Set()}; const cl=new Map();
    root.traverse(o=>{if(!o.isMesh||Array.isArray(o.material)||!o.material) return; const m=o.material; let inF=false; for(let p=o;p;p=p.parent) if(p===G.fence){inF=true; break;}
      if(m.map&&m.map.userData&&m.map.userData.carp){CAL_CM.tex.add(m); m.userData.map0=m.map; m.userData.col0=m.color.getHex(); return;}
      if(TPM.has(m)||!m.color||m.color.getHexString()!=='383e42') return;
      if(inF){if(!cl.has(m)) cl.set(m,m.clone()); o.material=cl.get(m); CAL_CM.cerr.add(o.material);} else CAL_CM.carp.add(m);});}
  for(const m of CAL_CM.carp) m.color.set(C.carp||'#383e42'); for(const m of CAL_CM.cerr) m.color.set(C.cerr||'#383e42');
  for(const m of CAL_CM.tex){if(C.carp){m.map=null; m.color.set(C.carp);} else {m.map=m.userData.map0; m.color.setHex(m.userData.col0);} m.needsUpdate=true;}}
// ---- rodapiés: blancos en el interior (MDF con suelo de madera o laminado, cerámico con suelo cerámico), en toda pared no alicatada (también en cocina, baños y lavandería) y nunca en las alicatadas;
//      en el exterior, del mismo material que las baldosas; las soleras de hormigón no llevan. Incluidos en el precio por m² de cada solado.
const SK_WOOD=new Set(['lam','vin','tar','parq']);   // suelos con rodapié de MDF; los cerámicos (también el porcelánico imitación madera) llevan rodapié cerámico blanco
const SK_M={mdf:new THREE.MeshStandardMaterial({color:'#f4f3ef',roughness:0.45,metalness:0,envMapIntensity:0.35}), cer:new THREE.MeshStandardMaterial({color:'#f6f6f3',roughness:0.25,metalness:0,envMapIntensity:0.5})};
// tramos de rodapié a lo largo de las caras de muro de un rectángulo: sin cortar por huecos de puertas (huecos que llegan al suelo)
function skRuns(fl,[x0,x1,z0,z1],yf,only){const out=[], tol=0.035;
  for(const [side,c0,a0,a1,inward,sd] of [['z',z0,x0,x1,1,'N'],['z',z1,x0,x1,-1,'S'],['x',x0,z0,z1,1,'O'],['x',x1,z0,z1,-1,'E']]){if(only&&!only(sd)) continue;
    const ws=MEAS.walls.filter(w=>w.x0!=null&&(fl==='u'?w.floor==='u':w.floor!=='u'&&w.floor!=='f')&&(side==='z'?(w.x1-w.x0)>=(w.z1-w.z0)&&Math.abs((inward>0?w.z1:w.z0)-c0)<tol:(w.z1-w.z0)>(w.x1-w.x0)&&Math.abs((inward>0?w.x1:w.x0)-c0)<tol));
    for(const w of ws){const b0=Math.max(a0,side==='z'?w.x0:w.z0), b1=Math.min(a1,side==='z'?w.x1:w.z1); if(b1-b0<0.05) continue;
      const ops=(w.ops||[]).filter(o=>o.b>b0&&o.a<b1&&o.y0<yf+0.12).sort((p,q)=>p.a-q.a); let s=b0;
      for(const o of ops){const oa=Math.max(o.a,b0); if(oa-s>0.04) out.push({side,c0,inward,u0:s,u1:oa}); s=Math.max(s,Math.min(o.b,b1));}
      if(b1-s>0.04) out.push({side,c0,inward,u0:s,u1:b1});}}
  return out;}
function skBox(g,r,y0,h,t,m){const L=r.u1-r.u0, me=new THREE.Mesh(r.side==='z'?new THREE.BoxGeometry(L,h,t):new THREE.BoxGeometry(t,h,L),m), uc=(r.u0+r.u1)/2, cc=r.c0+r.inward*t/2;
  if(r.side==='z') me.position.set(uc,y0+h/2,cc); else me.position.set(cc,y0+h/2,uc); me.receiveShadow=true; me.userData.noCol=true; g.add(me);}
// regla: pared no alicatada → rodapié blanco del material del solado; pared alicatada → sin rodapié (salvo la plaqueta de ladrillo del salón, que no es alicatado)
function skInterior(){for(const [n,fl] of CAL_R){const [f]=calRoomSel(n), WS=calWallSel(n), rr=(ROOM_AREAS[fl].find(r=>r[0]===n)||[0,[]])[1], pa=fl==='pa';
    const wood=SK_WOOD.has(f), m=wood?SK_M.mdf:SK_M.cer, h=wood?0.07:0.08, t=wood?0.012:0.009, tiled=sd=>['alic','alic120','cer'].includes(WS[sd]);
    for(const r of rr) for(const run of skRuns(pa?'u':'g',r,pa?FL1:0,sd=>!tiled(sd))) for(const q of skBrick(run,pa)) skBox(pa?CALV.pa:CALV.pb,q,(pa?FL1:0)+0.004,h,t,m);}}
// delante de la plaqueta de ladrillo del salón (2,5 cm) el rodapié se adelanta para quedar visto
function skBrick(r){return [r];}
function skExterior(){const g=new THREE.Group(); g.name='rodapiés exteriores'; G.site.add(g); const m=TM.terra, h=0.08, t=0.015, wOps=pred=>{const w=MEAS.walls.find(pred); return w?(w.ops||[]):[];};
  const run=(side,c0,inward,a0,a1,ops)=>{let s=a0; const segs=[]; for(const o of [...ops].filter(o=>o.b>a0&&o.a<a1&&o.y0<0.15).sort((p,q)=>p.a-q.a)){if(o.a-s>0.04) segs.push([s,Math.min(o.a,a1)]); s=Math.max(s,o.b);} if(a1-s>0.04) segs.push([s,a1]);
    for(const [u0,u1] of segs) skBox(g,{side,c0,inward,u0,u1},PDY,h,t,m);};
  run('z',5.11,-1,12.75,XBI(5.11),[]); run('z',0.30,1,12.75,XBI(0.30),[]); run('x',12.75,1,0.30,5.11,[]);}
function calvSync(){for(const g of [CALV.pb,CALV.pa,CALV.cp,CALV.cu]){for(const c of [...g.children]){g.remove(c); c.geometry&&c.geometry.dispose();}}
  if(!CALS) return; try{skInterior();}catch(e){console.warn('Rodapiés',e);}
  for(const [n,fl,h,,dF,dW,dC] of CAL_R){const [f,w,c]=calRoomSel(n), rr=(ROOM_AREAS[fl].find(r=>r[0]===n)||[0,[]])[1], pa=fl==='pa', G0=pa?CALV.pa:CALV.pb, y0=pa?FL1:0, sal=false;
    const RC=calRmCol(n);
    if((f!==dF&&CALV_FM[f]!==CALV_FM[dF])||RC.f){const fm=CALV_FM[f], m=RC.f?calvMat(typeof fm==='string'?fm:(Object.keys(TM).find(k=>TM[k]===fm)||'#bdb8af'),null,RC.f):typeof fm==='string'?calvMat(fm,null):fm;
      for(const [x0,x1,z0,z1] of rr) {const q=calvFlat(x0,x1,z0,z1,y0+0.018,m); q.userData.suelo=!pa; G0.add(q);}}
    {const WS=calWallSel(n), clip=pa?tileClipU:chamClip, wh=sal?FL1-0.25:h, ff=pa?'u':'g', ep=dW==='alic'||dW==='alic120'?0.010:0.008;
      for(const [sd] of CAL_SD){const w2=WS[sd], c2=RC[sd]||RC.w||null; if(w2===dW&&!c2) continue; const pk=w2==='paint'&&!c2?(CALS.col&&CALS.col.int)||CALV_WM.paint:CALV_WM[w2];
        for(const r of rr){if(w2==='alic120'){calvWalls(G0,ff,r,y0,1.20,calvMat('tile',clip,c2),ep,sd); calvWalls(G0,ff,r,y0+1.20,wh-1.20,calvMat((CALS.col&&CALS.col.int)||CALV_WM.paint,clip),ep,sd,!sal);}
          else calvWalls(G0,ff,r,y0,wh,calvMat(pk,clip,c2),ep,sd,!sal);}}}
    if((c!==dC&&(CALV_CM[c]!==CALV_CM[dC]||c==='vig'))||RC.c){const cm=calvMat(CALV_CM[c],null,RC.c||null), rects=rr, yc=sal?5.85:y0+h-0.006, tgt=pa||sal?CALV.cu:CALV.cp;
      for(const [x0,x1,z0,z1] of rects){tgt.add(calvFlat(x0,x1,z0,z1,yc,cm,true));
        if(c==='vig') for(let x=x0+0.3;x<x1-0.1;x+=0.6){const b=new THREE.Mesh(new THREE.BoxGeometry(0.10,0.14,z1-z0),calvMat('parq',null)); b.position.set(x,yc-0.07,(z0+z1)/2); b.userData.noCol=true; tgt.add(b);}}}}}
var CALS=null, CAL_PEROPEN=new Set();   // elección actual; estancias con el detalle por pared desplegado {el:{k:i}, rm:{nombre:[suelo,paredes,techo]}}
function calLoad(){let s={}; try{s=JSON.parse(localStorage.getItem(CALKEY)||'{}')||{};}catch(e){} return {el:s.el||{}, rm:s.rm||{}, col:s.col||{}};}
function calSave(){try{localStorage.setItem(CALKEY,JSON.stringify(CALS));}catch(e){}}
// superficie de paredes de una estancia: caras de los muros del modelo menos los huecos (como el alicatado)
const CAL_SD=[['N','norte'],['S','sur'],['E','este'],['O','oeste']];
function calWallA(fl,[x0,x1,z0,z1],yf,h,bySide){let A=0; const yt=yf+h, tol=0.035, S={N:0,S:0,E:0,O:0};
  for(const [side,c0,a0,a1,inw,sd] of [['z',z0,x0,x1,1,'N'],['z',z1,x0,x1,-1,'S'],['x',x0,z0,z1,1,'O'],['x',x1,z0,z1,-1,'E']]){const A0=A;
    const ws=MEAS.walls.filter(w=>w.x0!=null&&(fl==='u'?w.floor==='u':w.floor!=='u')&&(side==='z'?(w.x1-w.x0)>=(w.z1-w.z0)&&Math.abs((inw>0?w.z1:w.z0)-c0)<tol:(w.z1-w.z0)>(w.x1-w.x0)&&Math.abs((inw>0?w.x1:w.x0)-c0)<tol));
    for(const w of ws){const b0=Math.max(a0,side==='z'?w.x0:w.z0), b1=Math.min(a1,side==='z'?w.x1:w.z1); if(b1-b0<0.02) continue; A+=(b1-b0)*h;
      for(const o of (w.ops||[])){const oa=Math.max(o.a,b0), ob=Math.min(o.b,b1); if(ob>oa) A-=(ob-oa)*Math.max(0,Math.min(yt,o.y1)-Math.max(yf,o.y0));}} S[sd]+=Math.max(0,A-A0);}
  return bySide?S:Math.max(0,A);}
let CAL_Q=null;   // mediciones por estancia (se calculan una vez)
function calQ(){if(CAL_Q) return CAL_Q; const ar=r=>r.reduce((s,[a,b,c,d])=>s+(b-a)*(d-c),0); CAL_Q={};
  for(const [n,fl,h,ak] of CAL_R){const rr=(ROOM_AREAS[fl].find(x=>x[0]===n)||[0,[]])[1], ff=fl==='pa'?'u':'g', yf=fl==='pa'?FL1:0;
    const ws={N:0,S:0,E:0,O:0}; for(const r of rr){const S=calWallA(ff,r,yf,h,true); for(const k in ws) ws[k]+=S[k];}
    const wa=ws.N+ws.S+ws.E+ws.O, al=ak?(MEAS.alicL||[]).filter(t=>t.r===ak).reduce((s,t)=>s+t.area,0):0, k=wa>0?Math.max(wa,al)/wa:1;
    for(const sd in ws) ws[sd]*=k;   // si el alicatado medido supera la superficie de paredes, se reparte en proporción
    CAL_Q[n]={a:ar(rr),w:Math.max(wa,al),al,ws,main:rr.length&&Math.min(...rr.map(r=>r[0]))<12};}
  return CAL_Q;}
function calRmCol(n){return (CALS&&CALS.rm[n]&&CALS.rm[n][4])||{};}
function calWallSel(n){const [,w]=calRoomSel(n), o=(CALS&&CALS.rm[n]&&CALS.rm[n][3])||{}, r={}; for(const [sd] of CAL_SD) r[sd]=CAL_W[o[sd]]?o[sd]:w; return r;}
function calRoomSel(n){const d=CAL_R.find(r=>r[0]===n), s=CALS&&CALS.rm[n]; return [s&&CAL_F[s[0]]?s[0]:d[4], s&&CAL_W[s[1]]?s[1]:d[5], s&&CAL_C[s[2]]?s[2]:d[6]];}
// traslada a otras partidas la medición de las estancias cambiadas (se llama al final de computeM)
function calApplyM(M,only){M.calQ={}; M.calF=0; const add=(k,q)=>{M.calQ[k]=(M.calQ[k]||0)+q;}, Q=calQ();
  for(const [n,,h,,dF,dW,dC] of CAL_R){const q=Q[n]; if(!q||(only&&!q.main)) continue; const [f,w,c]=calRoomSel(n);
    if(f!==dF){const a=q.a, df=CAL_F[dF], nf=CAL_F[f]; M[df.r]=Math.max(0,M[df.r]-a); if(nf.r) M[nf.r]+=a; else {add('f:'+f,a); M.calF+=a;}}
    {const WS=calWallSel(n); for(const [sd] of CAL_SD){const w2=WS[sd], A=q.ws[sd]||0; if(w2===dW||A<0.01) continue; const al=q.w>0?q.al*A/q.w:0, rem={paint:[['paint',A]],alic:[['alic',al],['paint',Math.max(0,A-al)]],alic120:[['alic',al],['paint',Math.max(0,A-al)]]}[dW]||[];
      for(const [k,v] of rem) M[k]=Math.max(0,M[k]-v);
      if(w2==='paint') M.paint+=A; else if(w2==='plaq') M.brick+=A; else if(w2==='alic') M.alic+=A; else if(w2==='alic120'){const t=Math.min(A,A*1.20/h); M.alic+=t; M.paint+=A-t;} else add('w:'+w2,A);}}
    if(c!==dC){const a=q.a; if(dC==='ft'){M.ceil=Math.max(0,M.ceil-a); M.paint=Math.max(0,M.paint-a);}
      if(c==='ft'){M.ceil+=a; M.paint+=a;} else add('c:'+c,a);}}}
// partidas de los elementos comunes: descripción y precio originales, para aplicar y deshacer las alternativas
let CAL_ROWS=null;
function calRowsInit(){if(CAL_ROWS) return; CAL_ROWS={};
  BUD.forEach(([,items],i)=>items.forEach((r,j)=>{if(!r.od) r.od=r[0];}));
  for(const e of CAL_EL){if(!e.k) continue; CAL_ROWS[e.k]=[]; for(const re of e.r) BUD.forEach(([,items],i)=>items.forEach((r,j)=>{if(re.test(r.od)) CAL_ROWS[e.k].push({i,j,row:r,d:r[0],p:r[3],jx:r[4]});}));}}
function calApplyEl(){calRowsInit();
  for(const e of CAL_EL){if(!e.k) continue; const oi=+(CALS.el[e.k]||0), o=e.o[oi]||e.o[0];
    for(const R of CAL_ROWS[e.k]){if(!oi){R.row[0]=R.d; R.row[3]=R.p; R.row[4]=R.jx; continue;}
      const base=R.jx?R.p*(1+bPct.act/100):R.p; R.row[3]=Math.round((o.p!=null?o.p:base*(o.f||1))*100)/100; R.row[4]='';
      R.row[0]=o.d&&CAL_ROWS[e.k].length===1?o.d:o.rep?R.d.replace(o.rep[0],o.rep[1]):o.d||o.n+' — '+R.d;}}}
// partidas nuevas de los acabados de estancias, al final de su capítulo (no cambian los códigos de las demás)
function calSyncRows(){const chap=n=>BUD.find(c=>c[0]===n)[1];
  for(const n of ['Solados','Revestimientos y falsos techos']){const it=chap(n); for(let j=it.length-1;j>=0;j--) if(it[j].cal) it.splice(j,1);}
  const mk=(cn,key,d,p)=>{const r=[d,'m²',M=>(M.calQ&&M.calQ[key])||0,p,'']; r.cal=1; r.od=d; chap(cn).push(r);};
  for(const [pre,T,cn,lbl] of [['f:',CAL_F,'Solados','Pavimento de '],['w:',CAL_W,'Revestimientos y falsos techos','Revestimiento de paredes: '],['c:',CAL_C,'Revestimientos y falsos techos','Techo: ']])
    for(const [id,o] of Object.entries(T)){if(o.r) continue; const key=pre+id; if((BM.calQ&&BM.calQ[key])>0||(BMm.calQ&&BMm.calQ[key])>0) mk(cn,key,lbl+o.n.charAt(0).toLowerCase()+o.n.slice(1)+' (estancias elegidas en Calidades)',o.p);}}
function calRefresh(){try{calColApply();}catch(e){console.warn('Colores',e);} try{calvSync();}catch(e){console.warn('Calidades en el modelo',e);} calApplyEl(); try{BM=computeM(); BMm=computeM('main');}catch(e){console.warn(e);} calSyncRows(); try{if(!budEl.hidden) bRender();}catch(e){} }
let CAL_BASE=null;   // PEM de la situación inicial, para mostrar la diferencia
function calBase(){if(CAL_BASE!=null) return CAL_BASE; const keep=CALS; CALS={el:{},rm:{}}; calRefresh(); CAL_BASE=bCalc('full').pem; CALS=keep; calRefresh(); return CAL_BASE;}
const calEl=$('cal');
function calD(v){return Math.abs(v)<0.5?'sin diferencia':(v>0?'+':'−')+fmt(Math.abs(v),0)+' €';}
function calRender(){CAL_BASE=null; const noP=HIDE.includes('bud'), base=calBase(), R=bCalc('full'), dP=R.pem-base, eur0=v=>(v>0?'+':v<0?'−':'')+eur(Math.abs(v)), esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const rowImp=k=>CAL_ROWS[k].reduce((s,Rw)=>{const c=R.ch.find(x=>x.name===BUD[Rw.i][0]), r=c&&c.rows.find(x=>x.c===code(Rw.i,Rw.j)); return s+(r?r.imp:0);},0);
  let h=`<div class="bhead"><div><h2>Calidades</h2></div><div style="display:flex;gap:6px"><button class="btn" id="calReset">Volver a la situación inicial</button><button class="btn" id="calClose">Cerrar</button></div></div>
  <p class="bsub">Formación de los elementos comunes y acabados de cada estancia. La situación inicial es la del modelo; al elegir otra alternativa se actualiza el presupuesto (descripción, precio y medición). Los precios de las alternativas son estimaciones de mercado.</p>`+
  (noP?'':`<div class="bsum"><div><span>PEM actual</span><b>${eur(R.pem)}</b></div><div><span>Diferencia con la situación inicial (PEM)</span><b style="color:${dP>0.5?'#a4421c':dP<-0.5?'#2f6b4a':'inherit'}">${Math.abs(dP)<0.5?'sin cambios':eur0(dP)}</b></div></div>`);
  {const N=calPhysOf(CALS.el), O=PHYS, cm=v=>fmt(v*100,1)+' cm', d=(a,b,f)=>Math.abs(a-b)<1e-6?f(a):`${f(a)} → <b>${f(b)}</b>`, pend=calPending();
    h+=`<div class="calFx${pend?' calPend':''}"><b>Efecto en el modelo, la estructura y las instalaciones</b>
    <div class="calFxG"><span>Espesor de fachada</span><span>${d(O.e,N.e,cm)}${Math.abs(N.dt)>1e-6?` <small>(${N.dt>0?'+':''}${cm(N.dt)}: hacia dentro, porque la fachada está en la alineación de la calle)</small>`:''}</span>
    <span>Peso de fachada (estructura)</span><span>${d(O.W,N.W,v=>fmt(v,2)+' kN/m²')}</span>
    <span>U de fachada</span><span>${d(O.U,N.U,v=>fmt(v,2)+' W/m²K')} <small>(límite CTE: 0,49 en zona C y 0,41 en zona D)</small></span>
    <span>U de ventanas · factor solar</span><span>${d(O.Uw,N.Uw,v=>fmt(v,2)+' W/m²K')} · g ${d(O.g,N.g,v=>fmt(v,2))}</span>
    <span>Peso del acabado de cubierta</span><span>${d(O.cw,N.cw,v=>fmt(v,2)+' kN/m²')} · U ${d(O.Ur,N.Ur,v=>fmt(v,2)+' W/m²K')}</span></div>
    ${pend?`<p>Los cambios de fachada, cubierta, carpintería o vidrio se aplican al modelo 3D, los planos, el cálculo de estructura y las cargas de calefacción y climatización al recargar la página. El presupuesto ya está actualizado.</p><button class="btn" id="calApply" style="font-weight:700">Aplicar al modelo y recalcular</button>`:`<p class="mut">El modelo, los planos, la estructura y las instalaciones están calculados con estas calidades.</p>`}</div>`;}
  for(const e of CAL_EL){if(e.s){h+=`<h3 class="calS">${e.s}</h3>`; continue;} const oi=+(CALS.el[e.k]||0), o=e.o[oi]||e.o[0];
    const dEl=i=>CAL_ROWS[e.k].reduce((s2,Rw)=>{const c=R.ch.find(x=>x.name===BUD[Rw.i][0]), r=c&&c.rows.find(x=>x.c===code(Rw.i,Rw.j)); if(!r) return s2; const base=Rw.jx?Rw.p*(1+bPct.act/100):Rw.p, o2=e.o[i]; const pi=i?Math.round((o2.p!=null?o2.p:base*(o2.f||1))*100)/100:base; return s2+r.q*(pi-base);},0);
    h+=`<div class="calI"><label class="calT" for="cal_${e.k}">${e.t}${noP||!oi?'':` <span class="calDif ${dEl(oi)>0?'up':'dn'}">${calD(dEl(oi))}</span>`}</label><select id="cal_${e.k}" data-el="${e.k}">${e.o.map((x,i)=>`<option value="${i}"${i===oi?' selected':''}>${esc(x.n)}${i?(noP?'':' · '+calD(dEl(i))):' (actual)'}</option>`).join('')}</select>
    <p class="calD">${esc(o.i)}</p>${noP||!CAL_ROWS[e.k].length?'':`<p class="calP">En el presupuesto: ${eur(rowImp(e.k))}${CAL_ROWS[e.k].length>1?` en ${CAL_ROWS[e.k].length} partidas`:` · ${fmt(CAL_ROWS[e.k][0].row[3],2)} €/${BUD[CAL_ROWS[e.k][0].i][1][CAL_ROWS[e.k][0].j][1]}`}</p>`}</div>`;}
  const Q=calQ(), prR=re=>{for(const c of R.ch) for(const r of c.rows) if(re.test(r.d)) return r.pr; return 0;}, PL=prR(/^Pavimento laminado AC4/), PG=prR(/^Solado de gres porcel/), PP=prR(/^Pintura plástica lisa blanca/), PA=prR(/^Alicatado/)+0.55*(prR(/^Tabique autoportante hidrófugo/)-prR(/^Tabique autoportante \(15/)), PF=prR(/^Falso techo de placa/), PB=prR(/^Revestimiento con plaqueta/)||prR(/plaqueta/i);   // el alicatado arrastra el 55 % de tabique hidrófugo
  const cost=(k,id,n,isDef)=>{const q=Q[n], h=(CAL_R.find(r=>r[0]===n)||[0,0,2.6])[2];
    if(k===0){const o=CAL_F[id]; return q.a*(o.r==='lam'?PL:o.r==='gres'?PG:o.p);}
    if(k===1){const A=q.w, o=CAL_W[id]; if(id==='paint') return A*PP; if(id==='plaq') return A*PB; if(id==='alic'){const t=isDef?q.al:A; return t*PA+(A-t)*PP;} if(id==='alic120'){const t=isDef?q.al:Math.min(A,A*1.2/h); return t*PA+(A-t)*PP;} return A*o.p;}
    const o=CAL_C[id]; if(id==='ft') return q.a*(PF+PP); if(isDef) return 0; return q.a*o.p;};
  const dRm=(k,id,n,d)=>id===d?0:cost(k,id,n,false)-cost(k,d,n,true);
  const costW=(id,n,A,isDef)=>{const q=Q[n], h=(CAL_R.find(r=>r[0]===n)||[0,0,2.6])[2], al=q.w>0?q.al*A/q.w:0; if(id==='paint') return A*PP; if(id==='plaq') return A*PB;
    if(id==='alic'||id==='alic120'){const t=isDef?al:(id==='alic'?A:Math.min(A,A*1.2/h)); return t*PA+(A-t)*PP;} return A*CAL_W[id].p;};
  const dW1=(id,n,sd,d)=>{const A=Q[n].ws[sd]||0; return id===d?0:costW(id,n,A,false)-costW(d,n,A,true);};
  const dWall=(n,d)=>{const WS=calWallSel(n); return CAL_SD.reduce((s2,[sd])=>s2+dW1(WS[sd],n,sd,d),0);};
  const USED=[['lam','hyd','gres','barroP'],['paint','alic','alic120','plaq'],['ft','enl','pan']];
  const colIn=(n,key,def)=>{const v=calRmCol(n)[key]; return `<button type="button" class="calSw${v?' on':''}" data-colrm="${esc(n)}" data-ck="${key}" data-def="${def}" title="${v?ralName(v):'Color del proyecto'}"><i style="background:${v||def}"></i><span>${v?ralName(v):'Color'}</span></button>`;};
  const defC=(k,id)=>{const T=k==='f'?CALV_FM:k==='c'?CALV_CM:CALV_WM, v=T[id]; if(typeof v==='string'&&v[0]==='#') return v; if(k!=='f'&&k!=='c'&&id==='paint') return (CALS.col&&CALS.col.int)||'#d4d5d3'; return '#ffffff';};
  const sel=(T,v,n,k,d,sd)=>{const op=([id,o])=>`<option value="${id}"${id===v?' selected':''}>${esc(o.n)}${id===d?' (actual)':(noP?'':' · '+calD(sd?dW1(id,n,sd,d):dRm(k,id,n,d)))}</option>`, E=Object.entries(T);
    return `<select data-rm="${esc(n)}" data-x="${k}"${sd?` data-sd="${sd}"`:''} aria-label="${k===0?'Suelo':k===1?'Paredes':'Techo'}${sd?' '+CAL_SD.find(x=>x[0]===sd)[1]:''} · ${esc(n)}"><optgroup label="Ya usadas en la casa">${USED[k].map(id=>op([id,T[id]])).join('')}</optgroup><optgroup label="Otras alternativas del mercado">${E.filter(([id])=>!USED[k].includes(id)).map(op).join('')}</optgroup></select>`;};
  {const C=CALS.col||{}; h+=`<h3 class="calS">Colores</h3><div class="calI"><div class="calCols">${CAL_COLS.map(([k,t,d])=>`<label>${t}</label><button type="button" class="calSw${C[k]?' on':''}" data-colg="${k}" data-def="${d}"><i style="background:${C[k]||d}"></i><span>${C[k]?ralName(C[k]):'del proyecto'+(ralName(d).startsWith('RAL')?' · '+ralName(d):'')}</span></button>`).join('')}</div><p class="calD">El color no cambia el precio. Junto a cada suelo, pared y techo de las estancias puedes elegir también su color.</p></div>`;}
  for(const [fk,ft] of [['pb','Estancias de planta baja'],['pa','Altillo']]){h+=`<h3 class="calS">${ft}</h3>`;
    for(const [n,fl,,,dF,dW,dC] of CAL_R){if(fl!==fk) continue; const [f,w,c]=calRoomSel(n), q=Q[n];
      const dR0=dRm(0,f,n,dF)+dWall(n,dW)+dRm(2,c,n,dC), WS=calWallSel(n), per=CAL_SD.some(([sd])=>WS[sd]!==w), sides=CAL_SD.filter(([sd])=>(q.ws[sd]||0)>0.2);
      h+=`<div class="calI calRm"><div class="calT">${esc(n)} <span class="mut">· suelo ${fmt(q.a,2)} m² · paredes ${fmt(q.w,1)} m²</span>${noP||Math.abs(dR0)<0.5?'':` <span class="calDif ${dR0>0?'up':'dn'}">${calD(dR0)}</span>`}</div>
      <div class="calG"><span>Suelo</span><div class="calRow">${sel(CAL_F,f,n,0,dF)}${colIn(n,'f',defC('f',f))}</div><span>Paredes</span><div><div class="calRow">${sel(CAL_W,w,n,1,dW)}${colIn(n,'w',defC('w',w))}</div>${sides.length>1?`<label class="calPer"><input type="checkbox" data-per="${esc(n)}"${per||CAL_PEROPEN.has(n)?' checked':''}> Acabado distinto en cada pared</label>`:''}${(per||CAL_PEROPEN.has(n))&&sides.length>1?`<div class="calSides">${sides.map(([sd,nm])=>`<span>Pared ${nm} <small>${fmt(q.ws[sd],1)} m²</small></span><div class="calRow">${sel(CAL_W,WS[sd],n,1,dW,sd)}${colIn(n,sd,calRmCol(n).w||defC('w',WS[sd]))}</div>`).join('')}</div>`:''}</div><span>Techo</span><div class="calRow">${sel(CAL_C,c,n,2,dC)}${colIn(n,'c',defC('c',c))}</div></div>
      <p class="calD">${esc(CAL_F[f].i)} ${per?'Paredes: '+sides.map(([sd,nm])=>nm+' · '+esc(CAL_W[WS[sd]].n.toLowerCase())).join('; ')+'.':esc(CAL_W[w].i)} ${esc(CAL_C[c].i)}</p></div>`;}}
  h+=`<div class="bnote">Las mediciones de paredes se toman del modelo descontando huecos. El rodapié va incluido en el precio por m² de cada solado: blanco de MDF con suelos de madera o laminado y cerámico blanco con suelos cerámicos, en todas las paredes que no están alicatadas (las alicatadas no llevan). Si una estancia cambia de acabado, su medición sale de la partida actual y pasa a la de la alternativa (al final del capítulo de Solados o de Revestimientos). El recrecido se mantiene.</div>`;
  calEl.innerHTML=h; $('calClose').onclick=()=>SIDE.cal(false); if($('calApply')) $('calApply').onclick=()=>{calSave(); try{location.reload();}catch(e){alertBox('Recarga la página para aplicar los cambios.');}};
  $('calReset').onclick=()=>{CALS={el:{},rm:{},col:{}}; calSave(); calRefresh(); calRender();};}
const calRmSet=(n,fn)=>{const cur=calRoomSel(n), d=CAL_R.find(r=>r[0]===n), a=CALS.rm[n]||[]; const sw={...(a[3]||{})}, cc={...(a[4]||{})}; fn(cc);
  const has=Object.keys(sw).length||Object.keys(cc).length; if(cur[0]===d[4]&&cur[1]===d[5]&&cur[2]===d[6]&&!has) delete CALS.rm[n]; else CALS.rm[n]=[...cur,sw,cc];};
function calPal(btn){let P=$('calPal'); if(!P){P=document.createElement('div'); P.id='calPal'; P.setAttribute('role','dialog'); document.body.appendChild(P);
    document.addEventListener('mousedown',e=>{if(P.style.display!=='none'&&!P.contains(e.target)&&!e.target.closest('.calSw')) P.style.display='none';}); document.addEventListener('keydown',e=>{if(e.key==='Escape') P.style.display='none';});}
  const cur=btn.dataset.colg?(CALS.col||{})[btn.dataset.colg]:calRmCol(btn.dataset.colrm)[btn.dataset.ck];
  P.innerHTML=`<div class="calPalH">Carta RAL <button type="button" data-pal="0">Color del proyecto</button></div><div class="calPalG">${RAL.map(([c,n,h])=>`<button type="button" data-pal="${h}" class="${cur&&cur.toLowerCase()===h?'on':''}" title="RAL ${c} ${n}"><i style="background:${h}"></i><b>RAL ${c}</b><span>${n}</span></button>`).join('')}</div>`;
  const r=btn.getBoundingClientRect(); P.style.display='block'; const w=P.offsetWidth, hh=P.offsetHeight; P.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px'; P.style.top=(r.bottom+hh+8<innerHeight?r.bottom+4:Math.max(8,r.top-hh-4))+'px';
  P.onclick=e=>{const b=e.target.closest('[data-pal]'); if(!b) return; const v=b.dataset.pal==='0'?null:b.dataset.pal;
    if(btn.dataset.colg){CALS.col=CALS.col||{}; if(v) CALS.col[btn.dataset.colg]=v; else delete CALS.col[btn.dataset.colg];}
    else calRmSet(btn.dataset.colrm,cc=>{if(v) cc[btn.dataset.ck]=v; else delete cc[btn.dataset.ck];});
    P.style.display='none'; calSave(); calRefresh(); calRender();};}
calEl.addEventListener('click',e=>{const sw=e.target.closest('.calSw'); if(sw){calPal(sw); return;} const b=e.target.closest('[data-colrst],[data-colgrst]'); if(!b) return;
  if(b.dataset.colgrst){delete CALS.col[b.dataset.colgrst];} else calRmSet(b.dataset.colrst,cc=>delete cc[b.dataset.ck]);
  calSave(); calRefresh(); calRender();});
calEl.addEventListener('input',e=>{const t=e.target; if(t.type!=='color') return; if(t.dataset.colg){CALS.col=CALS.col||{}; CALS.col[t.dataset.colg]=t.value;} else if(t.dataset.colrm) calRmSet(t.dataset.colrm,cc=>{cc[t.dataset.ck]=t.value;}); else return;
  try{calColApply(); calvSync();}catch(er){console.warn(er);}});   // vista previa en vivo mientras se elige
calEl.addEventListener('change',e=>{const t=e.target; if(t.type==='color'){calSave(); calRender(); return;} if(t.dataset.el){CALS.el[t.dataset.el]=+t.value; if(!+t.value) delete CALS.el[t.dataset.el]; calRowsInit(); for(const Rw of CAL_ROWS[t.dataset.el]) delete bOver[code(Rw.i,Rw.j)]; bSave();}
  else if(t.dataset.per!=null){const n=t.dataset.per; if(t.checked) CAL_PEROPEN.add(n); else {CAL_PEROPEN.delete(n); if(CALS.rm[n]) calRmSet(n,cc=>{for(const [sd] of CAL_SD) delete cc[sd];}), CALS.rm[n]&&(CALS.rm[n][3]={});} }
  else if(t.dataset.rm!=null){const n=t.dataset.rm, cur=calRoomSel(n), d=CAL_R.find(r=>r[0]===n); let sw={...((CALS.rm[n]&&CALS.rm[n][3])||{})};
    if(t.dataset.sd){if(t.value===cur[1]) delete sw[t.dataset.sd]; else sw[t.dataset.sd]=t.value;}
    else {cur[+t.dataset.x]=t.value; if(+t.dataset.x===1) for(const k in sw) if(sw[k]===t.value) delete sw[k];}
    const cc={...((CALS.rm[n]&&CALS.rm[n][4])||{})}, has=Object.keys(sw).length||Object.keys(cc).length; if(cur[0]===d[4]&&cur[1]===d[5]&&cur[2]===d[6]&&!has) delete CALS.rm[n]; else CALS.rm[n]=has?[...cur,sw,cc]:cur;}
  else return; calSave(); calRefresh(); calRender();});
CALS=calLoad(); try{skExterior();}catch(e){console.warn('Rodapiés exteriores',e);} calRefresh();
regSide('cal','calBtn',calRender);
function supSheet(X){const S=supCalc(), A=[['Cuadro de superficies · C/ Cerrillo 24 · Cabeza del Buey'],[],['Planta','Estancia','Superficie útil (m²)']], r0=A.length+1;
  for(const k of ['pb','pa']) for(const x of S.P[k]) A.push([k==='pb'?'Planta baja':'Altillo',x.n,xc(x.u,XN)]);
  const r1=A.length; A.push([]); A.push(['','Total útil',xf(`SUM(C${r0}:C${r1})`,S.ut,XN)]); A.push(['','Construida planta baja',xc(S.cpb,XN)]); A.push(['','Construida altillo',xc(S.cpa,XN)]);
  A.push(['','Total construida',xf(`C${r1+3}+C${r1+4}`,S.ct,XN)]); A.push(['','Parcela',xc(S.sol,XN)]);
  const ws=X.utils.aoa_to_sheet(A); ws['!cols']=[{wch:14},{wch:34},{wch:20}]; return ws;}
async function exportSupXlsx(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando la hoja de cálculo…');
  try{const X=await xlsxLib(), wb=X.utils.book_new(); X.utils.book_append_sheet(wb,supSheet(X),'Superficies'); const out=X.write(wb,{bookType:'xlsx',type:'array'}); pdfMsg(null);
    await saveFile(`${FN}_superficies_${xStamp()}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'.xlsx');}
  catch(e){alertBox('No se pudo crear la hoja de cálculo: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ---------- chequeo normativo en vivo ----------
// ---------- anexo previo de incumplimientos: documento de trabajo que se vacía solo a medida que el proyecto cumple; el anejo justificativo (95_report.js) es el que va al proyecto ----------
const ANX_IMG={
 a1002:'img/anx-a1002-d75f814c.png',
 a1005:'img/anx-a1005-4db993ab.png',
 a927:'img/anx-a927-22b59862.png',
 a933_1:'img/anx-a933_1-840de3c8.png',
 a933_3:'img/anx-a933_3-2cf2ad3e.png',
 a935:'img/anx-a935-e07cc3eb.png',
 a936:'img/anx-a936-9706ef6c.png',
 a941:'img/anx-a941-683eda1b.png',
 a942:'img/anx-a942-9f3c9071.png',
 plano:'img/anx-plano-3fc9e7cd.png',
 sec:'img/anx-sec-13f88809.png'
};
const anxH=()=>RE+HY, anxCub=()=>RE-FL1;
function nIssues(){const S=supCalc(), H=anxH(); return [   // clave, título, resumen y si se comprueba sola con el modelo
  ['i_plantas','Mínimo de dos plantas','La C/ Cerrillo figura entre las calles de tres plantas como máximo y solo se admite una menos (art. 93.5 y 93.6). En el plano 9 la parcela queda en la zona de tres plantas. Falta que el Ayuntamiento diga si el altillo cuenta como planta.',false],
  ['i_alero','Altura del alero',`El proyecto tiene ${fmt(H,2)} m. La norma pide de 6,50 a 7,00 m con dos plantas, que es el mínimo en esta calle (art. 93.3).${H<6.5?` Faltan ${fmt(6.5-H,2)} m.`:''}`,true],
  ['i_cub','Arranque de la cubierta',`La cubierta arranca ${fmt(anxCub(),2)} m por encima del último forjado. El máximo es 0,30 m (art. 100.2).`,true],
  ['i_altillo','Uso del altillo como trastero',`No se admite usar el hueco bajo cubierta como superficie utilizable (art. 100.5). Afecta a los ${fmt(S.cpa,0)} m² del altillo.`,false]];}
function nSolved(k){const H=anxH(); return k==='i_alero'?H>=6.5-1e-6&&H<=7+1e-6:k==='i_cub'?anxCub()<=0.3+1e-6:!!NTD[k];}
const nOthers=()=>nCalc().filter(c=>c.g!=='Urbanismo'&&c.ok===false), nPend=()=>nIssues().filter(i=>!nSolved(i[0])).length+nOthers().length;
const nFix=()=>nSolved('i_alero')&&nSolved('i_cub')?'Las medidas del modelo ya cumplen. Falta la conformidad del Ayuntamiento.':`<b>Solución común:</b> subir la fachada${anxH()<6.5?` al menos ${fmt(6.5-anxH(),2)} m`:''} y convertir el altillo en planta primera, con su propio forjado de techo. Consultarlo con el Ayuntamiento antes de seguir con la estructura.`;
const nHow=c=>/huella/.test(c.n)?'Se resuelve junto con la tabica.':/^Escalera/.test(c.n)?`Solución: subir ${fmt(FL1,2)} m con 19 tabicas de 0,20 m como máximo y huella de 0,22 m pide unos 3,96 m de desarrollo, frente a los 2,99 m dibujados.`:/^Puertas interiores/.test(c.n)?'Solución: hueco de 0,85 m en las puertas de baño 1 y dormitorio.':/^Cocina: ventilación/.test(c.n)?'Solución: que el técnico justifique las rejillas como solución alternativa, o cambiar la alta por un conducto vertical a cubierta con aspirador híbrido, que solo arranca cuando falta tiro.':/baño 1/.test(c.n)?'Solución: llevar el conducto a la cubierta en lugar de sacarlo por la pared del patio.':'';
// contenido de cada apartado: [tipo, texto…]
function anxSec(k){const S=supCalc(), H=anxH(), D=anxCub(), L=(a,p,f)=>`Normas Subsidiarias, Título VII, ${a}. Página ${p} del PDF refundido (folio ${f}).`, f2=v=>fmt(v,2);
  return {i_plantas:[['h','Qué exige la norma'],['i','a936',0.88,L('artículo 93.6','185','177')],['p','El máximo de cada calle lo fija el artículo 93.5, que cita expresamente la C/ Cerrillo:'],['i','a935',0.88,L('artículo 93.5','185','177')],
    ['h','Qué tiene el proyecto'],['p','Una planta baja y un altillo no habitable, destinado a trastero.'],['h','Razonamiento'],['p','El artículo 93.5 remite además al plano de alturas. En él, la parcela queda en la zona de tres plantas:'],['i','plano',0.86,'Normas Subsidiarias, plano de ordenación n.º 9, «Alturas permitidas».'],
    ['p','Si el máximo es de tres plantas y solo se admite una menos, el edificio debe tener **dos plantas como mínimo**. Que se cumpla depende de si el altillo es una planta. La propia norma la define así:'],['i','a927',0.74,L('artículo 92.7','183','175')],
    ['p','El altillo tiene losa, es transitable, está cubierto y queda sobre rasante, así que hay argumentos para contarlo como segunda planta. En contra pesa que está bajo el tejado y que el proyecto lo declara no habitable. La norma no lo aclara y debe decidirlo el Ayuntamiento.'],
    ['c','Si cuenta como planta, se cumple el mínimo, pero la altura exigible pasa a ser de 6,50 a 7,00 m. Si no cuenta, el edificio tiene una sola planta e incumple el artículo 93.6. La solución segura es que el altillo sea una planta primera sin lugar a dudas.']],
   i_alero:[['h','Qué exige la norma'],['i','a933_1',0.88,L('artículo 93.1','184','176')],['i','a933_3',0.88,L('artículo 93.3','184','176')],['h','Qué tiene el proyecto'],['p',`El alero de fachada está a **${f2(H)} m** sobre la acera y el suelo del altillo a ${f2(FL1+HY)} m.`],
    ['h','Razonamiento'],['p','El artículo 93.3 da un mínimo y un máximo para cada número de plantas, y mide la altura total «hasta cornisa o alero de tejado». '+(H>4&&H<6.5?`Los ${f2(H)} m no entran en ningún tramo: superan en ${f2(H-4)} m el máximo de una planta y quedan ${f2(6.5-H)} m por debajo del mínimo de dos.`:`Los ${f2(H)} m quedan fuera del tramo de dos plantas, que va de 6,50 a 7,00 m.`)],
    ['p','El artículo 94.1 mide de otra forma, hasta el forjado de la última planta:'],['i','a941',0.88,L('artículo 94.1','186','178')],['p',`Con esta regla, y si el altillo no contara como planta, la altura sería de ${f2(FL1+HY)} m y encajaría en una planta. Esa lectura no salva el proyecto: en esta calle el mínimo son dos plantas.`],
    ['c','No cumple el artículo 93.3.'+(H<6.5?` Para dos plantas hay que subir el alero ${f2(6.5-H)} m como mínimo y ${f2(7-H)} m como máximo.`:' Hay que dejar el alero entre 6,50 y 7,00 m.')]],
   i_cub:[['h','Qué exige la norma'],['i','a1002',0.88,L('artículo 100.2','192','184')],['h','Qué tiene el proyecto'],['p',`El último forjado es la losa del altillo, a ${f2(FL1+HY)} m. Los faldones arrancan a ${f2(H)} m, es decir, **${f2(D)} m** más arriba.`],['h','Razonamiento'],
    ['p','La norma quiere que el tejado se apoye en el borde del último forjado y solo tolera 25 o 30 cm para alojar el canalón. El proyecto sube los muros sobre la losa para ganar altura en el altillo.'],['p','Este incumplimiento no depende de cómo se califique el altillo. Sea planta, entreplanta o trastero, por encima de su losa no hay otro forjado del que pueda arrancar la cubierta.'],
    ['c','No cumple el artículo 100.2. Hace falta un forjado de techo sobre el altillo y que los faldones arranquen de él, con 0,30 m de margen como máximo.']],
   i_altillo:[['h','Qué exige la norma'],['i','a1005',0.88,L('artículo 100.5','192','184')],['h','Qué tiene el proyecto'],['p',`Un altillo de ${fmt(S.cpa,0)} m² construidos, con acceso por escalera y uso de trastero.`],['h','Razonamiento'],
    ['p','El espacio queda entre el último forjado y el tejado, que es lo que se entiende por vacío de cubierta. La norma no distingue entre uso habitable y no habitable: prohíbe que sea «superficie utilizable». Declararlo trastero, por tanto, no basta.'],['p','Cabría plantearlo como entreplanta, que la norma sí admite:'],['i','a942',0.88,L('artículo 94.2','186','178')],
    ['p','El encaje es débil. La entreplanta es un nivel «dentro de una planta», y aquí la losa cierra por completo la planta baja. Además, no resolvería el arranque de la cubierta ni el mínimo de dos plantas.'],
    ['c','Si el altillo se considera vacío de cubierta, no cumple el artículo 100.5. Con un forjado de techo, el espacio pasa a ser planta primera y solo queda sin uso el hueco sobre ese forjado.']]}[k];}
const anxB=t=>t.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
function anxHtml(A){return A.map(([t,a,b,c])=>t==='h'?`<div style="font-weight:650;margin:10px 0 3px">${a}</div>`:t==='p'?`<p style="margin:0 0 7px">${anxB(a)}</p>`:t==='c'?`<div style="border-left:3px solid #b32d1b;background:#fff;padding:6px 9px;margin:8px 0"><b>Conclusión.</b> ${anxB(a)}</div>`:`<figure style="margin:6px 0 9px"><img src="${ANX_IMG[a]}" alt="${c}" loading="lazy" style="display:block;width:100%;height:auto;background:#fff;border:1px solid #d9d9d4"><figcaption style="font-size:11px;color:var(--mut);margin-top:3px">${c}</figcaption></figure>`).join('');}
const anxPic=k=>new Promise((ok,ko)=>{const i=new Image(); i.onload=()=>{const c=document.createElement('canvas'); c.width=i.naturalWidth; c.height=i.naturalHeight; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(i,0,0); ok({d:c.toDataURL('image/jpeg',0.86),r:c.height/c.width});}; i.onerror=()=>ko(new Error('no se pudo cargar un recorte de la norma')); i.src=ANX_IMG[k];});
async function exportAnexo(){
  if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el anexo previo…');
  try{const jsPDF=await pdfLibs(), doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true}), today=new Date().toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}), RED=[150,40,27], X=18, W=174, Y0=20, Y1=280, LH=4.7; let y=Y0, nr=0;
    const I=nIssues().filter(i=>!nSolved(i[0])), O=nOthers(), P={}; for(const k of ['sec',...I.flatMap(i=>anxSec(i[0]).filter(b=>b[0]==='i').map(b=>b[1]))]) P[k]=P[k]||await anxPic(k);
    const font=(b,s=10.5)=>{doc.setFont('helvetica',b?'bold':'normal'); doc.setFontSize(s);}, page=()=>{doc.addPage(); y=Y0;}, need=h=>{if(y+h>Y1) page();};
    const wrap=(t,w,s=10.5)=>{const T=pdfSafe(t).split('**').flatMap((p,i)=>p.split(/(\s+)/).filter(Boolean).map(q=>[q,i%2])), out=[[]]; let x=0; for(const [q,b] of T){font(b,s); const l=doc.getTextWidth(q); if(x+l>w&&q.trim()){out.push([]); x=0;} if(!q.trim()&&!x) continue; out[out.length-1].push([q,b,x]); x+=l;} return out;};
    const put=(L,x,s=10.5)=>{for(const l of L){if(y+LH>Y1) page(); for(const [q,b,dx] of l){font(b,s); doc.text(q,x+dx,y+3.6);} y+=LH;}};
    const hOf=(b)=>b[0]==='i'?W*b[2]*P[b[1]].r+9:b[0]==='h'?8:b[0]==='c'?wrap('**Conclusión.** '+b[1],W-8).length*LH+7:Math.min(3,wrap(b[1],W).length)*LH;
    const H1=(t,nx=20)=>{need(12+nx); if(y>Y0+1) y+=4; font(1,13); doc.setTextColor(...RED); doc.text(pdfSafe(t),X,y+4.5); doc.setTextColor(0); y+=8.5;};
    const para=t=>{const L=wrap(t,W); if(L.length>1) need(2*LH); put(L,X); y+=2.2;};
    const blk=(b,nx)=>{const [t,a,f,c]=b;
      if(t==='h'){need(8+(nx?nx[0]==='i'?(hOf(nx)-9)*0.6+9:Math.min(hOf(nx),3*LH):0)); y+=1; font(1,11); doc.text(pdfSafe(a),X,y+4); y+=6.6;}
      else if(t==='p'){if(nx&&nx[0]==='i') need(hOf(b)+(hOf(nx)-9)*0.6+11); para(a);}
      else if(t==='c'){const L=wrap('**Conclusión.** '+a,W-8), h=L.length*LH+4; need(h); doc.setFillColor(251,234,234); doc.rect(X,y,W,h,'F'); doc.setFillColor(...RED); doc.rect(X,y,1.2,h,'F'); y+=2; put(L,X+5); y+=5;}
      else {let w=W*f, h=w*P[a].r; const av=Y1-y-8; if(h>av){if(av/h>=0.6){h=av; w=h/P[a].r;} else page();} doc.addImage(P[a].d,'JPEG',X+(W-w)/2,y,w,h); doc.setDrawColor(205); doc.setLineWidth(0.15); doc.rect(X+(W-w)/2,y,w,h); y+=h+3.6; font(0,8); doc.setTextColor(90); doc.text(pdfSafe(`Recorte ${++nr}. ${c}`),X+W/2,y,{align:'center'}); doc.setTextColor(0); y+=4;}};
    const tab=(head,body,cs)=>{doc.autoTable({startY:y,head:[head],body:body.map(r=>r.map(pdfSafe)),theme:'grid',rowPageBreak:'avoid',styles:{font:'helvetica',fontSize:9,cellPadding:1.05,lineColor:[215,215,210],lineWidth:0.1,valign:'middle',textColor:20},headStyles:{fillColor:RED,textColor:255},columnStyles:cs,margin:{left:X,right:210-X-W,top:Y0,bottom:297-Y1}}); y=doc.lastAutoTable.finalY+4;};
    font(1,19); doc.text('Anexo previo de incumplimientos',X,y+4); y+=10; font(0,11); doc.setTextColor(80); doc.setFontSize(10); doc.text(pdfSafe(SITE_L),X,y+1); doc.text(pdfSafe(`Ref. catastral ${SITE_RC} · ${today}`),X,y+6); doc.setTextColor(0); y+=10;
    {const L=wrap('**Documento de trabajo. No forma parte del proyecto.** Recoge lo que el proyecto no cumple todavía, para no olvidarlo. Se vacía a medida que se resuelve. Cuando no quede nada, solo se entrega el anejo justificativo.',W-8), h=L.length*LH+4; doc.setFillColor(253,246,230); doc.rect(X,y,W,h,'F'); doc.setFillColor(201,138,27); doc.rect(X,y,1.2,h,'F'); y+=2; put(L,X+5); y+=5;}
    let n=1; H1(`${n++}. Resumen`); const A={i_plantas:['93.5 y 93.6 (pág. 185), plano 9','Dos plantas','Baja y altillo de trastero'],i_alero:['93.3 (pág. 184)','6,50 a 7,00 m con dos plantas',fmt(anxH(),2)+' m'],i_cub:['100.2 (pág. 192)','0,30 m como máximo sobre el último forjado',fmt(anxCub(),2)+' m'],i_altillo:['100.5 (pág. 192)','No usar el vacío de cubierta',fmt(supCalc().cpa,0)+' m² de trastero']};
    tab(['Condición','Dónde está','La norma pide','El proyecto tiene'],[...I.map(i=>[i[1],'NNSS, '+A[i[0]][0],A[i[0]][1],A[i[0]][2]]),...O.map(c=>[c.n,c.norma,c.lim,c.valor])],{0:{cellWidth:46,fontStyle:'bold'},1:{cellWidth:44},2:{cellWidth:44}});
    if(I.length){para('Los artículos son de las Normas Subsidiarias de Cabeza del Buey, aprobadas el 4 de marzo de 1988, en el texto refundido de SITEX de 27/12/2022. Cada recorte es una imagen de la página original, con el resaltado añadido aquí. Se parte de que la obra es de nueva planta.');}
    for(const i of I){const B=anxSec(i[0]); H1(`${n++}. ${i[1]}`,8+(hOf(B[1])-9)*0.6+9); B.forEach((b,j)=>blk(b,B[j+1]));}
    if(!nSolved('i_alero')&&!nSolved('i_cub')){const h=W*P.sec.r; H1(`${n++}. Solución común de las condiciones urbanísticas`,6*LH);
      para('Con dos plantas, el alero entre 6,50 y 7,00 m y un forjado de techo del que arranque la cubierta, se resuelven todas a la vez. El altillo pasa a ser planta primera y el hueco sobre su techo queda sin uso.'); para('El cambio obliga a revisar la estructura y la cimentación, la escalera, la protección contra incendios, la superficie construida y el presupuesto. No conviene avanzar en esas partes sin el criterio municipal.'); if(Math.abs(anxH()-5.45)<0.006){need(h+8); doc.addImage(P.sec.d,'JPEG',X,y,W,h); y+=h+3.4; font(0,8); doc.setTextColor(90); doc.text(pdfSafe('Sección perpendicular a la calle, con cotas en metros desde la acera. Verde: altura con dos plantas. Ocre: con una.'),X+W/2,y,{align:'center'}); doc.setTextColor(0); y+=4;}}
    if(O.length){H1(`${n++}. Habitabilidad y seguridad`,3*LH); for(const c of O) para(`**${c.n}.** El proyecto tiene ${c.valor} y la norma pide ${c.lim}, según ${c.norma}. ${nHow(c)}`);}
    if(I.length){H1(`${n++}. Consulta al Ayuntamiento`,3*LH); para('Se propone pedir por escrito, junto con la cédula o el informe urbanístico, respuesta a estas cuestiones:'); const on=k=>I.some(i=>i[0]===k), Q=[on('i_plantas')&&`Si la parcela ${SITE_RC} está en el tramo de tres plantas de la C/ Cerrillo y, por tanto, el mínimo son dos (artículos 93.5 y 93.6).`,on('i_plantas')&&'Si un altillo no habitable con losa cuenta como planta (artículo 92.7).',on('i_alero')&&'Si la altura se mide hasta el alero (artículo 93.3) o hasta el último forjado (artículo 94.1).',(on('i_cub')||on('i_altillo'))&&'Si se admite alguna excepción al arranque de la cubierta y al uso del espacio bajo ella (artículos 100.2 y 100.5).'].filter(Boolean);
      Q.forEach((q,j)=>{const L=wrap(q,W-8); need(L.length*LH); font(0); doc.text(`${j+1}.`,X+1,y+3.6); put(L,X+8); y+=1.4;}); y+=1; para('Mientras no haya respuesta, este anexo recoge una interpretación de la norma. El criterio definitivo corresponde al Ayuntamiento de Cabeza del Buey.');}
    const N=doc.getNumberOfPages(); for(let p=1;p<=N;p++){doc.setPage(p); font(0,8); doc.setTextColor(120); doc.text(pdfSafe('Anexo previo de incumplimientos · documento de trabajo · '+SITE_T),X,289); doc.text(`Página ${p} de ${N}`,X+W,289,{align:'right'}); doc.setTextColor(0);}
    pdfMsg(null); await saveFile(`${FN}_anexo_previo_incumplimientos_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el anexo: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
const NALE=0.20;   // vuelo del faldón a la calle (55_roof.js)
// círculo libre de una estancia: el mayor que cabe entre paredes, muebles y barrido de puertas (rejilla de 2 a 5 cm)
const RCIRC={};
function roomCircle(k,n){const key=k+n; if(RCIRC[key]) return RCIRC[key]; const Rr=ROOM_AREAS[k].find(r=>r[0]===n)[1], hit=(x,z)=>Rr.find(([a,b,c,d])=>x>=a-1e-6&&x<=b+1e-6&&z>=c-1e-6&&z<=d+1e-6);
  const obs=FURN.filter(f=>f.fl===k&&!['baldas','baldasVest','micro'].includes(f.t)&&Rr.some(([a,b,c,d])=>f.x1>a&&f.x0<b&&f.z1>c&&f.z0<d)), dR=(x,z,r)=>Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1));
  const sw=[]; if(k==='pb'&&n!=='Baño 2') for(const l of LEAVES){const px=l.piv.position.x, pz=l.piv.position.z, D=DOORS.find(D=>!D.slide&&(D.o==='h'?Math.abs(D.at-pz)<0.06&&Math.min(Math.abs(D.a-px),Math.abs(D.b-px))<0.03:Math.abs(D.at-px)<0.06&&Math.min(Math.abs(D.a-pz),Math.abs(D.b-pz))<0.03)); if(D&&D.y0<1) sw.push([px,pz,l.cdir,l.sdir,D.L]);}
  const dS=(x,z,[px,pz,c,s,L])=>{const u=(x-px)*c[0]+(z-pz)*c[1], v=(x-px)*s[0]+(z-pz)*s[1]; if(u>=0&&v>=0) return Math.max(0,Math.hypot(u,v)-L); return v<0?Math.hypot(Math.max(0,-u,u-L),v):Math.hypot(u,Math.max(0,v-L));};
  const DIR=Array.from({length:64},(_,i)=>[Math.cos(i*Math.PI/32),Math.sin(i*Math.PI/32)]), ray=(x,z,[ux,uz])=>{let t=0; for(let g=0;g<6;g++){const q=hit(x+ux*(t+1e-4),z+uz*(t+1e-4)); if(!q) return t; const tx=ux>1e-9?(q[1]-x)/ux:ux<-1e-9?(q[0]-x)/ux:1e9, tz=uz>1e-9?(q[3]-z)/uz:uz<-1e-9?(q[2]-z)/uz:1e9; t=Math.max(t+1e-4,Math.min(tx,tz));} return t;};
  let B={x:0,z:0,r:0}; for(const [a,b,c,d] of Rr){const st=(b-a)*(d-c)<12?0.02:0.05; for(let x=a+st;x<b;x+=st) for(let z=c+st;z<d;z+=st){let r=9; for(const o of obs){r=Math.min(r,dR(x,z,o)); if(r<=B.r) break;} if(r<=B.r) continue; for(const s of sw){r=Math.min(r,dS(x,z,s)); if(r<=B.r) break;} if(r<=B.r) continue; for(const u of DIR){r=Math.min(r,ray(x,z,u)); if(r<=B.r) break;} if(r>B.r+1e-6) B={x,z,r};}}
  return RCIRC[key]=B;}
// ---------- panel «Urbanismo»: habitabilidad y seguridad comprobables desde el modelo; condiciones del planeamiento, pendientes de documento ----------
function nCalc(){const S=supCalc(), occ=S.cpb/S.sol, edi=S.ct/S.sol, ints=DOORS.filter(d=>!d.ext&&d.at!==5.49), dmin=Math.min(...ints.map(d=>d.L)), M='Modelo', P='Pendiente', C=[], u=n=>(S.P.pb.find(x=>x.n===n)||{u:0,minW:0}), dist=u('Distribuidor');
  const add=(g,n,norma,valor,lim,ok,src=M)=>C.push({g,n,norma,valor,lim,ok,src});
  const glz=(x0,x1,z0,z1)=>MEAS.walls.reduce((s,w)=>s+(w.ops||[]).filter(o=>o.glass).reduce((q,o)=>{const ax=(w.x1-w.x0)>=(w.z1-w.z0), x=ax?(o.a+o.b)/2:(w.x0+w.x1)/2, z=ax?(w.z0+w.z1)/2:(o.a+o.b)/2; return x>x0-0.4&&x<x1+0.4&&z>z0-0.4&&z<z1+0.4?q+(o.b-o.a)*(o.y1-o.y0):q;},0),0);
  // Normas Subsidiarias vigentes: texto refundido de SITEX (27/12/2022); arts. 92 a 101 según modificación aprobada el 10/02/1994
  const N=a=>'NNSS 1988, '+a, CR='Criterio municipal', H=RE+HY;
  add('Urbanismo','Altura al alero en fachada',N('art. 93.3'),fmt(H,2)+' m','6,50 a 7,00 m (dos plantas) · 3,50 a 4,00 m (una)',(H>=6.5&&H<=7)||(H>=3.5&&H<=4));
  add('Urbanismo','Arranque de la cubierta sobre el último forjado',N('art. 100.2'),fmt(RE-FL1,2)+' m','≤ 0,30 m',RE-FL1<=0.3);
  add('Urbanismo','Número de plantas en C/ Cerrillo',N('art. 93.5 y 93.6, plano 9'),'baja y altillo no habitable','máximo 3 · mínimo 2',null,CR);
  add('Urbanismo','Uso del altillo bajo cubierta',N('art. 100.5'),fmt(S.cpa,1)+' m² de trastero','el vacío de cubierta no se admite como superficie utilizable',null,CR);
  add('Urbanismo','Material de cubierta',N('art. 100.1'),'panel imitación teja, color terracota','teja o similar, acorde con el entorno',null,CR);
  add('Urbanismo','Pendiente y sistema de cubierta',N('art. 100.2'),'dos aguas','los predominantes en el frente de la manzana',null,'A justificar');
  add('Urbanismo','Vuelo del alero a la calle',N('art. 97.4'),fmt(NALE,2)+' m','≤ 0,50 m y < 5 % del ancho (calle de más de '+fmt(NALE/0.05,0)+' m)',NALE<=0.5);
  add('Urbanismo','Ventanas de fachada',N('art. 98.2'),'0,78 × 1,60 y 0,50 × 0,75 m','más altas que anchas',true);
  add('Urbanismo','Puerta de la cochera',N('art. 98.2'),'3,01 × 2,60 m','los huecos tenderán a ser verticales',null,CR);
  add('Urbanismo','Patio de parcela',N('art. 95.2'),'círculo de 4,98 m','≥ 3,00 m y ≥ 1/3 de la altura ('+fmt(H/3,2)+' m)',4.98>=Math.max(3,H/3));
  add('Urbanismo','Vivienda exterior',N('art. 105'),'ventana del recibidor a la calle','hueco a calle, plaza o jardín público',true);
  add('Urbanismo','Altura interior de vivienda',N('art. 93.7'),fmt(FT,2)+' m','≥ 2,40 m',FT>=2.4);
  add('Urbanismo','Medianeras vistas',N('art. 99.3'),'enfoscadas y pintadas','tratadas como fachada',null,'A proyectar');
  add('Urbanismo','Ocupación de la parcela',N('art. 92'),fmt(occ*100,1)+' %','sin porcentaje fijado en el texto refundido',null,'Sin límite numérico');
  add('Urbanismo','Edificabilidad',N('art. 92'),fmt(edi,2)+' m²/m²','sin coeficiente fijado en el texto refundido',null,'Sin límite numérico');
  add('Habitabilidad','Superficie útil de vivienda','Decreto 10/2019, 2.1.B',fmt(S.uv,2)+' m²','≥ 25 m²',S.uv>=25);
  add('Habitabilidad','Altura libre en planta baja','Decreto 10/2019, 2.1.B',fmt(FT,2)+' m bajo falso techo','≥ 2,50 m',FT>=2.5);
  add('Habitabilidad','Altillo como pieza habitable','Decreto 10/2019, 2.1.B','1,78 m en el alero · 2,90 m en cumbrera · '+fmt(TR.yb-FL1-0.035,2)+' m bajo la cercha','≥ 2,50 m si fuera habitable',null,'No habitable');
  add('Habitabilidad','Puertas interiores (hueco mínimo)','Decreto 10/2019, 2.1.B',fmt(dmin,2)+' m','hueco ≥ 0,845 m (hoja 0,825)',dmin>=0.845);
  {const T=['Salón y comedor','Cocina','Dormitorio','Baño 1'].map(n=>[n,2*roomCircle('pb',n).r]); add('Habitabilidad','Círculo libre de 1,20 m','Decreto 10/2019, 2.1.A',T.map(([n,d])=>n.replace(' y comedor','').toLowerCase()+' '+fmt(Math.floor(d*100+1e-6)/100,2)).join(' · ')+' m','Ø ≥ 1,20 m, sin muebles ni barrido de puertas',T.every(t=>t[1]>=1.2-1e-6));
   const c=FURN.find(f=>f.t==='cama'&&f.fl==='pb'), w=FURN.find(f=>f.t==='armario'&&f.fl==='pb'), p=[c.x0-w.x1,12.50-c.x1,3.14-c.z1]; add('Habitabilidad','Pasos junto a la cama','Decreto 10/2019, 2.1.A',p.map(v=>fmt(v,2)).join(' · ')+' m','≥ 0,80 m',Math.min(...p)>=0.8-1e-6);}
  add('Habitabilidad','Puerta de acceso a la vivienda','Criterio habitual',fmt(DOORS[0].L,2)+' m','≥ 0,80 m',DOORS[0].L>=0.8);
  add('Habitabilidad','Distribuidor','Decreto 10/2019, 2.1.B',fmt(dist.minW,2)+' m','≥ 1,00 m',dist.minW>=1);
  add('Habitabilidad','Escalera al altillo, huella','DB SUA 1, 4.1 (uso restringido)',fmt(STQ.run,2)+' m','≥ 0,22 m',STQ.run>=0.22-1e-6);
  add('Habitabilidad','Escalera al altillo, tabica','DB SUA 1, 4.1 (uso restringido)',fmt(STQ.rise,3)+' m · '+STQ.n+' tabicas','≤ 0,20 m',STQ.rise<=0.20);
  add('Habitabilidad','Escalera al altillo, anchura','DB SUA 1, 4.1 (uso restringido)','0,90 m','≥ 0,80 m',true);
  {const a=glz(8.8,12.5,0.3,3.1), A=u('Dormitorio').u; add('Habitabilidad','Iluminación natural del dormitorio','Decreto 10/2019, 2.3',`${fmt(a,2)} m² = 1/${fmt(A/a,1)} de la superficie`,'≥ 1/10',a/A>=0.1);}
  {const a=glz(12.5,15.9,5.4,8.6)+0.87*1.72*0.85+(1.62*2.60)*0.5+0.78*1.60, A=u('Salón y comedor').u+u('Cocina').u; add('Habitabilidad','Iluminación natural de salón, comedor y cocina (espacio único)','Decreto 10/2019, 2.3',`${fmt(a,2)} m² = 1/${fmt(A/a,1)} de la superficie`,'≥ 1/10',a/A>=0.1);}
  {const uk=u('Cocina').u, wk=1.20*1.04;
add('Habitabilidad','Cocina: ventilación general','DB HS 3, 3.1.1','natural, con rejillas alta y baja al patio','sistema mecánico o híbrido, con conducto de extracción',false);
  add('Habitabilidad','Cocina: extracción de la zona de cocción','DB HS 3, 2 y 3.1.1','campana con conducto propio de Ø125 a cubierta','≥ 50 l/s, con conducto independiente',true);
  add('Habitabilidad','Cocina: ventana practicable','DB HS 3, 3.1.1 y 4.4',fmt(wk/2,2)+' m² (media ventana)','≥ 1/20 de la superficie ('+fmt(uk/20,2)+' m²)',wk/2>=uk/20);
  add('Habitabilidad','Cocina: paso de aire con la corredera cerrada','DB HS 3, tabla 4.1','holgura inferior de la corredera','≥ 70 cm²',true);}
  add('Habitabilidad','Salón: entrada de aire','DB HS 3, tabla 2.1 y 3.1.1','aireador en la ventana del recibidor, a '+fmt(VREC.y1-0.025-HY,2)+' m del suelo','≥ 6 l/s y 24 cm² libres · a más de 1,80 m',true);
  add('Habitabilidad','Dormitorio: entrada de aire','DB HS 3, tabla 2.1 y 3.1.1','aireador en la ventana, sin dibujar','≥ 8 l/s y 32 cm² libres · a más de 1,80 m',null,'A proyectar');
  add('Habitabilidad','Extracción del baño 1','DB HS 3, 3.2','salida por la pared del patio','boca en cubierta, a 3 m o más de huecos',false);
  add('Habitabilidad','Baño 2 y lavandería','Uso','solo accesibles desde el patio','acceso a cubierto recomendable',null,'Observación');
  add('Seguridad','Cochera: local de riesgo especial bajo','DB SI 1, tablas 2.1 y 2.2',fmt(u('Cochera').u,1)+' m²','cochera y altillo forman una zona; losa REI 90, muros EI 90 y puerta EI2 45-C5 a la vivienda',null,'A justificar por el técnico');
  add('Seguridad','Barandilla del hueco del altillo','DB SUA 1, 3.2','1,00 m','≥ 0,90 m (desnivel ≤ 6 m)',true);
  return C;}
const norEl=$('nor');
// tareas urbanísticas por comprobar: se marcan a mano y se guardan en este navegador
const NTK='rc24-urb-tareas'; let NTD={}; try{NTD=JSON.parse(localStorage.getItem(NTK)||'{}')||{};}catch(e){}
function nTasks(){const S=supCalc(); return [
  ['cedula','Pedir la cédula o el informe urbanístico',`Solicitar al Ayuntamiento el informe de la parcela ${SITE_RC.replace(/\s/g,'')}. Pedir por escrito el criterio sobre altura, altillo y cubierta antes de redactar el proyecto.`],
  ['norma','Confirmar qué planeamiento está en vigor','SITEX da por vigentes las Normas Subsidiarias aprobadas el 4 de marzo de 1988, con sus modificaciones refundidas a 27/12/2022. El Plan General figura en trámite: preguntar si ya hay aprobación.'],
  ['ocup','Ocupación y edificabilidad',`El texto refundido las define, pero no fija un valor para la zona residencial. Proyecto: ${fmt(S.cpb/S.sol*100,0)} % y ${fmt(S.ct/S.sol,2)} m²/m². Confirmar con el Ayuntamiento.`],
  ['cubierta','Material de la cubierta','El art. 100.1 pide teja o similar, acorde con el entorno. Preguntar si el panel sándwich imitación teja se acepta como «similar».'],
  ['lluvia','Agua de lluvia a la calle','El faldón de la fachada vierte libre a C/ Cerrillo. El art. 100.2 cuenta con un canalón en el arranque de la cubierta: preguntar si es obligatorio.'],
  ['vado','Licencia de vado permanente','Pedir la licencia de vado, con su número para la placa, y el permiso de obra para rebajar el acerado. Preguntar por la pendiente máxima: el acerado mide unos 0,80 m y el rebaje ocupa todo su ancho.'],
  ['huecos','Huecos en fachada','Las tres ventanas del altillo y la del recibidor son verticales y cumplen el art. 98.2. La puerta de la cochera es más ancha que alta: confirmar que se admite.'],
  ['sanea','Conexión de saneamiento','Preguntar si el Ayuntamiento exige arqueta de acometida. El patio y la cochera desaguan por sumideros sifónicos a la red de residuales: preguntar si piden separador de grasas en la cochera. El proyecto une residuales y pluviales en Y bajo la barbacoa y acomete al colector municipal.']];}
// incumplimientos urbanísticos por resolver en el proyecto: quedan a la vista hasta marcarlos
function nRender(){const C=nCalc(), ko=C.filter(c=>c.ok===false).length, pe=C.filter(c=>c.ok==null).length, I=nIssues(), O=nOthers(), np=nPend(), op=new Set([...norEl.querySelectorAll('details[open]')].map(d=>d.dataset.anx)), stp=norEl.scrollTop;
  const isRow=([k,t,d,auto])=>{const on=nSolved(k); return `<div style="padding:7px 0;border-top:1px solid #efc9c4"><label style="display:flex;gap:8px;align-items:flex-start;cursor:${auto?'default':'pointer'}"><input type="checkbox" ${auto?'disabled title="Se marca sola cuando el modelo cumple"':`data-ntk="${k}"`}${on?' checked':''} style="margin-top:3px;flex:none"><span><b>${t}</b>${on?' <small style="color:#2f6b4a">Resuelto</small>':''}<br><span style="color:var(--mut)">${d}</span></span></label>${on?'':`<details data-anx="${k}"${op.has(k)?' open':''} style="margin:4px 0 0 24px"><summary style="cursor:pointer;color:#96281b">Texto de la norma y razonamiento</summary><div style="padding-top:4px">${anxHtml(anxSec(k))}</div></details>`}</div>`;};
  norEl.innerHTML=`<div class="bhead"><div><h2>Urbanismo</h2></div><div style="display:flex;gap:6px"><button class="btn" id="norClose">Cerrar</button></div></div>
  ${np?`<section class="bminote" id="norAnx" style="border-color:#c0392b;background:#fbeaea;margin-top:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:15px">Anexo previo: lo que no cumple</b><button class="btn" id="anxPdf" style="border-color:#96281b;color:#96281b;font-weight:600">Descargar anexo (PDF)</button></div>
   <div style="margin:4px 0 8px">Documento de trabajo, <b>no va en el proyecto</b>. Recuerda lo que falta por resolver y desaparece cuando no quede nada. <b>${np} ${np===1?'condición pendiente':'condiciones pendientes'}.</b></div>
   <b>Urbanismo</b>${I.map(isRow).join('')}
   <div style="padding:7px 0;border-top:1px solid #efc9c4">${nFix()}</div>
   ${O.length?`<b>Habitabilidad y seguridad</b>${O.map(c=>`<div style="padding:7px 0;border-top:1px solid #efc9c4"><b>${c.n}</b><br><span style="color:var(--mut)">Proyecto: ${c.valor}. Norma: ${c.lim} (${c.norma}). ${nHow(c)}</span></div>`).join('')}`:''}
   <div style="padding-top:7px;border-top:1px solid #efc9c4;color:var(--mut)">Las medidas se marcan solas cuando el modelo cumple. El mínimo de plantas y el uso del altillo se marcan a mano, porque dependen del Ayuntamiento.</div></section>`:''}
  <section class="bminote" id="norTk" style="border-color:#c98a1b;background:#fdf6e6;margin-top:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><b style="font-size:14px">Tareas por comprobar</b><span id="norTkN" style="color:#7a5410"></span></div>
   ${nTasks().map(([k,t,d])=>`<label style="display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-top:1px solid #ecdcb4;cursor:pointer"><input type="checkbox" data-ntk="${k}"${NTD[k]?' checked':''} style="margin-top:3px;flex:none"><span><b>${t}</b><br><span style="color:var(--mut)">${d}</span></span></label>`).join('')}</section>
  <section class="bminote" id="norAnj" style="border-color:#2f6b4a;background:#e8f2ec;margin-top:8px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:15px">Anejo justificativo: documento del proyecto</b><button class="btn" id="norRep" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Descargar anejo (PDF)</button></div>
   <div style="margin-top:4px">${np?`<b>Borrador.</b> No se puede dar por definitivo mientras el anexo previo tenga condiciones pendientes.`:`<b>Listo para el proyecto.</b> No quedan condiciones pendientes, así que el anexo previo ya no se muestra. <button class="btn" id="anxRe">Reabrir el anexo</button>`}</div>
   <div style="margin-top:6px">${ko?`<b style="color:#96281b">${ko} no cumplen</b>`:'Ninguna comprobación incumple'} · ${C.length-ko-pe} cumplen · ${pe} pendientes o a proyectar. Valores medidos en el modelo y contrastados con las Normas Subsidiarias (texto refundido de SITEX, 27/12/2022). El criterio definitivo es el del Ayuntamiento.</div></section>
  ${['Urbanismo','Habitabilidad','Seguridad'].map(g=>`<h3 class="fh">${g}</h3><div class="btw"><table class="bt" style="min-width:560px"><thead><tr><th></th><th>Comprobación</th><th>Norma</th><th class="n">Proyecto</th><th class="n">Límite</th><th>Estado</th></tr></thead><tbody>
   ${C.filter(c=>c.g===g).map(c=>`<tr><td><span class="nchk ${c.ok==null?'':c.ok?'ok':'ko'}">${c.ok==null?'·':c.ok?'✓':'✕'}</span></td><td>${c.n}</td><td style="color:var(--mut)">${c.norma}</td><td class="n">${c.valor}</td><td class="n">${c.lim}</td><td><small style="color:${c.src==='Modelo'?'#2f5f8a':'#9a6a2a'}">${c.ok===false?'No cumple':c.src==='Modelo'?'Cumple':c.src}</small></td></tr>`).join('')}</tbody></table></div>`).join('')}`;
  $('norClose').onclick=()=>SIDE.nor(false); $('norRep').onclick=exportReport; if(np) $('anxPdf').onclick=exportAnexo;
  const save=()=>{try{localStorage.setItem(NTK,JSON.stringify(NTD));}catch(_){}}; if(!np) $('anxRe').onclick=()=>{delete NTD.i_plantas; delete NTD.i_altillo; save(); nRender();};
  {const T=nTasks(), n=T.filter(t=>!NTD[t[0]]).length; $('norTkN').textContent=n?`${n} de ${T.length} pendientes`:'Todas comprobadas';}
  norEl.querySelectorAll('[data-ntk]').forEach(b=>b.onchange=()=>{NTD[b.dataset.ntk]=b.checked?1:0; save(); nRender();}); norEl.scrollTop=stp;}
regSide('nor','norBtn',nRender);
// ---------- instalación eléctrica: previsión, circuitos, esquema unifilar y justificación del REBT ----------
const EKEY='rc24-electricidad';
let ELS={ks:0.4,ve:false,rx:{del:[],mod:{},add:[]}}; try{const e=JSON.parse(localStorage.getItem(EKEY)||'null'); if(e) ELS={...ELS,...e};}catch(e){}
ELS.rx={del:[],mod:{},add:[],...(ELS.rx||{})};   // receptores editados: quitados, modificados (nombre, potencia, circuito) y añadidos
const eSave=()=>{try{localStorage.setItem(EKEY,JSON.stringify(ELS));}catch(e){}};
// ITC-BT-25, tabla 1: potencia prevista por toma, factores de simultaneidad y utilización, tomas máximas, PIA, sección y tubo
const REBT25={C1:{n:'Iluminación',P:200,fs:0.75,fu:0.5,max:30,In:10,S:1.5,T:16},C2:{n:'Tomas de uso general',P:3450,fs:0.2,fu:0.25,max:20,In:16,S:2.5,T:20},
  C3:{n:'Cocina y horno',P:5400,fs:0.5,fu:0.75,max:2,In:25,S:6,T:25},C4:{n:'Lavadora, lavavajillas y termo',P:3450,fs:0.66,fu:0.75,max:3,In:20,S:4,T:20},
  'C4s':{n:'C4 desdoblado (un receptor)',P:3450,fs:1,fu:0.75,max:1,In:16,S:2.5,T:20},C5:{n:'Baño y cuarto de cocina',P:3450,fs:0.4,fu:0.5,max:6,In:16,S:2.5,T:20},
  C8:{n:'Calefacción',P:5750,In:25,S:6,T:25},C9:{n:'Aire acondicionado',P:5750,In:25,S:6,T:25},C10:{n:'Secadora',P:3450,fs:1,fu:0.75,max:1,In:16,S:2.5,T:20},C11:{n:'Automatización',P:2300,In:10,S:1.5,T:16}};
const IZ={1.5:17.5,2.5:24,4:32,6:41,10:57,16:76,25:101,35:125};   // A admisibles, cobre PVC, 2 conductores cargados, tubo empotrado (método B1, ITC-BT-19)
const TUBO={1.5:16,2.5:20,4:20,6:25,10:32,16:32,25:40,35:40}, SECS=[1.5,2.5,4,6,10,16,25,35], GAMMA=48;
const CGMP={x:0.94,z:5.60}, CPMP={x:0,z:1.65};   // cuadro del modelo: recibidor, empotrado a la izquierda de la puerta de la cochera; caja de protección y medida en el armario de la fachada
// dotación mínima por estancia (ITC-BT-25, tabla 2) y dotación de proyecto
function eRoomType(n){return /cocina/i.test(n)?'cocina':/salón|comedor/i.test(n)?'salon':/dormitorio/i.test(n)?'dorm':/baño/i.test(n)?'bano':/vestidor/i.test(n)?'vest':/lavander/i.test(n)?'lav':/mirador/i.test(n)?'estar':'paso';}
// dotación de cada estancia contada en el modelo: puntos de luz, tomas y mecanismos registrados al construirlo (ELREG)
function eRoomOf(p){let best=null, bd=1e9; const fl=p.fl||(p.y>FL1-0.2?'pa':'pb');
  for(const [n,R] of ROOM_AREAS[fl]) if(!/Desembarco/.test(n)) for(const [a,b,c,d] of R){const dx=Math.max(a-p.x,0,p.x-b), dz=Math.max(c-p.z,0,p.z-d), dd=Math.hypot(dx,dz); if(dd<bd){bd=dd; best=n;}}
  return bd<1.3?{n:best,fl}:null;}   // el desembarco de la escalera se cuenta con el dormitorio-estudio, al que se abre
// ---------- listado editable de receptores por estancia: lo que hay en el modelo más los cambios del usuario ----------
function eZone(n){const f=eRect(n); if(!f) return 'ext'; if(f.k==='pa') return 'pa'; return Math.min(...f.R.map(r=>r[0]))<12.4?'main':'wing';}
function eCircFor(kind,room,hy=0.3){const t=room?eRoomType(room):'', z=room?eZone(room):'ext';
  if(z==='ext') return kind==='luz'?'E1':'new';
  if(kind==='luz') return z==='wing'?'C6':'C1';
  if(kind==='toma') return t==='bano'?'C5':t==='lav'?'C12.2':t==='cocina'&&hy>=0.95?'C12.1':z==='wing'?'C7.1':z==='pa'||room==='Cochera'?'C7.2':'C2';
  return 'new';}
const ERX_LUZ={'Downlight empotrado':15,'Lámpara colgante':60,'Lámpara de cuadro':10,'Punto para ventilador de techo':60};
function eRxBase(){const L=[], add=(id,c,kind,x,z,y,fl,lab,room,P,from=null)=>L.push({id,c,kind,x,z,y,fl,lab,room,P,from});
  ELREG.forEach((p,i)=>{const r=eRoomOf(p), fl=p.fl||(p.y>FL1-0.2?'pa':'pb'), room=r?r.n:'', zone=room?eZone(room):(p.x<12.6?'main':'wing'), t=room?eRoomType(room):'';
    if(p.k==='luz'){const lab=p.sub==='fan'?'Punto para ventilador de techo':p.sub==='cuadro'?'Lámpara de cuadro':p.sub==='globe'||p.sub==='drum'?'Lámpara colgante':'Downlight empotrado'; add('m'+i,zone==='wing'?'C6':'C1','luz',p.x,p.z,p.y,fl,lab,room,ERX_LUZ[lab]);}
    else if(p.k==='toma'){const hy=p.y-(fl==='pa'?FL1:0), c=t==='bano'?'C5':t==='lav'?'C12.2':t==='cocina'&&hy>=0.95?'C12.1':zone==='wing'?'C7.1':zone==='pa'||room==='Cochera'?'C7.2':'C2';
      add('m'+i,c,'toma',p.x,p.z,p.y,fl,c==='C12.1'?'Toma sobre encimera':c==='C5'?'Toma junto al lavabo':'Toma de uso general',room,0);}   // sin receptor definido: la toma no suma potencia propia, la del circuito la fija su PIA
    else if(p.k==='ext') add('m'+i,'E1','ext',p.x,p.z,p.y,'ext',p.sub==='aplique'?'Aplique de fachada':p.sub==='farol'?'Farolillo de pared en el patio':'Proyector empotrado en el suelo','Exterior',8);});
  add('x:frigo','C2','toma',14.88,8.55,0.5,'pb','Frigorífico','Cocina',300); add('x:campana','C2','toma',15.88,6.84,2.1,'pb','Campana extractora','Cocina',250); add('x:micro','C2','toma',15.58,8.55,1.3,'pb','Microondas','Cocina',800);
  add('x:placa','C3','esp',15.64,6.84,0.6,'pb','Placa vitrocerámica y horno','Cocina',5400); add('x:lavavaj','C4.2','esp',15.10,5.42,0.3,'pb','Lavavajillas (previsto)','Cocina',3450);
  add('x:lavadora','C4.1','esp',18.20,5.68,0.4,'pb','Lavadora-secadora','Lavandería',3450);
  const ue=ELREG.filter(p=>p.k==='ue'), dh=ELREG.find(p=>p.k==='dhw');
  if(dh) add('x:acs','C8','esp',dh.x,dh.z,dh.y,'pb','Bomba de calor de calefacción y ACS','Cubierta del cuerpo trasero',2200);
  ue.forEach((p,i)=>add('x:ue'+i,'C9','esp',p.x,p.z,p.y,'pb','Unidad exterior de aire acondicionado','Cubierta del cuerpo trasero',2000));
  ELREG.forEach((p,i)=>{if(p.k!=='ui') return; const fl=p.y>FL1-0.2?'pa':'pb', r=eRoomOf({...p,y:fl==='pa'?FL1+1:1}); add('m'+i,'C9','ui',p.x,p.z,p.y,fl,'Unidad interior de aire acondicionado',r?r.n:'',0,ue[0]||null);});
  [['monitor',1.95,8.55,1.5,'Monitor del videoportero',25,'Salón y comedor'],['placa',0.0,7.52,1.5,'Placa de calle del videoportero',15,'Exterior'],['vent',17.0,6.0,2.95,'Ventilación higrorregulable',100,'Baño 2'],['extb1',11.25,4.10,3.12,'Extractor del baño 1',30,'Distribuidor'],['recirc',18.45,7.2,1.6,'Bomba de recirculación de ACS',40,'Lavandería'],['toldo1',15.45,5.0,2.95,'Motor del toldo del patio',350,'Exterior']].forEach(([k,x,z,y,l,P,room])=>add('x:'+k,'C11','esp',x,z,y,'pb',l,room,P));
  add('x:garaje','E2','esp',2.9,3.8,3.0,'pb','Motor de la puerta de la cochera','Cochera',600);
  if(ELS.ve) add('x:ve','C13','esp',0.6,0.9,1.2,'pb','Punto de recarga del vehículo eléctrico','Cochera',3680);
  // puntos de luz y tomas que faltan para la dotación mínima del REBT (ITC-BT-25, tabla 2), repartidos por el perímetro de la estancia
  for(const k of ['pb','pa']) for(const [n,Rr] of ROOM_AREAS[k]){if(/Desembarco/.test(n)) continue; const mn=eMinOf(n,Rr), t=eRoomType(n), base=k==='pa'?FL1:0, mine=L.filter(p=>p.room===n);
    const has={luz:mine.filter(p=>p.kind==='luz').length, c2:mine.filter(p=>p.kind==='toma'&&/^C(2|7)/.test(p.c)).length, c5:mine.filter(p=>p.kind==='toma'&&/^(C5|C12\.1)$/.test(p.c)).length};
    const [x0,x1,z0,z1]=Rr[0], P=2*((x1-x0)+(z1-z0)), at=f=>{let d=f*P, w=x1-x0, h=z1-z0, e=0.12; if(d<w) return [x0+d,z0+e]; d-=w; if(d<h) return [x1-e,z0+d]; d-=h; if(d<w) return [x1-d,z1-e]; d-=w; return [x0+e,z1-d];};
    const need=[]; for(let i=has.luz;i<mn.luz;i++) need.push('luz'); for(let i=has.c2;i<mn.c2;i++) need.push('c2'); for(let i=has.c5;i<mn.c5;i++) need.push('c5');
    need.forEach((q,i)=>{const id=`q:${n}:${q}${i}`;
      if(q==='luz'){const cx=(x0+x1)/2+(i-(need.length-1)/2)*0.6, cz=(z0+z1)/2; add(id,eCircFor('luz',n),'luz',cx,cz,base+2.45,k,'Downlight empotrado (dotación mínima REBT)',n,15);}
      else {const [x,z]=at((i+0.5)/need.length), hy=q==='c5'?1.1:0.3, c=q==='c5'?(t==='cocina'?'C12.1':'C5'):eCircFor('toma',n,0.3);
        add(id,c,'toma',x,z,base+hy,k,q==='c5'?(t==='cocina'?'Toma sobre encimera (dotación mínima REBT)':'Toma junto al lavabo (dotación mínima REBT)'):'Toma de uso general (dotación mínima REBT)',n,0);}});}
  return L;}
function ePlaceNew(a){const A=ELS.rx.add, i=A.filter(b=>b.room===a.room).indexOf(a), f=eRect(a.room);
  if(f){const [x0,x1,z0,z1]=f.R[0], base=f.k==='pa'?FL1:0, cx=(x0+x1)/2, cz=(z0+z1)/2;
    return {x:cx-0.5+(i%5)*0.25,z:cz+0.3*Math.floor(i/5),fl:f.k,y:base+(a.kind==='luz'?2.45:a.kind==='toma'?0.3:0.6)};}
  return {x:14.5+0.3*(i%8),z:3.5+0.3*Math.floor(i/8),fl:'ext',y:0.4};}
function eRxList(all=false){const X=ELS.rx, del=new Set(X.del), L=[];
  for(const r of eRxBase()){const m=X.mod[r.id]; L.push({...r,...(m||{}),edited:!!m,off:del.has(r.id)});}
  for(const a of X.add) L.push({...a,...ePlaceNew(a),added:true,off:false,from:null});
  let k=0; for(const r of L){r.cSel=r.c; if(r.c==='new'&&!r.off) r.c='CE'+(++k);}   // circuito propio para el receptor
  return all?L:L.filter(r=>!r.off);}
function eBudN(){try{const L=eRxList(); return {luz:L.filter(p=>p.kind==='luz').length,toma:L.filter(p=>p.kind==='toma').length,esp:L.filter(p=>p.kind==='esp'&&p.c!=='C11').length,ext:L.filter(p=>p.kind==='ext'&&p.c==='E1').length};}
  catch(e){return {luz:0,toma:0,esp:0,ext:0};}}   // mediciones del presupuesto a partir del listado de receptores
// dotación mínima de la ITC-BT-25 (tabla 2) para una estancia
function eMinOf(n,R){const t=eRoomType(n), A=R.reduce((s,[a,b,c,d])=>s+(b-a)*(d-c),0), Lm=Math.max(...R.map(([a,b,c,d])=>Math.max(b-a,d-c)));
  return {luz:t==='bano'||t==='lav'?1:t==='vest'?Math.max(1,Math.ceil(A/16)):t==='paso'?Math.max(1,Math.ceil(Lm/5)):(A>10?2:1),
    c2:t==='salon'||t==='dorm'||t==='estar'?Math.max(1,Math.ceil(A/6)):t==='cocina'?2:t==='paso'?(Lm>5?2:1):0, c5:t==='cocina'?3:t==='bano'?1:0};}
function eRooms(RX=eRxList()){const out=[], reg=ELREG.filter(p=>p.k==='int').map(p=>({...p,room:eRoomOf(p)}));
  for(const k of ['pb','pa']) for(const [n,R] of ROOM_AREAS[k]){if(/Desembarco/.test(n)) continue; const A=R.reduce((s,[a,b,c,d])=>s+(b-a)*(d-c),0), Lm=Math.max(...R.map(([a,b,c,d])=>Math.max(b-a,d-c))), xs=R.flatMap(r=>[r[0],r[1]]), zs=R.flatMap(r=>[r[2],r[3]]);
    const t=eRoomType(n), zone=k==='pa'?'pa':Math.min(...xs)<12.4?'main':'wing', {luz:luzMin,c2:c2Min}=eMinOf(n,R);
    const mx=RX.filter(p=>p.room===n), cnt=f=>mx.filter(f).length, luz=cnt(p=>p.kind==='luz');
    const c5=cnt(p=>p.kind==='toma'&&/^(C5|C12\.1)$/.test(p.c)), c2=cnt(p=>p.kind==='toma'&&/^C(2|7)/.test(p.c));   // según el listado de receptores: tomas de uso general (C2/C7) y de tipo C5 (baños y encimera)
    const mn={luz:luzMin,c2:c2Min,c3:t==='cocina'?1:0,c4:t==='cocina'?2:0,c5:t==='cocina'?3:t==='bano'?1:0};
    const pr={luz,c2,c5,c3:t==='cocina'&&RX.some(p=>p.c==='C3')?1:0,c4:t==='cocina'?['C4.1','C4.2','C4.3'].filter(id=>RX.some(p=>p.c===id)).length:0,lav:cnt(p=>p.c==='C12.2'),int:reg.filter(p=>p.room&&p.room.n===n).length};
    const far=Math.max(...xs.flatMap(x=>zs.map(z=>Math.abs(x-CGMP.x)+Math.abs(z-CGMP.z))));
    out.push({n,k,t,A,Lm,zone,mn,pr,far,ok:pr.luz>=mn.luz&&pr.c2>=mn.c2&&pr.c5>=mn.c5});}
  return out;}
function eSec(In,I,L,lim,S0){let S=S0||1.5; const du=s=>2*L*I/(GAMMA*s)/230*100; while((IZ[S]<In||du(S)>lim)&&SECS.indexOf(S)<SECS.length-1) S=SECS[SECS.indexOf(S)+1]; return {S,du:du(S),up:S>(S0||0)};}
function eCalc(){const RX=eRxList(), RM=eRooms(RX), far=(f,extra=0)=>Math.max(0,...RM.filter(f).map(r=>r.far+(r.k==='pa'?FL1:0)))+2.8+extra;
  const inC=id=>RX.filter(p=>p.c===id), nP=id=>inC(id).filter(p=>p.kind!=='esp'&&p.kind!=='ui').length, PS=id=>inC(id).reduce((s,p)=>s+(+p.P||0),0);
  const acN=Math.max(1,inC('C9').filter(p=>p.kind==='esp').length), C=[], PIAS=[10,16,20,25,32,40,50,63];
  // con receptores definidos (o.P), I = ΣP/230 y el PIA sube si hace falta; en los demás, el mayor entre la previsión de la tabla 1 de la ITC-BT-25 y los receptores del listado
  const add=(id,tipo,name,rec,n,L,o={})=>{const rx=inC(id); if(!rx.length) return; const T=REBT25[tipo]||{}, Pr=PS(id); let In=o.In||T.In, I, over=false, bump=false;
    if(o.P){I=Pr/230; if(I>In){In=PIAS.find(v=>v>=I)||63; bump=true; if(I>In) over=true;}}
    else {const f=T.fs!=null?T.fs*T.fu:1, It=T.fs!=null?n*(T.P/230)*T.fs*T.fu:T.P/230, Ir=Pr*f/230; over=Ir>In; I=Math.min(Math.max(It,Ir),In);}   // las tomas y puntos de luz no se suman uno a uno: el circuito queda limitado por su PIA (16 A → 3.450 W con 2,5 mm²)
    const ed=rx.some(p=>p.edited||p.added), sc=eSec(In,I,L,o.lim||3,Math.max(o.S||T.S||1.5,SECS.find(s=>IZ[s]>=In)||1.5));
    C.push({id,tipo,name,rec:rec+(ed?' · con cambios en el listado de receptores':''),n,L,In,I,P:I*230,Pr:o.P?Pr:Math.min(Pr,In*230),Sreb:o.S||T.S,S:sc.S,du:sc.du,up:sc.up,T:TUBO[sc.S]||T.T,max:T.max,grp:o.grp||'int',cable:o.cable||'H07Z1-K (AS) 450/750 V',idT:o.idT||'AC',over,bump});};
  const ml=r=>r.zone!=='wing', wl=r=>r.zone==='wing';
  add('C1','C1','Iluminación de la cochera, salón, dormitorio y altillo','Downlights, lámpara del comedor y puntos de luz de la cochera y el altillo',nP('C1'),far(ml));
  add('C2','C2','Tomas de uso general de la planta baja','Salón y comedor, dormitorio, distribuidor y aparatos de cocina (frigorífico, campana y microondas)',nP('C2'),far(r=>r.zone==='main'));
  add('C3','C3','Cocina con horno','Placa vitrocerámica y horno integrable',1,far(r=>r.t==='cocina'));
  add('C4.1','C4s','Lavadora-secadora','Lavadora-secadora de la lavandería',1,far(r=>r.t==='lav'));
  add('C4.2','C4s','Lavavajillas','Lavavajillas bajo la encimera del fregadero (previsto)',1,far(r=>r.t==='cocina'));
  add('C8','C8','Aerotermia: suelo radiante, refrescante y ACS','Bomba de calor aire-agua reversible sobre la cubierta del cuerpo trasero, con hidrokit y resistencia de apoyo en la lavandería',1,far(r=>r.t==='lav')+4,{P:true,In:25,S:6});
  add('C5','C5','Tomas de los baños','Una toma junto al lavabo de cada baño',nP('C5'),far(r=>r.t==='bano'));
  add('C6','C1','Iluminación del cuerpo trasero','Cocina, baño 2 y lavandería',nP('C6'),far(wl));
  add('C7.1','C2','Tomas de uso general del cuerpo trasero','Cocina (superficie útil > 160 m²)',nP('C7.1'),far(wl));
  add('C7.2','C2','Tomas de uso general del altillo y la cochera','Tomas perimetrales del altillo y de la cochera',nP('C7.2'),far(r=>r.zone==='pa'));
  add('C9','C9','Aire acondicionado',`Unidad exterior multisplit 2x1 sobre la cubierta del cuerpo trasero, que alimenta ${ELREG.filter(p=>p.k==='ui').length} unidades interiores`,acN,far(r=>r.t==='lav')+4,{P:true});
  add('C11','C11','Automatización, seguridad y ventilación','Videoportero, motor del toldo, ventilación higrorregulable, extractor del baño 1 y recirculación de ACS',1,far(r=>r.t==='lav'),{P:true});
  add('C12.1','C5','Tomas sobre la encimera (adicional tipo C5)','Tomas a 1,10 m sobre la encimera de la cocina',nP('C12.1'),far(r=>r.t==='cocina'));
  add('C12.2','C5','Tomas de la lavandería (adicional tipo C5)','Tomas auxiliares de la lavandería',Math.max(1,inC('C12.2').length),far(r=>r.t==='lav'));
  const ext=(x,z)=>Math.abs(x-CGMP.x)+Math.abs(z-CGMP.z)+3, nUp=nP('E1');
  for(const p of RX.filter(p=>/^CE\d+$/.test(p.c))){const out=p.fl==='ext';   // receptores con circuito propio añadidos o pasados desde el listado
    add(p.c,'C4s','Circuito propio: '+p.lab,`${p.lab}${p.room?' ('+p.room+')':''}, ${fmt(p.P||0,0)} W`,1,out?ext(p.x,p.z):Math.abs(p.x-CGMP.x)+Math.abs(p.z-CGMP.z)+(p.fl==='pa'?FL1:0)+2.5+2.6,{P:true,In:10,S:2.5,grp:out?'ext':'int',cable:out?'RV-K 0,6/1 kV bajo tubo enterrado':undefined});}
  add('E1','C1','Alumbrado exterior',`${nUp-5} proyectores empotrados en el suelo del patio, 3 farolillos en su medianera norte y 2 apliques en la fachada, junto a la entrada`,nP('E1'),ext(18.8,0.6),{P:true,In:10,S:6,lim:3,grp:'ext',cable:'RV-K 0,6/1 kV bajo tubo enterrado'});
  add('E2','C11','Puerta de la cochera motorizada','Motor de la puerta seccional de C/ Cerrillo',1,8,{P:true,In:10,S:2.5});
  if(ELS.ve) add('C13','C4s','Recarga de vehículo eléctrico','Punto de recarga en la cochera, modo 3, 16 A (ITC-BT-52, esquema 4)',1,9,{P:true,In:16,S:2.5,grp:'ve',idT:'A'});
  // diferenciales: uno por cada cinco circuitos interiores; exteriores, piscina y recarga con el suyo propio
  const G=[], int=C.filter(c=>c.grp==='int'); for(let i=0;i<int.length;i+=5) G.push({n:'ID'+(G.length+1),In:40,s:30,t:'AC',cs:int.slice(i,i+5)});
  for(const [g,lab] of [['ext','exteriores'],['ve','recarga']]){const cs=C.filter(c=>c.grp===g); if(cs.length) G.push({n:'ID'+(G.length+1),In:g==='ve'?40:25,s:30,t:g==='ve'?'A':'AC',cs,lab});}
  const util=supCalc().ut, Pinst=C.reduce((s,c)=>s+c.P,0), Ps=Math.max(9200,Pinst*ELS.ks);
  const MONO=[40,45,50,63], TRI=[25,32,40,50,63]; let tri=false, IGA=MONO.find(i=>230*i>=Ps); let Pc; if(IGA){Pc=230*IGA;} else {tri=true; IGA=TRI.find(i=>Math.sqrt(3)*400*i>=Ps)||63; Pc=Math.sqrt(3)*400*IGA;}
  const Ldi=Math.abs(CPMP.x-CGMP.x)+Math.abs(CPMP.z-CGMP.z)+4.5, Idi=tri?Pc/(Math.sqrt(3)*400):IGA, di=(()=>{let S=6; const du=s=>(tri?Math.sqrt(3)*Ldi*Idi/(GAMMA*s)/400:2*Ldi*Idi/(GAMMA*s)/230)*100; while((IZ[S]<IGA||du(S)>1.5)&&S<35) S=SECS[SECS.indexOf(S)+1]; return {S,du:du(S),L:Ldi};})();
  const fus=[63,80,100].find(f=>f>=IGA*1.25)||100;
  return {RM,C,G,util,elev:true,Pinst,Ps,IGA,Pc,tri,di,fus,acN};}
// ---------- esquema unifilar (SVG) ----------
function eUnifilar(E,print=false){const C=E.G.flatMap(g=>g.cs), w=50, x0=150, W=Math.max(760,x0+C.length*w+40), lab2=c=>`2×${fmt(c.S,c.S%1?1:0)}+T mm² · Ø${c.T} mm · ${c.n>1?c.n+(c.tipo==='C1'?' ptos':' tomas')+' · ':''}${fmt(c.P/1000,2)} kW · L ${fmt(c.L,0)} m · ΔU ${fmt(c.du,2)} %`, mlen=Math.max(...C.map(c=>Math.max((c.id+' · '+c.name).length*5.1,lab2(c).length*4.3))), H=Math.round(380+20+mlen+70), F='Helvetica,Arial,sans-serif', busY=210, idY=250, subY=300, piaY=330, cY=380;
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${print?W:'100%'}" ${print?`height="${H}"`:''} font-family="${F}" role="img" aria-label="Esquema unifilar de la instalación eléctrica" style="display:block;background:#fff;${print?'':'border:1px solid #e4e0d8;border-radius:10px'}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  const L=(x1,y1,x2,y2,c='#1f2328',w2=1.4,d='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w2}"${d?` stroke-dasharray="${d}"`:''}/>`;
  const T=(x,y,t,o='')=>`<text x="${x}" y="${y}"${/font-size=/.test(o)?'':' font-size="9"'}${/fill=/.test(o)?'':' fill="#1f2328"'} ${o}>${t}</text>`;   // sin atributos duplicados: el SVG debe ser XML válido para convertirlo en imagen del PDF
  const brk=(x,y,lab,col='#1f2328')=>`<rect x="${x-9}" y="${y-10}" width="18" height="20" rx="2" fill="#fff" stroke="${col}" stroke-width="1.3"/>${L(x-5,y+5,x+5,y-5,col,1.2)}${T(x+11,y+3,lab,'font-size="8"')}`;
  // acometida, CPM y derivación individual
  s+=T(14,24,'Red de distribución','font-weight="700"')+T(14,36,`${E.tri?'3F+N 400/230 V':'F+N 230 V'} · 50 Hz`,'fill="#69707a"');
  s+=L(60,44,60,64)+`<rect x="22" y="64" width="76" height="62" rx="4" fill="#f7f9fb" stroke="#2f5f8a"/>`+T(28,78,'CPM','font-weight="700" fill="#2f5f8a"')+T(28,90,`CGP: fusibles ${E.fus} A gG`,'font-size="7.5"')+T(28,101,'Contador inteligente','font-size="7.5"')+T(28,112,'(ITC-BT-13)','font-size="7.5" fill="#69707a"');
  s+=L(60,126,60,170,'#1f2328',2.2)+T(68,140,`Derivación individual · ITC-BT-15`,'font-size="8" font-weight="700"')+T(68,151,`RZ1-K (AS) 0,6/1 kV ${E.tri?'4×':'2×'}${fmt(E.di.S,E.di.S%1?1:0)}+T${fmt(E.di.S,E.di.S%1?1:0)} mm² Cu`,'font-size="8"')+T(68,162,`L ${fmt(E.di.L,1)} m · ΔU ${fmt(E.di.du,2)} % (máx. 1,5 %)`,'font-size="8" fill="#69707a"');
  // cuadro general
  s+=`<rect x="10" y="172" width="${W-20}" height="${cY-190}" rx="6" fill="none" stroke="#9aa0a6" stroke-dasharray="5 3"/>`+T(18,186,'CUADRO GENERAL DE MANDO Y PROTECCIÓN · ITC-BT-17','font-weight="700" font-size="8.5"');
  s+=brk(60,busY-8,`IGA ${E.IGA} A ${E.tri?'4P':'2P'}`)+L(60,170,60,busY-18,'#1f2328',2.2)+L(60,busY+2,60,busY+12,'#1f2328',2.2);
  s+=L(60,busY+12,W-30,busY+12,'#1f2328',2.6);
  s+=L(100,busY+12,100,busY+30)+`<rect x="88" y="${busY+30}" width="24" height="24" rx="2" fill="#fff" stroke="#9a6a2a"/>`+T(92,busY+46,'SPD','font-size="7.5" fill="#9a6a2a" font-weight="700"')+T(84,busY+66,'Sobretensiones','font-size="7.5"')+T(84,busY+76,'T2 + permanentes','font-size="7.5" fill="#69707a"')+T(84,busY+86,'(ITC-BT-23)','font-size="7.5" fill="#69707a"')+L(100,busY+54,100,busY+96,'#2f6b4a',1,'3 2');
  let k=0;
  for(const g of E.G){const xa=x0+k*w, xb=x0+(k+g.cs.length-1)*w, xm=(xa+xb)/2;
    const bw=Math.min(92,Math.max(46,xb-xa+30));
    s+=L(xm,busY+12,xm,idY-16)+`<rect x="${xm-bw/2}" y="${idY-16}" width="${bw}" height="36" rx="3" fill="#fff" stroke="#2f5f8a" stroke-width="1.4"/>`+`<text x="${xm}" y="${idY-4}" font-size="8.5" font-weight="700" fill="#2f5f8a" text-anchor="middle">${g.n}</text><text x="${xm}" y="${idY+6}" font-size="7.2" fill="#1f2328" text-anchor="middle">${g.In} A · ${g.s} mA</text><text x="${xm}" y="${idY+15}" font-size="7.2" fill="#69707a" text-anchor="middle">tipo ${g.t}</text>`;
    s+=L(xm,idY+20,xm,subY)+L(xa,subY,xb,subY,'#1f2328',1.8);
    for(const c of g.cs){const x=x0+k*w; s+=L(x,subY,x,piaY-10)+`<rect x="${x-8}" y="${piaY-10}" width="16" height="20" rx="2" fill="#fff" stroke="#1f2328"/>`+L(x-4,piaY+5,x+4,piaY-5,'#1f2328',1.1)+L(x,piaY+10,x,cY+8)+`<path d="M${x-4},${cY+8} l4,6 l4,-6" fill="none" stroke="#1f2328"/>`;
      s+=`<text x="${x+2}" y="${piaY-14}" font-size="7.5" font-weight="700" fill="#1f2328" text-anchor="middle">${c.In}A</text>`;
      s+=`<g transform="translate(${x+4},${cY+20}) rotate(90)"><text font-size="8.5" font-weight="700" fill="#1f2328">${c.id} · ${c.name}</text><text y="11" font-size="7.5" fill="#3d4248">${lab2(c)}</text></g>`; k++;}}
  // tierra
  s+=T(30,H-36,'Toma de tierra · ITC-BT-18 y 26: anillo de cobre desnudo de 35 mm² en el fondo de la cimentación, picas de acero-cobre y borne de puesta a tierra en el cuadro','font-size="8"')+T(30,H-24,'Conductor de protección en todos los circuitos, de igual sección que el de fase · conexiones equipotenciales en baños (ITC-BT-27)','font-size="8" fill="#69707a"');
  s+=`<path d="M14,${H-40} h8 M15,${H-36} h6 M16,${H-32} h4" stroke="#2f6b4a" stroke-width="1.4"/>`;
  eUnifilar.w=W; eUnifilar.h=H; return s+'</svg>';}
// ---------- panel ----------
const eleEl=$('ele');
function eRender(){const E=eCalc(), ok=v=>v?'<span class="nchk ok">✓</span>':'<span class="nchk ko">✕</span>', f1=v=>fmt(v,v%1?1:0);
  const roomsT=E.RM.map(r=>`<tr><td>${r.n}</td><td class="n">${fmt(r.A,1)} m²</td><td class="n">${r.mn.luz} / <b>${r.pr.luz}</b></td><td class="n">${r.mn.c2} / <b>${r.pr.c2}</b></td><td class="n">${r.mn.c5} / <b>${r.pr.c5}</b></td><td class="n">${r.mn.c3+r.mn.c4} / <b>${r.pr.c3+r.pr.c4}</b></td><td>${ok(r.pr.luz>=r.mn.luz&&r.pr.c2>=r.mn.c2&&r.pr.c5>=r.mn.c5&&r.pr.c3+r.pr.c4>=r.mn.c3+r.mn.c4)}</td></tr>`).join('');
  eleEl.innerHTML=`<div class="bhead"><div><h2>Instalación eléctrica</h2></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn" id="elePdf" style="border-color:#2f5f8a;color:#2f5f8a;font-weight:600">Exportar PDF</button><button class="btn" id="eleXlsx" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Hoja de cálculo (.xlsx)</button><button class="btn" id="eleClose">Cerrar</button></div></div>
  <p class="bsub">Esquema unifilar y justificación del Reglamento Electrotécnico para Baja Tensión (RD 842/2002) a partir de las estancias y receptores del modelo. Es un predimensionado para el proyecto: el instalador autorizado debe confirmarlo en la memoria técnica de diseño o el proyecto eléctrico.</p>
  <div class="bsum"><div><span>Grado de electrificación</span><b>Elevada</b><small style="display:block;font-size:11px;color:var(--mut)">climatización y calefacción eléctricas</small></div>
   <div class="tot"><span>Potencia prevista</span><b>${fmt(E.Pc/1000,2)} kW</b><small style="display:block;font-size:11px;color:var(--mut)">${E.tri?'trifásica 400 V':'monofásica 230 V'} · IGA ${E.IGA} A</small></div>
   <div><span>Circuitos</span><b>${E.C.length}</b><small style="display:block;font-size:11px;color:var(--mut)">${E.G.length} interruptores diferenciales</small></div>
   <div><span>Derivación individual</span><b>${f1(E.di.S)} mm²</b><small style="display:block;font-size:11px;color:var(--mut)">ΔU ${fmt(E.di.du,2)} % · máx. 1,5 %</small></div></div>
  <div class="fgrid" style="font-size:12.5px"><label>Coeficiente de simultaneidad entre circuitos <input type="number" step="0.05" min="0.2" max="1" data-e="ks" value="${ELS.ks}" style="width:56px"> · potencia instalada ${fmt(E.Pinst/1000,2)} kW × ${fmt(ELS.ks,2)} = ${fmt(E.Pinst*ELS.ks/1000,2)} kW (mínimo de electrificación elevada 9,2 kW)</label>
   <label><input type="checkbox" data-e="ve"${ELS.ve?' checked':''} style="width:auto"> Incluir punto de recarga de vehículo eléctrico en la cochera (circuito C13, ITC-BT-52)</label></div>
  <h3 class="fh">Esquema unifilar</h3>${eUnifilar(E)}
  <h3 class="fh">Distribución de receptores en planta</h3>${(()=>{const RC=eRecep(E); return eLegend(E,RC)+'<div style="margin-top:8px">'+ePlan(E,'pb')+'</div><div style="margin-top:8px">'+ePlan(E,'pa')+'</div>';})()}
  <h3 class="fh">Receptores por estancia</h3>
  <p class="bsub">Listado editable con los receptores del modelo. Puedes cambiar el nombre, la potencia o el circuito de cada uno, quitarlo (✕) o añadir receptores nuevos. Las tomas de uso general no llevan potencia propia: la potencia del circuito no es la suma de sus tomas, sino la que permite su PIA (por ejemplo, 16 A con 2,5 mm² → 3.450 W tenga 4 o 20 tomas). Escribe una potencia solo si la toma alimenta un aparato concreto. «Circuito propio» crea un circuito exclusivo con su PIA. Los cambios se aplican al cálculo de circuitos, la dotación mínima, el esquema unifilar, los planos, la capa 3D y el presupuesto.</p>
  ${eRxUI(E)}
  <h3 class="fh">Circuitos · ITC-BT-25 y ITC-BT-19</h3>
  <div class="btw"><table class="bt" style="min-width:820px"><thead><tr><th>Circuito</th><th>Receptores</th><th class="n">Puntos</th><th class="n">PIA</th><th class="n">Sección REBT</th><th class="n">Sección</th><th class="n">Tubo</th><th class="n">I (A)</th><th class="n">P (kW)</th><th class="n">L (m)</th><th class="n">ΔU</th><th></th></tr></thead><tbody>
   ${E.C.map(c=>`<tr><td><b>${c.id}</b> ${c.name}</td><td style="font-size:11px;color:var(--mut)">${c.rec}<br>${c.cable}</td><td class="n">${c.n}${c.max&&c.max>1?` / ${c.max}`:''}</td><td class="n">${c.In} A</td><td class="n">${f1(c.Sreb)} mm²</td><td class="n">${f1(c.S)} mm²${c.up&&c.S>c.Sreb?'<br><small style="color:#9a6a2a">por caída de tensión</small>':''}</td><td class="n">Ø${c.T}</td><td class="n">${fmt(c.I,1)}</td><td class="n">${fmt(c.P/1000,2)}<br><small style="color:var(--mut)">máx. ${fmt(c.In*230/1000,2)}</small></td><td class="n">${fmt(c.L,0)}</td><td class="n">${fmt(c.du,2)} %</td><td>${ok(c.du<=3&&(!c.max||c.n<=c.max)&&IZ[c.S]>=c.In&&!c.over)}${c.over?'<br><small style="color:#c0392b">receptores por encima del PIA: pasa alguno a un circuito propio</small>':c.bump?'<br><small style="color:#9a6a2a">PIA ajustado a los receptores</small>':''}</td></tr>`).join('')}</tbody></table></div>
  <div class="bnote" style="margin-top:2px">I = n × Ia × Fs × Fu (ITC-BT-25, tabla 1), limitada a la intensidad nominal del PIA; en receptores definidos, su potencia. Caída de tensión ΔU = 2·L·I/(γ·S), γ = 48 m/Ω·mm² (cobre a 70 °C), con L la distancia al punto más alejado más subidas y bajadas. Intensidad admisible del conductor ≥ PIA según UNE-HD 60364-5-52, método B1.</div>
  <h3 class="fh">Dotación mínima por estancia · ITC-BT-25, tabla 2</h3>
  ${(()=>{const K=E.RM.filter(r=>!r.ok); return K.length?`<div class="bminote" style="border-color:#c0392b;background:#fbeaea"><b>Con los puntos de luz y tomas que tiene el modelo, ${K.length} estancias no llegan al mínimo del REBT:</b> ${K.map(r=>`${r.n} (${[r.pr.luz<r.mn.luz?`faltan ${r.mn.luz-r.pr.luz} punto${r.mn.luz-r.pr.luz>1?'s':''} de luz`:'',r.pr.c2<r.mn.c2?`faltan ${r.mn.c2-r.pr.c2} toma${r.mn.c2-r.pr.c2>1?'s':''}`:'',r.pr.c5<r.mn.c5?`faltan ${r.mn.c5-r.pr.c5} tomas de tipo C5`:''].filter(Boolean).join(', ')})`).join(' · ')}.</div>`:'<div class="bminote" style="border-color:#2f6b4a;background:#e8f2ec"><b>Todas las estancias cumplen la dotación mínima con los puntos del modelo.</b></div>';})()}
  <div class="btw"><table class="bt" style="min-width:620px"><thead><tr><th>Estancia</th><th class="n">Superficie</th><th class="n">Puntos de luz</th><th class="n">Tomas C2/C7</th><th class="n">Tomas C5</th><th class="n">C3 y C4</th><th></th></tr></thead><tbody>${roomsT}</tbody></table></div>
  <div class="bnote" style="margin-top:2px">Cada celda indica mínimo del REBT / <b>modelo</b> (puntos de luz y tomas contados en el modelo 3D). Salón y dormitorios: un punto de luz hasta 10 m² y dos si son mayores, y una toma por cada 6 m²; pasillos, un punto de luz cada 5 m; cocina, dos tomas de uso general, tres sobre la encimera, una para cocina y horno y tres para lavadora, lavavajillas y termo (aquí la lavadora está en la lavandería y el ACS la produce la aerotermia, con circuito propio; por eso la cocina cuenta tres de los cuatro).</div>
  <h3 class="fh">Justificación del reglamento</h3>
  <div class="btw"><table class="bt" style="min-width:620px"><thead><tr><th>Instrucción</th><th>Exigencia</th><th>Solución de proyecto</th><th></th></tr></thead><tbody>${eJust(E).map(j=>`<tr><td><b>${j[0]}</b></td><td style="font-size:11.5px">${j[1]}</td><td style="font-size:11.5px">${j[2]}</td><td>${ok(j[3]!==false)}</td></tr>`).join('')}</tbody></table></div>`;
  $('eleClose').onclick=()=>SIDE.ele(false); $('elePdf').onclick=exportElePdf; $('eleXlsx').onclick=exportEleXlsx;}
const ERX_KIND={luz:'Punto de luz',toma:'Toma de corriente',esp:'Receptor específico',ext:'Luminaria exterior',ui:'Unidad interior de clima'};
function eRxGroups(){return [...ROOM_AREAS.pb,...ROOM_AREAS.pa].map(r=>r[0]).filter(n=>!/Desembarco/.test(n)).concat(['Exterior y cubiertas']);}
function eRxUI(E){const L=eRxList(true), G=eRxGroups(), gOf=p=>G.includes(p.room)?p.room:'Exterior y cubiertas', ids=E.C.map(c=>c.id), X=ELS.rx;
  const opts=p=>{const cur=p.cSel; let o=[...new Set([...ids.filter(i=>!/^CE\d+$/.test(i)),...(cur!=='new'?[cur]:[])])].map(i=>{const c=E.C.find(q=>q.id===i); return `<option value="${i}"${i===cur?' selected':''}>${i}${c?' · '+escH(c.name):''}</option>`;}).join('');
    return o+`<option value="new"${cur==='new'?' selected':''}>Circuito propio${cur==='new'&&!p.off?' ('+p.c+')':''}</option>`;};
  const nMod=Object.keys(X.mod).length, info=(X.del.length||nMod||X.add.length)?`<div class="bnote" style="margin:0 0 6px">Cambios sobre el modelo: ${X.del.length} quitados, ${nMod} modificados y ${X.add.length} añadidos.</div>`:'';
  return info+G.map(g=>{const R=L.filter(p=>gOf(p)===g); const on=R.filter(p=>!p.off), W=on.reduce((s,p)=>s+(+p.P||0),0);
    return `<details class="fdet" data-rxg="${escH(g)}"><summary>${escH(g)} · ${on.length} receptor${on.length===1?'':'es'} · ${fmt(W/1000,2)} kW en receptores definidos${R.some(p=>p.edited||p.added||p.off)?' · <span style="color:#9a6a2a">con cambios</span>':''}</summary><div class="btw"><table class="bt" style="min-width:640px"><thead><tr><th>Receptor</th><th>Tipo</th><th>Circuito</th><th class="n">Potencia (W)</th><th></th></tr></thead><tbody>${R.map(p=>{const d=p.off?' disabled':'';
      return `<tr${p.off?' style="opacity:.45;text-decoration:line-through"':''}><td><input data-rxn="${p.id}" value="${escH(p.lab)}"${d} style="width:100%;min-width:170px;text-align:left"></td>
      <td style="font-size:11.5px">${p.added?`<select data-rxk="${p.id}">${['luz','toma','esp'].map(k=>`<option value="${k}"${k===p.kind?' selected':''}>${ERX_KIND[k]}</option>`).join('')}</select>`:ERX_KIND[p.kind]||p.kind}</td>
      <td><select data-rxc="${p.id}"${d} style="max-width:240px;text-align:left">${opts(p)}</select></td>
      <td class="n"><input type="number" min="0" step="1" data-rxp="${p.id}" value="${p.kind==='toma'&&!(+p.P)?'':Math.round(+p.P||0)}" placeholder="${p.kind==='toma'?'uso general':'0'}"${d} style="width:96px"></td>
      <td>${p.off?`<button class="btn" data-rxr="${p.id}" title="Volver a poner el receptor" aria-label="Restaurar receptor">↺</button>`:`<button class="btn" data-rxd="${p.id}" aria-label="Quitar receptor">✕</button>`}</td></tr>`;}).join('')||'<tr><td colspan="5" style="color:var(--mut)">Sin receptores</td></tr>'}</tbody></table></div>
    <div class="btns" style="margin:4px 0 10px"><button class="btn" data-rxa="${escH(g)}">Añadir receptor en ${escH(g)}</button></div></details>`;}).join('')+
   `<div class="btns" style="margin-top:6px"><button class="btn" id="rxReset"${X.del.length||nMod||X.add.length?'':' disabled'}>Restablecer los receptores del modelo</button></div>`;}
function eRxRefresh(){const open=new Set([...eleEl.querySelectorAll('details[open][data-rxg]')].map(d=>d.dataset.rxg)), st=eleEl.scrollTop;
  eSave(); eRender(); eleEl.querySelectorAll('details[data-rxg]').forEach(d=>{if(open.has(d.dataset.rxg)) d.open=true;}); eleEl.scrollTop=st;
  try{const E=eCalc(), sel=$('btc'), v=sel.value; sel.innerHTML='<option value="">Todos los circuitos</option>'+E.C.map(c=>`<option value="${c.id}">${c.id} · ${c.name}</option>`).join(''); if(E.C.some(c=>c.id===v)) sel.value=v; buildCuadro(eCuadroRows(E)); eleBuilt=''; eleApply();}catch(e){console.warn(e);}
  try{if(!budEl.hidden) bRender();}catch(e){} if(typeof window.__finRefresh==='function') window.__finRefresh();}
eleEl.addEventListener('change',e=>{const t=e.target, X=ELS.rx, id=t.dataset.rxn||t.dataset.rxp||t.dataset.rxc||t.dataset.rxk; if(!id) return;
  const A=X.add.find(a=>a.id===id), set=(k,v)=>{if(A) A[k]=v; else X.mod[id]={...(X.mod[id]||{}),[k]:v};};
  if(t.dataset.rxn) set('lab',t.value.trim()||'Receptor'); else if(t.dataset.rxp) set('P',Math.max(0,+t.value||0)); else if(t.dataset.rxc) set('c',t.value);
  else if(t.dataset.rxk&&A){A.kind=t.value; A.c=eCircFor(A.kind,A.room==='Exterior'?'':A.room);}
  eRxRefresh();});
eleEl.addEventListener('click',e=>{const b=e.target.closest('button'); if(!b) return; const X=ELS.rx;
  if(b.dataset.rxd){const id=b.dataset.rxd; if(X.add.some(a=>a.id===id)) X.add=X.add.filter(a=>a.id!==id); else if(!X.del.includes(id)) X.del.push(id); eRxRefresh();}
  else if(b.dataset.rxr){X.del=X.del.filter(i=>i!==b.dataset.rxr); eRxRefresh();}
  else if(b.dataset.rxa){const g=b.dataset.rxa, room=g==='Exterior y cubiertas'?'Exterior':g; X.add.push({id:'a'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),room,kind:'toma',lab:'Nuevo receptor',P:500,c:eCircFor('toma',room==='Exterior'?'':room)}); eRxRefresh();
    const d=[...eleEl.querySelectorAll('details[data-rxg]')].find(x=>x.dataset.rxg===g); if(d){d.open=true; const ins=d.querySelectorAll('input[data-rxn]'); const last=ins[ins.length-1]; if(last){last.focus(); last.select();}}}
  else if(b.id==='rxReset'){ELS.rx={del:[],mod:{},add:[]}; eRxRefresh();}});
function eJust(E){const n5=E.G.filter(g=>g.lab==null).every(g=>g.cs.length<=5), f1=v=>fmt(v,v%1?1:0);
  return [['ITC-BT-10','Previsión de cargas: electrificación elevada (≥ 9.200 W) si la superficie útil supera 160 m² o hay calefacción o aire acondicionado eléctricos.',`Superficie útil ${fmt(E.util,1)} m² y aire acondicionado: electrificación elevada. Potencia prevista ${fmt(E.Pc/1000,2)} kW ${E.tri?'trifásica':'monofásica'} (IGA ${E.IGA} A).`,E.Pc>=9200],
   ['ITC-BT-13','Caja de protección y medida (CPM) para un único usuario, en el límite de la parcela, accesible desde la vía pública, con la parte superior a 1,80 m como máximo.',`CPM en el compartimento superior del armario empotrado en la fachada, a la izquierda de la puerta de la cochera (parte superior a 1,75 m), con fusibles de ${E.fus} A.`],
   ['ITC-BT-15','Derivación individual: sección mínima 6 mm² Cu; caída de tensión máxima 1,5 % para un único usuario sin línea general de alimentación; conductores no propagadores del incendio y con baja emisión de humos.',`RZ1-K (AS) 0,6/1 kV ${E.tri?'4×':'2×'}${f1(E.di.S)}+T${f1(E.di.S)} mm² bajo tubo de Ø ${TUBO[E.di.S]||40} mm; L ${fmt(E.di.L,1)} m; ΔU ${fmt(E.di.du,2)} %.`,E.di.du<=1.5&&E.di.S>=6],
   ['ITC-BT-16','Contadores accesibles para la lectura y el mantenimiento.','Contador en la CPM, accesible desde la calle.'],
   ['ITC-BT-17','Cuadro general lo más cerca posible del punto de entrada de la derivación individual, entre 1,4 y 2 m de altura en viviendas; IGA de corte omnipolar; un diferencial de 30 mA por cada cinco circuitos.',`Cuadro empotrado en el recibidor, a la izquierda de la puerta de la cochera, a 1,60 m. IGA ${E.IGA} A ${E.tri?'4P':'2P'}. ${E.G.length} diferenciales de 30 mA (${E.G.map(g=>g.n+': '+g.cs.map(c=>c.id).join(', ')).join(' · ')}).`,n5],
   ['ITC-BT-18 y 26','Puesta a tierra de todas las masas; en edificios de nueva construcción, conductor en anillo en el fondo de la cimentación; resistencia tal que la tensión de contacto no supere 24 V en locales húmedos.','Anillo de cobre desnudo de 35 mm² en la zanja de cimentación con picas de acero-cobre; R ≤ 800 Ω (24 V / 0,03 A), con objetivo < 37 Ω; borne principal en el cuadro y conductores de protección en todos los circuitos.'],
   ['ITC-BT-19','Caída de tensión máxima del 3 % en los circuitos interiores de vivienda; intensidad admisible de los conductores; colores: fase marrón, negro o gris, neutro azul, protección verde-amarillo.',`Todos los circuitos ≤ 3 % (máximo ${fmt(Math.max(...E.C.map(c=>c.du)),2)} %). Conductores H07Z1-K (AS) 450/750 V empotrados; RV-K 0,6/1 kV en canalizaciones enterradas.`,E.C.every(c=>c.du<=3)],
   ['ITC-BT-21','Tubos protectores de diámetro según el número y la sección de los conductores.','Tubo flexible corrugado empotrado de Ø 16 a 25 mm según la tabla 1 de la ITC-BT-25; tubo de doble pared enterrado a 0,60 m en el patio.'],
   ['ITC-BT-22 y 24','Protección contra sobreintensidades en el origen de cada circuito y contra contactos indirectos con diferenciales de alta sensibilidad.','Un PIA por circuito, de calibre igual o inferior a la intensidad admisible del conductor; diferenciales de 30 mA en todos los circuitos.',E.C.every(c=>IZ[c.S]>=c.In)],
   ['ITC-BT-23','Protección contra sobretensiones transitorias cuando lo exija la situación de la instalación; se recomienda también contra sobretensiones permanentes.','Protector combinado de tipo 2 contra sobretensiones transitorias y permanentes aguas abajo del IGA.'],
   ['ITC-BT-25','Circuitos mínimos C1 a C5 y, en electrificación elevada, C6 a C12 cuando se superan los puntos o tomas por circuito, la superficie de 160 m² o se prevén los receptores.',`${E.C.filter(c=>c.grp==='int').length} circuitos interiores: ${E.C.filter(c=>c.grp==='int').map(c=>c.id).join(', ')}. C7 por superficie útil > 160 m²; C8 para la aerotermia; C12 para las tomas de la encimera y la lavandería. Sin C10 (lavadora-secadora en C4.1).${E.C.some(c=>/^CE/.test(c.id))?' Circuitos propios para receptores del listado: '+E.C.filter(c=>/^CE/.test(c.id)).map(c=>c.id+' ('+c.rec+', PIA '+c.In+' A)').join('; ')+'.':''} Potencia de los receptores definidos en el listado, limitada en cada circuito de tomas y alumbrado por su PIA: ${fmt(E.C.reduce((s,c)=>s+(c.Pr||0),0)/1000,2)} kW.`,E.C.filter(c=>c.max).every(c=>c.n<=c.max)&&!E.C.some(c=>c.over)],
   ['ITC-BT-27','Baños: volúmenes 0, 1 y 2; tomas fuera de los volúmenes 0 a 2; conexión equipotencial local.','Tomas de los baños a más de 0,60 m de la ducha; conexión equipotencial de 4 mm² de las partes metálicas; luminarias de la ducha IPX4 o superior.'],
   ['ITC-BT-09','Alumbrado exterior: luminarias de clase I puestas a tierra o de clase II, protección diferencial y conductores enterrados de 6 mm² como mínimo.','Circuito E1 en RV-K 0,6/1 kV 2×6+T mm² bajo tubo enterrado, luminarias IP65 de clase II y diferencial propio de 30 mA.'],
   ['ITC-BT-52',ELS.ve?'Recarga de vehículo eléctrico: circuito exclusivo C13 desde el cuadro (esquema 4), diferencial de 30 mA de tipo A o superior.':'Recarga de vehículo eléctrico: no se instala.',ELS.ve?'Circuito C13 de 16 A (3,68 kW) con diferencial de tipo A propio.':'Se deja tubo de reserva desde el cuadro hasta la cochera y hueco de reserva en el cuadro para un futuro circuito C13.'],
   ['ITC-BT-40','Instalación generadora de autoconsumo: protecciones de la generación, caída de tensión ≤ 1,5 % y contador bidireccional (RD 244/2019).','Fotovoltaica de 3,44 kWp (8 módulos coplanares en el faldón a C/ Cerrillo) con inversor de 3 kW en la lavandería, línea de 6 mm² al cuadro con interruptor de 16 A y diferencial de 30 mA tipo A; autoconsumo con excedentes y compensación. Detalle en el panel «Otras instalaciones».']];}
eleEl.addEventListener('change',e=>{const t=e.target; if(!t.dataset.e) return; ELS[t.dataset.e]=t.type==='checkbox'?t.checked:Math.min(1,Math.max(0.2,+t.value||0.4)); eSave(); eRender();});
regSide('ele','eleBtn',eRender);
const pdfSafe=t=>String(t).replace(/λ/g,'lambda').replace(/σ/g,'sigma').replace(/ψ/g,'psi').replace(/θ/g,'theta').replace(/ν/g,'nu').replace(/η/g,'eta').replace(/α/g,'alfa').replace(/ε/g,'eps').replace(/ρ/g,'rho').replace(/μ/g,'mu').replace(/φ/g,'phi').replace(/τ/g,'tau').replace(/δ/g,'delta').replace(/√/g,'raiz ').replace(/Σ/g,'Suma ').replace(/⁴/g,'^4').replace(/−/g,'-').replace(/≥/g,'>=').replace(/≤/g,'<=').replace(/ΔU/g,'caída').replace(/Δ/g,'D').replace(/Ω/g,' ohm').replace(/γ/g,'g').replace(/→/g,'->');   // caracteres fuera de la codificación de las fuentes estándar del PDF
function eSvgPng(svg,w,h,k=3){return new Promise((ok,ko)=>{const img=new Image(); img.onload=()=>{const c=document.createElement('canvas'); c.width=w*k; c.height=h*k; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); ok(c.toDataURL('image/png'));};
  img.onerror=()=>ko(new Error('No se pudo dibujar el esquema')); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});}
async function exportElePdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el PDF de la instalación eléctrica…');
  try{const jsPDF=await pdfLibs(), E=eCalc(), doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true}), ACC=[47,95,138];
    const foot=()=>{const W=doc.internal.pageSize.getWidth(); doc.setFontSize(7); doc.setTextColor(120); doc.text('Instalación eléctrica · C/ Cerrillo 24 · Cabeza del Buey · predimensionado según REBT (RD 842/2002)',12,doc.internal.pageSize.getHeight()-6); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,W-12,doc.internal.pageSize.getHeight()-6,{align:'right'}); doc.setTextColor(0);};
    doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.text('Esquema unifilar de la instalación eléctrica',12,15); doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(80);
    doc.text(`Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey · electrificación elevada · ${fmt(E.Pc/1000,2)} kW ${E.tri?'trifásica 400 V':'monofásica 230 V'} · IGA ${E.IGA} A`,12,21); doc.setTextColor(0);
    const sv=eUnifilar(E,true), img=await eSvgPng(sv,eUnifilar.w,eUnifilar.h,2.5), wmm=273, hmm=Math.min(175,wmm*eUnifilar.h/eUnifilar.w), wfit=hmm*eUnifilar.w/eUnifilar.h; doc.addImage(img,'PNG',12,25,Math.min(wmm,wfit),hmm); foot();
    {const RC=eRecep(E);
     for(const fl of ['pb','pa']){doc.addPage(); doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(...ACC); doc.text(fl==='pb'?'Planta baja y patio · distribución de receptores y recorrido de tubos':'Altillo · distribución de receptores y recorrido de tubos',12,13); doc.setTextColor(0); doc.setFont('helvetica','normal');
       const sv2=ePlan(E,fl,true), w2=ePlan.w, h2=ePlan.h, im2=await eSvgPng(sv2,w2,h2,2.5), maxW=200, maxH=165, sc2=Math.min(maxW/w2,maxH/h2); doc.addImage(im2,'PNG',12,17,w2*sc2,h2*sc2);
       const lx=12+w2*sc2+6; let ly=20; doc.setFontSize(7.5); doc.setFont('helvetica','bold'); doc.text('Circuitos',lx,ly); doc.setFont('helvetica','normal'); ly+=4;
       for(const c of E.C){if(!RC.P.some(p=>p.c===c.id&&(fl==='pb'?p.fl!=='pa':p.fl==='pa'))) continue; const hex=RC.col[c.id]; doc.setFillColor(parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)); doc.rect(lx,ly-2.4,3,3,'F');
         const n=RC.P.filter(p=>p.c===c.id&&(fl==='pb'?p.fl!=='pa':p.fl==='pa')).length; const lt=doc.splitTextToSize(pdfSafe(`${c.id} · ${c.name} (${n})`),280-lx); doc.text(lt,lx+4.5,ly); ly+=lt.length*3.2+1.1;}
       ly+=3; doc.setFont('helvetica','bold'); doc.text('Símbolos',lx,ly); doc.setFont('helvetica','normal'); ly+=4;
       for(const t of ['Círculo con aspa: punto de luz','Semicírculo: toma de corriente','Círculo pequeño con trazo: interruptor','Rectángulo: unidad interior de clima','Cuadrado con número: receptor específico','Círculo relleno: proyector exterior','Línea continua: tubo por falso techo o muro','Línea discontinua: tubo enterrado','CGMP: cuadro general · CPM: caja de protección y medida']){doc.text(t,lx,ly,{maxWidth:273-lx}); ly+=4;}
       foot();}}
    const tbl=(y,head,body,cs)=>doc.autoTable({startY:y,head:[head.map(pdfSafe)],body:body.map(r=>r.map(pdfSafe)),theme:'grid',styles:{font:'helvetica',fontSize:7.4,cellPadding:1.2,lineColor:[220,216,208],lineWidth:0.1,valign:'top'},headStyles:{fillColor:ACC,textColor:255,fontSize:7.8},columnStyles:cs,margin:{left:12,right:12,top:14,bottom:12},didDrawPage:foot});
    const sec=t=>{doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(...ACC); doc.text(t,12,14); doc.setTextColor(0); doc.setFont('helvetica','normal');};
    doc.addPage(); sec('Circuitos · ITC-BT-25 y ITC-BT-19');
    tbl(18,['Circuito','Receptores y conductor','Puntos','PIA','Sección REBT','Sección','Tubo','I (A)','P (kW)','L (m)','ΔU (%)','Diferencial'],E.C.map(c=>[c.id+' · '+c.name,c.rec+' · '+c.cable,String(c.n)+(c.max&&c.max>1?' / '+c.max:''),c.In+' A',fmt(c.Sreb,c.Sreb%1?1:0)+' mm²',fmt(c.S,c.S%1?1:0)+' mm²','Ø'+c.T,fmt(c.I,1),fmt(c.P/1000,2),fmt(c.L,0),fmt(c.du,2),(E.G.find(g=>g.cs.includes(c))||{}).n||'']),
      {0:{cellWidth:52,fontStyle:'bold'},1:{cellWidth:'auto',fontSize:6.8},2:{cellWidth:14,halign:'right'},3:{cellWidth:12,halign:'right'},4:{cellWidth:17,halign:'right'},5:{cellWidth:16,halign:'right'},6:{cellWidth:11,halign:'right'},7:{cellWidth:11,halign:'right'},8:{cellWidth:12,halign:'right'},9:{cellWidth:11,halign:'right'},10:{cellWidth:12,halign:'right'},11:{cellWidth:16}});
    let y=doc.lastAutoTable.finalY+5; doc.setFontSize(7.5); doc.setTextColor(90);
    doc.text(doc.splitTextToSize(pdfSafe(`Potencia instalada ${fmt(E.Pinst/1000,2)} kW · coeficiente de simultaneidad ${fmt(ELS.ks,2)} · potencia simultánea ${fmt(E.Pinst*ELS.ks/1000,2)} kW · mínimo de electrificación elevada 9,2 kW · potencia prevista ${fmt(E.Pc/1000,2)} kW. Derivación individual RZ1-K (AS) ${E.tri?'4×':'2×'}${fmt(E.di.S,0)}+T mm², L ${fmt(E.di.L,1)} m, ΔU ${fmt(E.di.du,2)} %. I = n × Ia × Fs × Fu limitada al PIA; ΔU = 2·L·I/(48·S).`),270),12,y); doc.setTextColor(0);
    doc.addPage(); sec('Dotación mínima por estancia · ITC-BT-25, tabla 2 (mínimo / proyecto)');
    tbl(18,['Estancia','Superficie','Puntos de luz','Tomas C2/C7','Tomas C5','C3 y C4'],E.RM.map(r=>[r.n,fmt(r.A,1)+' m²',r.mn.luz+' / '+r.pr.luz,r.mn.c2+' / '+r.pr.c2,r.mn.c5+' / '+r.pr.c5,(r.mn.c3+r.mn.c4)+' / '+(r.pr.c3+r.pr.c4)]),{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'}});
    {const G=eRxGroups(), L=eRxList(), gOf=p=>G.includes(p.room)?p.room:'Exterior y cubiertas', body=[];
     for(const g of G){const R=L.filter(p=>gOf(p)===g); if(!R.length) continue; body.push([{content:g+' · '+R.length+' receptores · '+fmt(R.reduce((s,p)=>s+(+p.P||0),0)/1000,2)+' kW en receptores definidos',colSpan:4,styles:{fontStyle:'bold',fillColor:[240,244,248]}}]);
       for(const p of R) body.push([pdfSafe(p.lab),pdfSafe(ERX_KIND[p.kind]||p.kind),p.c,p.kind==='toma'&&!(+p.P)?'uso general':fmt(+p.P||0,0)+' W']);}
     doc.addPage(); sec('Receptores por estancia');
     doc.autoTable({startY:18,head:[['Receptor','Tipo','Circuito','Potencia']],body,theme:'grid',styles:{font:'helvetica',fontSize:7.2,cellPadding:1.1,lineColor:[220,216,208],lineWidth:0.1},headStyles:{fillColor:ACC,textColor:255,fontSize:7.8},columnStyles:{0:{cellWidth:110},1:{cellWidth:55},2:{cellWidth:25},3:{cellWidth:25,halign:'right'}},margin:{left:12,right:12,top:14,bottom:12},didDrawPage:foot});}
    doc.addPage(); sec('Justificación del Reglamento Electrotécnico para Baja Tensión');
    tbl(18,['Instrucción','Exigencia','Solución de proyecto'],eJust(E).map(j=>[j[0],j[1],j[2]]),{0:{cellWidth:26,fontStyle:'bold'},1:{cellWidth:110},2:{cellWidth:'auto'}});
    y=doc.lastAutoTable.finalY+5; doc.setFontSize(7.5); doc.setTextColor(90); doc.text(doc.splitTextToSize('Predimensionado elaborado a partir del modelo 3D. La instalación debe ejecutarla una empresa instaladora autorizada, con la memoria técnica de diseño o el proyecto eléctrico correspondiente y el certificado de instalación.',270),12,y);
    pdfMsg(null); await saveFile(`${FN}_instalacion_electrica_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
async function exportEleXlsx(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando la hoja de cálculo…');
  try{const X=await xlsxLib(), wb=X.utils.book_new(), E=eCalc();
    const A=[['Circuitos de la instalación eléctrica · C/ Cerrillo 24 · Cabeza del Buey'],[],['Circuito','Nombre','Receptores','Conductor','Puntos','PIA (A)','Sección (mm²)','Tubo (mm)','I (A)','P (kW)','L (m)','ΔU (%)','Diferencial']], r0=A.length+1;
    for(const c of E.C){const rr=A.length+1; A.push([c.id,c.name,c.rec,c.cable,c.n,c.In,xc(c.S,'0.0'),c.T,xc(c.I,'0.00'),xc(c.P/1000,'0.00'),xc(c.L,'0.0'),xf(`2*K${rr}*I${rr}/(48*G${rr})/230*100`,c.du,'0.00'),(E.G.find(g=>g.cs.includes(c))||{}).n||'']);}
    A.push([]); A.push(['','Potencia instalada (kW)','','','','','','','',xf(`SUM(J${r0}:J${A.length-1})`,E.Pinst/1000,'0.00')]);
    A.push(['','Coeficiente de simultaneidad','','','','','','','',xc(ELS.ks,'0.00')]); A.push(['','Potencia prevista (kW)','','','','','','','',xc(E.Pc/1000,'0.00')]);
    const ws=X.utils.aoa_to_sheet(A); ws['!cols']=[{wch:7},{wch:40},{wch:52},{wch:30},{wch:7},{wch:7},{wch:11},{wch:9},{wch:8},{wch:8},{wch:7},{wch:8},{wch:10}]; X.utils.book_append_sheet(wb,ws,'Circuitos');
    const B=[['Dotación por estancia (mínimo REBT / proyecto)'],[],['Estancia','Superficie (m²)','Luz mín.','Luz proyecto','C2 mín.','C2 proyecto','C5 mín.','C5 proyecto']]; for(const r of E.RM) B.push([r.n,xc(r.A,'0.0'),r.mn.luz,r.pr.luz,r.mn.c2,r.pr.c2,r.mn.c5,r.pr.c5]);
    const wb2=X.utils.aoa_to_sheet(B); wb2['!cols']=[{wch:30},{wch:14},{wch:9},{wch:12},{wch:9},{wch:12},{wch:9},{wch:12}]; X.utils.book_append_sheet(wb,wb2,'Dotación');
    {const RC=eRecep(E), Rr=[['Receptores por circuito'],[],['Circuito','Receptor','Tipo','Estancia','Planta','x (m)','z (m)','Altura (m)','Potencia (W)']];
      for(const p of RC.P) Rr.push([p.c,p.lab,{luz:'Punto de luz',toma:'Toma',esp:'Receptor específico',ext:'Luminaria exterior',ui:'Unidad interior',int:'Interruptor'}[p.kind],p.room,p.fl==='pa'?'Altillo':p.fl==='ext'?'Exterior':'Planta baja',xc(p.x,'0.00'),xc(p.z,'0.00'),xc(p.y,'0.00'),p.kind==='int'?'':Math.round(+p.P||0)]);
      const wr=X.utils.aoa_to_sheet(Rr); wr['!cols']=[{wch:8},{wch:40},{wch:18},{wch:26},{wch:12},{wch:8},{wch:8},{wch:10},{wch:12}]; X.utils.book_append_sheet(wb,wr,'Receptores');}
    const J=[['Justificación del REBT'],[],['Instrucción','Exigencia','Solución de proyecto'],...eJust(E).map(j=>[j[0],j[1],j[2]])]; const wj=X.utils.aoa_to_sheet(J); wj['!cols']=[{wch:14},{wch:80},{wch:80}]; X.utils.book_append_sheet(wb,wj,'Justificación');
    const out=X.write(wb,{bookType:'xlsx',type:'array'}); pdfMsg(null);
    await saveFile(`${FN}_instalacion_electrica_${xStamp()}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'.xlsx');}
  catch(e){alertBox('No se pudo crear la hoja de cálculo: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}

// ---------- receptores en planta y recorrido de tubos (planos 2D y capa 3D) ----------
var ELE_READY=false;
const ECOL=['#c0392b','#2f5f8a','#b5561f','#2f6b4a','#7d3c98','#b8860b','#16a085','#d35400','#2c3e50','#8e44ad','#27ae60','#c2185b','#1565c0','#6d4c41','#00838f','#9e9d24','#5d4037','#ad1457','#455a64'];
const ECG={x:0.94,z:5.60,y:1.61}, ECPM={x:0.05,z:1.65,y:1.37}, EYC=2.88, EYCA=FL1+1.72;   // tubos por la cámara del falso techo (2,73–3,50 m)
function eRect(n){for(const k of ['pb','pa']){const f=ROOM_AREAS[k].find(r=>r[0]===n); if(f) return {k,R:f[1]};} return null;}
function eRecep(E){const P=[], col={}; E.C.forEach((c,i)=>col[c.id]=ECOL[i%ECOL.length]);
  for(const r of eRxList()) if(col[r.c]) P.push({c:r.c,kind:r.kind,x:r.x,z:r.z,y:r.y,fl:r.fl,lab:r.lab,room:r.room,col:col[r.c],from:r.from,P:r.P,id:r.id});   // listado de receptores (modelo + cambios)
  for(const p of ELREG){if(p.k!=='int') continue; const r=eRoomOf(p), fl=p.y>FL1-0.2?'pa':'pb', zone=r?eZone(r.n):(p.x<12.6?'main':'wing'), c=zone==='wing'?'C6':'C1';   // interruptores del modelo
    if(col[c]) P.push({c,kind:'int',x:p.x,z:p.z,y:p.y,fl,lab:'Interruptor',room:r?r.n:'',col:col[c],from:null});}
  return {P,col};}
function eCuadroRows(E){   // mismos aparatos que el esquema unifilar: IGA, protector de sobretensiones, un diferencial por grupo y un PIA por circuito
  const MODS=24, poles=E.tri?4:2, rows=[[]], used=[0], put=blk=>{const w=blk.reduce((a,b)=>a+b[1],0); let r=rows.findIndex((x,i)=>used[i]+w<=MODS); if(r<0){rows.push([]); used.push(0); r=rows.length-1;} rows[r].push(...blk); used[r]+=w;};
  put([['IGA '+E.IGA+'A '+poles+'P',poles,'iga'],['SPD T2+perm.',4,'spd']]);
  for(const g of E.G){const blk=[['ID '+g.In+'A '+g.s+'mA '+g.t,poles,'rcd'],...g.cs.map(c=>[c.id+' '+c.In+'A',2])]; if(blk.reduce((a,b)=>a+b[1],0)<=MODS) put(blk); else for(const b of blk) put([b]);}
  rows.forEach((x,i)=>{if(used[i]<MODS) x.push(['',MODS-used[i],'blank']);}); return rows;}
// trazado de un tubo desde el cuadro hasta un receptor (recorrido ortogonal por falso techo, muro o zanja)
function ePath(p,k){const o=(k-8)*0.03;
  if(p.from){const f=p.from, yc=p.fl==='pa'?EYCA:EYC; return [[f.x,f.y,f.z],[12.85,f.y,f.z],[12.85,yc,f.z],[p.x,yc,f.z],[p.x,yc,p.z],[p.x,p.y,p.z]];}
  if(p.fl==='ext'||p.y<0){const yz=-0.55; return [[ECG.x,ECG.y,ECG.z],[ECG.x,yz,ECG.z],[p.x,yz,ECG.z+o],[p.x,yz,p.z],[p.x,p.y,p.z]];}
  const yc=p.fl==='pa'?EYCA:p.y>3?p.y:EYC; return [[ECG.x,ECG.y,ECG.z],[ECG.x+o,yc,ECG.z],[p.x,yc,ECG.z+o],[p.x,yc,p.z],[p.x,p.y,p.z]];}
// ---------- planos en planta (SVG) ----------
function ePlan(E,fl,print=false){const {P,col}=eRecep(E), pb=fl==='pb', x0=-0.6, x1=pb?23.3:13.3, z0=-0.6, z1=9.4, sc=pb?27:34, W=Math.round((x1-x0)*sc)+20, Hm=Math.round((z1-z0)*sc), H=Hm+30, F='Helvetica,Arial,sans-serif';
  const X=x=>((x-x0)*sc+10).toFixed(1), Z=z=>((z-z0)*sc+20).toFixed(1), rooms=ROOM_AREAS[pb?'pb':'pa'];
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${print?W:'100%'}" ${print?`height="${H}"`:''} font-family="${F}" role="img" aria-label="Distribución de receptores en ${pb?'planta baja':'el altillo'}" style="display:block;background:#fff;${print?'':'border:1px solid #e4e0d8;border-radius:10px'}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  s+=`<text x="10" y="13" font-size="10" font-weight="700" fill="#1f2328">${pb?'Planta baja y patio':'Altillo'} · distribución de receptores</text>`;
  s+=svgHouse(X,Z,sc,pb?'pb':'pa'); if(pb) s+=`<text x="${X(0)}" y="${Z(8.9)}" dy="12" font-size="8" fill="#69707a">C/ Cerrillo</text>`; void rooms;
  const show=P.filter(p=>pb?p.fl!=='pa':p.fl==='pa');
  // tubos (proyección en planta)
  show.forEach(p=>{const k=E.C.findIndex(c=>c.id===p.c), o=(k-8)*0.03, ext=p.fl==='ext'||p.y<0, sx=p.from?12.85:ECG.x, sz=p.from?p.from.z:ECG.z; if(p.from) s+=`<polyline points="${X(p.from.x)},${Z(sz)} ${X(12.85)},${Z(sz)}" fill="none" stroke="${p.col}" stroke-width="0.9" stroke-opacity="0.55"/>`; s+=`<polyline points="${X(sx)},${Z(sz)} ${X(p.x)},${Z(sz+o)} ${X(p.x)},${Z(p.z)}" fill="none" stroke="${p.col}" stroke-width="1.4" stroke-opacity="0.7"${ext?' stroke-dasharray="4 2"':''}/>`;});
  if(pb) s+=`<polyline points="${X(ECPM.x)},${Z(ECPM.z)} ${X(0.62)},${Z(ECPM.z)} ${X(0.62)},${Z(ECG.z)} ${X(ECG.x)},${Z(ECG.z)}" fill="none" stroke="#1f2328" stroke-width="2"/>`;
  const sym=p=>{const x=+X(p.x), y=+Z(p.z), c=p.col; if(p.kind==='luz') return `<circle cx="${x}" cy="${y}" r="4.2" fill="#fff" stroke="${c}" stroke-width="1.3"/><path d="M${x-3},${y-3} L${x+3},${y+3} M${x+3},${y-3} L${x-3},${y+3}" stroke="${c}" stroke-width="1.1"/>`;
    if(p.kind==='toma') return `<path d="M${x-3.8},${y} a3.8,3.8 0 0 1 7.6,0 z" fill="${c}"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y+3.5}" stroke="${c}" stroke-width="1.2"/>`;
    if(p.kind==='ext') return `<circle cx="${x}" cy="${y}" r="3.6" fill="${c}" stroke="#fff" stroke-width="0.8"/>`;
    if(p.kind==='int') return `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff" stroke="${c}" stroke-width="1.1"/><line x1="${x+1.5}" y1="${y-1.5}" x2="${x+4.5}" y2="${y-4.5}" stroke="${c}" stroke-width="1.1"/>`;
    if(p.kind==='ui') return `<rect x="${x-6}" y="${y-2.5}" width="12" height="5" rx="1.5" fill="#fff" stroke="${c}" stroke-width="1.2"/><line x1="${x-4}" y1="${y}" x2="${x+4}" y2="${y}" stroke="${c}" stroke-width="0.9"/>`;
    return `<rect x="${x-4.5}" y="${y-4.5}" width="9" height="9" rx="1.5" fill="${c}"/><text x="${x}" y="${y+2.8}" font-size="6.5" font-weight="700" fill="#fff" text-anchor="middle">${p.c.replace(/^C/,'').replace(/\..*/,'')}</text>`;};
  show.forEach(p=>s+=sym(p));
  if(pb){s+=`<rect x="${+X(ECG.x)-6}" y="${+Z(ECG.z)-5}" width="12" height="10" fill="#1f2328"/><text x="${X(ECG.x)}" y="${+Z(ECG.z)-8}" font-size="7.5" font-weight="700" fill="#1f2328" text-anchor="middle">CGMP</text>`;
    s+=`<rect x="${+X(ECPM.x)-6}" y="${+Z(ECPM.z)-5}" width="12" height="10" fill="#fff" stroke="#1f2328" stroke-width="1.6"/><text x="${+X(ECPM.x)-9}" y="${+Z(ECPM.z)+3}" font-size="7.5" font-weight="700" fill="#1f2328" text-anchor="end">CPM</text>`;}
  else s+=`<text x="${X(0.7)}" y="${Z(8.95)}" dy="10" font-size="7" fill="#69707a">Los circuitos suben desde el cuadro de planta baja y discurren vistos por las paredes y la cercha.</text>`;
  ePlan.w=W; ePlan.h=H; return s+'</svg>';}
function eLegend(E,{col}){return `<div class="elg">${E.C.map(c=>`<span><i style="background:${col[c.id]}"></i>${c.id} · ${c.name}</span>`).join('')}</div>
  <div class="elg" style="margin-top:4px"><span><svg width="12" height="12"><circle cx="6" cy="6" r="4.2" fill="#fff" stroke="#555"/><path d="M3,3 L9,9 M9,3 L3,9" stroke="#555"/></svg>Punto de luz</span><span><svg width="12" height="12"><path d="M2.2,7 a3.8,3.8 0 0 1 7.6,0 z" fill="#555"/><line x1="6" y1="7" x2="6" y2="10.5" stroke="#555"/></svg>Toma de corriente</span><span><svg width="12" height="12"><rect x="1.5" y="1.5" width="9" height="9" rx="1.5" fill="#555"/></svg>Receptor específico (número de circuito)</span><span><svg width="12" height="12"><circle cx="6" cy="6" r="3.6" fill="#555"/></svg>Proyector exterior</span><span><svg width="12" height="12"><circle cx="4" cy="8" r="2.2" fill="#fff" stroke="#555"/><line x1="5.5" y1="6.5" x2="9" y2="3" stroke="#555"/></svg>Interruptor</span><span><svg width="16" height="10"><rect x="2" y="2.5" width="12" height="5" rx="1.5" fill="#fff" stroke="#555"/></svg>Unidad interior de clima</span><span><svg width="22" height="8"><line x1="1" y1="4" x2="21" y2="4" stroke="#555" stroke-dasharray="4 2"/></svg>Tubo enterrado</span><span><svg width="22" height="8"><line x1="1" y1="4" x2="21" y2="4" stroke="#555"/></svg>Tubo por techo o empotrado en muro</span></div>`;}
// ---------- trazos gruesos para las capas de instalaciones: cilindros finos en lugar de líneas de 1 píxel ----------
const FAT_G=new THREE.CylinderGeometry(1,1,1,8,1,true); FAT_G.translate(0,0.5,0); FAT_G.userData.shared=true;
const FAT_J=new THREE.SphereGeometry(1,8,6); FAT_J.userData.shared=true;
function fatLine(grp,pts,mat,r=0.016,dash=false,fl=''){const up=new THREE.Vector3(0,1,0), V=pts.map(p=>p.isVector3?p:new THREE.Vector3(p[0],p[1],p[2]));
  for(let i=1;i<V.length;i++){const a=V[i-1], d=new THREE.Vector3().subVectors(V[i],a), L=d.length(); if(L<1e-4) continue; const dir=d.divideScalar(L), q=new THREE.Quaternion().setFromUnitVectors(up,dir), step=0.26, dl=0.16;
    const n=dash?Math.max(1,Math.ceil(L/step)):1;
    for(let k=0;k<n;k++){const t0=dash?k*step:0, len=dash?Math.min(dl,L-t0):L; if(len<=0.005) continue; const m=new THREE.Mesh(FAT_G,mat); m.position.copy(a).addScaledVector(dir,t0); m.quaternion.copy(q); m.scale.set(r,len,r); m.renderOrder=998; m.userData.fl=fl; grp.add(m);}
    if(!dash&&i<V.length-1){const j=new THREE.Mesh(FAT_J,mat); j.position.copy(V[i]); j.scale.setScalar(r); j.renderOrder=998; j.userData.fl=fl; grp.add(j);}}}
const disposeKids=g=>{while(g.children.length){const o=g.children.pop(); if(o.geometry&&!o.geometry.userData.shared) o.geometry.dispose();}};
// ---------- capa 3D: tubos y receptores ----------
const eleG=new THREE.Group(); eleG.name='baja tensión'; eleG.position.y=HY; eleG.visible=false; root.add(eleG);
let eleBuilt='';
function eleBuild(){const E=eCalc(), key=JSON.stringify([ELS.ve,E.C.length,$('btc')?$('btc').value:'',ELS.rx]); if(key===eleBuilt) return; eleBuilt=key;
  disposeKids(eleG);
  const {P}=eRecep(E), sel=$('btc')?$('btc').value:'', mats={}, M=c=>mats[c]||(mats[c]={l:new THREE.LineBasicMaterial({color:c,transparent:true,opacity:0.95,depthTest:false}),m:new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:0.95})});
  const gS=new THREE.SphereGeometry(0.07,10,8), gB=new THREE.BoxGeometry(0.11,0.11,0.04), gE=new THREE.BoxGeometry(0.2,0.2,0.2);
  P.filter(p=>!sel||p.c===sel).forEach(p=>{const k=E.C.findIndex(c=>c.id===p.c), pts=ePath(p,k).map(([x,y,z])=>new THREE.Vector3(x,y,z)), mm=M(p.col);
    fatLine(eleG,pts,mm.m,0.014,p.fl==='ext',p.fl);
    const ms=new THREE.Mesh(p.kind==='luz'||p.kind==='ext'?gS:p.kind==='toma'||p.kind==='int'?gB:gE,mm.m); ms.position.set(p.x,p.y,p.z); ms.renderOrder=999; ms.userData.fl=p.fl; eleG.add(ms);});
  if(!sel){const pts=[[ECPM.x,ECPM.y,ECPM.z],[0.56,ECPM.y,ECPM.z],[0.56,EYC+0.35,ECPM.z],[0.56,EYC+0.35,ECG.z],[ECG.x,EYC+0.35,ECG.z],[ECG.x,ECG.y,ECG.z]].map(([x,y,z])=>new THREE.Vector3(x,y,z));
    fatLine(eleG,pts,new THREE.MeshBasicMaterial({color:'#1f2328',depthTest:false}),0.022,false,'ext');}
  for(const [q,c,s] of [[ECG,'#1f2328',[0.5,0.7,0.12]],[ECPM,'#ffffff',[0.5,0.6,0.25]]]){const b=new THREE.Mesh(new THREE.BoxGeometry(...s),new THREE.MeshBasicMaterial({color:c,depthTest:false})); b.position.set(q.x,q.y,q.z); b.renderOrder=999; b.userData.fl='pb'; eleG.add(b);
    const e=new THREE.LineSegments(new THREE.EdgesGeometry(b.geometry),new THREE.LineBasicMaterial({color:'#1f2328',depthTest:false})); e.position.copy(b.position); e.renderOrder=999; e.userData.fl='pb'; eleG.add(e);}}
function eleApply(){if(!ELE_READY) return; const on=$('bt').checked; $('btOpts').hidden=!on; eleG.visible=on; if(!on) return; eleBuild();
  const upOn=$('up').checked; eleG.children.forEach(o=>{o.visible=o.userData.fl==='pa'?(tab==='pb'||upOn):true;});}   // en la vista de planta baja se ve toda la instalación
{const sel=$('btc'); sel.innerHTML='<option value="">Todos los circuitos</option>'+eCalc().C.map(c=>`<option value="${c.id}">${c.id} · ${c.name}</option>`).join('');
 $('bt').onchange=eleApply; sel.onchange=()=>{eleBuilt=''; eleApply();};}
buildCuadro(eCuadroRows(eCalc()));
ELE_READY=true;


// ===================== Fontanería (AF, ACS y retorno), calefacción por aerotermia y saneamiento =====================
// Trazado a partir de los aparatos y circuitos de suelo radiante del modelo; cotas absolutas (0 = acerado de C/ Cerrillo)
const HKEY='rc24-hidraulica';
const HDEF=()=>({pr:300,q:50,qc:100,fvy:1500,i:90,col:-2.0,ret:true}), HSEW=-4, HCM={x:21.55,z:0.95};   // red de abastecimiento en C/ Cerrillo (eje supuesto a 4 m de la fachada); colector municipal de saneamiento bajo la barbacoa del patio, con la dirección supuesta
let HS=HDEF(); try{const s=JSON.parse(localStorage.getItem(HKEY)||'null'); if(s) HS={...HDEF(),...s};}catch(e){}
const hSave=()=>{try{localStorage.setItem(HKEY,JSON.stringify(HS));}catch(e){}};
const HFA=HY+FL1, HYC=HY+2.95, HYR=HY-0.04;   // suelo del altillo; tubos por la cámara del falso techo (2,73–3,50 m), por debajo de las vigas; calefacción bajo solado
const HCOL={af:'#1f6fb5',acs:'#c62828',ret:'#e0709a',ci:'#e07b00',cr:'#7b4ea8',res:'#6d4c41',plu:'#0e9bb0',humo:'#7f7f7f',cli:'#00897b',aer:'#43a047',fv:'#d81b60'};
const HNET=[['af','Agua fría'],['acs','Agua caliente sanitaria'],['ret','Retorno de ACS'],['cal','Suelo radiante y refrescante'],['res','Saneamiento: residuales'],['plu','Saneamiento: pluviales'],['cli','Climatización y extracción (campana y baño 1)'],['aer','Aerotermia para calefacción y ACS'],['fv','Fotovoltaica de autoconsumo']];
// caudales instantáneos mínimos (l/s) del DB HS 4, tabla 2.1: [agua fría, ACS]
const HQ={lavabo:[0.10,0.065,'Lavabo'],ducha:[0.20,0.10,'Ducha'],inodoro:[0.10,0,'Inodoro con cisterna'],fregadero:[0.20,0.10,'Fregadero doméstico'],lavavajillas:[0.15,0,'Lavavajillas doméstico'],
  lavadora:[0.20,0,'Lavadora doméstica'],lavadero:[0.20,0.10,'Lavadero'],grifo:[0.15,0,'Grifo aislado'],dep:[0,0,'Depósito de ACS (alimentación)'],caldera:[0,0,'Llenado del circuito de calefacción']};
// unidades de desagüe y diámetro mínimo del sifón y la derivación (DB HS 5, tabla 4.1, uso privado)
const HUD={lavabo:[1,32],ducha:[2,40],inodoro:[4,110],fregadero:[3,40],lavavajillas:[3,40],lavadora:[3,40],lavadero:[3,40],condensados:[1,32],valvula:[1,32]};
const MC=[[16,2],[20,2],[26,3],[32,3],[40,3.5]];   // multicapa PE-X/Al/PE-X: diámetro exterior y espesor (mm)
const hDi=d=>{const m=MC.find(x=>x[0]===d); return m?(d-2*m[1]):d*0.82;};
function hLen(p0,pts){let L=0,a=p0; for(const b of pts){L+=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]); a=b;} return L;}
function hLenH(p0,pts){let L=0,a=p0; for(const b of pts){L+=Math.hypot(b[0]-a[0],b[2]-a[2]); a=b;} return L;}
function hRoom(x,z,fl){for(const [n,R] of ROOM_AREAS[fl]) if(R.some(([a,b,c,d])=>x>=a-0.02&&x<=b+0.02&&z>=c-0.02&&z<=d+0.02)) return n; return '';}
const hIn=(x,z)=>inHouse(x,z);
// ---------- trazado de las redes ----------
function hTrees(){
  const T={af:[],acs:[],res:[],plu:[]}, at=(k,id)=>T[k].find(n=>n.id===id);
  const nd=(k,id,par,pts,o={})=>{const P=par?at(k,par):null, n={id,par,pts,p:pts[pts.length-1],p0:P?P.p:pts[0],...o}; if(!par) n.pts=[]; T[k].push(n); return n;};
  const sg=v=>v<0?-1:1;
  const lf=(k,id,par,app,x,z,y,lab,o={})=>{const P=at(k,par).p, ord=o.ord||'zx'; let pts;   // el ACS corre paralela al agua fría, separada 15 cm
    if(k!=='acs') pts=ord==='zx'?[[P[0],P[1],z],[x,P[1],z],[x,y,z]]:[[x,P[1],P[2]],[x,P[1],z],[x,y,z]];
    else if(ord==='zx'){const sx=0.15*sg(P[0]-x), dz=0.06*sg(P[2]-z); pts=[[P[0],P[1],z+dz],[x+sx,P[1],z+dz],[x+sx,P[1],z],[x+sx,y,z]];}
    else {const sz=0.15*sg(P[2]-z), dx=0.06*sg(P[0]-x); pts=[[x+dx,P[1],P[2]],[x+dx,P[1],z+sz],[x,P[1],z+sz],[x,y,z+sz]];}
    return nd(k,id,par,pts,{app,lab,kind:'app',room:o.room||hRoom(x,z,'pb'),fl:'pb'});};
  // ----- agua fría -----
  nd('af','red',null,[[HSEW,-0.9,1.65]],{lab:'Red municipal de abastecimiento (C/ Cerrillo)'});
  nd('af','cont','red',[[-0.3,-0.6,1.65],[0.12,-0.6,1.65],[0.12,0.42,1.65]],{lab:'Acometida hasta el contador (armario de fachada)',kind:'acom'});
  nd('af','lg','cont',[[0.12,0.58,1.65],[0.62,0.58,1.65],[0.62,HYC,1.65],[0.62,HYC,5.89]],{lab:'Tubo de alimentación: contador, válvula antirretorno y llave general',kind:'alim'});
  nd('af','n1','lg',[[0.62,HYC,5.80],[9.70,HYC,5.80]],{lab:'Distribuidor por el falso techo del salón',kind:'dist'});
  nd('af','b1','n1',[[9.70,HYC,4.60]],{lab:'Alimentación del baño 1',kind:'room'});
  lf('af','la1','b1','lavabo',8.84,3.77,HY+0.55,'Lavabo'); lf('af','du1','b1','ducha',8.84,4.98,HY+1.0,'Ducha'); lf('af','wc1','b1','inodoro',10.06,5.34,HY+0.20,'Inodoro');
  nd('af','n2','n1',[[14.00,HYC,5.80]],{lab:'Distribuidor por el falso techo de la cocina',kind:'dist'});
  nd('af','ck','n2',[[14.00,HYC,5.70]],{lab:'Alimentación de la cocina',kind:'room'});
  lf('af','fre','ck','fregadero',14.46,5.40,HY+0.55,'Fregadero'); lf('af','lvv','ck','lavavajillas',15.10,5.40,HY+0.40,'Lavavajillas');
  nd('af','gr','n2',[[13.78,HYC,5.80],[13.78,HYC,5.21],[13.78,HY+0.60,5.21]],{lab:'Salida al patio por el muro de la cocina',kind:'ext'});
  nd('af','grifo','gr',[[13.78,HY+0.60,5.02]],{app:'grifo',kind:'app',lab:'Grifo del patio',room:'Patio',fl:'pb'});
  nd('af','n3','n2',[[17.30,HYC,5.80]],{lab:'Distribuidor hacia el baño 2 y la lavandería',kind:'dist'});
  nd('af','b2','n3',[[17.30,HYC,6.40]],{lab:'Alimentación del baño 2',kind:'room'});
  lf('af','la2','b2','lavabo',17.76,6.01,HY+0.55,'Lavabo'); lf('af','wc2','b2','inodoro',17.76,7.02,HY+0.20,'Inodoro'); lf('af','du2','b2','ducha',16.95,8.56,HY+1.0,'Ducha');
  nd('af','lav','n3',[[18.20,HYC,5.80]],{lab:'Alimentación de la lavandería',kind:'room'});
  lf('af','lsc','lav','lavadora',17.94,5.68,HY+0.6,'Lavadora-secadora'); lf('af','pil','lav','lavadero',17.94,6.23,HY+0.6,'Lavadero'); lf('af','dep','lav','dep',18.20,6.90,HY+0.25,'Depósito de ACS de 200 l'); lf('af','cal','lav','caldera',18.09,7.50,HY+1.0,'Llenado del circuito de calefacción');
  // ----- agua caliente sanitaria (desde el depósito de la aerotermia) -----
  nd('acs','dep',null,[[18.20,HY+1.6,6.90]],{lab:'Depósito de ACS de 200 l'});
  nd('acs','s0','dep',[[18.20,HYC,6.90]],{lab:'Salida de ACS del depósito',kind:'dist'});
  lf('acs','pil','s0','lavadero',17.94,6.23,HY+0.6,'Lavadero');
  nd('acs','a1','s0',[[18.05,HYC,6.90],[18.05,HYC,5.95],[17.15,HYC,5.95]],{lab:'Distribuidor por el falso techo',kind:'dist'});
  nd('acs','b2','a1',[[17.15,HYC,6.40]],{lab:'Alimentación del baño 2',kind:'room'});
  lf('acs','la2','b2','lavabo',17.76,6.01,HY+0.55,'Lavabo'); lf('acs','du2','b2','ducha',16.95,8.56,HY+1.0,'Ducha');
  nd('acs','a2','a1',[[14.20,HYC,5.95]],{lab:'Distribuidor hacia la cocina',kind:'dist'});
  nd('acs','ck','a2',[[14.20,HYC,5.75]],{lab:'Alimentación de la cocina',kind:'room'});
  lf('acs','fre','ck','fregadero',14.46,5.40,HY+0.55,'Fregadero');
  nd('acs','a3','a2',[[9.55,HYC,5.95]],{lab:'Distribuidor hacia el baño 1',kind:'dist'});
  nd('acs','b1','a3',[[9.55,HYC,4.60]],{lab:'Alimentación del baño 1',kind:'room'});
  lf('acs','la1','b1','lavabo',8.84,3.77,HY+0.55,'Lavabo'); lf('acs','du1','b1','ducha',8.84,4.98,HY+1.0,'Ducha');
  // ----- residuales: colector enterrado por el patio, delante del cuerpo trasero, hasta la unión en Y con la red de pluviales, bajo la barbacoa; sin arquetas: todas las conexiones son piezas en Y o en T -----
  const ag=[21.25,1.10];
  nd('res','ag',null,[[ag[0],0,ag[1]]],{lab:'Unión en Y de residuales y pluviales, bajo la barbacoa',arq:'Y1',tp:'Y'});
  nd('res','r3','ag',[[19.20,0,4.05],[18.30,0,4.05]],{lab:'Entrada del ramal de la lavandería, en el patio',arq:'Y2',tp:'Y'});
  nd('res','r4','r3',[[17.35,0,4.05]],{lab:'Entrada del ramal del baño 2, en el patio',arq:'Y3',tp:'Y'});
  nd('res','ys','r4',[[SUMP[0]+0.30,0,SUMP[1]]],{lab:'Unión del sumidero del patio con la tubería que viene de la cochera y el baño 1',arq:'Y4',tp:'Y'});
  nd('res','sm','ys',[[SUMP[0]+0.12,0,SUMP[1]-0.12]],{lab:'Sumidero sifónico de PVC gris del patio',arq:'SM',tp:'Sumidero',D0:110});
  const sa=(id,par,app,x,z,lab)=>nd('res',id,par,[[x,HY,z]],{app,lab,kind:'app',room:hRoom(x,z,'pb'),fl:'pb'}), cd=(id,par,pts,lab,room)=>nd('res',id,par,pts,{app:'condensados',lab,kind:'app',room,fl:'pb'});
  nd('res','c1','ys',[[SUMP[0]-0.60,0,SUMP[1]+0.12],[13.30,0,4.05],[9.70,0,4.05],[9.70,0,4.71]],{lab:'Tubería del baño 1 al sumidero del patio, bajo el distribuidor',arq:'Y6',tp:'Y'});
  nd('res','sc','c1',[[SUMC[0],0,SUMC[1]]],{lab:'Sumidero sifónico de PVC gris de la cochera, hasta el baño 1',arq:'SC',tp:'Sumidero',D0:110});
  sa('wc1','c1','inodoro',10.06,5.05,'Inodoro'); nd('res','bs1','c1',[[9.55,HY,4.30]],{lab:'Bote sifónico del baño 1',kind:'bs',room:'Baño 1',fl:'pb'}); sa('du1','bs1','ducha',9.21,4.98,'Ducha'); sa('la1','bs1','lavabo',9.00,3.77,'Lavabo');
  nd('res','k1','r4',[[14.46,0,4.05],[14.46,0,5.75]],{lab:'Colector bajo la cocina',kind:'col'}); sa('fre','k1','fregadero',14.46,5.66,'Fregadero'); sa('lvv','k1','lavavajillas',15.10,5.66,'Lavavajillas');
  nd('res','c2','r4',[[17.35,0,6.70]],{lab:'Colector bajo el baño 2',kind:'col'}); sa('wc2','c2','inodoro',17.35,7.02,'Inodoro'); nd('res','bs2','c2',[[16.75,HY,7.30]],{lab:'Bote sifónico del baño 2',kind:'bs',room:'Baño 2',fl:'pb'}); sa('du2','bs2','ducha',16.95,8.20,'Ducha'); sa('la2','bs2','lavabo',17.55,6.01,'Lavabo');
  nd('res','l1','r3',[[18.30,0,6.60]],{lab:'Colector bajo la lavandería',kind:'col'});
  sa('lsc','l1','lavadora',18.25,5.68,'Lavadora-secadora'); sa('pil','l1','lavadero',18.17,6.23,'Lavadero'); sa('vs','l1','valvula',18.20,6.90,'Válvula de seguridad del depósito de ACS'); sa('con','l1','condensados',18.09,7.72,'Condensados del hidrokit (con sifón)');
  cd('cU1','c1',[[9.70,HY,8.30],[8.45,HY+0.2,8.50],[8.45,HY+2.3,8.56]],'Condensados del split UI1 del salón (sifón registrable, por el muro)','Salón y comedor');
  cd('cU2','c1',[[11.08,HY+0.2,4.60],[11.08,HY+2.3,3.44]],'Condensados del split UI2 del dormitorio (sifón registrable, por el tabique)','Dormitorio');
  // ----- pluviales: canalones, bajantes y colector enterrado, con sifón en línea antes de unirse a la de residuales -----
  nd('plu','ag',null,[[ag[0],0,ag[1]]],{lab:'Unión en Y con la red de residuales',arq:'Y1',tp:'Y'});
  nd('plu','sf','ag',[[20.70,0,1.32]],{lab:'Sifón en línea registrable, antes de la unión con residuales',arq:'SF',tp:'Sifón'});
  nd('plu','q2','sf',[[20.15,0,1.55]],{lab:'Entrada de la bajante BP3',arq:'Y5',tp:'Y'});
  nd('plu','p2','q2',[[SUMP[0]+0.90,0,SUMP[1]-0.60],[13.10,0,SUMP[1]-0.60],[13.10,0,0.45]],{lab:'Codo a pie de la bajante BP2, en la esquina del patio con la medianera norte',baj:'BP2',area:(12.78-6.615)*PW,src:'Faldón al patio',top:HY+5.2,bp:[12.79,0.365]});
  nd('plu','p4','q2',[[19.95,0,4.95]],{lab:'Codo a pie de la bajante BP3',baj:'BP3',area:MEAS.wingSlab,src:'Cubierta del cuerpo trasero',top:HY+3.40,bp:[20.02,5.06]});
  return T;}
const HTAB={  // DB HS 5
  t43:[[32,0,1,1],[40,0,2,3],[50,0,6,8],[63,0,11,14],[75,0,21,28],[90,47,60,75],[110,123,151,181],[125,180,234,280],[160,438,582,800],[200,870,1150,1680]],   // ramales: UD máx. con pendiente 1, 2 y 4 %
  t45:[[50,0,20,25],[63,0,24,29],[75,0,38,57],[90,96,130,160],[110,264,321,382],[125,390,480,580],[160,880,1056,1300],[200,1600,1920,2300]],                    // colectores horizontales
  t44:[[50,10],[63,19],[75,27],[90,135],[110,360],[125,540],[160,1208]],                                                                                       // bajantes con ventilación primaria, hasta 3 plantas
  t47:[[100,35,45,65,95],[125,60,80,115,165],[150,90,125,175,255],[200,185,260,370,520],[250,335,475,670,930]],                                              // canalones semicirculares, m² con 0,5/1/2/4 %
  t48:[[50,65],[63,113],[75,177],[90,318],[110,580],[125,805],[160,1544],[200,2700]],                                                                         // bajantes de pluviales, m² (i = 100 mm/h)
  t49:[[90,125,178,253],[110,229,323,458],[125,310,440,620],[160,614,862,1228],[200,1070,1510,2140]],                                                        // colectores de pluviales, m²
  t413:[[100,40,40],[150,50,50],[200,60,60],[250,60,70],[300,70,70]]};
const hSlopeCol=s=>s>=0.04?3:s>=0.02?2:1;
function hFric(Q,D,nu,eps=0.007e-3){const A=Math.PI*D*D/4, v=Q/A, Re=v*D/nu; const f=Re<2300?64/Math.max(Re,1):0.25/Math.pow(Math.log10(eps/(3.7*D)+5.74/Math.pow(Re,0.9)),2); return {v,Re,f,J:f/D*1000*v*v/2};}   // J en Pa/m
function hQc(Qt,Qm){if(Qt<=0) return 0; const q=0.682*Math.pow(Qt,0.45)-0.14; return Math.min(Qt,Math.max(Qm,q));}   // UNE 149201: viviendas
const MINEXT={acom:32,alim:26,dist:26,room:20,col:20,ext:20,app:16};
function hWater(T,key,nu,rho){const L=T[key], kids=id=>L.filter(n=>n.par===id), ix=key==='af'?0:1;
  const sub=n=>{const c=kids(n.id); if(n.kind==='app'&&n.app){let q=HQ[n.app][ix]; if(key==='af'&&n.app==='dep') q=T.acs.filter(m=>m.kind==='app'&&m.app).reduce((s,m)=>s+HQ[m.app][1],0); n.Qt=q; n.Qm=n.app==='dep'?0:q; n.nA=q>0?1:0; return;}
    c.forEach(sub); n.Qt=c.reduce((s,m)=>s+m.Qt,0); n.Qm=Math.max(0,...c.map(m=>m.Qm)); n.nA=c.reduce((s,m)=>s+m.nA,0);};
  sub(L[0]);
  for(const n of L.slice(1)){n.L=hLen(n.p0,n.pts); n.Qc=n.app==='dep'&&key==='af'?hQc(n.Qt,0.2):hQc(n.Qt,n.Qm);
    const min=n.kind==='app'&&n.app==='lavadora'?20:(MINEXT[n.kind]||16); let pick=null;
    if(n.kind==='acom'){for(const [de,di] of [[32,26.2],[40,32.6],[50,40.8]]){const r=hFric(n.Qc/1000,di/1000,nu,0.0015e-3); pick={de,di,...r}; if(r.v<=2) break;} pick.mat='PE 100 PN 16';}
    else {for(const [de] of MC){if(de<min) continue; const di=hDi(de), r=hFric(Math.max(n.Qc,1e-6)/1000,di/1000,nu); pick={de,di,...r}; if(r.v<=2) break;} pick.mat='Multicapa PE-X/Al/PE-X';}
    Object.assign(n,pick); n.dP=n.Qc>0?n.J*n.L*1.25/1000:0;}   // kPa, con un 25 % por pérdidas localizadas
  return L;}
function hCalc(){const T=hTrees(), out={T};
  hWater(T,'af',1.01e-6,998); hWater(T,'acs',0.474e-6,983);
  const at=(k,id)=>T[k].find(n=>n.id===id), path=(k,n)=>{const r=[]; let c=n; while(c&&c.par){r.unshift(c); c=at(k,c.par);} return r;};
  const zRed=-0.9, dCont=25, dAcc=10, dDep=5;   // pérdidas fijas (kPa): contador DN20, filtro + antirretorno + llave general, intercambiador del depósito
  const pts=[]; const depN=at('af','dep'), pDep=path('af',depN), lossDep=pDep.reduce((s,n)=>s+n.dP,0);
  for(const k of ['af','acs']) for(const n of T[k].filter(m=>m.kind==='app'&&m.app&&HQ[m.app][k==='af'?0:1]>0)){const pp=path(k,n); let loss=pp.reduce((s,m)=>s+m.dP,0)+dCont+dAcc;
    if(k==='acs') loss+=lossDep+dDep; const z=n.p[1], P=HS.pr-9.81*(z-zRed)-loss, Ld=hLen(pp[0].p0,[].concat(...pp.map(m=>m.pts)));
    pts.push({k,n,room:n.room,app:n.app,lab:n.lab,z,loss,P,L:Ld,ok:P>=100&&P<=500});}
  out.pts=pts; out.worst=pts.reduce((a,b)=>b.P<a.P?b:a,pts[0]);
  const lg=at('af','lg'), cont=at('af','cont'); out.Qt=lg.Qt; out.Qc=lg.Qc; out.QcH=out.Qc*3.6;
  out.cont=out.QcH<=2.5?{dn:15,q3:2.5}:out.QcH<=4?{dn:20,q3:4}:{dn:25,q3:6.3}; out.acom=cont;
  // ACS: demanda (DB HE 4), longitud a la toma más alejada y red de retorno (DB HS 4, 2.3)
  const nDorm=1, pers={1:1.5,2:3,3:4,4:5,5:6}[nDorm]||6;
  const acsP=pts.filter(p=>p.k==='acs'), far=acsP.reduce((a,b)=>b.L>a.L?b:a,acsP[0]);
  const lAcs=n=>hLen(path('acs',n)[0].p0,[].concat(...path('acs',n).map(m=>m.pts)));
  out.acs={pers,dem:28*pers,dep:200,far,Lfar:far.L,ret:far.L>=15};
  if(out.acs.ret){const desc=(m,n)=>{let c=m; while(c){if(c===n) return true; c=c.par?at('acs',c.par):null;} return false;};
    const ends=T.acs.filter(n=>(n.kind==='room'||n.kind==='col')&&T.acs.some(m=>m.kind==='app'&&m.app&&desc(m,n)&&lAcs(m)>=15)), ids=new Set();
    for(const e of ends) for(const m of path('acs',e)) ids.add(m.id);
    const Lr=[...ids].reduce((s,id)=>{const m=at('acs',id); return s+hLen(m.p0,m.pts);},0), Qi=at('acs','s0').Qc, Qr=Math.max(0.1*Qi,0.03), r=hFric(Qr/1000,hDi(16)/1000,0.474e-6);
    const longest=ends.reduce((a,b)=>lAcs(b)>lAcs(a)?b:a,ends[0]), pr=path('acs',longest), dpi=pr.reduce((s,m)=>{const q=hFric(Qr/1000,m.di/1000,0.474e-6); return s+q.J*hLen(m.p0,m.pts)*1.25/1000;},0);
    Object.assign(out.acs,{retL:Lr,Qr,retV:r.v,retDe:16,Hb:1.2*(dpi+r.J*lAcs(longest)*1.25/1000),ids:[...ids],ends:ends.map(e=>e.lab)});}
  // ----- suelo radiante y refrescante con aerotermia (impulsión 40/35 °C en invierno y 17/20 °C en verano; UNE-EN 1264) -----
  const CO={x:UFH.CO.x,y:HY+0.55,z:UFH.CO.z}, KAL={x:UFH.KAL.x,y:HY+1.30,z:UFH.KAL.z}, nuH=0.75e-6, dTh=UFH.V-UFH.R;
  const area=n=>{for(const [m,Rr] of ROOM_AREAS.pb) if(m===n) return Rr.reduce((s,[a,b,c,d])=>s+(b-a)*(d-c),0); return 0;};
  const KH=(T,Rl)=>{const aB=(1/10.8+0.045)/(1/10.8+0.045/1.2+Rl), aT=1.23-0.84*Rl; return 6.7*aB*Math.pow(aT,1-T/0.075)*0.96;}, lm=(a,b)=>(a-b)/Math.log(a/b);
  let maxDp=0, Vpipe=0;
  out.cal={CO,KAL,circ:UFC.map(c=>{const b=c.room.startsWith('Baño'), ti=b?ENV_T.bath:ENV_T.int, K=KH(c.T,c.Rl), q=K*lm(UFH.V-ti,UFH.R-ti), Kc=1/(1/K+1/6.5-1/10.8), qc=Kc*lm(ENV_T.intV-UFH.Vc,ENV_T.intV-UFH.Rc), P=q*c.A, m=P*1.1*0.86/dTh, hf=hFric(m/3.6e6,0.012,nuH), dp=hf.J*c.L*1.3/1000+3;
    maxDp=Math.max(maxDp,dp); Vpipe+=c.L*0.113; return {...c,kind:'uf',K,q,P,ts:ti+Math.pow(q/8.92,1/1.1),tmax:b?33:29,qc,Pc:qc*c.A,tsc:ENV_T.intV-qc/6.5,m,de:16,di:12,v:hf.v,dp};})};
  const cR=out.cal.circ, em=ns=>cR.filter(c=>ns.includes(c.room));
  out.cal.rooms=[['Salón y comedor y cocina',['Salón y comedor','Cocina']],['Dormitorio',['Dormitorio']],['Distribuidor',['Distribuidor']],['Baño 1',['Baño 1']],['Baño 2',['Baño 2']]].map(([n,l])=>{const A=l.reduce((s,k)=>s+area(k),0), E=hEnv(l.map(k=>['pb',k])), Q=hHeat(E,n.startsWith('Baño')), e=em(l), P=e.reduce((s,c)=>s+c.P,0); return {n,A,Q,P,Pc:e.reduce((s,c)=>s+c.Pc,0),em:e,ok:P>=Q&&e.every(c=>c.ts<=c.tmax+0.05)};});
  const Ptot=cR.reduce((s,c)=>s+c.P,0), mt=cR.reduce((s,c)=>s+c.m,0), dm=[20,26,32,40].find(d=>hFric(mt/3.6e6,hDi(d)/1000,nuH).v<=1.0)||40, qm=hFric(mt/3.6e6,hDi(dm)/1000,nuH), feed=[[KAL.x,KAL.y,KAL.z],[KAL.x,HYC,KAL.z],[KAL.x,HYC,5.75],[CO.x,HYC,5.75],[CO.x,HYC,CO.z],[CO.x,CO.y,CO.z]], Lm=2*hLen(feed[0],feed.slice(1));
  Vpipe+=Lm*Math.PI*hDi(dm)**2/4/1000; const Vw=Vpipe+30+6, Vn=Vw*0.0078*(3+1)/(3-1.0);
  Object.assign(out.cal,{Ptot,Pc:cR.reduce((s,c)=>s+c.Pc,0),A:cR.reduce((s,c)=>s+c.A,0),Lt:cR.reduce((s,c)=>s+c.L,0),Qtot:out.cal.rooms.reduce((s,r)=>s+r.Q,0),mt,dm,vm:qm.v,Lm,feed,Hb:1.15*(maxDp+qm.J*Lm*1.3/1000+15),Vw,Vn,nEl:0,nT:0,boiler:6});
  // ----- saneamiento: unidades de desagüe, cotas, pendientes, diámetros y arquetas -----
  const drn=(key)=>{const L=T[key], kids=id=>L.filter(n=>n.par===id), isPA=n=>n.fl==='pa', sMin=0.02;
    const grd=n=>{const [x,,z]=n.p; return n.fl==='pa'?HFA:hIn(x,z)?HY:siteH(x,z);};
    const up=n=>{const c=kids(n.id); c.forEach(up);
      if(key==='res'){n.UD=n.kind==='app'?HUD[n.app][0]:c.reduce((s,m)=>s+m.UD,0); n.wc=n.app==='inodoro'||c.some(m=>m.wc);}
      else {n.A=(n.area||0)+c.reduce((s,m)=>s+m.A,0);}
      n.g=grd(n); const cover=n.fl==='pa'?0.12:hIn(n.p[0],n.p[2])?0.30:0.45;
      let inv=n.g-cover; if(n.baj&&key==='res') inv=Math.min(inv,HY-0.45);
      for(const m of c){const Lh=hLenH(m.p0,m.pts)||0.5, dz=isPA(m)&&!isPA(n)?0:sMin*Lh; inv=Math.min(inv,m.inv-dz);}
      n.inv=inv;};
    up(L[0]); return L;};
  const fin=(key)=>{const L=T[key], isPA=n=>n.fl==='pa';
    for(const n of L.slice(1)){const P=L.find(m=>m.id===n.par); n.Lh=hLenH(n.p0,n.pts); n.vert=isPA(n)&&!isPA(P); n.s=n.vert?null:(n.inv-P.inv)/Math.max(n.Lh,0.3);
      if(key==='res'){const tb=n.kind==='app'?null:(n.kind==='bs'||n.fl==='pa')&&!n.vert?HTAB.t43:HTAB.t45, col=hSlopeCol(n.s||0.02);
        n.D=n.kind==='app'?HUD[n.app][1]:Math.max(n.wc?110:n.kind==='bs'?50:0,(tb.find(r=>r[col]>=n.UD)||tb[tb.length-1])[0]); if(n.vert&&n.app!=='condensados') n.D=Math.max(110,(HTAB.t44.find(r=>r[1]>=n.UD)||[160])[0]);
        if(!n.vert&&n.kind!=='app'&&n.kind!=='bs'&&n.fl!=='pa') n.D=Math.max(n.D,110);}
      else {const f=HS.i/100, col=hSlopeCol(n.s||0.02); n.D=Math.max(110,(HTAB.t49.find(r=>r[col]>=n.A*f)||[200])[0]);}}
    for(const n of L.filter(m=>m.arq)){const out_=L.find(m=>m.id===n.par)||null, Do=n.id==='ag'?160:n.D||110, dm=(HTAB.t413.find(r=>r[0]>=Do)||[0,60,60]), dep=n.g-n.inv;
      n.arqDim=dep>1.0?[63,63]:[dm[1],dm[2]]; n.dep=dep; void out_;}
    return L;};
  drn('res'); drn('plu');
  const agR=T.res[0], agP=T.plu[0]; agR.inv=Math.min(agR.inv,agP.inv)-0.05; agP.inv=agR.inv; fin('res'); fin('plu');
  const Lac=Math.hypot(HCM.x-agR.p[0],HCM.z-agR.p[2]); out.san={ag:agR,Lac,sAc:(agR.inv-HS.col)/Lac,okAc:(agR.inv-HS.col)/Lac>=0.02,UD:agR.UD,A:agP.A};
  // canalones y bajantes de pluviales (tablas 4.7 y 4.8 corregidas por la intensidad pluviométrica)
  const f=HS.i/100; hClimaCalc(out); out.plu=T.plu.filter(n=>n.baj).map(n=>({baj:n.baj,src:n.src,A:n.area,Ae:n.area*f,can:(HTAB.t47.find(r=>r[1]>=n.area*f)||[250])[0],bp:Math.max(90,(HTAB.t48.find(r=>r[1]>=n.area*f)||[200])[0]),node:n}));
  return out;}

// ---------- cargas térmicas por la envolvente con las transmitancias de las calidades elegidas ----------
// Líneas de cerramiento: cara interior, cara exterior, tramo, orientación en ejes del modelo (O = SO, calle; E = NE; N = NO; S = SE) y factor b (medianera con edificio contiguo 0,5; cochera sin calefactar 0,6)
const ENV_L=[{o:'O',ax:'x',i:0.50,e:0,a:[5.6,8.6]},{o:'E',ax:'x',i:12.50,e:12.75,a:[0.3,5.11]},{o:'N',ax:'z',i:5.36,e:5.11,a:[12.5,20]},{o:'S',ax:'z',i:8.60,e:8.90,a:[0.5,19],b:0.5},{o:'N',ax:'z',i:0.30,e:0,a:[8.8,12.5],b:0.5},
 {o:'N',ax:'z',i:5.60,e:5.38,a:[0.5,8.8],b:0.6},{o:'O',ax:'x',i:8.80,e:8.57,a:[0.3,5.4],b:0.6}];
const ENV_ROOF=n=>['Cocina','Baño 2','Lavandería'].includes(n)?0.30:0.32*0.8;   // cuerpo trasero: cubierta propia; el resto, falso techo aislado bajo el altillo sin calefactar
const ENV_T={int:20,bath:24,ext:0,extV:38,intV:25,n:0.63,I:{N:400,S:300,E:120,O:500},fs:0.6};   // hipótesis: invierno 0 °C, verano 38 °C; ventilación 0,63 ren/h; radiación de tarde por orientación (W/m²)
function hEnv(list){const P=PHYS, o={A:0,V:0,UAf:0,UAw:0,UAr:0,UAs:0,Hv:0,Aw:0,Af:0,sol:{N:0,S:0,E:0,O:0}};
  for(const [fl,n] of list){const rr=(ROOM_AREAS[fl].find(r=>r[0]===n)||[0,[]])[1], h=(CAL_R.find(r=>r[0]===n)||[0,0,FT])[2];
    for(const [x0,x1,z0,z1] of rr){const a=(x1-x0)*(z1-z0); o.A+=a; o.V+=a*h; o.UAs+=a*0.50*0.5; o.UAr+=a*ENV_ROOF(n);
      for(const L of ENV_L){const c=fr(L.i,L.ax), lo0=L.ax==='x'?z0:x0, hi0=L.ax==='x'?z1:x1, e0=L.ax==='x'?x0:z0, e1=L.ax==='x'?x1:z1; if(Math.abs(e0-c)>0.12&&Math.abs(e1-c)>0.12) continue;
        const lo=Math.max(lo0,L.a[0]), hi=Math.min(hi0,L.a[1]); if(hi-lo<0.05) continue; let Aw=0;
        for(const w of MEAS.walls){if(w.x0==null||w.floor==='u'||w.floor==='f') continue; if(Math.abs((L.ax==='x'?(L.e>L.i?w.x1:w.x0):(L.e>L.i?w.z1:w.z0))-L.e)>0.03||((w.x1-w.x0)>(w.z1-w.z0))!==(L.ax==='z')) continue;
          for(const op of (w.ops||[])){const oa=Math.max(op.a,lo), ob=Math.min(op.b,hi), yb=Math.min(op.y1,h); if(ob>oa&&yb>op.y0) Aw+=(ob-oa)*(yb-op.y0);}}
        const Ag=(hi-lo)*h, b=L.b||1; o.UAf+=b*P.U*Math.max(0,Ag-Aw); o.UAw+=b*P.Uw*Aw; o.Aw+=Aw; o.Af+=Math.max(0,Ag-Aw); if(!L.b) o.sol[L.o]+=Aw;}
      if(n==='Lavandería') o.UAf+=3.56*h*P.U;}}
  o.Hv=0.34*ENV_T.n*o.V; return o;}
function hHeat(E,bath){const dT=(bath?ENV_T.bath:ENV_T.int)-ENV_T.ext; return (E.UAf+E.UAw+E.UAr+E.UAs+E.Hv)*dT*1.10;}
function hCool(E,occ=2,extra=0){const P=PHYS, sol=Object.entries(E.sol).reduce((s,[k,a])=>s+a*0.75*P.g*ENV_T.I[k]*ENV_T.fs,0), dT=ENV_T.extV-ENV_T.intV;
  return (E.UAf*(dT+5)+E.UAr*(dT+10)+E.UAw*dT+E.Hv*dT+sol+E.A*5+occ*75+extra)*1.10;}
function hFvPanels(){const P=[]; for(const [xa,xb] of FV_ROWS) for(let i=0;i<FV_N;i++){const z0=FV_Z0+i*(FVP.W+0.02); P.push({x0:xa,x1:xb,za:z0,zb:z0+FVP.W});} return P;}
const HIU=[   // unidades interiores del modelo
  {id:'UI1',x:8.45,z:8.595,y:HY+2.43,room:'Salón y comedor',t:'mural',kw:5.0,ou:0},{id:'UI2',x:11.08,z:3.405,y:HY+2.43,room:'Dormitorio',t:'mural',kw:2.5,ou:0}];
function hClimaCalc(out){
  const RM=[{n:'Salón y comedor',lab:'Salón, comedor y cocina',ev:[[['pb','Salón y comedor'],['pb','Cocina']],4,600]},{n:'Dormitorio',ev:[[['pb','Dormitorio']],2,0]}];
  for(const r of RM){const e=hEnv(r.ev[0]); r.A=e.A; r.f=1; r.Q=hCool(e,r.ev[1],r.ev[2]); r.u=HIU.filter(u=>u.room===r.n); r.P=r.u.reduce((s,u)=>s+u.kw*1000,0); r.ok=r.P>=r.Q;}
  const OU=[{id:'UE1',x:12.95,y:HY+FL1+1.08,z:7.55,i:0}], CAT=[4.1,5.0,5.3,6.8,7.1,8.0];
  for(const u of HIU){const o=OU[u.ou]; u.pts=[[o.x,o.y,o.z+0.42],[o.x,HYC+0.1,o.z+0.42],[u.x,HYC+0.1,o.z+0.42],[u.x,HYC+0.1,u.z],[u.x,u.y,u.z]]; u.L=hLen(u.pts[0],u.pts.slice(1)); u.dz=Math.abs(u.y-o.y); u.liq='1/4"'; u.gas=u.kw>3.5?'1/2"':'3/8"';}
  for(const o of OU){o.u=HIU.filter(u=>u.ou===o.i); o.sum=o.u.reduce((s,u)=>s+u.kw,0); o.kw=CAT.find(c=>c>=0.85*o.sum)||8.0; o.Lt=o.u.reduce((s,u)=>s+u.L,0); o.lim=o.kw>=6.8?{t:50,r:25}:{t:30,r:20}; o.ok=o.Lt<=o.lim.t&&o.u.every(u=>u.L<=o.lim.r&&u.dz<=15); o.Pe=o.kw/3.6;}
  out.cli={RM,OU,IU:HIU,Qt:RM.reduce((s,r)=>s+r.Q,0),Pt:OU.reduce((s,o)=>s+o.kw,0)*1000};
  // aerotermia aire-agua para calefacción y ACS
  const dem=out.acs.dem, Qd=dem*1.163*(60-12)/1000, SC=2.8, SH=3.8, hp=6.0, Vt=200, Qtank=Vt*1.163*(55-12)/1000, o=[12.99,HY+FL1+0.95,6.15];
  const pts=[o,[12.99,HYC,6.15],[18.09,HYC,6.15],[18.09,HYC,7.72],[18.09,HY+1.66,7.72]], apoyo=[[18.09,HY+1.0,7.72],[18.09,HY+0.8,7.45],[18.20,HY+0.8,7.17]];
  out.aer={dem,Qd,Qa:Qd*365,SC,SH,hp,Vt,Qtank,trec:Qtank/(hp*0.9),fr:1-1/SC,Ea:Qd*365/SC,pts,apoyo,L:hLen(pts[0],pts.slice(1)),ou:{x:o[0],y:o[1],z:o[2]}};
  // fotovoltaica coplanar en el faldón a C/ Cerrillo
  const P=hFvPanels(), n=P.length, kWp=n*FVP.Wp/1000, inv=3.0, tilt=Math.atan(HSL)*180/Math.PI, Voc=n*FVP.Voc, VocC=Voc*(1+FVP.beta/100*(-5-25)), Vmp=n*FVP.Vmp, INV={x:18.30,y:HY+1.95,z:8.50}, CG={x:CGMP.x,y:HY+1.61,z:CGMP.z};
  const yr=HY+hRoofX(2.85)+0.05, dc=[[2.85,yr,7.93],[2.85,HY+5.15,8.45],[12.60,HY+5.15,8.45],[12.90,HY+WY(8.45)+WT+0.06,8.45],[INV.x,HY+WY(8.45)+WT+0.06,8.45],[INV.x,INV.y+0.3,INV.z]], ac=[[INV.x,INV.y-0.3,INV.z],[INV.x,HYC,INV.z],[INV.x,HYC,8.0],[CG.x,HYC,8.0],[CG.x,HYC,CG.z],[CG.x,CG.y+0.4,CG.z]];
  const Ldc=hLen(dc[0],dc.slice(1)), Lac=hLen(ac[0],ac.slice(1)), Iac=inv*1000/230, du_dc=2*Ldc*FVP.Imp/(48*6*Vmp)*100, du_ac=2*Lac*Iac/(48*6*230)*100;
  const SHD=fvShade(); out.fv={sh:SHD,P,n,kWp,inv,tilt,az:234.5,Voc,VocC,Vmp,Imp:FVP.Imp,dc,ac,Ldc,Lac,Iac,du_dc,du_ac,y:HS.fvy,E:kWp*HS.fvy,INV,CG,built:(typeof BM!=='undefined'&&BM?BM.built:250),ok:VocC<=600&&Vmp>=90&&Vmp<=520&&du_ac<=1.5&&du_dc<=1.5};}
// ----- sombras sobre la fotovoltaica: trazado de rayos hacia el sol, con la propia cumbrera y, si se quiere, los vecinos simulados -----
const FV_OWN=[[6.55,6.70,0,HY+RR+0.12,0,PZ]];
function fvPts(){const P=[], a=Math.atan(HSL); for(const p of hFvPanels()){const pp=[]; for(const fx of [0.25,0.75]) for(const fz of [0.17,0.5,0.83]){const x=p.x0+(p.x1-p.x0)*fx, z=p.za+(p.zb-p.za)*fz; pp.push([x,HY+hRoofX(x)+0.10,z]);} P.push(pp);} return {P,n:[-Math.sin(a),Math.cos(a),0]};}
function rayBox(o,d,b){let t0=0.05,t1=1e9; for(let k=0;k<3;k++){const lo=b[k*2], hi=b[k*2+1], oo=[o[0],o[1],o[2]][k], dd=[d[0],d[1],d[2]][k];
    const bl=k===0?b[0]:k===1?b[2]:b[4], bh=k===0?b[1]:k===1?b[3]:b[5]; void lo; void hi;
    if(Math.abs(dd)<1e-9){if(oo<bl||oo>bh) return false; continue;} let ta=(bl-oo)/dd, tb=(bh-oo)/dd; if(ta>tb){const t=ta; ta=tb; tb=t;} t0=Math.max(t0,ta); t1=Math.min(t1,tb); if(t0>t1) return false;} return true;}
function sunDirModel(S){const th=SAT.th, c=Math.cos(S.el); return [-Math.sin(th)*c*Math.cos(S.az)+Math.cos(th)*c*Math.sin(S.az), Math.sin(S.el), -Math.cos(th)*c*Math.cos(S.az)-Math.sin(th)*c*Math.sin(S.az)];}
function fvShadeAt(N,h,nb){const S=sunAt(N,h); if(S.el<=0.01) return null; const d=sunDirModel(S), {P}=fvPts(), B=nb?FV_OWN.concat(NB_BOX):FV_OWN;
  return P.map(pp=>pp.filter(o=>B.some(b=>rayBox(o,d,b))).length/pp.length);}
let FVSH=null;
function fvShade(){if(FVSH) return FVSH; const {P,n}=fvPts(), BO=FV_OWN, BN=FV_OWN.concat(NB_BOX), M=Array.from({length:12},()=>({t:0,o:0,v:0})); let T=0,O=0,V=0;
  for(let N=4;N<=365;N+=7) for(let h=5;h<=22;h+=0.5){const S=sunAt(N,h); if(S.el<=0.02) continue; const d=sunDirModel(S), ci=Math.max(0,d[0]*n[0]+d[1]*n[1]+d[2]*n[2]), eld=S.el*180/Math.PI;
    const AM=1/(Math.sin(S.el)+0.50572*Math.pow(eld+6.07995,-1.6364)), DNI=1361*Math.pow(0.7,Math.pow(AM,0.678)), Gb=DNI*ci, Gd=0.12*DNI*(1+n[1])/2*Math.sin(S.el), mo=S.I.d.getUTCMonth();
    let fo=0,fv=0; if(Gb>0) for(const pp of P) for(const o of pp){if(BO.some(b=>rayBox(o,d,b))){fo++; fv++;} else if(NB_BOX.some(b=>rayBox(o,d,b))) fv++;}
    const np=P.length*P[0].length, tot=(Gb+Gd)*np; T+=tot; O+=Gb*fo; V+=Gb*fv; M[mo].t+=tot; M[mo].o+=Gb*fo; M[mo].v+=Gb*fv;}
  FVSH={own:O/T,nb:V/T,mon:M.map(m=>({own:m.t?m.o/m.t:0,nb:m.t?m.v/m.t:0}))}; return FVSH;}
function fvNowTxt(N,h){if(!$('nb')) return ''; const f=fvShadeAt(N,h,$('nb').checked); if(!f) return ''; const k=f.filter(x=>x>0).length, a=f.reduce((s,x)=>s+x,0)/f.length;
  return ` · Fotovoltaica: ${k?`${k} de ${f.length} módulos con sombra (${fmt(a*100,0)} % de la superficie)`:'sin sombras sobre los módulos'}`;}
function hJust(H){const W=H.worst, C=H.cal, S=H.san, K=H.cli, A=H.aer, F=H.fv;
  return [
   ['DB HS 4 · 2.1.3','Presión en los puntos de consumo: mínima 100 kPa en grifos comunes; máxima 500 kPa.',`Red de ${fmt(HS.pr,0)} kPa (supuesta, a confirmar con la compañía). Punto más desfavorable: ${W.lab.toLowerCase()} (${W.room.toLowerCase()}), ${fmt(W.P,0)} kPa.`,W.P>=100&&HS.pr<=500],
   ['DB HS 4 · 2.1.3','Caudales instantáneos mínimos por aparato (tabla 2.1).','Aplicados a cada aparato del modelo; simultaneidad según UNE 149201 para viviendas.',true],
   ['DB HS 4 · 3.2.1.2','Contador general en armario o arqueta, con llave de corte, filtro, grifo de prueba, válvula de retención y llave de salida; accesible desde la vía pública.',`Contador DN${H.cont.dn} (Q3 ${fmt(H.cont.q3,1)} m³/h) en el armario empotrado en la fachada, a la izquierda de la puerta de la cochera (${fmt((ARM.ag.z1-ARM.ag.z0)*100,0)} × ${fmt((ARM.ag.y1-ARM.ag.y0)*100,0)} cm).`,true],
   ['DB HS 4 · 4.2','Velocidades en tuberías termoplásticas y multicapa entre 0,5 y 3,5 m/s; diámetros mínimos (tablas 4.2 y 4.3).','Velocidad ≤ 2,0 m/s; 20 mm a cuartos húmedos, 26 mm en el distribuidor y el tubo de alimentación, 16 mm a aparatos (20 mm a la lavadora).',H.T.af.concat(H.T.acs).filter(n=>n.Qc>0).every(n=>n.v<=3.5)],
   ['DB HS 4 · 2.3','Red de retorno de ACS cuando la longitud de ida al punto más alejado sea ≥ 15 m.',H.acs.ret?`Ida de ${fmt(H.acs.Lfar,1)} m al punto más alejado (${H.acs.far.lab.toLowerCase()}, ${H.acs.far.room.toLowerCase()}): retorno en multicapa de 16 mm, ${fmt(H.acs.retL,1)} m, con bomba de ${fmt(H.acs.Hb,1)} kPa y ${fmt(H.acs.Qr*3600,0)} l/h.`:`Ida de ${fmt(H.acs.Lfar,1)} m < 15 m: no se exige retorno.`,true],
   ['DB HS 4 · 3.3','Separación entre AF y ACS ≥ 4 cm; ≥ 30 cm de conducciones eléctricas; llaves de corte en cada cuarto húmedo.','Tuberías paralelas a 15 cm; llave de corte a la entrada de cada baño, la cocina y la lavandería.',true],
   ['DB HE 4 · 4.1','Demanda de referencia de ACS a 60 °C.',`${fmt(H.acs.dem,0)} l/día (${fmt(H.acs.pers,1)} personas para 1 dormitorio, 28 l/persona·día); depósito de ${H.acs.dep} l.`,true],
   ['DB HE 4 · 3.1','Contribución renovable mínima del 60 % de la demanda de ACS.',`Bomba de calor con SCOP de ACS ${fmt(A.SC,1)} (hipótesis): 1 − 1/SCOP = ${fmt(A.fr*100,0)} % de ${fmt(A.Qa,0)} kWh/año.`,A.fr>=0.6],
   ['RD 487/2022','Prevención de la legionelosis: ACS a ≥ 60 °C en el depósito y ≥ 50 °C en el punto más alejado y en el retorno.','Consigna a 60 °C con ciclo antilegionela semanal a 70 °C por resistencia de apoyo; retorno aislado.',true],
   ['RITE IT 1.2.4.1','Generador dimensionado para la demanda, con regulación de temperatura.',`Demanda de ${fmt(C.Qtot/1000,2)} kW (envolvente: fachada ${fmt(PHYS.U,2)}, ventanas ${fmt(PHYS.Uw,2)} W/m²K; 0 °C exterior) frente a ${fmt(C.Ptot/1000,2)} kW en suelo radiante a ${UFH.V}/${UFH.R} °C y bomba de calor de ${fmt(A.hp,1)} kW.`,C.Ptot>=C.Qtot&&A.hp*1000>=C.Qtot],
   ['UNE-EN 1264','Temperatura superficial máxima del suelo: 29 °C en zonas de estancia y 33 °C en baños; longitud de cada circuito ≤ 120 m.',`${C.circ.length} circuitos de PE-Xa 16 × 2, el más largo de ${fmt(Math.max(...C.circ.map(c=>c.L)),0)} m; superficie a ${fmt(Math.max(...C.circ.filter(c=>c.tmax<30).map(c=>c.ts)),1)} °C como máximo en estancias y ${fmt(Math.max(...C.circ.filter(c=>c.tmax>30).map(c=>c.ts)),1)} °C en baños.`,C.circ.every(c=>c.ts<=c.tmax+0.05&&c.L<=120)],
   ['RITE IT 1.1.4.1','Suelo refrescante sin condensaciones: superficie por encima del punto de rocío.',`Impulsión a ${UFH.Vc} °C y superficie a ${fmt(Math.min(...C.circ.map(c=>c.tsc)),1)} °C: sin condensación con 25 °C y hasta el 65 % de humedad; la sonda sube la impulsión si se supera. Aporta ${fmt(C.Pc/1000,2)} kW; el resto de la punta y la deshumectación, los splits.`,Math.min(...C.circ.map(c=>c.tsc))>=18],
   ['RITE IT 1.2.4.2.1','Aislamiento de tuberías de ACS y calefacción por interior (D ≤ 35 mm): 25 mm de referencia.','Coquilla elastomérica equivalente en ACS, retorno y acometida al colector; bajo el suelo radiante, panel aislante de 30 mm (R ≈ 0,9 m²K/W).',true],
   ['RITE IT 1.3.4.2.4','Vaso de expansión y válvula de seguridad del circuito cerrado.',`Contenido de agua ${fmt(C.Vw,0)} l; vaso necesario ${fmt(C.Vn,1)} l frente a 12 l instalados.`,C.Vn<=12],
   ['RITE IT 1.2.4.1.2','Climatización ajustada a la demanda.',`Demanda frigorífica ${fmt(K.Qt/1000,2)} kW frente a ${fmt(HIU.reduce((s,u)=>s+u.kw,0),1)} kW en ${HIU.length} unidades interiores y un multisplit 2x1 de ${fmt(K.OU[0].kw,1)} kW.`,K.RM.every(r=>r.ok)],
   ['RD 552/2019 (RSIF)','Longitudes y desniveles de línea dentro de los límites del fabricante; prueba de estanqueidad y vacío.',`Líneas de cobre aisladas, R32: ${K.OU.map(o=>`${o.id} ${fmt(o.Lt,1)} m de ${o.lim.t} m`).join(' · ')}.`,K.OU.every(o=>o.ok)],
   ['DB HS 5 · 3.3.1','Red separativa en el edificio; unión de las dos redes con cierre hidráulico.',`Residuales (${S.UD} UD) y pluviales (${fmt(S.A,0)} m²) por colectores independientes hasta la unión en Y bajo la barbacoa, con sifón en línea en la de pluviales. Los sumideros del patio y de la cochera entran en la de residuales con su propio sifón.`,true],
   ['DB HS 5 · 3.3.1.4 y 3.3.1.5','En redes enterradas, arquetas a pie de bajante y en los encuentros y derivaciones, y pozo o arqueta general antes de la acometida.','Suprimidas por decisión de la propiedad: todas las conexiones son piezas en Y o en T de PVC, con tapón de registro. No se ajusta a la solución del documento básico; hay que justificar una alternativa.',false],
   ['DB HS 5 · 4.1','Diámetros de derivaciones y colectores según las unidades de desagüe; Ø110 mínimo con inodoro.','Botes sifónicos en los baños; colectores de PVC SN4 de Ø110 mínimo.',true],
   ['DB HS 5 · 3.3.1.5','Colectores enterrados con pendiente ≥ 2 %; registros cada 15 m como máximo.',`Pendientes de cálculo ≥ 2 %; ${hSanN()} uniones en Y con tapón de registro.`,H.T.res.concat(H.T.plu).every(n=>n.s==null||n.s>=0.0199||n.vert)],
   ['DB HS 5 · 3.3.3','Ventilación de la red de residuales.','Columna de ventilación de Ø75 en el baño 2 hasta la cubierta del cuerpo trasero.',true],
   ['DB HS 5 · 4.2','Canalones, bajantes y colectores de pluviales (tablas 4.7 a 4.9).',`i = ${fmt(HS.i,0)} mm/h (hipótesis, a contrastar en el apéndice B). Canalones de Ø${Math.max(...H.plu.map(p=>p.can))} y bajantes de Ø${Math.max(...H.plu.map(p=>p.bp))}.`,true],
   ['Acometida de saneamiento',`Pendiente ≥ 2 % hasta el colector municipal, bajo la barbacoa del patio (cota supuesta ${fmt(HS.col,2)} m).`,`Unión de las dos redes a ${fmt(S.ag.inv,2)} m; acometida de PVC Ø160 de ${fmt(S.Lac,1)} m, con un desnivel de ${fmt(S.ag.inv-HS.col,2)} m hasta el colector.`,S.okAc],
   ['ITC-BT-40 · RD 244/2019','Autoconsumo con excedentes: protecciones, caída de tensión ≤ 1,5 % y contador bidireccional.',`${F.n} módulos de ${FVP.Wp} Wp (${fmt(F.kWp,2)} kWp), inversor de ${fmt(F.inv,1)} kW en la lavandería; Voc ${fmt(F.VocC,0)} V a −5 °C; continua ΔU ${fmt(F.du_dc,2)} %, alterna ΔU ${fmt(F.du_ac,2)} %, ambas en 6 mm².`,F.ok]];}
// ---------- planos ----------
function hBase(fl,title,print){const x0=-4.6, x1=23.3, z0=-0.7, z1=9.4, sc=26, W=Math.round((x1-x0)*sc)+20, Hm=Math.round((z1-z0)*sc), H=Hm+30, X=x=>((x-x0)*sc+10).toFixed(1), Z=z=>((z-z0)*sc+20).toFixed(1);
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${print?W:'100%'}" ${print?`height="${H}"`:''} font-family="Helvetica,Arial,sans-serif" role="img" aria-label="${title}" style="display:block;background:#fff;${print?'':'border:1px solid #e4e0d8;border-radius:10px'}"><rect width="${W}" height="${H}" fill="#fff"/><text x="10" y="13" font-size="10" font-weight="700" fill="#1f2328">${title}</text>`;
  s+=`<rect x="${X(-4.6)}" y="${Z(z0)}" width="${(3.8*sc).toFixed(1)}" height="${Hm}" fill="#e2e0db"/><rect x="${X(-0.8)}" y="${Z(z0)}" width="${(0.8*sc).toFixed(1)}" height="${Hm}" fill="#eceae5"/><text x="${X(-2.6)}" y="${Z(4.4)}" font-size="8" fill="#69707a" text-anchor="middle" transform="rotate(-90 ${X(-2.6)} ${Z(4.4)})">C/ Cerrillo</text>`+svgHouse(X,Z,sc,'pb');
  s+=`<rect x="${X(0.02)}" y="${Z(ARM.z0)}" width="${(0.25*sc).toFixed(1)}" height="${((ARM.z1-ARM.z0)*sc).toFixed(1)}" fill="#fff" stroke="#69707a"/>`; return {s,X,Z,W,H,sc};}
// planta de fondo común a los planos de instalaciones: parcela, muros y rótulos de estancia
function svgHouse(X,Z,sc,fl){const pg=(p,f,st,w=1,d='')=>`<polygon points="${p.map(([x,z])=>X(x)+','+Z(z)).join(' ')}" fill="${f}" stroke="${st}" stroke-width="${w}"${d?` stroke-dasharray="${d}"`:''}/>`; let s=pg(PARCEL,fl==='pb'?'#f6f3ea':'#fff','#9aa0a6',1,'5 3');
  for(const [n,R] of ROOM_AREAS[fl]) if(n!=='Lavandería') for(const [a,b,c,d] of R) s+=`<rect x="${X(a)}" y="${Z(c)}" width="${((b-a)*sc).toFixed(1)}" height="${((d-c)*sc).toFixed(1)}" fill="#fbfaf7"/>`;
  if(fl==='pb') s+=pg(LAV,'#fbfaf7','none');
  for(const w of MEAS.walls){if(w.x0==null||(fl==='pa')!==(w.floor==='u')) continue; const al=(w.x1-w.x0)>=(w.z1-w.z0), ops=(w.ops||[]).filter(o=>o.y0<1.5||o.glass).sort((p,q)=>p.a-q.a); let c=al?w.x0:w.z0; const e=al?w.x1:w.z1, R=(a,b,f)=>{if(b-a>0.005) s+=al?`<rect x="${X(a)}" y="${Z(w.z0)}" width="${((b-a)*sc).toFixed(1)}" height="${((w.z1-w.z0)*sc).toFixed(1)}" fill="${f}"/>`:`<rect x="${X(w.x0)}" y="${Z(a)}" width="${((w.x1-w.x0)*sc).toFixed(1)}" height="${((b-a)*sc).toFixed(1)}" fill="${f}"/>`;};
    for(const o of ops){R(c,o.a,'#b9b5ac'); if(o.glass) R(o.a,o.b,'#dfeaf1'); c=o.b;} R(c,e,'#b9b5ac');}
  if(fl==='pb') for(const q of PRISMS) s+=pg(q.p,'#b9b5ac','none'); else s+=`<rect x="${X(7.67)}" y="${Z(1.32)}" width="${(0.9*sc).toFixed(1)}" height="${(3.03*sc).toFixed(1)}" fill="#eeeae3" stroke="#b8b2a6" stroke-dasharray="3 2"/><text x="${X(8.12)}" y="${Z(2.9)}" font-size="7" fill="#8a8f96" text-anchor="middle">Escalera</text>`;
  for(const [n,R] of ROOM_AREAS[fl]){const [a,b,c,d]=R.reduce((m,r)=>(r[1]-r[0])*(r[3]-r[2])>(m[1]-m[0])*(m[3]-m[2])?r:m,R[0]); s+=`<text x="${X((a+b)/2)}" y="${(+Z(d)-5).toFixed(1)}" font-size="7" fill="#8a8f96" text-anchor="middle">${n}</text>`;}
  if(fl==='pb') s+=`<text x="${X(16)}" y="${Z(2.9)}" font-size="7" fill="#8a8f96" text-anchor="middle">Patio</text>`; return s;}
const hPoly=(B,p0,pts,col,w=1.4,dash='')=>`<polyline points="${[p0,...pts].map(p=>`${B.X(p[0])},${B.Z(p[2])}`).join(' ')}" fill="none" stroke="${col}" stroke-width="${(w*1.4).toFixed(2)}" stroke-linejoin="round"${dash?` stroke-dasharray="${dash}"`:''}/>`;
function hPlan(H,which,fl,print=false){const ttl={agua:'Fontanería · agua fría, ACS y retorno',calgas:'Suelo radiante y refrescante con aerotermia',san:'Saneamiento · residuales y pluviales',clifv:'Climatización, aerotermia y fotovoltaica · planta baja y cubierta'}[which], B=hBase('pb',ttl,print), T=H.T; let s=B.s;
  const dot=(x,z,c,r=2.8)=>`<circle cx="${B.X(x)}" cy="${B.Z(z)}" r="${r}" fill="${c}" stroke="#fff" stroke-width="0.7"/>`, txt=(x,z,t,c='#1f2328',dx=4,dy=-3,fs=7,anc='start')=>`<text x="${(+B.X(x)+dx).toFixed(1)}" y="${(+B.Z(z)+dy).toFixed(1)}" font-size="${fs}" fill="${c}" font-weight="600" text-anchor="${anc}">${t}</text>`, bx2=(x0,z0,x1,z1,f,st)=>`<rect x="${B.X(x0)}" y="${B.Z(z0)}" width="${((x1-x0)*B.sc).toFixed(1)}" height="${((z1-z0)*B.sc).toFixed(1)}" fill="${f}" stroke="${st}" stroke-width="1.3"/>`;
  const tank=c=>`<circle cx="${B.X(18.20)}" cy="${B.Z(6.90)}" r="${(0.27*B.sc).toFixed(1)}" fill="#fff" stroke="${c}" stroke-width="1.6"/>`+txt(18.20,6.90,'ACS',c,0,2.5,6,'middle');
  if(which==='agua'){for(const [k,c] of [['af',HCOL.af],['acs',HCOL.acs]]) for(const n of T[k].slice(1)) s+=hPoly(B,n.p0,n.pts,c,n.kind==='app'?1.0:1.6,n.p[1]<0||n.p0[1]<0?'5 3':'');
    if(H.acs.ret) for(const id of H.acs.ids){const n=T.acs.find(m=>m.id===id), pp=[n.p0,...n.pts].map(p=>[p[0]+0.10,p[1],p[2]+0.10]); s+=hPoly(B,pp[0],pp.slice(1),HCOL.ret,1.0,'3 2');}
    for(const [k,c] of [['af',HCOL.af],['acs',HCOL.acs]]) for(const n of T[k].filter(m=>m.kind==='app'&&m.app&&HQ[m.app][k==='af'?0:1]>0)) s+=dot(n.p[0],n.p[2],c); s+=tank(HCOL.acs)+txt(-0.1,1.65,`Contador DN${H.cont.dn}`,HCOL.af,-3,-4,6.5,'end');}
  if(which==='calgas'){const C=H.cal, sx=p=>p.map(([x,z])=>[x,0,z]); for(const c of C.circ){const a=sx(c.pt[0]), b=sx(c.pt[1]); s+=hPoly(B,a[0],a.slice(1),'#d9482b',0.9)+hPoly(B,b[0],b.slice(1),'#2f6fc0',0.9);}
    s+=hPoly(B,C.feed[0],C.feed.slice(1),HCOL.aer,1.6); for(const c of C.circ){const x=(c.rect[0]+c.rect[1])/2, z=(c.rect[2]+c.rect[3])/2, w=c.id==='S6'||c.id==='S7'||c.id==='S8'?34:66; s+=`<rect x="${(+B.X(x)-w/2).toFixed(1)}" y="${(+B.Z(z)-10).toFixed(1)}" width="${w}" height="20" rx="3" fill="#fff" fill-opacity="0.92"/>`+txt(x,z,w>50?`${c.id} · ${fmt(c.P,0)} W`:c.id,'#8a2f1b',0,-1,7,'middle')+txt(x,z,w>50?`${fmt(c.L,0)} m · paso ${fmt(c.T*100,0)} cm`:fmt(c.P,0)+' W','#333',0,7,6,'middle');}
    s+=tank('#1f2328')+bx2(17.92,7.48,18.27,7.95,'#fff','#1f2328')+txt(18.35,7.75,'Hidrokit','#1f2328',0,2,6.4)+`<rect x="${(+B.X(C.CO.x)-4).toFixed(1)}" y="${(+B.Z(C.CO.z)-3).toFixed(1)}" width="8" height="6" fill="#fff" stroke="${HCOL.ci}" stroke-width="1.4"/>`+txt(C.CO.x,C.CO.z,'Colector',HCOL.ci,7,3,6.4);}
  if(which==='san'){for(const [k,c] of [['res',HCOL.res],['plu',HCOL.plu]]) for(const n of T[k].slice(1)) s+=hPoly(B,n.p0,n.pts,c,n.kind==='app'?0.9:1.9,k==='plu'?'6 2':'');
    for(const [k,c] of [['res',HCOL.res],['plu',HCOL.plu]]) for(const n of T[k].filter(m=>m.arq&&!(k==='plu'&&m.arq==='Y1'))){const cc=n.arq==='Y1'?'#1f2328':c, X=+B.X(n.p[0]), Y=+B.Z(n.p[2]); s+=(n.tp==='Sifón'?`<circle cx="${X}" cy="${Y}" r="5" fill="#fff" stroke="${cc}" stroke-width="1.6"/>`:n.tp==='Sumidero'?`<rect x="${X-4}" y="${Y-4}" width="8" height="8" fill="#fff" stroke="${cc}" stroke-width="1.4"/>`:`<circle cx="${X}" cy="${Y}" r="3.2" fill="${cc}"/>`)+txt(n.p[0],n.p[2],n.arq,cc,0,k==='plu'?-9:13,6.4,'middle');}
    for(const n of T.res.filter(m=>m.kind==='bs')) s+=`<circle cx="${B.X(n.p[0])}" cy="${B.Z(n.p[2])}" r="3.2" fill="#fff" stroke="${HCOL.res}" stroke-width="1.2"/>`; for(const n of T.res.filter(m=>m.kind==='app')) s+=dot(n.p[0],n.p[2],HCOL.res,2.1);
    for(const p of H.plu) s+=`<circle cx="${B.X(p.node.bp[0])}" cy="${B.Z(p.node.bp[1])}" r="4" fill="#fff" stroke="${HCOL.plu}" stroke-width="1.6"/>`+txt(p.node.bp[0],p.node.bp[1],p.baj,HCOL.plu,6,-4,6.8);
    const ag=H.san.ag; s+=hPoly(B,[HCM.x+0.4554*(HCM.z+0.7),0,-0.7],[[HCM.x-0.4554*(2.3-HCM.z),0,2.3]],'#1f2328',4.5)+hPoly(B,[ag.p[0],0,ag.p[2]],[[HCM.x,0,HCM.z]],'#1f2328',2.2)+txt(19.75,0.62,'Colector municipal bajo la barbacoa','#1f2328',0,0,6.6,'end')+txt(19.75,0.95,'Unión de las dos redes y acometida Ø160','#1f2328',0,0,6,'end');}
  if(which==='clifv'){const C=H.cli, A=H.aer, F=H.fv; for(const p of F.P) s+=`<rect x="${B.X(p.x0)}" y="${B.Z(p.za)}" width="${((p.x1-p.x0)*B.sc).toFixed(1)}" height="${((p.zb-p.za)*B.sc).toFixed(1)}" fill="#24324a" fill-opacity="0.75" stroke="#9aa3ad" stroke-width="0.6"/>`;
    s+=txt(4.15,1.5,`${F.n} × ${FVP.Wp} Wp en cubierta`,'#24324a',0,0,6.8)+txt(4.15,1.5,`(${fmt(F.kWp,2)} kWp)`,'#24324a',0,9,6.8)+hPoly(B,F.dc[0],F.dc.slice(1),HCOL.fv,1.2,'4 2')+hPoly(B,F.ac[0],F.ac.slice(1),HCOL.fv,1.4)+bx2(18.1,8.40,18.5,8.58,HCOL.fv,HCOL.fv)+txt(18.55,8.5,'Inversor',HCOL.fv,2,2,6.4);
    for(const u of C.IU) s+=hPoly(B,u.pts[0],u.pts.slice(1),HCOL.cli,1.4)+bx2(u.x-0.42,u.z-0.21,u.x+0.42,u.z,'#fff',HCOL.cli)+txt(u.x,u.z-0.21,`${u.id} ${fmt(u.kw,1)} kW`,HCOL.cli,0,-4,6.6,'middle');
    s+=hPoly(B,A.pts[0],A.pts.slice(1),HCOL.aer,1.5)+tank(HCOL.aer)+bx2(12.80,7.15,13.09,7.95,'#e9eae6',HCOL.cli)+txt(13.12,7.55,'UE1 (cubierta)',HCOL.cli,2,2,6.4)+bx2(12.80,5.60,13.18,6.70,'#e9eae6',HCOL.aer)+txt(13.2,6.45,'Bomba de calor (cubierta)',HCOL.aer,2,2,6.4)+bx2(17.92,7.48,18.27,7.95,'#fff',HCOL.aer);
    s+=`<circle cx="${B.X(15.83)}" cy="${B.Z(6.84)}" r="4" fill="#fff" stroke="${HCOL.humo}" stroke-width="1.6"/>`+txt(15.83,6.84,'Campana Ø125 a cubierta',HCOL.humo,-6,3,6.2,'end');
    {const p=VCO.hi; s+=bx2(p[0]-0.10,VCO.ze,p[0]+0.10,VCO.zi,'#fff',HCOL.humo)+txt(p[0],VCO.ze,'Rejillas: alta en muro y baja en puerta',HCOL.humo,0,-4,6.2,'middle');}
    s+=hPoly(B,[VB1.x0,0,VB1.z],[[VB1.x1+0.06,0,VB1.z]],HCOL.humo,2.6)+bx2(VB1.xe-0.17,VB1.z-0.11,VB1.xe+0.17,VB1.z+0.11,'#fff',HCOL.humo)+`<circle cx="${B.X(VB1.x0)}" cy="${B.Z(VB1.z)}" r="4" fill="#fff" stroke="${HCOL.humo}" stroke-width="1.6"/>`+txt(VB1.xe,VB1.z+0.11,'Extractor baño 1 · Ø125 al patio',HCOL.humo,0,9,6.2,'middle');}
  hPlan.w=B.W; hPlan.h=B.H; return s+'</svg>';}
HCOL.ufi='#d9482b'; HCOL.ufr='#2f6fc0';
const HLEG={agua:[['af','Agua fría'],['acs','Agua caliente sanitaria'],['ret','Retorno de ACS']],calgas:[['ufi','Suelo radiante · ida'],['ufr','Suelo radiante · retorno'],['aer','Acometida desde el hidrokit']],san:[['res','Residuales'],['plu','Pluviales']],clifv:[['cli','Líneas frigoríficas'],['humo','Ventilación: campana, baño 1 y rejillas de la cocina'],['aer','Aerotermia'],['fv','Fotovoltaica: continua (discontinua) y alterna']]};
function hLegend(which){return `<div class="elg">${HLEG[which].map(([k,t])=>`<span><i style="background:${HCOL[k]}"></i>${t}</span>`).join('')}<span style="color:var(--mut)">Trazo discontinuo: enterrado, retorno o pluviales · puntos: uniones en Y o en T · círculos: bajantes</span></div>`;}
// ---------- panel ----------
const hidEl=$('hid');
function hRender(){const H=hCalc(), ok=v=>v?'<span class="nchk ok">✓</span>':'<span class="nchk ko">✕</span>', esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])), C=H.cal;
  const inp=(k,v,w=60,st=1)=>`<input type="number" step="${st}" data-h="${k}" value="${v}" style="width:${w}px">`;
  const trW=k=>H.T[k].slice(1).filter(n=>n.kind!=='app'||n.Qc>0).map(n=>`<tr><td>${esc(n.lab)}</td><td class="n">${fmt(n.L,1)}</td><td class="n">${fmt(n.Qt,2)}</td><td class="n">${fmt(n.Qc,2)}</td><td class="n">${n.kind==='acom'?'PE ':''}${n.de}</td><td class="n">${fmt(n.v,2)}</td><td class="n">${fmt(n.dP,1)}</td></tr>`).join('');
  hidEl.innerHTML=`<div class="bhead"><div><h2>Fontanería, calefacción y saneamiento</h2></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn" id="hidPdf" style="border-color:#2f5f8a;color:#2f5f8a;font-weight:600">Exportar PDF</button><button class="btn" id="hidXlsx" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Hoja de cálculo (.xlsx)</button><button class="btn" id="hidClose">Cerrar</button></div></div>
  <p class="bsub">Predimensionado a partir de los aparatos, el suelo radiante y las unidades de clima del modelo: suministro de agua (CTE DB HS 4), suelo radiante y refrescante y ACS con una sola bomba de calor (RITE, UNE-EN 1264, DB HE 4), climatización (RD 552/2019), evacuación de aguas (DB HS 5) y fotovoltaica de autoconsumo (ITC-BT-40, RD 244/2019). El plano solo marca «AC», «AERT» y «CG»: el resto es una propuesta que debe confirmar el proyecto de instalaciones.</p>
  <div class="bsum"><div><span>Caudal simultáneo de agua</span><b>${fmt(H.Qc,2)} l/s</b><small style="display:block;font-size:11px;color:var(--mut)">${fmt(H.Qt,2)} l/s instalados · contador DN${H.cont.dn}</small></div>
   <div class="${H.worst.P<100?'tot':''}"><span>Presión en el punto más desfavorable</span><b>${fmt(H.worst.P,0)} kPa</b><small style="display:block;font-size:11px;color:var(--mut)">${esc(H.worst.lab.toLowerCase())} · ${esc(H.worst.room.toLowerCase())} · mín. 100 kPa</small></div>
   <div><span>Calefacción</span><b>${fmt(C.Ptot/1000,2)} kW</b><small style="display:block;font-size:11px;color:var(--mut)">${C.circ.length} circuitos de suelo radiante · demanda ${fmt(C.Qtot/1000,2)} kW · bomba de calor ${C.boiler} kW</small></div>
   <div><span>Climatización</span><b>${fmt(H.cli.Pt/1000,1)} kW</b><small style="display:block;font-size:11px;color:var(--mut)">${H.cli.OU.length} exterior 2x1 · ${H.cli.IU.length} interiores · demanda ${fmt(H.cli.Qt/1000,1)} kW</small></div>
   <div><span>Fotovoltaica</span><b>${fmt(H.fv.kWp,2)} kWp</b><small style="display:block;font-size:11px;color:var(--mut)">${H.fv.n} módulos coplanares · ${fmt(H.fv.E,0)} kWh/año</small></div>
   <div><span>Saneamiento</span><b>${H.san.UD} UD</b><small style="display:block;font-size:11px;color:var(--mut)">pluviales ${fmt(H.san.A,0)} m² · unión en Y a ${fmt(H.san.ag.inv,2)} m</small></div></div>
  <div class="fgrid" style="font-size:12.5px"><label>Presión de la red municipal ${inp('pr',HS.pr,64,10)} kPa (dato de la compañía)</label><label>Cargas de calefacción y refrigeración: calculadas por la envolvente con las calidades elegidas · fachada U = ${fmt(PHYS.U,2)}, ventanas U = ${fmt(PHYS.Uw,2)} (g = ${fmt(PHYS.g,2)}), cubierta U = ${fmt(PHYS.Ur,2)} W/m²K · invierno 0 °C, verano 38 °C (hipótesis)</label>
   <label>Producción fotovoltaica específica ${inp('fvy',HS.fvy,64,10)} kWh/kWp·año (estimación para 10° de inclinación y orientación suroeste)</label>
   <label>Intensidad pluviométrica ${inp('i',HS.i,52,5)} mm/h</label><label>Cota del colector municipal ${inp('col',HS.col,60,0.1)} m (respecto al acerado)</label></div>
  <h3 class="fh">Armario de contadores</h3>
  <div class="bminote">Hornacina de ${fmt((ARM.z1-ARM.z0)*100,0)} × ${fmt((ARM.y1-ARM.y0)*100,0)} cm empotrada en la fachada, a la izquierda de la puerta de la cochera:<ul><li><b>Agua</b> (abajo): contador DN${H.cont.dn}, llaves, filtro, grifo de prueba y válvula de retención.</li><li><b>Electricidad</b> (arriba): caja de protección y medida con fusibles y contador; la derivación individual sube por el interior de la fachada y llega por el techo de la cochera al cuadro del recibidor.</li></ul></div>
  <h3 class="fh">Agua fría y caliente</h3>${hLegend('agua')}<div style="margin-top:6px">${hPlan(H,'agua','pb')}</div>
  <details class="fdet"><summary>Tramos de agua fría (caudal simultáneo UNE 149201, multicapa con v ≤ 2 m/s)</summary><div class="btw"><table class="bt" style="min-width:620px"><thead><tr><th>Tramo</th><th class="n">L (m)</th><th class="n">Qt (l/s)</th><th class="n">Qc (l/s)</th><th class="n">Ø ext.</th><th class="n">v (m/s)</th><th class="n">ΔP (kPa)</th></tr></thead><tbody>${trW('af')}</tbody></table></div></details>
  <details class="fdet"><summary>Tramos de agua caliente sanitaria</summary><div class="btw"><table class="bt" style="min-width:620px"><thead><tr><th>Tramo</th><th class="n">L (m)</th><th class="n">Qt (l/s)</th><th class="n">Qc (l/s)</th><th class="n">Ø ext.</th><th class="n">v (m/s)</th><th class="n">ΔP (kPa)</th></tr></thead><tbody>${trW('acs')}</tbody></table></div></details>
  <details class="fdet"><summary>Presión residual en cada punto de consumo</summary><div class="btw"><table class="bt" style="min-width:560px"><thead><tr><th>Estancia</th><th>Aparato</th><th>Red</th><th class="n">Cota</th><th class="n">Pérdidas</th><th class="n">Presión</th><th></th></tr></thead><tbody>
   ${H.pts.map(p=>`<tr><td>${esc(p.room)}</td><td>${esc(p.lab)}</td><td>${p.k==='af'?'AF':'ACS'}</td><td class="n">${fmt(p.z,2)} m</td><td class="n">${fmt(p.loss,1)} kPa</td><td class="n">${fmt(p.P,0)} kPa</td><td>${ok(p.ok)}</td></tr>`).join('')}</tbody></table></div></details>
  <div class="bmeas">ACS: ${fmt(H.acs.pers,1)} personas · ${fmt(H.acs.dem,0)} l/día a 60 °C · depósito de ${H.acs.dep} l · punto más alejado a ${fmt(H.acs.Lfar,1)} m (${esc(H.acs.far.lab.toLowerCase())}, ${esc(H.acs.far.room.toLowerCase())})${H.acs.ret?` · <b>retorno obligatorio</b> (≥ 15 m): ${fmt(H.acs.retL,1)} m de multicapa 16 mm, ${fmt(H.acs.Qr*3600,0)} l/h, bomba de ${fmt(H.acs.Hb,1)} kPa`:''}</div>
  <h3 class="fh">Suelo radiante y refrescante</h3>${hLegend('calgas')}<div style="margin-top:6px">${hPlan(H,'calgas','pb')}</div>
  <div class="btw" style="margin-top:8px"><table class="bt" style="min-width:600px"><thead><tr><th>Estancia</th><th class="n">Superficie</th><th class="n">Demanda</th><th>Circuitos</th><th class="n">Potencia</th><th></th></tr></thead><tbody>
   ${C.rooms.map(r=>`<tr><td>${esc(r.n)}</td><td class="n">${fmt(r.A,1)} m²</td><td class="n">${fmt(r.Q,0)} W</td><td style="font-size:11.5px">${r.em.map(e=>e.id).join(' · ')}</td><td class="n">${fmt(r.P,0)} W</td><td>${ok(r.ok)}</td></tr>`).join('')}
   <tr class="otk"><td>Total</td><td></td><td class="n">${fmt(C.Qtot,0)} W</td><td></td><td class="n">${fmt(C.Ptot,0)} W</td><td></td></tr></tbody></table></div>
  <details class="fdet"><summary>Circuitos de suelo radiante (PE-Xa 16 × 2 desde el colector del distribuidor; invierno ${UFH.V}/${UFH.R} °C, verano ${UFH.Vc}/${UFH.Rc} °C)</summary><div class="btw"><table class="bt" style="min-width:560px"><thead><tr><th>Circuito</th><th>Zona</th><th class="n">Área</th><th class="n">Paso</th><th class="n">Calor</th><th class="n">Suelo</th><th class="n">Frío</th><th class="n">Caudal</th><th class="n">Longitud</th><th class="n">ΔP</th></tr></thead><tbody>
   ${C.circ.map(c=>`<tr><td>${c.id}</td><td>${esc(c.n)}</td><td class="n">${fmt(c.A,1)} m²</td><td class="n">${fmt(c.T*100,0)} cm</td><td class="n">${fmt(c.P,0)} W</td><td class="n">${fmt(c.ts,1)} °C</td><td class="n">${fmt(c.Pc,0)} W</td><td class="n">${fmt(c.m,0)} l/h</td><td class="n">${fmt(c.L,0)} m</td><td class="n">${fmt(c.dp,1)} kPa</td></tr>`).join('')}</tbody></table></div></details>
  <div class="bmeas">Bomba de calor de ${C.boiler} kW reversible con hidrokit en la lavandería → colector del distribuidor, por el falso techo: multicapa ${C.dm} mm, ${fmt(C.mt,0)} l/h, ${fmt(C.vm,2)} m/s · altura del circulador necesaria ${fmt(C.Hb,1)} kPa · contenido de agua ${fmt(C.Vw,0)} l · vaso de expansión necesario ${fmt(C.Vn,1)} l (instalado de 12 l) ${ok(C.Vn<=12)} · en verano el suelo refrescante aporta ${fmt(C.Pc/1000,2)} kW y los splits cubren el resto y la humedad · la lavandería, la cochera y el altillo no llevan suelo radiante</div>
  <h3 class="fh">Saneamiento</h3>${hLegend('san')}<div style="margin-top:6px">${hPlan(H,'san','pb')}</div>
  <details class="fdet" open><summary>Uniones en Y, cotas y colectores</summary><div class="btw"><table class="bt" style="min-width:640px"><thead><tr><th>Unión</th><th>Red</th><th class="n">Terreno</th><th class="n">Rasante</th><th class="n">Prof.</th><th class="n">Pieza</th><th class="n">Ø salida</th><th class="n">Pendiente</th></tr></thead><tbody>
   ${['res','plu'].flatMap(k=>H.T[k].filter(n=>n.arq&&!(k==='plu'&&n.arq==='Y1')).map(n=>`<tr><td><b>${n.arq}</b> · ${esc(n.lab)}</td><td>${k==='res'?'Residuales':'Pluviales'}</td><td class="n">${fmt(n.g,2)}</td><td class="n">${fmt(n.inv,2)}</td><td class="n">${fmt(n.dep,2)} m</td><td class="n">${n.tp}</td><td class="n">${n.arq==='Y1'?160:n.D}</td><td class="n">${n.arq==='Y1'?'al colector':(n.s||0)>0.2?'bajada a '+(H.T[k].find(m=>m.id===n.par).arq||''):fmt((n.s||0)*100,1)+' %'}</td></tr>`)).join('')}</tbody></table></div></details>
  <details class="fdet"><summary>Unidades de desagüe y diámetros de la red de residuales</summary><div class="btw"><table class="bt" style="min-width:560px"><thead><tr><th>Tramo</th><th>Estancia</th><th class="n">UD</th><th class="n">Ø</th><th class="n">Pendiente</th></tr></thead><tbody>
   ${H.T.res.slice(1).map(n=>`<tr><td>${esc(n.lab)}${n.arq?' ('+n.arq+')':''}</td><td>${esc(n.room||'')}</td><td class="n">${n.UD}</td><td class="n">${n.D}</td><td class="n">${n.vert?'bajante':n.kind==='app'?'ramal ≥ 2 %':fmt((n.s||0)*100,1)+' %'}</td></tr>`).join('')}</tbody></table></div></details>
  <div class="btw" style="margin-top:8px"><table class="bt" style="min-width:560px"><thead><tr><th>Bajante de pluviales</th><th>Superficie que recoge</th><th class="n">m²</th><th class="n">Canalón</th><th class="n">Bajante</th></tr></thead><tbody>
   ${H.plu.map(p=>`<tr><td><b>${p.baj}</b></td><td>${esc(p.src)}</td><td class="n">${fmt(p.A,1)}</td><td class="n">Ø${p.can}</td><td class="n">Ø${p.bp}</td></tr>`).join('')}</tbody></table></div>
  <h3 class="fh">Climatización, aerotermia y fotovoltaica</h3>${hLegend('clifv')}<div style="margin-top:6px">${hPlan(H,'clifv','pb')}</div>
  <div class="btw" style="margin-top:8px"><table class="bt" style="min-width:600px"><thead><tr><th>Estancia</th><th class="n">Superficie</th><th class="n">Demanda frigorífica</th><th>Unidades</th><th class="n">Potencia</th><th></th></tr></thead><tbody>
   ${H.cli.RM.map(r=>`<tr><td>${esc(r.lab||r.n)}</td><td class="n">${fmt(r.A,1)} m²</td><td class="n">${fmt(r.Q,0)} W${r.f>1?` <small>(× ${fmt(r.f,2)})</small>`:''}</td><td style="font-size:11.5px">${r.u.map(u=>`${u.id} ${u.t==='cassette'?'cassette de techo':'split mural'}`).join(' · ')}</td><td class="n">${fmt(r.P,0)} W</td><td>${ok(r.ok)}</td></tr>`).join('')}</tbody></table></div>
  <div class="btw" style="margin-top:8px"><table class="bt" style="min-width:600px"><thead><tr><th>Unidad exterior</th><th>Interiores</th><th class="n">Potencia</th><th class="n">Consumo</th><th class="n">Líneas</th><th></th></tr></thead><tbody>
   ${H.cli.OU.map(o=>`<tr><td><b>${o.id}</b> · multisplit 2x1 inverter</td><td style="font-size:11.5px">${o.u.map(u=>`${u.id} ${esc(u.room.toLowerCase())}: ${fmt(u.L,1)} m, ${u.liq}–${u.gas}`).join('<br>')}</td><td class="n">${fmt(o.kw,1)} kW</td><td class="n">${fmt(o.Pe,2)} kW</td><td class="n">${fmt(o.Lt,1)} / ${o.lim.t} m</td><td>${ok(o.ok)}</td></tr>`).join('')}</tbody></table></div>
  <div class="bmeas">Aerotermia: una sola bomba de calor aire-agua reversible de ${fmt(H.aer.hp,1)} kW para el suelo radiante, el suelo refrescante y el ACS (con prioridad al ACS), sobre la cubierta del cuerpo trasero, hidrokit y depósito de ${H.aer.Vt} l en la lavandería · demanda de ACS ${fmt(H.aer.Qd,2)} kWh/día · renovable ${fmt(H.aer.fr*100,0)} % con SCOP ${fmt(H.aer.SC,1)} ${ok(H.aer.fr>=0.6)} · recuperación del depósito ${fmt(H.aer.trec,1)} h.</div>
  <div class="bmeas">Fotovoltaica: ${H.fv.n} × ${FVP.Wp} Wp = <b>${fmt(H.fv.kWp,2)} kWp</b> coplanares, ${fmt(H.fv.tilt,1)}° y orientación suroeste · inversor monofásico de ${fmt(H.fv.inv,1)} kW en la lavandería · cadena con Voc ${fmt(H.fv.VocC,0)} V a −5 °C y Vmp ${fmt(H.fv.Vmp,0)} V · continua ${fmt(H.fv.Ldc,1)} m en 6 mm² (ΔU ${fmt(H.fv.du_dc,2)} %) · alterna ${fmt(H.fv.Lac,1)} m en 6 mm² (ΔU ${fmt(H.fv.du_ac,2)} %) · producción estimada sin sombras <b>${fmt(H.fv.E,0)} kWh/año</b> · autoconsumo con excedentes acogido a compensación (RD 244/2019) ${ok(H.fv.ok)}<br><small>El DB HE 5 solo obliga en edificios nuevos de más de 1.000 m² construidos; esta vivienda tiene ${fmt(H.fv.built,0)} m², así que la instalación es voluntaria.</small></div>
  ${(()=>{const S=H.fv.sh, MS=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'], nb=$('nb')&&$('nb').checked;
    return `<div class="fneed" style="background:#fbf5f8;border-color:#e7c3d4"><b>Sombras sobre la fotovoltaica</b> · rayos hacia el sol desde 6 puntos de cada módulo, cada media hora, un día de cada semana del año, con cielo despejado
     <div style="margin:4px 0">Pérdida por sombras de la propia vivienda (cumbrera): <b>${fmt(S.own*100,1)} %</b> · con los edificios vecinos simulados: <b>${fmt(S.nb*100,1)} %</b> (los vecinos añaden ${fmt((S.nb-S.own)*100,1)} puntos)</div>
     <div>Producción estimada: <b>${fmt(H.fv.E*(1-S.own),0)} kWh/año</b> sin vecinos · <b>${fmt(H.fv.E*(1-S.nb),0)} kWh/año</b> con vecinos${nb?' (activados en el modelo)':' (desactivados en el modelo)'}</div>
     <details class="fdet" style="margin-top:6px"><summary>Pérdida por meses</summary><div class="btw"><table class="bt"><thead><tr><th>Mes</th><th class="n">Propia vivienda</th><th class="n">Con vecinos</th></tr></thead><tbody>${S.mon.map((m,i)=>`<tr><td>${MS[i]}</td><td class="n">${fmt(m.own*100,1)} %</td><td class="n">${fmt(m.nb*100,1)} %</td></tr>`).join('')}</tbody></table></div></details>
     <div style="font-size:11.5px;color:var(--mut);margin-top:4px">Con los 8 módulos en una sola cadena, una sombra parcial reduce más la producción que su superficie; con optimizadores o microinversores la pérdida real se acerca a la calculada. En la caja «Sol en Cabeza del Buey» se indica cuántos módulos tienen sombra en el día y la hora elegidos.</div></div>`;})()}
  <h3 class="fh">Justificación normativa</h3>
  <div class="btw"><table class="bt" style="min-width:640px"><thead><tr><th>Norma</th><th>Exigencia</th><th>Solución de proyecto</th><th></th></tr></thead><tbody>${hJust(H).map(j=>`<tr><td style="white-space:nowrap"><b>${esc(j[0])}</b></td><td style="font-size:11.5px">${esc(j[1])}</td><td style="font-size:11.5px">${esc(j[2])}</td><td>${ok(j[3])}</td></tr>`).join('')}</tbody></table></div>
  <div class="bnote">Supuestos: presión de red, cota del colector municipal e intensidad pluviométrica a confirmar con la compañía y el Ayuntamiento; pérdidas fijas de 25 kPa en el contador, 10 kPa en filtro y llaves y 5 kPa en el depósito; 25 % de pérdidas localizadas en agua. La capa 3D de estas redes se activa en el panel lateral del modelo.</div>`;
  $('hidClose').onclick=()=>hTog(false); $('hidPdf').onclick=exportHidPdf; $('hidXlsx').onclick=exportHidXlsx;}
hidEl.addEventListener('change',e=>{const t=e.target; if(!t.dataset.h) return; HS[t.dataset.h]=+t.value||HDEF()[t.dataset.h]; hSave(); hidBuilt=''; hRender(); hidApply();});
const hTog=regSide('hid','hidBtn',hRender);
// ---------- exportación ----------
async function exportHidPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el PDF de fontanería, calefacción y saneamiento…');
  try{const jsPDF=await pdfLibs(), H=hCalc(), doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true}), ACC=[47,95,138];
    const foot=()=>{const W=doc.internal.pageSize.getWidth(); doc.setFontSize(7); doc.setTextColor(120); doc.text('Fontanería, calefacción y saneamiento · C/ Cerrillo 24 · Cabeza del Buey · predimensionado (CTE DB HS 4, HS 5, HE 4 · RITE)',12,doc.internal.pageSize.getHeight()-6); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,W-12,doc.internal.pageSize.getHeight()-6,{align:'right'}); doc.setTextColor(0);};
    const sec=t=>{doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(...ACC); doc.text(pdfSafe(t),12,14); doc.setTextColor(0); doc.setFont('helvetica','normal');};
    const tbl=(y,head,body,cs={})=>doc.autoTable({startY:y,head:[head.map(pdfSafe)],body:body.map(r=>r.map(c=>pdfSafe(c))),theme:'grid',styles:{font:'helvetica',fontSize:7.4,cellPadding:1.2,lineColor:[220,216,208],lineWidth:0.1,valign:'top'},headStyles:{fillColor:ACC,textColor:255,fontSize:7.8},columnStyles:cs,margin:{left:12,right:12,top:18,bottom:12},didDrawPage:foot});
    doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.text('Fontanería, calefacción y saneamiento',12,15); doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(80);
    doc.text(pdfSafe(`Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey · agua ${fmt(H.Qc,2)} l/s (contador DN${H.cont.dn}) · calefacción ${fmt(H.cal.Ptot/1000,2)} kW · saneamiento ${H.san.UD} UD y ${fmt(H.san.A,0)} m² de pluviales`),12,21); doc.setTextColor(0);
    tbl(27,['Concepto','Resultado'],[['Presión en el punto más desfavorable',`${fmt(H.worst.P,0)} kPa · ${H.worst.lab} (${H.worst.room}) · red ${fmt(HS.pr,0)} kPa`],['ACS',`${fmt(H.acs.pers,1)} personas · ${fmt(H.acs.dem,0)} l/día · depósito ${H.acs.dep} l · ida máx. ${fmt(H.acs.Lfar,1)} m${H.acs.ret?` · retorno ${fmt(H.acs.retL,1)} m, ${fmt(H.acs.Qr*3600,0)} l/h, bomba ${fmt(H.acs.Hb,1)} kPa`:''}`],
      ['Calefacción',`Demanda ${fmt(H.cal.Qtot,0)} W · suelo radiante ${fmt(H.cal.Ptot,0)} W (${H.cal.circ.length} circuitos, ${fmt(H.cal.A,1)} m² y ${fmt(H.cal.Lt,0)} m de tubo) · suelo refrescante ${fmt(H.cal.Pc,0)} W · bomba de calor ${H.cal.boiler} kW · circulador ${fmt(H.cal.Hb,1)} kPa · vaso ${fmt(H.cal.Vn,1)} l`],
      ['Saneamiento',`Residuales ${H.san.UD} UD · pluviales ${fmt(H.san.A,0)} m² con i = ${fmt(HS.i,0)} mm/h · unión en Y a ${fmt(H.san.ag.inv,2)} m · acometida al colector municipal bajo la barbacoa, a ${fmt(HS.col,2)} m`],
      ['Armario de contadores',`Empotrado en la fachada, a la izquierda de la puerta de la cochera: ${fmt((ARM.z1-ARM.z0)*100,0)} × ${fmt((ARM.y1-ARM.y0)*100,0)} cm, agua abajo y electricidad arriba`]],{0:{cellWidth:58,fontStyle:'bold'}});
    foot();
    for(const [w,fl,ttl] of [['agua','pb','Fontanería'],['calgas','pb','Calefacción'],['san','pb','Saneamiento · residuales y pluviales'],['clifv','pb','Climatización, aerotermia y fotovoltaica']]){doc.addPage(); sec(ttl);
      const sv=hPlan(H,w,fl,true), W2=hPlan.w, H2=hPlan.h, im=await eSvgPng(sv,W2,H2,2.5), maxW=fl==='pb'?250:150, maxH=170, k=Math.min(maxW/W2,maxH/H2); doc.addImage(im,'PNG',12,18,W2*k,H2*k);
      const it=HLEG[w];
      let lx=12+W2*k+5, ly=24; if(lx>265){lx=12; ly=18+H2*k+5;} doc.setFontSize(7.5); for(const [c,t] of it){const h=HCOL[c]; doc.setFillColor(parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)); doc.rect(lx,ly-2.4,3,3,'F'); doc.text(t,lx+4.5,ly); ly+=4.5;}
      foot();}
    doc.addPage(); sec('Agua fría · tramos');
    const trw=k=>H.T[k].slice(1).filter(n=>n.kind!=='app'||n.Qc>0).map(n=>[n.lab,fmt(n.L,1),fmt(n.Qt,2),fmt(n.Qc,2),(n.kind==='acom'?'PE ':'')+n.de,fmt(n.v,2),fmt(n.dP,1)]);
    tbl(18,['Tramo','L (m)','Qt (l/s)','Qc (l/s)','Ø ext. (mm)','v (m/s)','ΔP (kPa)'],trw('af'),{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'},6:{halign:'right'}});
    doc.addPage(); sec('Agua caliente sanitaria · tramos'); tbl(18,['Tramo','L (m)','Qt (l/s)','Qc (l/s)','Ø ext. (mm)','v (m/s)','ΔP (kPa)'],trw('acs'),{1:{halign:'right'},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'},6:{halign:'right'}});
    doc.addPage(); sec('Presión residual en los puntos de consumo'); tbl(18,['Estancia','Aparato','Red','Cota (m)','Pérdidas (kPa)','Presión (kPa)','Cumple'],H.pts.map(p=>[p.room,p.lab,p.k==='af'?'AF':'ACS',fmt(p.z,2),fmt(p.loss,1),fmt(p.P,0),p.ok?'Sí':'No']));
    doc.addPage(); sec('Suelo radiante · demanda y circuitos'); tbl(18,['Estancia','Superficie','Demanda (W)','Circuitos','Potencia (W)','Cumple'],H.cal.rooms.map(r=>[r.n,fmt(r.A,1)+' m²',fmt(r.Q,0),r.em.map(e=>e.id).join(' · '),fmt(r.P,0),r.ok?'Sí':'No']));
    tbl(doc.lastAutoTable.finalY+6,['Circuito','Zona','Área (m²)','Paso (cm)','Calor (W)','Suelo (°C)','Frío (W)','Caudal (l/h)','Longitud (m)','ΔP (kPa)'],H.cal.circ.map(c=>[c.id,c.n,fmt(c.A,1),fmt(c.T*100,0),fmt(c.P,0),fmt(c.ts,1),fmt(c.Pc,0),fmt(c.m,0),fmt(c.L,0),fmt(c.dp,1)]));
    doc.addPage(); sec('Saneamiento · uniones en Y y colectores'); tbl(18,['Unión','Red','Terreno (m)','Rasante (m)','Profundidad (m)','Pieza','Ø salida','Pendiente'],['res','plu'].flatMap(k=>H.T[k].filter(n=>n.arq&&!(k==='plu'&&n.arq==='Y1')).map(n=>[n.arq+' · '+n.lab,k==='res'?'Residuales':'Pluviales',fmt(n.g,2),fmt(n.inv,2),fmt(n.dep,2),n.tp,String(n.arq==='Y1'?160:n.D),n.arq==='Y1'?'al colector':fmt((n.s||0)*100,1)+' %'])));
    tbl(doc.lastAutoTable.finalY+6,['Tramo de residuales','Estancia','UD','Ø','Pendiente'],H.T.res.slice(1).map(n=>[n.lab+(n.arq?' ('+n.arq+')':''),n.room||'',String(n.UD),String(n.D),n.vert?'bajante':n.kind==='app'?'ramal >= 2 %':fmt((n.s||0)*100,1)+' %']));
    tbl(doc.lastAutoTable.finalY+6,['Bajante de pluviales','Superficie','m²','Canalón','Bajante'],H.plu.map(p=>[p.baj,p.src,fmt(p.A,1),'Ø'+p.can,'Ø'+p.bp]));
    doc.addPage(); sec('Climatización, aerotermia y fotovoltaica');
    tbl(18,['Estancia','Superficie','Demanda (W)','Unidades','Potencia (W)','Cumple'],H.cli.RM.map(r=>[r.lab||r.n,fmt(r.A,1)+' m²',fmt(r.Q,0),r.u.map(u=>u.id+' '+(u.t==='cassette'?'cassette':'split mural')).join(' · '),fmt(r.P,0),r.ok?'Sí':'No']));
    tbl(doc.lastAutoTable.finalY+6,['Unidad exterior','Interiores y líneas','Potencia','Consumo','Líneas (m)','Cumple'],H.cli.OU.map(o=>[o.id+' multisplit 2x1',o.u.map(u=>`${u.id} ${u.room}: ${fmt(u.L,1)} m, ${u.liq}-${u.gas}`).join('\n'),fmt(o.kw,1)+' kW',fmt(o.Pe,2)+' kW',fmt(o.Lt,1)+' / '+o.lim.t,o.ok?'Sí':'No']));
    tbl(doc.lastAutoTable.finalY+6,['Concepto','Resultado'],[['Aerotermia',`Bomba de calor de ${fmt(H.aer.hp,1)} kW para suelo radiante, suelo refrescante y ACS, depósito de ${H.aer.Vt} l · demanda de ACS ${fmt(H.aer.Qd,2)} kWh/día · renovable ${fmt(H.aer.fr*100,0)} % · recuperación ${fmt(H.aer.trec,1)} h`],
      ['Fotovoltaica',`${H.fv.n} x ${FVP.Wp} Wp = ${fmt(H.fv.kWp,2)} kWp coplanares (${fmt(H.fv.tilt,1)}°, suroeste) · inversor ${fmt(H.fv.inv,1)} kW · Voc ${fmt(H.fv.VocC,0)} V a -5 °C · Vmp ${fmt(H.fv.Vmp,0)} V · DC ${fmt(H.fv.Ldc,1)} m 6 mm² (${fmt(H.fv.du_dc,2)} %) · AC ${fmt(H.fv.Lac,1)} m 6 mm² (${fmt(H.fv.du_ac,2)} %) · ${fmt(H.fv.E,0)} kWh/año`],
      ['Sombras',`Pérdida anual por sombras: ${fmt(H.fv.sh.own*100,1)} % de la propia vivienda y ${fmt(H.fv.sh.nb*100,1)} % con los vecinos simulados · producción ${fmt(H.fv.E*(1-H.fv.sh.own),0)} / ${fmt(H.fv.E*(1-H.fv.sh.nb),0)} kWh/año`],
      ['DB HE 5',`No exigible: ${fmt(H.fv.built,0)} m² construidos (obligatorio solo por encima de 1.000 m²). Instalación voluntaria de autoconsumo con compensación (RD 244/2019).`]],{0:{cellWidth:40,fontStyle:'bold'}});
    doc.addPage(); sec('Justificación normativa'); tbl(18,['Norma','Exigencia','Solución de proyecto','Cumple'],hJust(H).map(j=>[j[0],j[1],j[2],j[3]?'Sí':'No']),{0:{cellWidth:34,fontStyle:'bold'},1:{cellWidth:95},2:{cellWidth:'auto'},3:{cellWidth:14}});
    let y=doc.lastAutoTable.finalY+5; if(y>193){doc.addPage(); y=18;} doc.setFontSize(7.5); doc.setTextColor(90); doc.text(doc.splitTextToSize(pdfSafe('Predimensionado elaborado a partir del modelo 3D. La presión de la red, la cota del colector municipal y la intensidad pluviométrica son supuestos a confirmar. Las instalaciones deben ejecutarlas empresas instaladoras habilitadas, con el proyecto o la memoria técnica y los certificados correspondientes (RITE).'),270),12,Math.min(y,195));
    pdfMsg(null); await saveFile(`${FN}_fontaneria_calefaccion_saneamiento_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
async function exportHidXlsx(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando la hoja de cálculo…');
  try{const X=await xlsxLib(), wb=X.utils.book_new(), H=hCalc(), add=(nm,A,cols)=>{const ws=X.utils.aoa_to_sheet(A); ws['!cols']=cols.map(w=>({wch:w})); X.utils.book_append_sheet(wb,ws,nm);};
    for(const [k,nm] of [['af','Agua fría'],['acs','ACS']]){const A=[[`${nm} · tramos`],[],['Tramo','L (m)','Qt (l/s)','Qc (l/s)','Ø ext. (mm)','Ø int. (mm)','v (m/s)','J (Pa/m)','ΔP (kPa)']]; for(const n of H.T[k].slice(1).filter(n=>n.kind!=='app'||n.Qc>0)) A.push([n.lab,xc(n.L,'0.00'),xc(n.Qt,'0.000'),xc(n.Qc,'0.000'),n.de,xc(n.di,'0.0'),xc(n.v,'0.00'),xc(n.J,'0'),xc(n.dP,'0.0')]); add(nm,A,[52,8,9,9,10,10,8,9,9]);}
    {const A=[['Presión residual'],[],['Estancia','Aparato','Red','Cota (m)','Pérdidas (kPa)','Presión (kPa)']]; for(const p of H.pts) A.push([p.room,p.lab,p.k==='af'?'AF':'ACS',xc(p.z,'0.00'),xc(p.loss,'0.0'),xc(p.P,'0')]); add('Presiones',A,[24,30,6,9,13,12]);}
    {const A=[['Calefacción'],[],['Circuito','Zona','Área (m²)','Potencia (W)','Caudal (l/h)','Ø (mm)','v (m/s)','Longitud (m)','ΔP (kPa)']]; for(const c of H.cal.circ) A.push([c.id,c.n,xc(c.A,'0.0'),xc(c.P,'0'),xc(c.m,'0'),c.de,xc(c.v,'0.00'),xc(c.L,'0.0'),xc(c.dp,'0.0')]);
      A.push([]); A.push(['Estancia','Superficie (m²)','Demanda (W)','Potencia (W)']); for(const r of H.cal.rooms) A.push([r.n,xc(r.A,'0.0'),xc(r.Q,'0'),xc(r.P,'0')]); add('Calefacción',A,[22,26,10,12,12,8,8,10,9]);}
    {const A=[['Saneamiento'],[],['Red','Tramo','Unión','UD / m²','Ø (mm)','Fondo (m)','Pendiente (%)']]; for(const k of ['res','plu']) for(const n of H.T[k].slice(1)) A.push([k==='res'?'Residuales':'Pluviales',n.lab,n.arq||n.baj||'',k==='res'?n.UD:xc(n.A,'0.0'),n.D,xc(n.inv,'0.00'),n.vert?'bajante':n.kind==='app'?'ramal >= 2 %':xc((n.s||0)*100,'0.0')]); add('Saneamiento',A,[12,56,8,9,8,10,12]);}
    {const A=[['Climatización'],[],['Unidad','Estancia','Tipo','Potencia (kW)','Unidad exterior','Línea (m)','Líquido','Gas']]; for(const u of H.cli.IU) A.push([u.id,u.room,u.t,u.kw,'UE'+(u.ou+1),xc(u.L,'0.0'),u.liq,u.gas]);
      A.push([]); A.push(['Unidad exterior','Potencia (kW)','Consumo (kW)','Líneas (m)','Límite (m)']); for(const o of H.cli.OU) A.push([o.id,o.kw,xc(o.Pe,'0.00'),xc(o.Lt,'0.0'),o.lim.t]);
      A.push([]); A.push(['Fotovoltaica']); A.push(['Módulos',H.fv.n]); A.push(['Potencia pico (kWp)',xc(H.fv.kWp,'0.00')]); A.push(['Inversor (kW)',H.fv.inv]); A.push(['Producción específica (kWh/kWp)',HS.fvy]); A.push(['Producción anual sin sombras (kWh)',xc(H.fv.E,'0')]); A.push(['Pérdida por sombras de la vivienda (%)',xc(H.fv.sh.own*100,'0.0')]); A.push(['Pérdida con vecinos simulados (%)',xc(H.fv.sh.nb*100,'0.0')]);
      A.push([]); A.push(['Aerotermia']); A.push(['Demanda (kWh/día)',xc(H.aer.Qd,'0.00')]); A.push(['Fracción renovable (%)',xc(H.aer.fr*100,'0')]); add('Clima y FV',A,[16,26,10,13,15,10,8,8]);}
    add('Justificación',[['Justificación normativa'],[],['Norma','Exigencia','Solución de proyecto','Cumple'],...hJust(H).map(j=>[j[0],j[1],j[2],j[3]?'Sí':'No'])],[24,70,80,8]);
    const out=X.write(wb,{bookType:'xlsx',type:'array'}); pdfMsg(null);
    await saveFile(`${FN}_fontaneria_calefaccion_saneamiento_${xStamp()}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'.xlsx');}
  catch(e){alertBox('No se pudo crear la hoja de cálculo: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ---------- capa 3D de las redes ----------
const hidG=new THREE.Group(); hidG.name='fontanería, calefacción y saneamiento'; hidG.visible=false; root.add(hidG);
let hidBuilt='';
function hidBuild(){const sel=$('hyn')?$('hyn').value:'', key=JSON.stringify([sel,HS]); if(key===hidBuilt) return; hidBuilt=key;
  disposeKids(hidG);
  const H=hCalc(), T=H.T, mats={}, M=c=>mats[c]||(mats[c]={l:new THREE.LineBasicMaterial({color:c,depthTest:false,transparent:true,opacity:0.95}),d:new THREE.LineDashedMaterial({color:c,depthTest:false,dashSize:0.15,gapSize:0.08,transparent:true,opacity:0.95}),m:new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:0.95})});
  const show=k=>!sel||sel===k, gS=new THREE.SphereGeometry(0.055,10,8), gB=new THREE.BoxGeometry(1,1,1);
  const line=(pts,c,fl,dash=false,r=0.016)=>fatLine(hidG,pts,M(c).m,c===HCOL.res||c===HCOL.plu||c==='#1f2328'?0.026:r,dash,fl);
  const ball=(p,c,fl)=>{const m=new THREE.Mesh(gS,M(c).m); m.position.set(p[0],p[1],p[2]); m.renderOrder=999; m.userData.fl=fl; hidG.add(m);};
  const box=(p,s,c,fl)=>{const m=new THREE.Mesh(gB,M(c).m); m.scale.set(...s); m.position.set(p[0],p[1],p[2]); m.renderOrder=999; m.userData.fl=fl; hidG.add(m);};
  const flOf=n=>n.fl==='pa'||n.kind==='col'&&n.p[1]>HFA-0.2?'pa':'pb';
  for(const [k,c] of [['af',HCOL.af],['acs',HCOL.acs]]) if(show(k)) for(const n of T[k].slice(1)){line([n.p0,...n.pts],c,flOf(n)); if(n.kind==='app'&&n.app) ball(n.p,c,flOf(n));}
  if(show('ret')&&H.acs.ret) for(const id of H.acs.ids){const n=T.acs.find(m=>m.id===id); line([n.p0,...n.pts].map(p=>[p[0]+0.1,p[1]+0.05,p[2]+0.1]),HCOL.ret,flOf(n),true);}
  if(show('cal')){const C=H.cal; line(C.feed,HCOL.ci,'pb'); line(C.feed.map(p=>[p[0]+0.08,p[1]+0.06,p[2]+0.08]),HCOL.cr,'pb'); box([C.CO.x,C.CO.y,C.CO.z],[0.08,0.5,0.6],HCOL.ci,'pb');}
  for(const [k,c] of [['res',HCOL.res],['plu',HCOL.plu]]) if(show(k)){const L=T[k];
    for(const n of L.slice(1)){const P=L.find(m=>m.id===n.par), seq=[...n.pts].reverse().concat([n.p0]), tot=hLenH(seq[0],seq.slice(1))||1; let acc=0;   // del nudo hijo al padre, con la pendiente real
      const q=seq.map((p,i)=>{if(i) acc+=Math.hypot(p[0]-seq[i-1][0],p[2]-seq[i-1][2]); return [p[0],n.vert?n.inv:n.inv+(P.inv-n.inv)*acc/tot,p[2]];}); line(q,c,n.fl==='pa'?'pa':'pb');
      if(n.kind==='app') line([[n.p[0],n.p[1]+0.05,n.p[2]],[n.p[0],n.inv,n.p[2]]],c,n.fl==='pa'?'pa':'pb');}
    for(const n of L.filter(m=>m.arq)) box([n.p[0],n.inv+0.06,n.p[2]],[0.19,0.17,0.19],c,'pb');
    if(k==='res'){line([[16.35,HY-0.3,7.30],[16.35,HFA+0.9,7.30]],c,'pb',true);
      const ag=H.san.ag; line([[ag.p[0],ag.inv,ag.p[2]],[HCM.x,HS.col+0.12,HCM.z]],'#1f2328','pb'); line([[HCM.x+0.4554*(HCM.z+0.7),HS.col,-0.7],[HCM.x-0.4554*(2.3-HCM.z),HS.col,2.3]],'#1f2328','pb',false,0.15);}
    else for(const p of H.plu){const b=p.node.bp; line([[b[0],p.node.top,b[1]],[b[0],p.node.g-0.3,b[1]],[p.node.p[0],p.node.inv,p.node.p[2]]],c,'pb');}}
  if(show('cli')){line([[15.64,HY+2.2,6.84],[15.64,HFA+0.8,6.84]],HCOL.humo,'pb',false,0.05); line([[VB1.x0,HY+FT,VB1.z],[VB1.x0,HY+VB1.y,VB1.z],[VB1.x1,HY+VB1.y,VB1.z]],HCOL.humo,'pb',false,0.068);}
  if(show('cli')) for(const u of H.cli.IU){line(u.pts,HCOL.cli,u.fl==='pa'?'pa':'pb'); ball(u.pts[u.pts.length-1],HCOL.cli,u.fl==='pa'?'pa':'pb');}
  if(show('aer')){line(H.aer.pts,HCOL.aer,'pb'); line(H.aer.apoyo,HCOL.aer,'pb',true);}
  if(show('fv')){line(H.fv.dc,HCOL.fv,'pb',true); line(H.fv.ac,HCOL.fv,'pb'); box([H.fv.INV.x-0.06,H.fv.INV.y,H.fv.INV.z],[0.12,0.5,0.4],HCOL.fv,'pb');}
  // contadores en el armario de fachada
  box([0.12,(ARM.ag.y0+ARM.ag.y1)/2,(ARM.ag.z0+ARM.ag.z1)/2],[0.2,0.4,0.45],HCOL.af,'pb');}
function hidApply(){if(!HID_READY||!$('hy')) return; const on=$('hy').checked; ufhApply(); $('hyOpts').hidden=!on; hidG.visible=on; if(!on) return; hidBuild();
  const upOn=$('up').checked; hidG.children.forEach(o=>{o.visible=o.userData.fl==='pa'?(tab==='pb'||upOn):true;});}   // en la vista de planta baja se ven todas las redes
{const sel=$('hyn'); sel.innerHTML='<option value="">Todas las redes</option>'+HNET.map(([k,t])=>`<option value="${k}">${t}</option>`).join('');
 $('hy').onchange=hidApply; sel.onchange=hidApply;}
var HID_READY=true;

// ===================== Financiación: calendario de pagos, ingresos y necesidad de financiación =====================
const finEl=$('fin'), FKEY='rc24-financiacion';
const FANCH={enc:'Encargo del proyecto',sol:'Solicitud de licencia',lic:'Concesión de licencia',ini:'Inicio de obra',fin:'Fin de obra'};
const FDEF=()=>({start:(()=>{const d=new Date(); d.setMonth(d.getMonth()+1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');})(),
  rec:[{n:'Ahorro mensual',v:0,d:'2027-01',h:''}],   // ingresos recurrentes de la familia: importe al mes, desde y hasta (año-mes); mo = meses del año en que se cobra (vacío = todos)
  grec:[],   // gastos recurrentes en meses concretos de cada año: importe cada vez, meses (1-12), desde y hasta
  rem:0,   // remanente deseado en caja al fin de obra
  a:2,b:6,c:2,D:12,lag:0,scope:'full',src:'bud',ofId:'',obra:200000,ant:10,curve:'s',hon:15000,
  fin:{puente:{on:true,tipo:6,com:1},auto:{on:false,imp:150000,tipo:3.5,com:0.5,anos:25,car:0}},
  gastos:[
    {n:'Honorarios de proyecto · inicio del proyecto',p:50,k:'ini',o:-8},
    {n:'Honorarios de proyecto · inicio de obra',p:25,k:'ini',o:0},
    {n:'Honorarios de proyecto · fin de obra',p:25,k:'fin',o:0},
    {n:'ICIO y tasa de la licencia urbanística (a comprobar en el Ayuntamiento)',v:6000,k:'lic',o:0},
    {n:'Escritura de obra nueva',v:1500,k:'fin',o:0},
    {n:'Registro de la propiedad de la obra nueva',v:700,k:'fin',o:0},
    {n:'Contrato de electricidad',v:300,k:'fin',o:1},
    {n:'Contrato de agua',v:250,k:'fin',o:1}],
  ingresos:[
    {n:'Fondos propios (saldo disponible al inicio)',v:0,k:'enc',o:0}]});
let FS=FDEF(); try{const s=JSON.parse(localStorage.getItem(FKEY)||'null'); if(s&&s.gastos&&s.ingresos) FS={...FDEF(),...s};}catch(e){}
if(FS.useBud===false&&!FS.src) FS.src='man'; {const d=FDEF().fin; FS.fin={puente:{...d.puente,...((FS.fin||{}).puente||{})},auto:{...d.auto,...((FS.fin||{}).auto||{})}};}
FS.ingresos=FS.ingresos.filter(g=>g.n!=='Financiación externa · 1.ª entrega');   // la financiación externa se calcula solo en su apartado (crédito puente o préstamo autopromotor)   // nombre corregido también en los datos ya guardados
const fSave=()=>{try{localStorage.setItem(FKEY,JSON.stringify(FS));}catch(e){}};
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
function fIdx(ym){const [y,mo]=String(ym).split('-').map(Number), [y0,m0]=(FS.start||'2027-01').split('-').map(Number); return (y-y0)*12+((mo||1)-(m0||1));}   // año-mes → mes del estudio (0 = encargo)
function fMon(m){const [,m0]=(FS.start||'2027-01').split('-').map(Number); return (((m0||1)-1+m)%12+12)%12+1;}   // mes del año (1-12) del mes m del estudio
const fMoTxt=mo=>mo.length===12?'todos los meses':mo.map(k=>MES[k-1]).join(', ');
function fDate(m){const [y,mo]=(FS.start||'2027-01').split('-').map(Number), d=new Date(y,(mo||1)-1+m,1); return MES[d.getMonth()]+' '+d.getFullYear();}
const sCurve=t=>t*t*(3-2*t);
// hitos habituales de una vivienda unifamiliar según el porcentaje de obra ejecutada acumulado
const OBRA_HITOS=[[6,'Movimiento de tierras y replanteo terminados','Implantación y movimiento de tierras'],[14,'Cimentación terminada','Cimentación en curso'],[25,'Estructura de planta baja terminada','Estructura en curso'],
 [36,'Estructura y cubierta terminadas','Cubierta en curso'],[49,'Edificio cerrado: fachadas y carpintería exterior','Cerramientos en curso'],[61,'Tabiquería e instalaciones empotradas','Tabiquería e instalaciones en curso'],
 [73,'Revestimientos y falsos techos terminados','Revestimientos en curso'],[83,'Solados y alicatados terminados','Solados en curso'],[92,'Carpintería interior y sanitarios colocados','Carpintería interior en curso'],
 [97,'Instalaciones terminadas y pintura','Pintura y remates en curso'],[100,'Obra terminada: urbanización, remates y limpieza','Remates finales en curso']];   // curva en S habitual de certificación de obra: arranque lento, ritmo máximo a mitad de obra y remates al final
// coste de la obra con IVA según la fuente elegida: presupuesto del modelo, oferta de constructora o importe manual
function fObra(){const budTot=bCalc(BMODES[FS.scope]?FS.scope:'full').tot;
  if(FS.src==='man') return {src:'man',budTot,T:Math.max(0,+FS.obra||0),of:null};
  if((FS.scope||'full')==='full'&&typeof licCombo==='function'){const K=licCombo(); return {src:'of',budTot,T:K.tot,of:K};}
  return {src:'bud',budTot,T:budTot,of:null};}
const sInv=p=>{if(FS.curve==='lin') return p; let lo=0,hi=1; for(let k=0;k<40;k++){const m=(lo+hi)/2; if(sCurve(m)<p) lo=m; else hi=m;} return (lo+hi)/2;};
// recorre los movimientos mes a mes y calcula acumulados, saldo y meses en déficit
function fFlow(ev,A,ohit){ev.sort((p,q)=>p.m-q.m||(p.t===q.t?0:p.t==='i'?-1:1));
  const m0=Math.min(0,...ev.map(e=>e.m)), m1=Math.max(A.fin+1,...ev.map(e=>e.m)), rows=[]; let G=0,I=0;
  for(let m=m0;m<=m1;m++){const e=ev.filter(x=>x.m===m), g=e.filter(x=>x.t==='g').reduce((s,x)=>s+x.v,0), i=e.filter(x=>x.t==='i').reduce((s,x)=>s+x.v,0); G+=g; I+=i;
    rows.push({m,g,i,G,I,S:I-G,hit:Object.entries(A).filter(([,v])=>v===m).map(([k])=>FANCH[k]).concat(ohit[m]?[ohit[m]]:[])});}
  const neg=rows.filter(r=>r.S<-0.5), min=rows.reduce((p,r)=>r.S<p.S?r:p,rows[0]);
  return {ev,rows,G,I,neg,min,first:neg[0],last:neg[neg.length-1],endS:I-G,m0,m1};}
// crédito puente: dispone lo que falta cada mes, paga intereses mensuales sobre lo dispuesto y devuelve en cuanto hay caja
function fPuente(ev,m0,m1,rp,fee){const net={}; for(const e of ev) net[e.m]=(net[e.m]||0)+(e.t==='i'?e.v:-e.v);
  let cash=0,cb=0,lim=0,int=0,feePaid=false,lastRep=null; const out=[];
  for(let m=m0;m<=m1;m++){const it=cb*rp; if(it>0.005){out.push({m,n:'Crédito puente · intereses del mes',v:it,t:'g',grp:'Crédito puente: intereses',fin:true}); int+=it;}
    cash+=(net[m]||0)-it;
    if(cash<-0.005){if(!feePaid&&fee>0){out.push({m,n:'Crédito puente · comisión de apertura',v:fee,t:'g',grp:'Crédito puente: comisión de apertura',fin:true}); cash-=fee; feePaid=true;}
      const d=-cash; cb+=d; lim=Math.max(lim,cb); cash=0; out.push({m,n:'Crédito puente · disposición',v:d,t:'i',grp:'Crédito puente: disposiciones',fin:true});}
    else if(cb>0.005&&cash>0.005){const r=Math.min(cb,cash); cb-=r; cash-=r; lastRep=m; out.push({m,n:'Crédito puente · devolución',v:r,t:'g',grp:'Crédito puente: devoluciones',fin:true});}}
  return {ev:out,lim,int,fee:feePaid?fee:0,pend:cb,used:lim>0.5,lastRep};}
function fCalc(){
  const O=fObra(), a=Math.max(0,FS.a|0), b=Math.max(0,FS.b|0), c=Math.max(0,FS.c|0), D=Math.max(1,(O.of&&+O.of.D>0)?(+O.of.D|0):(FS.D|0)), lag=Math.max(0,FS.lag|0);
  const A={enc:0,sol:a,lic:a+b,ini:a+b+c,fin:a+b+c+D-1};
  const T=O.T, impP=Math.max(0,+bPct.imp||0), Timp=T*impP/100, ev=[];
  const ant=T*Math.min(100,Math.max(0,+FS.ant||0))/100, rest=T-ant;
  if(ant>0) ev.push({m:A.ini,n:`Obra · anticipo del ${fmt(+FS.ant,0)} % a la firma del contrato`,v:ant,t:'g',obra:true});
  const ohit={}, cumF=t=>FS.curve==='lin'?t:sCurve(t), cert=[];
  for(let i=1;i<=D;i++){const fr=cumF(i/D)-cumF((i-1)/D), c1=cumF(i/D)*100, c0=cumF((i-1)/D)*100, nw=OBRA_HITOS.filter(h=>h[0]>c0+1e-9&&h[0]<=c1+1e-9), nx=OBRA_HITOS.find(h=>h[0]>c1+1e-9);
    const lab=nw.length?nw.map(h=>h[1]).join(' · '):(nx?nx[2]:'Remates finales'), m=A.ini+i-1+lag; ohit[A.ini+i-1]=`Obra ${fmt(c1,0)} % · ${lab}`; cert.push({m,fr});
    ev.push({m,n:`Obra · certificación n.º ${i} (${fmt(fr*100,1)} % del resto) · ${lab}`,v:rest*fr,t:'g',obra:true});
    if(Timp>0) ev.push({m,n:`Imprevistos de obra · mes ${i}`,v:Timp*fr,t:'g',grp:`Imprevistos de obra (reserva del ${fmt(impP,0)} %)`,imp:true});}
  for(const g of FS.gastos){const v=g.p!=null?(+FS.hon||0)*(+g.p||0)/100:(+g.v||0); if(v) ev.push({m:A[g.k]+(g.o|0),n:g.n,v,t:'g',hon:g.p!=null});}
  const PFK=pfLink(); PFC=PFK;
  for(const g of FS.ingresos){let v=+g.v||0, n=g.n; if(PFK&&PFK.saldo!=null&&/^Fondos propios/i.test(g.n)){v=PFK.saldo; n=g.n+' · saldo del presupuesto familiar';} const mm=(PFK&&PFK.saldo!=null&&/^Fondos propios/i.test(g.n))?PFK.m0:A[g.k]+(g.o|0); if(v>0) ev.push({m:mm,n,v,t:'i'}); else if(v<0) ev.push({m:mm,n,v:-v,t:'g'});}
  // ingresos recurrentes (ahorro mensual de la familia): cada mes desde su fecha hasta la indicada o hasta el final del periodo
  {const mH=Math.max(A.fin+1,...ev.map(e=>e.m));
   (FS.rec||[]).forEach((r,j)=>{const v=+r.v||0; if(!v||!r.d) return; const ms=fIdx(r.d), me=r.h?Math.min(fIdx(r.h),mH):mH, mo=r.mo&&r.mo.length?r.mo:null;
    for(let m=ms;m<=me;m++){if(mo&&!mo.includes(fMon(m))) continue; if(PFC&&PFC.has(m)) continue; ev.push({m,n:`${r.n} · ${fDate(m)}`,v,t:'i',grp:`${r.n} (${eur(v)} ${mo?'en '+fMoTxt(mo):'al mes'})`,rec:true,rid:'r'+j});}});
   // gastos recurrentes en meses concretos de cada año (seguros, IBI, cuotas anuales…)
   (FS.grec||[]).forEach((g,j)=>{const v=+g.v||0, mo=g.mo||[]; if(!v||!g.d||!mo.length) return; const ms=fIdx(g.d), me=g.h?Math.min(fIdx(g.h),mH):mH;
    for(let m=ms;m<=me;m++){if(!mo.includes(fMon(m))) continue; if(PFC&&PFC.has(m)) continue; ev.push({m,n:`${g.n} · ${fDate(m)}`,v,t:'g',grp:`${g.n} (${eur(v)} en ${fMoTxt(mo)})`,recg:true,rid:'g'+j});}});
   if(PFK) for(const e of pfEvents(PFK,mH)) ev.push(e);}
  // préstamo autopromotor: el banco desembolsa por certificaciones; carencia de capital hasta el inicio de la amortización
  const AU=(FS.fin&&FS.fin.auto)||{}; let auto=null;
  if(AU.on&&+AU.imp>0){const L=+AU.imp, r=(+AU.tipo||0)/1200, n=Math.max(1,Math.round((+AU.anos||25)*12)), am0=A.fin+1+Math.max(0,AU.car|0), disb={};
    for(const q of cert) disb[q.m]=(disb[q.m]||0)+L*q.fr;
    const d0=Math.min(...cert.map(q=>q.m)), mH=Math.max(A.fin+1,...ev.map(e=>e.m)), com=L*(+AU.com||0)/100;
    if(com>0) ev.push({m:d0,n:'Préstamo autopromotor · comisión de apertura',v:com,t:'g',grp:'Préstamo autopromotor: comisión de apertura',fin:true});
    let bal=0,intT=0,cuota=0,capT=0;
    for(let m=d0;m<=mH;m++){const it=bal*r;
      if(m<am0){if(it>0.005){ev.push({m,n:'Préstamo autopromotor · intereses (carencia)',v:it,t:'g',grp:'Préstamo autopromotor: intereses',fin:true}); intT+=it;}}
      else if(bal>0.005){if(!cuota) cuota=r>0?bal*r/(1-Math.pow(1+r,-n)):bal/n; const cp=Math.min(bal,cuota-it); ev.push({m,n:'Préstamo autopromotor · cuota mensual',v:it+cp,t:'g',grp:'Préstamo autopromotor: cuotas (capital e intereses)',fin:true}); intT+=it; capT+=cp; bal-=cp;}
      if(disb[m]){ev.push({m,n:'Préstamo autopromotor · disposición por certificación',v:disb[m],t:'i',grp:'Préstamo autopromotor: disposiciones',fin:true}); bal+=disb[m];}}
    if(!cuota){const B=L; cuota=r>0?B*r/(1-Math.pow(1+r,-n)):B/n;}
    auto={L,com,int:intT,cuota,am0,cap:capT,pend:bal,anos:+AU.anos||25};}
  const base=fFlow(ev.slice(),A,ohit);
  const PU=(FS.fin&&FS.fin.puente)||{}; let pu=null, fl=base;
  if(PU.on){const rp=(+PU.tipo||0)/1200, cp=(+PU.com||0)/100; let fee=0, res=fPuente(base.ev,base.m0,base.m1,rp,0);
    for(let k=0;k<6;k++){const nf=res.lim*cp; if(Math.abs(nf-fee)<0.01) break; fee=nf; res=fPuente(base.ev,base.m0,base.m1,rp,fee);}
    pu=res; if(pu.used) fl=fFlow(base.ev.concat(pu.ev),A,ohit);}
  const fcost=(pu&&pu.used?pu.int+pu.fee:0)+(auto?auto.int+auto.com:0);
  return {...fl,A,D,O,T,Timp,impP,budTot:O.budTot,base,pu,auto,fcost};}

// trazo suave que pasa por todos los puntos sin rebasarlos (spline cúbico monótono de Fritsch–Carlson)
function smoothPath(P){const n=P.length; if(n<2) return ''; if(n===2) return `M${P[0][0]},${P[0][1]}L${P[1][0]},${P[1][1]}`;
  const d=[],m=new Array(n); for(let k=0;k<n-1;k++) d.push((P[k+1][1]-P[k][1])/(P[k+1][0]-P[k][0]));
  m[0]=d[0]; m[n-1]=d[n-2]; for(let k=1;k<n-1;k++) m[k]=d[k-1]*d[k]<=0?0:(d[k-1]+d[k])/2;
  for(let k=0;k<n-1;k++){if(d[k]===0){m[k]=0; m[k+1]=0; continue;} const a=m[k]/d[k], b=m[k+1]/d[k], q=a*a+b*b; if(q>9){const t=3/Math.sqrt(q); m[k]=t*a*d[k]; m[k+1]=t*b*d[k];}}
  let p=`M${P[0][0].toFixed(1)},${P[0][1].toFixed(1)}`;
  for(let k=0;k<n-1;k++){const h=(P[k+1][0]-P[k][0])/3; p+=`C${(P[k][0]+h).toFixed(1)},${(P[k][1]+m[k]*h).toFixed(1)} ${(P[k+1][0]-h).toFixed(1)},${(P[k+1][1]-m[k+1]*h).toFixed(1)} ${P[k+1][0].toFixed(1)},${P[k+1][1].toFixed(1)}`;}
  return p;}
function fChart(R,print=false){
  const W=640,H=320,L=60,Rm=16,Tm=18,B=46, rows=R.rows, n=rows.length, F='Helvetica,Arial,sans-serif';
  const ymax=Math.max(R.G,R.I)*1.06||1, ymin=Math.min(0,R.min.S*1.2,(R.base?R.base.min.S:0)*1.2);
  const X=k=>L+(W-L-Rm)*(k/(Math.max(1,n-1))), Y=v=>Tm+(H-Tm-B)*(1-(v-ymin)/(ymax-ymin));
  const pts=key=>rows.map((r,k)=>[X(k),Y(r[key])]), y0=Y(0).toFixed(1), xa=X(0).toFixed(1), xb=X(n-1).toFixed(1);
  const pI=smoothPath(pts('I')), pG=smoothPath(pts('G')), pS=smoothPath(pts('S')), BR=R.pu&&R.pu.used&&R.base.rows.length===n?R.base.rows:null, pB=BR?smoothPath(BR.map((r,k)=>[X(k),Y(r.S)])):'';
  const st=Math.pow(10,Math.floor(Math.log10((ymax-ymin)/4))), unit=[1,2,2.5,5,10].map(f=>f*st).find(u=>(ymax-ymin)/u<=6)||st*10, ticks=[];
  for(let v=Math.ceil(ymin/unit)*unit;v<=ymax;v+=unit) ticks.push(v);
  const every=Math.max(1,Math.ceil(n/12)), lo=BR?R.base.min:R.min, li=(BR||rows).indexOf(lo);
  const hits=Object.entries(R.A).filter(([k])=>k!=='enc').map(([k,m])=>{const idx=rows.findIndex(r=>r.m===m); if(idx<0) return ''; const x=X(idx).toFixed(1);
    return `<line x1="${x}" x2="${x}" y1="${Tm}" y2="${H-B}" stroke="#c9c4ba" stroke-width="0.8" stroke-dasharray="1.5 3"/><text x="${x}" y="${Tm}" font-size="8.5" fill="#8a8f96" text-anchor="end" transform="rotate(-90 ${x} ${Tm})" dy="-3" dx="-2">${FANCH[k]}</text>`;}).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${print?W:'100%'}" ${print?`height="${H}"`:''} font-family="${F}" role="img" aria-label="Ingresos y gastos acumulados por mes" style="display:block;background:#fff;${print?'':'border:1px solid #e4e0d8;border-radius:10px'}">
   <defs><linearGradient id="gI" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6b4a" stop-opacity=".16"/><stop offset="1" stop-color="#2f6b4a" stop-opacity="0"/></linearGradient>
    <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9682c" stop-opacity=".18"/><stop offset="1" stop-color="#c9682c" stop-opacity="0"/></linearGradient>
    <clipPath id="cNeg"><rect x="0" y="${y0}" width="${W}" height="${H}"/></clipPath></defs>
   <rect width="${W}" height="${H}" fill="#fff"/>
   ${ticks.map(v=>`<line x1="${L}" x2="${W-Rm}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="${Math.abs(v)<1e-6?'#9aa0a6':'#efece6'}" stroke-width="${Math.abs(v)<1e-6?0.9:0.7}"/><text x="${L-8}" y="${(Y(v)+3).toFixed(1)}" font-size="9" fill="#8a8f96" text-anchor="end">${fmt(Math.abs(v)<1e-6?0:v/1000,0)} k€</text>`).join('')}
   ${hits}
   <path d="${pI}L${xb},${y0}L${xa},${y0}Z" fill="url(#gI)"/>
   <path d="${pG}L${xb},${y0}L${xa},${y0}Z" fill="url(#gG)"/>
   <path d="${BR?pB:pS}L${xb},${y0}L${xa},${y0}Z" fill="#c0392b" fill-opacity=".16" clip-path="url(#cNeg)"/>
   ${BR?`<path d="${pB}" fill="none" stroke="#c0392b" stroke-width="1.3" stroke-dasharray="2 3" stroke-linecap="round"/>`:''}
   <path d="${pI}" fill="none" stroke="#2f6b4a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="${pG}" fill="none" stroke="#c9682c" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
   <path d="${pS}" fill="none" stroke="#2f5f8a" stroke-width="1.6" stroke-dasharray="6 4" stroke-linecap="round"/>
   ${lo.S<-0.5?`<circle cx="${X(li).toFixed(1)}" cy="${Y(lo.S).toFixed(1)}" r="3.6" fill="#fff" stroke="#c0392b" stroke-width="1.8"/><text x="${X(li).toFixed(1)}" y="${(Y(lo.S)-8).toFixed(1)}" font-size="9.5" font-weight="700" fill="#a3261a" text-anchor="middle">${BR?'Déficit máximo sin crédito':'Déficit máximo'} ${eur(lo.S)}</text>`:''}
   <circle cx="${xb}" cy="${Y(R.I).toFixed(1)}" r="3" fill="#2f6b4a"/><circle cx="${xb}" cy="${Y(R.G).toFixed(1)}" r="3" fill="#c9682c"/>
   ${rows.map((r,k)=>k%every?'':`<text x="${X(k).toFixed(1)}" y="${H-B+15}" font-size="8.5" fill="#8a8f96" text-anchor="${k===0?'start':k>=n-2?'end':'middle'}">${fDate(r.m)}</text>`).join('')}
   <g font-size="10" fill="#3d4248" transform="translate(${L},${H-12})"><rect width="16" height="3" y="-4" rx="1.5" fill="#2f6b4a"/><text x="21">Ingresos acumulados</text>
    <rect x="140" width="16" height="3" y="-4" rx="1.5" fill="#c9682c"/><text x="161">Gastos acumulados</text>
    <line x1="272" x2="288" y1="-2.5" y2="-2.5" stroke="#2f5f8a" stroke-width="1.6" stroke-dasharray="4 3"/><text x="293">Saldo de caja</text>
    <rect x="378" width="12" height="9" y="-8" rx="2" fill="#c0392b" fill-opacity=".22"/><text x="395">Déficit</text>${BR?'<line x1="450" x2="466" y1="-2.5" y2="-2.5" stroke="#c0392b" stroke-width="1.4" stroke-dasharray="2 3"/><text x="471">Saldo sin crédito</text>':''}</g></svg>`;}
function fConcl(R){const B=R.base, need0=B.neg.length?-B.min.S:0, P=R.pu, U=R.auto; let t;
  if(!need0) t=`<b>No hace falta financiación adicional.</b> El saldo de caja no baja de cero en ningún mes; el mínimo es de <b>${eur(B.min.S)}</b> en ${fDate(B.min.m)}.`;
  else if(P&&P.used) t=`<b>Sin financiación externa faltarían ${eur(need0)}</b>: la caja entra en negativo en ${fDate(B.first.m)}${B.first.m>=R.A.ini&&B.first.m<=R.A.fin?` (mes ${B.first.m-R.A.ini+1} de obra)`:''} y el déficit máximo llega en ${fDate(B.min.m)}. <b>Con un crédito puente de ${eur(P.lim)} de límite</b> se cubre el hueco; cuesta ${eur(P.int)} de intereses y ${eur(P.fee)} de comisión de apertura. ${P.pend>0.5?`<b>Al final del periodo quedan ${eur(P.pend)} sin devolver.</b>`:`Queda devuelto en ${fDate(P.lastRep)}.`}`;
  else t=`<b>Hace falta financiación adicional de ${eur(need0)}</b> (déficit máximo en ${fDate(B.min.m)}). La caja entra en negativo en <b>${fDate(B.first.m)}</b>${B.first.m>=R.A.ini&&B.first.m<=R.A.fin?` (mes ${B.first.m-R.A.ini+1} de obra)`:''} y ${B.endS<-0.5?`<b>no se recupera</b>: al final faltan ${eur(-B.endS)}`:`vuelve a positivo en ${fDate(B.last.m+1)}`}. El préstamo o crédito puente debe estar disponible desde ${fDate(B.first.m)} y por al menos ${eur(need0)}.`;
  if(U) t+=` Préstamo autopromotor de ${eur(U.L)}: comisión ${eur(U.com)}, intereses en el periodo estudiado ${eur(U.int)} y <b>cuota de ${eur(U.cuota)} al mes</b> desde ${fDate(U.am0)} durante ${fmt(U.anos,0)} años.`;
  if(R.fcost>0.5) t+=` <b>Coste financiero en el periodo: ${eur(R.fcost)}.</b>`;
  return t;}
// ---------- planificación: fases del proyecto y de la obra ----------
const OBRA_FASES=['Implantación y movimiento de tierras','Cimentación','Estructura de planta baja','Forjado, cercha, pórticos y cubierta','Fachadas y carpintería exterior','Tabiquería e instalaciones',
  'Revestimientos y falsos techos','Solados y alicatados','Carpintería interior y sanitarios','Instalaciones finales y pintura','Urbanización, remates y limpieza'];
function fPlan(R){const A=R.A, D=R.D, L=[];
  const g=FS.gastos.find(x=>/agrupaci/i.test(x.n));
  L.push({n:'Redacción del proyecto',s:A.enc,e:Math.max(A.sol,A.enc+0.6),k:'pre'});
  L.push({n:'Tramitación de la licencia urbanística',s:A.sol,e:Math.max(A.lic,A.sol+0.6),k:'pre'});
  if(g){const m=A[g.k]+(g.o|0); L.push({n:'Agrupación de parcelas y registro',s:m,e:m+1,k:'pre'});}
  L.push({n:'Contratación y preparación de la obra',s:A.lic,e:Math.max(A.ini,A.lic+0.6),k:'pre'});
  let p0=0; OBRA_HITOS.forEach((h,k)=>{const t0=sInv(p0/100)*D, t1=sInv(h[0]/100)*D, s=Math.max(0,t0-Math.min(0.6,(t1-t0)*0.4)); L.push({n:OBRA_FASES[k]||h[1],s:A.ini+s,e:A.ini+Math.max(t1,s+0.25),k:'obra',p:h[0]}); p0=h[0];});
  L.push({n:'Escritura de obra nueva, registro y contratos',s:A.fin,e:A.fin+2,k:'post'});
  const M=[{n:'Licencia',m:A.lic},{n:'Inicio de obra',m:A.ini},{n:'Fin de obra',m:A.fin+1}];
  for(const x of FS.ingresos){const v=+x.v||0; if(v&&x.k!=='enc') M.push({n:x.n,m:A[x.k]+(x.o|0)+0.5,i:true});}
  return {L,M};}
function fGantt(R,print=false){const {L,M}=fPlan(R), W=660, lw=210, rh=17, top=46, H=top+rh*(L.length+M.filter(x=>x.i).length)+34, F='Helvetica,Arial,sans-serif';
  const t0=Math.min(0,...L.map(x=>x.s)), t1=Math.max(...L.map(x=>x.e),...M.map(x=>x.m))+1, X=t=>lw+(W-lw-14)*(t-t0)/(t1-t0), n=Math.ceil(t1-t0), ev=Math.max(1,Math.ceil(n/14));
  const col={pre:'#8aa5bf',obra:'#c9682c',post:'#2f6b4a'};
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${print?W:'100%'}" ${print?`height="${H}"`:''} font-family="${F}" role="img" aria-label="Planificación de proyecto y obra" style="display:block;background:#fff;${print?'':'border:1px solid #e4e0d8;border-radius:10px'}"><rect width="${W}" height="${H}" fill="#fff"/>`;
  for(let k=0;k<=n;k++){const x=X(t0+k).toFixed(1); s+=`<line x1="${x}" x2="${x}" y1="${top-22}" y2="${H-24}" stroke="${k%ev?'#f4f1ec':'#e6e1d8'}" stroke-width="0.7"/>`; if(!(k%ev)&&k<n) s+=`<text x="${(X(t0+k)+2).toFixed(1)}" y="${top-28}" font-size="8.5" fill="#8a8f96">${fDate(t0+k)}</text>`;}
  L.forEach((r,i)=>{const y=top+i*rh; if(i%2) s+=`<rect x="0" y="${y}" width="${W}" height="${rh}" fill="#faf8f4"/>`;
    s+=`<text x="8" y="${y+11.5}" font-size="9" fill="#2b3036">${r.n}</text><rect x="${X(r.s).toFixed(1)}" y="${y+3.5}" width="${Math.max(2,X(r.e)-X(r.s)).toFixed(1)}" height="${rh-7}" rx="3" fill="${col[r.k]}" fill-opacity="${r.k==='obra'?0.85:0.75}"/>`;
    if(r.k==='obra') s+=`<text x="${(X(r.e)+4).toFixed(1)}" y="${y+11.5}" font-size="7.5" fill="#8a8f96">${r.p} %</text>`;});
  let y=top+L.length*rh;
  let hk=0; for(const m of M){const x=X(m.m); s+=`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${top}" y2="${top+L.length*rh}" stroke="${m.i?'#2f6b4a':'#1f2328'}" stroke-width="0.8" stroke-dasharray="2 2"/>`;
    if(m.i){s+=`<text x="8" y="${y+11.5}" font-size="9" fill="#2f6b4a">${m.n}</text><path d="M${x},${y+3} l5,5.5 l-5,5.5 l-5,-5.5z" fill="#2f6b4a"/>`; y+=rh;}
    else s+=`<path d="M${x},${top-10} l4,4 l-4,4 l-4,-4z" fill="#1f2328"/><text x="${(hk%2?x+6:x-6).toFixed(1)}" y="${top-3}" text-anchor="${hk++%2?'start':'end'}" font-size="8" font-weight="700" fill="#1f2328">${m.n}</text>`;}
  s+=`<g font-size="9" fill="#3d4248" transform="translate(8,${H-9})"><rect width="12" height="7" y="-7" rx="2" fill="${col.pre}"/><text x="16">Proyecto y licencia</text><rect x="120" width="12" height="7" y="-7" rx="2" fill="${col.obra}"/><text x="136">Obra (% acumulado al terminar)</text><rect x="300" width="12" height="7" y="-7" rx="2" fill="${col.post}"/><text x="316">Después de la obra</text><path d="M440,-7 l4,4 l-4,4 l-4,-4z" fill="#1f2328"/><text x="448">Hitos</text></g></svg>`;
  fGantt.h=H; return s;}
// ---------- escenarios guardados ----------
const SKEY='rc24-escenarios';
let SCN=[]; {const emb=SCN; let loc=null; try{loc=JSON.parse(localStorage.getItem(SKEY)||'null');}catch(e){}   // escenarios incorporados al archivo + los guardados en este navegador, sin duplicar
 if(Array.isArray(loc)){const key=sc=>sc.n+'|'+(sc.t||''), seen=new Set(loc.map(key)); SCN=loc.concat(emb.filter(sc=>!seen.has(key(sc))));}}
let fCur=-1; try{fCur=+(localStorage.getItem(SKEY+'-actual')??-1);}catch(e){} if(!(fCur>=0&&fCur<SCN.length)) fCur=-1; let fSel=fCur>=0?fCur:0;   // escenario cargado y seleccionado en el desplegable
const scnCurSave=()=>{try{localStorage.setItem(SKEY+'-actual',String(fCur));}catch(e){}};
const scnSave=()=>{try{localStorage.setItem(SKEY,JSON.stringify(SCN));}catch(e){}};
function scnEval(sc){const keepFS=FS, keepImp=bPct.imp; let R; try{FS={...FDEF(),...JSON.parse(JSON.stringify(sc.fs))}; bPct.imp=sc.imp; R=fCalc();}finally{FS=keepFS; bPct.imp=keepImp;} return R;}
function scnMetrics(R,fs){const B=R.base, need0=B.neg.length?-B.min.S:0, src=(fs.src||'bud');
  return [['Origen del coste de obra',src==='of'?'Oferta: '+(R.O.of?R.O.of.n:'—'):src==='man'?'Importe manual':(BMODES[fs.scope]||'Presupuesto completo')],
    ['Obra con IVA',eur(R.T)],['Imprevistos',eur(R.Timp)],['Duración de la obra',R.D+' meses'],['Fin de obra',fDate(R.A.fin)],['Gastos totales',eur(R.G)],
    ['Déficit sin crédito',eur(need0)],['Crédito puente necesario',R.pu&&R.pu.used?eur(R.pu.lim):'—'],['Coste de la financiación',eur(R.fcost)],
    ['Cuota del préstamo autopromotor',R.auto?eur(R.auto.cuota)+'/mes':'—'],['Saldo al final del periodo',eur(R.endS)]];}
// préstamo autopromotor necesario para que al fin de obra quede en caja el remanente indicado (búsqueda binaria sobre el estudio completo)
function fNeed(){const keep=FS, rem=+FS.rem||0; let out=null;
  try{const base=JSON.stringify(FS), run=X=>{FS=JSON.parse(base); FS.fin.auto.on=X>0; FS.fin.auto.imp=X; const R=fCalc(), row=R.rows.find(q=>q.m===R.A.fin)||R.rows[R.rows.length-1], pre=R.rows.filter(q=>q.m<=R.A.fin), mn=pre.reduce((a,b)=>b.S<a.S?b:a,pre[0]); return {X,R,S:row.S,mn};};
    const pu=!!(keep.fin&&keep.fin.puente&&keep.fin.puente.on), ok=r=>r.S>=rem-0.5&&(pu||!r.mn||r.mn.S>=-0.5);   // remanente al fin de obra y, sin crédito puente, caja nunca en negativo antes
    const r0=run(0); if(ok(r0)) out=r0; else {let lo=0, hi=50000, rh=run(hi); while(!ok(rh)&&hi<4e6){lo=hi; hi*=2; rh=run(hi);}
      for(let k=0;k<40&&hi-lo>50;k++){const mid=(lo+hi)/2, rm=run(mid); if(ok(rm)){hi=mid; rh=rm;} else lo=mid;}
      out=run(Math.ceil(hi/100)*100);}}
  finally{FS=keep;} return {...out,rem};}
// financiación externa del proyecto: importe y modalidad (préstamo autopromotor, crédito puente o ambos)
function fExt(R){const pu=R.pu&&R.pu.used?R.pu.lim:0, au=R.auto?R.auto.L:0, tipo=au&&pu?'Préstamo autopromotor + crédito puente':au?'Préstamo autopromotor':pu?'Crédito puente':'Sin financiación externa';
  const det=[au?`autopromotor ${eur(au)} al ${fmt(+FS.fin.auto.tipo,2)} %`:'',pu?`puente hasta ${eur(pu)} al ${fmt(+FS.fin.puente.tipo,2)} %`:''].filter(Boolean).join(' · ');
  return {pu,au,total:pu+au,tipo,det};}
let fOpen=null;   // desglose abierto en el resumen: 'g' (gastos), 'i' (ingresos) o null
function fGroups(R,t){const M=new Map();
  for(const e of R.ev.filter(x=>x.t===t)){const k=e.grp?e.grp:e.obra?'Obra con IVA (anticipo y certificaciones)':e.hon?'Honorarios de proyecto y dirección de obra':e.n;
    const o=M.get(k)||{n:k,v:0,m0:e.m,m1:e.m}; o.v+=e.v; o.m0=Math.min(o.m0,e.m); o.m1=Math.max(o.m1,e.m); M.set(k,o);}
  return [...M.values()].sort((a,b)=>a.m0-b.m0);}
function fRender(){
  const R=fCalc(), esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const num=(k,v,w=70,st=1)=>`<input type="number" step="${st}" data-f="${k}" value="${v}" style="width:${w}px">`;
  const sel=(attr,v)=>`<select ${attr}>${Object.entries(FANCH).map(([k,t])=>`<option value="${k}"${k===v?' selected':''}>${t}</option>`).join('')}</select>`;
  const rowsEd=(arr,key)=>arr.map((g,j)=>`<tr><td><input type="text" data-r="${key}" data-j="${j}" data-x="n" value="${esc(g.n)}" style="width:100%;text-align:left"></td>
     <td class="n">${g.p!=null?`<input type="number" step="1" data-r="${key}" data-j="${j}" data-x="p" value="${g.p}" style="width:52px"> % <small style="color:var(--mut)">${eur((+FS.hon||0)*g.p/100)}</small>`:`<input type="number" step="50" data-r="${key}" data-j="${j}" data-x="v" value="${g.v}" style="width:90px"> €`}</td>
     <td>${sel(`data-r="${key}" data-j="${j}" data-x="k"`,g.k)}</td><td class="n"><input type="number" step="1" data-r="${key}" data-j="${j}" data-x="o" value="${g.o}" style="width:48px"></td>
     <td class="n">${fDate(R.A[g.k]+(g.o|0))}</td><td><button class="btn" data-del="${key}" data-j="${j}" aria-label="Quitar">✕</button></td></tr>`).join('');
  const need0=R.base.neg.length?-R.base.min.S:0, need=need0, concl=fConcl(R), PU=R.pu&&R.pu.used, FP=FS.fin.puente, FU=FS.fin.auto;
  const moSel=(attr,j,mo)=>`<span class="mosel" role="group" aria-label="Meses del año">${MES.map((t,k)=>`<label title="${t}"><input type="checkbox" ${attr}="${j}" data-mo="${k+1}"${mo.includes(k+1)?' checked':''}>${t[0].toUpperCase()}</label>`).join('')}</span>`;
  const finp=(k,v,w=56,st=0.05)=>`<input type="number" step="${st}" data-fin="${k}" value="${v}" style="width:${w}px">`;
  finEl.innerHTML=`<div class="bhead"><div><h2>Tesorería y financiación</h2></div><div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button class="btn" id="finPdf" style="border-color:#2f5f8a;color:#2f5f8a;font-weight:600">Exportar informe financiero (PDF)</button><button class="btn" id="finXlsx" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Hoja de cálculo (.xlsx)</button><button class="btn" id="finClose">Cerrar</button></div></div>
  <p class="bsub">Simulación mes a mes de los pagos del proyecto y la obra frente a los ingresos disponibles. Los fondos propios y el ahorro mensual están a cero: escribe los tuyos. Todas las cifras son editables y se guardan en este navegador. El mes 0 es el encargo del proyecto.</p>
  ${pfBox(R)}
  ${(()=>{const cur=SCN[fCur], dirty=cur?(JSON.stringify(cur.fs)!==JSON.stringify(FS)||cur.imp!==bPct.imp):false;
    return `<div class="scnbar" role="group" aria-label="Escenarios guardados">
     <label>Escenario <select id="scnSel">${SCN.length?'':'<option value="-1">— No hay escenarios guardados —</option>'}${SCN.map((sc,j)=>`<option value="${j}"${j===fSel?' selected':''}>${esc(sc.n)}${sc.t?' · '+esc(sc.t):''}</option>`).join('')}</select></label>
     <button class="btn" id="scnLoad"${SCN.length?'':' disabled'}>Cargar</button><button class="btn" id="scnOver"${SCN.length?'':' disabled'}>Guardar cambios en el seleccionado</button><button class="btn" id="scnDup"${SCN.length?'':' disabled'}>Duplicar</button><button class="btn" id="scnDel"${SCN.length?'':' disabled'}>Borrar</button>
     <span style="flex-basis:100%;height:0"></span>
     <input type="text" id="scnName" placeholder="Nombre del escenario" aria-label="Nombre del escenario"><button class="btn" id="scnAdd" style="border-color:#2f6b4a;color:#2f6b4a;font-weight:600">Guardar como nuevo</button><button class="btn" id="scnRen"${SCN.length?'':' disabled'}>Renombrar el seleccionado</button>
     <span class="scnst">${cur?`Escenario cargado: <b>${esc(cur.n)}</b>${dirty?' · <span style="color:#a3261a">con cambios sin guardar</span>':' · sin cambios'}`:'Estudio sin guardar como escenario.'} Cada escenario guarda todo el módulo: calendario, coste de obra, gastos, ingresos, recurrentes, financiación, remanente e imprevistos. Se guardan en este navegador.</span></div>`;})()}
  <div class="bmode" role="group" aria-label="Alcance de la obra"><button data-scope="full" aria-pressed="${!BMODES[FS.scope]||FS.scope==='full'}">Presupuesto completo</button><button data-scope="noext" aria-pressed="${FS.scope==='noext'}">Completo sin exterior</button><button data-scope="min" aria-pressed="${FS.scope==='min'}">Punto mínimo habitable</button></div>
  <div class="bsum"><div class="fk${fOpen==='g'?' on':''}" data-open="g" role="button" tabindex="0" aria-expanded="${fOpen==='g'}"><span>Gastos totales ${fOpen==='g'?'▴':'▾'}</span><b>${eur(R.G)}</b><small class="fkh">${fOpen==='g'?'Ocultar desglose':'Ver por conceptos'}</small></div>
   <div class="fk${fOpen==='i'?' on':''}" data-open="i" role="button" tabindex="0" aria-expanded="${fOpen==='i'}"><span>Ingresos previstos ${fOpen==='i'?'▴':'▾'}</span><b>${eur(R.I)}</b><small class="fkh">${fOpen==='i'?'Ocultar desglose':'Ver por conceptos'}</small></div>
   ${(()=>{const X=fExt(R); return `<div${X.total?' style="border-color:#2f5f8a"':''}><span>Financiación externa del proyecto</span><b>${eur(X.total)}</b><small style="display:block;font-size:11px;color:${X.total?'#2f5f8a':'var(--mut)'};font-weight:600">${X.tipo}</small>${X.det?`<small style="display:block;font-size:11px;color:var(--mut)">${X.det}</small>`:''}</div>`;})()}
   <div class="${need0>0?'tot':''}"><span>${PU?'Crédito puente necesario':'Financiación adicional necesaria'}</span><b>${eur(PU?R.pu.lim:need0)}</b>${PU?`<small style="display:block;font-size:11px;color:var(--mut)">sin crédito faltarían ${eur(need0)}</small>`:''}</div>
   <div><span>Coste de la financiación</span><b>${eur(R.fcost)}</b><small style="display:block;font-size:11px;color:var(--mut)">intereses y comisiones en el periodo</small></div>
   <div><span>${PU?'Saldo mínimo sin crédito':'Saldo mínimo de caja'}</span><b>${eur(R.base.min.S)}</b><small style="display:block;font-size:11px;color:var(--mut)">${fDate(R.base.min.m)}</small></div>
   <div><span>Imprevistos de obra</span><b>${eur(R.Timp)}</b><small style="display:block;font-size:11px;color:var(--mut)">${fmt(R.impP,1)} % sobre la obra</small></div></div>
  ${fOpen?(()=>{const L=fGroups(R,fOpen), T=fOpen==='g'?R.G:R.I;
    return `<div class="fbd"><b>${fOpen==='g'?'Gastos':'Ingresos'} por conceptos</b><table class="bt"><thead><tr><th>Concepto</th><th>Fecha</th><th class="n">Importe</th><th class="n">%</th></tr></thead><tbody>
    ${L.map(o=>`<tr><td>${esc(o.n)}</td><td>${o.m0===o.m1?fDate(o.m0):fDate(o.m0)+' – '+fDate(o.m1)}</td><td class="n">${eur(o.v)}</td><td class="n">${fmt(T?o.v/T*100:0,1)} %</td></tr>`).join('')}
    <tr style="font-weight:700"><td>Total</td><td></td><td class="n">${eur(T)}</td><td class="n">100 %</td></tr></tbody></table></div>`;})():''}
  <div class="bminote">${concl}</div>
  ${fChart(R)}
  <h3 class="fh">Calendario</h3>
  <div class="fgrid">
   <label>Encargo del proyecto <input type="month" data-f="start" value="${FS.start}"></label>
   <label>Encargo → solicitud de licencia ${num('a',FS.a,48)} meses</label>
   <label>Solicitud → concesión de licencia ${num('b',FS.b,48)} meses</label>
   <label>Licencia → inicio de obra ${num('c',FS.c,48)} meses</label>
   <label>Duración de la obra ${num('D',FS.D,48)} meses${R.O.of&&+R.O.of.D>0?` <small>(se usa el plazo de la oferta: ${R.D} meses)</small>`:''}</label>
   <label>Pago de certificaciones ${num('lag',FS.lag,48)} meses después del mes certificado</label></div>
  <div class="bmeas">Encargo ${fDate(R.A.enc)} · solicitud ${fDate(R.A.sol)} · licencia ${fDate(R.A.lic)} · <b>inicio de obra ${fDate(R.A.ini)}</b> · <b>fin de obra ${fDate(R.A.fin)}</b></div>
  <h3 class="fh">Coste de la obra</h3>
  <div class="fgrid">
   <label><input type="radio" name="fsrc" data-f="src" value="bud"${R.O.src!=='man'?' checked':''}> ${FS.scope==='min'||FS.scope==='noext'?`Presupuesto del modelo, ${FS.scope==='min'?'punto mínimo habitable':'completo sin exterior'}: <b>${eur(R.budTot)}</b> <small>(sin ofertas: la licitación se hace sobre la obra completa)</small>`:`Presupuesto por lotes con ofertas: <b>${eur(licCombo().tot)}</b> <small>(cada lote toma su oferta contratada, adjudicada o seleccionada; si no hay, el presupuesto)</small>`}</label>
   <label><input type="radio" name="fsrc" data-f="src" value="man"${R.O.src==='man'?' checked':''}> Importe manual con IVA <input type="number" step="1000" data-f="obra" value="${FS.obra}" style="width:110px"> €</label>
   <label>Imprevistos ${num('imp',bPct.imp,52,0.5)} % sobre la obra (${eur(R.Timp)}), repartidos con las certificaciones · es el mismo % del presupuesto</label>
   <label>Anticipo a la firma ${num('ant',FS.ant,48)} % · resto por certificaciones mensuales</label>
   <label>Reparto de las certificaciones <select data-f="curve"><option value="s"${FS.curve!=='lin'?' selected':''}>Curva en S (habitual en unifamiliares)</option><option value="lin"${FS.curve==='lin'?' selected':''}>Lineal</option></select></label></div>
  ${R.O.src==='of'?(()=>{const C=licChapters(), t=k=>C.reduce((s,x)=>s+x[k],0);
    return `<details class="fdet"><summary>Estado de cada capítulo: lote, estado y oferta</summary><div class="btw"><table class="bt" style="min-width:640px"><thead><tr><th>Capítulo</th><th>Lote</th><th>Estado</th><th>Licitante</th><th class="n">Sin IVA</th><th class="n">Con IVA</th></tr></thead><tbody>
    ${C.map(x=>`<tr><td>${x.c} · ${esc(x.n)}</td><td style="font-size:11.5px">${esc(x.lote)}</td><td>${stBadge(x.st)}</td><td>${esc(x.lic)}</td><td class="n">${eur(x.pec)}</td><td class="n">${eur(x.tot)}</td></tr>`).join('')}
    <tr class="otk"><td colspan="4">Total de la obra</td><td class="n">${eur(t('pec'))}</td><td class="n">${eur(t('tot'))}</td></tr></tbody></table></div></details>`;})():''}
  <h3 class="fh">Otros gastos</h3>
  <div class="fgrid"><label>Honorarios de proyecto y dirección, IVA incluido <input type="number" step="500" data-f="hon" value="${FS.hon}" style="width:100px"> €</label></div>
  <div class="btw"><table class="bt ft"><thead><tr><th>Concepto</th><th class="n">Importe</th><th>Referencia</th><th class="n">± meses</th><th class="n">Fecha</th><th></th></tr></thead><tbody>${rowsEd(FS.gastos,'gastos')}</tbody></table></div>
  <div class="btns"><button class="btn" data-add="gastos">Añadir gasto</button></div>
  <h3 class="fh">Ingresos propios y ventas</h3>
  <div class="btw"><table class="bt ft"><thead><tr><th>Concepto</th><th class="n">Importe</th><th>Referencia</th><th class="n">± meses</th><th class="n">Fecha</th><th></th></tr></thead><tbody>${rowsEd(FS.ingresos,'ingresos')}</tbody></table></div>
  <div class="btns"><button class="btn" data-add="ingresos">Añadir ingreso</button></div>
  <h3 class="fh">Ingresos recurrentes de la familia</h3>
  <p class="bsub" style="margin:0 0 6px">Ahorro que la familia aporta a la tesorería del proyecto. Se suma en los meses marcados (por defecto, todos) desde la fecha indicada hasta la fecha final o, si se deja en blanco, hasta el final del periodo estudiado.</p>
  <div class="btw"><table class="bt ft"><thead><tr><th>Concepto</th><th class="n">€ cada mes</th><th>Meses del año</th><th>Desde</th><th>Hasta</th><th class="n">Total en el periodo</th><th></th></tr></thead><tbody>
   ${(FS.rec||[]).map((r,j)=>{const tot=R.ev.filter(e=>e.rid==='r'+j).reduce((a,e)=>a+e.v,0); return `<tr><td><input type="text" data-rec="${j}" data-x="n" value="${esc(r.n)}" style="width:100%;text-align:left"></td><td class="n"><input type="number" step="50" min="0" data-rec="${j}" data-x="v" value="${r.v}" style="width:84px"></td>
    <td>${moSel('data-recmo',j,r.mo&&r.mo.length?r.mo:[1,2,3,4,5,6,7,8,9,10,11,12])}</td><td><input type="month" data-rec="${j}" data-x="d" value="${r.d||''}" style="text-align:left"></td><td><input type="month" data-rec="${j}" data-x="h" value="${r.h||''}" style="text-align:left"></td><td class="n">${eur(tot)}</td><td><button class="btn" data-rdel="${j}" aria-label="Quitar">✕</button></td></tr>`;}).join('')}</tbody></table></div>
  <div class="btns"><button class="btn" id="recAdd">Añadir ingreso recurrente</button></div>
  <h3 class="fh">Gastos recurrentes en meses concretos</h3>
  <p class="bsub" style="margin:0 0 6px">Pagos que se repiten cada año en los meses que marques (seguros, IBI, cuotas anuales, mantenimiento…), desde la fecha indicada hasta la fecha final o, si se deja en blanco, hasta el final del periodo estudiado.</p>
  <div class="btw"><table class="bt ft"><thead><tr><th>Concepto</th><th class="n">€ cada vez</th><th>Meses del año</th><th>Desde</th><th>Hasta</th><th class="n">Total en el periodo</th><th></th></tr></thead><tbody>
   ${(FS.grec||[]).length?(FS.grec||[]).map((g,j)=>{const tot=R.ev.filter(e=>e.rid==='g'+j).reduce((a,e)=>a+e.v,0); return `<tr><td><input type="text" data-grec="${j}" data-x="n" value="${esc(g.n)}" style="width:100%;text-align:left"></td><td class="n"><input type="number" step="50" min="0" data-grec="${j}" data-x="v" value="${g.v}" style="width:84px"></td>
    <td>${moSel('data-grecmo',j,g.mo||[])}</td><td><input type="month" data-grec="${j}" data-x="d" value="${g.d||''}" style="text-align:left"></td><td><input type="month" data-grec="${j}" data-x="h" value="${g.h||''}" style="text-align:left"></td><td class="n">${eur(tot)}</td><td><button class="btn" data-gdel="${j}" aria-label="Quitar">✕</button></td></tr>`;}).join(''):'<tr><td colspan="7" style="color:var(--mut)">Sin gastos recurrentes. Añade uno y marca los meses en que se paga cada año.</td></tr>'}</tbody></table></div>
  <div class="btns"><button class="btn" id="grecAdd">Añadir gasto recurrente</button></div>
  <h3 class="fh">Financiación externa</h3>
  <div class="fgrid">
   <label><input type="checkbox" data-fin="puente.on"${FP.on?' checked':''}> <b>Crédito puente</b> que cubre automáticamente el déficit de caja</label>
   <label style="padding-left:22px">Tipo de interés ${finp('puente.tipo',FP.tipo)} % anual · comisión de apertura ${finp('puente.com',FP.com)} % del límite</label>
   ${PU?`<div class="bmeas" style="margin:0 0 0 22px">Límite necesario <b>${eur(R.pu.lim)}</b> · intereses ${eur(R.pu.int)} · comisión ${eur(R.pu.fee)} · ${R.pu.pend>0.5?`<b>quedan ${eur(R.pu.pend)} sin devolver al final</b>`:`devuelto en ${fDate(R.pu.lastRep)}`}</div>`:FP.on?'<div class="bmeas" style="margin:0 0 0 22px">No hace falta disponer del crédito puente con estas cifras.</div>':''}
   <label style="margin-top:6px"><input type="checkbox" data-fin="auto.on"${FU.on?' checked':''}> <b>Préstamo autopromotor</b>: el banco desembolsa por certificaciones de obra</label>
   <label style="padding-left:22px">Importe ${finp('auto.imp',FU.imp,100,1000)} € · tipo ${finp('auto.tipo',FU.tipo)} % · comisión ${finp('auto.com',FU.com)} % · plazo ${finp('auto.anos',FU.anos,46,1)} años · carencia ${finp('auto.car',FU.car,46,1)} meses tras el fin de obra</label>
   ${R.auto?`<div class="bmeas" style="margin:0 0 0 22px">Comisión ${eur(R.auto.com)} · intereses en el periodo ${eur(R.auto.int)} · <b>cuota de ${eur(R.auto.cuota)} al mes</b> desde ${fDate(R.auto.am0)}</div>`:''}</div>
  ${(()=>{const N=fNeed(), cur=R.rows.find(q=>q.m===R.A.fin)||R.rows[R.rows.length-1], neg=N.mn&&N.mn.S<-0.5, preA=R.rows.filter(q=>q.m<=R.A.fin), curMin=preA.reduce((a,b)=>b.S<a.S?b:a,preA[0]||cur), same=Math.abs((FS.fin.auto.on?+FS.fin.auto.imp:0)-N.X)<1;
    return `<div class="fneed"><b>Financiación necesaria para un remanente al fin de obra</b>
     <div style="margin:4px 0">Remanente deseado en caja al fin de obra (${fDate(R.A.fin)}) <input type="number" step="1000" min="0" data-f="rem" value="${FS.rem??20000}" style="width:100px"> € · ahora quedarían <b>${eur(cur.S)}</b></div>
     ${N.X>0?`Hace falta un <b>préstamo autopromotor de ${eur(N.X)}</b> (tipo ${fmt(+FS.fin.auto.tipo,2)} %, comisión ${fmt(+FS.fin.auto.com,2)} %, desembolso por certificaciones${FS.fin.puente.on?', con el crédito puente cubriendo los desfases':''}): al fin de obra quedarían ${eur(N.S)}.`:`No hace falta financiación externa: sin préstamo quedan ${eur(N.S)} al fin de obra.`}
     ${neg?` <span style="color:#a3261a">${same?'Aun así, con la financiación actual la caja baja a':N.X>0?`Con un préstamo de ${eur(N.X)} la caja bajaría a`:'Sin préstamo, la caja bajaría a'} ${eur(N.mn.S)} en ${fDate(N.mn.m)}${FS.fin.puente.on?' (lo cubre el crédito puente)':': activa el crédito puente o adelanta ingresos para cubrir ese desfase'}.</span>${same?'':` <span style="color:var(--mut)">Con la financiación que tienes ahora, el mínimo antes del fin de obra es ${eur(curMin.S)} en ${fDate(curMin.m)}.</span>`}`:''}
     ${N.X>0&&!(FS.fin.auto.on&&Math.abs(+FS.fin.auto.imp-N.X)<1)?`<div class="btns" style="margin-top:6px"><button class="btn" id="needApply" style="border-color:#2f5f8a;color:#2f5f8a;font-weight:600">Aplicar ${eur(N.X)} al préstamo autopromotor</button></div>`:N.X>0?'<div style="margin-top:4px;color:#2f6b4a">Aplicado al préstamo autopromotor.</div>':''}</div>`;})()}
  <div class="bnote" style="margin-top:2px">Toda la financiación externa se calcula aquí. El préstamo autopromotor entra por certificaciones; si aún falta caja, el crédito puente cubre el resto mes a mes. Activa uno, otro o los dos.</div>
  <h3 class="fh">Planificación del proyecto y de la obra</h3>
  ${fGantt(R)}
  <h3 class="fh">Escenarios</h3>
  <p class="bsub" style="margin:0 0 6px">Comparación del estudio actual con los escenarios guardados (se guardan y gestionan en el desplegable de arriba).</p>
  ${(()=>{if(!SCN.length) return '<p class="bsub">Aún no hay escenarios guardados. Guarda el actual, cambia cifras y guarda otro para compararlos.</p>'; const cur=scnMetrics(R,FS), cols=SCN.map(sc=>scnMetrics(scnEval(sc),{...FDEF(),...sc.fs}));
    return `<div class="btw"><table class="bt"><thead><tr><th></th><th class="n">Actual</th>${SCN.map((sc,j)=>`<th class="n">${esc(sc.n)}<br><button class="btn" data-sload="${j}">Cargar</button> <button class="btn" data-sdel="${j}" aria-label="Borrar escenario">✕</button></th>`).join('')}</tr></thead><tbody>
    ${cur.map((r,i)=>`<tr><td>${r[0]}</td><td class="n">${r[1]}</td>${cols.map(c=>`<td class="n">${c[i][1]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;})()}
  <h3 class="fh">Flujo de caja mensual</h3>
  <div class="btw"><table class="bt"><thead><tr><th>Mes</th><th>Fecha</th><th>Hitos</th><th class="n">Gastos</th><th class="n">Ingresos</th><th class="n">Gasto acum.</th><th class="n">Ingreso acum.</th><th class="n">Saldo</th></tr></thead><tbody>
   ${R.rows.map(r=>`<tr style="${r.S<-0.5?'background:#fbeaea':''}"><td>${r.m}</td><td>${fDate(r.m)}</td><td style="font-size:11px">${r.hit.join(' · ')}</td><td class="n">${r.g?eur(r.g):''}</td><td class="n">${r.i?eur(r.i):''}</td><td class="n">${eur(r.G)}</td><td class="n">${eur(r.I)}</td><td class="n" style="font-weight:600;color:${r.S<-0.5?'#a3261a':'inherit'}">${eur(r.S)}</td></tr>`).join('')}
  </tbody></table></div>
  <h3 class="fh">Listado de pagos y cobros por fecha</h3>
  <div class="btw"><table class="bt"><thead><tr><th>Fecha</th><th>Concepto</th><th class="n">Gasto</th><th class="n">Ingreso</th></tr></thead><tbody>
   ${R.ev.map(e=>`<tr><td>${fDate(e.m)}</td><td>${esc(e.n)}</td><td class="n">${e.t==='g'?eur(e.v):''}</td><td class="n">${e.t==='i'?eur(e.v):''}</td></tr>`).join('')}
   <tr style="font-weight:700"><td></td><td>Totales</td><td class="n">${eur(R.G)}</td><td class="n">${eur(R.I)}</td></tr></tbody></table></div>
  <div class="btns"><button class="btn" id="finReset">Restablecer valores</button></div>
  <div class="bnote">Los pagos de cada mes se toman antes que los cobros del mes siguiente; dentro del mismo mes se compensan. La curva en S reparte las certificaciones con arranque lento, ritmo máximo a mitad de obra y menos importe en los remates. No incluye intereses ni comisiones de la financiación, ni imprevistos de obra (conviene reservar un 10 %).</div>`;
  finEl.querySelectorAll('[data-open]').forEach(d=>{const go=()=>{fOpen=fOpen===d.dataset.open?null:d.dataset.open; fRender();}; d.onclick=go; d.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault(); go();}};});
  const stamp=()=>new Date().toLocaleString('es-ES',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}), snap=()=>JSON.parse(JSON.stringify(FS));
  const load=j=>{const sc=SCN[j]; if(!sc) return; FS={...FDEF(),...JSON.parse(JSON.stringify(sc.fs))}; bPct.imp=sc.imp; fCur=fSel=j; scnCurSave(); bSave(); fSave(); fRender();};
  const del=j=>{SCN.splice(j,1); if(fCur===j) fCur=-1; else if(fCur>j) fCur--; fSel=Math.min(Math.max(0,fSel>j?fSel-1:fSel),SCN.length-1); scnCurSave(); scnSave(); fRender();};
  $('scnSel').onchange=e=>{fSel=+e.target.value;};
  $('scnLoad').onclick=()=>load(fSel);
  $('scnAdd').onclick=()=>{const n=($('scnName').value||'').trim()||'Escenario '+(SCN.length+1); SCN.push({n,fs:snap(),imp:bPct.imp,t:stamp()}); fCur=fSel=SCN.length-1; scnCurSave(); scnSave(); fRender();};
  $('scnOver').onclick=()=>{const sc=SCN[fSel]; if(!sc) return; sc.fs=snap(); sc.imp=bPct.imp; sc.t=stamp(); fCur=fSel; scnCurSave(); scnSave(); fRender();};
  $('scnDup').onclick=()=>{const sc=SCN[fSel]; if(!sc) return; SCN.splice(fSel+1,0,{...JSON.parse(JSON.stringify(sc)),n:sc.n+' (copia)',t:stamp()}); fSel++; scnSave(); fRender();};
  $('scnRen').onclick=()=>{const sc=SCN[fSel], n=($('scnName').value||'').trim(); if(!sc) return; if(!n){$('scnName').focus(); $('scnName').placeholder='Escribe aquí el nuevo nombre'; return;} sc.n=n; scnSave(); fRender();};
  {const b=$('scnDel'); b.onclick=()=>{if(!SCN[fSel]) return; if(b.dataset.arm){del(fSel); return;} b.dataset.arm='1'; b.textContent='¿Borrar «'+SCN[fSel].n+'»? Pulsa otra vez'; b.style.borderColor='#a3261a'; b.style.color='#a3261a'; setTimeout(()=>{if(b.isConnected){delete b.dataset.arm; b.textContent='Borrar'; b.style.borderColor=''; b.style.color='';}},4000);};}
  if($('needApply')) $('needApply').onclick=()=>{const N=fNeed(); FS.fin.auto.on=true; FS.fin.auto.imp=N.X; fSave(); fRender();};
  finEl.querySelectorAll('[data-sload]').forEach(b=>b.onclick=()=>load(+b.dataset.sload));
  finEl.querySelectorAll('[data-sdel]').forEach(b=>b.onclick=()=>del(+b.dataset.sdel));
  $('finClose').onclick=()=>toggleFin(false); $('finPdf').onclick=exportFin; $('finXlsx').onclick=exportFinXlsx;
  $('finReset').onclick=()=>{FS=FDEF(); fSave(); fRender();};
  finEl.querySelectorAll('[data-scope]').forEach(b=>b.onclick=()=>{FS.scope=b.dataset.scope; fSave(); fRender();});
  pfWire(R);
  $('recAdd').onclick=()=>{FS.rec=FS.rec||[]; FS.rec.push({n:'Nuevo ingreso mensual',v:0,d:FS.start,h:''}); fSave(); fRender();};
  finEl.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=()=>{FS.rec.splice(+b.dataset.rdel,1); fSave(); fRender();});
  $('grecAdd').onclick=()=>{FS.grec=FS.grec||[]; FS.grec.push({n:'Nuevo gasto anual',v:0,mo:[+String(FS.start).split('-')[1]||1],d:FS.start,h:''}); fSave(); fRender();};
  finEl.querySelectorAll('[data-gdel]').forEach(b=>b.onclick=()=>{FS.grec.splice(+b.dataset.gdel,1); fSave(); fRender();});
  finEl.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{FS[b.dataset.add].push({n:b.dataset.add==='gastos'?'Nuevo gasto':'Nuevo ingreso',v:0,k:'ini',o:0}); fSave(); fRender();});
  finEl.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{FS[b.dataset.del].splice(+b.dataset.j,1); fSave(); fRender();});}
finEl.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.f){const k=t.dataset.f; if(k==='imp'){bPct.imp=Math.max(0,+t.value||0); bSave();} else FS[k]=t.type==='checkbox'?t.checked:(t.type==='number'?(+t.value||0):t.value);
}
  else if(t.dataset.rec!=null){const r=FS.rec[+t.dataset.rec], x=t.dataset.x; r[x]=x==='v'?Math.max(0,+t.value||0):t.value;}
  else if(t.dataset.grec!=null){const r=FS.grec[+t.dataset.grec], x=t.dataset.x; r[x]=x==='v'?Math.max(0,+t.value||0):t.value;}
  else if(t.dataset.mo!=null&&(t.dataset.recmo!=null||t.dataset.grecmo!=null)){const isG=t.dataset.grecmo!=null, r=isG?FS.grec[+t.dataset.grecmo]:FS.rec[+t.dataset.recmo], k=+t.dataset.mo;
    let mo=r.mo&&r.mo.length?r.mo.slice():(isG?[]:[1,2,3,4,5,6,7,8,9,10,11,12]); mo=t.checked?[...new Set([...mo,k])]:mo.filter(x=>x!==k); r.mo=mo.sort((a,b)=>a-b);
    if(!isG&&!r.mo.length){r.mo=[k]; t.checked=true;}}
  else if(t.dataset.fin){const [g,k]=t.dataset.fin.split('.'); FS.fin[g][k]=t.type==='checkbox'?t.checked:Math.max(0,+t.value||0);}
  else if(t.dataset.r){const g=FS[t.dataset.r][+t.dataset.j], x=t.dataset.x; g[x]=(x==='n'||x==='k')?t.value:(+t.value||0);}
  else return; fSave(); fRender();});
// el módulo de presupuesto familiar no forma parte de este modelo
var PFC=null, PF_HIDE=true, PF_SRC=null; function pfLink(){return null;} function pfEvents(){return [];} function pfBox(){return '';} function pfWire(){} function pfSend(){}
function toggleFin(on){finEl.hidden=!on; $('finBtn').setAttribute('aria-expanded',on); if(on){sideOpen('fin'); fRender();}}
SIDE.fin=on=>{if(!on&&!finEl.hidden) toggleFin(false);};
$('finBtn').onclick=()=>toggleFin(finEl.hidden);
window.__finRefresh=()=>{if(!finEl.hidden) fRender();};

async function exportFin(){
  if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el informe financiero…');
  try{
    const jsPDF=await pdfLibs(), R=fCalc(), doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true});
    const today=new Date().toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}), ACC=[47,95,138], need=R.base.neg.length?-R.base.min.S:0;
    const scope=R.O.src==='of'?R.O.of.n:R.O.src==='man'?'Importe de obra introducido a mano':(FS.scope==='min'?'Punto mínimo habitable (presupuesto del modelo)':FS.scope==='noext'?'Completo sin exterior (presupuesto del modelo)':'Presupuesto completo del modelo');
    const foot=()=>{doc.setFontSize(7); doc.setTextColor(120); doc.text('Informe financiero · C/ Cerrillo 24 · Cabeza del Buey',12,290); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,198,290,{align:'right'}); doc.setTextColor(0);};
    doc.setFillColor(...ACC); doc.rect(12,12,3,20,'F');
    doc.setFont('helvetica','bold'); doc.setFontSize(17); doc.setTextColor(25); doc.text('Informe financiero de la promoción',19,19);
    doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(70);
    doc.text('Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey (Badajoz)',19,25); doc.text('Modelo 3D · '+today,19,30);
    let y=40;
    const kp=[['Coste de la obra con IVA',eur(R.T)],['Imprevistos de obra',eur(R.Timp)],['Gastos totales',eur(R.G)],['Ingresos previstos',eur(R.I)],['Déficit sin financiación adicional',eur(need)],['Financiación externa del proyecto',eur(fExt(R).total)+' · '+fExt(R).tipo],['Crédito puente (límite)',R.pu&&R.pu.used?eur(R.pu.lim):'—'],['Coste de la financiación',eur(R.fcost)],...(R.auto?[['Cuota del préstamo autopromotor',eur(R.auto.cuota)+' al mes']]:[]),['Saldo mínimo de caja',eur(R.min.S)+' · '+fDate(R.min.m)],['Saldo final',eur(R.endS)]];
    doc.autoTable({startY:y,body:kp,theme:'plain',styles:{fontSize:9.5,cellPadding:1.5},columnStyles:{0:{cellWidth:70,textColor:[90,90,90]},1:{fontStyle:'bold',halign:'right',cellWidth:60}},margin:{left:12},
      didParseCell:d=>{if(String(d.row.raw[0]).startsWith('Déficit')&&need>0){d.cell.styles.textColor=[163,38,26];}}});
    doc.setFontSize(8.5); doc.setTextColor(90); doc.text('Alcance: '+scope+'.',145,y+4,{maxWidth:53}); doc.setTextColor(0);
    y=doc.lastAutoTable.finalY+2;
    for(const [t,lab,T] of [['g','Gastos por conceptos',R.G],['i','Ingresos por conceptos',R.I]]){
      doc.autoTable({startY:y,head:[[lab,'Fecha','Importe','%']],body:fGroups(R,t).map(o=>[o.n,o.m0===o.m1?fDate(o.m0):fDate(o.m0)+' – '+fDate(o.m1),eur(o.v),fmt(T?o.v/T*100:0,1)+' %']),
        theme:'grid',styles:{fontSize:7.4,cellPadding:1.1,lineColor:[220,216,208],lineWidth:0.1},headStyles:{fillColor:ACC,textColor:255,fontSize:7.8},
        columnStyles:{1:{cellWidth:36},2:{cellWidth:28,halign:'right'},3:{cellWidth:14,halign:'right'}},margin:{left:12,right:12}}); y=doc.lastAutoTable.finalY+3;}
    y+=1;
    doc.setFillColor(...(need>0?[251,234,234]:[232,242,236])); doc.setFontSize(9.5); const ct=doc.splitTextToSize(fConcl(R).replace(/<[^>]+>/g,''),178);
    doc.rect(12,y,186,ct.length*4.3+5,'F'); doc.setFontSize(9.5); doc.setTextColor(30); doc.text(ct,16,y+5.5); y+=ct.length*4.3+10; doc.setTextColor(0);
    if(y+100>282){foot(); doc.addPage(); y=18;}
    pdfMsg('Dibujando la gráfica…'); const png=await svgPng(fChart(R,true),640,320); doc.addImage(png,'PNG',12,y,186,93); y+=97;
    doc.setFontSize(9); doc.setFont('helvetica','bold'); doc.text('Hitos',12,y); doc.setFont('helvetica','normal'); y+=4.5;
    doc.setFontSize(8.5); doc.setTextColor(60);
    doc.text(`Encargo del proyecto: ${fDate(R.A.enc)} · Solicitud de licencia: ${fDate(R.A.sol)} · Concesión de licencia: ${fDate(R.A.lic)} · Inicio de obra: ${fDate(R.A.ini)} · Fin de obra: ${fDate(R.A.fin)} (${FS.D} meses; anticipo del ${fmt(+FS.ant,0)} % y certificaciones mensuales${FS.curve==='lin'?' lineales':' en curva S'}${FS.lag?`, pagadas a ${FS.lag} mes(es)`:''}).`,12,y,{maxWidth:186}); doc.setTextColor(0);
    foot();
    doc.addPage(); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(...ACC); doc.text('Pagos y cobros por fecha',12,18); doc.setTextColor(0); doc.setFont('helvetica','normal');
    const tbl=(startY,head,body,cs,extra={})=>doc.autoTable({startY,head:[head],body,theme:'grid',styles:{font:'helvetica',fontSize:7.6,cellPadding:1.3,lineColor:[220,216,208],lineWidth:0.1},headStyles:{fillColor:ACC,textColor:255,fontSize:8},
      columnStyles:cs,margin:{left:12,right:12,top:16,bottom:16},didDrawPage:foot,...extra});
    tbl(22,['Fecha','Concepto','Gasto','Ingreso'],R.ev.map(e=>[fDate(e.m),e.n,e.t==='g'?eur(e.v):'',e.t==='i'?eur(e.v):'']).concat([[{content:'Totales',colSpan:2,styles:{fontStyle:'bold'}},{content:eur(R.G),styles:{fontStyle:'bold'}},{content:eur(R.I),styles:{fontStyle:'bold'}}]]),
      {0:{cellWidth:22},1:{cellWidth:'auto'},2:{cellWidth:28,halign:'right'},3:{cellWidth:28,halign:'right'}});
    doc.addPage(); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(...ACC); doc.text('Flujo de caja mensual',12,18); doc.setTextColor(0); doc.setFont('helvetica','normal');
    tbl(22,['Mes','Fecha','Hitos','Gastos','Ingresos','Gasto acum.','Ingreso acum.','Saldo'],R.rows.map(r=>[r.m,fDate(r.m),r.hit.join(' · '),r.g?eur(r.g):'',r.i?eur(r.i):'',eur(r.G),eur(r.I),eur(r.S)]),
      {0:{cellWidth:9,halign:'center'},1:{cellWidth:17},2:{cellWidth:'auto',fontSize:6.8},3:{cellWidth:22,halign:'right'},4:{cellWidth:22,halign:'right'},5:{cellWidth:24,halign:'right'},6:{cellWidth:24,halign:'right'},7:{cellWidth:24,halign:'right',fontStyle:'bold'}},
      {didParseCell:d=>{if(d.section==='body'&&R.rows[d.row.index]&&R.rows[d.row.index].S<-0.5){d.cell.styles.fillColor=[251,234,234]; if(d.column.index===7) d.cell.styles.textColor=[163,38,26];}}});
    let yy=doc.lastAutoTable.finalY+7; if(yy>265){doc.addPage(); yy=20;}
    doc.setFontSize(8); doc.setTextColor(100);
    doc.text(doc.splitTextToSize('Supuestos: los pagos y cobros de un mismo mes se compensan entre sí. Las certificaciones de obra siguen una curva en S (arranque lento, ritmo máximo a mitad de obra y remates al final) salvo que se elija el reparto lineal. No incluye intereses ni comisiones de la financiación ni imprevistos de obra (conviene reservar un 10 %). El coste de obra procede del presupuesto del modelo 3D, con mediciones del modelo y precios de la Base de Precios de la Junta de Extremadura y estimados.',186),12,yy);
    foot();
    doc.addPage(); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(...ACC); doc.text('Planificación del proyecto y de la obra',12,18); doc.setTextColor(0); doc.setFont('helvetica','normal');
    {const sv=fGantt(R,true), gh=fGantt.h, img=await svgPng(sv,660,gh), hm=186*gh/660; doc.addImage(img,'PNG',12,23,186,hm);
     tbl(23+hm+5,['Fase','Inicio','Fin','Duración'],fPlan(R).L.map(r=>[r.n,fDate(Math.floor(r.s)),fDate(Math.max(Math.floor(r.s),Math.ceil(r.e)-1)),fmt(r.e-r.s,1)+' meses']),{1:{cellWidth:24},2:{cellWidth:24},3:{cellWidth:24,halign:'right'}});}
    if(R.O.src==='of'){doc.addPage(); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(...ACC); doc.text('Coste de la obra por capítulos: lote, estado y oferta',12,18); doc.setTextColor(0); doc.setFont('helvetica','normal');
      const C=licChapters(); tbl(23,['Capítulo','Lote','Estado','Licitante','Sin IVA','Con IVA'],C.map(x=>[x.c+' · '+x.n,x.lote,ESTL[x.st],x.lic,eur(x.pec),eur(x.tot)]).concat([[{content:'Total de la obra',colSpan:4,styles:{fontStyle:'bold'}},{content:eur(C.reduce((a,x)=>a+x.pec,0)),styles:{fontStyle:'bold'}},{content:eur(C.reduce((a,x)=>a+x.tot,0)),styles:{fontStyle:'bold'}}]]),
        {0:{cellWidth:46},1:{cellWidth:40,fontSize:6.8},2:{cellWidth:20},3:{cellWidth:'auto'},4:{cellWidth:22,halign:'right'},5:{cellWidth:22,halign:'right'}});}
    if(SCN.length){doc.addPage(); doc.setFont('helvetica','bold'); doc.setFontSize(12); doc.setTextColor(...ACC); doc.text('Comparación de escenarios',12,18); doc.setTextColor(0); doc.setFont('helvetica','normal');
      const cur=scnMetrics(R,FS), cols=SCN.map(sc=>scnMetrics(scnEval(sc),{...FDEF(),...sc.fs}));
      tbl(23,['','Actual',...SCN.map(sc=>sc.n)],cur.map((r,i)=>[r[0],r[1],...cols.map(c=>c[i][1])]),{0:{cellWidth:46,fontStyle:'bold'}});}
    pdfMsg('Guardando…');
    const blob=doc.output('blob'), d=new Date(), p=n=>String(n).padStart(2,'0'), fname=`${FN}_informe_financiero_${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}.pdf`;
    if(PDFX.collect){PDFX.collect.push({fname,blob}); return;}
    let dl=PDFX.dl; if(!dl&&window.claude&&window.claude.use){try{dl=await window.claude.use('downloads');}catch(e){}}
    if(dl) await dl.save({filename:fname,data:blob});
    else {const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);}
  }catch(e){ if(e&&e.code!=='declined') alertBox('No se pudo generar o guardar el informe financiero: '+(e.message||e.code||e)); }
  finally{ pdfMsg(null); PDFX.busy=false; }}


async function exportFinXlsx(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando la hoja de cálculo…');
  try{const X=await xlsxLib(), wb=X.utils.book_new(), R=fCalc(), need=R.base.neg.length?-R.base.min.S:0;
    // flujo mensual con acumulados y saldo en fórmulas
    const F=[['Flujo de caja mensual · C/ Cerrillo 24 · Cabeza del Buey'],[],['Mes','Fecha','Hitos','Gastos','Ingresos','Gasto acumulado','Ingreso acumulado','Saldo de caja']], f0=F.length+1;
    R.rows.forEach((r,k)=>{const rr=F.length+1; F.push([r.m,fDate(r.m),r.hit.join(' · '),xc(r.g,XE),xc(r.i,XE),xf(k?`F${rr-1}+D${rr}`:`D${rr}`,r.G),xf(k?`G${rr-1}+E${rr}`:`E${rr}`,r.I),xf(`G${rr}-F${rr}`,r.S)]);});
    const f1=F.length; F.push([]); F.push(['','','Totales',xf(`SUM(D${f0}:D${f1})`,R.G),xf(`SUM(E${f0}:E${f1})`,R.I),'','',xf(`MIN(H${f0}:H${f1})`,R.min.S)]);
    const wf=X.utils.aoa_to_sheet(F); wf['!cols']=[{wch:5},{wch:10},{wch:62},{wch:14},{wch:14},{wch:16},{wch:16},{wch:15}];
    // resumen
    const S=[['Estudio financiero de la promoción'],['Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey (Badajoz) · '+new Date().toLocaleDateString('es-ES')],[],
      ['Origen del coste de obra',R.O.src==='of'?R.O.of.n:R.O.src==='man'?'Importe introducido a mano':(FS.scope==='min'?'Punto mínimo habitable (presupuesto del modelo)':FS.scope==='noext'?'Completo sin exterior (presupuesto del modelo)':'Presupuesto completo del modelo')],
      ['Coste de la obra con IVA',xc(R.T,XE)],['Gastos totales',xf(`'Flujo mensual'!D${f1+2}`,R.G)],['Ingresos previstos',xf(`'Flujo mensual'!E${f1+2}`,R.I)],
      ['Saldo mínimo de caja',xf(`'Flujo mensual'!H${f1+2}`,R.min.S)],['Mes del saldo mínimo',fDate(R.min.m)],['Déficit con la financiación prevista',xf(`MAX(0,-B8)`,R.neg.length?-R.min.S:0)],
      ['Conclusión',fConcl(R).replace(/<[^>]+>/g,'')],['Imprevistos de obra',xc(R.Timp,XE)],['Déficit sin financiación adicional',xc(need,XE)],['Financiación externa del proyecto',xc(fExt(R).total,XE)],['Modalidad de la financiación externa',fExt(R).tipo],['Crédito puente (límite)',R.pu&&R.pu.used?xc(R.pu.lim,XE):'—'],['Coste de la financiación',xc(R.fcost,XE)],['Cuota del préstamo autopromotor (mensual)',R.auto?xc(R.auto.cuota,XE):'—'],[],
      ['Hitos','Fecha'],...Object.entries(R.A).map(([k,m])=>[FANCH[k],fDate(m)]),[]];
    for(const [t,lab,T] of [['g','Gastos por conceptos',R.G],['i','Ingresos por conceptos',R.I]]){S.push([lab,'Fecha','Importe','%']); const a0=S.length+1;
      for(const o of fGroups(R,t)){const rr=S.length+1; S.push([o.n,o.m0===o.m1?fDate(o.m0):fDate(o.m0)+' – '+fDate(o.m1),xc(o.v,XE),xf(`C${rr}/SUM(C$${a0}:C$${a0+fGroups(R,t).length-1})*100`,T?o.v/T*100:0,XP)]);}
      S.push(['Total','',xf(`SUM(C${a0}:C${S.length})`,T)]); S.push([]);}
    const wsS=X.utils.aoa_to_sheet(S); wsS['!cols']=[{wch:52},{wch:44},{wch:15},{wch:9}];
    // pagos y cobros
    const P=[['Pagos y cobros por fecha'],[],['Mes','Fecha','Concepto','Gasto','Ingreso']], p0=P.length+1;
    for(const e of R.ev) P.push([e.m,fDate(e.m),e.n,e.t==='g'?xc(e.v,XE):'',e.t==='i'?xc(e.v,XE):'']);
    P.push(['','','Totales',xf(`SUM(D${p0}:D${P.length})`,R.G),xf(`SUM(E${p0}:E${P.length})`,R.I)]);
    const wp=X.utils.aoa_to_sheet(P); wp['!cols']=[{wch:5},{wch:10},{wch:88},{wch:14},{wch:14}];
    // parámetros
    const Q=[['Parámetros del estudio'],[],['Encargo del proyecto',FS.start],['Encargo → solicitud de licencia (meses)',FS.a],['Solicitud → concesión de licencia (meses)',FS.b],['Licencia → inicio de obra (meses)',FS.c],
      ['Duración de la obra (meses)',FS.D],['Desfase de pago de certificaciones (meses)',FS.lag],['Anticipo de obra (%)',+FS.ant],['Reparto de certificaciones',FS.curve==='lin'?'Lineal':'Curva en S'],
      ['Honorarios de proyecto y dirección (€)',xc(+FS.hon,XE)],[],['Concepto','Tipo','Importe o %','Referencia','± meses'],
      ...FS.gastos.map(g=>[g.n,'Gasto',g.p!=null?(+g.p)+' % de honorarios':xc(+g.v,XE),FANCH[g.k],g.o|0]),...FS.ingresos.map(g=>[g.n,'Ingreso',xc(+g.v,XE),FANCH[g.k],g.o|0]),...(FS.rec||[]).map(r=>[r.n,'Ingreso recurrente'+(r.mo&&r.mo.length&&r.mo.length<12?' ('+fMoTxt(r.mo)+')':' (todos los meses)'),xc(+r.v||0,XE),'desde '+(r.d||'—'),r.h?'hasta '+r.h:'hasta el final']),...(FS.grec||[]).map(g=>[g.n,'Gasto recurrente ('+fMoTxt(g.mo||[])+')',xc(+g.v||0,XE),'desde '+(g.d||'—'),g.h?'hasta '+g.h:'hasta el final']),['Remanente deseado al fin de obra','Objetivo',xc(+FS.rem||0,XE),'',''],['Préstamo autopromotor necesario para ese remanente','Cálculo',xc(fNeed().X||0,XE),'','']];
    const wq=X.utils.aoa_to_sheet(Q); wq['!cols']=[{wch:52},{wch:10},{wch:22},{wch:24},{wch:9}];
    X.utils.book_append_sheet(wb,wsS,'Resumen'); X.utils.book_append_sheet(wb,wf,'Flujo mensual'); X.utils.book_append_sheet(wb,wp,'Pagos y cobros'); X.utils.book_append_sheet(wb,wq,'Parámetros');
    {const G=[['Planificación del proyecto y de la obra'],[],['Fase','Inicio','Fin','Duración (meses)']]; for(const r of fPlan(R).L) G.push([r.n,fDate(Math.floor(r.s)),fDate(Math.max(Math.floor(r.s),Math.ceil(r.e)-1)),xc(Math.round((r.e-r.s)*10)/10,'0.0')]);
      const wg=X.utils.aoa_to_sheet(G); wg['!cols']=[{wch:48},{wch:11},{wch:11},{wch:16}]; X.utils.book_append_sheet(wb,wg,'Planificación');}
    if(R.O.src==='of'){const C=licChapters(), Q=[['Coste de la obra por capítulos'],[],['Capítulo','Lote','Estado','Licitante','Sin IVA','IVA','Con IVA']], q0=Q.length+1;
      for(const x of C){const rr=Q.length+1; Q.push([x.c+' · '+x.n,x.lote,ESTL[x.st],x.lic,xc(x.pec,XE),xc(x.iva,XE),xf(`E${rr}+F${rr}`,x.tot)]);}
      Q.push(['Total','','','',xf(`SUM(E${q0}:E${Q.length})`),xf(`SUM(F${q0}:F${Q.length})`),xf(`SUM(G${q0}:G${Q.length})`)]);
      const wq2=X.utils.aoa_to_sheet(Q); wq2['!cols']=[{wch:44},{wch:40},{wch:13},{wch:26},{wch:14},{wch:13},{wch:14}]; X.utils.book_append_sheet(wb,wq2,'Obra por capítulos');}
    if(SCN.length){const cur=scnMetrics(R,FS), cols=SCN.map(sc=>scnMetrics(scnEval(sc),{...FDEF(),...sc.fs})), E=[['Comparación de escenarios'],[],['','Actual',...SCN.map(sc=>sc.n)],...cur.map((r,i)=>[r[0],r[1],...cols.map(c=>c[i][1])])];
      const we=X.utils.aoa_to_sheet(E); we['!cols']=[{wch:34},...Array(SCN.length+1).fill({wch:22})]; X.utils.book_append_sheet(wb,we,'Escenarios');}
    if(OFS.ofs.length) X.utils.book_append_sheet(wb,ofSheet(X),'Licitación');
    X.utils.book_append_sheet(wb,budSheet(X,BMODES[FS.scope]?FS.scope:'full'),'Presupuesto');
    const out=X.write(wb,{bookType:'xlsx',type:'array'}); pdfMsg(null);
    await saveFile(`${FN}_estudio_financiero_${xStamp()}.xlsx`,new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'.xlsx');}
  catch(e){alertBox('No se pudo crear la hoja de cálculo: '+(e.message||e));}
  finally{pdfMsg(null); PDFX.busy=false;}}
// ===== FIN DEL MÓDULO DE FINANCIACIÓN =====
// superficies de las pestañas, también desde el modelo
function svgPng(svg,w,h,k=3){return new Promise((ok,ko)=>{const img=new Image(); img.onload=()=>{const c=document.createElement('canvas'); c.width=w*k; c.height=h*k; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height); ok(c.toDataURL('image/png'));};
  img.onerror=()=>ko(new Error('No se pudo dibujar la gráfica')); img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);});}
function pfClean(src){return String(src).replace(/<!-- frame-runtime -->[\s\S]*?<!-- \/frame-runtime -->/,"").replace(/(<html[^>]*?)\s+data-theme="[^"]*"/,"$1").replace(/(<html[^>]*?)\s+style="color-scheme:[^"]*"/,"$1");}
document.querySelector('.tab[data-k=pb] span').textContent=`${fmt(BM.pb,0)} m² · cochera, salón, cocina y dormitorio`;
document.querySelector('.tab[data-k=pa] span').textContent=`${fmt(PA_CONS(),0)} m² bajo cubierta`; INFO.pb.t=`Planta baja · ${fmt(BM.pb,0)} m²`; INFO.pa.t=`Altillo · ${fmt(PA_CONS(),0)} m²`;
// ---------- simulador solar (Cabeza del Buey, 38,72° N, 5,22° O · hora oficial peninsular con horario de verano) ----------
const SUN={lat:SITE_LL[0]*Math.PI/180, lon:SITE_LL[1], year:new Date().getFullYear(), play:false};
const R2D=180/Math.PI, cl=(v,a,b)=>Math.min(b,Math.max(a,v)), sst=(a,b,v)=>{const t=cl((v-a)/(b-a),0,1); return t*t*(3-2*t);};
function lastSunday(y,m){const d=new Date(Date.UTC(y,m+1,0)); return d.getUTCDate()-d.getUTCDay();}   // m: 0-11
function dayInfo(N){const d=new Date(Date.UTC(SUN.year,0,N)), m=d.getUTCMonth(), day=d.getUTCDate();
  const dst=(m>2&&m<9)||(m===2&&day>=lastSunday(SUN.year,2))||(m===9&&day<lastSunday(SUN.year,9));
  const g=2*Math.PI/365*(N-1);
  const eot=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));          // minutos
  const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  return {d,dst,tz:dst?2:1,eot,dec};}
function sunAt(N,h){const I=dayInfo(N), solarMin=(h-I.tz)*60+4*SUN.lon+I.eot, H=(solarMin/4-180)*Math.PI/180, f=SUN.lat, de=I.dec;
  const se=Math.sin(f)*Math.sin(de)+Math.cos(f)*Math.cos(de)*Math.cos(H), el=Math.asin(cl(se,-1,1));
  const az=Math.atan2(-Math.sin(H)*Math.cos(de),Math.sin(de)*Math.cos(f)-Math.cos(de)*Math.sin(f)*Math.cos(H));   // desde el norte, hacia el este
  const c0=(Math.sin(-0.833*Math.PI/180)-Math.sin(f)*Math.sin(de))/(Math.cos(f)*Math.cos(de)), noon=12+I.tz-(4*SUN.lon+I.eot)/60;
  const H0=Math.abs(c0)<=1?Math.acos(c0)*R2D/15:null;
  return {el,az,I,rise:H0==null?null:noon-H0,set:H0==null?null:noon+H0,noon};}
const hhmm=h=>{h=((h%24)+24)%24; const m=Math.round(h*60); return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
const DIRS=['N','NE','E','SE','S','SO','O','NO'];
const SC=c=>new THREE.Color(c), lerpC=(a,b,t)=>a.clone().lerp(b,cl(t,0,1));
const SKY={dayTop:SC('#3d74c0'),dayHor:SC('#d3e1ec'),dayBot:SC('#8b8270'),setTop:SC('#4c5f92'),setHor:SC('#f0a86e'),nightTop:SC('#070d1c'),nightHor:SC('#18223a'),nightBot:SC('#0d0f14'),
  sunHigh:SC('#fff0d8'),sunLow:SC('#ff8a3d'),hemiDay:SC('#dfeaff'),hemiNight:SC('#30405f')};
let envDirty=false, envLast=0;
function setSun(){const N=+$('sunD').value, h=+$('sunH').value, S=sunAt(N,h), se=Math.sin(S.el);
  // dirección en el modelo: el norte es −Z girado SAT.th (como la flecha del norte)
  const th=SAT.th, north=new THREE.Vector3(-Math.sin(th),0,-Math.cos(th)), east=new THREE.Vector3(Math.cos(th),0,-Math.sin(th));
  const dir=north.multiplyScalar(Math.cos(S.el)*Math.cos(S.az)).add(east.multiplyScalar(Math.cos(S.el)*Math.sin(S.az))); dir.y=se; dir.normalize();
  skyU.sun.value.copy(dir); sun.position.copy(dir).multiplyScalar(40).add(sun.target.position);
  const day=sst(-0.12,0.03,se), warm=1-sst(0.03,0.4,se);
  sun.intensity=3.6*sst(-0.01,0.18,se)*(0.85+0.15*sst(0.2,0.8,se)); sun.color.copy(lerpC(SKY.sunLow,SKY.sunHigh,sst(0.03,0.45,se))); sun.castShadow=se>-0.01&&$('sh').checked;
  skyU.top.value.copy(lerpC(SKY.nightTop,lerpC(SKY.dayTop,SKY.setTop,warm*0.6),day));
  skyU.hor.value.copy(lerpC(SKY.nightHor,lerpC(SKY.dayHor,SKY.setHor,warm*0.75),day));
  skyU.bot.value.copy(lerpC(SKY.nightBot,SKY.dayBot,day));
  scene.fog.color.copy(skyU.hor.value); scene.background.copy(skyU.hor.value);
  hemi.intensity=0.20+0.60*day; hemi.color.copy(lerpC(SKY.hemiNight,SKY.hemiDay,day));
  renderer.toneMappingExposure=1.12+0.3*(1-day);
  envDirty=true; setExtK(day);
  const d=S.I.d; $('sunDv').textContent=d.getUTCDate()+' '+['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][d.getUTCMonth()];
  $('sunHv').textContent=hhmm(h);
  const azN=((S.az*R2D)%360+360)%360;
  $('sunR').textContent=(S.el>0?`Altura del sol ${fmt(S.el*R2D,1)}° · azimut ${fmt(azN,0)}° (${DIRS[Math.round(azN/45)%8]})`:'Sol bajo el horizonte')+
    (S.rise!=null?` · sale ${hhmm(S.rise)}, mediodía solar ${hhmm(S.noon)}, se pone ${hhmm(S.set)}`:'')+` · hora ${S.I.dst?'de verano (UTC+2)':'de invierno (UTC+1)'}`+(typeof HID_READY!=='undefined'&&HID_READY?fvNowTxt(N,h):'');} window.__sunOK=true;
$('sh').onchange=setSun;   // activar o quitar las sombras arrojadas por el sol
for(const id of ['sunD','sunH']){$(id).addEventListener('input',setSun); $(id).addEventListener('change',()=>{if(WALK.on) $(id).blur();});}   // en el paseo, las teclas vuelven a mover al visitante
document.querySelectorAll('[data-sd]').forEach(b=>b.onclick=()=>{$('sunD').value=b.dataset.sd; setSun();});
$('sunNow').onclick=()=>{const n=new Date(), s0=Date.UTC(n.getFullYear(),0,1), N=Math.floor((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-s0)/864e5)+1;
  $('sunD').value=Math.min(365,N); const I=dayInfo(N); $('sunH').value=cl(n.getUTCHours()+n.getUTCMinutes()/60+I.tz,4,23.5); setSun();};
$('sunPlay').onclick=()=>{SUN.play=!SUN.play; $('sunPlay').setAttribute('aria-pressed',SUN.play); $('sunPlay').textContent=SUN.play?'Pausar':'Animar el día';
  if(SUN.play){const S=sunAt(+$('sunD').value,+$('sunH').value); if(S.set!=null&&+$('sunH').value>=S.set+0.5) $('sunH').value=Math.max(4,(S.rise||6)-0.5);}};
function sunTick(dt,t){if(SUN.play){let h=+$('sunH').value+dt*1.2; if(h>23.5) h=4; $('sunH').value=h; setSun();}
  if(envDirty&&t-envLast>150){updateEnv(); envDirty=false; envLast=t;}}
{const n=new Date(); $('sunD').value=Math.min(365,Math.floor((Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())-Date.UTC(n.getFullYear(),0,1))/864e5)+1);}   // hoy, a las 13:00
setSun();
let start=location.hash.slice(1); if(!INFO[start]){try{start=localStorage.getItem('rc24v-tab')}catch(e){} if(!INFO[start]) start='all';}
resize(); setView('iso'); setDoors(); setGarage(); placeSat(); setCutDefault(start); select(start);
let lastT=0;
// ---- rendimiento (sin cambiar lo que se ve) ----
// 1) las sombras del sol solo se recalculan cuando algo cambia (el sol, un botón, un control) y no en cada fotograma: la cámara del sol es fija, así que girar la vista no las altera
// 2) en reposo (sin tocar nada y sin animaciones en marcha) se redibuja a ~4 fps en lugar de 60; al interactuar vuelve a ir a pleno ritmo
const PERF={lastIn:performance.now(), shDirty:6, lastIdle:0, lastSh:0, inLoop:false};
renderer.shadowMap.autoUpdate=false; renderer.shadowMap.needsUpdate=true;
{const poke=e=>{PERF.lastIn=performance.now(); if(e&&e.target===canvas&&!MZ.on&&/^(pointer|touch|wheel)/.test(e.type)) return; if(e&&e.type==='pointermove'&&!e.buttons) return; PERF.shDirty=Math.max(PERF.shDirty,4); BT.dirty=true;};   // girar la vista no cambia el modelo: ni sombras ni lotes
 for(const ev of ['pointerdown','pointerup','pointermove','wheel','keydown','keyup','click','input','change','touchstart','touchmove','resize']) window.addEventListener(ev,poke,{capture:true,passive:true});}
// ===== Rendimiento: agrupado de piezas fijas. Las mallas originales siguen intactas (medir, cortar, exportar y los PDF usan las originales);
// en pantalla se dibujan fundidas por material. Capa 5: originales sustituidas · capa 6: mallas fundidas. Lo que se mueve o cambia se detecta y se saca del grupo.
const BT={g:new THREE.Group(),on:false,map:new Map(),src:new Map(),last:0,t0:performance.now(),n:0};
BT.g.name='lotes'; BT.g.visible=false; BT.g.matrixWorldAutoUpdate=false; scene.add(BT.g);
{const io=THREE.Raycaster.prototype.intersectObjects, i1=THREE.Raycaster.prototype.intersectObject;
 THREE.Raycaster.prototype.intersectObjects=function(...a){this.layers.enable(5); return io.apply(this,a);}; THREE.Raycaster.prototype.intersectObject=function(...a){this.layers.enable(5); return i1.apply(this,a);};}
BT.ids=new WeakMap(); BT.nid=1; BT.id=o=>{let i=BT.ids.get(o); if(!i){i=BT.nid++; BT.ids.set(o,i);} return i;};
const BT_TEX=['map','normalMap','roughnessMap','metalnessMap','emissiveMap','bumpMap','alphaMap','aoMap','clearcoatNormalMap'];
function btMatKey(m){   // dos materiales con los mismos valores comparten lote
  let k=m.type+'|'+m.side+'|'+m.transparent+'|'+m.opacity+'|'+m.depthWrite+'|'+m.visible+'|'+m.vertexColors+'|'+m.flatShading+'|'+m.toneMapped+'|'+m.fog+'|'+m.blending+'|'+m.alphaTest+'|'+m.polygonOffset+m.polygonOffsetFactor;
  if(m.color) k+='c'+m.color.getHex(); if(m.emissive) k+='e'+m.emissive.getHex()+'_'+m.emissiveIntensity; k+=(m.defines&&'SIN_PUNTOS' in m.defines?'~':'')+'|'+m.roughness+'|'+m.metalness+'|'+m.envMapIntensity+'|'+m.clearcoat+'|'+m.clearcoatRoughness+'|'+m.transmission+'|'+m.reflectivity+'|'+m.ior+'|'+m.sheen+'|'+m.iridescence+'|'+m.clipShadows;
  for(const t of BT_TEX) if(m[t]) k+=t+BT.id(m[t]); if(m.clippingPlanes) for(const p of m.clippingPlanes) k+='p'+BT.id(p);
  if(Object.prototype.hasOwnProperty.call(m,'onBeforeCompile')) k+='m'+BT.id(m);   // con sombreador propio: solo consigo mismo
  return k;}
const BT_AT=new Set(['position','normal','uv','uv1','uv2']);
function btOK(o,inNb){const g=o.geometry, m=o.material; if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||o.isBatchedMesh||Array.isArray(m)||!m||!g||!g.attributes||!g.attributes.position||!g.attributes.normal||g.morphAttributes&&g.morphAttributes.position) return false;
  if(m.isShaderMaterial||m.isMeshBasicMaterial||m.vertexColors||(m.transparent&&!inNb)||m.transmission>0||o.customDepthMaterial||o.onBeforeRender!==THREE.Object3D.prototype.onBeforeRender) return false;
  if(g.drawRange.start!==0||g.drawRange.count!==Infinity||g.attributes.position.count>120000||g.attributes.position.isInterleavedBufferAttribute) return false;
  for(const a in g.attributes) if(!BT_AT.has(a)) return false; const w=o.matrixWorld.elements; return Math.abs(w[15]-1)<1e-6;}
function btMerge(L,m){const uv=BT_TEX.some(t=>m[t])||Object.prototype.hasOwnProperty.call(m,'onBeforeCompile'); let nv=0,ni=0; for(const o of L){const g=o.geometry; nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count;}
  const P=new Float32Array(nv*3), N=new Float32Array(nv*3), U=uv?new Float32Array(nv*2):null, I=nv>65535?new Uint32Array(ni):new Uint16Array(ni), nm=new THREE.Matrix3(); let v=0,q=0;
  for(const o of L){const g=o.geometry, p=g.attributes.position, n=g.attributes.normal, t=g.attributes.uv, e=o.matrixWorld.elements, c=p.count, flip=o.matrixWorld.determinant()<0; nm.getNormalMatrix(o.matrixWorld); const k=nm.elements;
   for(let i=0;i<c;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=(v+i)*3; P[a]=e[0]*x+e[4]*y+e[8]*z+e[12]; P[a+1]=e[1]*x+e[5]*y+e[9]*z+e[13]; P[a+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
    const X=n.getX(i),Y=n.getY(i),Z=n.getZ(i), r=k[0]*X+k[3]*Y+k[6]*Z, s=k[1]*X+k[4]*Y+k[7]*Z, w=k[2]*X+k[5]*Y+k[8]*Z, l=Math.hypot(r,s,w)||1; N[a]=r/l; N[a+1]=s/l; N[a+2]=w/l; if(U&&t){U[(v+i)*2]=t.getX(i); U[(v+i)*2+1]=t.getY(i);}}
   const ix=g.index, cn=ix?ix.count:c; for(let i=0;i<cn;i+=3){const a=ix?ix.getX(i):i, b=ix?ix.getX(i+1):i+1, d=ix?ix.getX(i+2):i+2; I[q++]=v+a; I[q++]=v+(flip?d:b); I[q++]=v+(flip?b:d);} v+=c;}
  const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(P,3)); ge.setAttribute('normal',new THREE.BufferAttribute(N,3)); if(U) ge.setAttribute('uv',new THREE.BufferAttribute(U,2)); ge.setIndex(new THREE.BufferAttribute(I,1)); ge.computeBoundingSphere(); return ge;}
function btSync(){   // recorre el modelo, detecta cambios y rehace solo los lotes afectados
  root.matrixWorldAutoUpdate=true; scene.updateMatrixWorld(); const B=new Map(), mk=new Map(), seen=BT.n+1; BT.n=seen;
  const walk=(o,nb)=>{if(!o.visible) return; if(o===nbG) nb=true; if(o===MZ.g||o.name==='clima') return;
   if(o.isMesh&&o.userData.btDyn){const s=BT.src.get(o), e=o.matrixWorld.elements, pv=o.geometry.attributes.position.version; let ch=s.v!==pv||s.g!==o.geometry; for(let i=0;i<16&&!ch;i++) if(Math.abs(s.m[i]-e[i])>1e-5) ch=true;
    if(ch){s.m.set(e); s.v=pv; s.g=o.geometry; s.t=performance.now();} else if(performance.now()-s.t>2500){o.userData.btDyn=false; s.ch=true;}}   // quieta otra vez: vuelve a su lote
   if(o.isMesh&&!o.userData.btDyn&&(o.layers.mask===1||o.layers.mask===32)&&btOK(o,nb)){
    let s=BT.src.get(o); const e=o.matrixWorld.elements, pv=o.geometry.attributes.position.version; if(!s){s={m:new Float32Array(16),g:o.geometry,v:pv,k:null,n:0}; s.m.set(e); BT.src.set(o,s);}
    else {let ch=s.v!==pv; for(let i=0;i<16&&!ch;i++) if(Math.abs(s.m[i]-e[i])>1e-5) ch=true; if(ch){o.userData.btDyn=true; s.m.set(e); s.v=pv; s.g=o.geometry; s.t=performance.now(); o.layers.set(0); for(const c of o.children) walk(c,nb); return;} if(s.g!==o.geometry){s.g=o.geometry; s.v=pv; s.ch=true;}}
    let k=mk.get(o.material); if(k===undefined){k=btMatKey(o.material); mk.set(o.material,k);}
    const K=k+'|'+o.castShadow+o.receiveShadow+o.renderOrder+(o.material.transparent?'|z'+Math.round(e[14]/10)+(e[12]+CX>3?'b':'a'):''); let b=B.get(K); if(!b){b=[]; B.set(K,b);} b.push(o);}
   for(const c of o.children) walk(c,nb);};
  walk(root,false);
  for(const [K,L] of B){const old=BT.map.get(K); let same=old&&old.L.length===L.length; if(same) for(let i=0;i<L.length;i++){if(old.L[i]!==L[i]||BT.src.get(L[i]).ch){same=false; break;}} if(same) continue;
   if(old){if(old.mesh){BT.g.remove(old.mesh); old.mesh.geometry.dispose();} for(const o of old.L) if(o.layers.mask===32) o.layers.set(0);}
   if(L.length<2){BT.map.set(K,{L,mesh:null}); continue;}
   const f=L[0], me=new THREE.Mesh(btMerge(L,f.material),f.material); me.castShadow=f.castShadow; me.receiveShadow=f.receiveShadow; me.renderOrder=f.renderOrder; {const c=me.geometry.boundingSphere.center.clone(); me.geometry.translate(-c.x,-c.y,-c.z); me.position.copy(c); me.updateMatrix(); me.matrixAutoUpdate=false; me.matrixWorld.copy(me.matrix);} me.layers.set(6); BT.g.add(me); BT.map.set(K,{L,mesh:me});}
  for(const [K,b] of BT.map) if(!B.has(K)){if(b.mesh){BT.g.remove(b.mesh); b.mesh.geometry.dispose();} for(const o of b.L) if(o.layers.mask===32) o.layers.set(0); BT.map.delete(K);}
  for(const b of BT.map.values()) if(b.mesh) for(const o of b.L){o.layers.set(5); BT.src.get(o).ch=false;}
  BT.on=true;}
// ===== Rendimiento: resolución adaptativa. Al mover la vista baja lo justo para mantener la fluidez; al soltar, se redibuja nítida =====
const DPR={rest:Math.min(devicePixelRatio,LOW?1.75:2),k:LOW?0.7:1,cur:0,mv:false,ema:0,last:0,tm:0};
function dprSet(r){r=Math.round(r*100)/100; if(Math.abs(r-DPR.cur)<0.02) return; DPR.cur=r; renderer.setPixelRatio(r);}
function dprTick(moving,now){if(moving){if(!DPR.mv){DPR.mv=true; DPR.last=0; DPR.n=0;} DPR.tm=now;
   if(DPR.last){const d=now-DPR.last; if(d<400){DPR.ema=DPR.ema?DPR.ema*0.85+d*0.15:d; if(++DPR.n>8){if(DPR.ema>34&&DPR.k>0.42){DPR.k=Math.max(0.42,DPR.k*0.82); DPR.n=0; DPR.ema=0;} else if(DPR.ema<18.5&&DPR.k<1&&DPR.n>45){DPR.k=Math.min(1,DPR.k*1.12); DPR.n=0; DPR.ema=0;}}}} DPR.last=now;
   dprSet(Math.max(Math.min(DPR.rest,0.65),DPR.rest*DPR.k)); return false;}
  if(DPR.mv&&now-DPR.tm>220){DPR.mv=false; const ch=Math.abs(DPR.cur-DPR.rest)>0.02; dprSet(DPR.rest); return ch;} if(!DPR.mv&&Math.abs(renderer.getPixelRatio()-DPR.rest)>0.02){DPR.cur=0; dprSet(DPR.rest); return true;} return false;}
DPR.cur=renderer.getPixelRatio();
// la calle, los edificios vecinos, el terreno y las cubiertas no reciben luz de los puntos interiores: su sombreador no los calcula
{const L=new Set([TM.roofX,TM.roofZ,TM.earth,TM.asph]); for(const g of [nbG,satG,skinG,ground,fakeStreets]) if(g) g.traverse(o=>{if(o.isMesh) for(const m of [].concat(o.material)) if(m.isMeshStandardMaterial) L.add(m);});
 const inn=new Set(); for(const g of [G.gfurn,G.ufurn,G.tfurn,G.ground,G.upper,extG]) g.traverse(o=>{if(o.isMesh) for(const m of [].concat(o.material)) inn.add(m);});
 for(const m of L) if(!inn.has(m)||m===TM.roofX||m===TM.roofZ){m.defines={...(m.defines||{}),SIN_PUNTOS:''}; m.needsUpdate=true;}}
{const _render=renderer.render.bind(renderer); renderer.render=(sc,cam)=>{const bt=PERF.inLoop&&BT.on&&!(AR&&AR.on)&&sc===scene; if(sc===scene){if(bt){cam.layers.enable(6); cam.layers.disable(5);} else {cam.layers.enable(5); cam.layers.disable(6); root.matrixWorldAutoUpdate=true;} BT.g.visible=bt;} if(!PERF.inLoop) renderer.shadowMap.needsUpdate=true; try{_render(sc,cam);} finally{BT.g.visible=false; if(bt){cam.layers.enable(5); cam.layers.disable(6);}}};}   // capturas para PDF, planos y exportaciones: siempre con sombras al día
const MAIN_LOOP=(t,frame)=>{if(AR&&AR.on){xrTick(t,frame); renderer.shadowMap.needsUpdate=true; PERF.inLoop=true; renderer.render(scene,camera); PERF.inLoop=false; PERF.lastIn=performance.now(); return;}
  const dt=Math.min(0.05,(t-lastT)/1000||0); lastT=t; sunTick(dt,t); catTick(t); TV.tick(t); let moved=false; if(WALK.on) walkStep(dt); else moved=controls.update();
  const now=performance.now(), busy=dprTick(moved||WALK.on||SUN.play,now)||moved||WALK.on||SUN.play||MZ.on||PERF.shDirty>0||now-PERF.lastIn<(LOW?300:1500)||!!(renderer.xr&&renderer.xr.isPresenting);
  if(!busy&&now-PERF.lastIdle<(TV.near()?(LOW?120:60):(LOW?700:250))) return; PERF.lastIdle=now;
  if(performance.now()-BT.t0>900&&(BT.dirty||PERF.shDirty>0||SUN.play||now-BT.last>(moved?4000:1000))&&(!SUN.play||now-BT.last>300)){btSync(); BT.last=now; BT.dirty=false;}
  root.matrixWorldAutoUpdate=!BT.on||WALK.on||PERF.shDirty>0||!moved||CAT.cat.visible;
  if(PERF.shDirty>0||SUN.play||now-PERF.lastSh>(moved||WALK.on?1e9:1500)){renderer.shadowMap.needsUpdate=true; PERF.lastSh=now; if(PERF.shDirty>0) PERF.shDirty--;}
  skyDome.position.copy(camera.position); mzTick(); waterN.offset.set((t*0.000012)%1,(t*0.000007)%1); PERF.inLoop=true; renderer.render(scene,camera); PERF.inLoop=false;};
// el bucle de dibujo no se detiene nunca por un error puntual (zoom, sombras, GPU limitada): se avisa en consola y sigue; si se repite, se aligeran sombras y resolución
{let err=0; const gP=camera.position.clone(), gT=controls.target.clone(); const fin=v=>isFinite(v.x)&&isFinite(v.y)&&isFinite(v.z);
 // los sombreadores se compilan en paralelo antes del primer dibujo, con la página ya viva
 let bootOK=false; {const e=$('boot'), done=()=>{if(bootOK) return; bootOK=true; PERF.lastIn=performance.now(); requestAnimationFrame(()=>requestAnimationFrame(()=>{if(e){e.classList.add('off'); setTimeout(()=>e.remove(),400);}}));}; const x=$('bootT'); if(x) x.textContent='Preparando los materiales';
  setTimeout(done,12000); setTimeout(()=>{try{const g=root.visible, p=renderer.compileAsync(scene,camera); void g; p.then(done,done);}catch(_){done();}},30);}
 renderer.setAnimationLoop((t,frame)=>{if(!bootOK&&!(AR&&AR.on)) return; try{ if(fin(camera.position)&&fin(controls.target)){gP.copy(camera.position); gT.copy(controls.target);} else {camera.position.copy(gP); controls.target.copy(gT); camera.updateMatrixWorld(); controls.update();}
   MAIN_LOOP(t,frame); err=0;}catch(e){PERF.inLoop=false; err++; if(err===1) console.warn('Aviso del dibujo 3D (se sigue dibujando):',e);}});
 const cv=renderer.domElement; cv.addEventListener('webglcontextlost',e=>{e.preventDefault(); console.warn('Se perdió el contexto 3D; se recuperará en cuanto el navegador lo permita');},false);
 cv.addEventListener('webglcontextrestored',()=>{try{renderer.shadowMap.needsUpdate=true; PERF.shDirty=6;}catch(_){}},false);}

// ===================== Exportación a PDF: portada 3D, plantas, alzados, secciones y presupuesto =====================
const PDFX={busy:false, dl:null};
async function climaSrc(fr){if(fr.getAttribute('src')||fr.dataset.on) return; fr.dataset.on='1'; if(!EXPORT_STATE){fr.setAttribute('src','clima_modulo.html'); return;} const t=await libText('clima').catch(()=>null); if(t) fr.srcdoc=t; else fr.setAttribute('src','clima_modulo.html');}   // en el archivo exportado, el módulo de clima va dentro
async function libText(k){if(typeof DecompressionStream==='undefined') return null; const r=await fetch('lib/'+k+'.bin'); if(!r.ok) return null; return await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();}
async function loadScript(src){const t=await libText(src.split('/').pop()).catch(()=>null); if(t){const s=document.createElement('script'); s.textContent=t; document.head.appendChild(s); return;}
  return new Promise((ok,ko)=>{const s=document.createElement('script'); s.src=src; s.onload=ok; s.onerror=()=>ko(new Error('No se pudo cargar '+src)); document.head.appendChild(s);});}
async function pdfLibs(){if(!window.jspdf) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  if(!(window.jspdf.jsPDF.API.autoTable)) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js'); return window.jspdf.jsPDF;}
const pdfWait=()=>new Promise(r=>setTimeout(r,40));
function pdfMsg(t){let o=document.getElementById('pdfOverlay'); if(!o){o=document.createElement('div'); o.id='pdfOverlay';
  o.style.cssText='position:fixed;inset:0;background:rgba(20,22,26,.55);display:flex;align-items:center;justify-content:center;z-index:50;font:14px system-ui,sans-serif';
  o.innerHTML='<div style="background:#fffdf9;border-radius:10px;padding:16px 20px;min-width:260px;box-shadow:0 8px 30px rgba(0,0,0,.25)"><b>Generando PDF</b><div id="pdfOverlayT" style="margin-top:6px;color:#69707a"></div></div>'; document.body.appendChild(o);}
  if(t==null){o.remove(); return;} document.getElementById('pdfOverlayT').textContent=t;}
function snap(cam,w,h,q=0.9){const pr=renderer.getPixelRatio(), old=new THREE.Vector2(); renderer.getSize(old);
  renderer.setPixelRatio(1); renderer.setSize(w,h,false); if(cam.isPerspectiveCamera){cam.aspect=w/h; cam.updateProjectionMatrix();}
  renderer.render(scene,cam); const url=renderer.domElement.toDataURL('image/jpeg',q);
  renderer.setPixelRatio(pr); renderer.setSize(old.x,old.y,false); return url;}
function ortho(w,h,pos,look,up=[0,1,0]){const c=new THREE.OrthographicCamera(-w/2,w/2,h/2,-h/2,0.1,400); c.position.set(...pos); c.up.set(...up); c.lookAt(...look); c.updateMatrixWorld(); return c;}
function pdfState(o){   // o: {tab, cut, up, rf, fu, lb, fl, sat, ed, li, le, sunD, sunH, white}
  for(const k of ['up','rf','fu','lb','fl','sat','ed','li','le']) if(o[k]!=null) $(k).checked=o[k];
  if(o.cut!=null){$('h').value=o.cut; CUTH=+o.cut;}
  if(o.sunD!=null){$('sunD').value=o.sunD; $('sunH').value=o.sunH; setSun(); updateEnv();}
  select(o.tab||'all');
  skyDome.visible=!o.white; scene.fog.near=o.white?1e5:PDFX.fogN; scene.fog.far=o.white?2e5:PDFX.fogF; scene.background=o.white?new THREE.Color('#ffffff'):scene.background;
  // planos, alzados y secciones (fondo blanco): sin sombras del sol ni entorno simulado (calles, aceras, foto aérea, edificios vecinos y terreno exterior)
  if(o.white){if(PDFX.sh==null) PDFX.sh=sun.castShadow; sun.castShadow=false; for(const g of [nbG,fakeStreets,skinG,satG,northG,ground]) if(g) g.visible=false;}
  else if(PDFX.sh!=null){sun.castShadow=PDFX.sh; PDFX.sh=null;}}
// ---------- presupuesto de ejecución en PDF propio (A4 vertical): completo y punto mínimo habitable ----------
async function exportBudPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el presupuesto…');
  try{const jsPDF=await pdfLibs(), doc=new jsPDF({unit:'mm',format:'a4',compress:true}), ACC=[181,86,31], today=new Date().toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});
    const TITLE='Vivienda con cochera entre medianeras', ADDR=SITE_T+' (Badajoz)'; let pg=0;
    // ---------- presupuesto (A4 vertical) ----------
    const budPDF=(R,title,intro)=>{if(pg++) doc.addPage('a4','portrait');
    doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.text(title,15,20);
    doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(90);
    doc.text(TITLE+' · '+ADDR,15,26); doc.text(`Base de Precios de la Construcción de la Junta de Extremadura en ${R.nJx} de ${R.nAll} partidas; el resto, estimadas. El macetón y el mobiliario del patio quedan fuera del presupuesto. Actualización aplicada: ${fmt(bPct.act,1)} %. ${today}.`,15,31,{maxWidth:180});
    let sy=38; if(intro){doc.setTextColor(60); const ln=doc.splitTextToSize(intro,182); doc.text(ln,15,37); sy=39+ln.length*3.9;}
    doc.setTextColor(0);
    const body=[]; for(const c of R.ch){body.push([{content:c.c+'  '+c.name.toUpperCase(),colSpan:6,styles:{fontStyle:'bold',fillColor:[246,240,232]}},{content:eur(c.t),styles:{fontStyle:'bold',halign:'right',fillColor:[246,240,232]}}]);
      for(const r of c.rows) body.push([r.c,r.jx||'estimado',r.d,r.u,fmt(r.q),fmt(r.pr),eur(r.imp)]);}
    doc.autoTable({startY:sy,head:[['Código','Ref. JUNTAEX','Partida','Ud','Medición','Precio €','Importe']],body,theme:'grid',
      styles:{font:'helvetica',fontSize:7.2,cellPadding:1.3,lineColor:[220,214,205],lineWidth:0.1,valign:'top'},headStyles:{fillColor:ACC,textColor:255,fontSize:7.5},
      columnStyles:{0:{cellWidth:13},1:{cellWidth:20,fontSize:6.5},2:{cellWidth:'auto'},3:{cellWidth:9,halign:'center'},4:{cellWidth:16,halign:'right'},5:{cellWidth:16,halign:'right'},6:{cellWidth:22,halign:'right'}},
      margin:{left:12,right:12,top:14,bottom:14},
      didDrawPage:d=>{doc.setFontSize(7); doc.setTextColor(120); doc.text(TITLE+' · '+title,12,290); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,198,290,{align:'right'}); doc.setTextColor(0);}});
    let y=doc.lastAutoTable.finalY+8; if(y>230){doc.addPage('a4','portrait'); y=20;}
    doc.autoTable({startY:y,theme:'plain',styles:{fontSize:9.5,cellPadding:1.6},columnStyles:{1:{halign:'right',cellWidth:45}},margin:{left:70,right:12},
      body:[[{content:'Presupuesto de ejecución material (PEM)',styles:{fontStyle:'bold'}},{content:eur(R.pem),styles:{fontStyle:'bold'}}],
        [`Gastos generales (${fmt(bPct.gg,1)} %)`,eur(R.gg)],[`Beneficio industrial (${fmt(bPct.bi,1)} %)`,eur(R.bi)],
        [{content:'Presupuesto de ejecución por contrata, sin IVA',styles:{fontStyle:'bold'}},{content:eur(R.pec),styles:{fontStyle:'bold'}}],
        [`IVA (${fmt(bPct.iva,0)} %)`,eur(R.iva)],
        [{content:R.mode==='min'?'TOTAL PUNTO MÍNIMO HABITABLE CON IVA':'TOTAL CON IVA',styles:{fontStyle:'bold',fontSize:11,fillColor:[255,247,241]}},{content:eur(R.tot),styles:{fontStyle:'bold',fontSize:11,fillColor:[255,247,241]}}]]});
    y=doc.lastAutoTable.finalY+6; doc.setFontSize(8); doc.setTextColor(90);
    doc.text(`Superficie construida medida en el modelo: ${fmt(BM.built,1)} m² (planta baja ${fmt(BM.pb,1)} m², altillo ${fmt(PA_CONS(),1)} m²) · ${fmt(R.tot/BM.built,0)} €/m² contrata con IVA${R.mode==='min'?' sobre la superficie total':''}.`,12,y,{maxWidth:186});
    doc.text('No incluye derribos, mobiliario suelto, honorarios técnicos, licencia e ICIO, acometidas de compañías ni imprevistos.',12,y+5,{maxWidth:186}); doc.setTextColor(0);};
    {const RF=bCalc('full'), RN=bCalc('noext'), RM=bCalc('min'); budPDF(RF,'Presupuesto de ejecución',null);
    pdfMsg('Completo sin exterior…'); await pdfWait();
    budPDF(RN,'Presupuesto completo sin exterior','La vivienda completa con su mobiliario y los muros del patio, sin toldo ni solado del patio. Respecto al completo son '+eur(RF.tot-RN.tot)+' menos con IVA.');
    pdfMsg('Punto mínimo habitable…'); await pdfWait();
    budPDF(RM,'Punto mínimo habitable','Mínimo para habitar la vivienda y terminar el resto más adelante: planta baja terminada con todas sus instalaciones, cocina y baños; altillo con losa de hormigón, escalera y barandilla, sin pavimento ni pintura; sin fotovoltaica ni toldo. Para terminar la vivienda faltarían '+eur(RF.tot-RM.tot)+' con IVA.');}

    pdfMsg(null); await saveFile(`${FN}_presupuesto_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF del presupuesto: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
async function exportPDF(){
  if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Cargando librerías…');
  // guardar el estado de la vista para restaurarlo al acabar
  const ids=['up','rf','fu','lb','fl','sat','ed','li','le'], saved={tab, cut:$('h').value, sunD:$('sunD').value, sunH:$('sunH').value, play:SUN.play,
    chk:Object.fromEntries(ids.map(k=>[k,$(k).checked])), bg:scene.background.clone(), cam:camera.position.clone(), tgt:controls.target.clone()};
  PDFX.fogN=scene.fog.near; PDFX.fogF=scene.fog.far; SUN.play=false;
  try{
    const jsPDF=await pdfLibs();
    const doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a3',compress:true});
    const today=new Date().toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'});
    const TITLE='Vivienda con cochera entre medianeras', ADDR=SITE_T+' (Badajoz)';
    const INS=!HIDE.includes('ins'), SHEETS=['Portada','Planta baja','Planta baja acotada','Altillo','Altillo acotado','Cubiertas','Alzados a calle y patio','Alzados laterales','Secciones',
      'Estructura · cimentación','Estructura · altillo','Estructura · cubierta','Cercha central','Detalles de estructura','Cuadro de muros y pilares','Cuadro de cimentación',
      ...(INS?['Electricidad · planta baja','Electricidad · altillo','Fontanería','Calefacción','Saneamiento','Climatización y fotovoltaica','Esquema unifilar']:[])]; let sheetN=0; const total=SHEETS.length;
    const ACC=[181,86,31];
    function frame(title,scale){sheetN++; doc.setDrawColor(40); doc.setLineWidth(0.5); doc.rect(10,10,400,277);
      // cajetín
      const x=262,y=252,w=148,h=35; doc.setLineWidth(0.3); doc.rect(x,y,w,h); doc.line(x,y+11,x+w,y+11); doc.line(x,y+23,x+w,y+23); doc.line(x+100,y+11,x+100,y+h);
      doc.setFont('helvetica','bold'); doc.setFontSize(10); doc.text(TITLE,x+3,y+5); doc.setFont('helvetica','normal'); doc.setFontSize(7.5); doc.text(ADDR,x+3,y+9.2);
      doc.setFontSize(7); doc.setTextColor(110); doc.text('PLANO',x+3,y+14.5); doc.text('ESCALA',x+103,y+14.5); doc.text('FECHA',x+3,y+26.5); doc.text('HOJA',x+103,y+26.5); doc.setTextColor(0);
      doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.text(title,x+3,y+20.5); doc.text(scale,x+103,y+20.5);
      doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.text(today,x+3,y+32); doc.text(`${sheetN} / ${total}`,x+103,y+32);
      doc.setFillColor(...ACC); doc.rect(x,y,2,h,'F');}
    function scaleBar(x,y){doc.setFontSize(6.5); doc.setTextColor(90); doc.text('ESCALA GRÁFICA',x,y-2); doc.setTextColor(0); doc.setLineWidth(0.3); doc.setDrawColor(0); for(let i=0;i<5;i++){doc.setFillColor(i%2?255:0); doc.rect(x+i*10,y,10,2,'FD');}
      doc.setFontSize(7); [0,1,2,3,4,5].forEach(i=>doc.text(String(i),x+i*10-0.8,y+5.5)); doc.text('m',x+52,y+5.5);}
    function northArrow(x,y){const a=-SAT.th, R=(px,py)=>[x+px*Math.cos(a)-py*Math.sin(a), y+px*Math.sin(a)+py*Math.cos(a)];
      doc.setFillColor(...ACC); const p1=R(0,-9),p2=R(4,5),p3=R(0,2),p4=R(-4,5); doc.triangle(...p1,...p2,...p3,'F'); doc.setFillColor(255); doc.setDrawColor(...ACC); doc.triangle(...p1,...p3,...p4,'FD');
      doc.setFontSize(9); doc.setFont('helvetica','bold'); const t=R(0,-12); doc.text('N',t[0]-1.3,t[1]); doc.setFont('helvetica','normal'); doc.setDrawColor(0);}
    const lv=v=>Math.abs(v)<0.005?'±0,00':(v>0?'+':'-')+fmt(Math.abs(v),2);
    function dimH(xa,xb,y,yRef,label){doc.setDrawColor(60); doc.setLineWidth(0.18); doc.line(xa,y,xb,y);
      if(yRef!=null){doc.line(xa,yRef,xa,y+(y>yRef?1.5:-1.5)); doc.line(xb,yRef,xb,y+(y>yRef?1.5:-1.5));}
      for(const x of [xa,xb]) doc.line(x-1,y+1,x+1,y-1); doc.setFontSize(7); doc.setTextColor(30); doc.text(label,(xa+xb)/2,y-0.9,{align:'center'});}
    function dimV(ya,yb,x,xRef,label){doc.setDrawColor(60); doc.setLineWidth(0.18); doc.line(x,ya,x,yb);
      if(xRef!=null){doc.line(xRef,ya,x+(x>xRef?1.5:-1.5),ya); doc.line(xRef,yb,x+(x>xRef?1.5:-1.5),yb);}
      for(const y of [ya,yb]) doc.line(x-1,y+1,x+1,y-1); doc.setFontSize(7); doc.setTextColor(30); doc.text(label,x-0.9,(ya+yb)/2,{align:'center',angle:90});}
    function chainH(xs,y,yRef,mm){for(let i=0;i<xs.length-1;i++) dimH(mm(xs[i]),mm(xs[i+1]),y,yRef,fmt(xs[i+1]-xs[i],2));}
    function chainV(zs,x,xRef,mm){for(let i=0;i<zs.length-1;i++) dimV(mm(zs[i]),mm(zs[i+1]),x,xRef,fmt(zs[i+1]-zs[i],2));}
    function levelMark(x,y,v,txt){doc.setDrawColor(...ACC); doc.setFillColor(...ACC); doc.setLineWidth(0.25); doc.triangle(x,y,x-1.4,y-2.2,x+1.4,y-2.2,'F'); doc.line(x-3,y,x+3,y);
      doc.setFontSize(7); doc.setTextColor(...ACC); doc.setFont('helvetica','bold'); doc.text(lv(v),x+2,y-2.6); doc.setFont('helvetica','normal');
      if(txt){doc.setTextColor(90); doc.setFontSize(6); doc.text(txt,x+2,y-0.4);} doc.setTextColor(0); doc.setDrawColor(0);}
    function levelsSide(xImg,yTop,levels){   // niveles a la derecha de la vista; los rótulos se separan al menos 3,6 mm
      const L=levels.map(([v,t])=>({v,t,y:yTop+(VTOP-v)*10})).sort((a,b)=>a.y-b.y); let last=-1e9;
      for(const l of L){l.ty=Math.max(l.y,last+3.6); last=l.ty;}
      const over=L.length?L[L.length-1].ty-(yTop+H*10):0; if(over>0) for(const l of L) l.ty-=over;   // que no se salgan por abajo
      for(let i=L.length-2;i>=0;i--) L[i].ty=Math.min(L[i].ty,L[i+1].ty-3.6);
      for(const l of L){doc.setDrawColor(...ACC); doc.setFillColor(...ACC); doc.setLineWidth(0.15); doc.setLineDashPattern([1,1],0); doc.line(xImg-8,l.y,xImg+3,l.y); doc.setLineDashPattern([],0);
        doc.triangle(xImg+3,l.y,xImg+1.8,l.y-1.8,xImg+4.2,l.y-1.8,'F'); doc.line(xImg+3,l.y,xImg+7,l.ty); doc.line(xImg+7,l.ty,xImg+9,l.ty);
        doc.setFontSize(7); doc.setFont('helvetica','bold'); doc.setTextColor(...ACC); doc.text(lv(l.v),xImg+10,l.ty+1); const w=doc.getTextWidth(lv(l.v));
        doc.setFont('helvetica','normal'); doc.setTextColor(90); doc.setFontSize(6.5); if(l.t) doc.text(l.t,xImg+11+w,l.ty+1); doc.setTextColor(0); doc.setDrawColor(0);}}
    function caption(t,x,y){doc.setFont('helvetica','bold'); doc.setFontSize(10); doc.text(t,x,y); doc.setFont('helvetica','normal');}
    const PX=100;  // píxeles por metro en las vistas a escala 1:100 (1 m = 10 mm)
    const base={white:true, sat:false, fl:false, ed:true, li:false, le:false, fu:true, up:true, rf:true, sunD:80, sunH:13};

    // ---------- portada ----------
    pdfMsg('Portada: vista 3D…'); await pdfWait();
    pdfState({...base, white:false, tab:'all', sat:true, lb:false, ed:false, li:true, le:true, sunD:172, sunH:19.6});
    const pc=new THREE.PerspectiveCamera(38,1.6,0.1,600); pc.position.set(-22,14.5,10.5); pc.lookAt(-0.5,1.6,0); pc.updateMatrixWorld();
    const cover=snap(pc,2560,1600,0.92);
    sheetN++; doc.setFillColor(248,246,242); doc.rect(0,0,420,297,'F'); doc.addImage(cover,'JPEG',20,20,380,237.5);
    doc.setFillColor(...ACC); doc.rect(20,263,4,22,'F');
    doc.setFont('helvetica','bold'); doc.setFontSize(24); doc.setTextColor(30); doc.text(TITLE,29,272);
    doc.setFont('helvetica','normal'); doc.setFontSize(12.5); doc.setTextColor(80); doc.text(ADDR,29,280);
    doc.setFontSize(10); doc.text('Planos de plantas, alzados y secciones',29,286);
    doc.setFontSize(12.5); doc.setTextColor(30); doc.text(today,400,272,{align:'right'}); doc.setFontSize(9); doc.setTextColor(110); doc.text('Modelo 3D a partir del plano RC.PLANTA',400,280,{align:'right'}); doc.setTextColor(0);

    // ---------- plantas ----------
    const planCam=()=>ortho(34,22,[0,60,0],[0,0,0],[0,0,-1]);
    const plotToMM=(X,Z,x0,y0)=>[x0+(X-CX+17)*10, y0+(Z-CZ+11)*10];
    // circulo libre: punto de la estancia más alejado de paredes y muebles (rejilla de 5 cm)
    const FOBS=t=>!['baldas','baldasVest','micro'].includes(t);   // baldas y microondas colgados no ocupan el suelo
    const dRect=(x,z,r)=>Math.hypot(Math.max(r.x0-x,0,x-r.x1),Math.max(r.z0-z,0,z-r.z1));
    function freeCircle(k,rect){const [a,b,c,d]=rect, obs=FURN.filter(f=>f.fl===k&&FOBS(f.t)&&f.x1>a&&f.x0<b&&f.z1>c&&f.z0<d); let best={r:0};
      for(let x=a+0.3;x<=b-0.3;x+=0.05) for(let z=c+0.3;z<=d-0.3;z+=0.05){let r=Math.min(x-a,b-x,z-c,d-z); for(const f of obs){r=Math.min(r,dRect(x,z,f)); if(r<=best.r) break;} if(r>best.r) best={x,z,r};}
      return best;}
    // paso libre desde un lado de un mueble hasta la pared o el siguiente obstáculo
    function gap(k,Rr,f,side,extra=[]){   // paso libre mínimo a lo largo de todo el lado del mueble, hasta la pared de la estancia o el siguiente obstáculo
      const obs=FURN.filter(o=>o!==f&&o.fl===k&&FOBS(o.t)&&o.t!=='silla'&&o.t!=='mesilla').concat(extra), vert=side==='n'||side==='s', sg=side==='n'||side==='w'?-1:1;
      const wall=(u,v0)=>{let v=v0; for(let it=0;it<6;it++){const r=Rr.find(r=>vert?(u>=r[0]&&u<=r[1]&&v+sg*0.01>=r[2]&&v+sg*0.01<=r[3]):(u>=r[2]&&u<=r[3]&&v+sg*0.01>=r[0]&&v+sg*0.01<=r[1])); if(!r) break; v=vert?(sg<0?r[2]:r[3]):(sg<0?r[0]:r[1]);} return v;};
      const u0=vert?f.x0:f.z0, u1=vert?f.x1:f.z1, v0=vert?(sg<0?f.z0:f.z1):(sg<0?f.x0:f.x1); let best=null;
      for(let u=u0+0.03;u<=u1-0.03+1e-9;u+=0.05){let lim=wall(u,v0);
        for(const o of obs){const a=vert?o.x0:o.z0, b=vert?o.x1:o.z1; if(u<=a||u>=b) continue; const near=vert?(sg<0?o.z1:o.z0):(sg<0?o.x1:o.x0); if(sg<0?near<=v0+1e-3&&near>lim:near>=v0-1e-3&&near<lim) lim=near;}
        const d=Math.abs(v0-lim); if(!best||d<best.d-1e-6) best={d,u,lim};}
      if(!best) return {d:0}; const P=(u,v)=>vert?[u,v]:[v,u];
      return {d:best.d,p0:P(best.u,sg<0?best.lim:v0),p1:P(best.u,sg<0?v0:best.lim)};}
    const HLIB={pb:'Alturas libres: 2,73 m bajo falso techo; cochera 3,50 m bajo la losa, sin falso techo.', pa:'Altura libre del altillo: 1,78 m en el alero y 2,90 m en la cumbrera; 1,57 m bajo la cercha central.'};
    for(const [tabK,name] of [['pb','Planta baja'],['pa','Altillo']]) for(const acot of [false,true]){
      const nm=name+(acot?(tabK==='pa'?' acotado':' acotada'):''); pdfMsg(nm+'…'); await pdfWait();
      pdfState({...base, tab:tabK, cut:1.5, lb:true});
      const img=snap(planCam(),34*PX,22*PX); doc.addPage('a3','landscape'); const x0=20,y0=18; doc.addImage(img,'JPEG',x0,y0,340,220); doc.setLineWidth(0.2); doc.rect(x0,y0,340,220);
      frame(nm,'1:100'); caption(name.toUpperCase()+(acot?' · ACOTADA · cotas interiores y justificación de habitabilidad':' · cota de corte +1,50 m'),x0,y0+228); scaleBar(205,276); northArrow(385,40);
      const mx=X=>x0+(X-CX+17)*10, mz=Z=>y0+(Z-CZ+11)*10;
      if(acot){
        // cotas totales de la parcela
        dimH(mx(0),mx(XBO(PN)),mz(-1.6),mz(PN),fmt(XBO(PN),2)); dimH(mx(0),mx(XBO(PS)),mz(PZ+1.6),mz(PS),fmt(XBO(PS),2)); dimV(mz(PN),mz(PS),mx(-1.6),mx(0),fmt(PW,2));
        // cotas interiores de cada estancia, de pared a pared (cuadro de superficies), junto a la pared norte y a la oeste
        const done=new Set();
        for(const [n,Rr] of ROOM_AREAS[tabK]){if(/Desembarco/.test(n)) continue;
          for(const [a,b,c,d] of Rr){if(d-c<0.5) continue; const kH=n+'|h'+fmt(a,2)+fmt(b,2), kV=n+'|v'+fmt(c,2)+fmt(d,2);
            if(b-a>=0.7&&!done.has(kH)){done.add(kH); dimH(mx(a),mx(b),mz(c+Math.min(0.32,(d-c)*0.3)),null,fmt(b-a,2));}
            if(d-c>=0.7&&!done.has(kV)){done.add(kV); dimV(mz(c),mz(d),mx(a+Math.min(0.32,(b-a)*0.3)),null,fmt(d-c,2));}}}
        // círculo libre de 1,20 m (Decreto 10/2019, Anexo I, ap. 2.1.A) en estancias, cocina, dormitorios y baños del programa mínimo
        const circ=tabK==='pb'?['Salón y comedor','Cocina','Dormitorio','Baño 1','Baño 2']:['Altillo'];   // higiene: basta con un baño (el baño 1)
        doc.setLineDashPattern([1.2,0.8],0);
        for(const n of circ){const ra=ROOM_AREAS[tabK].find(r=>r[0]===n); if(!ra) continue; const big=ra[1].slice().sort((p,q)=>(q[1]-q[0])*(q[3]-q[2])-(p[1]-p[0])*(p[3]-p[2]))[0], C=roomCircle(tabK,n);
          if(C.r>=0.6-1e-6){const cx=mx(C.x-(/^Salón/.test(n)&&C.r>0.9?0.3:0)), cy=mz(C.z); doc.setDrawColor(...ACC); doc.setLineWidth(0.3); doc.circle(cx,cy,6,'S'); doc.setLineDashPattern([],0); doc.setLineWidth(0.15); doc.line(cx-6,cy,cx+6,cy);
            doc.setFontSize(6.3); doc.setTextColor(...ACC); doc.setFont('helvetica','bold'); doc.text('Ø 1,20',cx,cy-1,{align:'center'}); doc.setFont('helvetica','normal'); doc.setFontSize(5.4); doc.text('libre',cx,cy+2.6,{align:'center'}); doc.setLineDashPattern([1.2,0.8],0);}
          else {doc.setFontSize(6.5); doc.setTextColor(192,57,43); doc.text('Ø 1,20 no cabe: libre máx. '+fmt(C.r*2,2)+' m',mx((big[0]+big[1])/2),mz(big[3]-0.3),{align:'center'});}}
        doc.setLineDashPattern([],0); doc.setTextColor(0); doc.setDrawColor(0);
        // pasos libres junto a camas y mesa de comedor (mín. 0,80 m, Anexo I ap. 2.1.A)
        const passDim=(g)=>{if(!(g.d>0.15&&g.d<2.4)) return; const [xa,za]=g.p0, [xb,zb]=g.p1, ok=g.d>=0.8-1e-6; doc.setDrawColor(...(ok?[47,95,138]:[192,57,43])); doc.setTextColor(...(ok?[47,95,138]:[192,57,43])); doc.setLineWidth(0.22);
          doc.line(mx(xa),mz(za),mx(xb),mz(zb)); for(const [X,Z] of [[xa,za],[xb,zb]]) doc.line(mx(X)-0.9,mz(Z)+0.9,mx(X)+0.9,mz(Z)-0.9);
          doc.setFontSize(6.6); const t=fmt(g.d,2); if(za===zb) doc.text(t,(mx(xa)+mx(xb))/2,mz(za)-0.9,{align:'center'}); else doc.text(t,mx(xa)-0.9,(mz(za)+mz(zb))/2,{align:'center',angle:90});
          doc.setTextColor(0); doc.setDrawColor(0);};
        const roomOfF=f=>{const cx=(f.x0+f.x1)/2, cz=(f.z0+f.z1)/2; for(const [n,Rr] of ROOM_AREAS[tabK]) for(const r of Rr) if(cx>=r[0]&&cx<=r[1]&&cz>=r[2]&&cz<=r[3]) return Rr; return null;};
        if(tabK==='pb') for(const f of FURN.filter(f=>f.fl===tabK&&f.t==='cama')){const r=roomOfF(f); if(!r) continue; for(const sd of ['n','s','e','w']) if(sd!==f.back) passDim(gap(tabK,r,f,sd));}
        for(const f of FURN.filter(f=>f.fl===tabK&&f.t==='mesa')){const r=roomOfF(f); if(!r) continue; const glass=[]; for(const sd of ['n','s']) passDim(gap(tabK,r,f,sd,glass));}
        // anchura de paso de las puertas
        doc.setFontSize(6.2); doc.setTextColor(60);
        for(const D of DOORS){if(D.y0<-0.5) continue; if((tabK==='pa')!==(D.y0>FL1-0.5)) continue; const mid=(D.a+D.b)/2, t='P '+fmt(D.L,2);
          if(D.o==='h') doc.text(t,mx(mid),mz(D.at)+(D.at>5.4&&D.at<5.6?-2.4:D.at>5.2&&D.at<5.3?-2.6:D.at===3.46?2.3:3.4),{align:'center'}); else doc.text(t,mx(D.at)+1.6,mz(mid),{angle:90,align:'center'});}
        doc.setTextColor(0);
        // niveles
        if(tabK==='pb'){
          levelMark(mx(6.2),mz(8.2),HY,'planta baja'); levelMark(mx(2.0),mz(1.0),HY,'cochera'); levelMark(mx(-2.4),mz(2),0,'acerado C/ Cerrillo'); levelMark(mx(16.2),mz(1.2),PDY,'patio');
        } else {levelMark(mx(3.0),mz(5.6),FL1+HY,'altillo');}
        // leyenda
        doc.setFontSize(6.8); doc.setTextColor(70);
        doc.text(doc.splitTextToSize('Cotas interiores en metros, de pared a pared. Círculo Ø 1,20: espacio libre de muebles y del barrido de las puertas, que en el baño 2 no se descuenta (Decreto 10/2019, Anexo I, ap. 2.1.A). En azul, pasos libres junto a camas y mesa de comedor (mín. 0,80 m); en rojo, si no cumplen. P: anchura de paso de la puerta. '+HLIB[tabK],230),x0,y0+233);
        doc.setTextColor(0);}
      if(tabK==='pb'){ // líneas de sección
        doc.setDrawColor(...ACC); doc.setLineWidth(0.6); doc.setLineDashPattern([6,2,1,2],0);
        let [ax,ay]=plotToMM(-1,7.1,x0,y0), [bx,by]=plotToMM(24,7.1,x0,y0); doc.line(ax,ay,bx,by);
        let [cx1,cy1]=plotToMM(8.12,-1,x0,y0), [cx2,cy2]=plotToMM(8.12,10,x0,y0); doc.line(cx1,cy1,cx2,cy2); doc.setLineDashPattern([],0);
        doc.setTextColor(...ACC); doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.text('A',ax-5,ay+1.5); doc.text('A',bx+2,by+1.5); doc.text('B',cx1-1.5,cy1-2); doc.text('B',cx2-1.5,cy2+5);
        doc.setTextColor(0); doc.setFont('helvetica','normal'); doc.setDrawColor(0);}
    }
    // ---------- cubiertas ----------
    pdfMsg('Cubiertas…'); await pdfWait();
    pdfState({...base, tab:'all', lb:false});
    {const img=snap(planCam(),34*PX,22*PX); doc.addPage('a3','landscape'); doc.addImage(img,'JPEG',20,18,340,220); doc.setLineWidth(0.2); doc.rect(20,18,340,220);
     frame('Cubiertas','1:100'); caption('PLANTA DE CUBIERTAS',20,246); scaleBar(205,276); northArrow(385,40);}
    // ---------- alzados ----------
    const H=10.5, CY=3.75, VTOP=CY+H/2;   // franja vertical de −1,50 a +9,00 m
    async function elev(pairs,title){doc.addPage('a3','landscape'); let y=20;
      for(const [name,cam,w,fence,levels,hmap,hs,clipY] of pairs){pdfMsg(title+': '+name+'…'); await pdfWait(); G.fence.visible=fence; extG.visible=false;
        // nada por debajo de la rasante de la calle: se recorta la escena en esa cota
        renderer.clippingPlanes=clipY!=null?[new THREE.Plane(new THREE.Vector3(0,1,0),-clipY)]:[];
        const img=snap(cam,w*PX,H*PX); renderer.clippingPlanes=[]; doc.addImage(img,'JPEG',20,y,w*10,H*10); doc.setLineWidth(0.2); doc.rect(20,y,w*10,H*10);
        if(clipY!=null){const yg=y+(VTOP-clipY)*10; doc.setFillColor(255); doc.rect(20,yg+0.3,w*10,y+H*10-yg-0.3,'F'); doc.setDrawColor(0); doc.setLineWidth(0.2); doc.rect(20,y,w*10,H*10);
          doc.setLineWidth(0.7); doc.line(17,yg,23+w*10,yg); doc.setLineWidth(0.2); for(let xx=20;xx<20+w*10;xx+=3) doc.line(xx,yg+0.4,xx-2,yg+2.4);}   // línea de rasante con rayado
        levelsSide(20+w*10,y,levels);
        if(hs) chainH(hs,y+H*10+5,y+H*10,hmap);
        caption(name,20,y+H*10+12); y+=H*10+18; G.fence.visible=true;}
      frame(title,'1:100'); scaleBar(205,276);}
    pdfState({...base, tab:'all', lb:false});
    const LE=[[0,'acerado C/ Cerrillo'],[HY,'planta baja'],[FL1+HY,'altillo'],[RE+HY,'alero'],[RR+HY,'cumbrera']], LP=LE.concat([[FL1+HY+0.07,'cubierta trasera']]).filter(l=>l[1]!=='altillo'), LS=LE;
    const xE=x0=>Z=>20+(13-(Z-CZ))*10, xW=Z=>20+((Z-CZ)+13)*10, xS=X=>20+((X-CX)+17)*10, xN=X=>20+(17-(X-CX))*10;
    await elev([['ALZADO A C/ CERRILLO (SUROESTE)',ortho(26,H,[-60,CY,0],[0,CY,0]),26,true,LE,xW,[PN,2.30,5.31,5.80,7.42,7.62,8.40,PS],0],['ALZADO POSTERIOR DESDE EL FONDO DEL PATIO (NORESTE), SIN MUROS DE CERRAMIENTO',ortho(26,H,[60,CY,0],[0,CY,0]),26,false,LP,xE(),[PN,5.11,PS],0]],'Alzados a calle y patio');
    await elev([['ALZADO LATERAL SURESTE (MEDIANERA)',ortho(34,H,[0,CY,60],[0,CY,0]),34,true,LS,xS,[0,12.75,XBO(PS)],0],['ALZADO LATERAL NOROESTE Y FACHADA DE COCINA Y BAÑOS AL PATIO, SIN MEDIANERA DEL PATIO',ortho(34,H,[0,CY,-60],[0,CY,0]),34,false,LS,xN,[XBO(5.11),12.75,0].reverse(),0]],'Alzados laterales');
    // ---------- secciones ----------
    {doc.addPage('a3','landscape'); let y=20; extG.visible=false;
     for(const [name,plane,cam,w] of [
       ['SECCIÓN A-A (LONGITUDINAL, POR SALÓN, COCINA, BAÑO 2 Y LAVANDERÍA)',new THREE.Plane(new THREE.Vector3(0,0,-1),7.1-CZ),ortho(34,H,[0,CY,60],[0,CY,0]),34],
       ['SECCIÓN B-B (TRANSVERSAL, POR LA ESCALERA, LA COCHERA Y EL SALÓN)',new THREE.Plane(new THREE.Vector3(-1,0,0),8.12-CX),ortho(26,H,[60,CY,0],[0,CY,0]),26]]){
       pdfMsg('Secciones: '+name.split(' (')[0]+'…'); await pdfWait();
       renderer.clippingPlanes=[plane]; const img=snap(cam,w*PX,H*PX); renderer.clippingPlanes=[];
       doc.addImage(img,'JPEG',20,y,w*10,H*10); doc.setLineWidth(0.2); doc.rect(20,y,w*10,H*10);
       const isA=name.startsWith('SECCIÓN A'), yy=v=>y+(VTOP-v)*10;
       levelsSide(20+w*10,y,LE.concat([[FT+HY,'falso techo'],[TR.yb+HY,'cordón de cercha']]));
       const libre=(v0,v1,xmm,t)=>dimV(yy(v1),yy(v0),xmm,null,fmt(v1-v0,2)+' '+t);
       if(isA){chainH([0,0.5,12.5,12.75,15.94,17.85,XBO(7.1)],y+H*10+5,y+H*10,xS); libre(HY,HY+FT,xS(6.6),'libre bajo falso techo'); libre(HY+FL1,HY+RE,xS(0.75),'alero'); libre(HY+FL1,HY+RR,xS(6.9),'cumbrera'); libre(HY+FL1,HY+TR.yb-0.035,xS(9.0),'bajo cercha');}
       else {chainH([0.3,5.38,5.6,8.6],y+H*10+5,y+H*10,xE()); libre(HY,HY+3.5,xE()(1.0),'libre en cochera'); libre(HY,HY+FT,xE()(6.6),'libre en salón');}
       caption(name,20,y+H*10+12); y+=H*10+18;}
     frame('Secciones','1:100'); scaleBar(205,276);}

    // ---------- estructura: plantas, despieces y cuadros ----------
    const sheetImg=async(title,svg,w,h,cap,legend)=>{doc.addPage('a3','landscape'); const maxW=legend?318:380, maxH=226, k=Math.min(maxW/w,maxH/h), png=await svgPng(svg,w,h,2); doc.addImage(png,'PNG',20,18,w*k,h*k); doc.setLineWidth(0.2); doc.setDrawColor(180); doc.rect(20,18,w*k,h*k); doc.setDrawColor(0);
      if(cap) caption(cap,20,250); if(legend){let ly=24; doc.setFontSize(8); for(const [hex,t] of legend){if(hex){doc.setFillColor(parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)); doc.rect(344,ly-2.6,3.4,3.4,'F');} const lt=doc.splitTextToSize(pdfSafe(t),hex?57:62); doc.text(lt,hex?349.5:344,ly); ly+=lt.length*3.4+1.6; if(ly>244) break;}}
      frame(title,'S/E');};
    STR=stCalc();
    for(const [w,t,cap] of [['cim','Estructura · cimentación','PLANO DE CIMENTACIÓN · zapatas corridas de muros y solera de 20 cm'],['al','Estructura · altillo','ALTILLO · losa de hormigón de 15 cm, muros de carga, pilares y cargaderos'],['cu','Estructura · cubierta','ESTRUCTURA DE CUBIERTA · cercha central, pórticos de medianera y correas ZF']]){
      pdfMsg(t+'…'); await pdfWait(); const sv=stPlan(w,true), m=sv.match(/width="(\d+)" height="(\d+)"/); await sheetImg(t,sv,+m[1],+m[2],cap);}
    pdfMsg('Detalles de estructura…'); await pdfWait();
    {const d=stTruss(); await sheetImg('Cercha central',d.svg,d.w,d.h,'CERCHA CENTRAL · geometría y perfiles');}
    {const d=stDet(); await sheetImg('Detalles de estructura',d.svg,d.w,d.h,'DETALLES · apoyos del panel en medianeras y muro de división');}
    {const T=stTables(STR), cl=x=>pdfSafe(String(x)).replace(/□/g,'SHS').replace('✓','Cumple').replace('✕','NO CUMPLE'), tb=(k,y,mr=20)=>doc.autoTable({startY:y,head:[ST_H[k].map(cl).map(t=>t==='Cumple'?'Estado':t)],body:T[k].map(r=>r.map(cl)),theme:'grid',styles:{font:'helvetica',fontSize:7.2,cellPadding:1.1,lineColor:[210,205,196],lineWidth:0.1},headStyles:{fillColor:ACC,textColor:255},margin:{left:20,right:mr,bottom:50}});
     doc.addPage('a3','landscape'); caption('CUADRO DE PILARES, MUROS Y CARGADEROS',20,16); tb('pl',20); tb('mu',doc.lastAutoTable.finalY+5); tb('cg',doc.lastAutoTable.finalY+5); frame('Cuadro de muros y pilares','S/E'); doc.addPage('a3','landscape'); caption('CUADRO DE ZAPATAS CORRIDAS, SOLERA Y PANEL',20,16); tb('co',20); tb('so',doc.lastAutoTable.finalY+5); tb('sl',doc.lastAutoTable.finalY+5); frame('Cuadro de cimentación','S/E');}
    // ---------- instalaciones y esquema unifilar ----------
    if(INS){pdfMsg('Planos de instalaciones…'); await pdfWait();
      const E=eCalc(), RC=eRecep(E), cl=fl=>E.C.filter(c=>RC.P.some(p=>p.c===c.id&&(fl==='pb'?p.fl!=='pa':p.fl==='pa'))).map(c=>[RC.col[c.id],`${c.id} · ${c.name}`]);
      for(const fl of ['pb','pa']){const sv=ePlan(E,fl,true); await sheetImg(fl==='pb'?'Electricidad · planta baja':'Electricidad · altillo',sv,ePlan.w,ePlan.h,fl==='pb'?'ELECTRICIDAD · PLANTA BAJA Y PATIO · receptores y recorrido de tubos':'ELECTRICIDAD · ALTILLO · receptores y recorrido de tubos',[[null,'Circuitos'],...cl(fl)]);}
      const H=hCalc(), HL=HLEG;
      for(const [w,fl,t,cap] of [['agua','pb','Fontanería','FONTANERÍA · AGUA FRÍA, ACS Y RETORNO'],['calgas','pb','Calefacción','SUELO RADIANTE Y REFRESCANTE CON AEROTERMIA'],['san','pb','Saneamiento','SANEAMIENTO · RESIDUALES Y PLUVIALES'],['clifv','pb','Climatización y fotovoltaica','CLIMATIZACIÓN, AEROTERMIA Y FOTOVOLTAICA']]){
        const sv=hPlan(H,w,fl,true); await sheetImg(t,sv,hPlan.w,hPlan.h,cap,HL[w].map(([c,tt])=>[HCOL[c],tt]));}
      {const sv=eUnifilar(E,true); await sheetImg('Esquema unifilar',sv,eUnifilar.w,eUnifilar.h,`ESQUEMA UNIFILAR · ${fmt(E.Pc/1000,2)} kW ${E.tri?'trifásica 400 V':'monofásica 230 V'} · IGA ${E.IGA} A`);}}

    pdfMsg('Guardando…');
    const blob=doc.output('blob'), _d=new Date(), _p=n=>String(n).padStart(2,'0'), stamp=`${_d.getFullYear()}-${_p(_d.getMonth()+1)}-${_p(_d.getDate())}_${_p(_d.getHours())}-${_p(_d.getMinutes())}-${_p(_d.getSeconds())}`;
    pdfState({tab:saved.tab}); // devolver la vista antes de la confirmación
    const fname=`${FN}_planos_${stamp}.pdf`;
    if(PDFX.collect){PDFX.collect.push({fname,blob}); return;}
    let dl=PDFX.dl; if(!dl&&window.claude&&window.claude.use){try{dl=await window.claude.use('downloads');}catch(e){}}
    if(dl) await dl.save({filename:fname,data:blob});
    else {const url=URL.createObjectURL(blob), a=document.createElement('a'); a.href=url; a.download=fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);}
  }catch(e){ if(e&&e.code!=='declined') alertBox('No se pudo generar o guardar el PDF: '+(e.message||e.code||e)); }
  finally{
    const safe=f=>{try{f();}catch(e){console.warn(e);}};
    safe(()=>{renderer.clippingPlanes=[]; G.fence.visible=true; scene.fog.near=PDFX.fogN; scene.fog.far=PDFX.fogF; if(PDFX.sh!=null){sun.castShadow=PDFX.sh; PDFX.sh=null;}});
    safe(()=>{for(const k of ids) $(k).checked=saved.chk[k]; $('h').value=saved.cut; CUTH=+saved.cut; $('sunD').value=saved.sunD; $('sunH').value=saved.sunH; setSun(); updateEnv();});
    safe(()=>{skyDome.visible=true; scene.background=saved.bg; SUN.play=saved.play; select(saved.tab); camera.position.copy(saved.cam); controls.target.copy(saved.tgt); resize();});
    pdfMsg(null); PDFX.busy=false;}}
function alertBox(t){pdfMsg(t); const o=document.getElementById('pdfOverlay'); if(o){o.style.cursor='pointer'; o.onclick=()=>pdfMsg(null);} setTimeout(()=>pdfMsg(null),8000);}
async function exportReport(){
  if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el anejo justificativo…');
  try{const jsPDF=await pdfLibs(), doc=new jsPDF({orientation:'portrait',unit:'mm',format:'a4',compress:true}), today=new Date().toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'}), ACC=[47,107,74], C=nCalc(), S=supCalc(); let y=40;
    doc.setFillColor(...ACC); doc.rect(12,12,3,20,'F'); doc.setFont('helvetica','bold'); doc.setFontSize(17); doc.text('Anejo justificativo de la normativa',19,19); doc.setFont('helvetica','normal'); doc.setFontSize(10); doc.setTextColor(70); doc.text(pdfSafe(SITE_L),19,25); doc.text(pdfSafe('Ref. catastral '+SITE_RC+' · '+today),19,30); doc.setTextColor(0);
    const foot=()=>{doc.setFontSize(7); doc.setTextColor(120); doc.text(pdfSafe('Anejo justificativo · '+SITE_T),12,290); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,198,290,{align:'right'}); doc.setTextColor(0);};
    const para=t=>{doc.setFontSize(9); const L=doc.splitTextToSize(pdfSafe(t),186); if(y+L.length*4>280){doc.addPage(); y=18;} doc.text(L,12,y); y+=L.length*4+2;}, head=t=>{if(y>255){doc.addPage(); y=18;} doc.setFont('helvetica','bold'); doc.setFontSize(11.5); doc.setTextColor(...ACC); doc.text(t,12,y); doc.setTextColor(0); doc.setFont('helvetica','normal'); y+=4;};
    para(`Parcela de ${fmt(S.sol,2)} m² según el plano, con ${fmt(S.cpb,2)} m² construidos en planta baja y ${fmt(S.cpa,2)} m² de altillo. Los valores se miden sobre el modelo 3D elaborado a partir del plano.`); para('Las condiciones urbanísticas se comprueban con las Normas Subsidiarias de Cabeza del Buey (aprobación definitiva de 4 de marzo de 1988), en el texto refundido que publica SITEX con fecha 27/12/2022. No se ha dispuesto de cédula urbanística: el criterio definitivo corresponde al Ayuntamiento.'); y+=2;
    if(nPend()){doc.setFont('helvetica','bold'); doc.setFontSize(9); const t=doc.splitTextToSize(pdfSafe(`Borrador. Quedan ${nPend()} condiciones por resolver, analizadas en el anexo previo. Este aviso desaparece cuando el proyecto las cumpla todas.`),178); doc.setFillColor(253,246,230); doc.setDrawColor(201,138,27); doc.rect(12,y-3,186,t.length*4+5,'FD'); doc.setFontSize(9); doc.setFont('helvetica','bold'); doc.text(t,16,y+1.6); doc.setFont('helvetica','normal'); doc.setDrawColor(0); y+=t.length*4+8;}
    for(const g of ['Urbanismo','Habitabilidad','Seguridad']){head(g==='Urbanismo'?'1. Condiciones urbanísticas':g==='Habitabilidad'?'2. Habitabilidad y utilización':'3. Seguridad en caso de incendio y frente a caídas');
      doc.autoTable({startY:y,head:[['Comprobación','Norma','Proyecto','Exigencia','Estado']],body:C.filter(c=>c.g===g).map(c=>[c.n,c.norma,c.valor,c.lim,c.ok==null?c.src:c.ok?'Cumple':'No cumple'].map(pdfSafe)),theme:'grid',rowPageBreak:'avoid',styles:{font:'helvetica',fontSize:7.8,cellPadding:1.15,lineColor:[215,215,210],lineWidth:0.1,valign:'top'},headStyles:{fillColor:ACC,textColor:255},columnStyles:{0:{cellWidth:44,fontStyle:'bold'},1:{cellWidth:38},4:{cellWidth:24}},didParseCell:d=>{if(d.section==='body'&&d.column.index===4){d.cell.styles.fontStyle='bold'; d.cell.styles.textColor=d.cell.raw==='Cumple'?[47,107,74]:d.cell.raw==='No cumple'?[192,57,43]:[160,90,20];}},margin:{left:12,right:12,top:16,bottom:16},didDrawPage:foot}); y=doc.lastAutoTable.finalY+8;}
    foot();
    pdfMsg(null); await saveFile(`${FN}_anejo_justificativo_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el informe: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ===================== Paneles de exportación: PDF y HTML con casillas («Exportar todo» por defecto) =====================
function askOpts(title,desc,opts,okLabel,presets=[]){return new Promise(res=>{const o=document.createElement('div');
  o.style.cssText='position:fixed;inset:0;background:rgba(20,22,26,.55);display:flex;align-items:center;justify-content:center;z-index:60;font:14px system-ui,sans-serif;padding:16px';
  const en=opts.filter(x=>!x.dis);
  o.innerHTML=`<div class="xdlg" role="dialog" aria-modal="true" aria-labelledby="xoT" style="background:#fffdf9;border-radius:12px;padding:18px 20px;width:min(480px,100%);max-height:90vh;overflow:auto;box-shadow:0 10px 34px rgba(0,0,0,.25)">
    <b id="xoT" style="font-size:15px">${title}</b><p style="margin:6px 0 12px;color:#4a5058;line-height:1.45;font-size:13px">${desc}</p>
    <label style="display:flex;gap:10px;align-items:center;padding:9px 10px;border:1px solid #2f5f8a;border-radius:9px;background:#f1f6fb;font-weight:600;cursor:pointer"><input type="checkbox" data-all checked> Exportar todo</label>${presets.length?`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">${presets.map((p,i)=>`<button class="btn" data-pre="${i}" style="font-size:12.5px;padding:6px 10px">${p.label}</button>`).join('')}</div>`:''}
    <div style="display:grid;gap:6px;margin:8px 0 14px">${opts.map(x=>`<label style="display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border:1px solid #e4e0d8;border-radius:9px;cursor:${x.dis?'default':'pointer'};${x.dis?'opacity:.5':''}"><input type="checkbox" data-k="${x.k}"${x.dis?' disabled':' checked'} style="margin-top:2px"><span><b style="font-weight:600">${x.label}</b>${x.desc?`<br><small style="color:#69707a">${x.desc}</small>`:''}</span></label>`).join('')}</div>
    <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn" data-a="x">Cancelar</button><button class="btn" data-a="y" style="background:#2f5f8a;border-color:#2f5f8a;color:#fff;font-weight:600">${okLabel||'Exportar'}</button></div></div>`;
  document.body.appendChild(o); const all=o.querySelector('[data-all]'), ks=[...o.querySelectorAll('[data-k]:not([disabled])')], ok=o.querySelector('[data-a="y"]');
  const kOf=k=>ks.find(e=>e.dataset.k===k);
  const sync=()=>{for(const x of opts){if(!x.req||x.dis) continue; const e=kOf(x.k), pr=kOf(x.req); if(!e) continue; const off=!pr||!pr.checked;   // una parte que depende de otra (p. ej. licitaciones del presupuesto)
      if(off){e.checked=false; e.disabled=true;} else if(e.disabled){e.disabled=false; e.checked=true;} e.closest('label').style.opacity=e.disabled?'.5':'';}
    all.checked=ks.every(k=>k.checked); ok.disabled=!ks.some(k=>k.checked)&&!opts.some(x=>x.allowNone);};
  all.onchange=()=>{ks.forEach(k=>{k.disabled=false; k.checked=all.checked;}); sync();}; ks.forEach(k=>k.onchange=sync);
  o.querySelectorAll('[data-pre]').forEach(b=>b.onclick=()=>{const keep=presets[+b.dataset.pre].keys; ks.forEach(k=>{k.disabled=false; k.checked=keep.includes(k.dataset.k);}); sync();});
  const done=v=>{o.remove(); res(v);};
  o.querySelector('[data-a="x"]').onclick=()=>done(null); ok.onclick=()=>done(ks.filter(k=>k.checked).map(k=>k.dataset.k)); o.onclick=e=>{if(e.target===o) done(null);}; ok.focus(); void en;});}
const HIDE=(typeof EXPORT_STATE!=='undefined'&&EXPORT_STATE&&EXPORT_STATE.hide)||[];   // partes retiradas en un HTML exportado
// ---------- informe de superficies ----------
async function exportSupPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el cuadro de superficies…');
  try{const jsPDF=await pdfLibs(), doc=new jsPDF({unit:'mm',format:'a4',compress:true}), S=supCalc(), ACC=[47,95,138];
    const foot=()=>{const W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight(); doc.setFontSize(7); doc.setTextColor(120); doc.text('Cuadro de superficies · C/ Cerrillo 24 · Cabeza del Buey · medidas del modelo 3D',14,H-7); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,W-14,H-7,{align:'right'}); doc.setTextColor(0);};
    doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.text('Cuadro de superficies',14,17); doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(80);
    doc.text(pdfSafe('Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey · superficies útiles medidas de pared a pared en el modelo'),14,23); doc.setTextColor(0);
    let y=29; for(const [k,t] of [['pb','Planta baja'],['pa','Altillo']]){
      doc.autoTable({startY:y,head:[[t,'Superficie útil','Anchura mínima']],body:S.P[k].map(x=>[pdfSafe(x.n),fmt(x.u,2)+' m²',fmt(x.minW,2)+' m']).concat([[{content:'Total '+t.toLowerCase(),styles:{fontStyle:'bold'}},{content:fmt(k==='pb'?S.upb:S.upa,2)+' m²',styles:{fontStyle:'bold'}},'']]),
        theme:'grid',styles:{font:'helvetica',fontSize:8.5,cellPadding:1.6,lineColor:[220,216,208],lineWidth:0.1},headStyles:{fillColor:ACC,textColor:255},columnStyles:{1:{halign:'right',cellWidth:34},2:{halign:'right',cellWidth:34}},margin:{left:14,right:14,bottom:14},didDrawPage:foot}); y=doc.lastAutoTable.finalY+7;}
    doc.autoTable({startY:y,head:[['Resumen','']],body:[['Superficie útil total',fmt(S.ut,2)+' m²'],['Construida en planta baja',fmt(S.cpb,2)+' m²'],['Construida en altillo',fmt(S.cpa,2)+' m²'],['Construida total',fmt(S.ct,2)+' m²'],['Parcela según el plano',fmt(S.sol,2)+' m²']],
      theme:'grid',styles:{font:'helvetica',fontSize:9,cellPadding:1.8,lineColor:[220,216,208],lineWidth:0.1},headStyles:{fillColor:ACC,textColor:255},columnStyles:{0:{fontStyle:'bold'},1:{halign:'right',cellWidth:40}},margin:{left:14,right:14,bottom:14},didDrawPage:foot});
    doc.setFontSize(7.5); doc.setTextColor(90); doc.text(doc.splitTextToSize('Para la memoria del proyecto conviene medir las superficies definitivas sobre los planos acotados.',180),14,doc.lastAutoTable.finalY+6);
    pdfMsg(null); await saveFile(`${FN}_superficies_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ===================== Planos en DXF (CAD): plantas de arquitectura y de estructura, en metros =====================
// DXF R12 en texto (se abre en AutoCAD, BricsCAD, LibreCAD, DraftSight, QCAD…), con capas. Eje X = x del modelo; eje Y = hacia la medianera noroeste (Y = 8,90 − z).
function dxfDoc(){const E=[], L=new Map(), lay=(n,c,lt='CONTINUOUS')=>{if(!L.has(n)) L.set(n,{c,lt});};
  const P=(x,z)=>[+(x).toFixed(4),+(PZ-z).toFixed(4)];
  const ent=(t,l,kv)=>{E.push('0',t,'8',l); for(const [k,v] of kv) E.push(String(k),String(v));};
  const D={lay,
    line(l,x1,z1,x2,z2){const [a,b]=P(x1,z1),[c,d]=P(x2,z2); if(Math.hypot(c-a,d-b)<1e-4) return; ent('LINE',l,[[10,a],[20,b],[30,0],[11,c],[21,d],[31,0]]);},
    poly(l,pts,closed=true){if(pts.length<2) return; ent('POLYLINE',l,[[66,1],[10,0],[20,0],[30,0],[70,closed?1:0]]); for(const [x,z] of pts){const [a,b]=P(x,z); E.push('0','VERTEX','8',l,'10',String(a),'20',String(b),'30','0');} E.push('0','SEQEND','8',l);},
    rect(l,x0,z0,x1,z1){D.poly(l,[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]);},
    lineC(l,c,x1,y1,x2,y2){if(Math.hypot(x2-x1,y2-y1)<1e-5) return; ent('LINE',l,[[62,c],[10,+x1.toFixed(4)],[20,+y1.toFixed(4)],[30,0],[11,+x2.toFixed(4)],[21,+y2.toFixed(4)],[31,0]]);},
    solid(l,c,q){const f=v=>+v.toFixed(4); ent('SOLID',l,[[62,c],[10,f(q[0][0])],[20,f(q[0][1])],[30,0],[11,f(q[1][0])],[21,f(q[1][1])],[31,0],[12,f(q[3][0])],[22,f(q[3][1])],[32,0],[13,f(q[2][0])],[23,f(q[2][1])],[33,0]]);},
    textC(l,c,x,y,h,s2,al=0,rot=0){const t=String(s2).replace(/[–—]/g,'-').replace(/[^\x00-\xff]/g,'?'), X=+x.toFixed(4), Y=+y.toFixed(4); ent('TEXT',l,[[62,c],[10,X],[20,Y],[30,0],[40,+h.toFixed(4)],[1,t],...(rot?[[50,+rot.toFixed(2)]]:[]),...(al?[[72,al],[11,X],[21,Y],[31,0]]:[])]);},
    lineXY(l,x1,y1,x2,y2){if(Math.hypot(x2-x1,y2-y1)<1e-4) return; ent('LINE',l,[[10,+x1.toFixed(4)],[20,+y1.toFixed(4)],[30,0],[11,+x2.toFixed(4)],[21,+y2.toFixed(4)],[31,0]]);},
    textXY(l,x,y,h,s2,al=0){const t=String(s2).replace(/[–—]/g,'-').replace(/[^\x00-\xff]/g,'?'); ent('TEXT',l,[[10,+x.toFixed(4)],[20,+y.toFixed(4)],[30,0],[40,h],[1,t]]);},
    arc(l,x,z,r,a0,a1){const [a,b]=P(x,z); ent('ARC',l,[[10,a],[20,b],[30,0],[40,+r.toFixed(4)],[50,+a0.toFixed(2)],[51,+a1.toFixed(2)]]);},
    circle(l,x,z,r){const [a,b]=P(x,z); ent('CIRCLE',l,[[10,a],[20,b],[30,0],[40,r]]);},
    text(l,x,z,h,s,al=1,rot=0){const [a,b]=P(x,z), t=String(s).replace(/[–—]/g,'-').replace(/[^\x00-\xff]/g,'?'); ent('TEXT',l,[[10,a],[20,b],[30,0],[40,h],[1,t],...(rot?[[50,rot]]:[]),...(al?[[72,al],[11,a],[21,b],[31,0]]:[])]);},
    dim(l,x1,z1,x2,z2,off,txt){const dx=x2-x1, dz=z2-z1, Ln=Math.hypot(dx,dz), nx=-dz/Ln, nz=dx/Ln, ax=x1+nx*off, az=z1+nz*off, bx=x2+nx*off, bz=z2+nz*off;
      D.line(l,x1,z1,ax+nx*0.15,az+nz*0.15); D.line(l,x2,z2,bx+nx*0.15,bz+nz*0.15); D.line(l,ax,az,bx,bz);
      for(const [px,pz] of [[ax,az],[bx,bz]]) D.line(l,px-0.08*(dx+dz)/Ln,pz-0.08*(dz-dx)/Ln,px+0.08*(dx+dz)/Ln,pz+0.08*(dz-dx)/Ln);
      const rot=Math.abs(dx)>=Math.abs(dz)?0:90; D.text(l,(ax+bx)/2+nx*0.12,(az+bz)/2+nz*0.12,0.18,txt||fmt(Ln,2),2,rot);},
    out(){const H=['0','SECTION','2','HEADER','9','$ACADVER','1','AC1009','9','$DWGCODEPAGE','3','ANSI_1252','9','$INSBASE','10','0','20','0','30','0','9','$EXTMIN','10','-5','20','-8','30','0','9','$EXTMAX','10','36','20','24','30','0','9','$LUNITS','70','2','9','$LUPREC','70','2','0','ENDSEC'];
      const T=['0','SECTION','2','TABLES','0','TABLE','2','LTYPE','70','3',
        '0','LTYPE','2','CONTINUOUS','70','0','3','Continua','72','65','73','0','40','0.0',
        '0','LTYPE','2','DASHED','70','0','3','Discontinua __ __','72','65','73','2','40','0.30','49','0.20','49','-0.10',
        '0','LTYPE','2','DASHDOT','70','0','3','Trazo y punto','72','65','73','4','40','0.50','49','0.30','49','-0.08','49','0.0','49','-0.08',
        '0','ENDTAB','0','TABLE','2','LAYER','70',String(L.size+1),'0','LAYER','2','0','70','0','62','7','6','CONTINUOUS'];
      for(const [n,{c,lt}] of L) T.push('0','LAYER','2',n,'70','0','62',String(c),'6',lt); T.push('0','ENDTAB','0','ENDSEC');
      const s=[...H,...T,'0','SECTION','2','ENTITIES',...E,'0','ENDSEC','0','EOF'].join('\r\n')+'\r\n';
      const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++){const c=s.charCodeAt(i); u[i]=c<256?c:63;} return u;}};
  return D;}
const DXF_PARCEL=PARCEL;
function dxfCommon(D,title,scale){D.lay('PARCELA',8,'DASHDOT'); D.lay('TEXTOS',7); D.lay('CALLES',9);
  D.poly('PARCELA',DXF_PARCEL); D.text('CALLES',-1.6,4.45,0.35,'C/ CERRILLO',2,90);
  D.text('TEXTOS',0,-1.4,0.45,title,0); D.text('TEXTOS',0,-0.8,0.22,SITE_T+' · unidades: metros · '+scale,0);
  {const a=-SAT.th, nx=Math.sin(a)*-1, X=25.2, Z=1.2, dx=-Math.sin(SAT.th), dz=-Math.cos(SAT.th); void a; void nx; D.line('TEXTOS',X-dx,Z-dz,X+dx,Z+dz); D.line('TEXTOS',X+dx,Z+dz,X+dx*0.4-dz*0.3,Z+dz*0.4+dx*0.3); D.line('TEXTOS',X+dx,Z+dz,X+dx*0.4+dz*0.3,Z+dz*0.4-dx*0.3); D.text('TEXTOS',X+dx*1.4,Z+dz*1.4,0.3,'N',2);}}
// muros cortados a la altura de corte, con huecos: ventanas (tres líneas) y puertas (hoja y arco de apertura)
function dxfWalls(D,floors,yc){D.lay('MUROS',7); D.lay('CARPINTERIA',4); D.lay('PUERTAS',3); if(floors.includes('g')) for(const q of PRISMS) D.poly('MUROS',q.p);
  for(const w of MEAS.walls){if(!floors.includes(w.floor)) continue; const ax=(w.x1-w.x0)>=(w.z1-w.z0), A0=ax?w.x0:w.z0, A1=ax?w.x1:w.z1, c0=ax?w.z0:w.x0, c1=ax?w.z1:w.x1, th=c1-c0;
    if(w.y0>yc||w.y0+w.h<yc) continue;   // muro que no llega a la cota de corte
    const pt=(a,c)=>ax?[a,c]:[c,a], ops=(w.ops||[]).filter(o=>o.y0<yc&&o.y1>yc&&o.b>A0&&o.a<A1).map(o=>({...o,a:Math.max(o.a,A0),b:Math.min(o.b,A1)})).sort((p,q)=>p.a-q.a);
    let s=A0; for(const o of ops){if(o.a-s>0.005) D.poly('MUROS',[pt(s,c0),pt(o.a,c0),pt(o.a,c1),pt(s,c1)]); s=Math.max(s,o.b);
      const wd=o.b-o.a, door=o.y0<=w.y0+0.05;
      if(!door){for(const f of [0.35,0.5,0.65]){const c=c0+th*f; D.line('CARPINTERIA',...pt(o.a,c),...pt(o.b,c));} D.line('CARPINTERIA',...pt(o.a,c0),...pt(o.b,c0)); D.line('CARPINTERIA',...pt(o.a,c1),...pt(o.b,c1));}
      else if(wd>2.2){D.lay('HUECOS',8,'DASHED'); D.line('HUECOS',...pt(o.a,(c0+c1)/2),...pt(o.b,(c0+c1)/2));}   // portón o hueco de paso amplio
      else {const leaves=wd>1.25?[[o.a,1,wd/2],[o.b,-1,wd/2]]:[[o.a,1,wd]];
        for(const [h,dir,r] of leaves){const [hx,hz]=pt(h,c1), [ex,ez]=ax?[h,c1+r]:[c1+r,h]; D.line('PUERTAS',hx,hz,ex,ez);
          // arco de 90° desde la hoja abierta hasta el cierre (en el sistema del DXF: Y = 8,90 − z)
          const ang=(x,z)=>Math.atan2((PZ-z)-(PZ-hz),x-hx)*180/Math.PI, a1=ang(ex,ez), [cx,cz]=pt(h+dir*r,c1), a2=ang(cx,cz);
          let s0=a1, s1=a2; if(((s1-s0)%360+360)%360>180){const t=s0; s0=s1; s1=t;} D.arc('PUERTAS',hx,hz,r,(s0+360)%360,(s1+360)%360);}}}
    if(A1-s>0.005) D.poly('MUROS',[pt(s,c0),pt(A1,c0),pt(A1,c1),pt(s,c1)]);}}
function dxfRooms(D,fk){D.lay('ESTANCIAS',2);
  for(const [n,rr] of ROOM_AREAS[fk]){const r=rr.reduce((a,b)=>(b[1]-b[0])*(b[3]-b[2])>(a[1]-a[0])*(a[3]-a[2])?b:a), a=rr.reduce((s,[x0,x1,z0,z1])=>s+(x1-x0)*(z1-z0),0), cx=(r[0]+r[1])/2, cz=(r[2]+r[3])/2, rot=(r[3]-r[2])>(r[1]-r[0])*1.6&&(r[1]-r[0])<1.6?90:0;
    D.text('ESTANCIAS',cx,cz-0.12,0.2,n,2,rot); D.text('ESTANCIAS',rot?cx+0.26:cx,rot?cz:cz+0.22,0.16,fmt(a,2)+' m²',2,rot);}}
function dxfFurn(D,fk){D.lay('MOBILIARIO',140); for(const f of FURN) if(f.fl===fk) D.rect('MOBILIARIO',f.x0,f.z0,f.x1,f.z1);}
function dxfPillars(D,fk){D.lay('PILARES',1); const S=STR||stCalc(); for(const p of S.P){if(fk==='pa'&&p.g!=='main') continue; const h=p.a/2; D.rect('PILARES',p.x-h,p.z-h,p.x+h,p.z+h); D.line('PILARES',p.x-h,p.z-h,p.x+h,p.z+h); D.line('PILARES',p.x-h,p.z+h,p.x+h,p.z-h);}}
function dxfPB(){const D=dxfDoc(); dxfCommon(D,'PLANTA BAJA · corte a +1,00 m','escala de trazado 1:100 (1 unidad = 1 m)');
  dxfWalls(D,['g','f'],1.0); dxfPillars(D,'pb'); dxfRooms(D,'pb'); dxfFurn(D,'pb');
  dxfStairDims(D);
  return D.out();}
function dxfStairDims(D){D.lay('ESCALERA',5); const n=STQ.n-1; for(let i=0;i<=n;i++) D.line('ESCALERA',STQ.x0,STQ.z1-i*STQ.run,STQ.x1,STQ.z1-i*STQ.run); D.line('ESCALERA',8.12,STQ.z1,8.12,STQ.z0+0.3); D.text('ESCALERA',8.30,4.15,0.14,'SUBE',0);
  D.lay('COTAS',3); D.dim('COTAS',0,PS,XBO(PS),PS,1.0); D.dim('COTAS',0,PN,XBO(PN),PN,-0.9); D.dim('COTAS',0,PN,0,PS,1.0); D.dim('COTAS',0,PS,12.75,PS,0.5); D.dim('COTAS',12.75,0.30,12.75,5.11,-0.6);}
function dxfPA(){const D=dxfDoc(); dxfCommon(D,'ALTILLO · corte a +1,00 m sobre el forjado','escala de trazado 1:100 (1 unidad = 1 m)');
  dxfWalls(D,['u'],FL1+1.0); dxfPillars(D,'pa'); dxfRooms(D,'pa'); dxfFurn(D,'pa');
  dxfHueco(D); D.lay('COTAS',3); D.dim('COTAS',0,PS,12.75,PS,0.8); D.dim('COTAS',0,PN,0,PS,0.8);
  return D.out();}
function dxfHueco(D){D.lay('HUECO_ESCALERA',8,'DASHED'); D.rect('HUECO_ESCALERA',7.67,1.32,8.57,4.35); D.line('HUECO_ESCALERA',7.67,1.32,8.57,4.35); D.line('HUECO_ESCALERA',7.67,4.35,8.57,1.32);}
function dxfEst(){const D=dxfDoc(), S=STR||stCalc(); dxfCommon(D,'ESTRUCTURA · cimentación, altillo y cubierta','muros de carga, zapatas corridas, pilares, cargaderos y perfiles por capas');
  D.lay('ZAPATAS',6); D.lay('PILARES',1); D.lay('CARGADEROS',4); D.lay('IPE_ALTILLO',5); D.lay('LOSA',8); D.lay('CERCHAS',32); D.lay('PORTICOS',5); D.lay('CORREAS',8); D.lay('REFERENCIAS',7);
  for(const z of TRZ) D.line('CERCHAS',TR.xa,z,TR.xb,z); for(const z of PRZ) D.line('PORTICOS',TR.xa,z,TR.xb,z); for(const x of COR) D.line('CORREAS',x,0.30,x,8.60); for(const z of CORW) D.line('CORREAS',12.54,z,XBI(z)+0.18,z);
  for(const r of S.RUN){const L=Math.hypot(r.x1-r.x0,r.z1-r.z0), nx=-(r.z1-r.z0)/L*r.b/2, nz=(r.x1-r.x0)/L*r.b/2; D.poly('ZAPATAS',[[r.x0+nx,r.z0+nz],[r.x1+nx,r.z1+nz],[r.x1-nx,r.z1-nz],[r.x0-nx,r.z0-nz]]);}
  for(const p of S.P){const h=p.a/2; D.rect('PILARES',p.x-h,p.z-h,p.x+h,p.z+h); D.text('REFERENCIAS',p.x,p.z+h+0.25,0.16,p.id,2);}
  D.rect('CARGADEROS',0.5,0.3,12.5,ST_ZC); for(const c of S.CG) if(!c.nw) c.ax==='x'?D.rect('CARGADEROS',c.c-c.w/2,c.a,c.c+c.w/2,c.b):D.rect('CARGADEROS',c.a,c.c-c.w/2,c.b,c.c+c.w/2);
  D.rect('IPE_ALTILLO',ST_BI.x0,ST_BI.z-0.0455,ST_BI.x1,ST_BI.z+0.0455); D.text('REFERENCIAS',4.5,ST_BI.z-0.15,0.14,ST_BI.P[0]+' anclado cada 1,00 m',2); D.rect('LOSA',0.5,0.30,12.5,8.60); D.rect('LOSA',STQ.x0,STQ.z0,STQ.x1,4.35);
  D.text('TEXTOS',0,10.6,0.2,'Capas: ZAPATAS, PILARES, CARGADEROS, IPE_ALTILLO, LOSA, PORTICOS, CERCHAS y CORREAS. Cuadros en el anejo de estructura (PDF).',0);
  return D.out();}
// ---- alzados y secciones en DXF: aristas del modelo proyectadas, con líneas ocultas eliminadas por profundidad y, en secciones, la línea de corte ----
function dxfRaw(){const D=dxfDoc(); D.P2=true; return D;}
const DXV_PXM=110;   // píxeles por metro del mapa de profundidad
const _dxEdges=new Map();
function dxfLyr(o){for(let p=o;p;p=p.parent){if(p===G.gfurn||p===G.ufurn||p===G.tfurn||p===lampsG) return 'MOBILIARIO'; if(p===stG) return 'ESTRUCTURA'; if(p===eleG) return 'ELECTRICIDAD'; if(p===hidG) return 'INSTALACIONES';
  if(p===G.fence) return 'CERRAMIENTO'; if(p===vegG) return 'VEGETACION'; if(p===G.roofMain||p===G.roofWing||p===G.wingTop) return 'CUBIERTA'; if(p===G.site) return 'URBANIZACION';} return 'ARQUITECTURA';}
const DXF_LC={ARQUITECTURA:7,MOBILIARIO:8,ESTRUCTURA:1,ELECTRICIDAD:30,INSTALACIONES:5,CERRAMIENTO:7,VEGETACION:3,CUBIERTA:32,URBANIZACION:9,CORTE:7};
function dxfView(title,cam,w,H,CY,clip,levels,clipY,opt={}){
  const Wp=Math.round(w*DXV_PXM), Hp=Math.round(H*DXV_PXM);
  // 1) mapa de profundidad de lo visible (mismo estado que las vistas del PDF)
  const rt=new THREE.WebGLRenderTarget(Wp,Hp), dm=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}), oc=new THREE.Color(); renderer.getClearColor(oc); const oa=renderer.getClearAlpha(), bg=scene.background;
  scene.overrideMaterial=dm; scene.background=null; renderer.clippingPlanes=clip?[clip]:[]; renderer.setRenderTarget(rt); renderer.setClearColor(0xffffff,1); renderer.clear(); renderer.render(scene,cam);
  const px=new Uint8Array(Wp*Hp*4); renderer.readRenderTargetPixels(rt,0,0,Wp,Hp,px);
  renderer.setRenderTarget(null); renderer.setClearColor(oc,oa); scene.overrideMaterial=null; scene.background=bg; renderer.clippingPlanes=[]; rt.dispose(); dm.dispose();
  const f0=255/256/255, dep=new Float32Array(Wp*Hp); for(let i=0;i<Wp*Hp;i++){const k=i*4; dep[i]=f0*(px[k]/16777216+px[k+1]/65536+px[k+2]/256+px[k+3]);}
  const dmin=(ix,iy)=>{let m=2; for(let y=Math.max(0,iy-1);y<=Math.min(Hp-1,iy+1);y++) for(let x=Math.max(0,ix-1);x<=Math.min(Wp-1,ix+1);x++){const v=dep[y*Wp+x]; if(v<m) m=v;} return m;};
  const tol=0.03/(cam.far-cam.near), D=opt.D||dxfRaw(); D.lay('CORTE',7); if(!opt.plan){D.lay('NIVELES',3,'DASHED'); D.lay('TERRENO',8); D.lay('TEXTOS',7);}
  const ox=opt.ox??0, oy=opt.oy??CY, toXY=(nx,ny)=>[ox+(nx+1)/2*w,oy+ny*H/2];
  const a=new THREE.Vector3(), b=new THREE.Vector3(), pa=new THREE.Vector3(), pb=new THREE.Vector3(), m4=new THREE.Matrix4(), mi=new THREE.Matrix4();
  const segOut=(x1,y1,x2,y2,l)=>{if(clipY!=null){if(y1<clipY&&y2<clipY) return; if(y1<clipY){const t=(clipY-y1)/(y2-y1); x1+=t*(x2-x1); y1=clipY;} else if(y2<clipY){const t=(clipY-y2)/(y1-y2); x2+=t*(x1-x2); y2=clipY;}} D.lineXY(l,x1,y1,x2,y2);};
  // 2) aristas visibles
  const edge=(A,B,L)=>{let ta=0, tb=1; if(clip){const da=clip.distanceToPoint(A), db=clip.distanceToPoint(B); if(da<0&&db<0) return; if(da<0) ta=da/(da-db); else if(db<0) tb=da/(da-db);}
    pa.copy(A).lerp(B,ta).project(cam); pb.copy(A).lerp(B,tb).project(cam);
    if((pa.x<-1&&pb.x<-1)||(pa.x>1&&pb.x>1)||(pa.y<-1&&pb.y<-1)||(pa.y>1&&pb.y>1)) return;
    const ax=(pa.x+1)/2*Wp, ay=(pa.y+1)/2*Hp, bx=(pb.x+1)/2*Wp, by=(pb.y+1)/2*Hp, len=Math.hypot(bx-ax,by-ay); if(len<0.8) return;
    const n=Math.ceil(len), za=pa.z*0.5+0.5, zb=pb.z*0.5+0.5; let run=-1;
    const vis=t=>{const x=Math.floor(ax+(bx-ax)*t), y=Math.floor(ay+(by-ay)*t); if(x<0||y<0||x>=Wp||y>=Hp) return false; return za+(zb-za)*t<=dmin(x,y)+tol;};
    for(let i=0;i<=n;i++){const t=i/n, v=vis(t); if(v&&run<0) run=t; if((!v||i===n)&&run>=0){const t1=v?t:(i-1)/n; if(t1>run){const [x1,y1]=toXY(pa.x+(pb.x-pa.x)*run,pa.y+(pb.y-pa.y)*run), [x2,y2]=toXY(pa.x+(pb.x-pa.x)*t1,pa.y+(pb.y-pa.y)*t1); segOut(x1,y1,x2,y2,L);} run=-1;}}};
  // 3) línea de corte: intersección de los triángulos con el plano de sección
  const cut=(A,B,C)=>{const d=[clip.distanceToPoint(A),clip.distanceToPoint(B),clip.distanceToPoint(C)], P=[A,B,C], pts=[];
    for(let i=0;i<3;i++){const j=(i+1)%3; if((d[i]<0)!==(d[j]<0)){const t=d[i]/(d[i]-d[j]); pts.push(P[i].clone().lerp(P[j],t));}}
    if(pts.length===2){pa.copy(pts[0]).project(cam); pb.copy(pts[1]).project(cam); if(Math.abs(pa.x)>1.02||Math.abs(pb.x)>1.02||Math.abs(pa.y)>1.02||Math.abs(pb.y)>1.02) return; const [x1,y1]=toXY(pa.x,pa.y), [x2,y2]=toXY(pb.x,pb.y); if(Math.hypot(x2-x1,y2-y1)>0.002) segOut(x1,y1,x2,y2,'CORTE');}};
  const A=new THREE.Vector3(), B=new THREE.Vector3(), C=new THREE.Vector3();
  scene.traverseVisible(o=>{if(o.isSprite||o===skyDome||!o.geometry||!o.geometry.attributes||!o.geometry.attributes.position) return; const g=o.geometry, L=dxfLyr(o); if(g.attributes.position.count>400000) return;
    if(o.isLine){D.lay(L,DXF_LC[L]||7); const P=g.attributes.position, st=o.isLineSegments?2:1; m4.copy(o.matrixWorld); for(let i=0;i+1<P.count;i+=st){a.fromBufferAttribute(P,i).applyMatrix4(m4); b.fromBufferAttribute(P,i+1).applyMatrix4(m4); edge(a,b,L);} return;}
    if(!o.isMesh) return; D.lay(L,DXF_LC[L]||7);
    let E=_dxEdges.get(g.uuid); if(!E){E=new THREE.EdgesGeometry(g,30).attributes.position.array; _dxEdges.set(g.uuid,E);}
    const P=g.attributes.position, I=g.index, nI=o.isInstancedMesh?o.count:1;
    for(let k=0;k<nI;k++){if(o.isInstancedMesh){o.getMatrixAt(k,mi); m4.multiplyMatrices(o.matrixWorld,mi);} else m4.copy(o.matrixWorld);
      for(let i=0;i<E.length;i+=6){a.set(E[i],E[i+1],E[i+2]).applyMatrix4(m4); b.set(E[i+3],E[i+4],E[i+5]).applyMatrix4(m4); edge(a,b,L);}
      if(clip){const nt=I?I.count/3:P.count/3; for(let t=0;t<nt;t++){const i0=I?I.getX(t*3):t*3, i1=I?I.getX(t*3+1):t*3+1, i2=I?I.getX(t*3+2):t*3+2;
        A.fromBufferAttribute(P,i0).applyMatrix4(m4); B.fromBufferAttribute(P,i1).applyMatrix4(m4); C.fromBufferAttribute(P,i2).applyMatrix4(m4); cut(A,B,C);}}}});
  // 4) rasante, niveles y rótulos (alzados y secciones)
  if(!opt.plan){if(clipY!=null) D.lineXY('TERRENO',0,clipY,w,clipY);
    for(const [v,t] of levels){D.lineXY('NIVELES',w-1.2,v,w+0.6,v); D.textXY('NIVELES',w+0.7,v+0.05,0.18,(v>=0?'+':'')+fmt(v,2)+' '+t,0);}
    D.textXY('TEXTOS',0,CY-H/2-0.8,0.4,title,0); D.textXY('TEXTOS',0,CY-H/2-1.35,0.2,''+SITE_T+' · unidades: metros · cota 0,00 = acerado de C/ Cerrillo · líneas obtenidas del modelo 3D con las ocultas eliminadas',0);}
  return opt.ret?D:D.out();}
// ---- conversión de los planos vectoriales (SVG) a DXF: estructura, despieces de armados, instalaciones y esquema unifilar ----
const ACI_PAL=(()=>{const P=[null,[255,0,0],[255,255,0],[0,255,0],[0,255,255],[0,0,255],[255,0,255],[0,0,0],[128,128,128],[192,192,192]];
  const hsv=(h,s,v)=>{const f=(n,k=(n+h/60)%6)=>v-v*s*Math.max(Math.min(k,4-k,1),0); return [f(5)*255,f(3)*255,f(1)*255];};
  for(let i=10;i<250;i++){const hu=Math.floor((i-10)/10)*15, k=(i-10)%10, val=[1,1,0.8,0.8,0.6,0.6,0.5,0.5,0.3,0.3][k], sat=k%2?0.5:1; P[i]=hsv(hu,sat,val);} return P;})();
function aciOf(css){const m=String(css||'').match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/); if(!m) return null; if(m[4]!=null&&+m[4]<0.05) return null; const c=[+m[1],+m[2],+m[3]];
  if(Math.max(...c)<70) return 7; if(Math.min(...c)>235) return null; let best=7, bd=1e9; for(let i=1;i<250;i++){if(i===7) continue; const p=ACI_PAL[i], d=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2; if(d<bd){bd=d; best=i;}} return best;}
function pathPts(d){const tk=String(d).match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)||[], subs=[]; let i=0, cmd='', cx=0, cy=0, sx=0, sy=0, lc=null, cur=null;
  const num=()=>parseFloat(tk[i++]), isN=()=>i<tk.length&&!/[a-zA-Z]/.test(tk[i]), add=(x,y)=>{cur.push([x,y]); cx=x; cy=y;};
  while(i<tk.length){if(/[a-zA-Z]/.test(tk[i])) cmd=tk[i++]; const rel=cmd===cmd.toLowerCase(), C=cmd.toUpperCase();
    if(C==='Z'){if(cur&&cur.length){cur.push([sx,sy]); cx=sx; cy=sy;} lc=null; if(!isN()) continue;}
    if(C==='M'){const x=num()+(rel?cx:0), y=num()+(rel?cy:0); cur=[]; subs.push(cur); add(x,y); sx=x; sy=y; cmd=rel?'l':'L'; lc=null; continue;}
    if(!cur){cur=[[cx,cy]]; subs.push(cur);}
    if(C==='L'){add(num()+(rel?cx:0),num()+(rel?cy:0)); lc=null;}
    else if(C==='H'){add(num()+(rel?cx:0),cy); lc=null;} else if(C==='V'){add(cx,num()+(rel?cy:0)); lc=null;}
    else if(C==='C'||C==='S'||C==='Q'||C==='T'){let x1,y1,x2,y2,x,y; const x0=cx, y0=cy;
      if(C==='C'){x1=num()+(rel?cx:0); y1=num()+(rel?cy:0); x2=num()+(rel?cx:0); y2=num()+(rel?cy:0);} else if(C==='S'){x1=lc&&lc.t==='c'?2*cx-lc.x:cx; y1=lc&&lc.t==='c'?2*cy-lc.y:cy; x2=num()+(rel?cx:0); y2=num()+(rel?cy:0);}
      else if(C==='Q'){x1=num()+(rel?cx:0); y1=num()+(rel?cy:0);} else {x1=lc&&lc.t==='q'?2*cx-lc.x:cx; y1=lc&&lc.t==='q'?2*cy-lc.y:cy;}
      x=num()+(rel?cx:0); y=num()+(rel?cy:0); const cub=C==='C'||C==='S';
      for(let s=1;s<=12;s++){const t=s/12, u=1-t; if(cub) add(u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x, u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y); else add(u*u*x0+2*u*t*x1+t*t*x, u*u*y0+2*u*t*y1+t*t*y);}
      lc=cub?{t:'c',x:x2,y:y2}:{t:'q',x:x1,y:y1}; cx=x; cy=y;}
    else if(C==='A'){let rx=Math.abs(num()), ry=Math.abs(num()); const ph=num()*Math.PI/180, fa=num(), fs=num(), x=num()+(rel?cx:0), y=num()+(rel?cy:0), x0=cx, y0=cy; lc=null;
      if(!rx||!ry){add(x,y); continue;} const cp=Math.cos(ph), sp=Math.sin(ph), dx=(x0-x)/2, dy=(y0-y)/2, x1p=cp*dx+sp*dy, y1p=-sp*dx+cp*dy, lam=x1p*x1p/(rx*rx)+y1p*y1p/(ry*ry); if(lam>1){rx*=Math.sqrt(lam); ry*=Math.sqrt(lam);}
      const sg=(fa===fs?-1:1)*Math.sqrt(Math.max(0,(rx*rx*ry*ry-rx*rx*y1p*y1p-ry*ry*x1p*x1p)/(rx*rx*y1p*y1p+ry*ry*x1p*x1p))), cxp=sg*rx*y1p/ry, cyp=-sg*ry*x1p/rx, ccx=cp*cxp-sp*cyp+(x0+x)/2, ccy=sp*cxp+cp*cyp+(y0+y)/2;
      const ang=(ux,uy,vx,vy)=>Math.atan2(ux*vy-uy*vx,ux*vx+uy*vy), t1=ang(1,0,(x1p-cxp)/rx,(y1p-cyp)/ry); let dt=ang((x1p-cxp)/rx,(y1p-cyp)/ry,(-x1p-cxp)/rx,(-y1p-cyp)/ry); if(!fs&&dt>0) dt-=2*Math.PI; else if(fs&&dt<0) dt+=2*Math.PI;
      const n=Math.max(4,Math.ceil(Math.abs(dt)/(Math.PI/12))); for(let s=1;s<=n;s++){const t=t1+dt*s/n; add(ccx+rx*Math.cos(t)*cp-ry*Math.sin(t)*sp, ccy+rx*Math.cos(t)*sp+ry*Math.sin(t)*cp);}}
    else i++;}
  return subs.filter(s=>s.length>1);}
// svg: texto; map(x,y)→[X,Y] en unidades del DXF; hs: factor de altura de texto (unidades DXF por px)
function svgToDxf(svg,map,hs,title,D0){const D=D0||dxfDoc(); D.lay('LINEAS',7); D.lay('TEXTOS',7); D.lay('RELLENOS',8); D.lay('TRAZOS',7,'DASHED');
  const host=document.createElement('div'); host.style.cssText='position:absolute;left:-100000px;top:0;visibility:hidden;pointer-events:none'; host.innerHTML=svg; document.body.appendChild(host);
  const root=host.querySelector('svg'); if(!root){host.remove(); return D;}
  const P=(m,x,y)=>map(m.a*x+m.c*y+m.e,m.b*x+m.d*y+m.f);
  const seg=(l,c,dash,pts,closed)=>{for(let k=0;k+1<pts.length;k++) D.lineC(dash?'TRAZOS':l,c,...pts[k],...pts[k+1]); if(closed&&pts.length>2) D.lineC(dash?'TRAZOS':l,c,...pts[pts.length-1],...pts[0]);};
  try{for(const el of root.querySelectorAll('*')){const tag=el.tagName.toLowerCase(); if(['defs','title','desc','style','tspan','clippath','pattern','marker','lineargradient','radialgradient','stop','mask'].includes(tag)) continue; if(el.closest('defs,clipPath,pattern,marker,mask')) continue;
      const cs=getComputedStyle(el); if(cs.display==='none'||cs.visibility==='hidden'&&el!==root) {} const m=el.getCTM&&el.getCTM(); if(!m) continue;
      const sc=aciOf(cs.stroke), fc=aciOf(cs.fill), sw=parseFloat(cs.strokeWidth)||1, dash=cs.strokeDasharray&&cs.strokeDasharray!=='none', col=sc||fc||7, hasS=sc!=null&&sw>0.01;
      const A=n=>parseFloat(el.getAttribute(n)||0);
      if(tag==='line'){if(hasS) seg('LINEAS',sc,dash,[P(m,A('x1'),A('y1')),P(m,A('x2'),A('y2'))]);}
      else if(tag==='rect'){const x=A('x'), y=A('y'), w=A('width'), h=A('height'); if(!(w>0&&h>0)) continue; const q=[P(m,x,y),P(m,x+w,y),P(m,x+w,y+h),P(m,x,y+h)];
        if(fc!=null&&!(el===root.firstElementChild&&w>=root.viewBox.baseVal.width*0.95)) D.solid('RELLENOS',fc,q); if(hasS) seg('LINEAS',sc,dash,q,true);}
      else if(tag==='circle'||tag==='ellipse'){const cx=A('cx'), cy=A('cy'), rx=tag==='circle'?A('r'):A('rx'), ry=tag==='circle'?A('r'):A('ry'), pts=[]; for(let k=0;k<=24;k++){const t=k/24*2*Math.PI; pts.push(P(m,cx+rx*Math.cos(t),cy+ry*Math.sin(t)));}
        seg('LINEAS',hasS?sc:col,dash,pts,false); if(fc!=null&&rx*hs<0.5){const c0=P(m,cx,cy), r=Math.hypot(pts[0][0]-c0[0],pts[0][1]-c0[1])*0.7; D.solid('RELLENOS',fc,[[c0[0]-r,c0[1]-r],[c0[0]+r,c0[1]-r],[c0[0]+r,c0[1]+r],[c0[0]-r,c0[1]+r]]);}}
      else if(tag==='polyline'||tag==='polygon'){const nums=(el.getAttribute('points')||'').trim().split(/[\s,]+/).map(Number), pts=[]; for(let k=0;k+1<nums.length;k+=2) pts.push(P(m,nums[k],nums[k+1])); seg('LINEAS',hasS?sc:col,dash,pts,tag==='polygon');}
      else if(tag==='path'){for(const sp of pathPts(el.getAttribute('d')||'')) seg('LINEAS',hasS?sc:col,dash,sp.map(([x,y])=>P(m,x,y)),false);}
      else if(tag==='text'){const t=(el.textContent||'').replace(/\s+/g,' ').trim(); if(!t) continue; const fs=parseFloat(cs.fontSize)||8, an=cs.textAnchor, x=A('x')+(parseFloat(el.getAttribute('dx'))||0), y=A('y')+(parseFloat(el.getAttribute('dy'))||0);
        const p=P(m,x,y), p2=P(m,x+10,y), rot=Math.atan2(p2[1]-p[1],p2[0]-p[0])*180/Math.PI, k=Math.hypot(p2[0]-p[0],p2[1]-p[1])/10;
        D.textC('TEXTOS',fc||sc||7,p[0],p[1],fs*k*0.78,t,an==='middle'?1:an==='end'?2:0,Math.abs(rot)<0.01?0:rot);}}}
  finally{host.remove();}
  if(title) D.textXY('TEXTOS',...map(0,-14),hs*16,title,0);
  return D;}
// ---- vistas del modelo (plantas con corte, cubiertas, alzados y secciones) ----
async function dxfModelViews(){const sprH=[], ids=['up','rf','fu','lb','fl','sat','ed','li','le'], out=[], H=10.5, CY=3.75, PW=28, PH=14, PCX=CX, PCZ=CZ;
  const saved={tab,cut:$('h').value,sunD:$('sunD').value,sunH:$('sunH').value,play:SUN.play,chk:Object.fromEntries(ids.map(k=>[k,$(k).checked])),bg:scene.background.clone(),cam:camera.position.clone(),tgt:controls.target.clone(),veg:vegG.visible,ext:extG.visible};
  PDFX.fogN=scene.fog.near; PDFX.fogF=scene.fog.far; SUN.play=false;
  const LE=[[0,'acerado C/ Cerrillo'],[HY,'planta baja'],[FL1+HY,'altillo'],[RE+HY,'alero'],[RR+HY,'cumbrera']], LP=LE.filter(l=>l[1]!=='altillo').concat([[FL1+HY+0.07,'cubierta trasera']]);
  const st=o=>{pdfState({white:true,sat:false,fl:false,ed:false,li:false,le:false,fu:true,up:true,rf:true,sunD:80,sunH:13,lb:false,...o}); vegG.visible=false; extG.visible=false; if(typeof MZ!=='undefined'&&MZ.g) MZ.g.visible=false;
    scene.traverse(x=>{if(x.isSprite&&x.visible){x.visible=false; sprH.push(x);}}); scene.updateMatrixWorld(true);};
  const step=async t=>{pdfMsg('Planos DXF: '+t+'…'); await new Promise(r=>setTimeout(r,30));};
  const plan=(title,clipY,cfg)=>{const cam=ortho(PW,PH,[PCX-CX,60,PCZ-CZ],[PCX-CX,0,PCZ-CZ],[0,0,-1]), D=dxfDoc(); dxfCommon(D,title,'escala de trazado 1:100 (1 unidad = 1 m)');
    dxfView(title,cam,PW,PH,0,clipY!=null?new THREE.Plane(new THREE.Vector3(0,-1,0),clipY):null,[],null,{plan:true,ox:PCX-PW/2,oy:PZ-PCZ,D,ret:true}); cfg&&cfg(D); return D.out();};
  try{
    await step('planta baja'); st({tab:'pb'});
    out.push({name:'01_Arquitectura/Cerrillo24_planta_baja.dxf',data:plan('PLANTA BAJA · corte a +1,00 m',HY+1.0,D=>{dxfRooms(D,'pb'); dxfPillars(D,'pb'); dxfStairDims(D);})});
    await step('altillo'); st({tab:'pa'});
    out.push({name:'01_Arquitectura/Cerrillo24_altillo.dxf',data:plan('ALTILLO · corte a +1,00 m sobre el forjado',HY+FL1+1.0,D=>{dxfRooms(D,'pa'); dxfPillars(D,'pa'); dxfHueco(D); D.lay('COTAS',3); D.dim('COTAS',0,PS,12.75,PS,0.8); D.dim('COTAS',0,PN,0,PS,0.8);})});
    await step('cubiertas'); st({tab:'all',fu:false});
    out.push({name:'01_Arquitectura/Cerrillo24_cubiertas.dxf',data:plan('PLANTA DE CUBIERTAS',null,null)});
    st({tab:'all',fu:false});
    const V=[['Cerrillo24_alzado_calle_Cerrillo.dxf','ALZADO A C/ CERRILLO (SUROESTE)',ortho(26,H,[-60,CY,0],[0,CY,0]),26,null,LE,0,true],
      ['Cerrillo24_alzado_posterior_patio.dxf','ALZADO POSTERIOR DESDE EL PATIO (NORESTE), SIN CERRAMIENTO',ortho(26,H,[60,CY,0],[0,CY,0]),26,null,LP,0,false],
      ['Cerrillo24_alzado_sureste.dxf','ALZADO LATERAL SURESTE (MEDIANERA)',ortho(34,H,[0,CY,60],[0,CY,0]),34,null,LE,0,true],
      ['Cerrillo24_alzado_noroeste_patio.dxf','ALZADO LATERAL NOROESTE Y FACHADA AL PATIO, SIN CERRAMIENTO',ortho(34,H,[0,CY,-60],[0,CY,0]),34,null,LE,0,false],
      ['Cerrillo24_seccion_A-A.dxf','SECCIÓN A-A (LONGITUDINAL, POR SALÓN, COCINA, BAÑO 2 Y LAVANDERÍA)',ortho(34,H,[0,CY,60],[0,CY,0]),34,new THREE.Plane(new THREE.Vector3(0,0,-1),7.1-CZ),LE,-1,true],
      ['Cerrillo24_seccion_B-B.dxf','SECCIÓN B-B (TRANSVERSAL, POR LA ESCALERA, LA COCHERA Y EL SALÓN)',ortho(26,H,[60,CY,0],[0,CY,0]),26,new THREE.Plane(new THREE.Vector3(-1,0,0),8.12-CX),LE,-1,true]];
    for(const [fn,title,cam,w,clip,lev,clipY,fence] of V){await step(title.split(' (')[0].toLowerCase()); G.fence.visible=fence; scene.updateMatrixWorld(true); out.push({name:'01_Arquitectura/'+fn,data:dxfView(title,cam,w,H,CY,clip,lev,clipY)}); G.fence.visible=true;}}
  finally{const safe=f=>{try{f();}catch(e){console.warn(e);}};
    safe(()=>{renderer.clippingPlanes=[]; G.fence.visible=true; scene.fog.near=PDFX.fogN; scene.fog.far=PDFX.fogF; if(PDFX.sh!=null){sun.castShadow=PDFX.sh; PDFX.sh=null;} vegG.visible=saved.veg; extG.visible=saved.ext; if(typeof MZ!=='undefined'&&MZ.g) MZ.g.visible=true; sprH.forEach(o=>o.visible=true);});
    safe(()=>{for(const k of ids) $(k).checked=saved.chk[k]; $('h').value=saved.cut; CUTH=+saved.cut; $('sunD').value=saved.sunD; $('sunH').value=saved.sunH; setSun(); updateEnv();});
    safe(()=>{skyDome.visible=true; scene.background=saved.bg; SUN.play=saved.play; select(saved.tab); camera.position.copy(saved.cam); controls.target.copy(saved.tgt); resize();});}
  return out;}
// ---- láminas vectoriales: estructura, despieces de armados, cuadro de pilares e instalaciones ----
function dxfSheets(){const out=[], err=[], Y0=PZ;
  const planMap=(k,ox,bx,oz,bz)=>(x,y)=>[(x-bx)/k+ox, Y0-((y-bz)/k+oz)];
  const raw=(x,y)=>[x,-y];   // láminas sin escala: 1 unidad = 1 px de la lámina (≈ mm)
  const add=(name,f)=>{try{const d=f(); if(d) out.push({name,data:d});}catch(e){console.warn(name,e); err.push(name+': '+(e&&e.message||e));}};
  if(!STR) STR=stCalc();
  const stT={cim:'PLANO DE CIMENTACIÓN · zapatas corridas de muros y solera de 20 cm',al:'ALTILLO · losa de hormigón de 15 cm, muros de carga, pilares y cargaderos',cu:'ESTRUCTURA DE CUBIERTA · cercha central, pórticos IPE 180 y correas ZF'}, stF={cim:'Cerrillo24_E01_cimentacion.dxf',al:'Cerrillo24_E02_altillo.dxf',cu:'Cerrillo24_E03_cubierta.dxf'};
  for(const w of ['cim','al','cu']) add('02_Estructura/'+stF[w],()=>svgToDxf(stPlan(w,true),planMap(52,ST_BB[0],0,ST_BB[2],0),1/52,stT[w]).out());
  for(const [fn,f,t] of [['Cerrillo24_E04_cercha_tipo.dxf',stTruss,'CERCHA CENTRAL'],['Cerrillo24_E05_detalles.dxf',stDet,'DETALLES · apoyos del panel en medianeras y muro de división']]) add('02_Estructura/'+fn,()=>svgToDxf(f().svg,raw,1,t+' · sin escala (1 unidad = 1 px de la lámina)').out());
  add('02_Estructura/Cerrillo24_E06_cuadros_de_muros_y_zapatas.dxf',()=>{const T=stTables(STR), D=dxfDoc(); D.lay('CUADRO',7); D.lay('TEXTOS',7); let y0=0;
    for(const [k,t,cw] of [['pl','CUADRO DE PILARES',[16,34,36,22,20,20,20,24,18,16]],['mu','CUADRO DE MUROS DE CARGA',[70,40,20,22,22,22,26,18,16]],['cg','CUADRO DE CARGADEROS',[100,20,34,28,24,34,34,16]],['co','CUADRO DE ZAPATAS CORRIDAS',[80,20,32,24,24,100,16]]]){const all=[ST_H[k],...T[k]].map(r=>r.map(c=>String(c).replace('✓','OK').replace('✕','NO'))), rh=7, X=[0]; for(const c of cw) X.push(X[X.length-1]+c); D.textXY('TEXTOS',0,y0+4,5,t,0);
      all.forEach((r,i)=>{const y=y0-i*rh; D.lineXY('CUADRO',0,y,X[X.length-1],y); r.forEach((c,j)=>D.textXY('TEXTOS',X[j]+1.2,y-rh+2,2.4,c,0));}); const yb=y0-all.length*rh; D.lineXY('CUADRO',0,yb,X[X.length-1],yb); for(const x of X) D.lineXY('CUADRO',x,y0,x,yb); y0=yb-20;}
    return D.out();});
  add('02_Estructura/Cerrillo24_E07_estructura_conjunto.dxf',dxfEst);
  if(!HIDE.includes('ins')){const E=eCalc(), Hh=hCalc();
    for(const fl of ['pb','pa']) add(`03_Instalaciones/Cerrillo24_I0${fl==='pb'?1:2}_electricidad_${fl==='pb'?'planta_baja':'altillo'}.dxf`,()=>{const pb=fl==='pb'; return svgToDxf(ePlan(E,fl,true),planMap(pb?27:34,-0.6,10,-0.6,20),pb?1/27:1/34,pb?'ELECTRICIDAD · PLANTA BAJA Y PATIO · receptores y recorrido de tubos':'ELECTRICIDAD · ALTILLO · receptores y recorrido de tubos').out();});
    add('03_Instalaciones/Cerrillo24_I03_esquema_unifilar.dxf',()=>svgToDxf(eUnifilar(E,true),raw,1,`ESQUEMA UNIFILAR · ${fmt(E.Pc/1000,2)} kW · IGA ${E.IGA} A · sin escala`).out());
    let n=4; for(const [w,fl,t] of [['agua','pb','FONTANERÍA · AGUA FRÍA, ACS Y RETORNO'],['calgas','pb','SUELO RADIANTE Y REFRESCANTE CON AEROTERMIA'],['san','pb','SANEAMIENTO · RESIDUALES Y PLUVIALES'],['clifv','pb','CLIMATIZACIÓN, AEROTERMIA Y FOTOVOLTAICA']]){
      const nm={agua:'fontaneria',calgas:'calefaccion',san:'saneamiento',clifv:'climatizacion_y_fotovoltaica'}[w];
      add(`03_Instalaciones/Cerrillo24_I${String(n++).padStart(2,'0')}_${nm}.dxf`,()=>{return svgToDxf(hPlan(Hh,w,fl,true),planMap(26,-4.6,10,-0.7,20),1/26,t).out();});}}
  return {out,err};}
function zipFiles(files){const T=zipStore.T||(zipStore.T=Array.from({length:256},(_,n)=>{let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; return c>>>0;}));
  const d=new Date(), dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(), tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  const parts=[], cens=[]; let off=0;
  for(const f of files){const nm=new TextEncoder().encode(f.name), data=f.data; let crc=~0; for(let i=0;i<data.length;i++) crc=T[(crc^data[i])&255]^(crc>>>8); crc=(~crc)>>>0;
    const loc=new DataView(new ArrayBuffer(30)); [[0,0x04034b50,4],[4,20,2],[6,0x0800,2],[8,0,2],[10,tm,2],[12,dt,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,nm.length,2],[28,0,2]].forEach(([o,v,n])=>n===4?loc.setUint32(o,v,true):loc.setUint16(o,v,true));
    const cen=new DataView(new ArrayBuffer(46)); [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x0800,2],[10,0,2],[12,tm,2],[14,dt,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,nm.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,off,4]].forEach(([o,v,n])=>n===4?cen.setUint32(o,v,true):cen.setUint16(o,v,true));
    parts.push(loc,nm,data); cens.push(cen,nm); off+=30+nm.length+data.length;}
  const csz=cens.reduce((s,x)=>s+(x.byteLength||x.length),0), end=new DataView(new ArrayBuffer(22)); [[0,0x06054b50,4],[4,0,2],[6,0,2],[8,files.length,2],[10,files.length,2],[12,csz,4],[16,off,4],[20,0,2]].forEach(([o,v,n])=>n===4?end.setUint32(o,v,true):end.setUint16(o,v,true));
  return new Blob([...parts,...cens,end],{type:'application/zip'});}
async function exportDxf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando los planos en DXF…');
  try{await new Promise(r=>setTimeout(r,30)); const st=xStamp(); let ev=[], note='';
    try{ev=await dxfModelViews();}catch(e){console.warn('Vistas del modelo en DXF',e); note+='No se pudieron generar las plantas, alzados y secciones a partir del modelo en este navegador ('+(e&&e.message||e)+'). Van las plantas esquemáticas.\r\n'; ev=[{name:'01_Arquitectura/Cerrillo24_planta_baja.dxf',data:dxfPB()},{name:'01_Arquitectura/Cerrillo24_altillo.dxf',data:dxfPA()}];}
    pdfMsg('Planos DXF: estructura, despieces e instalaciones…'); await new Promise(r=>setTimeout(r,30)); const SH=dxfSheets(); if(SH.err.length) note+='Láminas que no se pudieron convertir: '+SH.err.join('; ')+'\r\n';
    const files=[...ev,...SH.out,{name:'LEEME.txt',data:new TextEncoder().encode('Planos de la vivienda con cochera de C/ Cerrillo 24 (Cabeza del Buey) en DXF R12 (AutoCAD, BricsCAD, LibreCAD, DraftSight, QCAD...).\r\n\r\n01_Arquitectura: planta baja y altillo con corte a 1,00 m, cubiertas, cuatro alzados y dos secciones. Se obtienen del modelo 3D con las lineas ocultas eliminadas. En metros: X = desde la fachada hacia el fondo, Y = 8,90 - z; cota 0,00 = acerado de C/ Cerrillo.\r\n  Capas: CORTE (lo seccionado), ARQUITECTURA, MOBILIARIO, CERRAMIENTO, URBANIZACION, CUBIERTA, ESTANCIAS, COTAS, PILARES, PARCELA, NIVELES, TERRENO, TEXTOS.\r\n02_Estructura: cimentacion, altillo y cubierta en metros, en el mismo sistema que las plantas; cercha y detalles sin escala (1 unidad = 1 px de la lamina); cuadro de pilares y cimentacion; estructura en conjunto por capas.\r\n03_Instalaciones: electricidad (planta baja y altillo) y otras instalaciones en metros; esquema unifilar sin escala.\r\nLos colores de los planos se conservan como color de entidad (ACI).\r\nPara imprimir a 1:100 los planos en metros: 1 unidad = 10 mm.\r\n'+(note?'\r\nAVISOS:\r\n'+note:''))}];
    pdfMsg(null); await saveFile(`${FN}_planos_DXF_${st}.zip`,zipFiles(files),'.zip');}
  catch(e){alertBox('No se pudieron generar los DXF: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ===================== Presupuesto en BC3 (FIEBDC-3), para Presto, Arquímedes, TCQ, Menfis… =====================
// Raíz CER24## > capítulos NN# > partidas NN.MM con unidad, resumen, texto largo, precio y medición; porcentajes de GG, BI e IVA en ~K.
function bc3Txt(t,max){let s=String(t).replace(/[|~\\]/g,'/').replace(/€/g,'EUR').replace(/[–—]/g,'-').replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/…/g,'...').replace(/\s+/g,' ').trim(); if(max&&s.length>max) s=s.slice(0,max-1)+'…'.replace('…','.'); return s;}
function bc3Unit(u){return String(u).replace('m²','m2').replace('m³','m3').replace('ud.','ud');}
function bc3Build(mode,noP){const R=bCalc(mode), d=new Date(), p2=n=>String(n).padStart(2,'0'), fch=p2(d.getDate())+p2(d.getMonth()+1)+String(d.getFullYear()).slice(2), N=(v,k=2)=>(Math.round(v*10**k)/10**k).toFixed(k);
  const L=[], title={full:'Presupuesto completo',noext:'Presupuesto completo sin exterior',min:'Punto mínimo habitable'}[mode]+(noP?' · mediciones sin precios':'');
  L.push(`~V|Cerrillo 24|FIEBDC-3/2016\\${p2(d.getDate())}${p2(d.getMonth()+1)}${d.getFullYear()}|Modelo 3D Cerrillo 24|${bc3Txt(SITE_T)}\\|ANSI|${bc3Txt(title)}|2||||`);
  L.push(`~K|\\2\\2\\3\\2\\2\\2\\2\\EUR\\|0\\${N(noP?0:bPct.gg)}\\${N(noP?0:bPct.bi)}\\0\\${N(noP?0:bPct.iva)}|\\3\\2\\2\\2\\2\\2\\2\\2\\2\\2\\2\\2\\EUR\\|`);
  L.push(`~C|CER24##||${bc3Txt('Vivienda C/ Cerrillo 24 · '+title,100)}|${N(noP?0:R.pem)}|${fch}|0|`);
  L.push(`~D|CER24##|${R.ch.map(c=>`${c.c}#\\1\\1\\`).join('')}|`);
  L.push(`~T|CER24##|${bc3Txt('Vivienda con cochera entre medianeras en C/ Cerrillo 24, Cabeza del Buey (Badajoz). '+title+'. Mediciones obtenidas del modelo 3D. Precios de la Base de Precios de la Construcción de la Junta de Extremadura donde se indica su código; el resto, estimados.')}|`);
  for(const c of R.ch){L.push(`~C|${c.c}#||${bc3Txt(c.name,100)}|${N(noP?0:c.t)}|${fch}|0|`);
    L.push(`~D|${c.c}#|${c.rows.map(r=>`${r.c}\\1\\${N(r.q,3)}\\`).join('')}|`);
    c.rows.forEach((r,k)=>{L.push(`~C|${r.c}|${bc3Unit(r.u)}|${bc3Txt(r.d,100)}|${N(noP?0:r.pr)}|${fch}|0|`);
      L.push(`~T|${r.c}|${bc3Txt(r.d+(r.jx?` (Base de Precios de la Junta de Extremadura: ${r.jx})`:''))}|`);
      L.push(`~M|${c.c}#\\${r.c}|${R.ch.indexOf(c)+1}\\${k+1}\\|${N(r.q,3)}|\\${bc3Txt(r.auto?'Medición del modelo 3D':'Medición estimada',60)}\\1\\${N(r.q,3)}\\\\\\|`);});}
  const s=L.join('\r\n')+'\r\n', u=new Uint8Array(s.length);
  for(let i=0;i<s.length;i++){const ch=s.charCodeAt(i); u[i]=ch<256?ch:63;} return u;}
async function exportBc3(){if(HIDE.includes('bud')) return; const noP=HIDE.includes('pre'); pdfMsg('Preparando el presupuesto en BC3…');
  try{await new Promise(r=>setTimeout(r,30)); const st=xStamp();
    const files=noP?[{name:'Cerrillo24_mediciones.bc3',data:bc3Build('full',true)}]:[{name:'Cerrillo24_presupuesto_completo.bc3',data:bc3Build('full')},{name:'Cerrillo24_presupuesto_sin_exterior.bc3',data:bc3Build('noext')},{name:'Cerrillo24_punto_minimo_habitable.bc3',data:bc3Build('min')}];
    files.push({name:'LEEME.txt',data:new TextEncoder().encode('Presupuesto de la vivienda de C/ Cerrillo 24 (Cabeza del Buey) en formato FIEBDC-3 (BC3), juego de caracteres ANSI (Windows-1252).\r\nSe abre con Presto, Arquímedes, TCQ, Menfis, Gest y otros programas de mediciones.\r\n'+(noP?'Mediciones sin precios, para pedir ofertas.\r\n':'Tres archivos: presupuesto completo, completo sin exterior y punto mínimo habitable. Precios con la actualización y los cambios aplicados en el modelo; GG, BI e IVA en la cabecera (~K).\r\n'))});
    pdfMsg(null); await saveFile(`${FN}_${noP?'mediciones':'presupuesto'}_BC3_${st}.zip`,zipFiles(files),'.zip');}
  catch(e){alertBox('No se pudo generar el BC3: '+(e.message||e));} finally{pdfMsg(null);}}
// ---------- memoria de calidades ----------
async function exportCalPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando la memoria de calidades…');
  try{const jsPDF=await pdfLibs(), doc=new jsPDF({unit:'mm',format:'a4',compress:true}), ACC=[120,86,52], Q=calQ();
    const foot=()=>{const W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight(); doc.setFontSize(7); doc.setTextColor(120); doc.text('Memoria de calidades · C/ Cerrillo 24 · Cabeza del Buey',14,H-7); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,W-14,H-7,{align:'right'}); doc.setTextColor(0);};
    const st={font:'helvetica',fontSize:8.3,cellPadding:1.6,lineColor:[220,216,208],lineWidth:0.1,valign:'top'};
    doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.text('Memoria de calidades',14,17); doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(80);
    doc.text(doc.splitTextToSize(pdfSafe('Vivienda con cochera · C/ Cerrillo 24 · Cabeza del Buey. Formación de los elementos constructivos comunes y acabados de cada estancia. Las calidades marcadas con * sustituyen a las de la situación inicial del proyecto.'),182),14,23); doc.setTextColor(0);
    let y=33, body=[];
    const flush=t=>{if(!body.length) return; doc.autoTable({startY:y,head:[[pdfSafe(t),'Calidad','Formación']],body,theme:'grid',styles:st,headStyles:{fillColor:ACC,textColor:255},columnStyles:{0:{cellWidth:38,fontStyle:'bold'},1:{cellWidth:50}},margin:{left:14,right:14,bottom:14},didDrawPage:foot}); y=doc.lastAutoTable.finalY+6; body=[];};
    let sec='';
    for(const e of CAL_EL){if(e.s){flush(sec); sec=e.s; continue;} const oi=+(CALS.el[e.k]||0), o=e.o[oi]||e.o[0]; body.push([pdfSafe(e.t),pdfSafe(o.n+(oi?' *':'')),pdfSafe(o.i)]);}
    flush(sec);
    for(const [fk,ft] of [['pb','Estancias de planta baja'],['pa','Altillo']]){
      const rows=CAL_R.filter(r=>r[1]===fk).map(([n,,,,dF,dW,dC])=>{const [f,w,c]=calRoomSel(n), q=Q[n]; return [pdfSafe(n)+'\n'+fmt(q.a,2)+' m²',pdfSafe(CAL_F[f].n+(f!==dF?' *':'')),pdfSafe(CAL_W[w].n+(w!==dW?' *':'')),pdfSafe(CAL_C[c].n+(c!==dC?' *':''))];});
      doc.autoTable({startY:y,head:[[pdfSafe(ft),'Suelo','Paredes','Techo']],body:rows,theme:'grid',styles:st,headStyles:{fillColor:ACC,textColor:255},columnStyles:{0:{cellWidth:36,fontStyle:'bold'}},margin:{left:14,right:14,bottom:14},didDrawPage:foot}); y=doc.lastAutoTable.finalY+6;}
    const used=new Set(); for(const [n] of CAL_R) calRoomSel(n).forEach((id,i)=>used.add(i+':'+id));
    const det=[...used].map(k=>{const [i,id]=k.split(':'), T=[CAL_F,CAL_W,CAL_C][+i]; return [['Suelo','Paredes','Techo'][+i],pdfSafe(T[id].n),pdfSafe(T[id].i)];});
    doc.autoTable({startY:y,head:[['Acabado','Calidad','Formación']],body:det,theme:'grid',styles:st,headStyles:{fillColor:ACC,textColor:255},columnStyles:{0:{cellWidth:20},1:{cellWidth:60}},margin:{left:14,right:14,bottom:14},didDrawPage:foot});
    pdfMsg(null); await saveFile(`${FN}_calidades_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ---------- informe de licitaciones ----------
async function exportLicPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el informe de licitaciones…');
  try{const jsPDF=await pdfLibs(), doc=new jsPDF({orientation:'landscape',unit:'mm',format:'a4',compress:true}), ACC=[47,95,138], K=licCombo(), M=ofModel(), CH=licChapters(), pc=(a,b)=>b?(a>=b?'+':'')+fmt((a/b-1)*100,1)+' %':'—';
    const foot=()=>{const W=doc.internal.pageSize.getWidth(), H=doc.internal.pageSize.getHeight(); doc.setFontSize(7); doc.setTextColor(120); doc.text('Licitación por lotes · C/ Cerrillo 24 · Cabeza del Buey · importes de contrata sin IVA salvo indicación',12,H-6); doc.text('Página '+doc.internal.getCurrentPageInfo().pageNumber,W-12,H-6,{align:'right'}); doc.setTextColor(0);};
    const sec=t=>{doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(...ACC); doc.text(pdfSafe(t),12,14); doc.setTextColor(0); doc.setFont('helvetica','normal');};
    const tbl=(y,head,body,cs={})=>doc.autoTable({startY:y,head:[head.map(pdfSafe)],body:body.map(r=>r.map(c=>typeof c==='string'?pdfSafe(c):c)),theme:'grid',styles:{font:'helvetica',fontSize:7.8,cellPadding:1.3,lineColor:[220,216,208],lineWidth:0.1,valign:'top'},headStyles:{fillColor:ACC,textColor:255,fontSize:8},columnStyles:cs,margin:{left:12,right:12,top:18,bottom:12},didDrawPage:foot});
    const R=(n)=>({halign:'right'}), est=e=>ESTL[e]||e;
    doc.setFont('helvetica','bold'); doc.setFontSize(15); doc.text('Informe de licitaciones',12,15); doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(80);
    doc.text(pdfSafe(`Presupuesto por lotes: ${eur(K.tot)} con IVA (modelo ${eur(K.mtot)}, ${pc(K.tot,K.mtot)}) · ${K.nLots} lotes · ${EST.slice(1).map(e=>K.nSt[e]+' '+ESTL[e].toLowerCase()).join(' · ')} · ${K.nLots-K.nAdj} con importe del presupuesto`),12,21); doc.setTextColor(0);
    tbl(27,['Lote','Estado','Licitante','Sin IVA','IVA','Con IVA','Frente al modelo'],K.lots.map(x=>[x.l.n+(x.l.main?' (contratista principal)':''),est(x.o?x.o.est:'presupuesto'),x.est?'Importe del presupuesto':(x.o.n||'Licitante sin nombre')+(x.D?` · ${x.D} meses`:''),eur(x.pec),eur(x.iva),eur(x.tot),x.est?'':pc(x.pec,x.mp)]).concat([[{content:'Total',styles:{fontStyle:'bold'}},'','',eur(K.pec),eur(K.iva),{content:eur(K.tot),styles:{fontStyle:'bold'}},pc(K.tot,K.mtot)]]),{3:R(),4:R(),5:R(),6:R()});
    doc.addPage(); sec('Capítulos: lote, estado e importe vigente');
    tbl(18,['Capítulo','Lote','Estado','Licitante','Modelo sin IVA','Vigente sin IVA','Vigente con IVA'],CH.map(c=>[c.c+' '+c.n,c.lote,est(c.st),c.lic,eur(c.mv),eur(c.pec),eur(c.tot)]),{4:R(),5:R(),6:R()});
    for(const l of OFS.lotes){const O=OFS.ofs.filter(o=>o.lote===l.id), caps=lotCaps(l.id,M); if(!O.length||!caps.length) continue; const mp=caps.reduce((s,c)=>s+c.v,0);
      doc.addPage(); sec('Comparativa de ofertas · '+l.n);
      tbl(18,['Capítulo','Modelo',...O.map(o=>(o.n||'Licitante sin nombre')+' · '+est(o.est))],caps.map(c=>[c.c+' '+c.n,eur(c.v),...O.map(o=>{const v=effCap(o,c).v; return v?eur(v)+' ('+pc(v,c.v)+')':'—';})])
        .concat([[{content:'Total sin IVA',styles:{fontStyle:'bold'}},eur(mp),...O.map(o=>{const t=ofTotal(o,M); return eur(t.pec)+' ('+pc(t.pec,mp)+')';})],['Con IVA',eur(mp*(1+bPct.iva/100)),...O.map(o=>eur(ofTotal(o,M).tot))],['Plazo','',...O.map(o=>o.D?o.D+' meses':'—')]]),
        Object.fromEntries([[1,R()],...O.map((_,i)=>[i+2,R()])]));}
    doc.setFontSize(7.5); doc.setTextColor(90); doc.text(doc.splitTextToSize(pdfSafe('Cada lote toma el importe de su oferta contratada; si no la hay, el de la adjudicada; si no, el de la seleccionada; y si no hay ninguna, el del presupuesto del modelo. Los porcentajes comparan con el presupuesto del modelo.'),270),12,Math.min(doc.lastAutoTable.finalY+6,195));
    pdfMsg(null); await saveFile(`${FN}_licitaciones_${xStamp()}.pdf`,doc.output('blob'),'.pdf');}
  catch(e){alertBox('No se pudo crear el PDF: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
// ---------- unión de varios PDF en uno ----------
async function pdfMerge(parts){if(!window.PDFLib) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js'); const {PDFDocument}=window.PDFLib, out=await PDFDocument.create();
  for(const p of parts){const src=await PDFDocument.load(await p.blob.arrayBuffer()); const pg=await out.copyPages(src,src.getPageIndices()); pg.forEach(x=>out.addPage(x));}
  out.setTitle('C/ Cerrillo 24 · Cabeza del Buey · documentación'); return new Blob([await out.save()],{type:'application/pdf'});}
const PDF_OPTS=()=>[
  {k:'planos',label:'Planos',desc:'Arquitectura (plantas sin acotar y acotadas, cubiertas, alzados y secciones), estructura con despieces de armados, instalaciones y esquema unifilar, en un único PDF',f:[exportPDF]},
  {k:'pres',label:'Presupuesto',desc:'Presupuesto de ejecución completo y punto mínimo habitable, con precios',f:[exportBudPdf],dis:HIDE.includes('bud')||HIDE.includes('pre')},
  {k:'med',label:'Mediciones sin precios',desc:'Partidas y mediciones del presupuesto con los precios en blanco, para pedir ofertas',f:[exportMedPdf],dis:HIDE.includes('bud')},
  {k:'sup',label:'Superficies',desc:'Cuadro de superficies útiles y construidas',f:[exportSupPdf],dis:HIDE.includes('sup')},
  {k:'cal',label:'Calidades',desc:'Memoria de calidades: formación de los elementos comunes y acabados de suelos, paredes y techos de cada estancia',f:[exportCalPdf],dis:HIDE.includes('cal')},
  {k:'anx',label:'Anexo previo de incumplimientos',desc:'Documento de trabajo, ajeno al proyecto: lo que falta por resolver, con los recortes de la norma',f:[exportAnexo],dis:HIDE.includes('nor')||!nPend()},
  {k:'urb',label:'Anejo justificativo de la normativa',desc:'Documento del proyecto: condiciones urbanísticas, habitabilidad y seguridad',f:[exportReport],dis:HIDE.includes('nor')},
  {k:'est',label:'Anejo de cálculo de la estructura',desc:'Bases de cálculo, acciones, losa, cargaderos, muros, pilares, cimentación, viento, sismo y fuego, con planos',f:[exportEstPdf]},
  {k:'ins',label:'Instalaciones',desc:'Electricidad y otras instalaciones (fontanería, calefacción, saneamiento, clima y fotovoltaica)',f:[exportElePdf,exportHidPdf],dis:HIDE.includes('ins')},
  {k:'clima',label:'Informe de clima interior',desc:'Comportamiento térmico en invierno y verano, guía de uso con horarios de calefacción, refrigeración, persianas y ventilación, y costes energéticos mensuales',f:[exportClimaPdf]},
  {k:'lic',label:'Informe de licitaciones',desc:'Lotes, estado de cada capítulo y comparativa de ofertas',f:[exportLicPdf],dis:HIDE.includes('lic')||HIDE.includes('pre')},
  {k:'bc3',label:'Presupuesto en BC3',desc:'Formato FIEBDC-3 para Presto, Arquímedes, TCQ, Menfis y similares: presupuesto completo, sin exterior y punto mínimo habitable (o mediciones sin precios). Se descarga aparte, en un .zip',f:[],dis:HIDE.includes('bud')},
  {k:'dxf',label:'Planos en DXF (CAD)',desc:'Arquitectura (plantas, cubiertas, alzados y secciones), estructura con muros de carga, cercha, detalles y cuadros, e instalaciones con esquema unifilar, en DXF por capas, en metros, para AutoCAD, BricsCAD, LibreCAD o similares. Se descarga aparte, en un .zip',f:[]},
  {k:'fin',label:'Informe financiero',desc:'Tesorería, financiación y flujo de caja',f:typeof exportFin==='function'?[exportFin]:[],dis:typeof exportFin!=='function'||HIDE.includes('pre')}];
$('pdfBtn').hidden=false;
// informe de clima interior: lo genera el módulo (se carga oculto si la pestaña no se ha abierto)
async function climaWin(){const fr=$('clim').querySelector('iframe'); await climaSrc(fr);
  for(let i=0;i<600;i++){try{const w=fr.contentWindow; if(w&&w.climaPdf&&w.climaReady&&w.climaReady()) return w;}catch(e){} await new Promise(r=>setTimeout(r,100));} throw new Error('el módulo de clima interior no ha cargado');}
async function exportClimaPdf(){if(PDFX.busy) return; PDFX.busy=true; pdfMsg('Preparando el informe de clima interior…');
  try{const w=await climaWin(), jsPDF=await pdfLibs(), blob=await w.climaPdf(jsPDF); pdfMsg(null); await saveFile(`${FN}_clima_interior_${xStamp()}.pdf`,blob,'.pdf');}
  catch(e){alertBox('No se pudo crear el informe de clima interior: '+(e.message||e));} finally{pdfMsg(null); PDFX.busy=false;}}
$('pdfBtn').onclick=async()=>{if(PDFX.busy) return; const O=PDF_OPTS(), sel0=await askOpts('Exportar PDF, DXF o BC3','Marca lo que quieres incluir. Si eliges varias partes en PDF, se unen en un único PDF en este orden. El presupuesto en BC3 y los planos en DXF se descargan aparte.',O); if(!sel0||!sel0.length) return;
  if(sel0.includes('dxf')) await exportDxf(); if(sel0.includes('bc3')) await exportBc3(); const sel=sel0.filter(k=>k!=='dxf'&&k!=='bc3'); if(!sel.length) return;
  const fs=O.filter(x=>sel.includes(x.k)).flatMap(x=>x.f); if(fs.length===1){await fs[0](); return;}
  PDFX.collect=[]; let parts=[]; try{for(const f of fs) await f();} finally{parts=PDFX.collect||[]; PDFX.collect=null;}
  if(!parts.length) return; const all=sel.length===O.filter(x=>!x.dis&&x.k!=='dxf'&&x.k!=='bc3').length;
  try{pdfMsg('Uniendo '+parts.length+' documentos en un solo PDF…'); const blob=await pdfMerge(parts); pdfMsg(null); await saveFile(`${FN}_${all?'documentacion_completa':'documentacion_'+sel.join('_')}_${xStamp()}.pdf`,blob,'.pdf');}
  catch(e){pdfMsg(null); console.warn('No se pudieron unir los PDF; se guardan por separado.',e); for(const p of parts) await saveFile(p.fname,p.blob,'.pdf');}
  finally{pdfMsg(null);}};

// exportar la página como archivo HTML con fecha y hora de exportación en el nombre
function askFin(){return new Promise(res=>{const o=document.createElement('div');
  o.style.cssText='position:fixed;inset:0;background:rgba(20,22,26,.55);display:flex;align-items:center;justify-content:center;z-index:60;font:14px system-ui,sans-serif;padding:16px';
  o.innerHTML=`<div role="dialog" aria-modal="true" aria-labelledby="fqT" style="background:#fffdf9;border-radius:12px;padding:18px 20px;max-width:440px;box-shadow:0 10px 34px rgba(0,0,0,.25)">
    <b id="fqT" style="font-size:15px">Exportar HTML</b><p style="margin:8px 0 14px;color:#4a5058;line-height:1.45">¿Incluir el estudio financiero? Si lo incluyes, el archivo llevará el panel de Financiación con las cifras que tienes ahora. Si no, se elimina por completo del archivo, también de su código.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class="btn" data-a="x">Cancelar</button><button class="btn" data-a="n">Sin estudio financiero</button><button class="btn" data-a="y" style="background:#2f5f8a;border-color:#2f5f8a;color:#fff;font-weight:600">Con estudio financiero</button></div></div>`;
  document.body.appendChild(o); const done=v=>{o.remove(); res(v);};
  o.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>done(b.dataset.a==='y'?true:b.dataset.a==='n'?false:null));
  o.onclick=e=>{if(e.target===o) done(null);}; o.querySelector('[data-a="y"]').focus();});}
function finSource(src,inc){const M0='// ===================== Finan'+'ciación: calendario', M1='// ===== FIN DEL MÓDULO DE FINAN'+'CIACIÓN =====';
  if(inc){if(typeof FS==='undefined') return src; const j=v=>JSON.stringify(v).replace(/</g,'\\u003c'); return src.replace('let FS=FDEF();','let FS={...FDEF(),...'+j(FS)+'};').replace('let SCN=[];','let SCN='+j(SCN)+';');}
  const a=src.indexOf(M0), b=src.indexOf(M1,a); if(a<0||b<0) return src;
  return src.slice(0,a)+src.slice(b+M1.length)
    .replace(/\n\s*<button class="btn" id="finBtn"[^\n]*<\/button>/,'');}
// precios unitarios del presupuesto a cero en el código del archivo exportado (las partidas acaban en «, precio, 'referencia']»)
function stripPrices(src){const a=src.indexOf('const BUD=['), b=src.indexOf('const MINR',a); if(a<0||b<0) return src;
  return src.slice(0,a)+src.slice(a,b).replace(/,(-?\d+(?:\.\d+)?),('[^']*')\](?=\s*[,\]])/g,",0,$2]")+src.slice(b);}
// ---------- exportación del modelo 3D: GLB (general), USDZ (realidad aumentada en iPhone) y STL (maqueta impresa) ----------
// Exporta lo que se ve en la vista actual (vivienda completa, planta baja, altillo o estructura), con o sin mobiliario y entorno.
// ZIP sin compresión (método «store»): la descarga desde la página solo admite ciertos tipos de archivo (zip sí; glb, usdz y stl no)
async function zipStore(name,blob){const data=new Uint8Array(await blob.arrayBuffer()), nm=new TextEncoder().encode(name);
  let crc=~0; const T=zipStore.T||(zipStore.T=Array.from({length:256},(_,n)=>{let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; return c>>>0;}));
  for(let i=0;i<data.length;i++) crc=T[(crc^data[i])&255]^(crc>>>8); crc=(~crc)>>>0;
  const d=new Date(), dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(), tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
  const loc=new DataView(new ArrayBuffer(30)); [[0,0x04034b50,4],[4,20,2],[6,0,2],[8,0,2],[10,tm,2],[12,dt,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,nm.length,2],[28,0,2]].forEach(([o,v,n])=>n===4?loc.setUint32(o,v,true):loc.setUint16(o,v,true));
  const cen=new DataView(new ArrayBuffer(46)); [[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0,2],[10,0,2],[12,tm,2],[14,dt,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,nm.length,2],[30,0,2],[32,0,2],[34,0,2],[36,0,2],[38,0,4],[42,0,4]].forEach(([o,v,n])=>n===4?cen.setUint32(o,v,true):cen.setUint16(o,v,true));
  const off=30+nm.length+data.length, end=new DataView(new ArrayBuffer(22)); [[0,0x06054b50,4],[4,0,2],[6,0,2],[8,1,2],[10,1,2],[12,46+nm.length,4],[16,off,4],[20,0,2]].forEach(([o,v,n])=>n===4?end.setUint32(o,v,true):end.setUint16(o,v,true));
  return new Blob([loc,nm,data,cen,nm,end],{type:'application/zip'});}
function d3Open(){let d=$('d3Dlg'); if(!d){d=document.createElement('div'); d.id='d3Dlg'; d.className='d3dlg'; d.innerHTML=`<div class="d3box" role="dialog" aria-modal="true" aria-labelledby="d3T">
  <h3 id="d3T">Exportar modelo 3D</h3><p class="mut">Se exporta lo que se ve ahora en la vista elegida (vivienda completa, planta baja, altillo o estructura).</p>
  <label><input type="checkbox" id="d3F" checked> Mobiliario y lámparas</label>
  <label><input type="checkbox" id="d3V" checked> Jardín: árboles y vegetación</label>
  <label><input type="checkbox" id="d3E"> Entorno: calles, foto aérea y edificios vecinos</label>
  <label><input type="checkbox" id="d3L" checked> Versión ligera para el móvil (texturas reducidas)</label>
  <div class="d3fm"><button class="btn" data-f="glb"><b>GLB</b><span>Windows, Blender, Sketchfab, Android</span></button><button class="btn" data-f="usdz"><b>USDZ</b><span>Realidad aumentada en iPhone</span></button><button class="btn" data-f="stl"><b>STL</b><span>Maqueta impresa a 1:100, en mm</span></button></div>
  <p class="mut">El archivo se descarga dentro de un .zip (la página solo puede ofrecer descargas de ciertos tipos): en el iPhone, tócalo en Archivos para descomprimirlo; en Windows, botón derecho › Extraer todo.</p><p class="mut" id="d3M"></p><div style="text-align:right"><button class="btn" id="d3C">Cerrar</button></div></div>`; document.body.appendChild(d);
  d.querySelector('#d3C').onclick=()=>d.hidden=true; d.onclick=e=>{if(e.target===d) d.hidden=true;};
  d.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>d3Export(b.dataset.f));}
 d.hidden=false; $('d3M').textContent='';}
async function d3Export(fmt){const msg=t=>{$('d3M').textContent=t;}, F=$('d3F').checked, Vg=$('d3V').checked, E=$('d3E').checked, lite=$('d3L').checked;
  const hide=[G.glab,G.ulab,G.olab,MZ.g]; if(!F) hide.push(G.gfurn,G.tfurn,G.ufurn,lampsG); if(!Vg) hide.push(vegG); if(!E) hide.push(satG,nbG,skinG,fakeStreets);
  const prev=hide.filter(Boolean).map(o=>[o,o.visible]); prev.forEach(([o])=>o.visible=false);
  const sprites=[]; root.traverse(o=>{if(o.isSprite&&o.visible){sprites.push(o); o.visible=false;}});   // rótulos y marcas: fuera
  const base='cerrillo24_'+(typeof tab!=='undefined'?tab:'modelo'); let undo=null;
  try{msg('Generando el archivo… puede tardar unos segundos.'); await new Promise(r=>setTimeout(r,30)); root.updateMatrixWorld(true); undo=await d3Prep(root); root.updateMatrixWorld(true);
    let blob, name;
    if(fmt==='glb'){const {GLTFExporter}=window.__T3;
      const ab=await new GLTFExporter().parseAsync(root,{binary:true,onlyVisible:true,maxTextureSize:lite?1024:4096});
      blob=new Blob([ab],{type:'model/gltf-binary'}); name=base+'.glb';}
    else if(fmt==='usdz'){const {USDZExporter}=window.__T3;
      const arr=await new USDZExporter().parse(root,{quickLookCompatible:true,maxTextureSize:lite?1024:2048});
      blob=new Blob([arr],{type:'model/vnd.usdz+zip'}); name=base+'.usdz';}
    else {const {STLExporter}=window.__T3; const tmp=new THREE.Group(), S=new THREE.Matrix4().makeScale(10,10,10);   // m → mm a 1:100
      root.traverseVisible(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position){const ge=o.geometry.clone(); ge.applyMatrix4(new THREE.Matrix4().multiplyMatrices(S,o.matrixWorld)); tmp.add(new THREE.Mesh(ge));}});
      const out=new STLExporter().parse(tmp,{binary:true}); tmp.traverse(o=>o.geometry&&o.geometry.dispose()); blob=new Blob([out],{type:'model/stl'}); name=base+'_1-100.stl';}
    const z=await zipStore(name,blob); msg(`Archivo listo: ${name} (${(blob.size/1048576).toFixed(1)} MB), dentro de ${name}.zip. Ábrelo o descomprímelo para usarlo.`); await saveFile(name+'.zip',z,'.zip');}
  catch(e){console.warn(e); msg('No se pudo generar el archivo: '+(e&&e.message||e));}
  finally{if(undo) try{undo();}catch(e){console.warn(e);} prev.forEach(([o,v])=>o.visible=v); sprites.forEach(o=>o.visible=true);}}
// Prepara la escena para exportar: los materiales con textura proyectada (enfoscados, teja, césped, solados...) solo existen en el sombreador
// de la página y saldrían blancos; se sustituyen por mallas con coordenadas de textura calculadas igual que la proyección y con su color de caras interiores.
// Las mallas instanciadas (pavés, plantas) se expanden en mallas normales. Devuelve la función que deja la escena como estaba.
async function d3Prep(R){const {mergeGeometries}=window.__T3.BGU;
  const ops=[], mc=new Map(), made=[], tgt=[];
  R.traverseVisible(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes.position&&(o.isInstancedMesh||(Array.isArray(o.material)?o.material:[o.material]).some(m=>TPM.has(m)))) tgt.push(o);});
  const exTri=(m,inner)=>{const k=m.uuid+(inner?'i':''); if(!mc.has(k)){const I=TPM.get(m); let x;
      if(inner) x=new THREE.MeshStandardMaterial({color:new THREE.Color(I.inner).multiply(m.color),roughness:m.roughness,side:m.side});
      else{const t=I.tex.clone(); t.repeat.set(1,1); t.offset.set(0,0); t.rotation=0; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.needsUpdate=true;
        x=new THREE.MeshStandardMaterial({map:t,color:m.color.clone(),roughness:m.roughness,metalness:m.metalness,side:m.side,transparent:m.transparent,opacity:m.opacity});}
      x.name=(m.name||'mat')+(inner?'_int':''); x.userData.own=1; mc.set(k,x);} return mc.get(k);};
  const isIn=(x,y,z)=>{const qx=x+CX, qz=z+CZ; return (qx>0&&qx<12.75&&qz>0&&qz<8.9&&y<6.6)||(qx>12.6&&qz>5.11&&qz<8.9&&y<3.6&&qx<22.88-0.4554*qz);};   // misma zona que el sombreador
  // divide una malla (geometría local + matriz de mundo) en trozos por material; las caras con textura proyectada reciben UV de mundo
  function split(geo,mats,mw){const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, N=g.attributes.normal, U=g.attributes.uv, nt=P.count/3|0;
    const nm=new THREE.Matrix3().getNormalMatrix(mw), A=new THREE.Vector3(), B=new THREE.Vector3(), C=new THREE.Vector3(), n=new THREE.Vector3(), t=new THREE.Vector3(), bk=new Map();
    const grp=g.groups&&g.groups.length?g.groups:[{start:0,count:P.count,materialIndex:0}];
    for(const gr of grp){const m=Array.isArray(mats)?mats[gr.materialIndex]:mats; if(!m) continue; const I=TPM.get(m);
      for(let f=Math.floor(gr.start/3);f<Math.min(nt,Math.floor((gr.start+gr.count)/3));f++){const i=f*3;
        A.fromBufferAttribute(P,i).applyMatrix4(mw); B.fromBufferAttribute(P,i+1).applyMatrix4(mw); C.fromBufferAttribute(P,i+2).applyMatrix4(mw);
        if(N){n.set(0,0,0); for(let j=0;j<3;j++) n.add(t.fromBufferAttribute(N,i+j)); n.applyMatrix3(nm).normalize();} else n.subVectors(C,B).cross(t.subVectors(A,B)).normalize();
        let key=m, inner=false;
        if(I){if(I.inner){const cx=(A.x+B.x+C.x)/3+n.x*0.06, cy=(A.y+B.y+C.y)/3+n.y*0.06, cz=(A.z+B.z+C.z)/3+n.z*0.06; inner=isIn(cx,cy,cz);} key=exTri(m,inner);}
        let b=bk.get(key); if(!b) bk.set(key,b={p:[],n:[],u:[]});
        for(let j=0;j<3;j++){b.p.push(P.getX(i+j),P.getY(i+j),P.getZ(i+j)); if(N) b.n.push(N.getX(i+j),N.getY(i+j),N.getZ(i+j));}
        if(I&&!inner){const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z), s=I.scale;
          for(const W of [A,B,C]){if(ax>=ay&&ax>=az) b.u.push(W.z*s,W.y*s); else if(ay>=az) b.u.push(W.x*s,W.z*s); else b.u.push(W.x*s,W.y*s);}}
        else for(let j=0;j<3;j++) b.u.push(U?U.getX(i+j):0,U?U.getY(i+j):0);}}
    return [...bk].map(([m,b])=>{const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));
      if(b.n.length===b.p.length) ge.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3)); else ge.computeVertexNormals();
      ge.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2)); made.push(ge); return new THREE.Mesh(ge,m);});}
  for(const o of tgt){const p=o.parent; if(!p) continue; let list=[];
    try{if(o.isInstancedMesh){const gs=new Map(), m4=new THREE.Matrix4(), col=new THREE.Color(), base=o.geometry.index?o.geometry.toNonIndexed():o.geometry;
        for(let k=0;k<o.count;k++){o.getMatrixAt(k,m4); let key='x'; if(o.instanceColor){o.getColorAt(k,col); key=col.getHexString();}
          if(!gs.has(key)) gs.set(key,[]); gs.get(key).push(base.clone().applyMatrix4(m4));}
        for(const [key,arr] of gs){const ge=mergeGeometries(arr,false); arr.forEach(x=>x.dispose()); if(!ge) continue; made.push(ge);
          let m=o.material; if(Array.isArray(m)) m=m[0];
          const tint=key==='x'?null:new THREE.Color('#'+key);
          if(TPM.has(m)){split(ge,m,o.matrixWorld).forEach(x=>{if(tint){x.material=x.material.clone(); x.material.color.multiply(tint);} list.push(x);});}
          else{if(tint){const k2=m.uuid+key; if(!mc.has(k2)){const c2=m.clone(); c2.color&&c2.color.multiply(tint); mc.set(k2,c2);} m=mc.get(k2);} list.push(new THREE.Mesh(ge,m));}}}
      else list=split(o.geometry,o.material,o.matrixWorld);}
    catch(e){console.warn('d3Prep',e); continue;}
    const idx=p.children.indexOf(o); p.remove(o);
    list.forEach(x=>{x.position.copy(o.position); x.quaternion.copy(o.quaternion); x.scale.copy(o.scale); x.name=o.name; p.add(x);}); ops.push([p,o,list,idx]);}
  return ()=>{for(const [p,o,list,idx] of ops.reverse()){list.forEach(x=>p.remove(x)); p.children.splice(Math.min(idx,p.children.length),0,o); o.parent=p;}
    made.forEach(g=>g.dispose()); mc.forEach(m=>{if(m.userData.own&&m.map) m.map.dispose(); m.dispose();});};}
// ===================== Realidad aumentada y realidad virtual (WebXR: Chrome en Android y navegador de Meta Quest) =====================
// RA: maqueta sobre una mesa (1:50, 1:100, 1:200) o tamaño real sobre el solar, alineado con las dos esquinas del frente a C/ Cerrillo.
// RV: paseo por dentro de la casa a tamaño real, saltando con el mando al punto señalado. En las gafas se maneja con los mandos y un panel en la muñeca izquierda.
var AR={on:false, kind:'ar', sess:null, ref:null, vsrc:null, srcs:new Map(), mode:'mesa', s:1/100, ph:'', A:null, P:null, rot:0, roof:true, up:true, pb:true, fu:true, env:false, st:false, ele:false, ins:false, xspr:new Set(), saved:null, gT:0, g:null, ret:null, last:null,
  quest:/OculusBrowser|Quest|Meta/i.test(navigator.userAgent), dom:false, hud:null, hudTx:null, ctl:[], pad:{}, msg:'', start:'ent', piv:null, lastT:0};
const AR_A=new THREE.Vector3(0,0,PS), AR_B=new THREE.Vector3(0,0,PN), AR_C=new THREE.Vector3(CX,0,CZ);   // esquinas del frente a C/ Cerrillo y centro de la parcela (modelo)
const VR_START={ent:['Acerado de C/ Cerrillo, frente a la entrada',-2.4,7.1], sal:['Salón',3.1,7.2], pas:['Altillo',9.6,4.4]};
async function xrSupported(k){try{return !!(navigator.xr&&await navigator.xr.isSessionSupported(k==='vr'?'immersive-vr':'immersive-ar'));}catch(e){return false;}}
const XR_KEYS_TOG='A: cubierta · B: altillo · Pulsar joystick derecho: planta baja · X: entorno · Y: estructura · Pulsar joystick izquierdo: mobiliario · Joystick izquierdo ↑: electricidad · Joystick izquierdo ↓: instalaciones · Los dos agarres 1 s: salir';
const XR_KEYS_AR='Gatillo: colocar (apunta con el mando) · Joystick ← →: girar · Joystick derecho ↑ ↓: tamaño de la maqueta · Agarre: recolocar · '+XR_KEYS_TOG;
const XR_KEYS_VR='Gatillo: saltar al suelo que señalas · Joystick ← →: girar 30° · '+XR_KEYS_TOG;
async function xrOpen(k){let d=$('arDlg'); if(!d){d=document.createElement('div'); d.id='arDlg'; d.className='d3dlg'; document.body.appendChild(d); d.onclick=e=>{if(e.target===d) d.hidden=true;};}
  const ok=await xrSupported(k), vr=k==='vr', keys=`<p class="mut" style="font-size:12.5px">En las gafas Meta Quest: ${vr?XR_KEYS_VR:XR_KEYS_AR}. El panel de la muñeca izquierda recuerda los controles.</p>`;
  const tog=`<p class="mut" style="margin:10px 0 4px">Se ve la casa completa; puedes quitar o añadir partes ahora o después, dentro de la ${vr?'realidad virtual':'realidad aumentada'}:</p><div class="artog">
  <label><input type="checkbox" id="arR" checked> Cubierta</label><label><input type="checkbox" id="arU" checked> Altillo</label><label><input type="checkbox" id="arB" checked> Planta baja</label>
  <label><input type="checkbox" id="arF" checked> Mobiliario</label><label><input type="checkbox" id="arE"${vr?' checked':''}> Entorno simulado (calles, foto aérea y vecinos)</label><label><input type="checkbox" id="arT"> Estructura</label>${xrHasIns()?'<label><input type="checkbox" id="arL"> Electricidad</label><label><input type="checkbox" id="arI"> Instalaciones (agua, saneamiento, clima)</label>':''}</div>`;
  d.innerHTML=`<div class="d3box" role="dialog" aria-modal="true" aria-labelledby="arT"><h3 id="arT">${vr?'Ver en realidad virtual':'Ver en realidad aumentada'}</h3>`+(ok?(vr?`
  <p class="mut">Paseo por la casa a tamaño real. Empieza en:</p><div class="arm">${Object.entries(VR_START).map(([key,v],i)=>`<label><input type="radio" name="vrS" value="${key}"${i?'':' checked'}> ${v[0]}</label>`).join('')}</div>`
  :`<div class="arm"><label><input type="radio" name="arMode" value="mesa" checked> <b>Maqueta sobre una mesa</b><span>La casa en miniatura con su parcela. En el móvil, pellizca para cambiar el tamaño y gira con dos dedos.</span></label>
  <label class="ars">Escala inicial <select id="arS"><option value="50">1:50 (unos 60 cm)</option><option value="100" selected>1:100 (unos 30 cm)</option><option value="200">1:200 (unos 15 cm)</option></select></label>
  <label><input type="radio" name="arMode" value="real"> <b>Tamaño real sobre el solar</b><span>Desde el acerado de C/ Cerrillo: señalas las dos esquinas del frente de la parcela y la casa queda colocada y orientada.</span></label></div>`)
  +tog+keys+`<div style="text-align:right;display:flex;gap:8px;justify-content:flex-end"><button class="btn" id="arC">Cancelar</button><button class="btn" id="arGo" style="font-weight:700">Empezar</button></div>`
  :`<p>Este navegador no puede abrir la ${vr?'realidad virtual':'realidad aumentada'} desde aquí.</p><ul class="mut" style="padding-left:18px;margin:6px 0">
  <li>${vr?'Hacen falta unas gafas como las <b>Meta Quest</b>, abriendo la página en su navegador.':'Hace falta <b>Chrome en un móvil Android</b> con los <b>Servicios de Google Play para RA</b>, o el navegador de unas gafas <b>Meta Quest 3 / 3S</b>.'}</li>
  <li>Dentro de claude.ai la página va incrustada y el navegador no le deja usar la cámara ni las gafas: abre tu copia publicada (por ejemplo en GitHub Pages) o el HTML exportado.</li>
  ${vr?'':'<li>En iPhone, Safari no ofrece esta función: usa <b>Exportar 3D › USDZ</b> y ábrelo desde Archivos.</li>'}</ul>
  <div style="text-align:right"><button class="btn" id="arC">Cerrar</button></div>`)+`</div>`;
  d.hidden=false; d.querySelector('#arC').onclick=()=>d.hidden=true;
  if(ok) d.querySelector('#arGo').onclick=()=>{AR.kind=k; if(vr){AR.start=d.querySelector('input[name=vrS]:checked').value; AR.mode='vr'; AR.s=1;}
      else{AR.mode=d.querySelector('input[name=arMode]:checked').value; AR.s=AR.mode==='real'?1:1/+$('arS').value;}
    AR.roof=$('arR').checked; AR.up=$('arU').checked; AR.pb=$('arB').checked; AR.fu=$('arF').checked; AR.env=$('arE').checked; AR.st=$('arT').checked; AR.ele=!!($('arL')&&$('arL').checked); AR.ins=!!($('arI')&&$('arI').checked); d.hidden=true;
    xrStart(k).catch(e=>{console.warn(e); xrEnd(); alert('No se pudo iniciar: '+(e&&e.message||e));});};}
// ---- interfaz en pantalla (solo móvil, con superposición DOM)
function arUI(){let u=$('arUI'); if(u) return u; u=document.createElement('div'); u.id='arUI'; u.hidden=true; u.innerHTML=`<div class="arMsg" id="arMsg"></div>
  <div class="arBar" id="arBar"><button class="btn" data-a="re">Recolocar</button><button class="btn" data-a="l">↺</button><button class="btn" data-a="r">↻</button>
  <button class="btn" data-a="sm">−</button><span id="arSc"></span><button class="btn" data-a="sp">+</button>
  <button class="btn" data-a="roof">Cubierta</button><button class="btn" data-a="up">Altillo</button><button class="btn" data-a="pb">Planta baja</button><button class="btn" data-a="fu">Mobiliario</button>
  <button class="btn" data-a="env">Entorno</button><button class="btn" data-a="st">Estructura</button><button class="btn" data-a="ele">Electricidad</button><button class="btn" data-a="ins">Instalaciones</button><button class="btn" data-a="x" style="font-weight:700">Salir</button></div>`;
  document.body.appendChild(u);
  const bar=u.querySelector('#arBar'); bar.addEventListener('beforexrselect',e=>e.preventDefault());   // los botones no colocan la casa
  u.addEventListener('beforexrselect',e=>{if(AR.touches>1||performance.now()-AR.gT<400) e.preventDefault();});
  bar.querySelectorAll('[data-a]').forEach(b=>b.onclick=ev=>{ev.stopPropagation(); xrAct(b.dataset.a);});
  let g0=null; const tw=t=>{const a=t[0],b=t[1]; return {d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY), a:Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX)};};
  u.addEventListener('touchstart',e=>{AR.touches=e.touches.length; if(e.touches.length===2){g0={...tw(e.touches),s:AR.s,r:AR.rot}; AR.gT=performance.now();}},{passive:true});
  u.addEventListener('touchmove',e=>{AR.touches=e.touches.length; if(e.touches.length===2&&g0&&AR.ph==='ok'){const c=tw(e.touches); AR.gT=performance.now();
    if(AR.mode==='mesa') AR.s=Math.min(1/20,Math.max(1/500,g0.s*c.d/g0.d)); AR.rot=g0.r-(c.a-g0.a); arPlace(); xrRefresh();}},{passive:true});
  u.addEventListener('touchend',e=>{AR.touches=e.touches.length; if(e.touches.length<2) g0=null;},{passive:true});
  return u;}
function xrAct(a){if(a==='x'){AR.sess&&AR.sess.end(); return;}
  if(a==='re'){if(AR.kind==='ar') arPhase(AR.mode==='real'?'A':'P');}
  else if(a==='l'||a==='r'){if(AR.kind==='vr') vrTurn(a==='l'?1:-1); else {AR.rot+=(a==='l'?1:-1)*(AR.mode==='real'?0.5:15)*Math.PI/180; arPlace();}}
  else if(a==='sm'||a==='sp'){AR.s=Math.min(1/20,Math.max(1/500,AR.s*(a==='sp'?1.25:0.8))); arPlace();}
  else if(['roof','up','pb','fu','env','st','ele','ins'].includes(a)){AR[a]=!AR[a]; arVis();}
  xrRefresh();}
function xrRefresh(){const b=$('arBar'); if(b&&AR.dom){const m=AR.mode==='mesa', okp=AR.ph==='ok';
    b.querySelectorAll('[data-a=sm],[data-a=sp],#arSc').forEach(e=>e.hidden=!m||!okp); b.querySelectorAll('[data-a=l],[data-a=r]').forEach(e=>e.hidden=!okp);
    $('arSc').textContent='1:'+Math.round(1/AR.s);
    for(const k of ['roof','up','pb','fu','env','st','ele','ins']){const e=b.querySelector(`[data-a=${k}]`); if(!e) continue; if(k==='ele'||k==='ins') e.hidden=!xrHasIns(); e.setAttribute('aria-pressed',AR[k]); e.style.opacity=AR[k]?1:0.55;}
    const m2=$('arMsg'); m2.textContent=AR.msg; m2.hidden=!AR.msg;}
  hudDraw();}
function arMsg(t,ms){AR.msg=t||''; xrRefresh(); if(ms){const k=AR.msg; setTimeout(()=>{if(AR.msg===k){AR.msg=''; xrRefresh();}},ms);}}
// ---- panel de la muñeca izquierda (gafas): mensaje, estado y controles
function hudDraw(){if(!AR.hud) return; const cv=AR.hudTx.image, c=cv.getContext('2d'), W=cv.width, H=cv.height;
  c.clearRect(0,0,W,H); c.fillStyle='rgba(20,22,24,0.86)'; c.beginPath(); c.roundRect(4,4,W-8,H-8,26); c.fill();
  let y=52; const wrap=(t,size,col,lh)=>{c.font=`${size}px system-ui,sans-serif`; c.fillStyle=col; let line=''; for(const w of t.split(' ')){const tst=line?line+' '+w:w; if(c.measureText(tst).width>W-60&&line){c.fillText(line,30,y); y+=lh; line=w;} else line=tst;} if(line){c.fillText(line,30,y); y+=lh;}};
  wrap(AR.kind==='vr'?'Realidad virtual · casa':'Realidad aumentada · casa',30,'#ffd9a8',38);
  if(AR.msg) wrap(AR.msg,27,'#ffffff',34);
  const yn=v=>v?'sí':'no'; y+=6; wrap(`Cubierta: ${yn(AR.roof)} · Altillo: ${yn(AR.up)} · Planta baja: ${yn(AR.pb)} · Mobiliario: ${yn(AR.fu)} · Entorno: ${yn(AR.env)} · Estructura: ${yn(AR.st)}`+(xrHasIns()?` · Electricidad: ${yn(AR.ele)} · Instalaciones: ${yn(AR.ins)}`:'')+(AR.mode==='mesa'&&AR.ph==='ok'?` · Escala 1:${Math.round(1/AR.s)}`:''),25,'#b9e3c6',32);
  y+=6; for(const l of (AR.kind==='vr'?XR_KEYS_VR:XR_KEYS_AR).split(' · ')) wrap(l,24,'#d0d4d8',30);
  AR.hudTx.needsUpdate=true;}
function arPhase(p){AR.ph=p; if(AR.g) AR.g.visible=p==='ok'; const q=AR.quest&&!AR.dom, aim=q?'Apunta con el mando':'Apunta el círculo';
  arMsg(p==='P'?(q?'Apunta con el mando a la mesa hasta ver el círculo y pulsa el gatillo.':'Mueve el móvil despacio sobre la mesa hasta que aparezca el círculo; apúntalo donde quieras la maqueta y toca la pantalla.')
    :p==='A'?`1/2 · Desde el acerado de C/ Cerrillo: ${aim.toLowerCase()} al suelo en la esquina del frente de la parcela junto a la casa (límite con el vecino) y ${q?'pulsa el gatillo':'toca la pantalla'}.`
    :p==='B'?`2/2 · Ahora la otra esquina del frente, pasada la verja, y ${q?'pulsa el gatillo':'toca la pantalla'}.`:'');}
function arVis(){const r=AR.roof&&AR.up, u=AR.up, b=AR.pb, st=AR.st;
  G.roofMain.visible=r; G.roofWing.visible=AR.roof; G.wingTop.visible=AR.roof&&b; G.fceil.visible=AR.roof&&b;
  G.upper.visible=u; G.ufurn.visible=u&&AR.fu; G.ground.visible=b; G.gfurn.visible=b&&AR.fu; G.tfurn.visible=AR.fu; lampsG.visible=AR.kind==='vr'&&AR.fu&&b; flue.visible=b||u;
  // estructura: pilares, vigas, forjados y cimentación; deja ver la cimentación quitando las superficies de la parcela
  stG.visible=st; for(const c of G.site.children) if(c!==skinG&&c!==fakeStreets) c.visible=st?false:(AR.site&&AR.site.has(c)?AR.site.get(c):true);
  // entorno simulado: calles, aceras, foto aérea y edificios vecinos según lo elegido en la página (sin el terreno genérico de 260 m)
  const e=AR.env, sat=$('sat').checked, stk=$('stk').checked; satG.visible=e&&sat; northG.visible=false; nbG.visible=e&&$('nb').checked; skinG.visible=e&&stk; SKIN_U.value=stk?1:0;
  fakeStreets.visible=e&&!sat&&!stk&&!st; ground.visible=AR.kind==='vr'&&e&&!sat; skyDome.visible=AR.kind==='vr';
  // electricidad e instalaciones: las mismas capas que en la página, sin rótulos
  if(xrHasIns()){const eb=$('bt'), hb=$('hy');
    if(eb&&eb.checked!==AR.ele){eb.checked=AR.ele; try{eleApply();}catch(er){}} if(hb&&hb.checked!==AR.ins){hb.checked=AR.ins; try{hidApply();}catch(er){}}
    for(const g of [eleG,hidG]) if(g) g.traverse(o=>{if(o.isSprite&&o.visible){o.visible=false; AR.xspr.add(o);}});}}
function xrHasIns(){return !!($('bt')&&$('hy'))&&!(typeof HIDE!=='undefined'&&HIDE.includes('ins'));}
// la maqueta cuelga de AR.g: el pivote del modelo (centro, esquina o punto de inicio) queda en el origen del grupo
function arPlace(){root.position.set(-AR.piv.x,-AR.piv.y,-AR.piv.z); if(AR.P) AR.g.position.copy(AR.P); AR.g.rotation.set(0,AR.rot,0); AR.g.scale.setScalar(AR.s);}
const _xv=new THREE.Vector3(), _xd=new THREE.Vector3(), _xn=new THREE.Vector3(), _xray=new THREE.Raycaster();
function visChain(o){for(;o;o=o.parent) if(!o.visible) return false; return true;}
// primer suelo visible en la dirección dada (normal hacia arriba, sin vidrios)
function floorHit(o,d,far=60){_xray.set(o,d); _xray.far=far; for(const h of _xray.intersectObjects([root,ground,satG,skinG,fakeStreets].filter(x=>x&&x.visible),true)){const m=Array.isArray(h.object.material)?h.object.material[0]:h.object.material;
    if(!h.face||!visChain(h.object)||(m&&m.transparent&&m.opacity<0.6)||h.object.isLine||h.object.isSprite) continue;
    _xn.copy(h.face.normal).transformDirection(h.object.matrixWorld); if(_xn.y>0.65) return h.point.clone(); if(_xn.y<0.2) return null;}   // pared por delante: no salta
  return null;}
function headPos(v){renderer.xr.getCamera().getWorldPosition(v); return v;}
function vrTeleport(p){const c=headPos(new THREE.Vector3()); AR.g.position.x+=c.x-p.x; AR.g.position.z+=c.z-p.z; AR.g.position.y-=p.y;}
function vrTurn(s){const c=headPos(new THREE.Vector3()), a=s*Math.PI/6; AR.g.position.sub(c).applyAxisAngle(new THREE.Vector3(0,1,0),a).add(c); AR.g.rotation.y+=a;}
async function xrStart(k){const vr=k==='vr', ui=arUI();
  const opt=vr?{optionalFeatures:['local-floor','bounded-floor','hand-tracking']}:{optionalFeatures:['hit-test','dom-overlay','local-floor'],domOverlay:{root:ui}};
  if(!vr&&!AR.quest){ui.hidden=false; AR.msg='Abriendo la cámara…'; AR.dom=true; xrRefresh();}
  const sess=await navigator.xr.requestSession(vr?'immersive-vr':'immersive-ar',opt);
  AR.sess=sess; AR.on=true; AR.dom=!vr&&!!sess.domOverlayState; if(!AR.dom) ui.hidden=true;
  // estado de la escena para restaurarlo al salir
  const vis=[], lights=[], spr=[];
  if(!vr){const keep=new Set([root,sun,sun.target,hemi]); scene.children.forEach(o=>{if(!keep.has(o)){vis.push([o,o.visible]); o.visible=false;}});}
  root.traverse(o=>{if(o.isLight&&o!==sun&&o!==hemi){lights.push([o,o.visible]); o.visible=false;}});
  root.traverse(o=>{if(o.isSprite&&o.visible){spr.push(o); o.visible=false;}});
  AR.saved={tab, vis, lights, spr, bg:scene.background, fog:scene.fog, near:camera.near, far:camera.far, cam:camera.position.clone(), q:camera.quaternion.clone(), rp:root.position.clone(), sh:sun.castShadow, ms:sun.shadow.mapSize.x, bt:$('bt')?$('bt').checked:null, hy:$('hy')?$('hy').checked:null};
  if(tab!=='all') select('all'); AR.site=new Map(G.site.children.map(c=>[c,c.visible]));
  for(const g of [G.glab,G.ulab,G.olab]) g.visible=false; if(typeof MZ!=='undefined'&&MZ.g) MZ.g.visible=false;
  if(vr){sun.shadow.mapSize.set(2048,2048); if(sun.shadow.map){sun.shadow.map.dispose(); sun.shadow.map=null;} camera.near=0.05;}
  else {scene.background=null; scene.fog=null; sun.castShadow=false; camera.near=AR.mode==='real'?0.1:0.01;}
  camera.far=1000; camera.updateProjectionMatrix();
  AR.g=new THREE.Group(); scene.add(AR.g); AR.g.add(root); AR.rot=0; AR.P=null; AR.A=null; AR.pad={};
  if(vr){const st=VR_START[AR.start]; AR.piv=new THREE.Vector3(st[1],0,st[2]); AR.rot=-Math.PI/2; AR.P=new THREE.Vector3(); AR.g.visible=true;}   // mirando hacia el oeste (hacia el fondo de la parcela)
  else {AR.piv=AR.mode==='real'?AR_A:AR_C; AR.g.visible=false;}
  AR.ret=new THREE.Mesh(new THREE.RingGeometry(0.045,0.06,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#ffffff',depthTest:false,transparent:true,opacity:0.9}));
  AR.ret.add(new THREE.Mesh(new THREE.CircleGeometry(0.008,16).rotateX(-Math.PI/2),AR.ret.material)); AR.ret.matrixAutoUpdate=false; AR.ret.visible=false; AR.ret.renderOrder=999; scene.add(AR.ret);
  arVis(); arPlace();
  renderer.xr.enabled=true; renderer.xr.setReferenceSpaceType(vr||AR.quest?'local-floor':'local'); if(renderer.xr.setFoveation) renderer.xr.setFoveation(1);
  // mandos: rayo, panel de muñeca y, en RA, prueba de impacto desde cada mando
  for(let i=0;i<2;i++){const c=renderer.xr.getController(i), gr=renderer.xr.getControllerGrip(i);
    const ray=new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(0,0,-1)]),new THREE.LineBasicMaterial({color:'#ffd9a8'})); ray.scale.z=vr?6:2; ray.visible=false; c.add(ray);
    c.addEventListener('connected',e=>{const s=e.data; c.userData.src=s; ray.visible=s.targetRayMode==='tracked-pointer';
      if(s.handedness==='left'&&!AR.hud&&s.targetRayMode==='tracked-pointer') hudMake(gr);
      if(!vr&&s.targetRayMode==='tracked-pointer'&&sess.requestHitTestSource) sess.requestHitTestSource({space:s.targetRaySpace}).then(h=>AR.srcs.set(s,h)).catch(()=>{});});
    c.addEventListener('disconnected',()=>{const s=c.userData.src; if(s&&AR.srcs.has(s)){try{AR.srcs.get(s).cancel();}catch(e){} AR.srcs.delete(s);} ray.visible=false;});
    scene.add(c); scene.add(gr); AR.ctl.push(c,gr);}
  await renderer.xr.setSession(sess); AR.ref=renderer.xr.getReferenceSpace();
  if(!vr&&!AR.quest&&sess.requestHitTestSource){const vs=await sess.requestReferenceSpace('viewer'); AR.vsrc=await sess.requestHitTestSource({space:vs}).catch(()=>null);}
  sess.addEventListener('select',xrSelect); sess.addEventListener('end',xrEnd,{once:true});
  if(vr){const st=VR_START[AR.start]; AR.g.updateMatrixWorld(true); const top=new THREE.Vector3(st[1],(AR.start==='pas'?FL1+HY:HY)+1.7,st[2]).applyMatrix4(root.matrixWorld);
    const f=floorHit(top,new THREE.Vector3(0,-1,0),4); if(f) AR.g.position.y-=f.y; AR.ph='ok'; arMsg('Apunta al suelo con el mando y pulsa el gatillo para avanzar. Joystick a los lados para girar.',9000);}
  else arPhase(AR.mode==='real'?'A':'P');}
function hudMake(grip){const cv=document.createElement('canvas'); cv.width=512; cv.height=640; AR.hudTx=new THREE.CanvasTexture(cv); AR.hudTx.colorSpace=THREE.SRGBColorSpace;
  AR.hud=new THREE.Mesh(new THREE.PlaneGeometry(0.13,0.1625),new THREE.MeshBasicMaterial({map:AR.hudTx,transparent:true,depthTest:false,toneMapped:false}));
  AR.hud.renderOrder=1000; AR.hud.position.set(0.02,0.06,0.05); AR.hud.rotation.set(-Math.PI/3,0.35,0); grip.add(AR.hud); hudDraw();}
function xrSelect(e){if(performance.now()-AR.gT<400) return; const s=e.inputSource;
  if(AR.kind==='vr'){const c=AR.ctl.find(o=>o.userData&&o.userData.src===s); if(!c) return; c.updateMatrixWorld(true);
    const o=new THREE.Vector3().setFromMatrixPosition(c.matrixWorld), d=new THREE.Vector3(0,0,-1).transformDirection(c.matrixWorld), p=floorHit(o,d);
    if(p) vrTeleport(p); else arMsg('Ahí no hay suelo al que saltar: apunta al suelo.',2500); return;}
  if(AR.quest&&s&&s.handedness) AR.hand=s.handedness;
  if(!AR.last) return; const p=AR.last.clone();
  if(AR.ph==='P'){AR.P=p; const c=headPos(new THREE.Vector3()); AR.rot=Math.atan2(-(c.z-p.z),c.x-p.x); arPlace(); arPhase('ok');   // frente a C/ Cerrillo hacia quien mira
    arMsg(AR.dom?'Pellizca para cambiar el tamaño, gira con dos dedos y rodéala con el móvil.':'Joystick ↑ ↓ para el tamaño y ← → para girar. Rodéala caminando.',6000);}
  else if(AR.ph==='A'){AR.A=p; arPhase('B');}
  else if(AR.ph==='B'){const dx=p.x-AR.A.x, dz=p.z-AR.A.z, L=Math.hypot(dx,dz);
    if(L<3){arMsg('Las dos esquinas están demasiado cerca. Señala la otra esquina del frente, pasada la verja.'); return;}
    AR.P=AR.A.clone(); AR.rot=Math.atan2(dx,dz); arPlace(); arPhase('ok');
    arMsg(`Colocada. Frente medido ${L.toFixed(2).replace('.',',')} m (parcela 8,90 m). Ajusta el giro si hace falta y entra paseando.`,9000);}}
// mandos de las gafas: botones con flanco y joystick
function xrPads(dt){const now=performance.now(); let grips=0;
  for(const s of AR.sess.inputSources){const gp=s.gamepad; if(!gp) continue; const h=s.handedness||'none', st=AR.pad[h]||(AR.pad[h]={}), pr=i=>!!(gp.buttons[i]&&gp.buttons[i].pressed);
    for(const [i,a] of (h==='left'?[[4,'env'],[5,'st'],[3,'fu'],[1,'grip']]:[[4,'roof'],[5,'up'],[3,'pb'],[1,'grip']])){const p=pr(i); if(p&&!st[i]){if(a==='grip'){if(AR.kind==='ar'&&AR.ph==='ok') xrAct('re');} else xrAct(a);} st[i]=p;}
    if(pr(1)) grips++;
    const x=gp.axes[2]||0, y=gp.axes[3]||0;
    if(AR.kind==='vr'||AR.mode==='mesa'){if(Math.abs(x)>0.7&&!st.tx){st.tx=1; if(AR.kind==='vr') vrTurn(x>0?-1:1); else if(AR.ph==='ok'){AR.rot+=(x>0?-1:1)*Math.PI/12; arPlace();}} else if(Math.abs(x)<0.3) st.tx=0;}
    else if(AR.ph==='ok'&&Math.abs(x)>0.3){AR.rot-=x*dt*5*Math.PI/180; arPlace();}   // tamaño real: giro fino de 5°/s
    if(h==='left'){if(Math.abs(y)>0.7&&!st.ty){st.ty=1; xrAct(y<0?'ele':'ins');} else if(Math.abs(y)<0.3) st.ty=0;}
    else if(AR.kind==='ar'&&AR.mode==='mesa'&&AR.ph==='ok'&&Math.abs(y)>0.3){AR.s=Math.min(1/20,Math.max(1/500,AR.s*Math.pow(2,-y*dt))); arPlace(); if(now-AR.lastT>250){AR.lastT=now; xrRefresh();}}}
  if(grips>=2){AR.gr2=AR.gr2||now; if(now-AR.gr2>1000) AR.sess.end();} else AR.gr2=0;}
function xrTick(t,frame){const dt=Math.min(0.05,(t-(AR.t0||t))/1000); AR.t0=t; if(!frame||!AR.sess) return; xrPads(dt);
  if(AR.kind==='vr'){skyDome.position.copy(headPos(_xv)); return;}
  let pose=null;
  if(AR.vsrc){const r=frame.getHitTestResults(AR.vsrc); if(r.length) pose=r[0].getPose(AR.ref);}
  else {let best=null; for(const [s,h] of AR.srcs){if(!best||s.handedness===(AR.hand||'right')) best=h;} if(best){const r=frame.getHitTestResults(best); if(r.length) pose=r[0].getPose(AR.ref);}}
  const need=AR.ph==='P'||AR.ph==='A'||AR.ph==='B';
  if(pose){AR.ret.matrix.fromArray(pose.transform.matrix); AR.last=(AR.last||new THREE.Vector3()).setFromMatrixPosition(AR.ret.matrix);}
  else if(AR.quest&&need){const c=AR.ctl.find(o=>o.userData&&o.userData.src&&o.userData.src.handedness===(AR.hand||'right'))||AR.ctl.find(o=>o.userData&&o.userData.src);   // sin prueba de impacto: suelo de la habitación (y = 0)
    AR.last=null; if(c){const o=_xv.setFromMatrixPosition(c.matrixWorld), d=_xd.set(0,0,-1).transformDirection(c.matrixWorld); if(d.y<-0.05){const k=-o.y/d.y; AR.last=o.clone().addScaledVector(d,k); AR.ret.matrix.makeTranslation(AR.last.x,AR.last.y,AR.last.z);}}}
  else AR.last=null;
  AR.ret.visible=!!AR.last&&need;}
function xrEnd(){const S=AR.saved; AR.on=false; try{AR.vsrc&&AR.vsrc.cancel();}catch(e){} AR.srcs.forEach(h=>{try{h.cancel();}catch(e){}}); AR.srcs.clear(); AR.vsrc=null; AR.sess=null;
  if(AR.g){scene.add(root); scene.remove(AR.g); AR.g=null;} if(AR.ret){scene.remove(AR.ret); AR.ret.geometry.dispose(); AR.ret=null;}
  AR.ctl.forEach(o=>scene.remove(o)); AR.ctl=[]; if(AR.hud){AR.hud.parent&&AR.hud.parent.remove(AR.hud); AR.hudTx.dispose(); AR.hud=null;} AR.msg=''; AR.hand=null;
  renderer.xr.enabled=false; const u=$('arUI'); if(u) u.hidden=true;
  if(S){root.position.copy(S.rp); S.vis.forEach(([o,v])=>o.visible=v); S.lights.forEach(([o,v])=>o.visible=v); S.spr.forEach(o=>o.visible=true);
    scene.background=S.bg; scene.fog=S.fog; sun.castShadow=S.sh; if(sun.shadow.mapSize.x!==S.ms){sun.shadow.mapSize.set(S.ms,S.ms); if(sun.shadow.map){sun.shadow.map.dispose(); sun.shadow.map=null;}}
    camera.near=S.near; camera.far=S.far; camera.position.copy(S.cam); camera.quaternion.copy(S.q); camera.updateProjectionMatrix(); AR.saved=null; AR.xspr.forEach(o=>o.visible=true); AR.xspr.clear(); if(S.bt!=null) $('bt').checked=S.bt; if(S.hy!=null) $('hy').checked=S.hy; select(S.tab);} resize();}
// menú «Modelo 3D»: exportar, realidad aumentada y realidad virtual
{const m=$('m3Menu'), b=$('m3Btn'), close=()=>{m.hidden=true; b.setAttribute('aria-expanded','false');};
 b.onclick=e=>{e.stopPropagation(); m.hidden=!m.hidden; b.setAttribute('aria-expanded',String(!m.hidden));};
 document.addEventListener('click',e=>{if(!m.hidden&&!m.contains(e.target)) close();}); document.addEventListener('keydown',e=>{if(e.key==='Escape') close();});
 m.addEventListener('click',e=>{const t=e.target.closest('[data-m3]'); if(!t) return; close(); const a=t.dataset.m3; if(a==='exp') d3Open(); else xrOpen(a);});}

{const H=document.querySelector('header'), b=$('menuBtn'), set=o=>{H.classList.toggle('mop',o); b.setAttribute('aria-expanded',String(o)); b.textContent=o?'Cerrar menú ▴':'Menú ▾'; resize(); PERF.lastIn=performance.now(); PERF.lastIdle=0;};
 b.onclick=()=>set(!H.classList.contains('mop')); H.addEventListener('click',e=>{const t=e.target.closest('button'); if(t&&t!==b&&t.id!=='m3Btn'&&t.id!=='saveMore'&&H.classList.contains('mop')) set(false);});
 if(matchMedia('(max-width:720px)').matches&&!$('panel').classList.contains('min')) $('toggle').click(); requestAnimationFrame(()=>resize());}
$('htmlBtn').onclick=async()=>{const hasFin=typeof FS!=='undefined'&&!!$('fin');
  const O=[{k:'bud',label:'Presupuesto',desc:'Panel de presupuesto y sus páginas en el PDF de planos. Sin él se retiran también las licitaciones y el estudio financiero, que parten de sus importes.',dis:HIDE.includes('bud'),allowNone:true},
    {k:'pre',label:'Precios del presupuesto',desc:'Sin precios, el presupuesto viaja como mediciones para pedir ofertas: se borran del archivo los precios, las licitaciones y el estudio financiero.',dis:HIDE.includes('bud')||HIDE.includes('pre'),allowNone:true,req:'bud'},
    {k:'fin',label:'Estudio financiero',desc:'Panel de financiación con sus escenarios. Si no se incluye, se elimina también su código.',dis:!hasFin||HIDE.includes('bud')||HIDE.includes('pre'),allowNone:true,req:'pre'},
    {k:'lic',label:'Licitaciones',desc:'Lotes, ofertas y escenarios de licitación. Sin ellas, el estudio financiero usa los importes del presupuesto.',dis:HIDE.includes('lic')||HIDE.includes('pre'),allowNone:true,req:'pre'},
    {k:'sup',label:'Superficies',desc:'Cuadro de superficies útiles y construidas.',dis:HIDE.includes('sup'),allowNone:true},
    {k:'cal',label:'Calidades',desc:'Panel de calidades con sus alternativas. Si no se incluye, el presupuesto mantiene las calidades elegidas, pero no se pueden consultar ni cambiar.',dis:HIDE.includes('cal'),allowNone:true},
    {k:'nor',label:'Urbanismo',desc:'Chequeo urbanístico y de habitabilidad e informe de cumplimiento.',dis:HIDE.includes('nor'),allowNone:true},
    {k:'ins',label:'Instalaciones',desc:'Paneles, planos y capas 3D de electricidad y de otras instalaciones.',dis:HIDE.includes('ins'),allowNone:true}];
  const sel=await askOpts('Exportar HTML','Elige qué incluir. El archivo lleva siempre el modelo 3D y los planos (PDF de plantas, alzados y secciones).',O,'Exportar',[{label:'Mediciones sin precios (pedir ofertas)',keys:['bud','sup','cal','nor','ins']},{label:'Sin presupuesto',keys:['sup','cal','nor','ins']},{label:'Solo planos',keys:[]}]); if(!sel) return;
  await needSrc(); const {src,fname}=buildExport(sel);
  pdfMsg('Preparando '+fname+'…'); try{await saveFile(fname,new Blob([src],{type:'text/html'}),'.html');} finally{pdfMsg(null);}};
// archivo HTML con el estado actual; sel: partes incluidas (bud, pre, fin, lic, sup, nor, ins)
function buildExport(sel){const hasFin=typeof FS!=='undefined'&&!!$('fin');
  const incBud=sel.includes('bud')&&!HIDE.includes('bud'), incSup=sel.includes('sup')&&!HIDE.includes('sup'), incCal=sel.includes('cal')&&!HIDE.includes('cal'), incNor=sel.includes('nor')&&!HIDE.includes('nor');
  const incPre=incBud&&sel.includes('pre')&&!HIDE.includes('pre'), inc=hasFin&&incPre&&sel.includes('fin'), incLic=incPre&&sel.includes('lic')&&!HIDE.includes('lic'), incIns=sel.includes('ins')&&!HIDE.includes('ins');
  const OFSx=incLic?OFS:{...JSON.parse(JSON.stringify(OFS)),ofs:[],mig2:true}, LSCNx=incLic?LSCN:[];
  const d=new Date(), p=n=>String(n).padStart(2,'0'), stamp=`${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
  const XS={id:'exp-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7),t:new Date().toISOString(),fin:inc,ls:{},cur:{},view:{},hide:[...new Set([...HIDE,...(incBud?[]:['bud']),...(incPre?[]:['pre']),...(incSup?[]:['sup']),...(incCal?[]:['cal']),...(incNor?[]:['nor']),...(incLic?[]:['lic']),...(incIns?[]:['ins']),...(inc?[]:['fin'])])]};
  {const keys=['rc24-licitacion','rc24-lic-escenarios','rc24-electricidad','rc24-hidraulica','rc24v-precios-juntaex2021','rc24v-budmode','rc24v-numeros-2','rc24v-tab','rc24-estructura','rc24-calidades','rc24-clima3','rc24-clima-escenarios','rc24-clima-informe2'].concat(inc?['rc24-financiacion','rc24-escenarios']:[]);
   const mem={'rc24-licitacion':()=>OFS,'rc24-lic-escenarios':()=>LSCN,'rc24-hidraulica':()=>HS,'rc24v-precios-juntaex2021':()=>({...bOver,_pct:bPct}),'rc24-financiacion':()=>typeof FS!=='undefined'?FS:null,'rc24-escenarios':()=>typeof SCN!=='undefined'?SCN:null};
   for(const k of keys){let v=null; try{v=localStorage.getItem(k);}catch(e){} if(v==null&&mem[k]){const m=mem[k](); if(m!=null) v=JSON.stringify(m);} if(v!=null) XS.ls[k]=v;}
   XS.ls['rc24-licitacion']=JSON.stringify(OFSx); XS.ls['rc24-lic-escenarios']=JSON.stringify(LSCNx);   // lo que hay en pantalla manda (sin ofertas si no se incluyen las licitaciones)
   if(!incIns){delete XS.ls['rc24-electricidad']; delete XS.ls['rc24-hidraulica'];}
   if(!incPre) delete XS.ls['rc24v-precios-juntaex2021'];   // sin precios: ni los cambiados por el usuario
   if(inc&&typeof FS!=='undefined'){XS.ls['rc24-financiacion']=JSON.stringify(FS); XS.ls['rc24-escenarios']=JSON.stringify(SCN); if(SCN[fCur]) XS.cur['rc24-escenarios']=SCN[fCur].n+'|'+(SCN[fCur].t||'');}
   if(incLic&&LSCN[lCur]) XS.cur['rc24-lic-escenarios']=LSCN[lCur].n+'|'+(LSCN[lCur].t||'');
   for(const id of ['up','rf','fu','lb','fl','sat','stk','ed','li','le','nb','est3d','sh','hy','bt']){const e=$(id); if(e&&e.type==='checkbox') XS.view[id]=e.checked;} if(!incIns){XS.view.hy=false; XS.view.bt=false;}}
  const XJ=JSON.stringify(XS).replace(/</g,'\\u003c').replace(/\*\//g,'*\\/');
  const LIBS=[]; let src=finSource(pfClean(PAGE_SRC.replace(/<script\b[^>]*data-lib=[\s\S]*?<\/script>/g,m=>{LIBS.push(m); return '<!--LIB'+(LIBS.length-1)+'-->';})),inc).replace(/\/\*EXP\*\/[\s\S]*?\/\*EXP\*\//,()=>'/*EXP*/'+XJ+'/*EXP*/').replace('let OFS=null;','let OFS='+JSON.stringify(OFSx).replace(/</g,'\\u003c')+';').replace('let LSCN=[];','let LSCN='+JSON.stringify(LSCNx).replace(/</g,'\\u003c')+';'); if(!inc) src=src.replace(/\n\s*<button class="btn" id="finBtn"[^\n]*<\/button>/,'').replace(/\n\s*<aside id="fin"[^\n]*<\/aside>/,'');
  if(!incPre) src=stripPrices(src);
  src=src.replace(/<!--LIB(\d+)-->/g,(_,i)=>LIBS[+i]);
  const only=!incBud&&!incSup&&!incNor&&!incIns, fname=`${FN}${only?'_solo_planos':(incBud?(incPre?'':'_mediciones_sin_precios'):'_sin_presupuesto')+(!incPre||inc?'':'_sin_financiacion')+(!incPre||incLic?'':'_sin_licitaciones')+(incSup?'':'_sin_superficies')+(incNor?'':'_sin_normativa')+(incIns?'':'_sin_instalaciones')}_${stamp}.html`;
  return {src,fname,XS};}
{const hideEl=id=>{const e=$(id); if(e){e.hidden=true; e.style.display='none';}};   // partes que no se incluyeron al exportar
 if(HIDE.includes('lic')){hideEl('ofeBtn'); hideEl('ofe');}
 if(HIDE.includes('bud')){hideEl('budBtn'); hideEl('bud');}
 if(HIDE.includes('sup')){hideEl('supBtn'); hideEl('sup');}
 if(HIDE.includes('cal')){hideEl('calBtn'); hideEl('cal');}
 if(HIDE.includes('nor')){hideEl('norBtn'); hideEl('nor'); hideEl('repBtn');}
 if(HIDE.includes('ins')){hideEl('eleBtn'); hideEl('hidBtn'); hideEl('ele'); hideEl('hid'); for(const id of ['bt','hy']){const e=$(id); if(e){e.checked=false; const d=e.closest('details'); if(d) d.style.display='none';}} try{eleApply(); hidApply();}catch(e){}}}
{const X=window.__EXP; if(X&&X.fresh&&X.view){for(const [k,v] of Object.entries(X.view)){const e=$(k); if(e&&e.type==='checkbox') e.checked=!!v;} try{apply(); if(typeof hidApply==='function') hidApply(); if(typeof eleApply==='function') eleApply(); if(window.__sunOK) setSun();}catch(e){}}}   // vista con la que se exportó
// ===================== Guardar dentro del propio archivo, aviso de cambios sin guardar y escenarios en .json =====================
const SV_KEYS=['rc24-financiacion','rc24-escenarios','rc24-licitacion','rc24-lic-escenarios','rc24-electricidad','rc24-hidraulica','rc24v-precios-juntaex2021','rc24-estructura','rc24-calidades'];
const svOn=k=>!(/^rc24-(financiacion|escenarios)$/.test(k)&&(HIDE.includes('fin')||typeof FS==='undefined'))&&!(/^rc24-lic/.test(k)&&HIDE.includes('lic'))&&!(/^rc24-(electricidad|hidraulica)$/.test(k)&&HIDE.includes('ins'))&&!(k==='rc24v-precios-juntaex2021'&&HIDE.includes('pre'));
const svGet=k=>{let v=null; try{v=localStorage.getItem(k);}catch(e){} if(v!=null) return v; const m={'rc24-licitacion':()=>OFS,'rc24-lic-escenarios':()=>LSCN,'rc24-hidraulica':()=>HS,'rc24-electricidad':()=>ELS,'rc24v-precios-juntaex2021':()=>({...bOver,_pct:bPct}),'rc24-financiacion':()=>typeof FS!=='undefined'?FS:null,'rc24-escenarios':()=>typeof SCN!=='undefined'?SCN:null,'rc24-calidades':()=>CALS}[k]; const o=m?m():null; return o!=null?JSON.stringify(o):null;};
const svNorm=v=>{if(v==null) return ''; try{return JSON.stringify(JSON.parse(v));}catch(e){return String(v);}};
let SV_BASE=null, SV_SKIP=false;   // lo que lleva el archivo: lo incrustado al exportar o, si no lo hay, lo que había al abrirlo
function svMarkClean(){SV_BASE={}; for(const k of SV_KEYS) SV_BASE[k]=svNorm(svGet(k)); svUpd();}
setTimeout(()=>{const E=EXPORT_STATE&&EXPORT_STATE.ls||{}; SV_BASE={}; for(const k of SV_KEYS) SV_BASE[k]=k in E?svNorm(E[k]):svNorm(svGet(k)); svUpd();},2500);
function svDirty(){if(!SV_BASE) return false; return SV_KEYS.some(k=>svOn(k)&&svNorm(svGet(k))!==SV_BASE[k]);}
function svUpd(){const d=svDirty(); for(const id of ['saveBtn','saveMore']){const b=$(id); if(b) b.classList.toggle('dirty',d);} const b=$('saveBtn'); if(b){b.textContent=d?'Guardar ●':'Guardar'; b.title=d?'Hay cambios que este archivo aún no lleva: pulsa para guardarlos dentro del HTML':'Guarda los escenarios y cambios dentro de este archivo HTML';}}
setInterval(svUpd,1500);
window.addEventListener('beforeunload',e=>{if(SV_SKIP||!EXPORT_STATE||!svDirty()) return; e.preventDefault(); e.returnValue='';});   // archivo exportado con cambios sin guardar: el navegador pregunta antes de cerrar
const svAll=()=>['bud','pre','fin','lic','sup','cal','nor','ins'];
const svName=fb=>{try{const n=decodeURIComponent(location.pathname.split('/').pop()||''); if(/\.html?$/i.test(n)&&location.protocol==='file:') return n;}catch(e){} return fb;};
const svCanFS=()=>{try{return typeof window.showSaveFilePicker==='function'&&window.isSecureContext&&window.self===window.top;}catch(e){return false;}};
const svIdb=(mode,val)=>new Promise(res=>{try{const rq=indexedDB.open('rc24-guardar',1); rq.onupgradeneeded=()=>rq.result.createObjectStore('h'); rq.onerror=()=>res(null);
  rq.onsuccess=()=>{try{const tx=rq.result.transaction('h',mode==='get'?'readonly':'readwrite'), st=tx.objectStore('h'), k=location.href.split('#')[0]; const r=mode==='get'?st.get(k):st.put(val,k); r.onsuccess=()=>res(mode==='get'?r.result||null:true); r.onerror=()=>res(null);}catch(e){res(null);}};}catch(e){res(null);}});
let SV_H=null;
function svToast(t,ms=2600){pdfMsg(t); setTimeout(()=>pdfMsg(null),ms);}
async function saveSelf(asNew=false){if(PDFX.busy) return; await needSrc(); const {src,fname}=buildExport(svAll()), name=svName(fname), blob=new Blob([src],{type:'text/html'});
  if(svCanFS()){try{
      if(!asNew&&!SV_H) SV_H=await svIdb('get');
      if(!asNew&&SV_H){let p=await SV_H.queryPermission({mode:'readwrite'}); if(p!=='granted') p=await SV_H.requestPermission({mode:'readwrite'}); if(p!=='granted') SV_H=null;}
      if(asNew||!SV_H){SV_H=await window.showSaveFilePicker({suggestedName:name,types:[{description:'Página HTML',accept:{'text/html':['.html']}}]}); svIdb('put',SV_H);}
      const w=await SV_H.createWritable(); await w.write(blob); await w.close(); svMarkClean(); svToast('Guardado en «'+SV_H.name+'». Los escenarios ya viajan dentro del archivo.'); return;}
    catch(e){if(e&&e.name==='AbortError') return; console.warn('Guardar en el archivo:',e);}}
  pdfMsg('Preparando '+name+'…'); try{await saveFile(asNew?fname:name,blob,'.html');} finally{pdfMsg(null);}
  svMarkClean(); svToast('Se ha descargado una copia del HTML con los escenarios y cambios. Este navegador no permite sobrescribir el archivo abierto: usa la copia descargada.',6000);}
async function exportScnJson(){const ls={}; for(const k of SV_KEYS) if(svOn(k)){const v=svGet(k); if(v!=null) ls[k]=v;}
  for(const k of ['rc24-escenarios','rc24-lic-escenarios']){try{const v=localStorage.getItem(k+'-actual'); if(v!=null&&ls[k]) ls[k+'-actual']=v;}catch(e){}}
  const J={app:'vivienda-rc24',tipo:'escenarios',v:1,t:new Date().toISOString(),ls};
  await saveFile(`${FN}_escenarios_${xStamp()}.json`,new Blob([JSON.stringify(J,null,1)],{type:'application/json'}),'.json');}
function importScnJson(){const inp=document.createElement('input'); inp.type='file'; inp.accept='.json,application/json';
  inp.onchange=async()=>{const f=inp.files&&inp.files[0]; if(!f) return; let J; try{J=JSON.parse(await f.text());}catch(e){alertBox('El archivo no es un .json válido.'); return;}
    if(!J||J.app!=='vivienda-rc24'||!J.ls){alertBox('Este archivo no contiene escenarios de esta vivienda.'); return;}
    const L=J.ls, cnt=k=>{try{return JSON.parse(L[k]).length;}catch(e){return 0;}};
    const O=[{k:'fsc',label:'Escenarios de financiación guardados',desc:`${cnt('rc24-escenarios')} escenarios · se añaden a los que ya tienes (los de igual nombre y fecha no se repiten)`,dis:!L['rc24-escenarios']||!svOn('rc24-escenarios')},
      {k:'fcur',label:'Estudio financiero en pantalla',desc:'Sustituye los datos actuales del estudio financiero',dis:!L['rc24-financiacion']||!svOn('rc24-financiacion')},
      {k:'lsc',label:'Escenarios de licitación guardados',desc:`${cnt('rc24-lic-escenarios')} escenarios · se añaden a los que ya tienes`,dis:!L['rc24-lic-escenarios']||!svOn('rc24-lic-escenarios')},
      {k:'lcur',label:'Licitación en pantalla: lotes y ofertas',desc:'Sustituye los lotes y ofertas actuales',dis:!L['rc24-licitacion']||!svOn('rc24-licitacion')},
      {k:'ins',label:'Instalaciones',desc:'Receptores eléctricos y ajustes de las otras instalaciones · sustituye los actuales',dis:!(L['rc24-electricidad']||L['rc24-hidraulica'])||!svOn('rc24-electricidad')},
      {k:'pre',label:'Precios cambiados del presupuesto',desc:'Sustituye los precios y porcentajes actuales',dis:!L['rc24v-precios-juntaex2021']||!svOn('rc24v-precios-juntaex2021')},
      {k:'cal',label:'Calidades elegidas',desc:'Alternativas de los elementos comunes y acabados de cada estancia · sustituye las actuales y actualiza el presupuesto',dis:!L['rc24-calidades']}];
    if(O.every(o=>o.dis)){alertBox('El archivo no trae nada que se pueda cargar en este modelo.'); return;}
    const sel=await askOpts('Importar escenarios',`Archivo «${f.name}»${J.t?' · guardado el '+new Date(J.t).toLocaleString('es-ES'):''}. Elige qué cargar.`,O,'Importar'); if(!sel||!sel.length) return;
    const key=sc=>sc.n+'|'+(sc.t||''), merge=k=>{let loc=[]; try{loc=JSON.parse(localStorage.getItem(k)||'[]');}catch(e){} if(!Array.isArray(loc)) loc=[]; let emb=[]; try{emb=JSON.parse(L[k]);}catch(e){}
      const have=new Set(loc.map(key)), add=emb.filter(sc=>!have.has(key(sc))); localStorage.setItem(k,JSON.stringify(loc.concat(add))); return add.length;};
    try{let n=0; if(sel.includes('fsc')) n+=merge('rc24-escenarios'); if(sel.includes('lsc')) n+=merge('rc24-lic-escenarios');
      if(sel.includes('fcur')) localStorage.setItem('rc24-financiacion',L['rc24-financiacion']); if(sel.includes('lcur')) localStorage.setItem('rc24-licitacion',L['rc24-licitacion']);
      if(sel.includes('ins')){for(const k of ['rc24-electricidad','rc24-hidraulica']) if(L[k]) localStorage.setItem(k,L[k]);} if(sel.includes('pre')) localStorage.setItem('rc24v-precios-juntaex2021',L['rc24v-precios-juntaex2021']); if(sel.includes('cal')) localStorage.setItem('rc24-calidades',L['rc24-calidades']);
      SV_SKIP=true; pdfMsg(`Importado${n?' · '+n+' escenarios nuevos':''}. Recargando el modelo…`); setTimeout(()=>location.reload(),700);}
    catch(e){alertBox('No se pudieron guardar los datos importados en este navegador: '+(e.message||e));}};
  inp.click();}
$('saveBtn').onclick=()=>saveSelf(false);
{const m=$('saveMenu'), b=$('saveMore'), close=()=>{m.hidden=true; b.setAttribute('aria-expanded','false');};
 b.onclick=e=>{e.stopPropagation(); m.hidden=!m.hidden; b.setAttribute('aria-expanded',String(!m.hidden));};
 document.addEventListener('click',e=>{if(!m.hidden&&!m.contains(e.target)) close();}); document.addEventListener('keydown',e=>{if(e.key==='Escape') close();});
 m.addEventListener('click',e=>{const t=e.target.closest('[data-sv]'); if(!t) return; close(); const a=t.dataset.sv; if(a==='as') saveSelf(true); else if(a==='jx') exportScnJson(); else importScnJson();});}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&e.key.toLowerCase()==='s'){e.preventDefault(); saveSelf(false);}});   // Ctrl/Cmd + S
(async()=>{for(let i=0;i<40&&!(window.claude&&window.claude.use);i++) await new Promise(r=>setTimeout(r,250)); try{if(window.claude&&window.claude.use) PDFX.dl=await window.claude.use('downloads');}catch(e){}})();
// ===== Clima interior: puente con el módulo de estratificación =====
// Extrae de la geometría real las zonas de aire, los huecos de fachada, las puertas, los radiadores, los splits y los ventiladores,
// y dibuja dentro de la vivienda las capas de aire y el movimiento que calcula el módulo (clima_modulo.html).
window.RC24CLIMA=(()=>{
 const HOLE=[7.67,8.57,1.32,4.35], AH=2.33, CLAB={};   // AH: altura media del altillo
 const ZD=[['Salón y comedor','pb',0,FT,[['pb','Salón y comedor']]],['Cocina','pb',0,FT,[['pb','Cocina']]],['Dormitorio','pb',0,FT,[['pb','Dormitorio']]],['Distribuidor','pb',0,FT,[['pb','Distribuidor']]],
  ['Baño 1','pb',0,FT,[['pb','Baño 1']]],['Baño 2','pb',0,FT,[['pb','Baño 2']]],['Lavandería','pb',0,FT,[['pb','Lavandería']]],
  ['Cochera y altillo','pb',0,FL1+AH,[['pb','Cochera'],['pa','Altillo']],[[0,3.5,[['pb','Cochera']]],[3.5,FL1,[HOLE]],[FL1,FL1+AH,[['pa','Altillo']]]]]];
 const rectsOf=m=>typeof m[0]==='number'?[m]:((ROOM_AREAS[m[0]].find(r=>r[0]===m[1])||[0,[]])[1]);
 const zOf={}; ZD.forEach((d,i)=>d[4].forEach(([fl,n])=>{zOf[fl+'|'+n]=i;}));
 const zoneAt=(x,z,fl)=>{const n=hRoom(x,z,fl); return n?zOf[fl+'|'+n]:undefined;};
 const ar=R=>R.reduce((s,[a,b,c,d])=>s+(b-a)*(d-c),0);
 let GEO=null;
 function geo(){if(GEO) return GEO;
  const zones=ZD.map(([n,fl,y0,h,mem,bd])=>{const bands=(bd||[[0,h,mem]]).map(([z0,z1,ms])=>{const R=ms.flatMap(rectsOf).map(r=>r.slice()); return {z0,z1,R,A:ar(R)};});
   const e=n==='Cochera y altillo'?{UAf:PHYS.U*(5.08*3.5+8.3*1.78*2+0.5*(8*3.5+24*1.78)),UAr:116*PHYS.Ur,UAs:41*0.25}:hEnv(mem), R0=bands[0].R, A=bands[0].A, cx=R0.reduce((s,[a,b,c,d])=>s+(a+b)/2*(b-a)*(d-c),0)/A, cz=R0.reduce((s,[a,b,c,d])=>s+(c+d)/2*(b-a)*(d-c),0)/A;
   return {n,fl,y0,h,bands,A,env:{UAf:e.UAf,UAr:e.UAr,UAs:e.UAs},lab:[cx,cz],rads:[],sps:[],fans:[]};});
  for(const r of HREG){const nx=Math.sin(r.ry), nz=Math.cos(r.ry), zi=zoneAt(r.x+nx*0.3,r.z+nz*0.3,'pb'); if(zi==null) continue;
   if(0) zones[zi].rads.push({x:r.x+nx*0.08,z:r.z+nz*0.08,nx,nz,P50:r.kind==='rad'?r.n*125:r.W>=0.5?800:560,L:r.kind==='rad'?r.W:0.5});}
  for(const c of UFC){const zi=zOf['pb|'+c.room]; if(zi!=null) zones[zi].uf=(zones[zi].uf||0)+c.A, zones[zi].ufg=c.Rl<0.03;}
  for(const u of HIU){const fl=u.fl||'pb', zi=zOf[fl+'|'+u.room]; if(zi==null) continue; const R=zones[zi].bands[0].R;
   let best=null; for(const [a,b,c,d] of R){if(u.x<a-0.3||u.x>b+0.3||u.z<c-0.3||u.z>d+0.3) continue; for(const [dist,dx,dz] of [[Math.abs(u.x-a),1,0],[Math.abs(u.x-b),-1,0],[Math.abs(u.z-c),0,1],[Math.abs(u.z-d),0,-1]]) if(!best||dist<best[0]) best=[dist,dx,dz];}
   let [dx,dz]=best?[best[1],best[2]]:[0,1]; if(u.t==='cassette'){const L=zones[zi].lab, v=Math.hypot(L[0]-u.x,L[1]-u.z)||1; dx=(L[0]-u.x)/v; dz=(L[1]-u.z)/v;}
   zones[zi].sps.push({x:u.x,z:u.z,y:u.y-HY,kw:u.kw,t:u.t,dx,dz});}
  zones[0].fans=[[6.0,7.1,2.55]];
  const wins=[], ON={N:'noroeste',S:'sureste',E:'noreste',O:'suroeste'};
  for(const w of MEAS.walls){if(w.x0==null||w.floor==='f'||!(w.th>=0.21)||!(w.ops||[]).length) continue; const fl=w.floor==='u'?'pa':'pb', base=fl==='pa'?FL1:0, ax=(w.x1-w.x0)>=(w.z1-w.z0);
   for(const op of w.ops){if(!op.glass&&op.y0>base+0.15) continue; const c=(op.a+op.b)/2; let zi,nx=0,nz=0,x,z;
    if(ax){const A=zoneAt(c,w.z0-0.3,fl), B=zoneAt(c,w.z1+0.3,fl); if(A!=null&&B==null){zi=A;nz=-1;} else if(B!=null&&A==null){zi=B;nz=1;} else continue; x=c; z=nz<0?w.z0:w.z1;}
    else {const A=zoneAt(w.x0-0.3,c,fl), B=zoneAt(w.x1+0.3,c,fl); if(A!=null&&B==null){zi=A;nx=-1;} else if(B!=null&&A==null){zi=B;nx=1;} else continue; z=c; x=nx<0?w.x0:w.x1;}
    const ori=nz<0?'S':nz>0?'N':nx<0?'E':'O', door=!op.glass;
    wins.push({id:'w'+wins.length,zi,ori,door,A:(op.b-op.a)*(op.y1-op.y0),W:op.b-op.a,y0:op.y0,y1:op.y1,x,z,nx,nz});}}
  for(const w of wins){w.sh=SHUT_DEF.some(d=>d.n==='x'?Math.abs(w.x-d.f)<0.5&&w.z>d.a-0.05&&w.z<d.b+0.05:Math.abs(w.z-d.f)<0.5&&w.x>d.a-0.05&&w.x<d.b+0.05);   // persiana del modelo en este hueco
   w.aw=w.ori==='N'&&w.x>12.7&&w.x<18.2?0:-1;}   // toldo del patio
  const cnt={}; for(const w of wins){const k=w.zi+w.ori+w.door; cnt[k]=(cnt[k]||0)+1; w.k=cnt[k];}
  for(const w of wins){const tot=cnt[w.zi+w.ori+w.door]; w.n=`${ZD[w.zi][0]} · ${w.door?(w.y0>FL1-0.2?'balconera':'puerta'):'ventana'} ${ON[w.ori]}${tot>1?' '+w.k:''}${w.y0>=FL1-0.2&&ZD[w.zi][1]==='pb'?' (alta)':''}`;}
  const conns=[], add=(n,a,b,W,y0,y1,x,z,nx,nz,open)=>{if(a==null||b==null||a===b) return; conns.push({id:'c'+conns.length,n,a,b,W,y0,y1,x,z,nx,nz,open});};
  for(const d of DOORS){const fl=d.y0>=FL1-0.1?'pa':'pb', c=(d.a+d.b)/2; let a,b,x,z,nx=0,nz=0;
   if(d.o==='h'){x=c; z=d.at; a=zoneAt(x,z-0.35,fl); b=zoneAt(x,z+0.35,fl); nz=1;} else {z=c; x=d.at; a=zoneAt(x-0.35,z,fl); b=zoneAt(x+0.35,z,fl); nx=1;}
   if(a==null||b==null||a===b) continue; add('Puerta '+ZD[a][0]+' – '+ZD[b][0],a,b,d.L,d.y0,d.y0+2.1,x,z,nx,nz,false);}
  // huecos de paso en tabiques interiores que no estén ya en la lista de puertas
  for(const w of MEAS.walls){if(w.x0==null||w.floor==='f'||!(w.th<0.21)||!(w.ops||[]).length) continue; const fl=w.floor==='u'?'pa':'pb', ax=(w.x1-w.x0)>=(w.z1-w.z0);
   for(const op of w.ops){if(op.glass||op.y0>(fl==='pa'?FL1:0)+0.15) continue; const c=(op.a+op.b)/2; let a,b,x,z,nx=0,nz=0;
    if(ax){x=c; z=(w.z0+w.z1)/2; a=zoneAt(x,w.z0-0.3,fl); b=zoneAt(x,w.z1+0.3,fl); nz=1;} else {z=c; x=(w.x0+w.x1)/2; a=zoneAt(w.x0-0.3,z,fl); b=zoneAt(w.x1+0.3,z,fl); nx=1;}
    if(a==null||b==null||a===b||conns.some(q=>Math.hypot(q.x-x,q.z-z)<0.6)) continue; add('Puerta '+ZD[a][0]+' – '+ZD[b][0],a,b,op.b-op.a,op.y0,Math.min(op.y1,op.y0+2.1),x,z,nx,nz,false);}}
  const Z=n=>ZD.findIndex(d=>d[0]===n);
  add('Paso comedor – cocina',Z('Salón y comedor'),Z('Cocina'),3.10,0,2.7,12.5,7.0,1,0,true);
  add('Paso distribuidor – comedor',Z('Distribuidor'),Z('Salón y comedor'),1.96,0,2.7,11.5,5.5,0,1,true);
  GEO={zones,wins,conns,U:{U:PHYS.U,Uw:PHYS.Uw,Ur:PHYS.Ur,g:PHYS.g||0.6},FL1};
  return JSON.parse(JSON.stringify(GEO));}
 // ----- dibujo -----
 const lay=new THREE.Group(); lay.name='clima'; lay.position.y=HY; lay.visible=false; root.add(lay);
 const lbl=document.createElement('div'); lbl.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:4;display:none'; $('stage').appendChild(lbl);
 let LZ=[], PTS=null, PP=[], rfWas=null;
 const STOPS=[[14,[43,89,195]],[17,[56,163,209]],[19.5,[76,195,154]],[21.5,[216,213,74]],[23.5,[240,140,58]],[26,[214,60,47]]];
 const trgb=T=>{if(T<=14) return STOPS[0][1]; for(let i=1;i<STOPS.length;i++) if(T<=STOPS[i][0]){const [a,ca]=STOPS[i-1],[b,cb]=STOPS[i],f=(T-a)/(b-a); return ca.map((c,j)=>c+(cb[j]-c)*f);} return STOPS[5][1];};
 const poke=()=>{PERF.lastIn=performance.now();};
 function build(Nz){geo(); lay.clear(); LZ=[]; lbl.innerHTML=''; const G=GEO;
  G.zones.forEach((zn,zi)=>{const N=Nz[zi], dz=zn.h/N, layers=[];
   for(let k=0;k<N;k++){const zm=(k+0.5)*dz, b=zn.bands.find(q=>zm>=q.z0&&zm<q.z1)||zn.bands[zn.bands.length-1], mat=new THREE.MeshBasicMaterial({color:0x888888,transparent:true,opacity:0.3,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}), ms=[];
    for(const [x0,x1,z0,z1] of b.R){const ge=new THREE.PlaneGeometry(Math.max(0.1,x1-x0-0.04),Math.max(0.1,z1-z0-0.04),Math.max(1,Math.round((x1-x0)/0.45)),Math.max(1,Math.round((z1-z0)/0.45)));
     ge.rotateX(-Math.PI/2); ge.translate((x0+x1)/2,0,(z0+z1)/2); const m=new THREE.Mesh(ge,mat); m.position.y=zn.y0+zm; m.renderOrder=60+k; m.frustumCulled=false; m.userData.base=Float32Array.from(ge.attributes.position.array); lay.add(m); ms.push(m);}
    layers.push({mat,ms,y:zn.y0+zm});}
   const d=document.createElement('div'); d.style.cssText='position:absolute;transform:translate(-50%,-100%);background:rgba(255,253,249,.9);border-radius:6px;padding:1px 6px;font:11px system-ui,sans-serif;white-space:nowrap;box-shadow:0 1px 3px rgba(0,0,0,.18);color:#1f2328'; lbl.appendChild(d);
   LZ.push({zn,N,dz,layers,lab:d});});
  PP=[]; const P=(o)=>PP.push({s:Math.random(),j:Math.random()*2-1,j2:Math.random()*2-1,...o});
  G.zones.forEach((zn,zi)=>{zn.rads.forEach((r,ri)=>{for(let q=0;q<14;q++) P({k:0,zi,ri});}); zn.sps.forEach((u,ui)=>{for(let q=0;q<22;q++) P({k:1,zi,ui,ang:Math.random()*Math.PI*2});});});
  G.wins.forEach((w,wi)=>{for(let q=0;q<9;q++) P({k:2,wi});}); G.conns.forEach((c,ci)=>{for(let q=0;q<14;q++) P({k:3,ci,hi:q%2});});
  const ge=new THREE.BufferGeometry(); ge.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PP.length*3),3)); ge.setAttribute('color',new THREE.BufferAttribute(new Float32Array(PP.length*3),3));
  PTS=new THREE.Points(ge,new THREE.PointsMaterial({size:0.1,vertexColors:true,transparent:true,opacity:0.95,depthWrite:false,toneMapped:false})); PTS.renderOrder=90; PTS.frustumCulled=false; lay.add(PTS); show(!$('clim').hidden);}
 let focused=false;
 const shift=on=>{const cv=renderer.domElement, W=cv.clientWidth, H=cv.clientHeight, pw=$('clim').offsetWidth; if(on&&W-pw>320) camera.setViewOffset(W,H,pw/2,0,W,H); else camera.clearViewOffset(); camera.updateProjectionMatrix();};
 addEventListener('resize',()=>{if(lay.visible) setTimeout(()=>shift(true),50);});
 function show(on){lay.visible=!!on&&LZ.length>0; lbl.style.display=on?'':'none';
  if(on){if(rfWas==null){rfWas=$('rf').checked; if(rfWas){$('rf').checked=false; apply();}}
   if(lay.visible&&!focused&&!WALK.on){focused=true; controls.target.set(9.5-CX,1.4,4.5-CZ); camera.position.set(9.5-CX-4,17,4.5-CZ+12); controls.update();}}
  else if(rfWas!=null){if(rfWas){$('rf').checked=true; apply();} rfWas=null;}
  shift(!!on); poke();}
 // polilínea 3D: posición a una fracción s de su longitud
 const along=(pts,s)=>{let L=0; const c=[0]; for(let i=1;i<pts.length;i++){L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1],pts[i][2]-pts[i-1][2]); c.push(L);}
  const t=s*L; let i=1; while(i<c.length-1&&c[i]<t) i++; const a=pts[i-1], b=pts[i], u=(t-c[i-1])/Math.max(1e-6,c[i]-c[i-1]); return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,L];};
 const v3=new THREE.Vector3();
 function frame(S){if(!lay.visible||!S) return; const G=GEO, cut=tab==='pb'?CUTH:tab==='pa'?FL1+CUTH:99, minY=tab==='pa'?FL1-0.05:-1, upOn=$('up').checked, off=S.off||0, time=performance.now()/1000;
  LZ.forEach((Lz,zi)=>{const st=S.z[zi], zn=Lz.zn, dz=Lz.dz; if(!st) return;
   const pl=Math.min(1,st.Qr/1500), jet=st.fan?Math.min(1,st.ms/0.4):0, yu=zn.sps.length?zn.sps[0].y-zn.y0:zn.h, yt=(st.kt+0.5)*dz, wo=G.wins.filter((w,i)=>w.zi===zi&&S.win[i]>0);
   Lz.layers.forEach((ly,k)=>{const vis=S.showL&&ly.y<cut&&ly.y>minY&&(upOn||ly.y<FL1-0.3); for(const m of ly.ms) m.visible=vis; if(!vis) return;
    const c=trgb(st.T[k]-off); ly.mat.color.setRGB(c[0]/255,c[1]/255,c[2]/255,THREE.SRGBColorSpace); ly.mat.opacity=S.opa;
    const yk=(k+0.5)*dz;
    for(const m of ly.ms){const pa=m.geometry.attributes.position, a=pa.array, b=m.userData.base;
     for(let q=0;q<a.length;q+=3){const x=b[q], z=b[q+2]; let y=0;
      if(pl>0.02&&k<=st.jd) for(const r of zn.rads){const d=Math.max(0,Math.hypot(x-r.x,z-r.z)-r.L/2); y+=dz*0.7*pl*Math.exp(-((d/0.5)**2));}
      if(jet>0.02&&yk<=yu&&yk>=yt-dz) for(const u of zn.sps){const fr=(yu-yk)/Math.max(0.1,yu-yt), px=u.x+u.dx*(0.3+fr*2.6), pz=u.z+u.dz*(0.3+fr*2.6), d=u.t==='cassette'?Math.abs(Math.hypot(x-u.x,z-u.z)-(0.3+fr*2.2)):Math.hypot(x-px,z-pz);
       y-=dz*0.8*jet*Math.exp(-((d/0.7)**2)); y+=0.03*jet*Math.sin(4*d-5*time+k);}
      if(k<3) for(const w of wo){const d=Math.hypot(x-w.x,z-w.z); y-=dz*0.6*Math.min(1,S.win[G.wins.indexOf(w)]/0.25)*Math.exp(-d/1.4)*(1-k/3);}
      a[q+1]=Math.max(-dz*0.9,Math.min(dz*0.9,y));}
     pa.needsUpdate=true;}});
   // rótulo
   const show=S.showL&&(zn.fl==='pa'?upOn&&tab!=='pb':tab!=='pa'), hl=Math.min(zn.h,2.8);
   if(!show){Lz.lab.style.display='none';} else {v3.set(zn.lab[0],zn.y0+hl+0.25,zn.lab[1]); lay.localToWorld(v3); v3.project(camera); const cv=renderer.domElement;
    const px=(v3.x+1)/2*cv.clientWidth; if(v3.z>1||Math.abs(v3.y)>1.1||px<0||px>cv.clientWidth-$('clim').offsetWidth-10||(!$('panel').classList.contains('min')&&px<$('panel').offsetLeft+$('panel').offsetWidth+40&&(1-v3.y)/2*cv.clientHeight>$('panel').offsetTop)) Lz.lab.style.display='none'; else {Lz.lab.style.display=''; Lz.lab.style.left=((v3.x+1)/2*cv.clientWidth)+'px'; Lz.lab.style.top=((1-v3.y)/2*cv.clientHeight)+'px';
     Lz.lab.style.outline=zi===S.sel?'2px solid #b5561f':'none'; Lz.lab.innerHTML=`<b>${zn.n}</b> ${st.t11.toFixed(1).replace('.',',')}° <span style="color:#5f6670">· suelo ${st.t01.toFixed(1).replace('.',',')}°</span>`;}}});
  // partículas
  if(PTS){PTS.visible=!!S.showP; if(S.showP){const pa=PTS.geometry.attributes.position.array, ca=PTS.geometry.attributes.color.array, dt=S.dt||0.016;
   const Tat=(zi,y)=>{const Lz=LZ[zi], k=Math.max(0,Math.min(Lz.N-1,Math.floor((y-Lz.zn.y0)/Lz.dz))); return S.z[zi].T[k];};
   const hide=i=>{pa[i*3+1]=-999;};
   PP.forEach((p,i)=>{let pts=null, sp=0, zc=null, dT=0;
    if(p.k===0){const zn=G.zones[p.zi], st=S.z[p.zi], r=zn.rads[p.ri]; if(st.Qr<30) return hide(i); const tx=r.nz, tz=-r.nx, o=p.j*r.L/2, bx=r.x+tx*o, bz=r.z+tz*o, yd=zn.y0+(st.jd+0.5)*(zn.h/LZ[p.zi].N), y0=zn.y0;
     pts=[[bx,y0+0.25,bz],[bx,yd,bz],[bx+r.nx*2.0,yd,bz+r.nz*2.0],[bx+r.nx*2.3,Math.max(y0+0.4,yd-0.8),bz+r.nz*2.3],[bx+r.nx*2.3,y0+0.2,bz+r.nz*2.3],[bx+r.nx*0.4,y0+0.12,bz+r.nz*0.4],[bx,y0+0.25,bz]]; sp=0.25+0.6*Math.sqrt(st.mp/0.08); zc=p.zi; dT=p.s<0.3?3:0;}
    else if(p.k===1){const zn=G.zones[p.zi], st=S.z[p.zi], u=zn.sps[p.ui]; if(!st.fan) return hide(i); let dx=u.dx, dz=u.dz; if(u.t==='cassette'){dx=Math.cos(p.ang); dz=Math.sin(p.ang);} const ox=-dz*p.j*0.35, oz=dx*p.j*0.35, yt=zn.y0+(st.kt+0.5)*(zn.h/LZ[p.zi].N), U=[u.x+ox,u.y-0.1,u.z+oz], top=zn.y0+Math.min(zn.h,2.8);
     pts=[U,[U[0]+dx*0.9,(U[1]+yt)/2+0.15,U[2]+dz*0.9],[U[0]+dx*2.6,yt,U[2]+dz*2.6],[U[0]+dx*3.3,yt+0.1,U[2]+dz*3.3],[U[0]+dx*3.1,zn.y0+(top-zn.y0)*0.6,U[2]+dz*3.1],[U[0]+dx*1.3,U[1]-0.2,U[2]+dz*1.3],U]; sp=0.3+1.6*st.ms/0.4; zc=p.zi; dT=p.s<0.4?(st.Qs>0?3:-3):0;}
    else if(p.k===2){const w=G.wins[p.wi], m=S.win[p.wi]; if(!(Math.abs(m)>0)) return hide(i); const zn=G.zones[w.zi], fy=w.y0>=FL1-0.2?FL1:zn.y0, tx=w.nz, tz=-w.nx, o=p.j*w.W/2, X=w.x+tx*o, Z=w.z+tz*o;
     pts=m>0?[[X,w.y1-0.2,Z],[X+w.nx*0.3,fy+0.15,Z+w.nz*0.3],[X+w.nx*3.2,fy+0.1,Z+w.nz*3.2]]:[[X,w.y0+0.2,Z],[X+w.nx*0.3,w.y1+0.1,Z+w.nz*0.3],[X+w.nx*3.2,Math.min(zn.y0+zn.h-0.15,w.y1+0.4),Z+w.nz*3.2]]; sp=0.3+1.2*Math.abs(m)/0.3; zc=w.zi; dT=m>0?-2:2;}
    else {const c=G.conns[p.ci], m=S.con[p.ci]; if(!(Math.abs(m)>0.004)) return hide(i); const H=c.y1-c.y0, tx=c.nz, tz=-c.nx, o=p.j*c.W/2, X=c.x+tx*o, Z=c.z+tz*o, s=m>0?1:-1;   // m>0: a es la zona caliente
     const lowTo=s>0?c.a:c.b, hiTo=s>0?c.b:c.a, dl=s>0?-1:1, dh=-dl, zl=G.zones[lowTo], zh=G.zones[hiTo];
     if(!p.hi) pts=[[X-c.nx*dl*1.0,c.y0+H*0.2,Z-c.nz*dl*1.0],[X,c.y0+H*0.18,Z],[X+c.nx*dl*1.0,Math.max(zl.y0+0.1,c.y0+0.1),Z+c.nz*dl*1.0],[X+c.nx*dl*2.0,zl.y0+0.1,Z+c.nz*dl*2.0]];
     else pts=[[X-c.nx*dh*1.0,c.y0+H*0.8,Z-c.nz*dh*1.0],[X,c.y0+H*0.82,Z],[X+c.nx*dh*1.6,Math.min(zh.y0+zh.h-0.15,c.y0+H*0.85),Z+c.nz*dh*1.6]];
     sp=0.2+1.0*Math.abs(m)/0.3; zc=p.hi?(s>0?c.a:c.b):(s>0?c.b:c.a);}
    let L=along(pts,0)[3]; p.s=(p.s+sp*dt/Math.max(0.5,L))%1; const q=along(pts,p.s); pa[i*3]=q[0]+p.j2*0.04; pa[i*3+1]=q[1]; pa[i*3+2]=q[2]+p.j2*0.04;
    if(q[1]>cut||(!upOn&&q[1]>FL1-0.3)||q[1]<minY) return hide(i);
    const col=trgb(Tat(zc,q[1])+dT-off); ca[i*3]=Math.pow(col[0]/255,2.2)*0.85; ca[i*3+1]=Math.pow(col[1]/255,2.2)*0.85; ca[i*3+2]=Math.pow(col[2]/255,2.2)*0.85;});
   PTS.geometry.attributes.position.needsUpdate=true; PTS.geometry.attributes.color.needsUpdate=true;}}
  poke();}
 return {geo,build,show,frame,ui:()=>({psn:+$('psn').value||0,tl:+$('tl').value||0}),ok:true};
})();
// Clima interior: módulo aparte que solo se carga al abrir la pestaña
{const cb=document.getElementById('climBtn'),ca=document.getElementById('clim'),fr=ca&&ca.querySelector('iframe');
 if(cb&&ca&&fr){const setC=o=>{ca.hidden=!o;cb.setAttribute('aria-expanded',String(o));try{window.RC24CLIMA.show(o);}catch(e){}if(o)climaSrc(fr);};
  cb.addEventListener('click',()=>{const o=ca.hidden;if(o)document.querySelectorAll('header [aria-controls][aria-expanded="true"]').forEach(b=>{if(b!==cb)b.click();});setC(o);});
  document.querySelector('header').addEventListener('click',e=>{const b=e.target.closest('button[aria-controls]');if(b&&b!==cb&&!ca.hidden&&b.getAttribute('aria-expanded')==='true')setC(false);});
  window.addEventListener('message',e=>{if(e.data&&e.data.rc24clima==='close')setC(false);});}}

