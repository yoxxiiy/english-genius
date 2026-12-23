const fs=require('fs');
const file='index.html';
let html=fs.readFileSync(file,'utf8');
const moduleText=fs.readFileSync('assessment-module.js','utf8').trim();
const pattern=/<script>\s*\/\* Local reading placement question bank\.[\s\S]*?<\/script>/;
if(!pattern.test(html))throw Error('Assessment script not found');
html=html.replace(pattern,()=>'<script>\n'+moduleText+'\n</script>');
fs.writeFileSync(file,html);
