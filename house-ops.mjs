const HOSTS=new Set(['toon.at','buymeacoffee.com','www.buymeacoffee.com','ko-fi.com','www.ko-fi.com','itch.io']);
const CTA='다음 게임 제작 응원하기';
export function verifiedDonation(value){
 if(typeof value!=='string'||!value.trim())return null;
 try{
  const u=new URL(value);
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||u.search)return null;
  const match=u.hostname==='toon.at'?/^\/donate\/[\p{L}\p{N}_.-]+\/?$/u:/^\/[\w.-]+\/?$/;
  if(u.hostname.endsWith('.itch.io')){
   return /^\/[\w-]+\/?$/.test(u.pathname)?u.href:null;
  }
  return HOSTS.has(u.hostname)&&u.hostname!=='itch.io'&&match.test(u.pathname)?u.href:null;
 }catch{return null;}
}
export function attachSupport(cfg,metrics,doc=document){
 const support=doc.getElementById('support-house'), donation=verifiedDonation(cfg.donationUrl);
 if(donation&&support){
  support.href=donation;support.textContent=CTA;
  support.addEventListener('click',()=>metrics.donate());
 }
 return !!donation;
}
