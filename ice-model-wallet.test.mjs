import test from 'node:test';import assert from 'node:assert/strict';
import {fresh} from './ice-river-rules.mjs';
import {balance,contribute,cashStackSize,openForPayment} from './ice-model-wallet.mjs';
test('money stays carried until it is transferred in installments, with exact partial balances',()=>{
 const s=fresh();s.cash=21;
 assert.equal(cashStackSize(s.cash),5);assert.equal(balance(s,'rod'),45);assert.equal(openForPayment(s,'belt'),false);
 for(let i=0;i<4;i++)assert.deepEqual(contribute(s,'rod',i),{spent:5,built:false});
 assert.deepEqual(contribute(s,'rod',4),{spent:1,built:false});
 assert.equal(s.cash,0);assert.equal(balance(s,'rod'),24);assert.equal(cashStackSize(s.cash),0);
 s.cash=27;
 for(let i=0;i<4;i++)contribute(s,'rod',6+i);
 assert.deepEqual(contribute(s,'rod',10),{spent:4,built:true});
 assert.equal(s.cash,3);assert.equal(balance(s,'rod'),0);
 assert.deepEqual(contribute(s,'rod',11),{spent:0,built:false});assert.ok(openForPayment(s,'belt'));
});
