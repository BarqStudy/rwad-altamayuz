const icons = {
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  arrow: '<path d="M20 12H4m6 6-6-6 6-6"/>',
  sparkle: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
  book: '<path d="M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14"/>',
  heart: '<path d="M20.8 8.6c0 4.2-8.8 10.2-8.8 10.2s-8.8-6-8.8-10.2a4.6 4.6 0 0 1 8.8-2 4.6 4.6 0 0 1 8.8 2Z"/>'
};
icons.spark = icons.sparkle;
document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${icons[element.dataset.icon]}</svg>`;
});

const menu = document.querySelector('.menu');
const nav = document.querySelector('#links');
function showMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.addEventListener('click', () => showMenu(menu.getAttribute('aria-expanded') === 'false'));
nav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link) return;
  nav.querySelector('.active')?.classList.remove('active');
  link.classList.add('active');
  showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});

const form = document.querySelector('#visit-form');
const status = document.querySelector('#form-status');
const submit = form.querySelector('[type=submit]');
const dateFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Riyadh' });
form.elements.date.min = dateFormat.format(new Date());
document.querySelectorAll('[data-department]').forEach(link => {
  link.addEventListener('click', () => { form.elements.department.value = link.dataset.department; });
});

const staticPreview = new URL('.', window.location.href).pathname.endsWith('/public/');
if (staticPreview) {
  form.querySelector('fieldset').disabled = true;
  status.textContent = 'يُعرض النموذج للتعريف بخطوات الحجز. استقبال الطلبات يحتاج إلى تشغيل خادم الحجز.';
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (staticPreview) return;
  submit.disabled = true;
  status.textContent = 'جارٍ إرسال طلب الزيارة…';
  delete status.dataset.error;
  try {
    const response = await fetch(form.action, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);
    form.reset();
    status.textContent = result.message;
  } catch (error) {
    status.dataset.error = 'true';
    status.textContent = error.message && /[\u0600-\u06ff]/.test(error.message)
      ? error.message : 'تعذّر إرسال الطلب. حاول مرة أخرى.';
  } finally {
    submit.disabled = false;
  }
});
