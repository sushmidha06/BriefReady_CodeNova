const API_URL = 'https://briefready-codenova.vercel.app/api/analyse';

async function grabSelection() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.getSelection()?.toString() || ''
    });
    if (result && result.trim()) {
      document.getElementById('txt').value = result.trim();
    }
  } catch {
    // User can paste manually
  }
}

document.addEventListener('DOMContentLoaded', grabSelection);

document.getElementById('btn').addEventListener('click', async () => {
  const txt = document.getElementById('txt').value.trim();
  const out = document.getElementById('out');
  if (txt.length < 8) {
    out.textContent = 'Enter at least 8 characters.';
    return;
  }
  out.textContent = 'Verifying quotes...';
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestText: txt })
    });
    const data = await res.json();
    if (!res.ok) {
      out.textContent = data.error || 'Analysis failed.';
      return;
    }
    const conf = data.confirmed.map((c) => `<li><strong>${c.point}</strong>: "${c.quote}"</li>`).join('');
    const qs = data.questions.slice(0, 4).map((q) => `<li>[${q.impactArea}] ${q.question}</li>`).join('');
    out.innerHTML = `
      <div class="pill">Readiness: ${data.readiness.score}/100 (${data.readiness.status})</div>
      <div><strong>Confirmed (${data.confirmed.length}):</strong><ul>${conf || '<li>None</li>'}</ul></div>
      <div><strong>Top Questions:</strong><ol>${qs}</ol></div>
    `;
  } catch {
    out.textContent = 'Network error reaching BriefReady API.';
  }
});
