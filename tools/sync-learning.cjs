const fs=require('fs');let html=fs.readFileSync('index.html','utf8').replace(/\r\n/g,'\n');
const begin='/* BEGIN EMBEDDED LEARNING ENGINE */',end='/* END EMBEDDED LEARNING ENGINE */';
const engine=fs.readFileSync('learning-engine.cjs','utf8').trim();
const embedded=begin+'\n(function(){\n'+engine+'\n})();\n'+end;
if(html.includes(begin))html=html.replace(new RegExp('/\\* BEGIN EMBEDDED LEARNING ENGINE \\*/[\\s\\S]*?/\\* END EMBEDDED LEARNING ENGINE \\*/'),()=>embedded);
else {const needle='  <script>\n  (()=>{';if(!html.includes(needle))throw Error('App script missing');html=html.replace(needle,'  <script>\n'+embedded+'\n  (()=>{');}
fs.writeFileSync('index.html',html);
