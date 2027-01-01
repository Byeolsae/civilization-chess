import type { IncomingMessage,ServerResponse } from 'node:http';
import { cloudApi } from '../src/onlineEndpoint.js';

const site='https://civilization-chess.vercel.app';
export default async function auth(req:IncomingMessage,res:ServerResponse){
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  if(req.headers.host!==new URL(site).host ||
    (req.method==='POST'&&req.headers.origin!==site) ||
    !['GET','POST'].includes(req.method??'')){
    res.statusCode=403;res.end('{}');return;
  }
  const query=new URL(req.url??'/',site).search;
  const cookies=(req.headers.cookie??'').split(';').map(c=>c.trim())
    .filter(c=>/^__Host-cc-(session|login)=[a-f0-9]{64}$/.test(c)).join('; ');
  try{
    const reply=await fetch(new URL('/api/auth'+query,cloudApi),{
      method:req.method,headers:{cookie:cookies,origin:site},redirect:'manual',signal:AbortSignal.timeout(20000)
    });
    for(const key of ['location','set-cookie','content-type']){
      const value=reply.headers.get(key);if(value)res.setHeader(key,value);
    }
    res.statusCode=reply.status;res.end(await reply.text());
  }catch{res.statusCode=503;res.end('{}');}
}
