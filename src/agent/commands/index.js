import { getBlockId, getItemId } from "../../utils/mcdata.js";
import { actionsList } from './actions.js';
import { queryList } from './queries.js';
import { workCommands } from '../work/commands.js';

let suppressNoDomainWarning = true;

const commandList = queryList.concat(actionsList, workCommands); // fork carry: task commands (REQ-TRN-13)
const commandMap = {};
for (let command of commandList) {
    commandMap[command.name] = command;
}

export function getCommand(name) {
    return commandMap[name];
}

export function blacklistCommands(commands) {
    const unblockable = ['!stop', '!stats', '!inventory', '!goal'];
    for (let command_name of commands) {
        if (unblockable.includes(command_name)){
            console.warn(`Command ${command_name} is unblockable`);
            continue;
        }
        delete commandMap[command_name];
        delete commandList.find(command => command.name === command_name);
    }
}

const commandRegex = /!(\w+)(?:\(((?:-?\d+(?:\.\d+)?|true|false|"[^"]*")(?:\s*,\s*(?:-?\d+(?:\.\d+)?|true|false|"[^"]*"))*)\))?/
const argRegex = /-?\d+(?:\.\d+)?|true|false|"[^"]*"/g;

// Use the same match (including its original offset) for detection, parsing and
// truncation. Quotes/code are mentions; bare commands retain the inline syntax.
// Fork carry (PT-9): the first match is not always the call. A command that
// needs arguments, named without a list, is held back while the scan goes on: a
// later match with a list wins, never one without (it may be a mention too).
// A malformed call ("(" follows, the list is refused) is held back too, and no
// other call wins over it: a slip never turns into another command. `!stop`
// wins over both: neither hides a stop.
function matchCommand(message) {
    let held = null;
    let malformed = false;
    for (let i = 0; i < message.length; i++) {
        const char = message[i];
        if (char === '\\') { i++; continue; }
        if (i === 0 || message[i - 1] === '\n') {
            const blockquote = message.slice(i).match(/^[\t ]*>[^\r\n]*/);
            if (blockquote) { i += blockquote[0].length - 1; continue; }
        }
        if (char === '`' || message.startsWith('~~~', i)) {
            const delimiter = message.slice(i).match(char === '`' ? /^`+/ : /^~+/)[0];
            const end = message.indexOf(delimiter, i + delimiter.length);
            if (end === -1) return held; // An unfinished code span is still quoted.
            i = end + delimiter.length - 1;
            continue;
        }
        const quoteEnd = { '"': '"', "'": "'", '“': '”', '‘': '’' }[char];
        // Apostrophes within words (I'll, player's) do not begin quotations.
        if (quoteEnd && !(char === "'" && /[\p{L}\p{N}]/u.test(message[i - 1] || ''))) {
            let end = i + 1;
            for (; end < message.length; end++) {
                if (message[end] === '\\') { end++; continue; }
                if (message[end] === quoteEnd) {
                    if ((quoteEnd === "'" || quoteEnd === '’') &&
                        /[\p{L}\p{N}]/u.test(message[end - 1] || '') &&
                        /[\p{L}\p{N}]/u.test(message[end + 1] || '')) continue;
                    break;
                }
            }
            if (end === message.length) return held;
            i = end;
            continue;
        }
        if (char === '!') {
            const match = message.slice(i).match(commandRegex);
            if (match?.index === 0) {
                match.index = i;
                const command = getCommand('!' + match[1]);
                const noList = match[2] === undefined;
                if (command && noList && numParams(command) > 0) {
                    const bracket = message[i + match[0].length] === '(';
                    if (!held || (bracket && !malformed)) { held = match; malformed = bracket; }
                } else if (!held || match[1] === 'stop' || (!malformed && !noList)) return match;
            }
        }
    }
    return held;
}

// The call as the model should write it, from the command's parameters.
function exampleCall(command) {
    const args = Object.entries(command.params ?? {}).map(([name, { type }]) =>
        type === 'int' || type === 'float' ? 1 : type === 'boolean' ? 'true' : `"${name}"`);
    return command.name + (args.length ? `(${args.join(', ')})` : '');
}

// Text that is wholly one call of an existing command (its name and what stands
// in its brackets, readable or not), or null.
function wholeCall(text) {
    const [, name, args] = text.trim().replace(/"[^"]*"|'[^']*'/g, '""').match(/^!(\w+)(?:\(([^()]*)\))?$/) ?? [];
    const command = getCommand('!' + name);
    return command ? { command, args } : null;
}

// Fork carry (PT-8): a reply that means to run a command but cannot: one line
// back to the model with the form to use, or null. Mentions stay conversation:
// in a sentence, and a wrapped command without arguments also as the whole
// reply (the command docs ask for mentions in backticks).
export function commandSlip(message) {
    const match = matchCommand(message);
    if (match) {
        const command = getCommand('!' + match[1]);
        if (!command || !numParams(command) || match[2] !== undefined || message[match.index + match[0].length] !== '(') return null;
        return `Not run: the arguments of ${command.name} could not be read. Write ${exampleCall(command)} with double quotes, no argument names, no trailing comma and no double quote inside an argument.`;
    }
    const text = message.trim();
    // A fence's first line may name a language.
    const inside = code => {
        const call = code && wholeCall(code.replace(/^[\w+-]*[\t ]*\n/, ''));
        return call?.args ? call.command : null;
    };
    const whole = text.match(/^(`+|~{3,})((?:(?!\1)[\s\S])+)\1$/);
    const last = text.match(/(`{3,}|~{3,})((?:(?!\1)[\s\S])+)\1$/);
    const command = inside(whole?.[2]) ?? inside(last?.[2]);
    let example = command && exampleCall(command);
    if (!example && text.includes('<tool_call>')) {
        const named = getCommand('!' + text.match(/"name"\s*:\s*"!?(\w+)"/)?.[1]);
        example = named ? exampleCall(named) : '!commandName("arg1", 1.2)';
    }
    return example ? `Not run: write the command as plain text, outside code marks and quotes, for example ${example}.` : null;
}

export function containsCommand(message) {
    const commandMatch = matchCommand(message);
    if (commandMatch)
        return "!" + commandMatch[1];
    return null;
}

export function commandStart(message) {
    return matchCommand(message)?.index ?? -1;
}

export function commandExists(commandName) {
    if (!commandName.startsWith("!"))
        commandName = "!" + commandName;
    return commandMap[commandName] !== undefined;
}

/**
 * Converts a string into a boolean.
 * @param {string} input
 * @returns {boolean | null} the boolean or `null` if it could not be parsed.
 * */
function parseBoolean(input) {
    switch(input.toLowerCase()) {
        case 'false': //These are interpreted as flase;
        case 'f':
        case '0':
        case 'off':
            return false;
        case 'true': //These are interpreted as true;
        case 't':
        case '1':
        case 'on':
            return true;
        default:
            return null;
    }
}

/**
 * @param {number} value - the value to check
 * @param {number} lowerBound
 * @param {number} upperBound
 * @param {string} endpointType - The type of the endpoints represented as a two character string. `'[)'` `'()'` 
 */
function checkInInterval(number, lowerBound, upperBound, endpointType) {
    switch (endpointType) {
        case '[)':
            return lowerBound <= number && number < upperBound;
        case '()':
            return lowerBound < number && number < upperBound;
        case '(]':
            return lowerBound < number && number <= upperBound;
        case '[]':
            return lowerBound <= number && number <= upperBound;
        default:
            throw new Error('Unknown endpoint type:', endpointType)
    }
}



// todo: handle arrays?
/**
 * Returns an object containing the command, the command name, and the comand parameters.
 * If parsing unsuccessful, returns an error message as a string.
 * @param {string} message - A message from a player or language model containing a command.
 * @returns {string | Object}
 */
export function parseCommandMessage(message) {
    const commandMatch = matchCommand(message);
    if (!commandMatch) return `Command is incorrectly formatted`;

    const commandName = "!"+commandMatch[1];

    let args;
    if (commandMatch[2]) args = commandMatch[2].match(argRegex);
    else args = [];

    const command = getCommand(commandName);
    if(!command) return `${commandName} is not a command.`

    const params = commandParams(command);
    const paramNames = commandParamNames(command);
    
    if (args.length !== params.length)
        return `Command ${command.name} was given ${args.length} args, but requires ${params.length} args.`;

    
    for (let i = 0; i < args.length; i++) {
        const param = params[i];
        //Remove any extra characters
        let arg = args[i].trim();
        if ((arg.startsWith('"') && arg.endsWith('"')) || (arg.startsWith("'") && arg.endsWith("'"))) {
            arg = arg.substring(1, arg.length-1);
        }
        
        //Convert to the correct type
        switch(param.type) {
            case 'int':
                arg = Number.parseInt(arg); break;
            case 'float':
                arg = Number.parseFloat(arg); break;
            case 'boolean':
                arg = parseBoolean(arg); break;
            case 'BlockName':
            case 'BlockOrItemName':
            case 'ItemName':
                if (arg.endsWith('plank') || arg.endsWith('seed'))
                    arg += 's'; // add 's' to for common mistakes like "oak_plank" or "wheat_seed"
            case 'string':
                break;
            default:
                throw new Error(`Command '${commandName}' parameter '${paramNames[i]}' has an unknown type: ${param.type}`);
        }
        if(arg === null || Number.isNaN(arg))
            return `Error: Param '${paramNames[i]}' must be of type ${param.type}.`

        if(typeof arg === 'number') { //Check the domain of numbers
            const domain = param.domain;
            if(domain) {
                /**
                 * Javascript has a built in object for sets but not intervals.
                 * Currently the interval (lowerbound,upperbound] is represented as an Array: `[lowerbound, upperbound, '(]']`
                 */
                if (!domain[2]) domain[2] = '[)'; //By default, lower bound is included. Upper is not.

                if(!checkInInterval(arg, ...domain)) {
                    return `Error: Param '${paramNames[i]}' must be an element of ${domain[2][0]}${domain[0]}, ${domain[1]}${domain[2][1]}.`;
                    //Alternatively arg could be set to the nearest value in the domain.
                }
            } else if (!suppressNoDomainWarning) {
                console.warn(`Command '${commandName}' parameter '${paramNames[i]}' has no domain set. Expect any value [-Infinity, Infinity].`)
                suppressNoDomainWarning = true; //Don't spam console. Only give the warning once.
            }
        } else if(param.type === 'BlockName') { //Check that there is a block with this name
            if(getBlockId(arg) == null) return  `Invalid block type: ${arg}.`
        } else if(param.type === 'ItemName') { //Check that there is an item with this name
            if(getItemId(arg) == null) return `Invalid item type: ${arg}.`
        } else if(param.type === 'BlockOrItemName') {
            if(getBlockId(arg) == null && getItemId(arg) == null) return  `Invalid block or item type: ${arg}.`
        }
        args[i] = arg;
    }
    
    return { commandName, args };
}

export function truncCommandMessage(message) {
    const commandMatch = matchCommand(message);
    if (commandMatch) {
        return message.substring(0, commandMatch.index + commandMatch[0].length);
    }
    return message;
}

export function isAction(name) {
    return actionsList.find(action => action.name === name) !== undefined;
}

/**
 * @param {Object} command
 * @returns {Object[]} The command's parameters.
 */
function commandParams(command) {
    if (!command.params)
        return [];
    return Object.values(command.params);
}

/**
 * @param {Object} command
 * @returns {string[]} The names of the command's parameters.
 */
function commandParamNames(command) {
    if (!command.params)
        return [];
    return Object.keys(command.params);
}

function numParams(command) {
    return commandParams(command).length;
}

export async function executeCommand(agent, message) {
    let parsed = parseCommandMessage(message);
    if (typeof parsed === 'string')
        return parsed; //The command was incorrectly formatted or an invalid input was given.
    else {
        console.log('parsed command:', parsed);
        const command = getCommand(parsed.commandName);
        let numArgs = 0;
        if (parsed.args) {
            numArgs = parsed.args.length;
        }
        if (numArgs !== numParams(command))
            return `Command ${command.name} was given ${numArgs} args, but requires ${numParams(command)} args.`;
        else {
            const result = await command.perform(agent, ...parsed.args);
            return result;
        }
    }
}

export function getCommandDocs(agent) {
    const typeTranslations = {
        //This was added to keep the prompt the same as before type checks were implemented.
        //If the language model is giving invalid inputs changing this might help.
        'float':             'number',
        'int':               'number',
        'BlockName':         'string',
        'ItemName':          'string',
        'BlockOrItemName':   'string',
        'boolean':           'bool'
    }
    let docs = `\n*COMMAND DOCS\n You can use the following commands to perform actions and get information about the world. 
    Use the commands with the syntax: !commandName or !commandName("arg1", 1.2, ...) if the command takes arguments.\n
    Do not use codeblocks. Use double quotes for strings. Only use one command in each response, trailing commands and comments will be ignored.
    Write execution commands outside quotes/backticks. Put command mentions in backticks; quoted text and codeblocks are not executed.\n`;
    for (let command of commandList) {
        if (agent.blocked_actions.includes(command.name)) {
            continue;
        }
        docs += command.name + ': ' + command.description + '\n';
        if (command.params) {
            docs += 'Params:\n';
            for (let param in command.params) {
                docs += `${param}: (${typeTranslations[command.params[param].type]??command.params[param].type}) ${command.params[param].description}\n`;
            }
        }
    }
    return docs + '*\n';
}
