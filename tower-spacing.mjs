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
