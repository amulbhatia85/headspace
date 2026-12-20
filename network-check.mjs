import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ headless: true, args:['--no-sandbox'] });
const errors=[];
const hostContext = await browser.newContext({viewport:{width:1440,height:1000}});
const guestContext = await browser.newContext({viewport:{width:1200,height:900}});
const host = await hostContext.newPage();
const guest = await guestContext.newPage();
for (const [name,page] of [['host',host],['guest',guest]]) {
  page.on('pageerror', e=>errors.push(`${name}: ${e.message}`));
  page.on('console', m=>{ if(m.type()==='error') console.log(`${name} console:`, m.text().slice(0,200)); });
}
function engine(page) {
  return page.evaluate(() => {
    const el=document.querySelector('.game-panel');
    const k=Object.keys(el).find(n=>n.startsWith('__reactFiber$'));
    let f=el[k]; while(f && !f.memoizedProps?.engine) f=f.return;
    const e=f.memoizedProps.engine;
    return {phase:e.phase, mode:e.mode, score:[...e.score], ball:{x:e.ball.x,y:e.ball.y}, p1:{x:e.players[0].x,y:e.players[0].y}, p2:{x:e.players[1].x,y:e.players[1].y}, replication:e.replication, c1:{...e.controls}, c2:{...e.secondControls}};
  });
}
try {
  await host.goto('http://localhost:5173',{waitUntil:'networkidle'});
  await host.getByRole('button',{name:"Let's play"}).click();
  await host.getByRole('button',{name:'Play online',exact:true}).click();
  await host.getByLabel('Your username').fill('Dad');
  await host.getByRole('button',{name:'Create my room'}).click();
  await expect(host.locator('.friend-code-panel')).toBeVisible({timeout:15000});
  const code=(await host.locator('.friend-code-panel strong').innerText()).replace(/\s/g,'');
  console.log('Room code:',code);
  await host.screenshot({path:'.test-artifacts/online-host-waiting.png',fullPage:true});

  await guest.goto('http://localhost:5173',{waitUntil:'networkidle'});
  await guest.getByRole('button',{name:"Let's play"}).click();
  await guest.getByRole('button',{name:'Play online',exact:true}).click();
  await guest.getByRole('tab',{name:'Join with a code'}).click();
  await guest.getByLabel('Your username').fill('Junior');
  await guest.getByLabel('Friend code').fill(code);
  await guest.screenshot({path:'.test-artifacts/online-join-form.png',fullPage:true});
  await guest.getByRole('button',{name:'Join the court'}).click();
  await expect(host.getByRole('heading',{name:"You're on the same court."})).toBeVisible({timeout:25000});
  await expect(guest.getByRole('heading',{name:"You're on the same court."})).toBeVisible({timeout:25000});
  console.log('Both connected');
  await host.screenshot({path:'.test-artifacts/online-host-connected.png',fullPage:true});
  await guest.screenshot({path:'.test-artifacts/online-guest-connected.png',fullPage:true});
  await host.getByRole('button',{name:'Start online match'}).click();
  await host.waitForTimeout(800);
  console.log('Host game', await engine(host));
  console.log('Guest game', await engine(guest));
  assert.equal((await engine(host)).mode,'online');
  assert.equal((await engine(guest)).replication,true);
  await host.waitForTimeout(1200);
  assert.equal((await engine(host)).phase,'playing');
  assert.equal((await engine(guest)).phase,'playing');
  await host.screenshot({path:'.test-artifacts/online-host-playing.png',fullPage:true});
  await guest.screenshot({path:'.test-artifacts/online-guest-playing.png',fullPage:true});

  const beforeHost=await engine(host);
  await host.keyboard.down('d'); await host.waitForTimeout(220); await host.keyboard.up('d');
  const afterHost=await engine(host);
  assert(afterHost.p1.x>beforeHost.p1.x+20,'Host control moves host side');
  await guest.keyboard.down('a'); await guest.waitForTimeout(320);
  const guestInput=await engine(guest);
  const hostAfterGuest=await engine(host);
  console.log('Guest controls sent',guestInput.c1,'host remote',hostAfterGuest.c2,'guest p2',hostAfterGuest.p2);
  assert.equal(guestInput.c1.left,true);
  await guest.keyboard.up('a');
  await host.screenshot({path:'.test-artifacts/online-host-after-input.png',fullPage:true});
  await guest.keyboard.press('p'); await host.waitForTimeout(250);
  const hPause=await engine(host); const gPause=await engine(guest);
  console.log('Pause states',hPause.phase,gPause.phase);
  assert.equal(hPause.phase,'paused'); assert.equal(gPause.phase,'paused');
  await guest.keyboard.press('p'); await host.waitForTimeout(250);
  assert.equal((await engine(host)).phase,'playing');

  await host.evaluate(()=>{
    const el=document.querySelector('.game-panel'); const k=Object.keys(el).find(n=>n.startsWith('__reactFiber$')); let f=el[k]; while(f&&!f.memoizedProps?.engine)f=f.return; const e=f.memoizedProps.engine;
    e.score=[4,2]; e.emit?.();
  });
  await host.waitForTimeout(150);
  console.log('Host score shown',await host.locator('.human-score').innerText(),'Guest score shown',await guest.locator('.human-score').innerText());
  await host.keyboard.press('p');
  console.log('Errors',errors);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
