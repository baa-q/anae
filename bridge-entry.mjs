import './game.mjs?v=26&stats=1';
if(new URLSearchParams(location.search).has('play')&&!document.getElementById('primary').disabled)document.getElementById('primary').click();
