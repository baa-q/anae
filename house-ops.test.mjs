import test from 'node:test';
import assert from 'node:assert/strict';
import {attachSupport,verifiedDonation} from './house-ops.mjs';
test('support is a private-configured link to a creator, not a payment flow',()=>{
 assert.equal(verifiedDonation('https://toon.at/donate/baaq'),'https://toon.at/donate/baaq');
 assert.equal(verifiedDonation('https://buymeacoffee.com/baaq'),'https://buymeacoffee.com/baaq');
 for(const x of ['http://toon.at/donate/baaq','https://toon.at.evil.example/donate/baaq','https://toon.at@evil.example/donate/baaq','https://toon.at/donate/baaq?id=personal','https://toon.at/login',null])assert.equal(verifiedDonation(x),null);
 const link={};const doc={getElementById:()=>link};let count=0;
 assert.equal(attachSupport({donationUrl:null},{},doc),false);assert.equal(link.href,undefined);
 link.addEventListener=(event,fn)=>{assert.equal(event,'click');fn();};
 assert.equal(attachSupport({donationUrl:'https://toon.at/donate/baaq'},{donate:()=>count++},doc),true);
 assert.equal(link.href,'https://toon.at/donate/baaq');assert.equal(count,1);
});
