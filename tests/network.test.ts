import assert from 'node:assert/strict';
import { GameEngine, type Controls } from '../src/game/engine';
import { NetworkSession, type NetRole, type NetworkEvent } from '../src/game/network';

// Link two real sessions in memory, with the JSON round trip used online.
function connect(hostWidth: number, guestWidth: number) {
  const events: NetworkEvent[] = [];
  const received: Controls[] = [];
  const make = (role: NetRole, width: number) => {
    const session = new NetworkSession({
      onInfo: () => {},
      onEvent: (event) => {
        if (event.type === 'input') received.push(event.controls);
        else events.push(event);
      },
    }, width);
    session.info = { ...session.info, role, status: 'connected', selfName: role };
    return session;
  };
  const host = make('host', hostWidth);
  const guest = make('guest', guestWidth);
  const link = (from: NetworkSession, to: NetworkSession) => {
    (from as any).connection = { open: true, send: (message: object) => (to as any).receive(JSON.parse(JSON.stringify(message))) };
  };
  link(host, guest);
  link(guest, host);
  (guest as any).send({ type: 'hello', name: 'guest', courtWidth: guestWidth });
  return { host, guest, events, received };
}

// Step past the host's 33 ms limit, which counts from when the process starts.
await new Promise((resolve) => setTimeout(resolve, 50));

for (const [hostWidth, guestWidth, shared] of [[1200, 800, 800], [800, 1200, 800], [800, 800, 800], [1200, 1200, 1200]]) {
  const { host, events } = connect(hostWidth, guestWidth);
  const hostEngine = new GameEngine(hostWidth);
  const guestEngine = new GameEngine(guestWidth);
  hostEngine.start('online', host.sharedCourtWidth);
  guestEngine.start('online');
  guestEngine.replication = true;
  host.pushHostState(hostEngine);
  const event = events.find((item) => item.type === 'state');
  assert(event?.type === 'state');
  guestEngine.applyRemoteState(event.state);
  assert.equal(hostEngine.width, shared);
  assert.equal(guestEngine.width, shared);
  assert.equal(guestEngine.players[1].x, hostEngine.players[1].x);
  assert(guestEngine.players[1].x < guestEngine.width);
  for (const [engine, own] of [[hostEngine, hostWidth], [guestEngine, guestWidth]] as const) {
    engine.replication = false;
    engine.start('ai');
    assert.equal(engine.width, own, 'Leaving online play restores the device court');
  }
}
console.log('PASS Every phone and computer pairing shares one court, then restores its own');

const { guest, received } = connect(1200, 1200);
const still: Controls = { left: false, right: false, jump: false };
guest.sendInput({ ...still, right: true });
guest.sendInput({ ...still, right: true });
guest.sendInput(still);
assert.deepEqual(received, [{ ...still, right: true }, still]);
console.log('PASS A quick key release always reaches the host, and repeats are throttled');
