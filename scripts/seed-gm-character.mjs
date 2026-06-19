// Follow-up seed: give the GM an active character that belongs to The Iron Circle
// so the Encounter Builder's active-party gate is satisfied.
const BASE = 'http://localhost:3000/api';
const PARTY_ID = '2f208c6d-d68d-46bd-b75d-9078d561a856';
const INVITE = 'QygvI41NP4mDzAHis4P&LXI+j!$IcxsG';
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

async function main() {
  const login = await api('/auth/login', { method: 'POST', body: { email: 'gm@demo.test', password: PASSWORD } });
  if (login.status !== 200) throw new Error('GM login failed: ' + JSON.stringify(login.json));
  const token = login.json.accessToken;

  // GM's own character (admin/observer avatar in the party).
  const charRes = await api('/characters', { method: 'POST', token, body: {
    name: 'Warden Mara', species: 'Human', level: 8, xp: 4200, growth: 2, age: 35,
    maxHealth: 50, currentHealth: 50, maxStamina: 30, currentStamina: 30,
    defense: 5, regenerationRate: 2, speed: 5, shield: true,
    words: ['Command', 'Shield', 'Smite', 'Inspire'], wordsNum: 4, credits: 500,
  }});
  if (charRes.status !== 201) throw new Error('GM character failed: ' + JSON.stringify(charRes.json));
  const charId = charRes.json.id;
  console.log('GM character created:', charId);

  // Join the existing party with the GM character.
  const join = await api('/parties/join-by-code', { method: 'POST', token, body: { inviteCode: INVITE, characterId: charId } });
  if (join.status !== 201 && join.status !== 200) throw new Error('GM join failed: ' + JSON.stringify(join.json));
  console.log('GM character joined The Iron Circle');

  // Set the character's active party so PartyContext loads it for the builder.
  const put = await api(`/characters/${charId}`, { method: 'PUT', token, body: {
    parties: { activePartyId: PARTY_ID, joinedParties: [{ id: PARTY_ID, name: 'The Iron Circle', joinedAt: new Date().toISOString() }] },
  }});
  if (put.status !== 200) throw new Error('GM char PUT failed: ' + JSON.stringify(put.json));
  console.log('GM character active party set to The Iron Circle');
  console.log('DONE');
}
main().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
