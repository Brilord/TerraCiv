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
function chunk(cx,cz){const blocks=[],lamps=[],counts=[0,0,0,0],stations=[];let roads=0;const put=(...v)=>blocks.push(v),glow=(...v)=>lamps.push(v);
for(let x=cx*CHUNK;x<(cx+1)*CHUNK;x++)for(let z=cz*CHUNK;z<(cz+1)*CHUNK;z++){const a=sample(x,z),{h,k,road,water}=a;counts[k]++;roads+=+road;put(x,h-.8,z,1,1.8,1,a.color);
if(road){if(a.highway<.55&&(x+z)%4===0)put(x,h+.14,z,.45,.04,.45,'#f2deb0');if((x+z)%12===0&&a.highway>1.0){put(x,h+1.1,z,.13,2,.13,'#60676c');glow(x,h+2.2,z,.32,.25,.32,'#ffdc91')}continue}
if(water||!config.enabled[k])continue;
const density=config.density/100,rr=rand(x,z,20);
if(config.power&&k>=2&&x%48===16&&z%48===16&&rr<.7){let type=Math.floor(rand(x,z,22)*3);stations.push({x,z,type});if(type===0){put(x,h+1.5,z,3,3,3,'#858b90');put(x+1,h+4,z+1,.8,5,.8,'#b1b5b5');glow(x+1,h+6.7,z+1,.3,.3,.3,'#ff4545')}else if(type===1){for(let u=-1;u<=1;u++)put(x+u,h+.7,z,.85,.2,3,'#284c85')}else{put(x,h+3,z,.4,6,.4,'#dce4e4');put(x,h+6,z,4,.25,.25,'#f1f4ed');put(x,h+6,z,.25,4,.25,'#f1f4ed');glow(x,h+8.1,z,.25,.25,.25,'#ff4545')}continue}
if(x%4===0&&z%4===0&&rr<density&&(k<2||k===2&&a.hamlet)){let clear=true;for(const [u,v] of [[-1,0],[1,0],[0,-1],[0,1]]){let b=sample(x+u,z+v);if(b.road||b.water)clear=false}if(!clear)continue;
if(k===0){let H=5+Math.floor((1-clamp(a.d/a.core,0,1))*23+rand(x,z,24)*13);put(x,h+H/2+.15,z,2.8,H,2.8,['#71889d','#a8b0b5','#566e83'][Math.floor(rand(x,z,25)*3)]);for(let y=2;y<H;y+=3){for(let q of [-1,0,1]){if(rand(x+q,z,y)>.25){put(x+q*.8,h+y,z+1.42,.55,.55,.04,'#a0c9d9');glow(x+q*.8,h+y,z+1.45,.55,.55,.04,'#ffdb94');glow(x+1.45,h+y,z+q*.8,.04,.55,.55,'#ffe0a0');glow(x-1.45,h+y,z+q*.8,.04,.55,.55,'#e7efff');glow(x+q*.8,h+y,z-1.45,.55,.55,.04,'#ffdb94')}}}}else{put(x,h+1.1,z,2.4,2,2.4,'#d9c5a0');for(let y=0;y<3;y++)put(x,h+2.3+y*.4,z,2.8-y*.8,.4,2.8,'#9c6148');put(x-.65,h+1.4,z+1.23,.45,.5,.05,'#acc9d8');glow(x-.65,h+1.4,z+1.27,.45,.5,.05,'#ffd58c');}continue}
if(config.trees&&x%3===0&&z%3===0&&(k===3&&rr<.55||k===1&&rr<.12||k===2&&!a.field&&rr<.15)){put(x,h+1,z,.35,2,.35,'#765131');put(x,h+2.2,z,1.6,1.4,1.6,'#316b35');put(x,h+3,z,.9,.8,.9,'#44833c')}
}return {cx,cz,blocks,lamps,counts,roads,stations};}
return {config,city,sample,chunk};}
