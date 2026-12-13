const tiles={
 ring:[0,0,112,112],shaft:[112,0,230,64],jar:[0,112,210,154],
 glass:[210,112,164,114], pan:[0,266,114,52], coin:[114,266,48,48],
 water:[162,266,48,62], stone:[210,266,76,76], hearth:[0,342,200,66], flame:[200,342,186,174]
};
export function brushSprite(name,x,y,w,h){
 const tile=tiles[name];
 return `<svg class="pin-brush-sprite" x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${tile.join(' ')}" preserveAspectRatio="none" overflow="hidden" pointer-events="none"><use href="#pin-brush-sheet"/></svg>`;
}
