const NS='http://www.w3.org/2000/svg';
function add(parent,tag,attrs={}){const n=parent.ownerDocument.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);parent.appendChild(n);return n;}
const shape=(p,d,fill,extra={})=>add(p,'path',{d,fill,...extra});
const circ=(p,cx,cy,r,fill,extra={})=>add(p,'circle',{cx,cy,r,fill,...extra});
const ell=(p,cx,cy,rx,ry,fill,extra={})=>add(p,'ellipse',{cx,cy,rx,ry,fill,...extra});
export const floorY=.56;
export function rollerEnds(p,q,half=9){
 const dx=q.x-p.x,dy=(q.y-p.y)/floorY;
 const u=(dx+dy)/2,v=(dx-dy)/2,d=Math.hypot(u,v)||1;
 const x=(u-v)*half/d,y=(-v-u)*floorY*half/d;
 return [[p.x-x,p.y-y],[p.x+x,p.y+y]];
}
export function makeBelt(parent,d,accent='#7bcac7'){
 const group=add(parent,'g',{'aria-hidden':'true',class:'ice-belt-machine','pointer-events':'none'});
 const path=(stroke,width,extra={})=>shape(group,d,'none',{stroke,'stroke-width':width,'stroke-linecap':'butt','stroke-linejoin':'round',...extra});
 path('#685849',21,{opacity:'.23',transform:'translate(1 6)'});
 path('#364d56',20,{transform:'translate(0 4)'});
 path('#49646a',21);path(accent,18);path('#3d5459',13);
 const track=path('transparent',1),length=track.getTotalLength();
 const slats=add(group,'path',{fill:'none',stroke:'#8da5a8','stroke-width':2,'stroke-linecap':'round','data-projected-rollers':''});
 const phases=Array.from({length:5},(_,phase)=>{
  let d='';
  for(let at=3+phase*1.7;at<length-2;at+=8.5){
   const p=track.getPointAtLength(at),q=track.getPointAtLength(at+.7);
   const [[x,y],[u,v]]=rollerEnds(p,q,4.85);
   d+=`M${x.toFixed(1)} ${y.toFixed(1)}L${u.toFixed(1)} ${v.toFixed(1)}`;
  }
  return d;
 });
 for(const a of [0,length]){
  const p=track.getPointAtLength(a),q=track.getPointAtLength(a===0?1:length-1);
  const [[x,y],[u,v]]=rollerEnds(p,q,8.5);
  add(group,'path',{d:`M${x} ${y}L${u} ${v}`,stroke:'#536976','stroke-width':'6','stroke-linecap':'round'});
  add(group,'path',{d:`M${x} ${y-1}L${u} ${v-1}`,stroke:accent,'stroke-width':'2.2','stroke-linecap':'round','data-belt-coupler':''});
  circ(group,x,y,1.3,'#e4ece5');circ(group,u,v,1.3,'#e4ece5');
 }
 slats.setAttribute('d',phases[0]);
 return {group,track,slats,phases,length};
}
export const ROD_GEOMETRY={pivot:[2,-24],tip:[42,-94]};
export function makeRod(parent){
 const group=add(parent,'g',{'aria-hidden':'true',class:'ice-rod-machine'});
 ell(group,6,6,24,8,'#7b6258',{opacity:'.32'});
 shape(group,'M-23-1-11-9 14-9 24-1 23 5 10 11-14 9-23 4Z','#5a6e7b',{stroke:'#4b5860','stroke-width':'.9'});
 shape(group,'M-23-1-11-10l25 1 10 8-13 8-25-2Z','#acbbc1',{stroke:'#677782','stroke-width':'.85'});
 shape(group,'M-21-2-10-8l22 .7 9 7-10 5-23-1.5Z','#dce5e0');
 for(const [x,y] of [[-17,-2],[16,0],[-3,3]])circ(group,x,y,1.15,'#586978',{stroke:'#f2eee0','stroke-width':'.42'});
 shape(group,'M-13-8v-14l8-10 15 1 9 9v14L6-1-8-3Z','#384f64',{stroke:'#334657','stroke-width':'1.15'});
 shape(group,'M-13-22l8-10 15 1 9 9-14 8Z','#7ca4b7');shape(group,'M5-14l14-8v14L6-1Z','#344d61');
 shape(group,'M-11-19l7-8 15 2 4 6-10 5Z','#c49353',{stroke:'#946339','stroke-width':'.65'});
 shape(group,'M-10-20l6-6 13 2-8 5Z','#e6c27c');shape(group,'M11-13l4-2v6l-4 2Z','#91c5d0');
 circ(group,-7,-12,1.65,'#7ef9b4',{stroke:'#456d68','stroke-width':'.55'});
 ell(group,2,-24,4.8,4.1,'#3b5767',{stroke:'#d1b078','stroke-width':'1'});
 const arm=add(group,'g');
 shape(arm,'M2-24Q1-45 13-63T42-94','none',{stroke:'#263b49','stroke-width':'2.5','stroke-linecap':'round'});
 shape(arm,'M2-26Q2-45 14-64T42-94','none',{stroke:'#899da9','stroke-width':'.72','stroke-linecap':'round'});
 shape(arm,'M2-26Q1-32 3-41','none',{stroke:'#d6ad64','stroke-width':'3.1','stroke-linecap':'round'});
 ell(arm,0,-29,5.6,4.7,'#b7894c',{stroke:'#415562','stroke-width':'1.15'});
 ell(arm,1,-29,2.7,2.55,'#f3d596',{stroke:'#806a4b','stroke-width':'.62'});
 for(const [x,y,r] of [[15,-66,1.45],[28,-81,1.3],[42,-94,1.1]])circ(arm,x,y,r,'#c9dbdf',{stroke:'#566b74','stroke-width':'.58'});
 const line=shape(group,'M42-94Q58-87 63-84','none',{stroke:'#e0f7fa','stroke-width':'1.25','stroke-linecap':'round'});
 const bobber=add(group,'g',{transform:'translate(63 -84)'});
 ell(bobber,1,2,6.2,2.6,'#739ead',{opacity:'.31'});circ(bobber,0,0,3.55,'#f6f1df',{stroke:'#6b8893','stroke-width':'.57'});
 shape(bobber,'M-3.38 0h6.76a3.38 3.38 0 0 1-6.76 0Z','#df6751');
 return {group,arm,line,bobber};
}
