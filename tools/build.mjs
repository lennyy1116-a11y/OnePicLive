/* SPDX-License-Identifier: MIT. Offline release build, Node 20+, no packages. */
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {deflateSync} from 'node:zlib';
import {createRequire} from 'node:module';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const read=p=>readFileSync(p,'utf8').replaceAll('\r\n','\n');
const require=createRequire(import.meta.url);
require('../src/rig.js');
require('../src/basis.js');
if(JSON.stringify(OnePic.spec)!==JSON.stringify(OnePic.basis.schema))
  throw Error('Rebuild the topology with tools/make_basis.py first');
const demo=deflateSync(read('assets/mira.svg'),{level:9}).toString('base64');
writeFileSync('src/demo.js','// Generated from assets/mira.svg for offline file:// support.\nOnePic.demo="'+demo+'";\n');
const html=read('index.html')
 .replace('<!doctype html>',()=> '<!doctype html>\n<!--\n'+read('LICENSE')+'-->')
 .replace(/^ +<a id="offline(Help)?".*<\/a>\n/gm,'')
 .replace('<link rel="stylesheet" href="style.css">',()=>'<style>\n'+read('style.css')+'</style>')
 .replace(/<script src="(src\/[a-z]+\.js)(?:\?v=\w+)?"><\/script>/g,(_,path)=>'<script>\n'+read(path).replace(/<\/script/gi,'<\\/script')+'</script>');
if(/<(?:script|link|a) [^>]*(?:src|href)="(?:src|assets|dist)\//.test(html))throw Error('Unexpected external assets');
mkdirSync('dist',{recursive:true});
writeFileSync('dist/OnePicLive.html',html);
console.log('dist/OnePicLive.html',Buffer.byteLength(html),'bytes');
