const fs=require('fs');
const c=require('world-countries'),t=JSON.parse(JSON.stringify(require('world-atlas/countries-50m.json')));
const play=c.filter(a=>a.unMember||['VAT','PSE','UNK','TWN'].includes(a.cca3));
const fix={'Somaliland':'706','N. Cyprus':'196','Kosovo':'XK'};
for(const g of t.objects.countries.geometries){if(!g.id&&fix[g.properties.name])g.id=fix[g.properties.name];g.properties={};}
fs.writeFileSync('../out/world.json',JSON.stringify(t));
const extra={USA:['us','usa','america','united states of america'],GBR:['uk','britain','great britain','england'],COD:['drc','dr congo','democratic republic of congo','congo kinshasa','zaire'],COG:['republic of congo','congo brazzaville','congo republic'],CIV:['ivory coast','cote divoire'],CZE:['czech republic','czechia'],MMR:['burma'],SWZ:['swaziland','eswatini'],MKD:['macedonia'],CPV:['cape verde'],VAT:['vatican','vatican city','holy see'],KOR:['south korea','korea republic'],PRK:['north korea'],FSM:['micronesia'],TLS:['east timor'],ARE:['uae','emirates'],CAF:['car'],BIH:['bosnia'],TTO:['trinidad'],ATG:['antigua'],KNA:['st kitts and nevis','saint kitts'],VCT:['st vincent and the grenadines','saint vincent'],LCA:['st lucia'],STP:['sao tome'],PNG:['png'],NLD:['holland'],TUR:['turkiye'],UNK:['kosovo'],PSE:['palestine'],TWN:['taiwan'],RUS:['russia'],LAO:['laos'],SYR:['syria'],GMB:['gambia'],BHS:['bahamas'],NZL:['nz'],DOM:['dominican republic'],IRN:['iran'],BRN:['brunei'],MDA:['moldova'],VNM:['vietnam','viet nam']};
const cont=a=>a.region==='Americas'?(a.subregion==='South America'?'South America':'North America'):a.region;
const out=play.map(a=>{
  const names=new Set([a.name.common,a.name.official,...(a.altSpellings||[]).filter(s=>s.length>3),...(extra[a.cca3]||[])]);
  return {id:a.cca3==='UNK'?'XK':a.ccn3,c2:a.cca2.toLowerCase(),n:a.name.common,cap:(a.capital||[]).join(', '),ct:cont(a),al:[...names],ll:a.latlng,dot:a.area<3000||a.cca3==='TUV'};
});
fs.writeFileSync('../out/countries.js','const C='+JSON.stringify(out)+';');
const flags={};
for(const a of out){let s=fs.readFileSync('node_modules/flag-icons/flags/4x3/'+a.c2+'.svg','utf8');flags[a.c2]=s.replace(/\s*\n\s*/g,' ').replace(/<!--.*?-->/gs,'');}
fs.writeFileSync('../out/flags.json',JSON.stringify(flags));
const by={};out.forEach(o=>by[o.ct]=(by[o.ct]||0)+1);console.log(out.length,by);
