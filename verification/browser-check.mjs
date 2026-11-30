import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { writeFile, unlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PATH || '../connect/node_modules/playwright');
const screenshotDir = process.env.CONNECT_SCREENSHOT_DIR;
const tonePath = join(tmpdir(), 'character-chat-' + randomUUID() + '.wav');
const samples = 48000 * 2;
const wave = Buffer.alloc(44 + samples * 2);
wave.write('RIFF');
wave.writeUInt32LE(wave.length - 8, 4);
wave.write('WAVEfmt ', 8);
wave.writeUInt32LE(16, 16);
wave.writeUInt16LE(1, 20);
wave.writeUInt16LE(1, 22);
wave.writeUInt32LE(48000, 24);
wave.writeUInt32LE(96000, 28);
wave.writeUInt16LE(2, 32);
wave.writeUInt16LE(16, 34);
wave.write('data', 36);
wave.writeUInt32LE(samples * 2, 40);
for (let i = 0; i < samples; i++) {
  const sample = Math.round(9000 * Math.sin(i * 2 * Math.PI * 440 / 48000));
  wave.writeInt16LE(sample, 44 + i * 2);
}
await writeFile(tonePath, wave);
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: '3001', ROUND_SECONDS: '12' },
  stdio: 'pipe',
});
await new Promise((resolve, reject) => {
  server.stdout.once('data', resolve);
  server.once('error', reject);
  server.once('exit', code => reject(Error('Test server exited with code ' + code)));
});
let browser;
const results = [];
async function pass(label, action) {
  await action();
  results.push(label);
  console.log('PASS ' + label);
}
try {
  browser = await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + tonePath, '--autoplay-policy=no-user-gesture-required'],
  });
  const contexts = await Promise.all([{ width: 390, height: 844 }, { width: 1280, height: 960 }].map(viewport => browser.newContext({
    viewport, permissions: ['microphone'],
  })));
  // The learner call unlocks after a call with Lily. Check the lock on a fresh browser,
  // then start both test browsers unlocked.
  {
    const fresh = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await fresh.newPage();
    await page.goto('http://localhost:3001');
    await page.getByRole('button', { name: 'Unlocks after a call with Lily', exact: true }).waitFor();
    await page.getByText('Talk with a learner', { exact: true }).click();
    await page.getByText('Finish a call with Lily first', { exact: true }).waitFor();
    assert.equal(await page.locator('iframe').count(), 0);
    await fresh.close();
  }
  await Promise.all(contexts.map(context => context.addInitScript(() => localStorage.setItem('duo-talk-lily-done', '1'))));
  const [pageA, pageB] = await Promise.all(contexts.map(context => context.newPage()));
  // The featured "Talk with a learner" card on Duo Talk opens Duos.
  const connectButton = page => page.getByRole('button', { name: 'Start', exact: true });
  const connected = page => page.locator('#call[data-connection="connected"]').waitFor();
  async function openChat(page) {
    await connectButton(page).click();
    const frame = await (await page.locator('iframe[title="Live Character Chat"]').elementHandle()).contentFrame();
    await frame.locator('#find').waitFor();
    return frame;
  }
  let a, b;
  await pass('Call Lily and Connect Rooms remain accessible from Connect', async () => {
    await pageA.goto('http://localhost:3001');
    await pageA.getByRole('button', { name: 'Call Lily', exact: true }).click();
    await pageA.getByRole('button', { name: 'End call', exact: true }).waitFor();
    await pageA.getByRole('button', { name: 'End call', exact: true }).click();
    await connectButton(pageA).waitFor();
    await pageA.getByRole('button', { name: 'Unlock with Super' }).click();
    await pageA.getByRole('button', { name: 'Try 1 week for free' }).click();
    await pageA.getByRole('button', { name: 'Enter room' }).click();
    await pageA.getByRole('button', { name: 'Leave room', exact: true }).waitFor();
  });
  const errorsPage = await contexts[0].newPage();
  await pass('Permission denied, missing microphone and busy microphone messages', async () => {
    for (const name of ['NotAllowedError', 'NotFoundError', 'NotReadableError']) {
      await errorsPage.goto('http://localhost:3001');
      const frame = await openChat(errorsPage);
      await frame.evaluate(name => {
        navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Test microphone error', name); };
      }, name);
      await frame.click('#find');
      await frame.locator('#error').waitFor({ state: 'visible' });
      const message = await frame.locator('#error').textContent();
      const expected = {
        NotAllowedError: /permission was denied/,
        NotFoundError: /No microphone found/,
        NotReadableError: /busy or unavailable/,
      }[name];
      assert.match(message, expected);
      assert.equal(await frame.locator('#find').isEnabled(), true);
    }
    await errorsPage.close();
  });
  for (const page of [pageA, pageB]) {
    page.on('pageerror', cause => console.error('PAGE ERROR', cause.message));
    await page.addInitScript(() => {
      const Peer = window.RTCPeerConnection;
      window.peers = [];
      window.RTCPeerConnection = class extends Peer {
        constructor(...args) { super(...args); window.peers.push(this); }
      };
      const getMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      window.captured = [];
      navigator.mediaDevices.getUserMedia = async (...args) => {
        const stream = await getMedia(...args);
        window.captured.push(stream);
        return stream;
      };
      const Worklet = window.AudioWorkletNode;
      window.worklets = [];
      window.AudioWorkletNode = class extends Worklet {
        constructor(...args) { super(...args); window.worklets.push(this); }
      };
    });
    await page.goto('http://localhost:3001');
  }
  [a, b] = await Promise.all([pageA, pageB].map(openChat));
  if (screenshotDir) await pageA.screenshot({ path: join(screenshotDir, 'connect-mobile-lobby.png') });
  await pass('Live chat fills a phone viewport and uses the desktop phone frame', async () => {
    const [mobile, desktop] = await Promise.all([pageA, pageB].map(page => page.locator('iframe').boundingBox()));
    assert.equal(mobile.width, 390);
    assert.equal(mobile.height, 844);
    assert.ok(desktop.width < 390 && desktop.x > 0);
    assert.equal(await a.evaluate(() => getComputedStyle(document.documentElement).fontFamily.startsWith('Nunito')), true);
  });
  await pass('Waiting and cancellation release microphone', async () => {
    await a.click('#find');
    await a.getByText('Finding a partner…', { exact: true }).waitFor();
    await a.click('#cancel');
    assert.equal(await a.evaluate(() => captured[0].getTracks()[0].readyState), 'ended');
  });
  await pass('Automatic matching and private complementary roles', async () => {
    await a.click('#find');
    await a.getByText('Finding a partner…', { exact: true }).waitFor();
    await b.click('#find');
    for (const page of [a, b]) await connected(page);
    assert.match(await a.locator('#role').textContent(), /home by 8/);
    assert.match(await b.locator('#role').textContent(), /after 7/);
  });
  await pass('Two-way received audio and processed-only sending', async () => {
    for (const page of [a, b]) {
      await page.waitForFunction(async () => {
        const stats = [...(await peers.at(-1).getStats()).values()];
        return stats.some(stat => stat.type === 'inbound-rtp' && stat.kind === 'audio' && stat.totalAudioEnergy > 0);
      });
      assert.equal(await page.evaluate(() => peers.at(-1).getSenders()[0].track.id === captured.at(-1).getAudioTracks()[0].id), false);
      assert.equal(await page.evaluate(() => worklets.length > 0), true);
    }
  });
  await pass('Voice effect shifts a 440 Hz signal to the deep and bright voices', async () => {
    for (const [page, ratio] of [[a, .78], [b, 1.25]]) {
      const frequency = await page.evaluate(async ratio => {
        const context = worklets.at(-1).context;
        const oscillator = context.createOscillator();
        oscillator.frequency.value = 440;
        const effect = new AudioWorkletNode(context, 'character-voice', {
          outputChannelCount: [1], processorOptions: { ratio },
        });
        const meter = context.createAnalyser();
        meter.fftSize = 8192;
        const silence = context.createGain();
        silence.gain.value = 0;
        oscillator.connect(effect).connect(meter).connect(silence).connect(context.destination);
        oscillator.start();
        await new Promise(resolve => setTimeout(resolve, 500));
        const bins = new Float32Array(meter.frequencyBinCount);
        meter.getFloatFrequencyData(bins);
        const peak = bins.indexOf(Math.max(...bins));
        oscillator.stop();
        effect.disconnect();
        silence.disconnect();
        return peak * context.sampleRate / meter.fftSize;
      }, ratio);
      assert.ok(Math.abs(frequency - 440 * ratio) < 25, 'Measured pitch ' + frequency);
    }
  });
  await pass('Shared timer, optional hints, repeat request, mute and unmute', async () => {
    await a.waitForFunction(() => document.getElementById('timer').textContent !== '3:00');
    assert.equal(await a.locator('#timer').textContent(), await b.locator('#timer').textContent());
    // Phrases start open for both people; hiding them is local to one screen.
    for (const page of [a, b]) assert.equal(await page.locator('#hints').isVisible(), true);
    assert.match(await a.locator('#hints').textContent(), /八点以前/);
    assert.match(await b.locator('#hints').textContent(), /七点以后/);
    await a.click('#help');
    assert.equal(await a.locator('#hints').isVisible(), false);
    assert.equal(await b.locator('#hints').isVisible(), true);
    await a.click('#help');
    assert.equal(await a.locator('#hints').isVisible(), true);
    const muteBeforeScroll = await a.locator('#mute').boundingBox();
    await a.locator('#hints div').last().scrollIntoViewIfNeeded();
    assert.deepEqual(await a.locator('#mute').boundingBox(), muteBeforeScroll);
    await a.click('#repeat');
    await b.getByText('Your partner wants you to repeat that', { exact: true }).waitFor();
    await a.click('#mute');
    assert.equal(await a.evaluate(() => peers.at(-1).getSenders()[0].track.enabled), false);
    await a.click('#mute');
    assert.equal(await a.evaluate(() => peers.at(-1).getSenders()[0].track.enabled), true);
    await pageA.bringToFront();
    await a.waitForFunction(() => document.getElementById('partner').classList.contains('speaking'));
    if (screenshotDir) {
      await pageA.screenshot({ path: join(screenshotDir, 'connect-mobile-call.png') });
      await pageB.screenshot({ path: join(screenshotDir, 'connect-desktop-call.png') });
    }
  });
  await pass('Timer expiry, XP recap, microphone release and phrase persistence', async () => {
    for (const page of [a, b]) {
      await page.locator('#recap').waitFor({ state: 'visible', timeout: 20000 });
      assert.equal(await page.locator('#xp').isVisible(), true);
      assert.match(await page.locator('#xp').textContent(), /15/);
      assert.equal(await page.evaluate(() => captured.at(-1).getTracks()[0].readyState), 'ended');
    }
    await a.click('#save');
    await pageA.reload();
    a = await openChat(pageA);
    assert.equal(await a.evaluate(() => localStorage.getItem('character-chat-phrase')), 'saved');
  });
  await pass('Rematch, early leave and partner notification', async () => {
    await a.click('#find');
    await b.click('#again');
    for (const page of [a, b]) await connected(page);
    await a.click('#leave');
    await b.locator('#recap').waitFor({ state: 'visible' });
    assert.equal(await a.evaluate(() => captured.at(-1).getTracks()[0].readyState), 'ended');
    assert.equal(await b.evaluate(() => captured.at(-1).getTracks()[0].readyState), 'ended');
  });
  await pass('Voice processor failure closes call and releases mic', async () => {
    await a.click('#again');
    await b.click('#again');
    await connected(a);
    await a.evaluate(() => {
      const voice = worklets.findLast(node => typeof node.onprocessorerror === 'function');
      voice.onprocessorerror(new Event('processorerror'));
    });
    await a.getByText('Voice filter failed. The microphone is muted and the call has ended.', { exact: true }).waitFor();
    assert.equal(await a.evaluate(() => captured.at(-1).getTracks()[0].readyState), 'ended');
    await b.locator('#recap').waitFor({ state: 'visible' });
  });
  await pass('Dropped signaling connection fails closed', async () => {
    await a.click('#again');
    await b.click('#again');
    await connected(a);
    await contexts[0].setOffline(true);
    await a.locator('#recap').waitFor({ state: 'visible', timeout: 12000 });
    assert.equal(await a.evaluate(() => captured.at(-1).getTracks()[0].readyState), 'ended');
    await contexts[0].setOffline(false);
  });
  await pass('Missing processor heartbeat ends the call', async () => {
    await b.locator('#recap').waitFor({ state: 'visible', timeout: 15000 });
    await a.click('#again');
    await b.click('#again');
    await connected(a);
    await a.evaluate(() => { worklets.at(-1).port.onmessage = null; });
    await a.getByText('Voice filter stopped. The microphone is muted and the call has ended.', { exact: true }).waitFor();
    assert.equal(await a.evaluate(() => captured.at(-1).getTracks()[0].readyState), 'ended');
  });
  await pass('Recap returns to Connect and preserves the entry point', async () => {
    await a.getByRole('button', { name: 'Back to Duo Talk' }).click();
    await connectButton(pageA).waitFor();
    assert.equal(await pageA.locator('iframe').count(), 0);
  });
  console.log(JSON.stringify({ passed: results }, null, 2));
} finally {
  await browser?.close();
  server.kill();
  await unlink(tonePath);
}
