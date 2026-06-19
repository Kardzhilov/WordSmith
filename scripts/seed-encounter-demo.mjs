// Dev-only seed: creates a GM + several players with distinct characters and a
// GM-owned party so the Encounter Builder / combat simulator has real data.
// Run: node scripts/seed-encounter-demo.mjs   (backend must be up on :3000 with AUTO_VERIFY_EMAIL=true)
const BASE = process.env.SEED_API_BASE || 'http://localhost:3000/api';
const PASSWORD = 'DemoPass123!';

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try { json = text ? JSON.parse(text) : null; } catch { json = text; }
  return { status: res.status, json };
}

async function ensureUser(email, displayName) {
  const reg = await api('/auth/register', { method: 'POST', body: { email, password: PASSWORD, displayName } });
  if (reg.status !== 202 && reg.status !== 409) {
    throw new Error(`register ${email} failed: ${reg.status} ${JSON.stringify(reg.json)}`);
  }
  const login = await api('/auth/login', { method: 'POST', body: { email, password: PASSWORD } });
  if (login.status !== 200) throw new Error(`login ${email} failed: ${login.status} ${JSON.stringify(login.json)}`);
  return login.json.accessToken;
}

async function createCharacter(token, c) {
  const res = await api('/characters', { method: 'POST', token, body: c });
  if (res.status !== 201) throw new Error(`character ${c.name} failed: ${res.status} ${JSON.stringify(res.json)}`);
  return res.json.id;
}

const players = [
  {
    email: 'aria@demo.test', displayName: 'Aria (Player)',
    character: {
      name: 'Aria Storm', species: 'Human', level: 3, xp: 600, growth: 1, age: 22,
      maxHealth: 30, currentHealth: 30, maxStamina: 24, currentStamina: 24,
      defense: 3, regenerationRate: 2, speed: 5, shield: false,
      words: ['Ignite', 'Barrier', 'Mend'], wordsNum: 3, credits: 120,
    },
  },
  {
    email: 'bron@demo.test', displayName: 'Bron (Player)',
    character: {
      name: 'Bron Ashveil', species: 'Dwarf', level: 6, xp: 2600, growth: 2, age: 48,
      maxHealth: 58, currentHealth: 58, maxStamina: 18, currentStamina: 18,
      defense: 6, regenerationRate: 1, speed: 3, shield: true,
      words: ['Fortify', 'Strike', 'Endure', 'Rally'], wordsNum: 4, credits: 240,
    },
  },
  {
    email: 'lysa@demo.test', displayName: 'Lysa (Player)',
    character: {
      name: 'Lysa Quill', species: 'Elf', level: 9, xp: 5400, growth: 3, age: 130,
      maxHealth: 42, currentHealth: 42, maxStamina: 36, currentStamina: 36,
      defense: 4, regenerationRate: 3, speed: 7, shield: false,
      words: ['Hex', 'Volley', 'Haste', 'Drain', 'Ward'], wordsNum: 5, credits: 360,
    },
  },
  {
    email: 'kade@demo.test', displayName: 'Kade (Player)',
    character: {
      name: 'Kade Vesper', species: 'Halfling', level: 4, xp: 1100, growth: 1, age: 27,
      maxHealth: 34, currentHealth: 34, maxStamina: 28, currentStamina: 28,
      defense: 4, regenerationRate: 2, speed: 6, shield: false,
      words: ['Dash', 'Pierce', 'Vanish'], wordsNum: 3, credits: 150,
    },
  },
];

async function main() {
  console.log('Seeding encounter demo data against', BASE);

  const gmToken = await ensureUser('gm@demo.test', 'Dungeon Master');
  console.log('GM ready: gm@demo.test');

  const charIds = [];
  for (const p of players) {
    const token = await ensureUser(p.email, p.displayName);
    const id = await createCharacter(token, p.character);
    charIds.push({ name: p.character.name, level: p.character.level, id, token });
    console.log(`  created ${p.character.name} (Lv ${p.character.level})`);
  }

  const party = await api('/parties', {
    method: 'POST', token: gmToken,
    body: { name: 'The Iron Circle', description: 'Demo party for the encounter simulator', rank: 'C' },
  });
  if (party.status !== 201) throw new Error(`party create failed: ${party.status} ${JSON.stringify(party.json)}`);
  const inviteCode = party.json.inviteCode;
  console.log(`Party "The Iron Circle" created (id ${party.json.id}), invite ${inviteCode}`);

  for (const c of charIds) {
    const join = await api('/parties/join-by-code', {
      method: 'POST', token: c.token, body: { inviteCode, characterId: c.id },
    });
    if (join.status !== 201 && join.status !== 200) {
      throw new Error(`join ${c.name} failed: ${join.status} ${JSON.stringify(join.json)}`);
    }
    console.log(`  ${c.name} joined the party`);
  }

  console.log('\n=== DONE ===');
  console.log('GM login:  gm@demo.test  /  ' + PASSWORD);
  console.log('Players:   aria@/bron@/lysa@/kade@demo.test  /  ' + PASSWORD);
  console.log('Party:     The Iron Circle (4 members, levels 3/6/9/4)');
}

main().catch((e) => { console.error('SEED FAILED:', e.message); process.exit(1); });
