// EMBERWORKS boot: one game, one canvas, no network, no libraries.
// The game is the table; main.ts copies it and the screenshots to /output.
import { Game } from './game.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__game = game; // playtest hook: lets the harness read live state
game.run();
