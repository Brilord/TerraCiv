// Deterministic global coordinates, independent of load order.
export const CHUNK=32, REGION=192;
const smooth=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function createWorld(config){
let seed=2166136261;for(const c of config.seed)seed=Math.imul(seed^c.charCodeAt(0),16777619);
const rand=(x,z,s=0)=>{let h=seed^Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296};
const noise=(x,z,scale,s)=>{let a=Math.floor(x/scale),b=Math.floor(z/scale),u=smooth(x/scale-a),v=smooth(z/scale-b);return mix(mix(rand(a,b,s),rand(a+1,b,s),u),mix(rand(a,b+1,s),rand(a+1,b+1,s),u),v)};
const city=(i,j)=>({i,j,x:i*REGION+96+Math.round((rand(i,j,1)-.5)*54),z:j*REGION+96+Math.round((rand(i,j,2)-.5)*54),radius:22+rand(i,j,3)*18,name:'City '+i+':'+j});
const segment=(x,z,a,b)=>{let dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-a.x-dx*t,z-a.z-dz*t)};
function sample(x,z){let i=Math.floor(x/REGION),j=Math.floor(z/REGION),nearest=null,d=Infinity,highway=Infinity;
for(let u=i-1;u<=i+1;u++)for(let v=j-1;v<=j+1;v++){const a=city(u,v),dist=Math.hypot(x-a.x,z-a.z);if(dist<d){d=dist;nearest=a}if(config.roads)highway=Math.min(highway,segment(x,z,a,city(u+1,v)),segment(x,z,a,city(u,v+1)))}
const weight=config.weights.reduce((a,b)=>a+b,0)||1,core=nearest.radius*clamp(Math.sqrt(config.weights[0]/weight/.22),.35,1.4),sub=core+13+config.weights[1]/weight*55,rural=sub+12+config.weights[2]/weight*45;
const edge=d+(noise(x,z,24,4)-.5)*config.blend*.22;
let k=edge<core?0:edge<sub?1:edge<rural?2:3;
const hamlet=rand(Math.floor(x/36),Math.floor(z/36),12)>.82&&Math.hypot(x%36-18,z%36-18)<8;if(k===3&&hamlet)k=2;
let h=Math.round(3+smooth(clamp((d-core)/65,0,1))*(noise(x,z,100,5)*16+noise(x,z,32,6)*6-4));h=Math.max(2,h);
let water=config.river&&Math.abs(noise(x,z,110,9)-.5)<.018&&k>=2;
let road=config.roads&&(highway<1.65||k<2&&(Math.abs(x-nearest.x)%12===0||Math.abs(z-nearest.z)%12===0)||k===2&&hamlet&&(x%12===0||z%12===0));
if(highway<2.3&&config.roads)h=3;else if(water)h=2;if(road&&water)h=3;
let field=k===2&&!hamlet&&noise(x,z,18,7)>.43;
let color=road?'#50545a':water?'#258ec0':k===0?'#9ba6a0':field?(Math.floor(x/3)%2?'#b7a247':'#929c43'):h>17?'#d5dce0':h>13?'#858b80':['#78a54a','#82ad50','#719b42'][Math.floor(rand(x,z,8)*3)];
return {x,z,k,h,road,water,field,hamlet,d,core,color,nearest,highway};}
function chunk(cx,cz){const blocks=[],lamps=[],counts=[0,0,0,0],stations=[],factories=[],windows=[];let roads=0;const put=(...v)=>blocks.push(v),glow=(...v)=>lamps.push(v);const pane=(x,y,z,w,h,d,lit)=>{windows.push([x,y,z,w,h,d,'#58798e']);if(lit)glow(x,y,z,w,h,d,'#ffda98')};const mod=(x,n)=>((x%n)+n)%n;
for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++){const a=sample(x,z),{h,k,road,water}=a;counts[k]++;roads+=+road;put(x,h-.8,z,1,1.8,1,a.color);
if(road){if(a.highway<.55&&(x+z)%4===0)put(x,h+.14,z,.45,.04,.45,'#f2deb0');if((x+z)%12===0&&a.highway>1.0){put(x,h+1.1,z,.13,2,.13,'#60676c');glow(x,h+2.2,z,.32,.25,.32,'#ffdc91')}continue}
if(water||!config.enabled[k])continue;
const density=config.density/100,rr=rand(x,z,20);
if(config.power&&k>=2&&mod(x,48)===16&&mod(z,48)===16&&rr<.7){let type=Math.floor(rand(x,z,22)*3);stations.push({x,z,type});if(type===0){put(x,h+1.5,z,3,3,3,'#858b90');put(x+1,h+4,z+1,.8,5,.8,'#b1b5b5');glow(x+1,h+6.7,z+1,.3,.3,.3,'#ff4545')}else if(type===1){for(let u=-1;u<=1;u++)put(x+u,h+.7,z,.85,.2,3,'#284c85')}else{put(x,h+3,z,.4,6,.4,'#dce4e4');put(x,h+6,z,4,.25,.25,'#f1f4ed');put(x,h+6,z,.25,4,.25,'#f1f4ed');glow(x,h+8.1,z,.25,.25,.25,'#ff4545')}continue}
const industrial=k>=1&&k<=2&&a.highway>2.8&&a.highway<16&&noise(x,z,28,32)>.38;
if(config.factories!==false&&industrial&&mod(x,8)===4&&mod(z,8)===4&&rr<(config.factoryDensity??65)/100){
 let ok=true;for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++){const b=sample(x+u,z+v);if(b.road||b.water||Math.abs(b.h-h)>1)ok=false}
 if(ok){let H=3+Math.floor(rand(x,z,31)*3),type=Math.floor(rand(x,z,33)*3);factories.push({x,z,type});put(x,h+.12,z,5.8,.25,5.8,'#787d7d');put(x,h+H/2+.24,z,4.8,H,4.8,type===1?'#b1b1a5':'#777f85');put(x,h+H+.4,z,5,.28,5,'#454f58');put(x,h+1.1,z+2.43,1.5,1.9,.06,'#45494b');for(let q of [-1.6,0,1.6]){pane(x+q,h+H-.65,z+2.46,.85,.5,.05,true);pane(x-2.46,h+H-.65,z+q,.05,.5,.85,true);pane(x+2.46,h+H-.65,z+q,.05,.5,.85,true);pane(x+q,h+H-.65,z-2.46,.85,.5,.05,true)}if(type===0){for(let q of [-1,1]){put(x+q*1.2,h+H+2,z-1,.65,4,.65,'#a6aaab');glow(x+q*1.2,h+H+4.15,z-1,.25,.25,.25,'#ff4545')}}else if(type===1){put(x-1,h+H+.8,z,1.4,.9,1.4,'#687780');put(x+1,h+H+.8,z,1.4,.9,1.4,'#687780')}else{for(let q of [-1,1])put(x+q*1.3,h+H+1,z,1.5,1.6,1.5,'#bfc2bd')}continue}}
if(x%4===0&&z%4===0&&rr<density&&(k<2||k===2&&a.hamlet)){if(config.factories!==false&&industrial&&noise(x,z,28,32)>.46)continue;let clear=true;for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]]){let b=sample(x+u,z+v);if(b.road||b.water)clear=false}if(!clear)continue;
if(k===0){let center=1-clamp(a.d/a.core,0,1),p=rand(x,z,24),tall=(config.tallFrequency??35)/100;let H=3+Math.floor(rand(x,z,26)*5);if(center>.3&&p<.34*tall)H=9+Math.floor(rand(x,z,27)*6);if(center>.55&&p<.10*tall)H=17+Math.floor(rand(x,z,28)*10);put(x,h+H/2+.15,z,2.8,H,2.8,['#71889d','#a8b0b5','#566e83','#b4a594'][Math.floor(rand(x,z,25)*4)]);put(x,h+H+.25,z,2.9,.25,2.9,'#67747c');for(let y=1.3;y<H-.3;y+=1.9)for(let q of [-1,0,1]){if(rand(x+q,z,Math.floor(y*10))>(1-(config.windowDensity??85)/100)){let lit=rand(x+q,z,Math.floor(y*10)+300)<.7;pane(x+q*.8,h+y,z+1.43,.48,.62,.05,lit);pane(x+1.43,h+y,z+q*.8,.05,.62,.48,lit);pane(x-1.43,h+y,z+q*.8,.05,.62,.48,lit);pane(x+q*.8,h+y,z-1.43,.48,.62,.05,lit)}}}
else{put(x,h+1.1,z,2.4,2,2.4,'#d9c5a0');for(let y=0;y<3;y++)put(x,h+2.3+y*.4,z,2.8-y*.8,.4,2.8,'#9c6148');for(let q of [-.65,.65]){pane(x+q,h+1.4,z+1.23,.45,.5,.05,true);pane(x+1.23,h+1.4,z+q,.05,.5,.45,rand(x,z,40)>.3);pane(x+q,h+1.4,z-1.23,.45,.5,.05,true)}}continue}
if(config.trees&&x%3===0&&z%3===0&&(k===3&&rr<.55||k===1&&rr<.12||k===2&&!a.field&&rr<.15)){put(x,h+1,z,.35,2,.35,'#765131');put(x,h+2.2,z,1.6,1.4,1.6,'#316b35');put(x,h+3,z,.9,.8,.9,'#44833c')}
}return {cx,cz,blocks,windows,lamps,counts,roads,stations,factories};}
return {config,city,sample,chunk};}
