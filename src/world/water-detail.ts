import * as T from 'three';
import { Water } from 'three/addons/objects/Water.js';
import { lakeBedHeight, waterHeight } from './geography';
import { assetTexture } from './environment';
/** Shore distance controls shallow-water scattering, fine caustics and clearer lake-bed detail. */
export function enhanceWater(water:Water){
 const size=512,bytes=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const wx=-80+x/(size-1)*160,wz=-80+y/(size-1)*220,d=waterHeight(wx,wz)!==undefined?Math.min(1,(waterHeight(wx,wz)!-lakeBedHeight(wx,wz)!)/2.32):0,i=(y*size+x)*4;bytes[i]=Math.round(d*255);bytes[i+1]=bytes[i];bytes[i+2]=bytes[i];bytes[i+3]=255;}
 const depth=new T.DataTexture(bytes,size,size);depth.needsUpdate=true;depth.minFilter=depth.magFilter=T.LinearFilter;
 water.material.uniforms.shoreDepth={value:depth};water.material.uniforms.bedMap={value:assetTexture('gravel-diff.jpg',1)};
 water.material.fragmentShader=water.material.fragmentShader.replace('uniform float alpha;','uniform float alpha;\nuniform sampler2D shoreDepth;uniform sampler2D bedMap;');
 water.material.fragmentShader=water.material.fragmentShader.replace(/vec3 outgoingLight = mix\(waterColor[\s\S]*?specularLight \* 0.14;/,`
 float depthFactor=texture2D(shoreDepth,(worldPosition.xz-vec2(-80.,-80.))/vec2(160.,220.)).r;
 vec3 bed=texture2D(bedMap,worldPosition.xz*.55+surfaceNormal.xz*.09).rgb;
 float gray=dot(bed,vec3(.299,.587,.114));
 vec3 clearWater=mix(vec3(.23,.48,.37)*(.65+gray*.8),vec3(.015,.21,.18),smoothstep(.05,1.,depthFactor));
 vec2 causticPoint=worldPosition.xz*3.2;float caustic=pow(max(0.,1.-abs(sin(causticPoint.x+sin(causticPoint.y+time*1.3))+sin(causticPoint.y*.85+time*.9))*.8),14.);
 clearWater+=vec3(.35,.45,.23)*caustic*pow(1.-depthFactor,2.)*.11;
 float mirrorAmount=clamp(reflectance*.72+.16,.19,.67);
 vec3 outgoingLight=mix(clearWater,reflectionSample,mirrorAmount)+specularLight*.16;
 `);
 const reflection=water.material.uniforms.mirrorSampler.value as T.Texture;
 reflection.minFilter=T.LinearFilter;reflection.magFilter=T.LinearFilter;
 water.material.uniforms.reflectionTexel={value:new T.Vector2(1/(innerWidth<760?512:1536),1/(innerWidth<760?512:1536))};
 water.material.fragmentShader=water.material.fragmentShader.replace('uniform float alpha;','uniform float alpha;uniform vec2 reflectionTexel;').replace('vec3 reflectionSample = vec3( texture2D( mirrorSampler, mirrorCoord.xy / mirrorCoord.w + distortion ) );',`vec2 reflectionUV=mirrorCoord.xy/mirrorCoord.w+distortion;vec3 reflectionSample=texture2D(mirrorSampler,reflectionUV).rgb*.4;reflectionSample+=(texture2D(mirrorSampler,reflectionUV+vec2(reflectionTexel.x,0.)).rgb+texture2D(mirrorSampler,reflectionUV-vec2(reflectionTexel.x,0.)).rgb+texture2D(mirrorSampler,reflectionUV+vec2(0.,reflectionTexel.y)).rgb+texture2D(mirrorSampler,reflectionUV-vec2(0.,reflectionTexel.y)).rgb)*.15;`);
 water.material.uniforms.distortionScale.value=.22;
 water.material.fragmentShader=water.material.fragmentShader.replace('vec3( 0.35, 1.0, 0.35 )','vec3( 0.48, 1.0, 0.48 )');
}
