const icons = {
  down: '<path d="M12 4v16m-6-6 6 6 6-6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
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
const department = form.elements.department;
const selection = document.querySelector('#selected-department');
function updateSelection() {
  selection.hidden = !department.value;
  selection.textContent = department.value ? department.selectedOptions[0].textContent : '';
}
department.addEventListener('change', updateSelection);
document.querySelectorAll('[data-department]').forEach(link => {
  link.addEventListener('click', () => {
    department.value = link.dataset.department;
    updateSelection();
  });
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
    updateSelection();
    status.textContent = result.message;
  } catch (error) {
    status.dataset.error = 'true';
    status.textContent = error.message && /[\u0600-\u06ff]/.test(error.message)
      ? error.message : 'تعذّر إرسال الطلب. حاول مرة أخرى.';
  } finally {
    submit.disabled = false;
  }
});

const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const progress = document.querySelector('.scroll-progress');
let scrollFrame = 0;
function updateScroll() {
  scrollFrame = 0;
  const distance = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.transform = `scaleX(${distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0})`;
  const anchorLine = window.innerHeight * 0.36;
  const sections = [...nav.querySelectorAll('a')];
  const current = sections.slice().reverse().find(link => document.querySelector(link.hash).getBoundingClientRect().top <= anchorLine);
  sections.forEach(link => {
    const active = link === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function queueScroll() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
}
window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll);
updateScroll();

if (!motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('awaiting-reveal');
      entry.target.classList.add('revealed');
      reveal.unobserve(entry.target);
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.section-heading, .cards .card, .service-grid li, .visit-copy, form').forEach(element => {
    if (element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add('awaiting-reveal');
    reveal.observe(element);
  });
}

const photo = document.querySelector('.hero-photo');
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  photo.addEventListener('pointermove', event => {
    if (motion.matches) return;
    const { left, top, width, height } = photo.getBoundingClientRect();
    photo.style.setProperty('--photo-x', `${((event.clientX - left) / width - 0.5) * 9}px`);
    photo.style.setProperty('--photo-y', `${((event.clientY - top) / height - 0.5) * 9}px`);
  });
  photo.addEventListener('pointerleave', () => {
    photo.style.removeProperty('--photo-x');
    photo.style.removeProperty('--photo-y');
  });
}

const gallery = document.querySelector('.gallery');
const facilityButtons = [...document.querySelectorAll('.facility-open')];
const galleryImage = gallery.querySelector('.gallery-image');
const galleryTitle = gallery.querySelector('#gallery-title');
const galleryCounter = gallery.querySelector('.gallery-counter');
const galleryNumber = new Intl.NumberFormat('ar-SA');
let facilityIndex = 0;

function showFacility(index) {
  facilityIndex = (index + facilityButtons.length) % facilityButtons.length;
  const card = facilityButtons[facilityIndex].closest('.card');
  const image = card.querySelector('img');
  galleryImage.src = image.src;
  galleryImage.alt = image.alt;
  galleryTitle.textContent = card.querySelector('h3').textContent;
  galleryCounter.textContent = `${galleryNumber.format(facilityIndex + 1)} / ${galleryNumber.format(facilityButtons.length)}`;
  if (!motion.matches) galleryImage.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 270 });
}

if (typeof gallery.showModal === 'function') {
  facilityButtons.forEach((button, index) => {
    button.hidden = false;
    button.addEventListener('click', () => {
      gallery.showModal();
      showFacility(index);
    });
  });
  gallery.querySelector('.gallery-close').addEventListener('click', () => gallery.close());
  gallery.querySelector('.gallery-prev').addEventListener('click', () => showFacility(facilityIndex - 1));
  gallery.querySelector('.gallery-next').addEventListener('click', () => showFacility(facilityIndex + 1));
  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showFacility(facilityIndex + 1);
    if (event.key === 'ArrowRight') showFacility(facilityIndex - 1);
  });
  gallery.addEventListener('click', event => {
    if (event.target === gallery) {
      const bounds = gallery.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) gallery.close();
    }
  });
}

const pathFilters = document.querySelector('.path-filters');
const pathButtons = [...pathFilters.querySelectorAll('button')];
const pathCards = [...document.querySelectorAll('[data-path]')];
pathFilters.hidden = false;
pathFilters.addEventListener('click', event => {
  const button = event.target.closest('[data-path-filter]');
  if (!button) return;
  const selected = button.dataset.pathFilter;
  pathButtons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  pathCards.forEach(card => {
    card.hidden = selected !== 'all' && card.dataset.path !== selected;
    if (!card.hidden && !motion.matches) {
      card.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 260 });
    }
  });
});
