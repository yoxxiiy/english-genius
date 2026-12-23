const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const files={'/':['index.html','text/html; charset=utf-8'],'/data/vocabulary-data.js':['data/vocabulary-data.js','text/javascript; charset=utf-8'],'/data/SOURCES.md':['data/SOURCES.md','text/plain; charset=utf-8']};
const server=http.createServer((req,res)=>{const f=files[req.url];if(req.method!=='GET'||!f){res.writeHead(404).end();return;}res.setHeader('Content-Type',f[1]);res.setHeader('Cache-Control','no-store');const stream=fs.createReadStream(path.join(__dirname,f[0]));stream.on('error',()=>{if(!res.headersSent)res.writeHead(500);res.end('读取文件失败');});stream.pipe(res);});
if(require.main===module)server.listen(18765,'127.0.0.1',()=>console.log('开发版：http://127.0.0.1:18765/'));
module.exports=server;
