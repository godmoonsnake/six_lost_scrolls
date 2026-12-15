// Verify unchanged payload and test selection rules without simulating frame rates.
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const asar=require('@electron/asar');
const root=path.resolve(process.argv[2]||'out/The Six Lost Scrolls-win32-x64');
const archive=path.join(root,'resources/app.asar');
const {devices}=require('../desktop/chotu.cjs');
const version=require('../package.json').version;
assert.equal(JSON.parse(asar.extractFile(archive,'package.json')).version,version);
let count=0;
for(const name of asar.listPackage(archive)){
 const rel=name.replaceAll("\\","/").replace(/^\//,"");
 if(!/^(dist|desktop)\//.test(rel)||asar.statFile(archive,path.normalize(rel)).files)continue;
 assert.ok(asar.extractFile(archive,path.normalize(rel)).equals(fs.readFileSync(rel)),rel);
 count++;
}
assert.ok(count>120);
const tracks=require('../assets/music/tracks.json');
for(const key of Object.keys(tracks)){
 const bytes=asar.extractFile(archive,path.join('dist/assets/music',key+'.mp3'));
 assert.ok(bytes.equals(fs.readFileSync('assets/music/'+key+'.mp3')));
}
console.log('Payload',version,count,'desktop and game files matched, including',Object.keys(tracks).length,'tracks');
const npu={id:'NPU'},xe={id:'GPU.0',integrated:true,name:'Intel Iris Xe Graphics'},arc={...xe,name:'Intel Arc Graphics'};
const discrete={id:'GPU.1',integrated:false,name:'Intel Arc Graphics'};
for(const [cpu,available,expected] of [
 ['Intel Core i5-8250U',[{...xe,name:'Intel UHD Graphics 620'}],['CPU']],
 ['Intel Core i7-1165G7',[discrete,xe],['GPU.0','CPU']],
 ['Intel Core Ultra 7 155H',[discrete,arc,npu],['NPU','GPU.0','CPU']],
 ['Intel Core Ultra 7 155H',[discrete],['CPU']],
 ['AMD Ryzen 7 9700X',[arc,npu],['CPU']]
]){
 const actual=devices(cpu,available);
 assert.deepEqual(actual,expected);
 console.log('Synthetic routing only',cpu,actual.join(' > '));
}

