// Choose the nearest legal footprint, in the same floor's walkable strip.
export function freeCenter(x, half, obstacles, {left=20,right=79,margin=.75}={}){
 const clearance=half+margin;
 const bounds=obstacles.map(([a,b])=>[a-clearance,b+clearance]);
 const inObstacle=v=>bounds.some(([a,b])=>a+1e-7<v&&v<b-1e-7);
 if(!inObstacle(x))return x;
 const min=left+half,max=right-half;
 const options=[min,max,...bounds.flat()].filter(v=>v>=min&&v<=max&&!inObstacle(v));
 options.sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));
 return options[0]??x;
}

// An adjacent player can attack without moving. Otherwise prefer the side already occupied.
export function attackSpot(from,target,y,standOff=14){
 const side=from.x>target?-1:1;
 const distance=Math.abs(from.x-target);
 if(Math.abs(from.y-y)<.5&&distance>=standOff-4&&distance<=standOff+5)return {x:from.x,y,face:side};
 const clamp=x=>Math.min(74,Math.max(25,x));
 const nearest=clamp(target-side*standOff);
 if(Math.abs(target-nearest)>=standOff-4.5)return {x:nearest,y,face:side};
 const other=clamp(target+side*standOff);
 return Math.abs(target-other)>Math.abs(target-nearest)?{x:other,y,face:-side}:{x:nearest,y,face:side};
}
