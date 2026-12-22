import assert from 'node:assert/strict';
import cp from 'node:child_process';
import { EventEmitter } from 'node:events';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { after, afterEach, beforeEach, mock, test } from 'node:test';
import { io } from 'socket.io-client';

// The session layer: AgentProcess (start, stop, retry) and MindServer's
// restart handlers on a loopback scratch port (PT-12), the saved places
// (PT-10) and the disconnect reason (C-9). Child processes are stubs; no game,
// model or outside network.
const children = [];
function spawn(command, args) {
    const child = new EventEmitter();
    Object.assign(child, { args, killed: false, signals: [], kill(signal) { child.signals.push(signal); child.killed = true; },
        exit: (code, signal = null) => child.emit('exit', code, signal) });
    children.push(child);
    return child;
}
mock.module('child_process', { namedExports: { ...cp, spawn }, defaultExport: cp });
mock.module('../src/mindcraft/mcserver.js', { namedExports: { getServer: async (host, port) => ({ host, port, version: '26.1' }) } });
const runtime = fs.mkdtempSync(path.join(os.tmpdir(), 'session-'));
process.env.MINDCRAFT_RUNTIME_DIR = runtime;
const mindserver = await import('../src/mindcraft/mindserver.js');
const mindcraft = await import('../src/mindcraft/mindcraft.js');
const { AgentProcess } = await import('../src/process/agent_process.js');
const { MemoryBank, PLACES_SHOWN } = await import('../src/agent/memory_bank.js');

after(() => fs.rmSync(runtime, { recursive: true, force: true }));

// --- AgentProcess -------------------------------------------------------------

const flags = child => ({ load: child.args.includes('-l'), message: child.args[child.args.indexOf('-m') + 1] === 'Agent process restarted.' });

function fakeTime(t) {
    children.length = 0;
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
    return s => t.mock.timers.tick(s * 1000);
}

test('PT-12: a quick exit is retried after 10 s doubling to 60 s, at most 10 times in a row', t => {
    const tick = fakeTime(t);
    const agent = new AgentProcess('fixture', 1);
    agent.start(false, null, 3);
    for (const delay of [10, 20, 40, 60, 60, 60, 60, 60, 60, 60]) {
        const before = children.length;
        tick(8);
        children.at(-1).exit(1);
        tick(delay - 1);
        assert.equal(children.length, before, `no start before ${delay} s`);
        tick(1);
        assert.equal(children.length, before + 1, `a start after ${delay} s`);
    }
    children.at(-1).exit(1);
    tick(3600);
    assert.equal(children.length, 11, 'then it ends');
    // The same start again: a fresh start that never got in stays a fresh one.
    assert.deepEqual(flags(children.at(-1)), { load: false, message: false });
    assert.deepEqual(children.at(-1).args.slice(1), ['fixture', '-n', 'fixture', '-c', 3, '-p', 1]);
});

test('PT-12: a run of 10 s or more restarts at once, with the memory, and resets the count', t => {
    const tick = fakeTime(t);
    const agent = new AgentProcess('fixture', 1);
    agent.start();
    children.at(-1).exit(1);
    tick(10);
    children.at(-1).exit(1);
    tick(20);
    tick(10);                       // this one runs 10 s
    children.at(-1).exit(1);
    assert.equal(children.length, 4);
    assert.deepEqual(flags(children.at(-1)), { load: true, message: true });
    children.at(-1).exit(1);        // a quick exit again: 10 s, not 40 s
    tick(10);
    assert.equal(children.length, 5);
    // A clean exit is not restarted.
    children.at(-1).exit(0);
    tick(3600);
    assert.equal(children.length, 5);
});

test('PT-12: a stop ends a waiting retry, also when no process runs', t => {
    const tick = fakeTime(t);
    const agent = new AgentProcess('fixture', 1);
    agent.start();
    children.at(-1).exit(1);
    agent.stop();
    tick(3600);
    assert.equal(children.length, 1);
    assert.deepEqual(children[0].signals, []);
    // And a stopped child is never restarted, whatever its exit code.
    agent.forceRestart();
    tick(30);
    agent.stop();
    children.at(-1).exit(1);
    tick(3600);
    assert.equal(children.length, 2);
});

test('PT-12: one restart intent: a stop after a forced restart wins, two forced restarts start one child', t => {
    const tick = fakeTime(t);
    const agent = new AgentProcess('fixture', 1);
    agent.start();
    tick(30);
    agent.forceRestart();
    agent.stop();
    children[0].exit(0, 'SIGINT');
    tick(3600);
    assert.equal(children.length, 1, 'the stop is the last word');
    agent.forceRestart();
    assert.equal(children.length, 2);
    tick(30);
    agent.forceRestart();
    agent.forceRestart();
    assert.deepEqual(children[1].signals, ['SIGINT'], 'one signal');
    children[1].exit(0, 'SIGINT');
    tick(3600);
    assert.equal(children.length, 3);
    // A start asked for while a stop is still ending the child waits for its exit.
    agent.stop();
    assert.equal(agent.stopping, true);
    agent.forceRestart();
    assert.equal(children.length, 3);
    children[2].exit(1);
    assert.equal(children.length, 4);
    // A forced restart replaces a waiting retry.
    children[3].exit(1);
    agent.forceRestart();
    tick(3600);
    assert.equal(children.length, 5);
});

// --- MindServer ---------------------------------------------------------------

const until = async (check, ms = 3000) => {
    for (const end = Date.now() + ms; !check(); await new Promise(resolve => setTimeout(resolve, 5)))
        if (Date.now() > end) throw new Error('until: timed out');
};
const sockets = [];
let port = null;
async function connect() {
    const socket = io(`http://localhost:${port}`, { reconnection: false });
    sockets.push(socket);
    await new Promise((resolve, reject) => { socket.once('connect', resolve); socket.once('connect_error', reject); });
    return socket;
}
beforeEach(() => { children.length = 0; });
afterEach(() => { sockets.splice(0).forEach(s => s.close()); });
after(() => { mindserver.getIO()?.close(); });

// The agent's own side: it connects, and may log in.
async function agentSocket(name, { login = false } = {}) {
    const socket = await connect();
    socket.restarts = 0;
    socket.on('restart-agent', () => { socket.restarts++; });
    socket.emit('connect-agent-process', name);
    if (login) socket.emit('login-agent', name);
    await new Promise(resolve => socket.emit('get-settings', name, resolve));   // the server handled both
    return socket;
}

test('PT-12: set, restart and start reach a connected agent, start one that is not running, and leave a starting one alone', async () => {
    const probe = net.createServer();
    await new Promise(resolve => probe.listen(0, 'localhost', resolve));
    port = probe.address().port;
    await new Promise(resolve => probe.close(resolve));
    await mindcraft.init(false, port, false);
    await until(() => mindserver.getIO().httpServer.listening);
    const settings = extra => ({ profile: { name: 'fixture' }, host: '127.0.0.1', port: 1, minecraft_version: 'auto', ...extra });
    await mindcraft.createAgent(settings());
    const live = await connect();
    const handled = () => new Promise(resolve => live.emit('get-settings', 'fixture', resolve));
    const orders = [['restart-agent', 'fixture'], ['start-agent', 'fixture'], ['set-agent-settings', 'fixture', settings({ marker: 1 })]];

    // Starting: the process runs, its socket is not there yet.
    for (const order of orders) live.emit(...order);
    assert.equal((await handled()).settings.marker, 1);
    assert.equal(children.length, 1);
    assert.deepEqual(children[0].signals, []);

    // Connected (logged in or not): the agent is asked, never signalled.
    const own = await agentSocket('fixture');
    for (const order of orders) live.emit(...order);
    await until(() => own.restarts === 3);
    assert.equal(children.length, 1);
    assert.deepEqual(children[0].signals, []);

    // Not running: a dead socket (it never logged in), then none (it had): each order starts her.
    for (const login of [false, true]) for (const order of orders) {
        const gone = await agentSocket('fixture', { login });
        gone.close();
        children.at(-1).exit(0);
        await until(() => !mindcraft.getAgentProcess('fixture').running);
        await new Promise(resolve => setTimeout(resolve, 30));   // the server sees the disconnect
        const before = children.length;
        live.emit(...order);
        await handled();
        assert.equal(children.length, before + 1, `${order[0]} ${login}`);
    }

    // Stopped and still on its way out: the start follows its exit.
    const leaving = await agentSocket('fixture', { login: true });
    live.emit('stop-agent', 'fixture');
    live.emit('start-agent', 'fixture');
    await handled();
    const count = children.length;
    assert.deepEqual(children.at(-1).signals, ['SIGINT']);
    assert.equal(leaving.restarts, 0);
    children.at(-1).exit(0, 'SIGINT');
    assert.equal(children.length, count + 1);

    // An unknown name does nothing and MindServer stays up.
    live.emit('restart-agent', 'nobody');
    await handled();
    mindcraft.stopAgent('fixture');
});

// --- the saved places (PT-10) --------------------------------------------------

test('PT-10: places survive a restart with their dimension, and are found without case, article, "_" or "-"', () => {
    const bank = new MemoryBank('places');
    assert.equal(bank.getKeys(), '');
    bank.rememberPlace('The Pit', 1.5, 64, -3, 'overworld');
    bank.rememberPlace('nether_base', 9, 70, 9, 'the_nether');
    const again = new MemoryBank('places');
    for (const name of ['pit', 'the pit', ' My  PIT ', 'our-pit', 'The Pit'])
        assert.deepEqual(again.recallPlace(name), { name: 'The Pit', x: 1.5, y: 64, z: -3, dimension: 'overworld' }, name);
    assert.equal(again.recallPlace('your nether base').dimension, 'the_nether');
    for (const name of ['pits', 'constructor', 'toString', '', 'the']) assert.equal(again.recallPlace(name), undefined, name);
    // One place per name, the newest last; only the newest are listed.
    again.rememberPlace('pit', 5, 64, 5, 'overworld');
    assert.equal(again.getKeys(), 'nether_base, pit');
    for (let i = 0; i < 25; i++) again.rememberPlace(`spot ${i}`, i, 64, 0, 'overworld');
    assert.equal(again.getKeys().split(', ').length, PLACES_SHOWN);
    assert.match(again.getKeys(), /spot 24$/);
    assert.equal(new MemoryBank('places').recallPlace('pit').x, 5);
    assert.deepEqual(fs.readdirSync(path.join(runtime, 'bots', 'places')), ['places.json'], 'no temp file left');
});

test('PT-10: an unreadable places file is kept aside and logged, never overwritten', t => {
    const errors = t.mock.method(console, 'error', () => {});
    const dir = path.join(runtime, 'bots', 'broken');
    fs.mkdirSync(dir, { recursive: true });
    for (const text of ['{"pit": [1', '{"pit": [1, 2, 3]}', '[{"name": "pit"}]']) {
        fs.writeFileSync(path.join(dir, 'places.json'), text);
        const bank = new MemoryBank('broken');
        assert.equal(bank.getKeys(), '');
        bank.rememberPlace('new', 1, 2, 3, 'overworld');
        const aside = fs.readdirSync(dir).filter(f => f.startsWith('places.json.unreadable-'));
        assert.ok(aside.some(f => fs.readFileSync(path.join(dir, f), 'utf8') === text));
        assert.equal(new MemoryBank('broken').getKeys(), 'new');
        for (const f of aside) fs.rmSync(path.join(dir, f));
    }
    assert.equal(errors.mock.callCount(), 3);
});

// --- the disconnect reason (C-9) -----------------------------------------------

test('C-9: the raw disconnect reason reaches the console beside the short message', async t => {
    const { handleDisconnection } = await import('../src/agent/connection_handler.js');
    const errors = t.mock.method(console, 'error', () => {});
    const reason = { type: 'compound', value: { translate: { type: 'string', value: 'multiplayer.disconnect.idling' } } };
    handleDisconnection('fixture', reason);
    handleDisconnection('fixture', new Error('proxy: unsupported client version'));
    const printed = errors.mock.calls.map(c => c.arguments.join(' '));
    assert.ok(printed.some(l => /^Disconnect reason: .*multiplayer\.disconnect\.idling/.test(l)), printed.join('\n'));
    assert.ok(printed.some(l => /^Disconnect reason: Error: proxy: unsupported client version/.test(l)));
});
