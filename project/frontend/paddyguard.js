/**
 * PaddyGuard — UI interactions only (no backend calls here)
 * Covers: screen switching, language switching, inline edit
 * toggles, save button enabling, demo audio play toggle.
 */

'use strict';

/* ── Screen switcher ──────────────────────────────────────── */
function showScreen(id) {
  const all = document.querySelectorAll('.screen');
  all.forEach(s => {
    s.classList.remove('active');
    // reset animation so it replays on switch
    s.style.animation = 'none';
  });

  const target = document.getElementById(id);
  if (!target) return;

  // Force reflow to restart animation
  void target.offsetWidth;
  target.style.animation = '';
  target.classList.add('active');

  // Update demo nav active state
  document.querySelectorAll('.demo-nav-btn').forEach(b => b.classList.remove('active'));
  const navMap = {
    'screen-onboarding': 'nav-ob',
    'screen-chat-en':    'nav-en',
    'screen-chat-ta':    'nav-ta',
  };
  const navBtn = document.getElementById(navMap[id]);
  if (navBtn) navBtn.classList.add('active');

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}


/* ── Onboarding: language switch (top-right pill) ────────── */
function switchLang(lang) {
  document.querySelectorAll('#ob-lang-switch .lang-pill').forEach(btn => {
    const isActive = btn.dataset.lang === lang;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });
}


/* ── Onboarding: language selection pills ────────────────── */
function selectOnboardLang(lang) {
  document.querySelectorAll('.lang-select-pill').forEach(btn => {
    const isSelected = btn.dataset.selLang === lang;
    btn.classList.toggle('selected', isSelected);
    btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
  });
}


/* ── Proceed to chat ─────────────────────────────────────── */
function goToChat() {
  showScreen('screen-chat-en');
}


/* ── Inline field edit toggle ────────────────────────────── */
function toggleEdit(btn, editId) {
  const editEl = document.getElementById(editId);
  if (!editEl) return;

  const isHidden = editEl.classList.contains('hidden');

  // Hide all other edit panels in the same sidebar first
  const sidebar = btn.closest('.farm-sidebar');
  if (sidebar) {
    sidebar.querySelectorAll('.edit-inline').forEach(el => {
      el.classList.add('hidden');
    });
  }

  if (isHidden) {
    editEl.classList.remove('hidden');

    // Focus first input/select inside
    const focusable = editEl.querySelector('input, select');
    if (focusable) {
      setTimeout(() => focusable.focus(), 50);
    }

    // Watch for changes to enable save button
    const langSuffix = editId.endsWith('-en') ? 'en' : 'ta';
    enableSaveOnChange(editEl, langSuffix);
  }
}

function enableSaveOnChange(editEl, lang) {
  const saveBtn = document.getElementById(`save-btn-${lang}`);
  if (!saveBtn) return;

  const inputs = editEl.querySelectorAll('input, select');
  inputs.forEach(inp => {
    inp.addEventListener('input', () => {
      saveBtn.disabled = false;
      saveBtn.style.opacity = '1';
    }, { once: true });
  });
}


/* ── Save profile ────────────────────────────────────────── */
function saveProfile(lang) {
  const saveBtn = document.getElementById(`save-btn-${lang}`);
  if (!saveBtn) return;

  // Collect changed values
  const sidebar = saveBtn.closest('.farm-sidebar');
  const rows = sidebar.querySelectorAll('.profile-field-row');

  rows.forEach(row => {
    const editPanel = row.querySelector('.edit-inline:not(.hidden)');
    if (!editPanel) return;

    const input = editPanel.querySelector('input, select');
    const valueDisplay = row.querySelector('.field-value');
    if (input && valueDisplay) {
      // Update the display value
      const newVal = input.value.trim();
      if (newVal) {
        // Strip verified checkmark and re-add text
        const svg = valueDisplay.querySelector('svg');
        valueDisplay.textContent = newVal;
        if (svg) valueDisplay.appendChild(svg);
      }
    }

    // Hide the edit panel
    editPanel.classList.add('hidden');
  });

  // Visual feedback: button briefly shows "Saved"
  const originalHTML = saveBtn.innerHTML;
  saveBtn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
    Saved
  `;
  saveBtn.style.background = '#1a6644';
  saveBtn.disabled = true;

  setTimeout(() => {
    saveBtn.innerHTML = originalHTML;
    saveBtn.style.background = '';
    saveBtn.disabled = true;

    // Also update weather strip in sidebar if location changed
    updateWeatherStrip(lang);
  }, 1800);
}

function updateWeatherStrip(lang) {
  // In a real app this would fetch from /api/farm; here we just keep UI in sync.
  // Placeholder: nothing to do if no location changed.
}


/* ── Audio play toggle ───────────────────────────────────── */
const audioState = {};

function togglePlay(lang) {
  const btn = document.getElementById(`play-btn-${lang}`);
  if (!btn) return;

  const isPlaying = audioState[lang];

  if (isPlaying) {
    // Stop
    window.speechSynthesis?.cancel();
    audioState[lang] = false;
    btn.setAttribute('aria-pressed', 'false');
    btn.style.background = '';
  } else {
    // Play (use speech synthesis if available)
    audioState[lang] = true;
    btn.setAttribute('aria-pressed', 'true');
    btn.style.background = '#1a6644';

    const text = lang === 'ta'
      ? 'நாளை காலை 11 மணிக்கு பொலன்னறுவையில் கனமழை எதிர்பார்க்கப்படுகிறது. இப்போது தெளித்தால் மருந்து கழுவப்பட்டுவிடும்.'
      : 'Heavy rain is expected tomorrow at 11 am in Polonnaruwa. Spraying now will wash the chemical away.';

    const langCode = lang === 'ta' ? 'ta-LK' : 'en-LK';

    if (window.speechSynthesis) {
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = langCode;
      utter.rate = 0.9;
      utter.onend = () => {
        audioState[lang] = false;
        btn.setAttribute('aria-pressed', 'false');
        btn.style.background = '';
      };
      window.speechSynthesis.speak(utter);
    } else {
      // No TTS available — reset after a moment
      setTimeout(() => {
        audioState[lang] = false;
        btn.setAttribute('aria-pressed', 'false');
        btn.style.background = '';
      }, 2000);
    }
  }
}

function stopAudio(lang) {
  window.speechSynthesis?.cancel();
  audioState[lang] = false;
  const btn = document.getElementById(`play-btn-${lang}`);
  if (btn) {
    btn.setAttribute('aria-pressed', 'false');
    btn.style.background = '';
  }
}


/* ── Chat composer (UI-only demo) ────────────────────────── */
function sendMessage(e, lang) {
  e.preventDefault();

  const inputId = `msg-${lang}`;
  const input = document.getElementById(inputId);
  if (!input) return;

  const text = input.value.trim();
  if (!text) return;

  // Add user message bubble to the chat
  const messagesEl = document.getElementById(`messages-${lang}`);
  if (!messagesEl) return;

  const isTA = lang === 'ta';

  // Build user bubble
  const userRow = document.createElement('div');
  userRow.className = 'msg-row user-row';

  const bubble = document.createElement('div');
  bubble.className = 'user-bubble';

  const inner = document.createElement('div');
  inner.className = 'user-bubble-inner';

  const p = document.createElement('p');
  p.className = 'bubble-text' + (isTA ? ' tamil-font' : '');
  p.textContent = text;

  inner.appendChild(p);
  bubble.appendChild(inner);
  userRow.appendChild(bubble);
  messagesEl.appendChild(userRow);

  input.value = '';

  // Scroll to bottom
  const main = userRow.closest('.chat-main');
  if (main) main.scrollTop = main.scrollHeight;

  // Simulate typing indicator then bot reply
  const typingRow = createTypingIndicator();
  messagesEl.appendChild(typingRow);
  if (main) main.scrollTop = main.scrollHeight;

  setTimeout(() => {
    typingRow.remove();
    const botReply = createBotReply(lang);
    messagesEl.appendChild(botReply);
    if (main) main.scrollTop = main.scrollHeight;
  }, 1800);
}

function createTypingIndicator() {
  const row = document.createElement('div');
  row.className = 'msg-row bot-row';
  row.setAttribute('aria-label', 'PaddyGuard is thinking');
  row.innerHTML = `
    <div class="bot-avatar" aria-hidden="true">
      <svg width="40" height="40" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="56" height="56" rx="15" fill="#0E3B2B"/>
        <line x1="18" y1="42" x2="38" y2="14" stroke="#F5DEA3" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="21" cy="37" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 21 37)"/>
        <ellipse cx="24" cy="31" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 24 31)"/>
        <ellipse cx="27" cy="25" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 27 25)"/>
        <ellipse cx="30" cy="19" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 30 19)"/>
        <ellipse cx="29" cy="37" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 29 37)"/>
        <ellipse cx="32" cy="31" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 32 31)"/>
        <ellipse cx="35" cy="25" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 35 25)"/>
        <ellipse cx="38" cy="19" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 38 19)"/>
      </svg>
    </div>
    <div class="bot-card" style="padding:16px 20px;">
      <div class="typing-dots" aria-label="Thinking" role="status">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;
  return row;
}

function createBotReply(lang) {
  const isTA = lang === 'ta';
  const row = document.createElement('div');
  row.className = 'msg-row bot-row';

  const replyText = isTA
    ? 'உங்கள் கேள்வியை ஆய்வு செய்து தனிப்பட்ட ஆலோசனை வழங்கப்படும். தற்போதைய வயல் நிலை மற்றும் வானிலையின் அடிப்படையில் நடவடிக்கை எடுக்கவும்.'
    : 'Based on your field data and the current weather forecast, we recommend waiting until Thursday morning before any field action. Continue monitoring the drainage.';

  row.innerHTML = `
    <div class="bot-avatar" aria-hidden="true">
      <svg width="40" height="40" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect width="56" height="56" rx="15" fill="#0E3B2B"/>
        <line x1="18" y1="42" x2="38" y2="14" stroke="#F5DEA3" stroke-width="2.5" stroke-linecap="round"/>
        <ellipse cx="21" cy="37" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 21 37)"/>
        <ellipse cx="24" cy="31" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 24 31)"/>
        <ellipse cx="27" cy="25" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 27 25)"/>
        <ellipse cx="30" cy="19" rx="5" ry="2.5" fill="#F5DEA3" transform="rotate(-40 30 19)"/>
        <ellipse cx="29" cy="37" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 29 37)"/>
        <ellipse cx="32" cy="31" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 32 31)"/>
        <ellipse cx="35" cy="25" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 35 25)"/>
        <ellipse cx="38" cy="19" rx="5" ry="2.5" fill="#8FD3A8" transform="rotate(40 38 19)"/>
      </svg>
    </div>
    <div class="bot-card" aria-label="PaddyGuard reply">
      <p class="bot-reply-text${isTA ? ' tamil-font' : ''}">${replyText}</p>
    </div>
  `;

  return row;
}


/* ── Typing dots CSS (injected once) ─────────────────────── */
(function injectTypingCSS() {
  const style = document.createElement('style');
  style.textContent = `
    .typing-dots {
      display: flex;
      gap: 6px;
      align-items: center;
      height: 20px;
    }
    .typing-dots span {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--sage);
      animation: typingBounce 1.2s ease-in-out infinite;
    }
    .typing-dots span:nth-child(2) { animation-delay: .2s; }
    .typing-dots span:nth-child(3) { animation-delay: .4s; }
    @keyframes typingBounce {
      0%, 80%, 100% { transform: translateY(0); opacity: .5; }
      40%            { transform: translateY(-6px); opacity: 1; }
    }
    @media (prefers-reduced-motion: reduce) {
      .typing-dots span { animation: none; opacity: .7; }
    }
  `;
  document.head.appendChild(style);
})();


/* ── Keyboard: close edit panel on Escape ────────────────── */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.edit-inline:not(.hidden)').forEach(el => {
      el.classList.add('hidden');
    });
  }
});


/* ── Close edit panels when clicking outside sidebar ──────── */
document.addEventListener('click', e => {
  if (!e.target.closest('.farm-sidebar')) {
    document.querySelectorAll('.edit-inline:not(.hidden)').forEach(el => {
      el.classList.add('hidden');
    });
  }
});


/* ── Composer: enable send on input ─────────────────────────*/
['msg-en', 'msg-ta'].forEach(id => {
  const input = document.getElementById(id);
  if (!input) return;
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      input.closest('form')?.requestSubmit();
    }
  });
});


/* ── Init ─────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  // Show onboarding by default
  showScreen('screen-onboarding');

  // Set initial aria-pressed on lang pills
  document.querySelectorAll('.lang-pill').forEach(btn => {
    if (!btn.hasAttribute('aria-pressed')) {
      btn.setAttribute('aria-pressed', btn.classList.contains('active') ? 'true' : 'false');
    }
  });
});
