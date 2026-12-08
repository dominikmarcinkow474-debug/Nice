const form = document.querySelector('#authForm');
const message = document.querySelector('#message');
let mode = 'register';
function setMode(next) {
  mode = next;
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === mode));
  document.querySelector('#formTitle').textContent = mode === 'register' ? 'Neues Konto erstellen' : 'Bei deinem Konto anmelden';
  document.querySelector('#submitBtn').textContent = mode === 'register' ? 'Konto erstellen' : 'Anmelden';
  document.querySelector('#password').autocomplete = mode === 'register' ? 'new-password' : 'current-password';
  message.textContent = '';
}
document.querySelectorAll('.tab').forEach(b => b.addEventListener('click', () => setMode(b.dataset.tab)));
async function request(url, data) {
  const response = await fetch(url, { method: 'POST', headers: {'Content-Type':'application/x-www-form-urlencoded'}, body: new URLSearchParams(data) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Etwas ist schiefgelaufen.');
  return result;
}
function showAccount(email) {
  document.querySelector('#auth').classList.add('hidden');
  document.querySelector('#account').classList.remove('hidden');
  document.querySelector('#accountEmail').textContent = email;
}
form.addEventListener('submit', async e => {
  e.preventDefault(); message.textContent = 'Einen Moment…';
  const data = Object.fromEntries(new FormData(form));
  try {
    const result = await request(mode === 'register' ? '/api/register' : '/api/login', data);
    showAccount(result.email);
  } catch (err) { message.textContent = err.message; }
});
document.querySelector('#logout').addEventListener('click', async () => {
  await fetch('/api/logout', {method:'POST'});
  document.querySelector('#account').classList.add('hidden');
  document.querySelector('#auth').classList.remove('hidden');
  form.reset(); setMode('login');
});
fetch('/api/me').then(r=>r.json()).then(data=>{if(data.loggedIn)showAccount(data.email)}).catch(()=>{});
