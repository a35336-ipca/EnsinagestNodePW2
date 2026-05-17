// public/js/main.js
// Auto-dismiss alerts
document.querySelectorAll('.alert').forEach(el => {
  setTimeout(() => {
    el.style.transition = 'opacity .5s';
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 500);
  }, 5000);
});

// Highlight active sidebar link
const path = window.location.pathname;
document.querySelectorAll('.nav-item a').forEach(a => {
  if (path.startsWith(a.getAttribute('href'))) {
    a.style.background = 'rgba(255,255,255,.08)';
    a.style.color = '#fff';
    a.style.borderLeftColor = 'var(--gold)';
  }
});
