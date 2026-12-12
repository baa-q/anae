import './game.mjs?v=9';
if(new URLSearchParams(location.search).has('play')&&!document.getElementById('primary').disabled)document.getElementById('primary').click();
