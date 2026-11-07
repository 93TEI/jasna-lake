import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import {Lakes} from './lakes';
import {parseCommand,type ServerEvent} from '../src/network/protocol';
export function createLakeServer(){
 const lakes=new Lakes();const root=resolve('dist');
 const http=createServer(async(req,res)=>{if(req.url==='/health'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({ok:true,lakes:lakes.rooms.size,players:lakes.sessions.size}));return;}
 try{const path=resolve(root,'.'+decodeURIComponent(new URL(req.url??'/', 'http://localhost').pathname));if(!path.startsWith(root+'/')&&path!==root){res.writeHead(403);res.end();return;}let file=path;let info=await stat(file).catch(()=>null);if(info?.isDirectory()){file=resolve(file,'index.html');info=await stat(file).catch(()=>null);}if(!info?.isFile()){res.writeHead(404);res.end('Not found');return;}
 const mime:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.glb':'model/gltf-binary'};
 res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream','X-Content-Type-Options':'nosniff'});createReadStream(file).pipe(res);
 }catch{res.writeHead(400);res.end();}});
 const wss=new WebSocketServer({server:http,path:'/ws',maxPayload:2048});
 wss.on('connection',(ws,req)=>{
  // Reject cross-site browser connections; non-browser test clients may omit Origin.
  try{if(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host){ws.close(1008,'Origin');return;}}catch{ws.close(1008,'Origin');return;}
  let session:ReturnType<Lakes['join']>=null,count=0,windowAt=Date.now(),alive=true;
  const send=(e:ServerEvent)=>{if(ws.readyState===WebSocket.OPEN){if(ws.bufferedAmount>256000){ws.close(1013,'Slow client');return;}ws.send(JSON.stringify(e));}};
  const joinTimeout=setTimeout(()=>{if(!session)ws.close(1008,'Join timeout');},15000);
  const heartbeat=setInterval(()=>{if(!alive){ws.terminate();return;}alive=false;ws.ping();},10000);
  ws.on('pong',()=>alive=true);
  ws.on('message',(raw,binary)=>{if(Date.now()-windowAt>=1000){count=0;windowAt=Date.now();}if(++count>25||binary){ws.close(1008,'Rate limit');return;}const c=parseCommand(raw.toString());if(!c){ws.close(1008,'Invalid message');return;}if(!session){if(c.type!=='join'){ws.close(1008,'Join first');return;}session=lakes.join(c,send);if(session)clearTimeout(joinTimeout);}else lakes.command(session,c);});
  ws.on('close',()=>{clearTimeout(joinTimeout);clearInterval(heartbeat);if(session)lakes.disconnect(session,send);});ws.on('error',()=>ws.close());
 });
 const timer=setInterval(()=>lakes.pulse(),100);
 return {http,lakes,close:async()=>{clearInterval(timer);for(const ws of wss.clients)ws.terminate();await new Promise<void>(r=>wss.close(()=>r()));await new Promise<void>(r=>http.close(()=>r()));}};
}
if(process.argv[1]?.endsWith('/server/index.ts')){const {http}=createLakeServer();http.listen(Number(process.env.PORT??3001),'0.0.0.0',()=>console.log('Jasna server listening'));}
