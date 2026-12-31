// Visuels originaux : graphiques de volume d'une édition, sans données inventées ni image externe.
// Encodeur PNG RGB sans dépendance (trois proportions recommandées pour les articles).
import { deflateSync } from 'node:zlib';

const glyphs = {
 A:['01110','10001','10001','11111','10001','10001','10001'], C:['01111','10000','10000','10000','10000','10000','01111'],
 D:['11110','10001','10001','10001','10001','10001','11110'], E:['11111','10000','10000','11110','10000','10000','11111'],
 F:['11111','10000','10000','11110','10000','10000','10000'], I:['11111','00100','00100','00100','00100','00100','11111'],
 L:['10000','10000','10000','10000','10000','10000','11111'], M:['10001','11011','10101','10101','10001','10001','10001'],
 N:['10001','11001','10101','10011','10001','10001','10001'], O:['01110','10001','10001','10001','10001','10001','01110'],
 R:['11110','10001','10001','11110','10100','10010','10001'], S:['01111','10000','10000','01110','00001','00001','11110'],
 T:['11111','00100','00100','00100','00100','00100','00100'], U:['10001','10001','10001','10001','10001','10001','01110'],
 '0':['01110','10001','10011','10101','11001','10001','01110'], '1':['00100','01100','00100','00100','00100','00100','01110'],
 '2':['01110','10001','00001','00010','00100','01000','11111'], '3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'], '5':['11111','10000','10000','11110','00001','00001','11110'],
 '6':['01110','10000','10000','11110','10001','10001','01110'], '7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'], '9':['01110','10001','10001','01111','00001','00001','01110'],
 '.':['00000','00000','00000','00000','00000','00110','00110'], '-':['00000','00000','00000','11111','00000','00000','00000']
};
const crcTable = Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(type,data) {
 const name=Buffer.from(type);const payload=Buffer.concat([name,data]);let crc=0xffffffff;
 for(const b of payload)crc=(crc>>>8)^crcTable[(crc^b)&255];const h=Buffer.alloc(4),tail=Buffer.alloc(4);
 h.writeUInt32BE(data.length);tail.writeUInt32BE((crc^0xffffffff)>>>0);
 return Buffer.concat([h,payload,tail]);
}
export const NEWS_FORMATS = [[1200,675],[1200,900],[1200,1200]];
export function newsVisuals(letter) {
 const sec=letter?.etatsUnis?.documents,amf=letter?.france?.declarations;
 if(![sec,amf].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=9999999) || !/^\d{4}-\d{2}-\d{2}$/.test(letter?.date||''))return [];
 return NEWS_FORMATS.map(([width,height])=>({width,height,sec,amf,path:'lettre/'+letter.date+'/declarations-'+width+'x'+height+'.png'}));
}
export function renderNewsVisual(v,date) {
 const {width:w,height:h,sec,amf}=v,stride=w*3+1;
 const raw=Buffer.alloc(h*stride);
 const rect=(x,y,ww,hh,c)=>{for(let j=Math.max(0,y);j<Math.min(h,y+hh);j++)for(let i=Math.max(0,x);i<Math.min(w,x+ww);i++){const k=j*stride+1+i*3;raw[k]=c[0];raw[k+1]=c[1];raw[k+2]=c[2];}};
 const txt=(s,x,y,scale,c)=>{for(const ch of s){const g=glyphs[ch];if(g)g.forEach((row,j)=>[...row].forEach((px,i)=>{if(px==='1')rect(x+i*scale,y+j*scale,scale,scale,c);}));x+=6*scale;}};
 const dark=[6,38,25], cream=[246,248,241],gold=[212,175,55], green=[85,165,128], light=[189,212,198];
 rect(0,0,w,h,dark);rect(0,0,14,h,gold);
 const off=Math.floor((h-675)/2);
 txt('ACTUALITES.FR',72,55+off,5,light);txt(date,72,104+off,4,light);
 txt('DECLARATIONS LUES',72,168+off,7,cream);
 const max=Math.max(1,sec,amf);
 for (const [label,n,y,color] of [['SEC',sec,280+off,gold],['AMF',amf,442+off,green]]) {
   txt(label,72,y,8,cream);txt(String(n),Math.max(740,1120-String(n).length*48),y,8,cream);
   rect(72,y+75,1056,28,[32,81,61]);if(n)rect(72,y+75,Math.round(1056*n/max),28,color);
 }
 txt('FORMULAIRES SEC - DECLARATIONS AMF',72,606+off,4,light);
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(w,0);ihdr.writeUInt32BE(h,4);ihdr[8]=8;ihdr[9]=2;
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
