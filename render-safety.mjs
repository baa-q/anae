/** WebGL loss must not affect game state, input or the DOM overlay. */
export function renderSafety({gpu,canvas,makeFallback,onSwap,listen=true}){
 let current=gpu;
 let lost=false;
 function recover(){
  if(lost)return current;
  lost=true;
  const previous=current;
  current=makeFallback(previous?.domElement||canvas);
  onSwap(current);
  return current;
 }
 if(!gpu)return {now:recover,recover};
 if(listen)canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();recover();},{once:true});
 function now(){
  if(!lost){
   try{if(current.getContext().isContextLost())recover();}catch(e){if(!lost)recover();else throw e;}
  }
  return current;
 }
 return {now,recover};
}
export function stableViewport(rect,previous){
 const w=Math.round(rect.width),h=Math.round(rect.height);
 if(w<90||h<120)return previous;
 return w===previous.width&&h===previous.height?previous:{width:w,height:h};
}
