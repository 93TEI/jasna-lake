import { Sky } from 'three/addons/objects/Sky.js';
/** Sparse, soft high cloud layers; the physical sky still supplies sun and atmospheric scattering. */
export function detailSky(sky:Sky){
  sky.material.fragmentShader=sky.material.fragmentShader.replace('void main() {',`
    float cloudHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float cloudNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cloudHash(i),cloudHash(i+vec2(1.,0.)),f.x),mix(cloudHash(i+vec2(0.,1.)),cloudHash(i+vec2(1.,1.)),f.x),f.y);}
    float cloudFbm(vec2 p){float n=0.;float w=.5;for(int i=0;i<5;i++){n+=cloudNoise(p)*w;p=p*2.03+12.71;w*=.5;}return n;}
    void main() {
  `).replace('gl_FragColor = vec4( retColor, 1.0 );',`
    vec3 skyTint=mix(retColor*vec3(.50,.73,1.05),vec3(.19,.42,.73),.23);
    vec2 cloudP=direction.xz/max(.09,direction.y)*1.5+vec2(7.,3.);
    float clouds=smoothstep(.55,.76,cloudFbm(cloudP))*smoothstep(.02,.16,direction.y);
    skyTint=mix(skyTint,vec3(1.55,1.52,1.45),clouds*.8);
    gl_FragColor = vec4(skyTint,1.);
  `);
}
