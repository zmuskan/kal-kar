// Writes the Player Manual and the City Directory from the game's own words and data: npm run docs
import { writeFileSync } from 'node:fs';
import { buildCity } from '../game/city.js';
import { directory, directoryPage } from '../game/directory.js';
import { markdown } from '../game/manual.js';
import { advisoryPage } from '../game/advice.js';
const put = (name, text) => { writeFileSync(new URL(`../docs/${name}`, import.meta.url), text); console.log(`docs/${name}`); };
put('CONTENT_ADVISORY.md', advisoryPage()); put('PLAYER_MANUAL.md', markdown()); put('CITY_DIRECTORY.md', directoryPage(directory(buildCity())));
