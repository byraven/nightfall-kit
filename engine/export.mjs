// node engine/export.mjs films/<name> → films/<name>/build/<share>/scene.txt for every light that is baked apart; prints their names.
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {prepare,sceneText} from './place.mjs'
const film=pathToFileURL(resolve(process.argv[2])+'/'),{PLACE}=await import(new URL('place.mjs',film)),S=prepare(PLACE),out=new URL('build/',film)
for(const s of ['day',...S.groups]){mkdirSync(new URL(s+'/',out),{recursive:true});writeFileSync(new URL(s+'/scene.txt',out),sceneText(S,s))}
console.log(['day',...S.groups].join(' '))
