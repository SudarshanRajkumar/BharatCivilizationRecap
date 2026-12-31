#!/bin/sh
set -eu
temp=$(mktemp -d)
for n in roads rail; do
 ogr2ogr -f GPKG "$temp/routes.gpkg" public/geo/$n.json -append -nln "$n"
done
ogr2ogr -f MVT "$temp/network" "$temp/routes.gpkg" -dsco MINZOOM=4 -dsco MAXZOOM=6 -dsco COMPRESS=NO
mkdir -p public/network
cp -r "$temp"/network/[456] public/network/
# MapLibre requests even empty tiles. Supply an empty named MVT layer in each gap.
node --input-type=module - <<'JS'
import fs from 'node:fs'
for(let z=4;z<=6;z++){
 let m=2**z
 for(let x=Math.floor(.65*m);x<=Math.floor(.8*m);x++)for(let y=Math.floor(.372*m);y<=Math.floor(.502*m);y++){
 const p='public/network/'+z+'/'+x
 fs.mkdirSync(p,{recursive:true})
 if(!fs.existsSync(p+'/'+y+'.pbf'))fs.writeFileSync(p+'/'+y+'.pbf',Buffer.from('1a090a05726f6164737802','hex'))
 }
}
JS
