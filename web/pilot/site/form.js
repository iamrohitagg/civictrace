const form = document.querySelector('form');
const notice = document.querySelector('#notice');
const error = document.querySelector('#error');
const key = location.hash.slice(1);
const headers = {
  Authorization: 'Bearer ' + key,
  'Content-Type': 'application/json',
};
function finish(status) {
  form.hidden = true;
  notice.textContent =
    status === 201
      ? 'Thank you. Your feedback was saved. You can close this tab.'
      : status === 409
        ? 'This invitation has already been used. Thank you for taking part.'
        : 'Please open the complete personal invitation link. If it has expired, contact the person who invited you.';
  window.scrollTo(0, 0);
}
async function start() {
  if (!/^[a-f0-9]{48}$/.test(key)) return finish(403);
  try {
    const r = await fetch('/response', { headers });
    if ([403, 409].includes(r.status)) return finish(r.status);
    if (r.status !== 204) throw Error();
    notice.textContent =
      'Your honest feedback helps us improve. Getting stuck is useful feedback too.';
    form.hidden = false;
  } catch {
    notice.textContent =
      'Could not check your link. Check your connection and reload.';
  }
}
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(form));
  if (!payload.change.trim()) {
    error.textContent = 'Please enter a comment about your experience.';
    form.elements.change.focus();
    return;
  }
  const submit = form.querySelector('button');
  submit.disabled = true;
  error.textContent = '';
  try {
    const r = await fetch('/response', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    if ([201, 403, 409].includes(r.status)) return finish(r.status);
    throw Error();
  } catch {
    error.textContent =
      'Could not confirm the submission. Check your connection and try again. Your answers are still here.';
  } finally {
    submit.disabled = false;
  }
});
start();
