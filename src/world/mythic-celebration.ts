import * as T from 'three';

/** One pooled, world-space celebration. Catch events trigger it; UI refreshes do not. */
export class MythicCelebration {
  readonly group=new T.Group();
  readonly duration=12000;
  private started=-Infinity;
  private beam:T.Mesh<T.CylinderGeometry,T.ShaderMaterial>;
  private rings:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>[]=[];
  private stars:T.Points<T.BufferGeometry,T.ShaderMaterial>;
  constructor(scene:T.Scene){
    this.group.visible=false;scene.add(this.group);
    const beamMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
      uniforms:{strength:{value:0},tint:{value:new T.Color()},time:{value:0}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 vUv;uniform vec3 tint;uniform float strength;uniform float time;void main(){float rays=.4+.6*pow(.5+.5*sin(vUv.x*75.+time*.8),5.);float edge=pow(sin(vUv.y*3.14159),.5);gl_FragColor=vec4(mix(tint,vec3(1.),.35),strength*edge*rays*.42);}' });
    this.beam=new T.Mesh(new T.CylinderGeometry(3,9,180,64,1,true),beamMaterial);this.beam.position.y=90;this.group.add(this.beam);
    for(let i=0;i<3;i++){const ring=new T.Mesh(new T.RingGeometry(.965,1,160),new T.MeshBasicMaterial({transparent:true,opacity:0,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));ring.rotation.x=-Math.PI/2;ring.position.y=1+i*.25;this.rings.push(ring);this.group.add(ring);}
    const directions:number[]=[],seeds:number[]=[];
    for(let i=0;i<1200;i++){const a=i*2.399963,y=.15+(i%101)/101*.85,rad=Math.sqrt(1-y*y);directions.push(Math.cos(a)*rad,y,Math.sin(a)*rad);seeds.push((i%97)/97);}
    const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(directions,3));geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,1));
    const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time:{value:0},tint:{value:new T.Color()}},
      vertexShader:`attribute float seed;uniform float time;varying float alpha;varying float hue;void main(){float age=max(0.,time-seed*2.);float fade=1.-smoothstep(6.,11.,age);vec3 p=position*(1.-exp(-age*.55))*(35.+seed*55.);p.y+=20.-age*age*.32;alpha=fade*smoothstep(0.,.3,age);hue=seed;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp((650.+seed*450.)/max(1.,-mv.z),2.,32.);}`,
      fragmentShader:`uniform vec3 tint;varying float alpha;varying float hue;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float halo=exp(-d*d*24.);float star=exp(-abs(p.x*p.y)*180.)*pow(max(0.,1.-2.*d),2.);gl_FragColor=vec4(mix(tint,mix(vec3(.55,.8,1.),vec3(1.,.8,.4),hue),.6),(halo*.45+star)*alpha);}`});
    this.stars=new T.Points(geometry,material);this.stars.frustumCulled=false;this.group.add(this.stars);
  }
  trigger(position:T.Vector3,color:string,now:number){this.group.position.copy(position);this.started=now;this.beam.material.uniforms.tint.value.set(color);this.stars.material.uniforms.tint.value.set(color);this.rings.forEach((r,i)=>r.material.color.set(i===1?'#fff1bb':color));this.update(now);}
  update(now:number){const t=(now-this.started)/1000;this.group.visible=t>=0&&t<this.duration/1000;if(!this.group.visible)return;this.beam.material.uniforms.time.value=t;this.beam.material.uniforms.strength.value=Math.min(1,t*3)*(1-T.MathUtils.smoothstep(t,8,12));this.beam.scale.y=.15+.85*Math.min(1,t/1.2);this.beam.position.y=90*this.beam.scale.y;this.stars.material.uniforms.time.value=t;
    this.rings.forEach((r,i)=>{const age=Math.max(0,t-i*.7);r.scale.setScalar(1+Math.min(1,age/5)*110);r.material.opacity=age>0?Math.max(0,1-age/7)*.75:0;});
  }
  dispose(){this.group.removeFromParent();this.group.traverse(o=>{if(o instanceof T.Mesh||o instanceof T.Points){o.geometry.dispose();o.material.dispose();}});}
}
