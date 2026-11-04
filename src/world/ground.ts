import * as T from 'three';
import { roadMask } from './roads';
import { distanceToShore } from './geography';
import { assetTexture } from './environment';

/** Continuous material blending avoids the triangular cutouts of a second ground mesh. */
export function shoreGround() {
  const size=256,bytes=new Uint8Array(size*size*4);
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const d=distanceToShore(-300+x/255*600,-350+z/255*630);
    const i=(z*size+x)*4;bytes[i]=Math.min(255,Math.round(d*8));bytes[i+3]=255;
  }
  const mask=new T.DataTexture(bytes,size,size);mask.needsUpdate=true;mask.minFilter=mask.magFilter=T.LinearFilter;
  const roads=roadMask();
  const material=new T.MeshStandardMaterial({map:assetTexture('gravel-diff.jpg',.23),normalMap:assetTexture('gravel-normal.jpg',.23,false),normalScale:new T.Vector2(.3,.3),roughness:1});
  material.onBeforeCompile=shader=>{
    shader.uniforms.roadMask={value:roads};shader.uniforms.shoreMask={value:mask};shader.uniforms.grassMap={value:assetTexture('grass-diff.jpg',1)};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 groundPoint;').replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPoint=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 groundPoint;uniform sampler2D roadMask;uniform sampler2D shoreMask;uniform sampler2D grassMap;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 gravel=texture2D(map,groundPoint.xz*.23).rgb;
      float gray=dot(gravel,vec3(.299,.587,.114));gravel=mix(gravel,vec3(gray*1.06,gray*1.08,gray*1.02),.85);
      vec3 lawn=texture2D(grassMap,groundPoint.xz*.095).rgb;
      float shore=texture2D(shoreMask,(groundPoint.xz-vec2(-300.,-350.))/vec2(600.,630.)).r*31.875;
      float patchNoise=sin(groundPoint.x*.54+sin(groundPoint.z*.33))*sin(groundPoint.z*.63);
      vec3 baseGround=mix(gravel,lawn*vec3(.70,.86,.70),smoothstep(6.,12.,shore+patchNoise*1.8));
      vec4 route=texture2D(roadMask,(groundPoint.xz-vec2(-300.,-350.))/vec2(600.,630.));
      float paint=min(route.r,min(route.g,route.b));vec3 weights=max(route.rgb-vec3(paint),vec3(0.));
      vec3 asphalt=vec3(.055,.065,.068)*(0.88+gray*.35);
      vec3 pathColor=gravel*vec3(.95,.91,.8);vec3 edging=vec3(.28,.30,.29)*(0.9+gray*.2);
      vec3 roadColor=asphalt*weights.r+pathColor*weights.g+edging*weights.b+vec3(.73,.72,.65)*paint;
      roadColor/=max(.001,dot(weights,vec3(1.))+paint);
      diffuseColor.rgb*=mix(baseGround,roadColor,route.a);
    `);
  };
  return material;
}
