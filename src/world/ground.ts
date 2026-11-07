import * as T from 'three';
import { roadMask,streamMask } from './roads';
import { shoreMaterialAt } from './shore-zones';
import { assetTexture } from './environment';

/** Continuous material blending avoids the triangular cutouts of a second ground mesh. */
export function shoreGround() {
  const size=512,bytes=new Uint8Array(size*size*4);
  for(let z=0;z<size;z++)for(let x=0;x<size;x++){
    const gravel=shoreMaterialAt(-300+x/(size-1)*600,-350+z/(size-1)*630)==='gravel';
    const i=(z*size+x)*4;bytes[i]=gravel?255:0;bytes[i+3]=255;
  }
  const mask=new T.DataTexture(bytes,size,size);mask.needsUpdate=true;mask.minFilter=mask.magFilter=T.LinearFilter;
  const roads=roadMask(),streams=streamMask();
  const material=new T.MeshStandardMaterial({map:assetTexture('gravel-diff.jpg',.23),normalMap:assetTexture('gravel-normal.jpg',.23,false),normalScale:new T.Vector2(.3,.3),roughness:1});
  material.onBeforeCompile=shader=>{
    shader.uniforms.streamMask={value:streams};shader.uniforms.roadMask={value:roads};shader.uniforms.shoreMask={value:mask};shader.uniforms.grassMap={value:assetTexture('grass-diff.jpg',1)};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 groundPoint;').replace('#include <begin_vertex>','#include <begin_vertex>\ngroundPoint=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 groundPoint;uniform sampler2D streamMask;uniform sampler2D roadMask;uniform sampler2D shoreMask;uniform sampler2D grassMap;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      float macro=.5+.5*sin(groundPoint.x*.031+sin(groundPoint.z*.019));vec3 gravel=mix(texture2D(map,groundPoint.xz*.23).rgb,texture2D(map,groundPoint.zx*.137+vec2(.37,.61)).rgb,.3+macro*.25);
      float gray=dot(gravel,vec3(.299,.587,.114));gravel=mix(gravel,vec3(gray*1.06,gray*1.08,gray*1.02),.85);
      vec3 lawn=mix(texture2D(grassMap,groundPoint.xz*.095).rgb,texture2D(grassMap,groundPoint.zx*.061+vec2(.23,.71)).rgb,.45);lawn=mix(lawn,vec3(dot(lawn,vec3(.3,.59,.11)))*vec3(.75,1.,.62),.25);
      float gravelArea=texture2D(shoreMask,(groundPoint.xz-vec2(-300.,-350.))/vec2(600.,630.)).r;
      float streamArea=texture2D(streamMask,(groundPoint.xz-vec2(-300.,-350.))/vec2(600.,630.)).a;
      vec3 baseGround=mix(mix(lawn*vec3(.70,.86,.70),gravel,gravelArea),vec3(.205,.485,.423),streamArea);
      vec4 route=texture2D(roadMask,(groundPoint.xz-vec2(-300.,-350.))/vec2(600.,630.));
      float paint=min(route.r,min(route.g,route.b));vec3 weights=max(route.rgb-vec3(paint),vec3(0.));
      vec3 asphalt=vec3(.055,.065,.068)*(0.88+gray*.35);
      vec3 pathColor=gravel*vec3(.95,.91,.8);vec3 edging=vec3(.28,.30,.29)*(0.9+gray*.2);
      vec3 roadColor=asphalt*weights.r+pathColor*weights.g+edging*weights.b+vec3(.73,.72,.65)*paint;
      roadColor/=max(.001,dot(weights,vec3(1.))+paint);
      diffuseColor.rgb*=mix(baseGround,roadColor,route.a);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,streamArea*(1.-route.a));');
  };
  return material;
}
