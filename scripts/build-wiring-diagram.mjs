import { mkdirSync, writeFileSync } from 'node:fs';

// A new coordinate-drawn diagram: every contact and wire uses the same grid.
const cols = { a:160, b:188, c:216, d:244, e:272, f:356, g:384, h:412, i:440, j:468 };
const rowY = (r) => 160 + (r - 1) * 30;
const xy = (hole) => [cols[hole[0]], rowY(Number(hole.slice(1)))];
const out = [];
const add = (s) => out.push(s);
const text = (x,y,value,size=20,extra='') => add(`<text x="${x}" y="${y}" font-size="${size}" ${extra}>${value}</text>`);
const rect = (x,y,w,h,fill,stroke='#b6c1cd',r=8) => add(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`);
const pin = (hole,fill='#dbe5ef',radius=6) => { const [x,y]=xy(hole); add(`<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" stroke="#364152" stroke-width="1.5"/>`); };
const label = (x,y,value,color='#172b4d') => { rect(x-5,y-19,value.length*10+10,26,'white',color,4); text(x,y,value,17,`fill="${color}" font-weight="700"`); };

add('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1320" viewBox="0 0 1600 1320"><rect width="1600" height="1320" fill="#f8fafc"/><g font-family="Arial, Helvetica, sans-serif" fill="#172b4d">');
text(45,48,'TideIntel · Both boards mounted on one breadboard',35,'font-weight="700"');
text(760,87,'Exact coordinates for the defined layout',24,'font-weight="700"');

rect(40,100,560,995,'#f1f1ec','#9ca3af',14);
rect(122,142,172,915,'#fff','#d1d5db',5);
rect(334,142,155,915,'#fff','#d1d5db',5);
rect(301,143,25,913,'#dce1e5','#dce1e5',2);
for (const [col,x] of Object.entries(cols)) text(x,132,col,21,'text-anchor="middle" font-weight="700"');
for(let r=1;r<=30;r++) {
  text(118,rowY(r)+6,String(r),16,'text-anchor="end"');
  for(const col of Object.keys(cols)) {const [x,y]=xy(`${col}${r}`); rect(x-4,y-4,8,8,'#5e6266','#444',1);}
  for(const x of [70,98,550,578]) rect(x-3,rowY(r)-3,6,6,'#aaa','#aaa',1);
}
for(const x of [58,108,538,588]) add(`<path d="M${x} 150 V1040" stroke="#c3c7cc" stroke-width="2"/>`);
text(77,1077,'Unused',14,'text-anchor="middle"'); text(560,1077,'Unused',14,'text-anchor="middle"');

// Module footprints and soldered pins.
rect(145,548,309,515,'#1e2730','#0f172a',10);
rect(227,562,150,42,'#101820','#687783',2);
text(302,589,'ANTENNA',14,'text-anchor="middle" fill="#dce6f0"');
rect(234,630,145,203,'#bbc6cc','#85939d',4);
text(306,687,'ESP32',23,'text-anchor="middle" font-weight="700"');
text(306,720,'WROOM-32',17,'text-anchor="middle"');
text(306,752,'30-pin board',15,'text-anchor="middle"');
rect(276,1045,72,43,'#c9d1d9','#64748b',4);
text(312,1073,'USB',17,'text-anchor="middle"');
const left = ['EN','VP','VN','D34','D35','D32','D33','D25','D26','D27','D14','D12','D13','GND','VIN'];
const right = ['D23','D22','TX0','RX0','D21','D19','D18','D5','TX2','RX2','D4','D2','D15','GND','3V3'];
left.forEach((name,k)=>{pin(`a${16+k}`);text(174,rowY(16+k)+5,name,13,'fill="#fff"');});
right.forEach((name,k)=>{pin(`i${16+k}`);text(429,rowY(16+k)+5,name,14,'fill="#fff" text-anchor="end" font-weight="700"');});
rect(398,173,135,243,'#165c99','#123c68',5);
text(520,201,'MPU6050',13,'fill="#fff" text-anchor="end" font-weight="700"');
const sensor = ['VCC','GND','SCL','SDA','XDA','XCL','AD0','INT'];
sensor.forEach((name,k)=>{pin(`h${k+2}`,'#e3c66b',5);text(425,rowY(k+2)+5,name,15,'fill="white" font-weight="700"');});

// Paths use EXACT hole centers. White under-strokes separate insulated crossings.
const wires = [
  {from:'j30',to:'f2',color:'#dc2626',path:'M468 1030 H650 V70 H340 V190 H356'},
  {from:'j29',to:'f3',color:'#111827',path:'M468 1000 H625 V85 H325 V220 H356'},
  {from:'j17',to:'f4',color:'#d6a000',path:'M468 640 H602 V440 H300 V250 H356'},
  {from:'j20',to:'f5',color:'#2563eb',path:'M468 730 H580 V460 H285 V280 H356'},
  {from:'g3',to:'f8',color:'#111827',path:'M384 220 H375 V370 H356'},
];
for(const wire of wires) {
  add(`<path d="${wire.path}" fill="none" stroke="white" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`);
  add(`<path d="${wire.path}" fill="none" stroke="${wire.color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
  pin(wire.from,wire.color,6); pin(wire.to,wire.color,6);
}
for(const [hole,x,y] of [['f2',296,188],['f3',270,218],['f4',247,248],['f5',223,278],['g3',341,318],['f8',306,393]]) {
  const [hx,hy]=xy(hole); add(`<path d="M${x+25} ${y-5} L${hx} ${hy}" stroke="#64748b" stroke-width="1.3"/>`);label(x,y,hole);
}
for(const hole of ['j17','j20','j29','j30']) {const [x,y]=xy(hole);label(x+20,y-10,hole);}
label(155,537,'a16–a30'); label(396,537,'i16–i30');
add('<path d="M312 1088 V1130" stroke="#334155" stroke-width="12"/>');
text(312,1160,'USB data cable to computer',20,'text-anchor="middle" font-weight="700"');
text(312,1187,'Connect only after checking the wiring',17,'text-anchor="middle"');

function table(x,y,width,title,headers,rows,colWidths) {
  text(x,y,title,25,'font-weight="700"');
  let top=y+17;
  const all=[headers,...rows];
  all.forEach((row,index)=>{
    rect(x,top,width,40,index===0?'#172b4d':index%2?'#fff':'#eaf0f6','#cbd5e1',0);
    let dx=x;
    row.forEach((value,k)=>{ text(dx+10,top+26,value,17,index===0?'fill="white" font-weight="700"':''); dx+=colWidths[k];});
    top+=40;
  });
}
table(760,132,800,'1 · Mount both modules',['Part / pin','Header holes','Orientation'],[
 ['ESP32 left header','a16–a30','EN at a16; VIN at a30'],
 ['ESP32 right header','i16–i30','D23 at i16; 3V3 at i30'],
 ['MPU6050 header','h2–h9','VCC at h2; INT at h9'],
], [240,200,360]);
table(760,365,800,'2 · MPU6050 pin placement',['Sensor pin','Hole','Connection'],sensor.map((name,k)=>[name,`h${k+2}`,['Power via f2','Ground via f3 / g3','Clock via f4','Data via f5','Leave unconnected','Leave unconnected','Ground via f8','Leave unconnected'][k]]),[240,200,360]);
table(760,795,800,'3 · Insert five male-to-male jumpers',['Wire','From','To','Purpose'],[
 ['Red','j30','f2','3V3 → VCC'],['Black','j29','f3','GND → GND'],['Yellow','j17','f4','GPIO22 → SCL'],['Blue','j20','f5','GPIO21 → SDA'],['Black','g3','f8','GND → AD0 (0x68)'],
],[160,120,120,400]);
rect(760,1090,800,195,'#fff8db','#e0c76f',8);
text(780,1120,'Read the holes correctly',22,'font-weight="700"');
text(780,1151,'• f3, g3 and h3 share one internal row contact.',18);
text(780,1180,'• a–e and f–j are separate groups on each numbered row.',18);
text(780,1209,'• Columns do not connect vertically. Side rails stay unused.',18);
text(780,1238,'• Coordinates require the exact mounting shown here.',18);
text(780,1267,'• Use soldered headers and a 3.3 V-compatible sensor module.',18);
text(45,1265,'Photo-based mounting plan · Check printed labels and seating before power.',19);
text(45,1295,'Board footprints are simplified; hole locations and wire endpoints are drawn from a shared coordinate grid.',17);
add('</g></svg>');
mkdirSync('docs/images',{recursive:true});
writeFileSync('docs/images/esp32-mpu6050-mounted.svg',out.join('\n'));
console.log('Wrote docs/images/esp32-mpu6050-mounted.svg');
