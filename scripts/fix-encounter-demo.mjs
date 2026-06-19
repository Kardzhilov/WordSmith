// Repair demo data so the encounter simulator produces meaningful results:
//  - give each player character a real machine-readable damage ability
//    (specialCombatAbilities with primaryCategory:'damage' + damageBase),
//    because the simulator ignores flavour `words` and otherwise falls back
//    to a 1d4 attack that defense fully absorbs.
//  - repair Warden Mara, whose stats were wiped by an earlier sparse PUT.
// Full payloads are sent on every PUT so omitted fields are never defaulted away.
const BASE = 'http://localhost:3000/api';
const PASSWORD = 'DemoPass123!';

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json; try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, json };
}

async function login(email) {
  const r = await api('/auth/login', { method: 'POST', body: { email, password: PASSWORD } });
  if (r.status !== 200) throw new Error(`login ${email}: ${r.status} ${JSON.stringify(r.json)}`);
  return r.json.accessToken;
}

function ability(id, name, damageBase, damageType, totalCost) {
  return { id, name, primaryCategory: 'damage', damageBase, damageType, totalCost };
}

const abilitiesByName = {
  'Aria Storm': [ability('aria-firebolt', 'Firebolt', '2d6', 'Fire', 3)],
  'Kade Vesper': [ability('kade-backstab', 'Backstab', '2d4+2', 'Normal', 2)],
  'Lysa Quill': [ability('lysa-volley', 'Arcane Volley', '3d6', 'Magic', 4)],
  'Bron Ashveil': [ability('bron-crush', 'Crushing Blow', '2d8', 'Normal', 3)],
};

async function repairPlayer(email) {
  const token = await login(email);
  const chars = (await api('/characters', { token })).json;
  const char = chars[0];
  const abilities = abilitiesByName[char.name];
  if (!abilities) { console.log(`  (skip ${char.name}: no ability mapping)`); return; }
  const body = { ...char, specialCombatAbilities: abilities };
  const put = await api(`/characters/${char.id}`, { method: 'PUT', token, body });
  if (put.status !== 200) throw new Error(`PUT ${char.name}: ${put.status} ${JSON.stringify(put.json)}`);
  console.log(`  ${char.name}: added ${abilities[0].name} (${abilities[0].damageBase} ${abilities[0].damageType})`);
}

async function repairWarden() {
  const token = await login('gm@demo.test');
  const chars = (await api('/characters', { token })).json;
  const char = chars.find(c => c.name === 'Warden Mara') ?? chars[0];
  const body = {
    ...char,
    name: 'Warden Mara', species: 'Human', level: 8, xp: 4200, growth: 2, age: 35,
    maxHealth: 50, currentHealth: 50, maxStamina: 30, currentStamina: 30,
    defense: 5, regenerationRate: 2, speed: 5, shield: true,
    words: ['Command', 'Shield', 'Smite', 'Inspire'], wordsNum: 4, credits: 500,
    specialCombatAbilities: [ability('mara-smite', 'Smite', '2d6+2', 'Holy', 3)],
  };
  const put = await api(`/characters/${char.id}`, { method: 'PUT', token, body });
  if (put.status !== 200) throw new Error(`PUT Warden: ${put.status} ${JSON.stringify(put.json)}`);
  console.log('  Warden Mara: restored Lv8 / 50 HP / def 5 and added Smite (2d6+2 Holy)');
}

async function main() {
  console.log('Repairing encounter demo data...');
  for (const email of ['aria@demo.test', 'kade@demo.test', 'lysa@demo.test', 'bron@demo.test']) {
    await repairPlayer(email);
  }
  await repairWarden();
  console.log('DONE — re-run the simulation in the Encounter Builder.');
}
main().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
