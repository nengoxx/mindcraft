import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

// Only game data is substituted. No bot, server or model connection is created.
const mc = await import('../src/utils/mcdata.js');
mock.module('../src/utils/mcdata.js', {
    namedExports: {
        ...mc,
        getItemId: name => ({ dark_oak_planks: 1, dark_oak_log: 2 })[name],
        getItemCraftingRecipes: () => [[{ dark_oak_log: 1 }, 4]],
        ingredientsFromPrismarineRecipe: () => ({ dark_oak_log: 1 }),
    },
});
const commands = await import('../src/agent/commands/index.js');
const { craftRecipe } = await import('../src/agent/library/skills.js');
const { ActionManager } = await import('../src/agent/action_manager.js');
const { Agent } = await import('../src/agent/agent.js');
const { setSettings } = await import('../src/agent/settings.js');
setSettings({ language: 'en', max_commands: 3 });

const mentions = [
    'The native `!craftRecipe` call was executed but consumed nothing.',
    'I mentioned "!stop", but did not execute it.',
    "The command '!stop' ends the task.",
    'The command “!stop” ends the task.',
    'The command ‘!stop’ ends the task.',
    'He said ‘I’m using !stop now’.',
    'Example:\n```text\n!stop\n```',
    'Example:\n~~~text\n!stop\n~~~',
    'Example: ``use `!stop` here``.',
    'Unclosed code example: `!stop',
    'Unclosed quote: "!stop',
    'Say "use `!stop`" when explaining it.',
    'Example:\n> !stop\nThat was a quote.',
    'Escaped mention: \\!stop',
    'He said "I said \\"!stop\\" earlier".',
];
for (const message of mentions) {
    test(`quoted mention does not execute: ${JSON.stringify(message)}`, async () => {
        assert.equal(commands.containsCommand(message), null);
        assert.equal(commands.truncCommandMessage(message), message);
        // Passing no agent also proves that no command performer is reached.
        assert.equal(await commands.executeCommand(null, message), 'Command is incorrectly formatted');
    });
}

test('literal commands, inline prefaces and string arguments still parse', () => {
    for (const message of ['!stop', "Sure, I'll stop. !stop", 'I’m stopping.\n!stop']) {
        assert.equal(commands.containsCommand(message), '!stop');
        assert.deepEqual(commands.parseCommandMessage(message), { commandName: '!stop', args: [] });
    }
    assert.deepEqual(commands.parseCommandMessage('Crafting now. !craftRecipe("dark_oak_planks", 1)'), {
        commandName: '!craftRecipe', args: ['dark_oak_planks', 1],
    });
    assert.deepEqual(commands.parseCommandMessage('!newAction("Explain `!stop` (without executing it)")'), {
        commandName: '!newAction', args: ['Explain `!stop` (without executing it)'],
    });
});

test('detection, parsing and truncation select the same unquoted command', () => {
    const message = 'I mentioned `!craftRecipe`. Now stopping. !stop Trailing prose.';
    assert.equal(commands.containsCommand(message), '!stop');
    assert.deepEqual(commands.parseCommandMessage(message), { commandName: '!stop', args: [] });
    assert.equal(commands.truncCommandMessage(message), 'I mentioned `!craftRecipe`. Now stopping. !stop');
    assert.match(commands.parseCommandMessage('!craftRecipe'), /given 0 args, but requires 2/);
    assert.match(commands.parseCommandMessage('!notACommand'), /is not a command/);
    const repeated = 'Mention `!stop`. Now !stop';
    assert.equal(commands.commandStart(repeated), repeated.lastIndexOf('!stop'));
    assert.equal(commands.commandStart('Mention `!stop`.'), -1);
});

test('quoted owner/model messages remain conversation with no action or retry inference', async () => {
    const turns = [];
    const responses = [];
    let inferences = 0;
    const reply = 'The native `!craftRecipe` call was executed but consumed nothing.';
    const agent = {
        name: 'fixture', stop_epoch: 0,
        async checkTaskDone() {},
        bot: { modes: { flushBehaviorLog: () => '' } },
        self_prompter: {
            isActive: () => false,
            shouldInterrupt: () => false,
            handleUserPromptedCmd() { assert.fail('mention reached action handling'); },
        },
        history: {
            add: (source, message) => turns.push({ source, message }),
            save() {}, getHistory: () => turns,
        },
        prompter: { async promptConvo() { inferences++; return reply; } },
        routeResponse: (source, message) => responses.push(message),
    };
    const usedCommand = await Agent.prototype.handleMessage.call(agent, 'owner', 'Explain `!craftRecipe`.');
    assert.equal(usedCommand, false);
    assert.equal(inferences, 1);
    assert.deepEqual(responses, [reply]);
    assert.equal(turns.some(turn => turn.source === 'system'), false);
});

test('PT-9: a command named in a sentence is passed over for the real call after it', () => {
    const call = '!craftRecipe("dark_oak_planks", 1)';
    const message = `I'll use !craftRecipe to get the planks.\n${call} Trailing prose.`;
    assert.deepEqual(commands.parseCommandMessage(message), { commandName: '!craftRecipe', args: ['dark_oak_planks', 1] });
    assert.equal(commands.commandStart(message), message.indexOf(call));
    assert.equal(commands.truncCommandMessage(message), `I'll use !craftRecipe to get the planks.\n${call}`);
    assert.equal(commands.commandSlip(message), null);
    // Also an unknown one with a list, and the owner's safety word; no other command without one.
    assert.equal(commands.containsCommand('First !craftRecipe, but let me look: !inventory'), '!craftRecipe');
    assert.equal(commands.containsCommand('Not !craftRecipe, just !stop'), '!stop');
    assert.equal(commands.containsCommand('Not !craftRecipe. !craftIt("x")'), '!craftIt');
    // Nothing better follows: the mention is returned, as before, also when an unclosed quote ends the scan.
    for (const alone of ['Try !craftRecipe now', 'Try !craftRecipe, then !searchForBlock', 'Try !craftRecipe "now', 'Try !craftRecipe `now'])
        assert.equal(commands.commandStart(alone), 4, alone);
    assert.equal(commands.truncCommandMessage('Try !craftRecipe, then !searchForBlock'), 'Try !craftRecipe');
});

test('D1: a list of mentions runs none of them: the first gives its argument error', async () => {
    for (const [reply, first] of [
        ['Should I !craftRecipe the planks or !endGoal?', '!craftRecipe'],
        ['You can !craftRecipe the planks, !savedPlaces it, or !endGoal', '!craftRecipe'],
        ["I can't !goToPlayer from here; maybe !restart helps", '!goToPlayer'],
    ]) {
        assert.equal(commands.containsCommand(reply), first, reply);
        const out = await turn([reply, 'Sorry.']);
        assert.match(out.turns[2][1], new RegExp(`^Command ${first} was given 0 args, but requires`), reply);
        assert.deepEqual([out.inferences, out.used], [2, false], reply);
    }
});

test('PT-9: a malformed call is never replaced by another command, and never hides an unquoted !stop', () => {
    const slip = "!craftRecipe('dark_oak_planks', 1)";
    assert.equal(commands.commandStart(`Now ${slip}\n!inventory`), 4);
    assert.equal(commands.commandStart(`Now ${slip}\n!searchForBlock("stone", 64)`), 4);
    assert.equal(commands.containsCommand(`${slip} \`!stop\``), '!craftRecipe');
    const stop = `${slip}\n!stop`;
    assert.deepEqual(commands.parseCommandMessage(stop), { commandName: '!stop', args: [] });
    assert.equal(commands.commandStart(stop), stop.indexOf('!stop'));
    assert.equal(commands.commandSlip(stop), null);
    // The call itself, not the mention before it.
    assert.equal(commands.commandStart(`Use !craftRecipe: ${slip} !inventory`), 18);
});

const SLIP_ARGS = 'Not run: the arguments of !craftRecipe could not be read. Write !craftRecipe("recipe_name", 1) with double quotes, no argument names, no trailing comma and no double quote inside an argument.';
const slipCode = example => `Not run: write the command as plain text, outside code marks and quotes, for example ${example}.`;
const CRAFT = '!craftRecipe("dark_oak_planks", 1)';
for (const [message, hint] of [
    ["!craftRecipe('dark_oak_planks', 1)", SLIP_ARGS],
    ['On it. !craftRecipe(recipe_name="dark_oak_planks", num=1)', SLIP_ARGS],
    ['!craftRecipe("dark_oak_planks", 1,)', SLIP_ARGS],
    ['!craftRecipe(dark_oak_planks, 1)', SLIP_ARGS],
    ['!craftRecipe("dark "oak" planks", 1)', SLIP_ARGS],
    ['```js\n' + CRAFT + '\n```', slipCode('!craftRecipe("recipe_name", 1)')],
    ['``` ' + CRAFT + ' ```', slipCode('!craftRecipe("recipe_name", 1)')],
    ["~~~\n!craftRecipe('dark (oak)', 1)\n~~~\n", slipCode('!craftRecipe("recipe_name", 1)')],
    ['Crafting now.\n```\n' + CRAFT + '\n```', slipCode('!craftRecipe("recipe_name", 1)')],
    ['<tool_call>{"name":"craftRecipe","arguments":"{\\"num\\": 1}"}</tool_call>', slipCode('!craftRecipe("recipe_name", 1)')],
    ['<tool_call>{"name":"something_else"}</tool_call>', slipCode('!commandName("arg1", 1.2)')],
    // Not slips: plain calls, unknown names, mentions and examples.
    [CRAFT, null], ['!inventory', null], ['!stop()', null], ['!craftRecipe', null], ['!craftIt("x")', null], ['Hello!', null],
    // D2: the docs ask for mentions in backticks, so a wrapped name is an answer, also alone.
    ['`!stop`', null], ['`!stop()`', null], ['`!inventory`', null], ['```\n!stop\n```', null], ['Say this:\n```\n!stop\n```', null],
    ['`!craftIt("x")`', null], ['```\n' + CRAFT + '\n!stop()\n```', null], ['Use `' + CRAFT + '`', null],
    ['```\n' + CRAFT + '\n```\nThat is how it is written.', null],
    ...mentions.map(message => [message, null]),
]) {
    test(`PT-8: commandSlip ${hint ? 'answers' : 'leaves'} ${JSON.stringify(message)}`, () => assert.equal(commands.commandSlip(message), hint));
}

// A turn of the real handleMessage over scripted replies.
async function turn(replies, { source = 'owner', max = null } = {}) {
    const out = { turns: [], shown: [], alerts: [], inferences: 0 };
    const agent = {
        name: 'fixture', stop_epoch: 0, bot: { modes: { flushBehaviorLog: () => '' } },
        async checkTaskDone() {},
        self_prompter: { isActive: () => false, shouldInterrupt: () => false, handleUserPromptedCmd() {} },
        history: { add: (from, message) => { out.turns.push([from, message]); }, save() {}, getHistory: () => [] },
        prompter: { work_config: { chat: 'quiet' }, async promptConvo() { out.inferences++; return replies.shift() ?? ''; } },
        memory_bank: { getKeys: () => 'pit' },
        routeResponse: (to, message) => out.shown.push(message),
        openChat: (message, category) => out.alerts.push([message, category]),
    };
    setSettings({ language: 'en', max_commands: -1 });
    out.used = await Agent.prototype.handleMessage.call(agent, source, 'do it', max);
    return out;
}

test('PT-8: a slip goes back to the model whole with the hint, unseen by the owner; the corrected call runs', async () => {
    const slip = "Sure. !craftRecipe('dark_oak_planks', 1) and more";
    const out = await turn([slip, '!savedPlaces', 'Your place is the pit.']);
    assert.deepEqual(out.turns, [['owner', 'do it'], ['fixture', slip], ['system', SLIP_ARGS], ['fixture', '!savedPlaces'],
        ['system', 'Saved place names: pit'], ['fixture', 'Your place is the pit.']]);
    assert.deepEqual(out.shown, ['Your place is the pit.']);
    assert.deepEqual([out.alerts, out.used], [[], true]);
});

test('PT-8: three replies in a row that did not run end the turn with one alert; a command that ran resets the count', async () => {
    const bad = ["!craftRecipe('a', 1)", '!craftIt("x")', '!craftRecipe("dark_oak_planks")', '`' + CRAFT + '`'];
    const ALERT = [["I couldn't get that command right, so I stopped.", 'alert']];
    const out = await turn([...bad.slice(0, 3), 'never asked']);
    assert.deepEqual([out.inferences, out.alerts, out.used], [3, ALERT, false]);
    assert.match(out.turns.at(-1)[1], /given 1 args, but requires 2/);   // the last error stays in history
    // The same successful query over and over is no failure, and it resets the count.
    const mixed = await turn([bad[0], bad[1], ...Array(5).fill('!savedPlaces'), bad[2], bad[3], 'Done.']);
    assert.deepEqual([mixed.inferences, mixed.alerts, mixed.used], [10, [], true]);
    const later = await turn(['!savedPlaces', ...bad.slice(1), 'never asked']);
    assert.deepEqual([later.inferences, later.alerts, later.used], [4, ALERT, true]);
});

function fixture({ logs = 13, planks = 0, change = true, fail = false } = {}) {
    const bot = {
        output: '', interrupt_code: false,
        inventory: { slots: [] },
        recipesFor: () => [{}],
        armorManager: { equipAll() {} },
        emit() {},
        async craft(recipe, runs) {
            this.craftRuns = runs;
            if (change) { logs -= runs; planks += runs * 4; }
            update();
            if (fail) throw new Error('fixture craft failure');
        },
    };
    function update() {
        bot.inventory.slots = [
            { name: 'dark_oak_log', count: logs },
            ...(planks ? [{ name: 'dark_oak_planks', count: planks }] : []),
        ];
    }
    update();
    const agent = {
        bot,
        clearBotLogs() { bot.output = ''; bot.interrupt_code = false; },
    };
    agent.actions = new ActionManager(agent);
    return agent;
}

test('native craft reports input/output before, after and net change through action manager', async () => {
    const agent = fixture();
    const output = await commands.executeCommand(agent, '!craftRecipe("dark_oak_planks", 1)');
    assert.equal(agent.bot.craftRuns, 1);
    assert.match(output, /dark_oak_planks: 0 -> 4 \(net \+4\)/);
    assert.match(output, /dark_oak_log: 13 -> 12 \(net -1\)/);
    assert.doesNotMatch(output, /shortened/);
});

test('pre-existing output is separate from new output', async () => {
    const agent = fixture({ planks: 20 });
    await craftRecipe(agent.bot, 'dark_oak_planks', 2);
    assert.match(agent.bot.output, /dark_oak_planks: 20 -> 28 \(net \+8\)/);
    assert.match(agent.bot.output, /dark_oak_log: 13 -> 11 \(net -2\)/);
});

test('unchanged inventory is reported without claiming crafting success', async () => {
    const agent = fixture({ planks: 4, change: false });
    await craftRecipe(agent.bot, 'dark_oak_planks', 1);
    assert.match(agent.bot.output, /dark_oak_planks: 4 -> 4 \(net 0\)/);
    assert.match(agent.bot.output, /dark_oak_log: 13 -> 13 \(net 0\)/);
    assert.doesNotMatch(agent.bot.output, /Successfully crafted/);
});

test('limited batch reports actual counts and requested versus attempted runs', async () => {
    const agent = fixture({ logs: 1 });
    await craftRecipe(agent.bot, 'dark_oak_planks', 3);
    assert.equal(agent.bot.craftRuns, 1);
    assert.match(agent.bot.output, /requested 3 recipe runs; attempted 1/);
    assert.match(agent.bot.output, /dark_oak_planks: 0 -> 4 \(net \+4\)/);
    assert.match(agent.bot.output, /dark_oak_log: 1 -> 0 \(net -1\)/);
});

test('failed craft preserves observed partial changes and propagates the error', async () => {
    const agent = fixture({ fail: true });
    await assert.rejects(craftRecipe(agent.bot, 'dark_oak_planks', 1), /fixture craft failure/);
    assert.match(agent.bot.output, /dark_oak_planks: 0 -> 4 \(net \+4\)/);
    assert.match(agent.bot.output, /dark_oak_log: 13 -> 12 \(net -1\)/);
    assert.doesNotMatch(agent.bot.output, /Craft call returned|Successfully crafted/);
});

for (const timedout of [false, true]) {
    test(`generated action retains partial output on ${timedout ? 'timeout' : 'interruption'}`, async () => {
        setSettings({ language: 'en', allow_insecure_coding: true, code_timeout_mins: -1 });
        const agent = fixture();
        const turns = [];
        agent.history = { async add(role, content) { turns.push({role, content}); }, async save() {} };
        agent.coder = { async generateCode() {
            agent.bot.output = 'Broke oak_log at x:10, y:64, z:10.\n';
            agent.bot.interrupt_code = true;
            agent.actions.timedout = timedout;
            return null;
        } };
        const output = await commands.executeCommand(agent, '!newAction("Prepare site")');
        if (timedout) {
            assert.match(output, /Action interrupted[\s\S]*Broke oak_log/);
        } else {
            assert.equal(Boolean(output), false); // No immediate command-loop continuation during defense/stop.
            assert.equal(turns.length, 1);
            assert.equal(turns[0].role, 'system');
            assert.match(turns[0].content, /Action interrupted[\s\S]*Broke oak_log/);
        }
    });
}

test('successful generated action keeps its existing code/result report', async () => {
    setSettings({ language: 'en', allow_insecure_coding: true, code_timeout_mins: -1 });
    const agent = fixture();
    agent.coder = { async generateCode() { return 'Agent wrote this code: fixture. Code Output: verified fixture.'; } };
    assert.equal(await commands.executeCommand(agent, '!newAction("fixture")'),
        'Agent wrote this code: fixture. Code Output: verified fixture.');
});

test('cooperative interruption retains the report already consumed by Coder', async () => {
    setSettings({ language: 'en', allow_insecure_coding: true, code_timeout_mins: -1 });
    const agent = fixture();
    const turns = [];
    const partial = 'Agent wrote this code: fixture. Code Output: Action interrupted. Broke oak_log.';
    agent.history = { async add(role, content) { turns.push({role, content}); }, async save() {} };
    agent.coder = { async generateCode() {
        agent.bot.interrupt_code = true;
        agent.bot.output = ''; // Coder has already consumed it into its report.
        return partial;
    } };
    assert.equal(await commands.executeCommand(agent, '!newAction("fixture")'), undefined);
    assert.deepEqual(turns, [{role: 'system', content: partial}]);
});

test('site rejection reaches the model as intact JSON within the native output budget', async () => {
    const { BuildGoal } = await import('../src/agent/npc/build_goal.js');
    const agent = fixture();
    agent.bot.blockAt = position => ({name: position.y >= 90 ? 'grass_block' : 'dirt', boundingBox: 'block'});
    agent.npc = {
        constructions: {small_wood_house: {offset: -1, blocks: [[['planks']], [['air']]]}},
        build_goal: new BuildGoal(agent),
    };
    const output = await commands.executeCommand(agent, '!buildStructure("small_wood_house", -2433, 90, -149, 0, false)');
    assert.doesNotMatch(output, /shortened|skipping/);
    const result = JSON.parse(output.split('Structure small_wood_house: ')[1].split('. Retry')[0]);
    assert.equal(result.acted, false);
    assert.equal(result.complete, false);
    assert.deepEqual(result.issue, {
        kind: 'obstruction', position: {x: -2433, y: 90, z: -149}, observed: 'grass_block', required: 'air',
    });
});

test('PT-20: !searchWiki returns at most 4,000 characters and says when it was cut', async t => {
    const page = text => `<div id="mw-content-text"><div class="mw-parser-output">${text}</div></div>`;
    let text = 'x'.repeat(9000);
    t.mock.method(globalThis, 'fetch', async () => new Response(page(text)));
    const search = () => commands.getCommand('!searchWiki').perform({}, 'Creeper');
    const cut = await search();
    assert.equal(cut.length, 4000);
    assert.match(cut, /^x+\n\[Cut here: the page has 9000 characters\.\]$/);
    text = 'y'.repeat(4000);
    assert.equal(await search(), text);
});
