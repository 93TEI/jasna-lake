import WebSocket from 'ws';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const sockets=[],counts=new Map(),start=performance.now();
try{for(let i=0;i<30;i++)await new Promise((resolve,reject)=>{const ws=new WebSocket('ws://localhost:3001/ws');sockets.push(ws);counts.set(ws,0);ws.on('error',reject);ws.on('open',()=>ws.send(JSON.stringify({v:1,eventId:crypto.randomUUID(),type:'join',name:'부하검사'+i,token:crypto.randomUUID(),lake:'888'})));ws.on('message',raw=>{const e=JSON.parse(raw);if(e.type==='snapshot')counts.set(ws,counts.get(ws)+1);if(e.type==='welcome')resolve();});});
 const baseline=[...counts.values()].reduce((a,b)=>a+b,0);let commands=0;const timer=setInterval(()=>{for(const ws of sockets){ws.send(JSON.stringify({v:1,eventId:crypto.randomUUID(),type:'move',x:18,z:-60,angle:Math.sin(Date.now()/1000)}));commands++;}},100);await new Promise(r=>setTimeout(r,5000));clearInterval(timer);assert.ok(sockets.every(s=>s.readyState===WebSocket.OPEN));const snapshots=[...counts.values()].reduce((a,b)=>a+b,0)-baseline;assert.ok(snapshots>900);const report={status:'passed',clients:30,commands,snapshots,durationMs:performance.now()-start,environment:process.platform+' '+process.version};await writeFile('docs/load-qa.json',JSON.stringify(report,null,2));console.log('PASS',JSON.stringify(report));
}finally{sockets.forEach(ws=>ws.close());}
