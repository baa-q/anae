import test from 'node:test';
import assert from 'node:assert/strict';
import {BULK_ORDER,startBulkOrder,tickBulkOrder,handOffBulkOrder,stashMarketStock,openOrderStock,restoreMarketStock} from './ice-bulk-order.mjs';
import {fresh,builtNow,buildingKeys,machines,pickUpFromCutter,STOCK_MAX} from './ice-river-rules.mjs';

test('the final contract accepts each carried fillet once and nothing else',()=>{
 const order=startBulkOrder(),packed=[7,8,8,8,9,7,7,7,7,7];
 assert.equal(handOffBulkOrder(order,[],0),0);
 assert.equal(handOffBulkOrder(order,packed,1),BULK_ORDER.batch);
 assert.equal(packed.length,2);assert.equal(order.delivered,8);
 assert.equal(handOffBulkOrder(order,packed,1.07),0);
 assert.equal(handOffBulkOrder(order,packed,1.21),2);assert.deepEqual(packed,[]);
 for(let t=2;t<20&&order.phase==='active';t++)handOffBulkOrder(order,Array(9).fill(5),t);
 assert.equal(order.phase,'won');assert.equal(order.delivered,BULK_ORDER.target);
 assert.equal(handOffBulkOrder(order,[8],20),0);
 assert.equal(tickBulkOrder(order,200),'won');
});
test('time passage is supplied only by the active game loop; the contract can time out and retry',()=>{
 const order=startBulkOrder();
 assert.equal(tickBulkOrder(order,0),'active');
 assert.equal(order.remaining,BULK_ORDER.seconds);
 assert.equal(tickBulkOrder(order,BULK_ORDER.seconds-1),'active');
 handOffBulkOrder(order,[7,10],1);assert.equal(order.delivered,2);
 assert.equal(tickBulkOrder(order,1),'lost');
 assert.equal(handOffBulkOrder(order,Array(40).fill(8),100),0);
 assert.deepEqual(startBulkOrder(),{phase:'active',delivered:0,remaining:BULK_ORDER.seconds,nextHandOff:0});
});
test('the order preserves the original market stock and does not allow prefilling retries',()=>{
 const s=fresh();s.raw.push(7);s.ready.push(9);s.marketCash=22;s.cash=45;s.dock.push(10);s.helperDue=110;
 s.manualCuts.push({value:8,born:100,arrive:100.6,from:{x:1,y:2}});s.feedTransit={value:9,arrive:100.5};
 const original=stashMarketStock(s,100);
 openOrderStock(s,100);
 assert.equal(s.cash,45);assert.equal(s.marketCash,0);assert.deepEqual(s.raw,[]);
 s.raw.push(18);s.cutTray.push(5);s.counter.push(9);
 openOrderStock(s,131);assert.equal(s.reserveFillets,true);assert.deepEqual(s.cutTray,[]);assert.deepEqual(s.raw,[]);
 restoreMarketStock(s,original,150);assert.equal(s.reserveFillets,false);assert.equal(s.marketCash,22);assert.equal(s.cash,45);
 assert.deepEqual(s.raw,[7]);assert.deepEqual(s.ready,[9]);assert.deepEqual(s.dock,[10]);assert.deepEqual(s.cutTray,[]);
 assert.equal(s.manualCuts[0].arrive,150.6);assert.deepEqual(s.feedTransit,{value:9,arrive:150.5});assert.equal(s.helperDue,160);
});
test('automation keeps preparing fish but reserves them, then resumes making room after pickup',()=>{
 const s=fresh();for(const k of buildingKeys)builtNow(s,k,0);
 openOrderStock(s,0);s.dock.push(8,8,8,8,8,8);
 for(let t=0;t<60;t+=.05)machines(s,t);
 assert.equal(s.sold,0);assert.equal(s.counter.length,0);assert.equal(s.cutTray.length,STOCK_MAX);
 assert.equal(pickUpFromCutter(s),STOCK_MAX);
 const events=new Set();for(let t=60;t<64;t+=.05)for(const ev of machines(s,t))events.add(ev);
 assert.ok(events.has('cut-done'));assert.ok(s.cutTray.length>0);assert.equal(s.counter.length,0);
});
