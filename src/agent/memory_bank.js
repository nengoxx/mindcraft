import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'fs';
import path from 'path';
import { botDataPath } from '../utils/runtime_paths.js';

// Fork carry (PT-10, REQ-FIND-17 pulled forward): the saved places live in the
// bot's places.json, so a restart keeps them. Each is {name, x, y, z, dimension};
// a name is found by its normal form.
export const PLACES_SHOWN = 20;   // names listed in one line, the newest

// "The Pit", "my_pit" and "pit" are one place.
const normal = name => String(name).toLowerCase().replace(/[\s_-]+/g, ' ').trim().replace(/^(?:the|my|our|your) /, '');

const valid = place => typeof place?.name === 'string' && [place.x, place.y, place.z].every(Number.isFinite);

export class MemoryBank {
	constructor(bot_name) {
		this.file = botDataPath(bot_name, 'places.json');
		this.places = new Map();   // normal form → place, the newest last
		this.load();
	}

	// An unreadable file is kept aside, never overwritten.
	load() {
		if (!existsSync(this.file)) return;
		try {
			const places = JSON.parse(readFileSync(this.file, 'utf8'));
			if (!Array.isArray(places) || !places.every(valid)) throw new Error('not a list of places');
			for (const place of places) this.places.set(normal(place.name), place);
		} catch (err) {
			const aside = `${this.file}.unreadable-${Date.now()}`;
			console.error(`Could not read the saved places (${err.message}); starting with none, the file is kept as ${aside}`);
			try {
				renameSync(this.file, aside);
			} catch (error) {
				console.error('Could not move it aside, so places are not saved until a restart:', error.message);
				this.file = null;
			}
		}
	}

	save() {
		if (!this.file) return;
		try {
			mkdirSync(path.dirname(this.file), { recursive: true });
			const tmp = `${this.file}.${process.pid}.tmp`;
			writeFileSync(tmp, JSON.stringify([...this.places.values()], null, 2));
			renameSync(tmp, this.file);
		} catch (err) {
			console.error('Could not save the places:', err.message);
		}
	}

	rememberPlace(name, x, y, z, dimension) {
		const key = normal(name);
		this.places.delete(key);
		this.places.set(key, { name, x, y, z, dimension });
		this.save();
	}

	recallPlace(name) {
		return this.places.get(normal(name));
	}

	getKeys() {
		return [...this.places.values()].slice(-PLACES_SHOWN).map(place => place.name).join(', ');
	}
}
