import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash, webcrypto} from 'node:crypto';
const source = fs.readFileSync(new URL('../chat.js',import.meta.url),'utf8');
function harness(id='flux3-image-klein') {
  const elements = Object.fromEntries(['imageSize','imageOrientation','imageQuality','imageSampler','imageScheduler','imageEditStrength','imageStatus','imageContentFilter','imageCreativity','imageEditPreservation','imageStyle','imageSourceMode'].map(key=>[key,{value:key==='imageSize'?'native':key==='imageQuality'?'ultra':'',dataset:{},options:[],closest:()=>({hidden:false})}]));
  const catalog={current:{id,available:true,recommended_defaults:{width:id.startsWith('flux3')?4096:2048}},controls:{quality_presets:{ultra:{size:4096},draft:{size:1024}}}};
  const context=vm.createContext({els:elements,crypto:webcrypto,TextEncoder,imageModelCatalog:catalog,imageGenerationSupported:false,activeImageMask:null,Date,Math,Number,Boolean,Error,API_BASE:'https://example.test',activeImageAbortController:null,fetchJsonWithTimeout:async()=>({res:{ok:true},json:catalog}),syncImageSizeControls(){},updateSendState(){},getMode:()=> 'image',setStatus(){},clampNumber:(v,f,min,max)=>Math.max(min,Math.min(max,Number(v)||f)),imageNegativePrompt:()=> 'legacy negatives',prepareImageSourceForEdit:async s=>({image_base64:s.bytes}),loadImageElement:async()=>({naturalWidth:600,naturalHeight:400})});
  vm.runInContext(source.slice(source.indexOf('const IMAGE_STYLE_PROMPTS'), source.indexOf('const IMAGE_CONTENT_FILTER_LABELS')), context);
  for(const name of ['isH3ImageModel','verifyImagePrompt','isFlux3ImageModel','buildStyledImagePrompt','imageModeInstruction','imageDimensions','loadImageCapability','imageRequestForModel','buildImagePayload','buildImageEditPayload']) {
    const code=source.match(new RegExp('(?:async )?function '+name+'\\([^]*?\\n}'));
    assert.ok(code,`missing ${name}`); vm.runInContext(code[0],context);
  }
  return context;
}
test('FLUX 3 discovery selects native 4K and sends only supported generation controls', async()=>{
  const c=harness(); await c.loadImageCapability(); assert.equal(c.imageGenerationSupported,true);
  let dimensions=c.imageDimensions(); assert.equal(dimensions.width,4096); assert.equal(dimensions.height,4096);
  const settings={...dimensions,orientationLabel:'Square',qualityKey:'ultra',creativity:.5,contentRating:'standard',samplerName:'res_multistep',scheduler:'sgm_uniform'};
  let payload=c.buildImagePayload('hoverboard racer',settings,0);
  assert.equal(payload.width,4096);assert.equal(payload.prompt_upsampling,true);
  for(const key of ['negative_prompt','creativity','sampler_name','scheduler','content_rating'])assert.equal(key in payload,false,key);
  c.els.imageSize.value='1024';c.els.imageOrientation.value='landscape'; dimensions=c.imageDimensions();
  payload=c.buildImagePayload('racer',{...settings,...dimensions,qualityKey:'draft'},0);
  assert.equal(payload.width,1024);assert.equal(payload.height,768);assert.equal(payload.quality,'draft');
  const legacy=harness('flux2-klein-9b');assert.equal(legacy.buildImagePayload('racer',settings,0).negative_prompt,'legacy negatives');
});
test('FLUX 3 edits preserve original bytes, source aspect and masked output contract',async()=>{
  const c=harness();const settings={qualityKey:'ultra',editStrength:.2,preservation:'strict',creativity:.5,samplerName:'res_multistep',scheduler:'sgm_uniform'};
  for(const mode of ['edit','restyle','style']) {
    const payload=await c.buildImageEditPayload('make board blue',settings,0,{bytes:'original transparent PNG'},mode);
    assert.equal(payload.image_base64,'original transparent PNG');assert.equal(payload.width,4096);assert.equal(payload.height,2736);
    for(const key of ['negative_prompt','strength','denoise','creativity','preservation'])assert.equal(key in payload,false,key);
  }
  c.activeImageMask={bytes:'original mask PNG'};
  const masked=await c.buildImageEditPayload('board blue',settings,0,{bytes:'original PNG'},'edit');
  assert.equal(masked.mask_base64,'original mask PNG');assert.equal(masked.preserve_unmasked,true);
});

test('FLUX 3 only adds audience guidance when selected', async () => {
  const c = harness();
  const html = fs.readFileSync(new URL('../chat.html', import.meta.url), 'utf8');
  const choices = html.match(/<select id="chatImageContentFilter">([^]*?)<\/select>/)[1];
  const defaults = [...choices.matchAll(/<option value="([^"]+)" selected>/g)];
  assert.equal(defaults.length, 1);
  c.els.imageContentFilter.value = defaults[0][1];
  await c.loadImageCapability();
  const text = 'Paint a sign reading "OPEN  LATE".\nUse cobalt-blue lettering.';
  const settings = {qualityKey:'ultra', styleKey:'none', creativity:0.5, preservation:'strict'};
  const generate = key => c.buildImagePayload(text, {...settings, contentFilterKey:key}, 0).prompt;
  const edit = async key => (await c.buildImageEditPayload(
    text, {...settings, contentFilterKey:key}, 0, {bytes:'original PNG'}, 'edit'
  )).prompt;
  const precise = text + '\nApply every requested change. Keep everything else as in the reference.';
  const initial = c.els.imageContentFilter.value;
  assert.equal(generate(initial), text);
  assert.equal(await edit(initial), precise);
  assert.equal(generate(undefined), text);
  assert.equal(await edit(''), precise);
  assert.match(generate('standard'), /general audience content/);
  assert.match(await edit('teen'), /teen-appropriate content/);
  assert.equal(generate(initial), text);
  assert.equal(await edit(initial), precise);
});

test('FLUX 3 keeps the requested layout and limits precise edits to the requested change', async () => {
  const c = harness();
  const text = 'Replace the headline with "OPEN  LATE".\nMove the sign to the left.';
  const settings = {qualityKey:'ultra', styleKey:'none', creativity:0.5, preservation:'strict', contentFilterKey:'standard'};
  const audience = 'general audience content, no explicit or graphic content';
  assert.equal(c.buildImagePayload(text, settings, 0).prompt, text + '\n' + audience);
  const edit = await c.buildImageEditPayload(text, settings, 0, {bytes:'source'}, 'edit');
  assert.equal(edit.prompt, text + '\nApply every requested change. Keep everything else as in the reference.\n' + audience);
  assert.equal(edit.prompt_upsampling, true);
  const style = c.buildStyledImagePrompt(text, 'style', {...settings, styleKey:'pencil', contentFilterKey:'teen'});
  assert.match(style, /visual style only.*\npencil drawing.*\nteen-appropriate/);
  assert.match(c.buildStyledImagePrompt(text, 'restyle', settings), /Restyle the reference/);
  assert.doesNotMatch(c.buildStyledImagePrompt(text, 'edit', {...settings,preservation:'flexible'}), /Keep everything else/);
});

test('MiniMax H3 keeps text byte-for-byte on generation and masked edits',async()=>{
  const c = harness('minimax-h3-image');
  await c.loadImageCapability();
  assert.equal(c.imageGenerationSupported,true);
  assert.equal(c.els.imageContentFilter.disabled,true);
  assert.equal(c.els.imageStyle.disabled,true);
  const original = '  文 字 “Café” (blue:1.2) {A|B}\n\n' + 'exact  spaces '.repeat(240) + '\nEND  ';
  const settings = {qualityKey:'ultra', styleKey:'pencil', creativity:0.8, preservation:'strict', contentFilterKey:'teen'};
  c.activeImageMask={bytes:'mask'};
  const edit = await c.buildImageEditPayload(original,settings,0,{bytes:'full PNG'},'edit');
  assert.equal(edit.width,4096);
  assert.equal(edit.height,2720);
  assert.equal(edit.preserve_unmasked,true);
  assert.equal(edit.image_base64,'full PNG');
  for (const payload of [edit,c.buildImagePayload(original,settings,0)]) {
    assert.equal(payload.prompt,original);
    assert.equal(payload.model,'minimax-h3-image');
    assert.equal(payload.prompt_upsampling,false);
    for (const key of ['strength','content_rating','creativity','preservation','negative_prompt']) assert.ok(!(key in payload));
    await c.verifyImagePrompt(payload,original);
    assert.equal(payload.prompt_sha256,createHash('sha256').update(original).digest('hex'));
    await assert.rejects(c.verifyImagePrompt(payload,original.trim()),/changed/);
  }
});
