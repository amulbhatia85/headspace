import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';
const browser = await chromium.launch({headless:true,args:['--no-sandbox']});
const errors=[];
const hostC=await browser.newContext({viewport:{width:1440,height:1000}});
const guestC=await browser.newContext({viewport:{width:1200,height:900}});
const host=await hostC.newPage(), guest=await guestC.newPage();
for(const [n,p] of [['host',host],['guest',guest]]){p.on('pageerror',e=>errors.push(`${n}: ${e.message}`));}
const read=(p)=>p.evaluate(()=>{const el=document.querySelector('.game-panel');const k=Object.keys(el).find(x=>x.startsWith('__reactFiber$'));let f=el[k];while(f&&!f.memoizedProps?.engine)f=f.return;const e=f.memoizedProps.engine;return{mode:e.mode,phase:e.phase,score:[...e.score],replication:e.replication,ball:{x:e.ball.x,y:e.ball.y},second:{x:e.players[1].x,y:e.players[1].y},first:{x:e.players[0].x,y:e.players[0].y},names:e.playerNames,c2:{...e.secondControls}}});
async function pair(){
 await host.goto('http://localhost:5173',{waitUntil:'networkidle'});
 await host.getByRole('button',{name:"Let's play"}).click();
 await host.getByRole('button',{name:'Play online',exact:true}).click();
 await host.getByLabel('Your username').fill('Dad');
 await host.getByRole('button',{name:'Create my room'}).click();
 await expect(host.locator('.friend-code-panel')).toBeVisible({timeout:20000});
 const code=(await host.locator('.friend-code-panel strong').innerText()).replace(/\s/g,'');
 await guest.goto('http://localhost:5173',{waitUntil:'networkidle'});
 await guest.getByRole('button',{name:"Let's play"}).click();
 await guest.getByRole('button',{name:'Play online',exact:true}).click();
 await guest.getByRole('tab',{name:'Join with a code'}).click();
 await guest.getByLabel('Your username').fill('Junior');
 await guest.getByLabel('Friend code').fill(code);
 await guest.getByRole('button',{name:'Join the court'}).click();
 await expect(host.getByRole('button',{name:'Start online match'})).toBeVisible({timeout:25000});
 await expect(guest.getByRole('heading',{name:"You're on the same court."})).toBeVisible({timeout:25000});
 return code;
}
try{
 await pair();
 await host.getByRole('button',{name:'Start online match'}).click();
 await host.waitForTimeout(700);
 assert.equal((await host.locator('.online-modal').count()),0,'Host lobby dismisses on start');
 assert.equal((await guest.locator('.online-modal').count()),0,'Guest lobby dismisses on start');
 await host.waitForTimeout(1200);
 const h=await read(host), g=await read(guest);
 assert.equal(h.phase,'playing'); assert.equal(g.phase,'playing');
 await host.screenshot({path:'.test-artifacts/online-host-playing-final.png',fullPage:true});
 // network scoring is authoritative
 await host.evaluate(()=>{const el=document.querySelector('.game-panel');const k=Object.keys(el).find(x=>x.startsWith('__reactFiber$'));let f=el[k];while(f&&!f.memoizedProps?.engine)f=f.return;f.memoizedProps.engine.score=[3,1];});
 await host.waitForTimeout(180);
 const hs=await host.locator('.human-score').innerText(), gs=await guest.locator('.human-score').innerText();
 console.log('Scores host/guest:',hs,gs);
 assert.equal(hs,'03'); assert.equal(gs,'03');
 await host.keyboard.down('d'); await guest.keyboard.down('ArrowLeft'); await guest.waitForTimeout(320);
 const sync=await read(host); console.log('Remote controls at host:',sync.c2,'p2 x',sync.second.x);
 assert.equal(sync.c2.left,true);
 await host.keyboard.up('d'); await guest.keyboard.up('ArrowLeft');
 await guest.keyboard.press('Escape'); await host.waitForTimeout(250);
 assert.equal((await read(host)).phase,'paused'); assert.equal((await read(guest)).phase,'paused');
 await host.getByRole('button',{name:'Resume game'}).click();
 await guest.waitForTimeout(250);
 assert.equal((await read(guest)).phase,'playing');
 // leave guest; host gets stopped match and lobby
 await guest.getByRole('button',{name:'Leave this room'}).count().catch(()=>0);
 await guest.getByRole('button',{name:'Leave online mode'}).count().catch(()=>0);
 await guest.goto('about:blank');
 await host.waitForTimeout(800);
 await expect(host.getByRole('heading',{name:'The court went quiet.'})).toBeVisible({timeout:10000});
 await host.screenshot({path:'.test-artifacts/online-disconnected.png',fullPage:true});
 console.log('Errors:',errors);
 assert.deepEqual(errors,[]);
 console.log('PASS real two-browser host/guest connection, shared start, synced score and pause, disconnect handling');
}finally{await browser.close();}
