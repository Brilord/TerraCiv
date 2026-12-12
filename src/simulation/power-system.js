// Local illustrative electricity and economic statistics, independent of rendering.
export function calculatePower(chunks,time,weather,enabled){
 let supply=0,population=0,output=0;
 const solar=time==='night'?0:weather==='sunny'?1:.35;
 const wind=weather==='storm'?1:weather==='sunny'?.45:.75;
 for(const v of chunks){
 population+=Math.round(v.counts[0]*2.2+v.counts[1]*.8+v.counts[2]*.15);
 output+=v.factories*12;
 for(const st of v.stationTypes)supply+=[140,75*solar,65*wind,0][st.type]||0;
 }
 const demand=population*.035+output*.15;
 return {supply,population,output,demand,blackout:demand>supply&&enabled};
}
