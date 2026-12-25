/* Shared by every page: the phone menu, plus the two dialogs the mini-games use. */

function menu(open) {
  const m = document.getElementById('menu-overlay'), b = document.getElementById('menu-toggle');
  if (!m || !b) return;
  m.classList.toggle('active', open);
  b.setAttribute('aria-expanded', open);
  b.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  document.documentElement.style.overflow = open ? 'hidden' : '';
}
function toggleMenu() { menu(!document.getElementById('menu-overlay').classList.contains('active')); }
function closeMenu() { menu(false); }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && document.querySelector('#menu-overlay.active')) { menu(false); document.getElementById('menu-toggle').focus(); }
});
document.addEventListener('click', e => { if (e.target.closest('#menu-overlay a')) menu(false); });
matchMedia('(min-width: 1101px)').addEventListener('change', e => { if (e.matches) menu(false); });

/* region pages: plain language or scientific detail */
function showText(type) {
  document.querySelectorAll('.text-panel').forEach(p => p.classList.toggle('active', p.id === type));
  document.querySelectorAll('.toggle-buttons button').forEach(b => { const on = b.id === 'btn-' + type; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
}

// Custom solid museum modal dialog system (Replaces window.alert)
function showCustomAlert(title, message, btnText = 'Acknowledge', callback = null) {
  let modalBackdrop = document.querySelector('.custom-modal-backdrop');
  if (modalBackdrop) {
    modalBackdrop.remove();
  }
  
  modalBackdrop = document.createElement('div');
  modalBackdrop.className = 'custom-modal-backdrop';
  
  const modal = document.createElement('div');
  modal.className = 'custom-modal'; // Flat, solid white with thin borders
  
  modal.innerHTML = `
    <h3>${title}</h3>
    <p>${message}</p>
    <button class="btn btn-primary" style="padding: 10px 24px; font-size: 0.9rem; width: 100%;">${btnText}</button>
  `;
  
  modalBackdrop.appendChild(modal);
  document.body.appendChild(modalBackdrop);
  
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  
  const dismissBtn = modal.querySelector('button');
  dismissBtn.addEventListener('click', () => {
    modalBackdrop.style.opacity = '0';
    modalBackdrop.style.transition = 'opacity 0.15s ease';
    setTimeout(() => {
      modalBackdrop.remove();
      document.body.style.overflow = prevOverflow;
      if (callback) callback();
    }, 150);
  });
}

// Custom solid museum prompt dialog system (Replaces window.prompt)
function showCustomPrompt(title, message, placeholder = '', confirmText = 'Submit', callback = null) {
  let modalBackdrop = document.querySelector('.custom-modal-backdrop');
  if (modalBackdrop) modalBackdrop.remove();
  
  modalBackdrop = document.createElement('div');
  modalBackdrop.className = 'custom-modal-backdrop';
  
  const modal = document.createElement('div');
  modal.className = 'custom-modal';
  modal.style.maxWidth = '450px';
  
  modal.innerHTML = `
    <h3>${title}</h3>
    <p style="margin-bottom: 20px;">${message}</p>
    <div class="form-group" style="margin-bottom: 25px;">
      <input type="text" class="form-control" id="custom-prompt-input" placeholder="${placeholder}" autocomplete="off">
    </div>
    <div style="display: flex; gap: 12px; justify-content: flex-end; width: 100%;">
      <button class="btn btn-secondary" id="prompt-cancel-btn" style="padding: 10px 20px; font-size: 0.9rem;">Cancel</button>
      <button class="btn btn-primary" id="prompt-confirm-btn" style="padding: 10px 20px; font-size: 0.9rem;">${confirmText}</button>
    </div>
  `;
  
  modalBackdrop.appendChild(modal);
  document.body.appendChild(modalBackdrop);
  
  const input = modal.querySelector('#custom-prompt-input');
  input.focus();
  
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  
  const close = (val) => {
    modalBackdrop.style.opacity = '0';
    modalBackdrop.style.transition = 'opacity 0.15s ease';
    setTimeout(() => {
      modalBackdrop.remove();
      document.body.style.overflow = prevOverflow;
      if (callback) callback(val);
    }, 150);
  };
  
  modal.querySelector('#prompt-cancel-btn').addEventListener('click', () => close(null));
  modal.querySelector('#prompt-confirm-btn').addEventListener('click', () => close(input.value));
  
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      close(input.value);
    }
  });
}
