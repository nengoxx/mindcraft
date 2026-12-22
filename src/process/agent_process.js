import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { logoutAgent } from '../mindcraft/mindserver.js';

const init_agent_path = fileURLToPath(new URL('./init_agent.js', import.meta.url));

// Fork carry (PT-12): a run shorter than this is a quick exit (a failed login,
// a restart asked for right after a start), tried again after a growing delay,
// at most so many times in a row.
const QUICK_EXIT_MS = 10000;
const RETRY_FIRST_MS = 10000;
const RETRY_MAX_MS = 60000;
const RETRY_LIMIT = 10;

export class AgentProcess {
    constructor(name, port) {
        this.name = name;
        this.port = port;
        // Fork carry (PT-12): the one restart intent. Every start, stop and
        // forced restart takes a new number, so an older one that still waits
        // (a retry's delay, a child's exit) sees it is no longer wanted.
        this.intent = 0;
        this.quick_exits = 0;   // in a row
    }

    newIntent() {
        clearTimeout(this.retry);
        return ++this.intent;
    }

    // A signal went out and the child has not exited yet.
    get stopping() {
        return Boolean(this.running && this.process?.killed);
    }

    start(load_memory=false, init_message=null, count_id=0) {
        const intent = this.newIntent();
        this.count_id = count_id;
        this.running = true;

        let args = [init_agent_path, this.name];
        args.push('-n', this.name);
        args.push('-c', count_id);
        if (load_memory)
            args.push('-l', load_memory);
        if (init_message)
            args.push('-m', init_message);
        args.push('-p', this.port);

        const agentProcess = spawn(process.execPath, args, {
            stdio: 'inherit',
            stderr: 'inherit',
        });
        
        const started = Date.now();
        agentProcess.on('exit', (code, signal) => {
            console.log(`Agent process exited with code ${code} and signal ${signal}`);
            this.running = false;
            logoutAgent(this.name);
            
            if (code > 1) {
                console.log(`Ending task`);
                process.exit(code);
            }

            if (code !== 0 && signal !== 'SIGINT' && this.intent === intent) {
                if (Date.now() - started >= QUICK_EXIT_MS) {
                    this.quick_exits = 0;
                    console.log('Restarting agent...');
                    this.start(true, 'Agent process restarted.', count_id);
                    return;
                }
                if (this.quick_exits >= RETRY_LIMIT) {
                    console.error(`Agent process exited too quickly ${RETRY_LIMIT + 1} times in a row and will not be restarted.`);
                    return;
                }
                const delay = Math.min(RETRY_FIRST_MS * 2 ** this.quick_exits, RETRY_MAX_MS);
                this.quick_exits++;
                console.error(`Agent process exited too quickly; trying again in ${delay / 1000} s (${this.quick_exits} of ${RETRY_LIMIT}).`);
                // The same start again: one that never got in must not turn a
                // fresh start into a restart, which loads the old memory.
                this.retry = setTimeout(() => {
                    if (this.intent === intent) this.start(load_memory, init_message, count_id);
                }, delay);
            }
        });
    
        agentProcess.on('error', (err) => {
            console.error('Agent process error:', err);
        });

        this.process = agentProcess;
    }

    stop() {
        this.newIntent();   // also when no process runs: a retry may wait
        this.quick_exits = 0;
        if (!this.running) return;
        this.process.kill('SIGINT');
    }

    forceRestart() {
        const intent = this.newIntent();
        this.quick_exits = 0;
        if (this.running && this.process) {
            console.log(`Agent process for ${this.name} is still running. Attempting to force restart.`);
            
            const restartTimeout = setTimeout(() => {
                console.warn(`Agent ${this.name} did not stop in time. It might be stuck.`);
            }, 5000); // 5 seconds to exit

            this.process.once('exit', () => {
                 clearTimeout(restartTimeout);
                 if (this.intent !== intent) return;
                 console.log(`Stopped hanging agent ${this.name}. Now restarting.`);
                 this.start(true, 'Agent process restarted.', this.count_id);
            });
            if (!this.process.killed) this.process.kill('SIGINT');
        } else {
             this.start(true, 'Agent process restarted.', this.count_id);
        }
    }
}