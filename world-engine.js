// Deterministic global coordinates, independent of load order.
export const CHUNK=32, REGION=192;
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createWorld(config){
let seed=2166136261;for(const c of config.seed)seed=Math.imul(seed^c.charCodeAt(0),16777619);
const rand=(x,z,s=0)=>{let h=seed^Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
const noise=(x,z,scale,s)=>{let a=Math.floor(x/scale),b=Math.floor(z/scale),u=smooth(x/scale-a),v=smooth(z/scale-b);return mix(mix(rand(a,b,s),rand(a+1,b,s),u),mix(rand(a,b+1,s),rand(a+1,b+1,s),u),v)};
const city=(i,j)=>({i,j,x:i*REGION+96+Math.round((rand(i,j,1)-.5)*54),z:j*REGION+96+Math.round((rand(i,j,2)-.5)*54),radius:22+rand(i,j,3)*18,name:'City '+i+':'+j});
// Shared global corridor curves: both sides of every chunk use identical geometry.
const edges=new Map();
const baseHeight=(x,z)=>Math.max(2,3+noise(x,z,100,5)*16+noise(x,z,32,6)*6-4);
function edgePath(a,b,kind){const key=[a.i,a.j,b.i,b.j,kind].join(':');if(edges.has(key))return edges.get(key);let dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz),nx=-dz/L,nz=dx/L,pts=[];const phase=rand(a.i,b.j,kind==='rail'?71:70)*Math.PI*2;for(let n=0;n<=16;n++){let t=n/16,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t),amp=Math.sin(Math.PI*t),offset=Math.sin(t*6.28+phase)*12*amp+(kind==='rail'?7:0);let best=Infinity,chosen=offset;for(let q=-2;q<=2;q++){let o=offset+q*3*amp,h=baseHeight(x+nx*o,z+nz*o),cost=h+Math.abs(q)*.9;if(cost<best){best=cost;chosen=o}}pts.push({x:x+nx*chosen,z:z+nz*chosen})}if(edges.size>256)edges.delete(edges.keys().next().value);edges.set(key,pts);return pts}
function nearestPath(x,z,pts,best){for(let n=1;n<pts.length;n++){let a=pts[n-1],b=pts[n];if(x<Math.min(a.x,b.x)-best.d||x>Math.max(a.x,b.x)+best.d||z<Math.min(a.z,b.z)-best.d||z>Math.max(a.z,b.z)+best.d)continue;let dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l,0,1),px=a.x+t*dx,pz=a.z+t*dz,d=Math.hypot(x-px,z-pz);if(d<best.d){best={d,x:px,z:pz,angle:Math.atan2(dx,dz),signed:((x-px)*dz-(z-pz)*dx)/Math.sqrt(l)}}}return best}
const riverCenter=z=>REGION*.7+Math.sin(z/78+rand(0,0,80)*6.28)*27+Math.sin(z/29)*9;
const riverSpacing=REGION*2;
const riverDist=(x,z)=>{let c=riverCenter(z);return Math.abs(x-c-Math.round((x-c)/riverSpacing)*riverSpacing)};
function sample(x,z){let i=Math.floor(x/REGION),j=Math.floor(z/REGION),nearest=null,d=Infinity,roadPath={d:25},railPath={d:12};
for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){const a=city(u,v),dist=Math.hypot(x-a.x,z-a.z);if(dist<d){d=dist;nearest=a}if(config.roads){roadPath=nearestPath(x,z,edgePath(a,city(u+1,v),'road'),roadPath);roadPath=nearestPath(x,z,edgePath(a,city(u,v+1),'road'),roadPath)}if(config.rail!==false){railPath=nearestPath(x,z,edgePath(a,city(u+1,v),'rail'),railPath);railPath=nearestPath(x,z,edgePath(a,city(u,v+1),'rail'),railPath)}}
const highway=roadPath.d;const weight=config.weights.reduce((a,b)=>a+b,0)||1,core=nearest.radius*clamp(Math.sqrt(config.weights[0]/weight/.22),.35,1.4),sub=core+13+config.weights[1]/weight*55,rural=sub+12+config.weights[2]/weight*45;
const edge=d+(noise(x,z,24,4)-.5)*config.blend*.22;
let k=edge<core?0:edge<sub?1:edge<rural?2:3;
const hamlet=rand(Math.floor(x/36),Math.floor(z/36),12)>.82&&Math.hypot(((x%36)+36)%36-18,((z%36)+36)%36-18)<8;if(k===3&&hamlet)k=2;
// Valley carving blends into the surrounding terrain rather than flattening entire regions.
let natural=3+smooth(clamp((d-core)/65,0,1))*(baseHeight(x,z)-3),rd=riverDist(x,z),water=config.river&&rd<2.1;
let riverLevel=2.1;let h=config.river?mix(riverLevel,natural,smooth(clamp((rd-1.5)/10,0,1))):natural;h=Math.max(2,Math.round(h));
let road=config.roads&&(highway<1.65||k<2&&(Math.abs(x-nearest.x)%12===0||Math.abs(z-nearest.z)%12===0)||k===2&&hamlet&&(x%12===0||z%12===0));
let rail=config.rail!==false&&railPath.d<1.05;
let mx=x-nearest.x-5,mz=z-nearest.z-5;
let metro=config.metro!==false&&d<core+17&&(Math.abs(mx)<.8||Math.abs(mz)<.8);
if(road&&highway<2.3){let px=roadPath.x,pz=roadPath.z;let grade=3+smooth(clamp((d-core)/65,0,1))*(baseHeight(px,pz)-3);h=Math.max(h,Math.round(config.river?mix(3.1,grade,smooth(clamp(riverDist(px,pz)/12,0,1))):grade))}
if(rail){let px=railPath.x,pz=railPath.z;let grade=3+smooth(clamp((d-core)/65,0,1))*(baseHeight(px,pz)-3);h=Math.max(h,Math.round(config.river?mix(3.6,grade,smooth(clamp(riverDist(px,pz)/14,0,1))):grade))}
if(road&&water)h=Math.max(h,4);if(metro)h=Math.max(h,3);
const climate=noise(x,z,480,90),ocean=k===3&&noise(x,z,680,91)>.69,lake=k>=2&&noise(x,z,85,92)>.78;
if((ocean||lake)&&!road&&!rail&&!metro){water=true;h=2}
let field=k===2&&!hamlet&&noise(x,z,18,7)>.43;
let color=rail?'#77716a':road?'#50545a':water?'#258ec0':k===0?'#9ba6a0':field?(Math.floor(x/3)%2?'#b7a247':'#929c43'):climate<.23&&k===3?'#d9e5e8':climate>.76&&k===3?'#cbb17b':h>17?'#d5dce0':h>13?'#858b80':['#78a54a','#82ad50','#719b42'][Math.floor(rand(x,z,8)*3)];
return {x,z,k,h,road,water,field,hamlet,d,core,color,nearest,highway,rail,railAngle:railPath.angle||0,metro,riverLevel,climate,ocean,lake,roadAngle:roadPath.angle||0};}
function chunk(cx,cz){const blocks=[],lamps=[],counts=[0,0,0,0],stations=[],factories=[],windows=[],railways=[],terrain=[],landmarks=[],routes=[],smoke=[],turbines=[];let roads=0,railCells=0,metroCells=0;const put=(...v)=>blocks.push(v),track=(...v)=>railways.push(v),glow=(...v)=>lamps.push(v);const pane=(x,y,z,w,h,d,lit)=>{windows.push([x,y,z,w,h,d,'#58798e']);if(lit)glow(x,y,z,w,h,d,'#ffda98')};const mod=(x,n)=>((x%n)+n)%n;
for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++){const a=sample(x,z),{h,k,road,water}=a;counts[k]++;roads+=+road;terrain.push([x,(h-8)/2,z,1,h+8.2,1,a.color]);if((road||a.rail||a.metro)&&mod(x+z,5)===0)routes.push({x,z,y:h+.2+(a.metro&&!a.rail?2.7:0),kind:a.rail?'rail':a.metro?'metro':'road',angle:a.rail?a.railAngle:a.metro?(Math.abs(x-a.nearest.x-5)<.8?0:Math.PI/2):a.roadAngle});if(water&&(road||a.rail||a.metro)){put(x,a.riverLevel-.3,z,1,.7,1,'#258ec0');if(mod(x+z,4)===0)put(x,(h+a.riverLevel)/2-.4,z,.3,Math.max(.4,h-a.riverLevel),.3,'#979c99')}
if(a.rail){railCells++;let ang=a.railAngle,dx=Math.cos(ang)*.27,dz=-Math.sin(ang)*.27;track(x+dx,h+.16,z+dz,.065,.09,1.55,'#c3c7ca',ang);track(x-dx,h+.16,z-dz,.065,.09,1.55,'#c3c7ca',ang);track(x,h+.075,z,.88,.065,.16,'#53473d',ang)}
if(a.metro){metroCells++;let axis=Math.abs(x-a.nearest.x-5)<.8,ang=axis?0:Math.PI/2;let y=h+2.7;put(x,y-.22,z,1.15,.38,1.15,'#b5b9bd');if(mod(x+z,5)===0)put(x,h+1.1,z,.27,2.2,.27,'#a6a9a9');track(x+Math.cos(ang)*.25,y+.05,z-Math.sin(ang)*.25,.07,.08,1.15,'#707b83',ang);track(x-Math.cos(ang)*.25,y+.05,z+Math.sin(ang)*.25,.07,.08,1.15,'#707b83',ang);if(a.d<9&&mod(x+z,3)===0){put(x,y-.08,z,1.8,.18,1.8,'#c9cdce');glow(x,y+.45,z,.25,.25,.25,'#bdeaff')}}
if(a.rail||a.metro)continue;
if(road){if(a.highway<.55&&(x+z)%4===0)put(x,h+.14,z,.45,.04,.45,'#f2deb0');if((x+z)%12===0&&a.highway>1.0){put(x,h+1.1,z,.13,2,.13,'#60676c');glow(x,h+2.2,z,.32,.25,.32,'#ffdc91')}continue}
if(water||!config.enabled[k])continue;
if(config.power&&k>=2&&mod(x,24)===8&&mod(z,24)===8&&a.highway<12&&a.highway>4){put(x,h+2,z,.25,4,.25,'#767e85');put(x,h+3.7,z,2,.2,.2,'#767e85');put(x,h+3.1,z,1.2,.2,.2,'#767e85');glow(x,h+4.2,z,.2,.2,.2,'#e6b96a');}
if(k<=2&&mod(x,16)===8&&mod(z,16)===8&&rand(x,z,95)<.34){let safe=true;for(let u=-3;u<=3;u++)for(let v=-3;v<=3;v++){let b=sample(x+u,z+v);if(b.road||b.rail||b.metro||b.water||Math.abs(b.h-h)>1)safe=false}if(safe){let t=Math.floor(rand(x,z,96)*8),names=['Hospital','School','Mall','Park','Stadium','Rail station','Airport terminal','Port warehouse'];landmarks.push({x,z,type:names[t]});put(x,h+.1,z,6.8,.2,6.8,t===3||t===4?'#61944c':'#929a99');if(t===3){for(let q of [-2,2]){put(x+q,h+1,z,.3,2,.3,'#795a38');put(x+q,h+2.3,z,1.6,1.5,1.6,'#397c3d')}put(x,h+.3,z,2,.2,2,'#499bc4')}else if(t===4){for(let q of [-2.8,2.8]){put(x+q,h+.9,z,.7,1.6,6,'#b1b6ba');put(x,h+.9,z+q,6,1.6,.7,'#b1b6ba')}put(x,h+.25,z,4,.12,.12,'#e8e6ce')}else{let H=t===0?5:t===2?4:3;put(x,h+H/2+.2,z,5.5,H,5.5,['#e3e5df','#b79b80','#a4b2bb','#829d68','#a4a4a4','#a8b3b8','#c3c8ce','#87979e'][t]);put(x,h+H+.3,z,5.8,.3,5.8,'#65717b');for(let q of [-1.8,0,1.8])pane(x+q,h+1.5,z+2.8,.8,.65,.05,true);if(t===0){put(x,h+H+.5,z,2,.2,.5,'#da5555');put(x,h+H+.5,z,.5,.2,2,'#da5555')}}continue}}

const density=config.density/100,rr=rand(x,z,20);
if(config.power&&k>=2&&mod(x,48)===16&&mod(z,48)===16&&rr<.7){let type=Math.floor(rand(x,z,22)*4);stations.push({x,z,type});if(type===0){put(x,h+1.5,z,3,3,3,'#858b90');put(x+1,h+4,z+1,.8,5,.8,'#b1b5b5');glow(x+1,h+6.7,z+1,.3,.3,.3,'#ff4545')}else if(type===1){for(let u=-1;u<=1;u++)put(x+u,h+.7,z,.85,.2,3,'#284c85')}else if(type===2){put(x,h+3,z,.4,6,.4,'#dce4e4');turbines.push({x,y:h+6,z});glow(x,h+8.1,z,.25,.25,.25,'#ff4545')}else{put(x,h+1,z,3,2,3,'#777f88');for(let q of [-1,1])put(x+q,h+2.5,z,.3,1,.3,'#bfb194')}continue}
const industrial=k>=1&&k<=2&&a.highway>2.8&&a.highway<16&&noise(x,z,28,32)>.38;
if(config.factories!==false&&industrial&&mod(x,8)===4&&mod(z,8)===4&&rr<(config.factoryDensity??65)/100){
 let ok=true;for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){const b=sample(x+u,z+v);if(b.road||b.water||b.rail||b.metro||Math.abs(b.h-h)>1)ok=false}
 if(ok){let H=3+Math.floor(rand(x,z,31)*3),type=Math.floor(rand(x,z,33)*3);factories.push({x,z,type});put(x,h+.12,z,5.8,.25,5.8,'#787d7d');put(x,h+H/2+.24,z,4.8,H,4.8,type===1?'#b1b1a5':'#777f85');put(x,h+H+.4,z,5,.28,5,'#454f58');put(x,h+1.1,z+2.43,1.5,1.9,.06,'#45494b');for(let q of [-1.6,0,1.6]){pane(x+q,h+H-.65,z+2.46,.85,.5,.05,true);pane(x-2.46,h+H-.65,z+q,.05,.5,.85,true);pane(x+2.46,h+H-.65,z+q,.05,.5,.85,true);pane(x+q,h+H-.65,z-2.46,.85,.5,.05,true)}if(type===0){smoke.push({x,y:h+H+4.5,z:z-1});for(let q of [-1,1]){put(x+q*1.2,h+H+2,z-1,.65,4,.65,'#a6aaab');glow(x+q*1.2,h+H+4.15,z-1,.25,.25,.25,'#ff4545')}}else if(type===1){put(x-1,h+H+.8,z,1.4,.9,1.4,'#687780');put(x+1,h+H+.8,z,1.4,.9,1.4,'#687780')}else{for(let q of [-1,1])put(x+q*1.3,h+H+1,z,1.5,1.6,1.5,'#bfc2bd')}continue}}
if(x%4===0&&z%4===0&&rr<density&&(k<2||k===2&&a.hamlet)){if(config.factories!==false&&industrial&&noise(x,z,28,32)>.46)continue;let clear=true;for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]]){let b=sample(x+u,z+v);if(b.road||b.water||b.rail||b.metro)clear=false}if(!clear)continue;
if(k===0){let center=1-clamp(a.d/a.core,0,1),p=rand(x,z,24),tall=(config.tallFrequency??35)/100;let H=3+Math.floor(rand(x,z,26)*5);if(center>.3&&p<.34*tall)H=9+Math.floor(rand(x,z,27)*6);if(center>.55&&p<.10*tall)H=17+Math.floor(rand(x,z,28)*10);put(x,h+H/2+.15,z,2.8,H,2.8,['#71889d','#a8b0b5','#566e83','#b4a594'][Math.floor(rand(x,z,25)*4)]);put(x,h+H+.25,z,2.9,.25,2.9,'#67747c');for(let y=1.3;y<H-.3;y+=1.9)for(let q of [-1,0,1]){if(rand(x+q,z,Math.floor(y*10))>(1-(config.windowDensity??85)/100)){let lit=rand(x+q,z,Math.floor(y*10)+300)<.7;pane(x+q*.8,h+y,z+1.43,.48,.62,.05,lit);pane(x+1.43,h+y,z+q*.8,.05,.62,.48,lit);pane(x-1.43,h+y,z+q*.8,.05,.62,.48,lit);pane(x+q*.8,h+y,z-1.43,.48,.62,.05,lit)}}}
else{put(x,h+1.1,z,2.4,2,2.4,'#d9c5a0');for(let y=0;y<3;y++)put(x,h+2.3+y*.4,z,2.8-y*.8,.4,2.8,'#9c6148');for(let q of [-.65,.65]){pane(x+q,h+1.4,z+1.23,.45,.5,.05,true);pane(x+1.23,h+1.4,z+q,.05,.5,.45,rand(x,z,40)>.3);pane(x+q,h+1.4,z-1.23,.45,.5,.05,true)}}continue}
if(config.trees&&a.climate<.76&&x%3===0&&z%3===0&&(k===3&&rr<.55||k===1&&rr<.12||k===2&&!a.field&&rr<.15)){put(x,h+1,z,.35,2,.35,'#765131');put(x,h+2.2,z,1.6,1.4,1.6,'#316b35');put(x,h+3,z,.9,.8,.9,'#44833c')}
}return {cx,cz,blocks,terrain,landmarks,routes,smoke,turbines,windows,lamps,railways,railCells,metroCells,counts,roads,stations,factories};}
return {config,city,sample,chunk,edgePath};}
