import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'node:http';
import { roomHandler } from '../api/pvp';
import { productionStore, RedisRoomStore } from '../server/roomStore';

test('restored production Redis takes precedence over the archived KV connection',()=>{
  const restored={CHESS_KV_REST_API_URL:'https://new.invalid',CHESS_KV_REST_API_TOKEN:'new'};
  const legacy={KV_REST_API_URL:'https://old.invalid',KV_REST_API_TOKEN:'old'};
  assert.deepEqual(productionStore({...restored,...legacy}),new RedisRoomStore('https://new.invalid','new'));
  assert.deepEqual(productionStore({...legacy,CHESS_KV_REST_API_URL:'https://new.invalid'}),productionStore(legacy));
});

test('Redis URL and token must come from the same configuration pair',()=>{
  assert.equal(productionStore({UPSTASH_REDIS_REST_URL:'https://test.invalid', KV_REST_API_TOKEN:'test'}),null);
  assert.ok(productionStore({KV_REST_API_URL:'https://test.invalid',KV_REST_API_TOKEN:'token'}) instanceof RedisRoomStore);
});

test('Redis health requires a real PONG and never returns secrets on transport failure',async t=>{
  const realFetch=globalThis.fetch;
  const store=new RedisRoomStore('https://test.invalid','private-token');
  const server=createServer(roomHandler(store));
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const addr=server.address();
  assert.ok(addr && typeof addr==='object');
  const url='http://127.0.0.1:'+addr.port+'/api/pvp?health=redis';
  const client=t.mock.method(globalThis,'fetch',async (_url:unknown,init:RequestInit)=>{
    assert.equal(init.body,'["PING"]');
    return Response.json({result:'PONG'});
  });
  const healthy=await realFetch(url);
  assert.deepEqual(await healthy.json(),{configured:true,connected:true});
  client.mock.mockImplementation(async ()=>{
    throw new TypeError('private-token',{cause:{code:'ENOTFOUND'}});
  });
  const failure=await realFetch(url);
  assert.equal(failure.status,503);
  assert.deepEqual(await failure.json(),{error:'온라인 저장소에 연결하지 못했습니다.',storage:'dns'});
});
