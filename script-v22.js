const SITE_CONFIG = Object.freeze({
  OFFICIAL_WHATSAPP: '5534999259499',
  COMPANY_EMAIL: 'containerled08@gmail.com',
  EMAIL_ENDPOINT: '/api/contact-delivery'
});
const ACTIVE_WHATSAPP = SITE_CONFIG.OFFICIAL_WHATSAPP;

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();
const onlyDigits = (value) => clean(value).replace(/\D/g, '');
const isValidPhone = (value) => {
  const digits = onlyDigits(value);
  return digits.length >= 10 && digits.length <= 13;
};
const isValidEmail = (value) => !clean(value) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean(value));
const nonEmptyLine = (label, value) => {
  const safe = clean(value);
  return safe ? label + safe : null;
};
const setStatus = (element, message, error = false) => {
  if (!element) return;
  element.textContent = message;
  element.style.color = error ? '#ff7a45' : '';
};
const validateContactFields = (form, phoneName, emailName = null) => {
  if (!form.reportValidity()) return false;
  const data = new FormData(form);
  const phoneInput = form.elements[phoneName];
  if (!isValidPhone(data.get(phoneName))) {
    phoneInput.setCustomValidity('Informe um WhatsApp válido com DDD.');
    phoneInput.reportValidity();
    phoneInput.setCustomValidity('');
    return false;
  }
  if (emailName) {
    const emailInput = form.elements[emailName];
    if (!isValidEmail(data.get(emailName))) {
      emailInput.setCustomValidity('Informe um e-mail válido.');
      emailInput.reportValidity();
      emailInput.setCustomValidity('');
      return false;
    }
  }
  return true;
};
async function sendEmailCopy(subject, body, source) {
  const response = await fetch(SITE_CONFIG.EMAIL_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: SITE_CONFIG.COMPANY_EMAIL, subject, body, source })
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || 'Não foi possível enviar o e-mail.');
  return payload;
}

const header = document.querySelector('.site-header');
const toggle = document.querySelector('.menu-toggle');
const menu = document.querySelector('.main-nav');

const setMenuState = (open) => {
  if (!menu || !toggle) return;
  menu.classList.toggle('open', open);
  toggle.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  document.body.classList.toggle('menu-open', open);
};
const closeMenu = () => setMenuState(false);
if (menu && toggle) {
  toggle.addEventListener('click', () => setMenuState(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
  window.addEventListener('hashchange', closeMenu);
  window.addEventListener('pageshow', closeMenu);
  window.addEventListener('resize', () => { if (window.innerWidth > 960) closeMenu(); }, { passive: true });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
}
window.addEventListener('scroll', () => header.classList.toggle('scrolled', window.scrollY > 30), { passive: true });

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(element => observer.observe(element));

document.querySelectorAll('[data-interest]').forEach(link => {
  link.addEventListener('click', () => {
    const select = document.querySelector('[name="interesse"]');
    const wanted = link.dataset.interest;
    const option = [...select.options].find(item => item.text.includes(wanted) || item.value === wanted);
    if (option) select.value = option.value;
  });
});

const quoteForm = document.getElementById('quote-form');
const quoteEmailCopy = document.getElementById('quote-email-copy');
const quoteStatus = document.getElementById('quote-send-status');
let quoteSending = false;

function getQuoteMessage() {
  const data = new FormData(quoteForm);
  const values = {
    nome: clean(data.get('nome')),
    empresa: clean(data.get('empresa')),
    telefone: clean(data.get('telefone')),
    cidade: clean(data.get('cidade')),
    interesse: clean(data.get('interesse')),
    mensagem: clean(data.get('mensagem'))
  };
  const lines = [
    'Olá! Novo contato recebido pelo site da Container LED.',
    '',
    nonEmptyLine('Nome: ', values.nome),
    nonEmptyLine('Empresa: ', values.empresa),
    nonEmptyLine('WhatsApp: ', values.telefone),
    nonEmptyLine('Cidade / UF: ', values.cidade),
    nonEmptyLine('Interesse: ', values.interesse),
    values.mensagem ? '' : null,
    values.mensagem ? 'Mensagem:' : null,
    values.mensagem || null,
    '',
    'Origem: Formulário do site Container LED.'
  ].filter((line) => line !== null);
  return {
    lines,
    subject: 'Novo contato do site — ' + (values.empresa || values.nome || 'Container LED')
  };
}

async function emailQuoteCopy() {
  if (quoteSending || !validateContactFields(quoteForm, 'telefone')) return false;
  quoteSending = true;
  if (quoteEmailCopy) quoteEmailCopy.disabled = true;
  setStatus(quoteStatus, 'Enviando cópia por e-mail...');
  try {
    const message = getQuoteMessage();
    await sendEmailCopy(message.subject, message.lines.join('\n'), 'formulario-contato');
    setStatus(quoteStatus, 'Cópia enviada com sucesso para o e-mail de validação.');
    return true;
  } catch (error) {
    setStatus(quoteStatus, error.message, true);
    return false;
  } finally {
    quoteSending = false;
    if (quoteEmailCopy) quoteEmailCopy.disabled = false;
  }
}

if (quoteForm) {
  quoteForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!validateContactFields(quoteForm, 'telefone')) return;
    const submitButton = quoteForm.querySelector('[type="submit"]');
    if (submitButton?.disabled) return;
    submitButton.disabled = true;
    const message = getQuoteMessage();
    const whatsappUrl = 'https://wa.me/' + ACTIVE_WHATSAPP + '?text=' + encodeURIComponent(message.lines.join('\n'));
    window.open(whatsappUrl, '_blank', 'noopener');
    emailQuoteCopy().finally(() => { submitButton.disabled = false; });
  });
}
if (quoteEmailCopy) quoteEmailCopy.addEventListener('click', emailQuoteCopy);

document.querySelectorAll('.map-toggle').forEach(button => {
  button.addEventListener('click', () => {
    const drawer = button.closest('.location-card').querySelector('.map-drawer');
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    drawer.hidden = open;
  });
});


const interestSelect = quoteForm?.querySelector('select[name="interesse"]');
const quoteSimulatorEntry = document.getElementById('quote-simulator-entry');
const syncQuoteSimulatorEntry = () => {
  if (!interestSelect || !quoteSimulatorEntry) return;
  quoteSimulatorEntry.hidden = clean(interestSelect.value) !== 'Comprar um painel de LED';
};
if (interestSelect) { interestSelect.addEventListener('change', syncQuoteSimulatorEntry); syncQuoteSimulatorEntry(); }

// Reprodução automática e contínua dos vídeos da seção Soluções (sem botão de pause)
const solutionVideos = document.querySelectorAll('.solution-video');

const solutionVideoObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const video = entry.target;
    if (entry.isIntersecting && entry.intersectionRatio >= 0.32) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  });
}, { threshold: [0, 0.32, 0.65] }) : null;

solutionVideos.forEach((video) => {
  if (solutionVideoObserver) solutionVideoObserver.observe(video);
  else video.play().catch(() => {});
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) solutionVideos.forEach((video) => video.pause());
});




// Controle acessível do vídeo principal
const heroMainVideo = document.querySelector('.hero-main-video');
const heroMainVideoToggle = document.querySelector('.hero-video-toggle');

const updateHeroVideoToggle = () => {
  if (!heroMainVideo || !heroMainVideoToggle) return;
  const playing = !heroMainVideo.paused;
  heroMainVideoToggle.textContent = playing ? 'Ⅱ' : '▶';
  heroMainVideoToggle.setAttribute('aria-label', playing ? 'Pausar vídeo principal' : 'Reproduzir vídeo principal');
};

if (heroMainVideo && heroMainVideoToggle) {
  heroMainVideo.addEventListener('play', updateHeroVideoToggle);
  heroMainVideo.addEventListener('pause', updateHeroVideoToggle);
  heroMainVideoToggle.addEventListener('click', () => {
    if (heroMainVideo.paused) {
      heroMainVideo.play().catch(updateHeroVideoToggle);
    } else {
      heroMainVideo.pause();
    }
  });
  updateHeroVideoToggle();
}


document.getElementById('year').textContent = new Date().getFullYear();


// Aviso informativo de privacidade
const privacyBanner = document.getElementById('privacy-banner');
const privacyAccept = document.getElementById('privacy-accept');
if (privacyBanner && !localStorage.getItem('containerLedPrivacyNotice')) privacyBanner.hidden = false;
if (privacyAccept) privacyAccept.addEventListener('click', () => {
  localStorage.setItem('containerLedPrivacyNotice', 'acknowledged');
  privacyBanner.hidden = true;
});
