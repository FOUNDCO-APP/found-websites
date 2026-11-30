import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

// Real CameraSheet and UploadStatusProvider run in React Chromium with mocked
// camera media and transport sessions; the real device queue uses Chromium IndexedDB.
// No live services or accounts are used.
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.FOUND_PLAYWRIGHT_MODULE || 'playwright')
const root = fileURLToPath(new URL('../', import.meta.url))
const modules = [], seen = new Map()
const overrides = {
 '@/components/dashboard/AnnotationEditor': 'exports.__esModule=true;exports.default=()=>null;',
 '@/lib/uploadDashboardMedia': `exports.readDashboardUploadContext=async(endpoint)=>{window.contextCalls.push(endpoint);if(window.contextFailure)throw Object.assign(Error("SECRET context"),window.contextFailure);return window.fixtureScope};exports.DashboardUploadError=class extends Error{constructor(category){super('Safe upload error');this.category=category;this.retryable=['connection','timeout','transient'].includes(category);this.retryAfterMs=0}};exports.createDashboardUploadSession=(blob,options)=>{const session={blob,options,runs:0,run(){this.runs++;return new Promise((resolve,reject)=>{this.resolve=resolve;this.reject=reject})}};window.sessions.push(session);return session};`,

}
function bundle(file, name) {
  const key = name && overrides[name] ? name : file
  if (seen.has(key)) return seen.get(key)
  const id = modules.length; seen.set(key, id); modules.push(null)
  let code = name && overrides[name] ? overrides[name] : fs.readFileSync(file, 'utf8')
  if (process.env.FOUND_CAMERA_SWAPPED_NEGATIVE && file.endsWith('cameraRecordingProfile.ts')) code=code.replace('width: { ideal: 1920 }, height: { ideal: 1080 },', 'width: { ideal: _portrait ? 1080 : 1920 }, height: { ideal: _portrait ? 1920 : 1080 },').replace('aspectRatio: { ideal: 16 / 9 }','aspectRatio: { ideal: _portrait ? 9 / 16 : 16 / 9 }')
  if (/\.tsx?$/.test(file) && !(name && overrides[name])) code = ts.transpileModule(code, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText
  const deps = {}
  for (const match of code.matchAll(/require\(["']([^"']+)["']\)/g)) {
    const spec = match[1]
    const local = spec.startsWith('@/') ? ['.ts', '.tsx'].map(ext => path.join(root, 'src', `${spec.slice(2)}${ext}`)).find(fs.existsSync) : null
    const target = overrides[spec] ? spec : local
      ? local
      : require.resolve(spec, { paths: [path.dirname(file), root] })
    deps[spec] = bundle(target, spec)
  }
  modules[id] = `${id}:[function(require,module,exports){${code}\n},${JSON.stringify(deps)}]`
  return id
}

const react = bundle(require.resolve('react'))
const client = bundle(require.resolve('react-dom/client'))
const camera = bundle(path.join(root, 'src/components/dashboard/CameraSheet.tsx'))
const provider = bundle(path.join(root, 'src/components/dashboard/UploadStatusProvider.tsx'))
// This fixture renders CameraSheet directly; no substitute camera handlers.

// App handlers are never copied or replaced. Fault injection is confined to browser APIs.
const script = `const process={env:{NODE_ENV:'production'}};const modules={${modules.join(',')}},cache={};function load(id){if(cache[id])return cache[id].exports;const module=cache[id]={exports:{}};const [fn,deps]=modules[id];fn(name=>load(deps[name]),module,module.exports);return module.exports;}
const R=load(${react}),e=R.createElement;
window.sessions=[];window.recorders=[];window.contextCalls=[];window.fixtureScope={accountId:'account-a',companyId:'company-a'};window.fixtureClosed=0;
Object.defineProperty(navigator,'permissions',{value:{query:async()=>({state:'granted'})}});
// Delivered settings, preview and physical pose are independent fixture inputs.
window.constraints=[];window.settings={width:1920,height:1080,frameRate:30};window.frames={width:1080,height:1920};window.physicalPortrait=true;
window.syncDimensions=(notify=true)=>document.querySelectorAll('video[data-fixture-stream]').forEach(v=>{for(const key of ['width','height'])Object.defineProperty(v,key==='width'?'videoWidth':'videoHeight',{value:window.frames[key],configurable:true});if(notify)v.dispatchEvent(new Event('resize'))});
window.deliverFrame=(frame,settings,notify=true)=>{window.frames={...frame};if(settings)window.settings={...settings};window.syncDimensions(notify)};
const track={readyState:'live',stop(){},getCapabilities(){return {}},getSettings(){return {...window.settings}},async applyConstraints(value){window.constraints.push(value);if(window.hangConstraints)await new Promise(resolve=>window.releaseConstraints=resolve);
 // Explicit synthetic iOS preset trap: swapped ideals select a wide crop.
 // Otherwise dimensions come only from the controlled physical/frame inputs.
 if(value.width?.ideal===1080&&value.height?.ideal===1920)window.deliverFrame({width:1920,height:1080});
 window.syncDimensions()}};const stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{const freshTrack={...track};window.mediaRequests=(window.mediaRequests||0)+1;return {getTracks:()=>[freshTrack],getVideoTracks:()=>[freshTrack]}}}});
Object.defineProperty(HTMLMediaElement.prototype,'srcObject',{set(){setTimeout(()=>{this.dataset.fixtureStream='true';Object.defineProperty(this,'readyState',{value:2,configurable:true});window.syncDimensions();this.dispatchEvent(new Event('loadedmetadata'))},20)}});
const scene=document.createElement('canvas');scene.width=64;scene.height=32;scene.getContext('2d').fillRect(0,0,32,32);
const nativeContext=HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext=function(...args){const ctx=nativeContext.apply(this,args);const draw=ctx.drawImage.bind(ctx);ctx.drawImage=(image,...values)=>draw(image instanceof HTMLVideoElement?scene:image,...values);return ctx};
// Frame progress is driven by a clock, never fabricated by reading a getter.
window.advanceFrames=true;window.fixtureHidden=false;
Object.defineProperty(document,'visibilityState',{get:()=>window.fixtureHidden?'hidden':'visible',configurable:true});
Object.defineProperty(document,'hidden',{get:()=>window.fixtureHidden,configurable:true});
window.fixtureOrientation=new EventTarget();window.fixtureOrientation.type='portrait-primary';window.fixtureOrientation.angle=0;
Object.defineProperty(screen,'orientation',{value:window.fixtureOrientation,configurable:true});
window.turnPhone=landscape=>{window.physicalPortrait=!landscape;window.fixtureOrientation.type=landscape?'landscape-primary':'portrait-primary';window.fixtureOrientation.angle=landscape?90:0;if(window.orientationApi==='legacy'){window.orientation=landscape?90:0;window.dispatchEvent(new Event('orientationchange'))}else if(window.orientationApi==='viewport'){window.dispatchEvent(new Event('resize'))}else{window.fixtureOrientation.dispatchEvent(new Event('change'));window.dispatchEvent(new Event('orientationchange'))}};
window.setHidden=hidden=>{window.fixtureHidden=hidden;document.dispatchEvent(new Event('visibilitychange'))};
const nativeRVFC=HTMLVideoElement.prototype.requestVideoFrameCallback,nativeCancelRVFC=HTMLVideoElement.prototype.cancelVideoFrameCallback,nativeQuality=HTMLVideoElement.prototype.getVideoPlaybackQuality;
let frameCallbackId=0;const frameCallbacks=new Map();
HTMLVideoElement.prototype.requestVideoFrameCallback=function(callback){if(!this.dataset.fixtureStream)return nativeRVFC.call(this,callback);const id=++frameCallbackId;frameCallbacks.set(id,{video:this,callback});return id};
HTMLVideoElement.prototype.cancelVideoFrameCallback=function(id){if(this.dataset.fixtureStream)frameCallbacks.delete(id);else nativeCancelRVFC.call(this,id)};
HTMLVideoElement.prototype.getVideoPlaybackQuality=function(){return this.dataset.fixtureStream?{totalVideoFrames:this.fixtureFrames||0,droppedVideoFrames:0,corruptedVideoFrames:0,creationTime:performance.now()}:nativeQuality.call(this)};
setInterval(()=>{if(!window.advanceFrames||window.fixtureHidden)return;for(const video of document.querySelectorAll('video[data-fixture-stream]')){video.fixtureFrames=(video.fixtureFrames||0)+1;video.fixtureTime=(video.fixtureTime||0)+.04;Object.defineProperty(video,'currentTime',{value:video.fixtureTime,configurable:true});for(const [id,item] of [...frameCallbacks])if(item.video===video){frameCallbacks.delete(id);item.callback(performance.now(),{mediaTime:video.fixtureTime,presentedFrames:video.fixtureFrames,width:video.videoWidth,height:video.videoHeight,expectedDisplayTime:performance.now(),presentationTime:performance.now(),processingDuration:0})}}},40);
const nativeBlob=HTMLCanvasElement.prototype.toBlob;window.encodes=[];
HTMLCanvasElement.prototype.toBlob=function(callback,...args){if(window.throwEncoder){window.throwEncoder=false;throw new Error('Synthetic encoder exception')}if(window.delayEncoder){const canvas=this;window.encodes.push(()=>nativeBlob.call(canvas,callback,...args));return}return nativeBlob.call(this,callback,...args)};
window.fixtureScene=scene;window.fixtureSceneReady=Promise.resolve();
const NativeRecorder=window.MediaRecorder;
window.fixtureVideoReady=window.fixtureSceneReady.then(()=>new Promise((resolve,reject)=>{
 const stream=window.fixtureScene.captureStream(0),track=stream.getVideoTracks()[0],chunks=[],recorder=new NativeRecorder(stream,{mimeType:'video/webm'});
 recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)};
 recorder.onerror=()=>{stream.getTracks().forEach(track=>track.stop());reject(Error('Fixture recorder failed'))};
 recorder.onstart=()=>{let frame=0;const draw=()=>{const ctx=window.fixtureScene.getContext('2d');ctx.save();ctx.fillStyle=frame%2?'#bba68a':'#bca78b';ctx.fillRect(0,0,2,2);ctx.restore();track.requestFrame();if(++frame<4)setTimeout(draw,75);else setTimeout(()=>recorder.stop(),100)};draw()};
 recorder.onstop=()=>{stream.getTracks().forEach(track=>track.stop());const blob=new Blob(chunks,{type:'video/webm'}),video=document.createElement('video'),url=URL.createObjectURL(blob);let settled=false;const done=error=>{if(settled)return;settled=true;clearTimeout(timeout);video.removeAttribute('src');video.load();URL.revokeObjectURL(url);if(error)reject(error);else{window.fixtureVideoBlob=blob;window.fixtureVideoDecoded=true;resolve(blob)}};const timeout=setTimeout(()=>done(Error('Fixture WebM decode timed out')),10000);video.muted=true;video.preload='auto';video.onloadeddata=()=>done(video.videoWidth>0&&video.videoHeight>0?null:Error('Fixture video has no decoded frame'));video.onerror=()=>done(Error('Fixture WebM is not decodable'));video.src=url;video.load()};
 recorder.start();
}));
class Recorder{static isTypeSupported(mime){return mime==='video/webm'}state='inactive';constructor(stream,options={}){this.stream=stream;this.options=options;this.mimeType=options.mimeType||'video/webm';this.videoBitsPerSecond=options.videoBitsPerSecond;this.audioBitsPerSecond=options.audioBitsPerSecond;window.recorders.push(this)}start(){this.state='recording'}stop(){this.state='inactive';window.finishRecording=async()=>{this.ondataavailable({data:await window.fixtureVideoReady});this.onstop()};if(!window.deferRecording)window.finishRecording()}}
window.MediaRecorder=Recorder;

function Harness(){const [open,setOpen]=R.useState(true);window.unmountCamera=()=>setOpen(false);window.openCamera=()=>setOpen(true);window.queueStatus=load(${provider}).useUploadStatus();return open?e(load(${camera}).default,{pendingAlbumId:'job-a',onUploaded:()=>{},onClose:()=>{window.fixtureClosed++;setOpen(false)}}):null}
const reactRoot=load(${client}).createRoot(document.getElementById('root'));window.renderIdentity=identity=>reactRoot.render(e(load(${provider}).default,{...identity,key:JSON.stringify(identity)},e(Harness)));window.renderIdentity(window.fixtureScope);`
const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;font-family:system-ui,sans-serif;background:#080A09}*{box-sizing:border-box}button{font:inherit}button:disabled{opacity:.45}</style><div id="root"></div><script>'+script.replace(/<\/script/gi,'<\\/script')+'</script>')})
let browser,context,page
const errors=[]
const deadline=setTimeout(()=>{console.error('FAIL camera readiness deadline');process.exit(1)},120000)
const mode=name=>page.getByRole('button',{name,exact:true})
const selected=async name=>assert.equal(await mode(name).getAttribute('aria-pressed'),'true',`${name} must be selected`)
const ready=async name=>{await page.getByRole('button',{name,exact:true}).waitFor();await page.waitForFunction(label=>!document.querySelector('button[aria-label="'+label+'"]').disabled,name)}
const fresh=async(api='screen')=>{await context?.close();context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});page=await context.newPage();page.setDefaultTimeout(12000);page.on('pageerror',error=>errors.push(error.message));await page.goto('http://127.0.0.1:'+server.address().port);await ready('Take photo');await page.waitForFunction(()=>window.queueStatus.queueReady);await page.evaluate(api=>{window.orientationApi=api;if(api!=='screen')Object.defineProperty(screen,'orientation',{value:undefined,configurable:true});if(api==='legacy')Object.defineProperty(window,'orientation',{value:0,writable:true,configurable:true})},api)}
const beginStill=async()=>{await page.evaluate(()=>window.delayEncoder=true);await page.getByRole('button',{name:'Take photo',exact:true}).click();assert.equal(await page.evaluate(()=>window.encodes.length),1)}
const finishStill=()=>page.evaluate(()=>window.encodes.shift()())
const waitLabel=async()=>{await page.getByRole('status').filter({hasText:/prepar|finish|saving|switch|wait/i}).first().waitFor()}
const retained=()=>page.waitForFunction(()=>window.queueStatus.queueRows.length===1 && window.queueStatus.queueRows[0].state!=='saving')
const visualOnly=process.env.FOUND_CAMERA_STOP_VISUAL_ONLY==='1'
const visualDir=path.join(root,'.billing-audits/camera-upload');fs.mkdirSync(visualDir,{recursive:true})
const visualSizes=[[320,568,16,'320'],[390,844,24,'390-large'],[844,390,24,'844-landscape-large']]
const controlGeometry=async label=>{
 const control=page.getByRole('button',{name:label,exact:true});await control.scrollIntoViewIfNeeded()
 const result=await control.evaluate(button=>{const b=button.getBoundingClientRect(),status=document.querySelector('[data-camera-status-slot]'),s=status?.getBoundingClientRect();return {reachable:b.left>=-.5&&b.right<=innerWidth+.5&&b.top>=-.5&&b.bottom<=innerHeight+.5,target:b.width>=44&&b.height>=44,overlap:s?Math.min(b.right,s.right)-Math.max(b.left,s.left)>.5&&Math.min(b.bottom,s.bottom)-Math.max(b.top,s.top)>.5:false}})
 assert.equal(result.reachable,true,label+' must be reachable after scrolling');assert.equal(result.target,true);assert.equal(result.overlap,false,'Status must not overlap '+label)
}
const stoppedVisuals=async phase=>{
 for(const [width,height,font,name] of visualSizes){
  await page.setViewportSize({width,height});await page.evaluate(font=>document.documentElement.style.fontSize=font+'px',font)
  const status=page.getByRole('status',{name:'Camera upload status',exact:true})
  await status.filter({hasText:phase==='saving'?/Recording stopped.*Saving…/:/Recording stopped.*Finishing video…/}).waitFor()
  await page.getByRole('status',{name:'Video framing',exact:true}).filter({hasText:'16:9 · Landscape'}).waitFor()
  await controlGeometry('Record video')
  assert.equal(await status.evaluate(el=>{const r=el.getBoundingClientRect();return r.left>=-.5&&r.right<=innerWidth+.5&&el.scrollWidth<=el.clientWidth+1}),true,'Stopped status must wrap within viewport')
  await page.screenshot({path:path.join(visualDir,'phone-led-stopped-'+name+(phase==='saving'?'':'-finalizing')+'.png')})
 }
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>document.documentElement.style.fontSize='16px')
}

try {
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 browser=await chromium.launch({headless:true,...(process.env.FOUND_BROWSER_EXECUTABLE?{executablePath:process.env.FOUND_BROWSER_EXECUTABLE}:{})})

 if(!visualOnly){
 await fresh();await beginStill();await mode('video').click();await waitLabel();await selected('photo');await finishStill();await ready('Record video');await selected('video');await retained()
 // Exercise the reported sequence through actual recording handlers, not just readiness.
 const photoId=await page.evaluate(()=>window.queueStatus.queueRows[0].id)
 await page.getByRole('button',{name:'Record video',exact:true}).click()
 await page.getByRole('button',{name:'Stop recording',exact:true}).click()
 await page.waitForFunction(()=>window.queueStatus.queueRows.length===2 && window.queueStatus.queueRows.every(row=>row.localSaved))
 const originals=await page.evaluate(async photoId=>{
  const hash=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('')
  const expected=new Map(await Promise.all(window.queueStatus.queueRows.map(async row=>[row.id,{id:row.id,type:row.blob.type,bytes:row.blob.size,digest:await hash(await row.blob.arrayBuffer())}])))
  const values=await new Promise((resolve,reject)=>{const request=indexedDB.open('found-device-captures-v1');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('runtime','readonly'),read=tx.objectStore('runtime').getAll();tx.oncomplete=()=>{db.close();resolve(read.result)};tx.onerror=()=>reject(tx.error)}})
  for(const row of expected.values()){
   const metadata=values.find(value=>value.id===row.id && value.active)
   const payload=values.find(value=>value.id===row.id && value.bytes instanceof ArrayBuffer)
   if(!metadata?.localSaved || !payload || payload.bytes.byteLength!==row.bytes || await hash(payload.bytes)!==row.digest)throw Error('Original bytes not durably retained')
  }
  const video=[...expected.values()].find(row=>row.type.startsWith('video/'))
  return {count:expected.size,photoRetained:expected.has(photoId),videoBytes:video?.bytes,videoMatches:video?.digest===await hash(await window.fixtureVideoBlob.arrayBuffer())}
 },photoId)
 assert.equal(originals.count,2);assert.equal(originals.photoRetained,true);assert.ok(originals.videoBytes>0);assert.equal(originals.videoMatches,true)
 await page.getByRole('button',{name:'Review captures',exact:true}).click()
 await page.locator('[data-camera-review-status]').filter({hasText:'Check video framing'}).waitFor()
 assert.equal(await page.evaluate(()=>window.queueStatus.queueRows.length),2)
 console.log('PASS delayed actual toBlob -> Video -> Record -> Stop: both originals committed; decoded wide-playback mismatch warns without dropping originals')
 await fresh();await beginStill();await mode('video').click();await mode('photo').click();await finishStill();await retained();await selected('photo');assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).count(),0)
 console.log('PASS selecting Photo cancels pending Video intent')
 await fresh();await beginStill();await mode('video').click();await mode('photo').click();await mode('video').click();await finishStill();await ready('Record video');await selected('video');await retained()
 console.log('PASS repeated mode requests: last requested destination wins')
 await fresh();await beginStill();await mode('video').click();await page.getByRole('button',{name:'Close camera',exact:true}).click();await page.getByRole('dialog').waitFor();assert.equal(await page.evaluate(()=>window.fixtureClosed),0);await page.getByRole('button',{name:'Keep camera open',exact:true}).click();await finishStill();await retained()
 console.log('PASS close during encoding protects pending original')
 await fresh();await beginStill();await mode('video').click();await page.evaluate(()=>window.unmountCamera());await page.locator('.found-camera').waitFor({state:'detached'});await finishStill();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));assert.equal(await page.locator('.found-camera').count(),0);assert.equal(await page.evaluate(()=>window.queueStatus.queueRows.length),0);assert.equal(await page.evaluate(()=>window.sessions.length),0)
 console.log('PASS late encoder callback after unmount cannot resurrect camera or enqueue capture')
 await fresh();await beginStill();await mode('video').click();await page.evaluate(()=>window.renderIdentity({accountId:'account-b',companyId:'company-b'}));await ready('Take photo');await page.waitForFunction(()=>window.queueStatus.companyId==='company-b' && window.queueStatus.queueReady);await finishStill();await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));await selected('photo');assert.equal(await page.evaluate(()=>window.queueStatus.queueRows.length),0);assert.equal(await page.evaluate(()=>window.sessions.length),0)
 console.log('PASS account/company scope replacement: old encoder callback cannot enqueue or switch new camera')
 await fresh();await page.evaluate(()=>window.throwEncoder=true);await page.getByRole('button',{name:'Take photo',exact:true}).click();await page.getByRole('status').filter({hasText:'Photo couldn’t be taken. Try again.'}).waitFor();await mode('video').click();await ready('Record video');await selected('video');assert.equal(await page.evaluate(()=>window.queueStatus.queueRows.length),0)
 console.log('PASS synchronous encoder exception clears readiness guard and permits Video')
 // Settings are independent of geometry; only advancing exact-ratio frames authorize capture.
 await fresh();await mode('video').click();await ready('Record video');await selected('video')
 assert.deepEqual(await page.evaluate(()=>({settings:[window.settings.width,window.settings.height],frame:[window.frames.width,window.frames.height]})),{settings:[1920,1080],frame:[1080,1920]})
 assert.equal(await page.evaluate(()=>window.constraints.some(c=>c.width?.ideal===1920&&c.height?.ideal===1080&&c.aspectRatio?.ideal===16/9&&c.frameRate?.ideal===30)),true)
 assert.equal(await page.getByRole('button',{name:/^Format/}).count(),0,'Video shape is read-only, not a Format selector')
 await page.getByRole('status',{name:'Video framing',exact:true}).filter({hasText:'9:16 · Portrait'}).waitFor()
 console.log('PASS phone-led portrait entry from advancing delivered frames despite landscape sensor settings')
 await fresh();await page.evaluate(()=>{window.turnPhone(true);window.deliverFrame({width:1920,height:1080},{width:1080,height:1920,frameRate:30})});await mode('video').click();await ready('Record video')
 assert.equal(await page.getByRole('button',{name:/^Format/}).count(),0)
 await page.getByRole('status',{name:'Video framing',exact:true}).filter({hasText:'16:9 · Landscape'}).waitFor()
 console.log('PASS phone-led landscape entry despite portrait sensor settings')
 // Preserve remote coverage of browser APIs, without letting those APIs dictate
 // delivered video geometry. This also covers missing Screen Orientation on iOS.
 for(const api of ['screen','legacy','viewport']){
  await fresh(api);await page.evaluate(()=>window.deliverFrame({width:1920,height:1080}));await mode('video').click();await ready('Record video')
  await page.getByRole('status',{name:'Video framing',exact:true}).filter({hasText:'16:9 · Landscape'}).waitFor()
  await page.evaluate(()=>{window.advanceFrames=false;window.turnPhone(true);window.turnPhone(false);window.turnPhone(true)})
  await page.waitForFunction(()=>document.querySelector('[aria-label="Record video"]').disabled)
  await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,650)))
  assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true,api+' rotation cannot certify frozen frames')
  await page.evaluate(()=>{window.deliverFrame({width:1080,height:1920});window.advanceFrames=true});await ready('Record video')
  await page.getByRole('status',{name:'Video framing',exact:true}).filter({hasText:'9:16 · Portrait'}).waitFor()
  assert.equal(await page.getByRole('button',{name:/^Format/}).count(),0)
 }
 console.log('PASS screen/legacy/viewport rotation rechecks only; rapid turns, frozen rejection and screen/frame disagreement')
 await fresh();await mode('video').click();await ready('Record video')
 await page.evaluate(()=>{window.advanceFrames=false;window.turnPhone(false);window.deliverFrame({width:1080,height:1920})})
 await page.waitForFunction(()=>document.querySelector('[aria-label="Record video"]').disabled)
 await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,700)))
 assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true,'Static dimensions are not proof of frame advancement after a turn')
 await page.evaluate(()=>window.advanceFrames=true);await ready('Record video')
 console.log('PASS turn invalidates old readiness until settled advancing frames arrive')
 await page.evaluate(()=>{window.setHidden(true);window.advanceFrames=false;window.setHidden(false)})
 await page.waitForFunction(()=>document.querySelector('[aria-label="Record video"]').disabled)
 await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,700)))
 assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true)
 await page.evaluate(()=>window.advanceFrames=true);await ready('Record video')
 console.log('PASS resume invalidates readiness and requires new frame advancement')
 await page.evaluate(()=>window.deliverFrame({width:1080,height:1440},{width:1080,height:1920,frameRate:30}))
 await page.waitForFunction(()=>document.querySelector('[aria-label="Record video"]').disabled)
 await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,900)))
 assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true,'3:4 must not qualify as 9:16')
 const beforeRecorders=await page.evaluate(()=>window.recorders.length)
 await page.getByRole('button',{name:'Record video',exact:true}).evaluate(button=>button.click())
 assert.equal(await page.evaluate(()=>window.recorders.length),beforeRecorders)
 console.log('PASS strict frame ratio rejects advancing 3:4 despite portrait track settings')
 await page.evaluate(()=>{window.deliverFrame({width:1080,height:1920});setTimeout(()=>window.deliverFrame({width:1080,height:1440}),150)})
 await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,900)))
 assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true)
 await page.evaluate(()=>{window.deliverFrame({width:1080,height:1440});setTimeout(()=>window.deliverFrame({width:1080,height:1920}),150)})
 await ready('Record video')
 console.log('PASS delayed geometry flips settle on final advancing frame, not first observation')
 await page.evaluate(()=>window.deliverFrame({width:1080,height:1440}));await mode('photo').click();await ready('Take photo')
 await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,650)));await selected('photo')
 await mode('video').click();await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,900)))
 assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true)
 console.log('PASS stale prior-mode result cannot authorize subsequent invalid-ratio video')
 }
 for(const stopTrigger of (visualOnly?['turn']:['turn','poll','resume-manual'])){
 await fresh();await mode('video').click();await ready('Record video');await page.evaluate(()=>window.deferRecording=true)
 await page.getByRole('button',{name:'Record video',exact:true}).click();await page.getByRole('button',{name:'Stop recording',exact:true}).waitFor()
 if(stopTrigger==='turn'){
  for(const [width,height,font] of visualSizes){await page.setViewportSize({width,height});await page.evaluate(font=>document.documentElement.style.fontSize=font+'px',font);await controlGeometry('Stop recording')}
  await page.setViewportSize({width:390,height:844});await page.evaluate(()=>document.documentElement.style.fontSize='16px')
 }
 if(stopTrigger==='turn')await page.evaluate(()=>{window.turnPhone(true);window.deliverFrame({width:1920,height:1080})})
 if(stopTrigger==='poll')await page.evaluate(()=>window.deliverFrame({width:1920,height:1080},undefined,false))
 if(stopTrigger==='resume-manual'){
  await page.evaluate(()=>{window.setHidden(true);window.setHidden(false)})
  assert.equal(await page.getByRole('button',{name:'Stop recording',exact:true}).count(),1,'Same-geometry resume does not stop the existing recording')
  await page.getByRole('button',{name:'Stop recording',exact:true}).click()
 }
 await page.getByRole('button',{name:'Stop recording',exact:true}).waitFor({state:'detached'})
 assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true)
 assert.equal(await page.evaluate(()=>window.recorders.length),1)
 assert.equal(await page.evaluate(()=>window.queueStatus.queueRows.length),0,'Stopping does not claim the original is already saved')
 assert.equal(await page.getByRole('status').filter({hasText:/saved/i}).count(),0,'Stop guidance must not falsely claim Saved')
 if(stopTrigger==='turn'){
  await stoppedVisuals('finalizing')
  await page.evaluate(()=>{const queue=window.queueStatus.deviceQueue,enqueue=queue.enqueue.bind(queue);queue.enqueue=(...args)=>new Promise(resolve=>window.releaseVisualSave=()=>resolve(enqueue(...args)))})
  await page.evaluate(()=>window.finishRecording());await stoppedVisuals('saving');await page.evaluate(()=>window.releaseVisualSave())
 }else await page.evaluate(()=>window.finishRecording())
 await retained();await ready('Record video')
 const proof=await page.evaluate(async()=>{const row=window.queueStatus.queueRows[0],original=await window.fixtureVideoReady;const hash=async blob=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).join(',');return {localSaved:row.localSaved,bytes:row.blob.size,equal:await hash(row.blob)===await hash(original),count:window.recorders.length}})
 assert.equal(proof.localSaved,true);assert.ok(proof.bytes>0);assert.equal(proof.equal,true);assert.equal(proof.count,1,'Geometry recovery must never auto-start recording')
 await page.getByRole('status',{name:'Video framing',exact:true}).filter({hasText:stopTrigger==='resume-manual'?'9:16 · Portrait':'16:9 · Landscape'}).waitFor()
 console.log('PASS '+stopTrigger+': stop once, finalize exact original, fresh measured readiness; no false Saved or auto-restart')
 }
 if(!visualOnly){
 for(const channel of ['quality','time']){
  await fresh();await page.evaluate(channel=>{HTMLVideoElement.prototype.requestVideoFrameCallback=undefined;if(channel==='time')HTMLVideoElement.prototype.getVideoPlaybackQuality=undefined},channel)
  await mode('video').click();await ready('Record video')
  await page.evaluate(()=>{window.advanceFrames=false;window.setHidden(true);window.setHidden(false)})
  await page.waitForFunction(()=>document.querySelector('[aria-label="Record video"]').disabled)
  await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,700)))
  assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true)
  await page.evaluate(()=>window.advanceFrames=true);await ready('Record video')
 }
 console.log('PASS playback-quality and currentTime fallbacks require independently advancing delivery after resume')
 for(const lifecycle of ['mode','close','scope']){
  await fresh();await mode('video').click();await ready('Record video');await page.evaluate(()=>window.advanceFrames=false)
  await page.getByRole('button',{name:'Record video',exact:true}).click()
  if(lifecycle==='mode'){await mode('photo').click();await ready('Take photo')}
  if(lifecycle==='close'){await page.getByRole('button',{name:'Close camera',exact:true}).click();await page.locator('.found-camera').waitFor({state:'detached'})}
  if(lifecycle==='scope'){await page.evaluate(()=>window.renderIdentity({accountId:'account-b',companyId:'company-b'}));await ready('Take photo')}
  await page.evaluate(()=>window.advanceFrames=true)
  await page.evaluate(()=>new Promise(resolve=>setTimeout(resolve,700)))
  assert.equal(await page.evaluate(()=>window.recorders.length),0,'Late verification must not record after '+lifecycle)
  assert.equal(await page.evaluate(()=>window.queueStatus.queueRows.length),0)
 }
 console.log('PASS fresh Record verification cannot auto-start after mode change, close or account/company replacement')
 for(const shape of ['16:9','4:3','1:1']){
  await fresh();await page.getByRole('button',{name:/^Format/}).click()
  await page.getByRole('dialog',{name:'Camera format'}).getByRole('button',{name:shape,exact:true}).click()
  await mode('video').click();await ready('Record video')
  await page.evaluate(()=>{window.turnPhone(true);window.deliverFrame({width:1920,height:1080})});await ready('Record video')
  await mode('photo').click();await ready('Take photo')
  await page.getByRole('button',{name:/^Format/}).click()
  assert.equal(await page.getByRole('dialog',{name:'Camera format'}).getByRole('button',{name:shape,exact:true}).getAttribute('aria-pressed'),'true')
  if(shape!=='1:1')assert.equal(await page.getByRole('dialog',{name:'Camera format'}).getByRole('button',{name:'Portrait',exact:true}).getAttribute('aria-pressed'),'true','Video phone turns must not rewrite photo orientation')
 }
 console.log('PASS all three photo Frame choices survive Video entry/phone turn/return')
 await fresh();await page.evaluate(()=>window.hangConstraints=true);await mode('video').click();await page.getByRole('button',{name:'Restart camera',exact:true}).waitFor();await page.getByRole('status').filter({hasText:'Camera isn’t ready. Try restarting it.'}).waitFor();assert.equal(await page.getByRole('button',{name:'Record video',exact:true}).isDisabled(),true);await page.evaluate(()=>{window.hangConstraints=false;window.releaseConstraints?.()});await page.getByRole('button',{name:'Restart camera',exact:true}).click();await ready('Record video');assert.equal(await page.evaluate(()=>window.mediaRequests),2);
 console.log('PASS hanging constraints reach visible bounded failure and cannot authorize recording')
 }
 assert.deepEqual(errors,[],'no uncaught React/browser errors')
} finally {await context?.close();await browser?.close();await new Promise(resolve=>server.close(resolve));clearTimeout(deadline)}
