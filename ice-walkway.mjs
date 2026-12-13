import {snap,nextPoint} from './ice-river-rules.mjs';
import {workZones} from './ice-workzones.mjs';
const EPS=1.5,GAP=9,L=33,T=190,R=612,B=665,W=Math.floor((R-L)/GAP)+1,H=Math.floor((B-T)/GAP)+1;
const dirs=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]];
const cabin=[[207,318],[251,294],[294,319],[294,331],[252,355],[206,330]];
const rods=[[429,452],[443,443],[467,442],[480,453],[476,462],[449,470],[429,461]];
const fences=[[[69,430],[140,388]],[[187,360],[246,327]],[[89,492],[377,655]],[[377,655],[602,522]]];
const feed=[[480,476],[495,484],[500,490],[495,496],[403,548],[398,550],[389,547],[345,522]], checkout=[[251,469],[184,431.5]];
const point=(x,y)=>({x,y});
function nearSegment(p,a,b){const [ax,ay]=a,dx=b[0]-ax,dy=b[1]-ay;const q=Math.max(0,Math.min(1,((p.x-ax)*dx+(p.y-ay)*dy)/(dx*dx+dy*dy||1)));return (p.x-ax-q*dx)**2+(p.y-ay-q*dy)**2;}
function hits(p,edges,r,closed){let inside=false;for(let i=0;i<edges.length-(closed?0:1);i++){const a=edges[i],b=edges[(i+1)%edges.length];if(nearSegment(p,a,b)<r*r)return true;if(closed&&(a[1]>p.y)!==(b[1]>p.y)&&p.x<(b[0]-a[0])*(p.y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function object(edges,r,closed){const xs=edges.map(p=>p[0]),ys=edges.map(p=>p[1]);return {edges,r,closed,l:Math.min(...xs)-r,rgt:Math.max(...xs)+r,t:Math.min(...ys)-r,b:Math.max(...ys)+r};}
export function createIceWalkway(bought={}){
 const objects=[object(cabin,5,true),object(workZones.cut.points,4,true),object(workZones.sell.points,4,true),...fences.map(f=>object(f,7,false))];
 if(bought.rod)objects.push(object(rods,4,true));if(bought.belt)objects.push(object(feed,13,false));if(bought.sellBelt)objects.push(object(checkout,13,false));
 const blocked=p=>objects.some(o=>p.x>=o.l&&p.x<=o.rgt&&p.y>=o.t&&p.y<=o.b&&hits(p,o.edges,o.r,o.closed));
 const straight=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/2.5));for(let i=1;i<=n;i++)if(blocked(point(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n)))return false;return true;};
 const at=(x,y)=>point(L+x*GAP,T+y*GAP),tile=i=>at(i%W,Math.floor(i/W));let free;
 function nearest(p,accept){let j=-1,d=Infinity;for(let i=0;i<free.length;i++){if(!free[i])continue;const q=tile(i),dist=(q.x-p.x)**2+(q.y-p.y)**2;if(dist<d&&(!accept||accept(i,q))){d=dist;j=i;}}return j;}
 function prep(){if(!free){free=new Uint8Array(W*H);for(let i=0;i<free.length;i++)free[i]=!blocked(tile(i));}}
 function escape(p){if(!blocked(p))return p;prep();const i=nearest(p);return i<0?p:tile(i);}
 function route(from,dest){
  const a=escape(from),b=snap(dest.x,dest.y);if(straight(a,b))return [b];prep();const start=nearest(a,(i,q)=>straight(a,q));if(start<0)return [];
  const prev=new Int32Array(W*H);prev.fill(-2);prev[start]=-1;const queue=new Int32Array(W*H);let rd=0,wr=1;queue[0]=start;const exact=nearest(b);
  while(rd<wr){const i=queue[rd++];if(i===exact)break;const x=i%W,y=(i/W)|0,p=tile(i);
   for(const [dx,dy] of dirs){const xx=x+dx,yy=y+dy,j=yy*W+xx;if(xx<0||xx>=W||yy<0||yy>=H||prev[j]!==-2||!free[j])continue;if(dx&&dy&&(!free[i+dx]||!free[i+dy*W]))continue;if(!straight(p,at(xx,yy)))continue;prev[j]=i;queue[wr++]=j;}
  }
  let end=prev[exact]!==-2?exact:nearest(b,i=>prev[i]!==-2);if(end<0)return [];
  const chain=[];for(let i=end;i>=0;i=prev[i])chain.push(tile(i));chain.reverse();if(!blocked(b)&&straight(chain.at(-1),b))chain.push(b);
  const result=[];let last=a;for(let i=0;i<chain.length;){let j=i;for(let k=i+1;k<chain.length&&straight(last,chain[k]);k++)j=k;if(Math.hypot(last.x-chain[j].x,last.y-chain[j].y)>EPS)result.push(chain[j]);last=chain[j];i=j+1;}return result;
 }
 function step(from,target,dt,slide=true){const a=escape(from),q=nextPoint(a,target,dt);if(straight(a,q))return q;if(!slide)return a;const x=point(q.x,a.y),y=point(a.x,q.y),s1=straight(a,x),s2=straight(a,y);if(s1&&s2)return Math.abs(q.x-a.x)>Math.abs(q.y-a.y)?x:y;return s1?x:s2?y:a;}
 return {blocked,escape,route,step};
}
