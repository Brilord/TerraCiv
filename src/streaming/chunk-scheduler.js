// Pure chunk selection; the rendering adapter owns worker and GPU lifecycle.
export function planChunks(cx,cz,radius,px,pz,active){
 const desired=new Set(),queue=[];
 for(let x=cx-radius;x<=cx+radius;x++)for(let z=cz-radius;z<=cz+radius;z++){
 const key=x+','+z;desired.add(key);
 if(!active.has(key))queue.push({key,x,z,d:(x-cx)**2+(z-cz)**2-.65*((x-cx)*px+(z-cz)*pz)});
 }
 queue.sort((a,b)=>a.d-b.d);
 return {desired,queue};
}
