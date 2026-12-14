// Regenerates countries.js, world.json, flags.json.
// npm i world-atlas@2 world-countries flag-icons ; node tools/build.js <outdir>
const fs=require('fs'),path=require('path');
const out=process.argv[2]||'data';
const c=require('world-countries'),t=JSON.parse(JSON.stringify(require('world-atlas/countries-50m.json')));
const play=c.filter(a=>a.unMember||['VAT','PSE','UNK','TWN'].includes(a.cca3));
const fix={'Somaliland':'706','N. Cyprus':'196','Kosovo':'XK'};
for(const g of t.objects.countries.geometries){if(!g.id&&fix[g.properties.name])g.id=fix[g.properties.name];g.properties={};}
fs.writeFileSync(path.join(out,'world.json'),JSON.stringify(t));
const extra={USA:['us','usa','america','united states of america','etats unis','eeuu'],GBR:['uk','britain','great britain','england','angleterre','grande bretagne'],COD:['drc','dr congo','democratic republic of congo','congo kinshasa','zaire','rdc'],COG:['republic of congo','congo brazzaville','congo republic'],CIV:['ivory coast','cote divoire'],CZE:['czech republic','czechia','republique tcheque'],MMR:['burma','birmanie'],SWZ:['swaziland','eswatini'],MKD:['macedonia','macedoine'],CPV:['cape verde','cap vert'],VAT:['vatican','vatican city','holy see'],KOR:['south korea','korea republic','coree du sud'],PRK:['north korea','coree du nord'],FSM:['micronesia'],TLS:['east timor','timor oriental'],ARE:['uae','emirates','eau'],CAF:['car','rca'],BIH:['bosnia','bosnie'],TTO:['trinidad'],ATG:['antigua'],KNA:['st kitts and nevis','saint kitts'],VCT:['st vincent and the grenadines','saint vincent'],LCA:['st lucia'],STP:['sao tome'],PNG:['png'],NLD:['holland','hollande'],TUR:['turkiye'],UNK:['kosovo'],PSE:['palestine'],TWN:['taiwan'],RUS:['russia'],LAO:['laos'],SYR:['syria','syrie'],GMB:['gambia','gambie'],BHS:['bahamas'],NZL:['nz'],DOM:['dominican republic','republique dominicaine'],IRN:['iran'],BRN:['brunei'],MDA:['moldova','moldavie'],VNM:['vietnam','viet nam']};
// a few common French/Spanish capital spellings
const capX={GBR:['Londres'],CHN:['Pekin','Beijing'],RUS:['Moscou'],DEU:['Berlin'],ITA:['Rome','Roma'],ESP:['Madrid'],PRT:['Lisbonne'],BEL:['Bruxelles'],AUT:['Vienne'],GRC:['Athenes'],POL:['Varsovie'],DNK:['Copenhague'],ROU:['Bucarest'],HUN:['Budapest'],EGY:['Le Caire'],MAR:['Rabat'],DZA:['Alger'],TUN:['Tunis'],LBN:['Beyrouth'],SYR:['Damas'],ISR:['Jerusalem'],IND:['New Delhi','Delhi'],MEX:['Mexico','Mexico City'],USA:['Washington'],ZAF:['Pretoria','Cape Town','Le Cap','Bloemfontein'],BOL:['La Paz','Sucre'],NLD:['Amsterdam'],CHE:['Berne','Bern'],SWE:['Stockholm'],NOR:['Oslo'],FIN:['Helsinki','Helsingfors'],TWN:['Taipei'],KOR:['Seoul','Seoul'],PRK:['Pyongyang'],BRA:['Brasilia'],CUB:['La Havane','Havana'],IRL:['Dublin'],ISL:['Reykjavik'],CYP:['Nicosie'],VAT:['Vatican'],CIV:['Yamoussoukro','Abidjan'],MYS:['Kuala Lumpur'],LKA:['Sri Jayawardenepura Kotte','Colombo'],BEN:['Porto-Novo','Porto Novo'],NGA:['Abuja'],KAZ:['Astana'],MMR:['Naypyidaw','Nay Pyi Taw'],PSE:['Ramallah','Jerusalem'],AND:['Andorre-la-Vieille'],SAU:['Riyad'],ETH:['Addis Abeba'],KWT:['Koweit'],SGP:['Singapour']};
const cont=a=>a.region==='Americas'?(a.subregion==='South America'?'South America':'North America'):a.region;
const res=play.map(a=>{
  const names=new Set([a.name.common,a.name.official,...(a.altSpellings||[]).filter(s=>s.length>3),...(extra[a.cca3]||[])]);
  for(const k in a.translations){names.add(a.translations[k].common);names.add(a.translations[k].official)}
  for(const k in (a.name.native||{})){names.add(a.name.native[k].common)}
  return {id:a.cca3==='UNK'?'XK':a.ccn3,c2:a.cca2.toLowerCase(),n:a.name.common,fr:a.translations.fra.common,cap:(a.capital||[]).join(', '),ca:[...new Set([...(a.capital||[]),...(capX[a.cca3]||[])])],ct:cont(a),al:[...names],ll:a.latlng,dot:a.area<3000||a.cca3==='TUV'};
});
// drop aliases that point at two countries (bad translation data), unless it is that country's English name
const norm=x=>x.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/&/g,' and ').replace(/\bst\.?\s/g,'saint ').replace(/^(the|le|la|les|l'|el)\s*/,'').replace(/[^\p{L}\p{N}]/gu,'');
const own={};res.forEach(r=>{[r.n,...(extra[play.find(a=>a.cca2.toLowerCase()===r.c2).cca3]||[])].forEach(x=>own[norm(x)]=r.id)});
const cnt={};res.forEach(r=>new Set(r.al.map(norm)).forEach(k=>cnt[k]=(cnt[k]||0)+1));
res.forEach(r=>{const seen=new Set();r.al=r.al.filter(a=>{const k=norm(a);if(k.length<2||seen.has(k))return false;seen.add(k);return cnt[k]===1||own[k]===r.id})});
fs.writeFileSync(path.join(out,'countries.json'),'[\n'+res.map(r=>JSON.stringify(r)).join(',\n')+'\n]');
const flags={};
// Flags in their real proportions (svg-country-flags), falling back to flag-icons (4:3).
for(const a of res){
  let s;try{s=fs.readFileSync(require.resolve('svg-country-flags/svg/'+a.c2+'.svg'),'utf8')}catch(e){s=fs.readFileSync(require.resolve('flag-icons/flags/4x3/'+a.c2+'.svg'),'utf8')}
  s=s.replace(/<\?xml.*?\?>/s,'').replace(/<!--.*?-->/gs,'').replace(/\s*\n\s*/g,' ').trim();
  // give the root an explicit size so <img> keeps the flag's aspect ratio
  s=s.replace(/<svg\b[^>]*>/,tag=>{const vb=/viewBox="([^"]+)"/.exec(tag);if(!vb)return tag;const [, , w,h]=vb[1].trim().split(/[\s,]+/).map(Number);
    tag=tag.replace(/\s(width|height)="[^"]*"/g,'');return tag.replace('<svg','<svg width="'+(300*w/h).toFixed(1)+'" height="300" preserveAspectRatio="none"')});
  flags[a.c2]=s;
}
fs.writeFileSync(path.join(out,'flags.json'),JSON.stringify(flags));
console.log(res.length,'countries');
