const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const root = path.resolve(__dirname, '..');
const server = http.createServer((req, res) => {
  const file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  try {
    res.setHeader('Content-Type', /\.m?js$/.test(file) ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
    res.end(fs.readFileSync(file));
  } catch { res.statusCode = 404; res.end('missing'); }
});
(async () => {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({headless:true});
  try {
    for (const viewport of [{width:1365,height:900}, {width:390,height:844}]) {
      const page = await browser.newPage({viewport});
      const errors = []; page.on('pageerror', error => errors.push(error.message));
      const requests = [];
      const sourceImage = await page.evaluate(() => { const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1; return canvas.toDataURL(); });
      const modelBytes = Buffer.from('glTF fixture');
      const modelHash = require('node:crypto').createHash('sha256').update(modelBytes).digest('hex');
      const modelPath = '/api/artifacts/10000000-0000-0000-0000-000000000001/content';
      let corruptDownload = false;
      const saved = {id:'saved-warriors',title:'Saved Warriors schedule',retention:'30_days',version:1,messages:[
        {role:'user',content:'What are the Warriors first five games?'},
        {role:'assistant',content:'The saved schedule uses US ET.',artifacts:[{format:'glb',kind:'3d',size_bytes:modelBytes.length,sha256:modelHash,content_url:modelPath}],images:[{filename:'schedule.png',url:'/api/image/view?filename=schedule.png'}],web_context:{query:'Warriors opening five schedule',sources:[
          {index:1,title:'Official saved schedule',url:'https://www.nba.com/warriors/schedule'},
        ]}},
      ]};
      await page.route('**/api/**', async route => {
        const pathname = new URL(route.request().url()).pathname;
        let data = {ok:true};
        if (pathname.endsWith(modelPath.slice(4))) return route.fulfill({contentType:'model/gltf-binary',body:corruptDownload ? Buffer.alloc(modelBytes.length) : modelBytes});
        if (pathname.endsWith('/image/view')) return route.fulfill({status:200,contentType:'image/png',body:Buffer.from(sourceImage.split(',')[1],'base64')});
        if (pathname.endsWith('/chat/models')) data = {ok:true,data:{data:[{id:'fixture-model',name:'Fixture model'}]},default_model:'fixture-model',capabilities:{vision:{available:true}}};
        else if (pathname.endsWith('/agent.json')) data = {agent_integration:{chat:{optional_request_field:'agent',enabled_value:{enabled:true}},streaming:{safe_event_names:['agent_step','tool_result']},guarantees:{hidden_reasoning_in_trace:false,shell_access:false}}};
        else if (pathname.endsWith('/web-search/health')) data = {ok:true,data:{available:true,default_enabled:true,research_available:true,unmetered_available:true,fetch_modes:{direct:true}}};
        else if (pathname.endsWith('/conversations')) data = {ok:true,conversations:[saved],preferences:{retention:'none'}};
        else if (pathname.endsWith('/conversations/saved-warriors')) {
          if (route.request().method() === 'PUT') Object.assign(saved, route.request().postDataJSON());
          data = {ok:true,conversation:saved};
        }
        else if (pathname.endsWith('/projects')) data = {ok:true,projects:[]};
        else if (pathname.endsWith('/jobs')) data = {ok:true,jobs:[]};
        else if (pathname === '/api/private/v3.0/jobs/media-results/tts/generations/voice-123') {
          assert.equal(route.request().headers()['x-token-gen-api-version'], '3.0');
          data = {ok:true,job:{id:'voice-123',status:'COMPLETED',audio_url:'/api/tts/generations/voice-123/audio'}};
        } else if (pathname.endsWith('/chat/stream')) {
          const payload = route.request().postDataJSON();
          const usesTools = ['auto','agent'].includes(payload.metadata.requested_mode);
          assert.equal(pathname, usesTools ? '/api/private/projects/chat/stream' : '/api/chat/stream');
          requests.push(payload);
          const context = {provider:'searxng',fetch_mode:'direct',query:'Warriors schedule',research:{enabled:true,pages_with_full_text:2,chunks_selected:30,locally_compacted:true},sources:[
            {index:1,title:'Official schedule',url:'https://www.nba.com/team/1610612744/warriors/schedule',fetched:true,extraction_method:'trafilatura',content_coverage:'complete'},
            {index:2,title:'Schedule details',url:'https://example.com/details',fetched:true,content_coverage:'partial'},
            {index:3,title:'Search preview',url:'https://example.com/preview',fetched:false,content_coverage:'snippet_only'},
          ],warnings:['The unmetered balanced SearXNG service performed the search directly.','Local embedding was unavailable; research evidence used lexical ranking.','[3] The page could not be read; only its search snippet is available.']};
          const events = requests.length === 2
            ? [{type:'tool_result',tool:'generate_speech',status:'ok',call_id:'voice-call',elapsed_ms:10},
               {agent_artifacts:[{tool:'generate_speech',job_id:'voice-123',poll_url:'/api/tts/generations/voice-123'}]}]
            : [{type:'web_context',data:context},{choices:[{delta:{content:'The opening schedule is available here [1].'},finish_reason:'stop'}]}];
          if (requests.length === 2) events.push({error:{message:'Later step failed'}});
          return route.fulfill({status:200,contentType:'text/event-stream',body:events.map(event=>'data: '+JSON.stringify(event)+'\n\n').join('')+'data: [DONE]\n\n'});
        }
        await route.fulfill({status:200,json:data});
      });
      // Hold the first answer after a real SSE progress event so the pending UI is observable.
      await page.addInitScript(() => {
        const realFetch = window.fetch.bind(window);
        let firstStream = true;
        window.fetch = async (url, options) => {
          const response = await realFetch(url, options);
          if (!firstStream || !String(url).endsWith('/chat/stream')) return response;
          firstStream = false;
          const stream = new ReadableStream({
            start(controller) {
              const frame = {type:'progress',stage:'web_search',message:'Checking current sources...'};
              controller.enqueue(new TextEncoder().encode('data: ' + JSON.stringify(frame) + '\n\n'));
              window.finishFixtureAnswer = async () => {
                controller.enqueue(new Uint8Array(await response.arrayBuffer()));
                controller.close();
              };
            },
          });
          return new Response(stream, {headers:response.headers});
        };
      });
      await page.goto(`http://127.0.0.1:${server.address().port}/chat.html`);
      await page.waitForFunction(() => !document.querySelector('#chatSend').disabled);
      await page.locator('#chatInput').fill('What are the first five Warriors games this NBA season?');
      await page.locator('#chatSend').click();
      const progress = page.getByText('Checking current sources...', {exact:true}).and(page.locator('[data-response-progress]'));
      await progress.waitFor({state:'visible'});
      assert(await progress.evaluate(el => el.getBoundingClientRect().right <= innerWidth));
      assert.deepEqual(requests[0].routing, {mode:'auto'});
      assert.deepEqual(requests[0].artifact_context, {retention:'none'});
      assert.equal(requests[0].metadata.user_id, undefined);
      assert.equal(requests[0].web_search.enabled, undefined);
      assert.equal(requests[0].web_search.research, undefined);
      assert.equal(requests[0].web_search.tavily_api_key, undefined);
      assert.equal(requests[0].model, undefined);
      assert.equal(requests[0].enable_thinking, undefined);
      await page.evaluate(() => window.finishFixtureAnswer());
      const sources = page.locator('.chat-web-context');
      await sources.locator('summary').waitFor();
      await sources.locator('summary').click();
      const text = await sources.innerText();
      assert.match(text, /Page read/); assert.match(text, /Excerpt used/); assert.match(text, /Search preview only/);
      assert.match(text, /Some pages could not be opened/);
      assert.doesNotMatch(text, /SearXNG|unmetered|trafilatura|ranked|compacted|lexical|direct/i);
      assert.equal(await sources.locator('a').first().getAttribute('href'), 'https://www.nba.com/team/1610612744/warriors/schedule');
      assert.equal(await page.locator('#chatWebStatus').textContent(), 'Web search is available.');
      await page.waitForFunction(() => !document.querySelector('#chatSend').disabled);
      assert.equal(await page.locator('[data-response-progress]').count(), 0);
      await page.locator('#chatSettingsOpen').click();
      await page.locator('#chatModel').selectOption('fixture-model');
      await page.locator('#chatReasoning').selectOption('off');
      await page.locator('#chatWebSearch').selectOption('on');
      await page.locator('#chatImageQuality').selectOption('high');
      await page.locator('#chatSettingsClose').click();
      await page.locator('#chatInput').fill('Convert the times from US ET to AUS Syd time zone, then narrate the schedule.');
      await page.locator('#chatSend').click();
      await page.waitForFunction(() => !document.querySelector('#chatSend').disabled);
      const speech = page.getByRole('link', {name:'Open audio'});
      await speech.waitFor();
      assert.match(await page.locator('.chat-message-assistant .chat-content').last().innerText(), /Later step failed/);
      assert.equal(await speech.getAttribute('href'), '/api/private/v3.0/jobs/media-results/tts/generations/voice-123/audio');
      assert.equal(requests.length, 2);
      assert.deepEqual(requests[1].routing, {mode:'auto',tool_options:{generate_image:{quality:'high'},edit_image:{quality:'high'}}});
      assert.equal(requests[1].web_search.enabled, true);
      assert.equal(requests[1].model, 'fixture-model');
      assert.equal(requests[1].enable_thinking, false);
      const previousAnswer = requests[1].messages.find(message => message.role === 'assistant');
      assert.equal(previousAnswer.web_context?.query, 'Warriors schedule');
      assert.equal(previousAnswer.web_context.sources[0].url, 'https://www.nba.com/team/1610612744/warriors/schedule');
      assert.equal(previousAnswer.content, 'The opening schedule is available here [1].');
      assert.equal(requests[1].messages.filter(message => message.role === 'user').at(-1).content,
        'Convert the times from US ET to AUS Syd time zone, then narrate the schedule.');
      if (await page.locator('#chatRailOpen').isVisible()) await page.locator('#chatRailOpen').click();
      await page.locator('[data-history-open="saved-warriors"]').click();
      await page.getByText('The saved schedule uses US ET.', {exact:true}).waitFor();
      const modelButton = page.getByRole('button', {name:'Download GLB'});
      const downloaded = page.waitForEvent('download');
      await modelButton.click();
      assert.equal((await downloaded).suggestedFilename(), 'token-gen-model.glb');
      corruptDownload = true;
      await modelButton.click();
      await page.getByText('The download did not match the saved model. Please download it again.').waitFor();
      await page.locator('[data-image-iterate]').click();
      await page.locator('[data-chat-mode="auto"]').click();
      await page.locator('#chatWebQuickToggle').click();
      await page.locator('#chatInput').fill('Make this image blue.');
      await page.locator('#chatSend').click();
      await page.waitForFunction(() => !document.querySelector('#chatSend').disabled);
      assert.equal(requests.length, 3);
      assert.equal(requests[2].web_search.enabled, false);
      const editParts = requests[2].messages.filter(message => message.role === 'user').at(-1).content;
      assert.equal(editParts[0].text, 'Make this image blue.');
      assert.equal(editParts.find(part => part.type === 'image_url').image_url.url, sourceImage);
      assert.equal(requests[2].artifact_context.conversation_id, saved.id);
      assert(saved.messages.some(message => message.role === 'assistant' && message.id === requests[2].artifact_context.message_id));
      assert.equal(requests[2].artifact_context.retention, '30_days');
      const restoredAnswer = requests[2].messages.find(message => message.role === 'assistant');
      assert.equal(restoredAnswer.web_context.query, 'Warriors opening five schedule');
      assert.equal(restoredAnswer.web_context.sources[0].url, 'https://www.nba.com/warriors/schedule');
      await page.locator('[data-chat-mode="research"]').click();
      await page.locator('#chatInput').fill('Check the official sources.');
      await page.locator('#chatSend').click();
      await page.waitForFunction(() => !document.querySelector('#chatSend').disabled);
      assert.equal(requests[3].web_search.enabled, true);
      assert.equal(requests[3].web_search.research, true);
      assert.equal(requests[3].enable_thinking, false);
      assert.deepEqual(requests[3].routing, {mode:'auto',capabilities:['text']});
      assert.deepEqual(requests[3].agent, {enabled:false});

      await page.locator('#chatSettingsOpen').click();
      await page.locator('#chatReasoning').selectOption('auto');
      await page.locator('#chatWebSearch').selectOption('auto');
      await page.locator('#chatSettingsClose').click();
      for (const mode of ['chat','research','agent']) {
        await page.locator(`[data-chat-mode="${mode}"]`).click();
        await page.locator('#chatInput').fill('Explain the opening schedule.');
        await page.locator('#chatSend').click();
        await page.waitForFunction(() => !document.querySelector('#chatSend').disabled);
        const request = requests.at(-1);
        assert.equal(request.metadata.requested_mode, mode);
        assert.deepEqual(request.routing, {mode:'auto',capabilities:['text']});
        assert.equal(request.enable_thinking, undefined);
        assert.deepEqual(request.agent, {enabled:mode === 'agent'});
        assert.equal(request.web_search.research, mode === 'research');
        assert.equal(request.web_search.enabled, mode === 'research' ? true : undefined);
        if (mode === 'agent') assert.equal(request.artifact_context.conversation_id, saved.id);
      }
      assert.deepEqual(errors, []);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      console.log(`Server routing, progress, media and source history passed at ${viewport.width}x${viewport.height}`);
      await page.close();
    }
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); server.close(); process.exitCode=1; });
