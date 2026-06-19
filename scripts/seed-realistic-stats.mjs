// Re-seed the 5 demo characters with stats that follow the real WordSmith rules:
// species base stats (packages/frontend/src/data/speciesStartStats.json) plus growth
// points earned per level ((level-1) * growthGain) spent at the species' exchange rates.
// Full payloads are sent so the backend never defaults omitted fields away.
//
// Growth math (all earned growth spent; growth left = 0; xp consumed = 0 leftover):
//   Aria  Human  L3: base h13 s5 reg1 def40 spd10 gg7 ; earned 14 -> +5h +2s +4def(+2/2) +1reg(3)
//   Kade  Moleman L4: base h10 s6 reg2 def45 spd9  gg8 ; earned 24 -> +9h +4s +10def(+5/2) +2spd(5) +1reg(2)
//   Bron  Dwarf  L6: base h14 s4 reg1 def50 spd8  gg8 ; earned 40 -> +10h +6s +8def(+2/2) +2reg(3) +4spd(5)
//   Lysa  Elf    L9: base h12 s6 reg1 def45 spd10 gg8 ; earned 64 -> +14h +10s +20def(+5/2) +4reg(3) +8spd(5)
//   Mara  Human  L8: base h13 s5 reg1 def40 spd10 gg7 ; earned 49 -> +20h +8s +10def(+2/2) +2reg(3) +2spd(5)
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
const login = async (email) => {
  const r = await api('/auth/login', { method: 'POST', body: { email, password: PASSWORD } });
  if (r.status !== 200) throw new Error(`login ${email}: ${JSON.stringify(r.json)}`);
  return r.json.accessToken;
};
const ability = (id, name, damageBase, damageType, totalCost) => ({ id, name, primaryCategory: 'damage', damageBase, damageType, totalCost });

// email -> { name, species, full stat block }
const blocks = {
  'aria@demo.test': {
    name: 'Aria Storm', species: 'Human', level: 3, xp: 0, growth: 0, growthGain: 7, age: 22,
    maxHealth: 18, currentHealth: 18, maxStamina: 7, currentStamina: 7, defense: 44, regenerationRate: 2, speed: 10,
    shield: false, words: ['Ignite', 'Barrier', 'Mend'], wordsNum: 7,
    specialCombatAbilities: [ability('aria-firebolt', 'Firebolt', '2d6', 'Fire', 3)],
  },
  'kade@demo.test': {
    name: 'Kade Vesper', species: 'Moleman', level: 4, xp: 0, growth: 0, growthGain: 8, age: 27,
    maxHealth: 19, currentHealth: 19, maxStamina: 10, currentStamina: 10, defense: 55, regenerationRate: 3, speed: 11,
    shield: false, words: ['Dash', 'Pierce', 'Vanish'], wordsNum: 9,
    specialCombatAbilities: [ability('kade-backstab', 'Backstab', '2d4+2', 'Normal', 2)],
  },
  'bron@demo.test': {
    name: 'Bron Ashveil', species: 'Dwarf', level: 6, xp: 0, growth: 0, growthGain: 8, age: 48,
    maxHealth: 24, currentHealth: 24, maxStamina: 10, currentStamina: 10, defense: 58, regenerationRate: 3, speed: 12,
    shield: true, words: ['Fortify', 'Strike', 'Endure', 'Rally'], wordsNum: 13,
    specialCombatAbilities: [ability('bron-crush', 'Crushing Blow', '2d8', 'Normal', 3)],
  },
  'lysa@demo.test': {
    name: 'Lysa Quill', species: 'Elf', level: 9, xp: 0, growth: 0, growthGain: 8, age: 130,
    maxHealth: 26, currentHealth: 26, maxStamina: 16, currentStamina: 16, defense: 65, regenerationRate: 5, speed: 18,
    shield: false, words: ['Hex', 'Volley', 'Haste', 'Drain', 'Ward'], wordsNum: 19,
    specialCombatAbilities: [ability('lysa-volley', 'Arcane Volley', '3d6', 'Magic', 4)],
  },
};
const wardenBlock = {
  name: 'Warden Mara', species: 'Human', level: 8, xp: 0, growth: 0, growthGain: 7, age: 35,
  maxHealth: 33, currentHealth: 33, maxStamina: 13, currentStamina: 13, defense: 50, regenerationRate: 3, speed: 12,
  shield: true, words: ['Command', 'Shield', 'Smite', 'Inspire'], wordsNum: 17,
  specialCombatAbilities: [ability('mara-smite', 'Smite', '2d6+2', 'Holy', 3)],
};

async function applyBlock(token, block) {
  const chars = (await api('/characters', { token })).json;
  const char = chars.find(c => c.name === block.name) ?? chars[0];
  const put = await api(`/characters/${char.id}`, { method: 'PUT', token, body: { ...char, ...block } });
  if (put.status !== 200) throw new Error(`PUT ${block.name}: ${put.status} ${JSON.stringify(put.json)}`);
  console.log(`  ${block.name} (${block.species} L${block.level}): HP${block.maxHealth} stam${block.maxStamina} def${block.defense} reg${block.regenerationRate} spd${block.speed}`);
}

async function main() {
  console.log('Seeding rules-accurate stats...');
  for (const [email, block] of Object.entries(blocks)) {
    await applyBlock(await login(email), block);
  }
  await applyBlock(await login('gm@demo.test'), wardenBlock);
  console.log('DONE.');
}
main().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
