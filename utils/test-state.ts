import { writeFileSync, readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const STATE_FILE = join(__dirname, '../test-state.json');

export function saveTestState(state: Record<string, any>): void {
    writeFileSync(STATE_FILE, JSON.stringify(state, null, 2));
}

export function loadTestState(): Record<string, any> {
    try {
        if (existsSync(STATE_FILE)) {
            return JSON.parse(readFileSync(STATE_FILE, 'utf8'));
        }
    } catch (error) {
        console.error('Error loading test state:', error);
    }
    return {};
}