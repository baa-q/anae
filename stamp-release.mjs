import {readFileSync,writeFileSync} from 'node:fs';
const local=name=>new URL(name,import.meta.url);
const versions=JSON.parse(readFileSync(local('versions.json'),'utf8'));
const pages={index:'site',bridge:'bridge',pins:'pins',ice:'ice','ice-models':'ice',archer:'archer',house:'house',tower:'tower',water:'water',dog:'dog',park:'park'};
for(const [file,id] of Object.entries(pages)){
 const {version,date}=versions[id];
 if(!/^v\d+$/.test(version)||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Invalid release: '+id);
 const url=local(file+'.html'),src=readFileSync(url,'utf8');
 const tag='<span class="'+(id==='site'?'site-release':'release-meta')+'" data-release="'+id+'" aria-label="'+(id==='site'?'사이트 배포 버전 및 날짜':'게임 버전 및 업데이트 날짜')+'"><b>'+version+'</b><time datetime="'+date+'">'+date.replaceAll('-','.')+'</time></span>';
 const slot=src.match(/<!-- release:start -->[\s\S]*?<!-- release:end -->/g);
 if(slot?.length!==1)throw Error('Missing or duplicated release slot: '+file);
 const next=src.replace(slot[0],'<!-- release:start -->'+tag+'<!-- release:end -->');
 if(process.argv.includes('--check')){if(src!==next)throw Error(file+' is out of date');}
 else if(src!==next)writeFileSync(url,next);
}
