import './game.mjs?v=27&stats=1';
if(new URLSearchParams(location.search).has('play')&&!document.getElementById('primary').disabled)document.getElementById('primary').click();
