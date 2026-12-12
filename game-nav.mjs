// Safari and other browsers may resume a game from the back/forward cache.
// A resumed page is a new visit to the game, never a continuation.
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
