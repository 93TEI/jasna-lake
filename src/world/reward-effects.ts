import * as T from 'three';
import type {Reward} from '../core/rewards';
/** Each discovery has a distinct trail silhouette; effects stay behind the readable model. */
export function rewardEffects(r:Reward){
 const group=new T.Group();if(r.tier!=='very-rare')return group;
 const ribbon=(points:T.Vector3[],width:number,phase:number)=>{const curve=new T.CatmullRomCurve3(points);const vertices:number[]=[],colors:number[]=[],indices:number[]=[];for(let i=0;i<=100;i++){const u=i/100,p=curve.getPoint(u),tangent=curve.getTangent(u),normal=new T.Vector3(-tangent.y,tangent.x,.15).normalize();const color=new T.Color(r.color).lerp(new T.Color('#caafff'),(.5+.5*Math.sin(u*6+phase))*.45);for(const side of [-1,1]){const v=p.clone().addScaledVector(normal,side*width*Math.sin(u*Math.PI));vertices.push(...v.toArray());colors.push(color.r,color.g,color.b);}if(i<100){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();group.add(new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide})));};
 const style=r.shape;
 for(let band=0;band<(style==='phoenix'?4:2);band++){const points:T.Vector3[]=[];for(let i=0;i<=32;i++){const u=i/32,a=u*Math.PI*2+band*Math.PI;let x=Math.cos(a)*.72,y=Math.sin(a)*.56,z=-.23;
 if(style==='whale'){x=(u-.5)*1.7;y=Math.sin(u*7+band)*.2-.3;z=-.2;}
 if(style==='butterfly'){x=Math.sin(a)*(.5+.22*Math.cos(a*2));y=Math.cos(a)*.7;}
 if(style==='phoenix'){x=(band-1.5)*.2+Math.sin(u*9+band)*.08;y=u*1.5-.65;}
 if(style==='flower'){const rad=.65+Math.cos(a*5)*.12;x=Math.cos(a)*rad;y=Math.sin(a)*rad;}
 if(style==='crown'){y=-.25+u*.85;x=Math.sin(a)*.55;z=Math.cos(a)*.55;}
 if(style==='crystal'){x=Math.cos(a)*.6;y=Math.sin(a)*.6;z=band*.2-.2;}
 if(style==='hourglass'){x=Math.sin(a)*(.12+Math.abs(u-.5));y=u*1.4-.7;z=Math.cos(a)*.3;}
 if(style==='egg'){x=Math.sin(a)*.47;y=u*1.2-.6;z=Math.cos(a)*.47;}
 if(style==='harp'){x=(u-.5)*1.5;y=Math.sin(u*9+band)*.12+band*.35-.3;}
 if(style==='planet'){x=Math.cos(a)*.83;y=Math.sin(a)*.27;z=Math.sin(a)*.5;}
 points.push(new T.Vector3(x,y,z));}ribbon(points,style==='butterfly'?.05:.025,band);}
 const positions:number[]=[];for(let i=0;i<240;i++){const a=i*2.39996,rad=.5+(i%19)/42;let x=Math.cos(a)*rad,y=Math.sin(i*1.73)*.7,z=Math.sin(a)*rad;if(style==='phoenix'){x*=.65;y=i/240*1.5-.5;}if(style==='planet'){y*=.3;}positions.push(x,y,z);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));const material=new T.ShaderMaterial({uniforms:{t:{value:0},tint:{value:new T.Color(r.color)},rise:{value:style==='phoenix'?1:0}},transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexShader:`uniform float t;uniform float rise;varying float sparkle;void main(){vec3 p=position;p.y+=sin(t+position.x*9.)*.06;if(rise>.5)p.y=mod(p.y+t*.2+1.,1.6)-.6;sparkle=.25+.75*pow(.5+.5*sin(t*2.+position.z*19.),2.);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(50./max(.5,-mv.z),2.,18.);}`,fragmentShader:`uniform vec3 tint;varying float sparkle;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float glow=exp(-d*d*40.);float rays=exp(-abs(p.x*p.y)*220.)*pow(max(0.,1.-d*2.),3.);gl_FragColor=vec4(mix(tint,vec3(1.),glow*.5),(glow*.5+rays*.4)*sparkle);}`});group.add(new T.Points(g,material));group.userData.animate=(t:number)=>{material.uniforms.t.value=t;group.rotation.y=Math.sin(t*.2)*.1;};return group;
}
