/** Shared contracts for incremental TypeScript migration. */
export interface Position {x:number; y:number; z:number}
export interface City {i:number; j:number; x:number; z:number; radius:number; name:string}
export interface Segment {a:Position; b:Position; l:number; start:number}
export interface TransitLine {id:string; i?:number; j?:number; axis?:'E'|'S'|'M'; kind:'rail'|'metro'|'road'; pts:Position[]; segments:Segment[]; length:number}
export interface JourneyLeg {line:TransitLine; reverse:boolean; from:City; to:City}
export interface WorldConfig {seed:string; size:number; density:number; blend:number; weights:number[]; enabled:boolean[]; roads:boolean; river:boolean; trees:boolean; power:boolean; rail:boolean; metro:boolean; factories:boolean; factoryDensity:number; tallFrequency:number; windowDensity:number}
export type WorldCommand={type:'fly';city:City}|{type:'ride';legs:JourneyLeg[];kind:'rail'|'road'}|{type:'stop'};
