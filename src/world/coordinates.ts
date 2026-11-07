/** Local equirectangular projection shared by data import, landmarks and elevations. */
export const WORLD_SCALE=.65;
export const ORIGIN={longitude:13.78365,latitude:46.4745};
export const WATER_DATUM=832;
export function geographicToWorld(longitude:number,latitude:number){return {x:(longitude-ORIGIN.longitude)*76600*WORLD_SCALE,z:(ORIGIN.latitude-latitude)*111200*WORLD_SCALE};}
export function worldToGeographic(x:number,z:number){return {longitude:ORIGIN.longitude+x/(76600*WORLD_SCALE),latitude:ORIGIN.latitude-z/(111200*WORLD_SCALE)};}
export const altitudeToWorld=(metres:number)=>(metres-WATER_DATUM)*WORLD_SCALE;
