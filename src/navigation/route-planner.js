// Deterministic city-grid journeys and a conflict-free alternating junction timetable.
export function planJourney(world,from,to,kind='rail'){
 if(kind==='rail'&&world.config.rail===false||kind==='road'&&!world.config.roads)return [];
 const legs=[];let i=from.i,j=from.j;
 if(Math.abs(i-to.i)+Math.abs(j-to.j)>40)throw Error('Route limit is 40 city links');
 while(i!==to.i||j!==to.j){let ni=i,nj=j;if(i!==to.i)ni+=Math.sign(to.i-i);else nj+=Math.sign(to.j-j);const axis=ni!==i?'E':'S',u=Math.min(i,ni),v=Math.min(j,nj),reverse=ni<i||nj<j;
 let line;if(kind==='rail')line=world.transitLine(u,v,axis);else{let a=world.city(u,v),b=world.city(u+(axis==='E'?1:0),v+(axis==='S'?1:0)),pts=world.edgePath(a,b,'road').map(p=>({...p,y:world.sample(Math.round(p.x),Math.round(p.z)).h+.35})),segments=[],length=0;for(let k=1;k<pts.length;k++){let a=pts[k-1],b=pts[k],l=Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);segments.push({a,b,l,start:length});length+=l}line={id:'road:'+u+':'+v+':'+axis,pts,segments,length,kind:'road'}}
 legs.push({line,reverse,from:world.city(i,j),to:world.city(ni,nj)});i=ni;j=nj;}return legs;
}
export function serviceAt(line,time){
 const metro=line.kind==='metro',speed=metro?6:line.axis==='E'?12:8,type=metro?'Metro':line.axis==='E'?'Express':'Freight';
 if(metro){let run=line.length/speed,period=run+8,phase=((time%period)+period)%period,quarter=period/4,k=Math.min(3,Math.floor(phase/quarter)),t=phase-k*quarter;return {dist:(k+Math.max(0,t-2)/(run/4))*line.length/4,dir:1,dwell:t<2,type,visible:true}}
 // Four global slots: horizontal eastbound, vertical southbound, horizontal westbound, vertical northbound.
 // Adjacent edges of the same axis alternate by parity to avoid sharing a station.
 const slot=60,period=slot*8,parity=((line.axis==='E'?line.i:line.j)%2+2)%2,base=(line.axis==='E'?0:2)+parity,phase=((time%period)+period)%period,idx=Math.floor(phase/slot),t=phase%slot,dir=idx===base?1:idx===base+4?-1:0;
 if(!dir)return {visible:false,type,dist:0,dir:1,dwell:false};
 const duration=line.length/speed,travel=Math.min(duration,slot-12),p=Math.max(0,Math.min(1,(t-5)/travel));return {visible:t<=travel+10,dist:dir===1?p*line.length:(1-p)*line.length,dir,dwell:t<5||t>travel+5,type};
}
export function routeLength(legs){return legs.reduce((s,l)=>s+l.line.length,0)}
