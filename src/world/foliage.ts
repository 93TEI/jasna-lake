import * as T from 'three';
/** Original deterministic botanical impostors. Fine alpha silhouettes preserve leaf detail on mobile. */
export async function loadFirBranch(){
  const load=(src:string)=>new Promise<HTMLImageElement>((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src;});
  const [diff,alpha]=await Promise.all([load('/assets/fir-twig-diff.jpg'),load('/assets/fir-twig-alpha.png')]);
  const c=document.createElement('canvas');c.width=400;c.height=420;const ctx=c.getContext('2d')!;
  ctx.drawImage(diff,275,385,400,420,0,0,400,420);const color=ctx.getImageData(0,0,400,420);
  ctx.clearRect(0,0,400,420);ctx.drawImage(alpha,275,385,400,420,0,0,400,420);const mask=ctx.getImageData(0,0,400,420);
  for(let i=0;i<color.data.length;i+=4)color.data[i+3]=mask.data[i];ctx.putImageData(color,0,0);return c;
}
export function foliageTexture(type: number, branch?:HTMLCanvasElement) {
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=768;
  const c=canvas.getContext('2d')!;let seed=type?417:914;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  c.strokeStyle='#54483a';c.lineWidth=11;c.beginPath();c.moveTo(256,768);c.lineTo(259,90);c.stroke();
  if(type===0){
    if(branch){
      for(let level=0;level<27;level++){
        const y=680-level*23,w=(1-level/28)*210;
        for(const side of [-1,1])for(let layer=0;layer<3;layer++){
          c.save();c.translate(256+(rnd()-.5)*18,y);c.rotate(side*(.8+rnd()*.65));
          c.globalAlpha=.86+rnd()*.14;c.drawImage(branch,-w*.45,-w*1.24,w*.9,w*1.3);c.restore();
        }
      }
    }else{
    for(let level=0;level<30;level++){
      const y=660-level*19,width=210*(1-level/32);
      for(let side=-1;side<=1;side+=2){
        const x=256+side*width*(.7+rnd()*.3),endY=y+35+rnd()*25;
        c.strokeStyle='#5c4e37';c.lineWidth=3;c.beginPath();c.moveTo(256,y-20);c.quadraticCurveTo((256+x)/2,y+15,x,endY);c.stroke();
        for(let j=0;j<155;j++){
          const t=rnd(),bx=256+(x-256)*t,by=y-20+(endY-y+20)*t;
          const dx=(rnd()-.5)*width*.32,dy=(rnd()-.5)*38;
          const hue=112+rnd()*18,light=23+rnd()*19+(side===1?0:4);
          c.strokeStyle=`hsl(${hue} 25% ${light}%)`;c.lineWidth=1+rnd()*2;c.beginPath();c.moveTo(bx+dx,by+dy);c.lineTo(bx+dx+side*(3+rnd()*8),by+dy-6-rnd()*12);c.stroke();
        }
      }
    }
    }
  }else{
    for(let b=0;b<28;b++){
      const angle=rnd()*Math.PI*2,rad=70+rnd()*125,cx=256+Math.cos(angle)*rad,cy=260+Math.sin(angle)*rad*1.15;
      c.strokeStyle='#5f5842';c.lineWidth=2+rnd()*3;c.beginPath();c.moveTo(256,650);c.quadraticCurveTo(250,360,cx,cy);c.stroke();
      for(let j=0;j<380;j++){
        const a=rnd()*6.28,r=Math.sqrt(rnd())*75,x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r*.9;
        const light=24+rnd()*25+(x<cx?6:0);
        c.fillStyle=`hsl(${90+rnd()*35} 28% ${light}%)`;c.beginPath();c.ellipse(x,y,2+rnd()*4,1+rnd()*2,rnd()*6.28,0,6.28);c.fill();
      }
    }
  }
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}
