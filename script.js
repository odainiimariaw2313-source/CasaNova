'use strict';

async function startStorefront() {
let account;
let csrf;
let accountItems = {favorites: [], cart: {}};
async function accountRequest(data) {
  const response = await fetch('api/account.php', {
    method: 'POST', headers: {'Content-Type': 'application/json', 'X-CSRF-Token': csrf},
    body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Serviciul de cont nu este disponibil.');
  return result;
}
const page = document.body.dataset.page;
const pages = [
  ['home', 'index.html', 'Pagina principală'],
  ['about', 'despre.html', 'Despre noi'],
  ['products', 'produse.html', 'Produse'],
  ['services', 'servicii.html', 'Servicii'],
  ['contact', 'contact.html', 'Contact'],
  ['reviews', 'recenzii.html', 'Recenzii']
];

const header = document.querySelector('#site-header');
header.innerHTML = `<div class="topbar container">
  <a class="brand" href="index.html" aria-label="CasaNova Design, pagina principală"><img class="brand-logo" src="Group%2032.svg" alt="CasaNova Design"></a>
  <form class="search" action="produse.html" role="search"><input type="search" name="q" placeholder="Caută" aria-label="Caută produse"><button aria-label="Caută" type="submit"><i class="bi bi-search" aria-hidden="true"></i></button></form>
  <div class="header-icons"><a href="favorite.html" title="Favorite" aria-label="Favorite"><i class="bi bi-heart" aria-hidden="true"></i><small id="favorites-count"></small></a><a href="cont.html" title="Contul meu" aria-label="Contul meu"><i class="bi bi-person-circle" aria-hidden="true"></i></a><a href="cos.html" title="Coș" aria-label="Coș"><i class="bi bi-cart3" aria-hidden="true"></i><small id="cart-count"></small></a><span title="Limba română" aria-label="Limba română"><i class="bi bi-globe" aria-hidden="true"></i><small>RO</small></span></div>
</div><nav class="nav" aria-label="Navigare principală"><div class="nav-inner">${pages.map(([key, url, label]) => `<a href="${url}"${page === key || (page === 'product' && key === 'products') ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</div></nav>`;

document.querySelector('#site-footer').innerHTML = `<div class="footer"><div class="container"><div class="footer-grid">
  <div><a class="brand" href="index.html" aria-label="CasaNova Design, pagina principală"><img class="brand-logo" src="Group%2032.svg" alt="CasaNova Design"></a><p><i class="bi bi-telephone-fill" aria-hidden="true"></i> &nbsp; <a href="tel:+37368123456" style="display:inline">+373 68 123 456</a></p><p><i class="bi bi-envelope-fill" aria-hidden="true"></i> &nbsp; <a href="mailto:contact@casanovadesign.md" style="display:inline">contact@casanovadesign.md</a></p><p aria-label="Instagram, Pinterest, Facebook, LinkedIn, Twitter"><i class="bi bi-instagram" aria-hidden="true"></i> &nbsp; <i class="bi bi-pinterest" aria-hidden="true"></i> &nbsp; <i class="bi bi-facebook" aria-hidden="true"></i> &nbsp; <i class="bi bi-linkedin" aria-hidden="true"></i> &nbsp; <i class="bi bi-twitter" aria-hidden="true"></i></p></div>
  <div>Contul meu<a href="cont.html">Autentificare</a><a href="cont.html?form=register">Creează cont</a>Comenzi<a href="favorite.html">Favorite</a><a href="cos.html">Coș</a></div>
  <div>Info Center<a href="despre.html">Despre noi</a><a href="contact.html">Contact</a><a href="servicii.html">Servicii</a><a href="recenzii.html">Recenzii</a></div>
  <div>Termeni și condiții generale<br>Politica de confidențialitate<br>Procedura de reclamații<br>Modificarea acordului privind cookie-urile</div>
  </div><p class="copyright">© 2025 CASANOVA DESIGN S.R.L. Toate drepturile rezervate.</p></div></div>`;

const heroContent = {
  home: ['CasaNova Design', 'De la idee la realitate — CasaNova Design îți oferă mobilier personalizat, creat pentru stilul tău de viață.'],
  about: ['Despre noi', 'La CasaNova Design, transformăm spațiile în locuri care inspiră. Suntem aici pentru a aduce armonie în fiecare colț al casei tale.'],
  products: ['Catalog', 'Explorează catalogul nostru complet și găsește mobilierul perfect pentru fiecare cameră. Stiluri moderne, linii curate și materiale premium — tot ce ai nevoie pentru un interior armonios.'],
  services: ['Servicii', 'La CasaNova Design, îți oferim soluții complete – de la mobilier la comandă, la proiectare 3D și montaj profesionist – pentru a transforma orice spațiu într-un loc funcțional, armonios și plin de personalitate.'],
  contact: ['Contact', 'Ai întrebări, ai nevoie de o ofertă personalizată sau vrei să discutăm despre proiectul tău de mobilier? Echipa CasaNova Design îți răspunde rapid și cu drag. Scrie-ne, sună-ne sau vizitează-ne în showroom — și facem împreună primul pas către spațiul tău perfect.'],
  reviews: ['Recenzii', 'Descoperă experiențele clienților noștri și poveștile din spatele proiectelor CasaNova Design.']
};
const hero = document.querySelector('#hero');
if (hero && heroContent[page]) {
  const [title, description] = heroContent[page];
  hero.innerHTML = `<section class="hero"><div class="hero-inner container"><div class="hero-copy"><h1>${title}</h1><em>Simplicitate. Lumină. Armonie.</em><p>${description}</p></div><div class="hero-images"><img class="hero-kitchen" src="assets/hero-kitchen.jpg" alt="Bucătărie modernă"><img class="hero-living" src="assets/hero-living.jpg" alt="Living confortabil"><div class="hero-badge"><strong>1000+</strong>Vânzări anuale</div></div></div></section>`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
}
function imageUrl(value) {
  try {
    const url = new URL(value, location.href);
    if (url.protocol === 'https:' || url.origin === location.origin) return escapeHtml(url.href);
  } catch (error) {
    console.error('Adresă imagine invalidă:', error);
  }
  return '';
}
function readStore(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value && typeof value === 'object' ? value : fallback;
  } catch (error) {
    return fallback;
  }
}
function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Datele nu pot fi salvate în browser:', error);
    throw new Error('Datele nu pot fi salvate în browser.');
  }
}
const validId = id => /^[1-9]\d{0,9}$/.test(String(id)) && Number(id) <= 4294967295;
const guestFavorites = () => (Array.isArray(readStore('casanova-favorites', [])) ? readStore('casanova-favorites', []) : []).map(String).filter(validId);
const guestCart = () => {
  const items = readStore('casanova-cart', {});
  return Object.fromEntries(Object.entries(items).filter(([id, qty]) => validId(id) && Number.isInteger(qty) && qty > 0).map(([id, qty]) => [id, Math.min(qty, 99)]));
};
try {
  const response = await fetch('api/account.php', {cache: 'no-store'});
  const state = await response.json();
  if (!response.ok) throw new Error(state.error || 'Serviciul de cont nu este disponibil.');
  csrf = state.csrf;
  account = state.user;
  if (account) {
    accountItems = state;
    const localFavorites = guestFavorites();
    const localCart = guestCart();
    if (localFavorites.length || Object.keys(localCart).length) {
      let token = localStorage.getItem('casanova-merge-token');
      if (!token) {
        token = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
        localStorage.setItem('casanova-merge-token', token);
      }
      accountItems = await accountRequest({action: 'merge', token, favorites: localFavorites, cart: localCart});
      localStorage.removeItem('casanova-favorites');
      localStorage.removeItem('casanova-cart');
      localStorage.removeItem('casanova-merge-token');
      if (accountItems.missing.length) showNotice(`Produsele indisponibile nu au fost transferate: ${accountItems.missing.join(', ')}.`);
    }
  }
} catch (error) {
  console.error('Eroare cont:', error);
  const message = document.createElement('p');
  message.className = 'catalog-error container';
  message.setAttribute('role', 'alert');
  message.textContent = 'Nu am putut încărca sesiunea sau transfera datele locale. Reîncarcă pagina și încearcă din nou.';
  document.querySelector('main').prepend(message);
  return;
}
const favorites = () => account ? accountItems.favorites : guestFavorites();
const cart = () => account ? accountItems.cart : guestCart();
let pendingChanges = Promise.resolve();
function changeItems(operation) {
  const next = pendingChanges.then(operation);
  pendingChanges = next.catch(() => {});
  return next;
}
function updateCounters() {
  const favoriteTotal = favorites().length;
  const cartTotal = Object.values(cart()).reduce((sum, qty) => sum + qty, 0);
  document.querySelector('#favorites-count').textContent = favoriteTotal || '';
  document.querySelector('#cart-count').textContent = cartTotal || '';
}
async function toggleFavorite(id) {
  return changeItems(async () => {
  id = String(id);
  const current = favorites();
  const next = current.includes(id) ? current.filter(item => item !== id) : [...current, id];
  if (account) accountItems = await accountRequest({action: 'favorite', id, active: next.includes(id)});
  else writeStore('casanova-favorites', next);
  updateCounters();
  return favorites().includes(id);
  });
}
async function addToCart(id, quantity = 1) {
  return changeItems(async () => {
    const items = cart();
    const next = Math.min((items[id] || 0) + quantity, 99);
    if (account) accountItems = await accountRequest({action: 'cart', id, quantity: next});
    else { items[id] = next; writeStore('casanova-cart', items); }
    updateCounters();
  });
}
async function setCartQuantity(id, quantity) {
  return changeItems(async () => {
    const items = cart();
    if (account) accountItems = await accountRequest({action: 'cart', id, quantity});
    else {
      if (quantity > 0) items[id] = Math.min(quantity, 99); else delete items[id];
      writeStore('casanova-cart', items);
    }
    updateCounters();
  });
}
function favoriteButton(id) {
  const active = favorites().includes(String(id));
  return `<button class="favorite-toggle${active ? ' active' : ''}" type="button" data-favorite="${escapeHtml(id)}" aria-pressed="${active}" aria-label="${active ? 'Elimină din favorite' : 'Adaugă la favorite'}"><i class="bi ${active ? 'bi-heart-fill' : 'bi-heart'}" aria-hidden="true"></i></button>`;
}
function showNotice(text) {
  const notice = document.createElement('div');
  notice.className = 'notice';
  notice.setAttribute('role', 'status');
  notice.textContent = text;
  document.querySelector('.notice')?.remove();
  document.body.append(notice);
  setTimeout(() => notice.remove(), 4000);
}
updateCounters();
const accountPanel = document.querySelector('#account-panel');
if (accountPanel) {
  if (account) {
    accountPanel.innerHTML = `<p>Autentificat ca <strong>${escapeHtml(account.email)}</strong></p><button class="button" type="button" id="logout">Deconectare</button><p class="form-message" role="alert"></p>`;
    document.querySelector('#logout').addEventListener('click', async event => {
      event.target.disabled = true;
      try { await accountRequest({action: 'logout'}); location.reload(); }
      catch (error) { accountPanel.querySelector('.form-message').textContent = error.message; event.target.disabled = false; }
    });
  } else {
    accountPanel.innerHTML = `<div class="account-forms"><section data-account-view="login"><h2>Autentificare</h2><form class="contact-form" data-account-form="login"><label>Email<input name="email" type="email" autocomplete="email" maxlength="254" required></label><label>Parolă<input name="password" type="password" autocomplete="current-password" minlength="8" maxlength="72" required></label><button class="button" type="submit">Autentificare</button><p class="form-message" role="alert"></p></form><p>Nu ai cont? <button class="account-switch" type="button" data-account-switch="register">Creează cont</button></p></section><section data-account-view="register" hidden><h2>Creează cont</h2><form class="contact-form" data-account-form="register"><label>Email<input name="email" type="email" autocomplete="email" maxlength="254" required></label><label>Parolă<input name="password" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></label><label>Confirmă parola<input name="confirmation" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></label><p>Parola trebuie să aibă între 8 și 72 de octeți.</p><button class="button" type="submit">Creează cont</button><p class="form-message" role="alert"></p></form><p>Ai deja cont? <button class="account-switch" type="button" data-account-switch="login">Autentifică-te</button></p></section></div>`;
    function showAccountForm(name, focus = false) {
      accountPanel.querySelectorAll('[data-account-view]').forEach(view => { view.hidden = view.dataset.accountView !== name; });
      if (focus) accountPanel.querySelector(`[data-account-form="${name}"] input`).focus();
    }
    if (new URLSearchParams(location.search).get('form') === 'register') showAccountForm('register');
    accountPanel.querySelectorAll('[data-account-switch]').forEach(button => button.addEventListener('click', () => showAccountForm(button.dataset.accountSwitch, true)));
    accountPanel.querySelectorAll('[data-account-form]').forEach(form => form.addEventListener('submit', async event => {
      event.preventDefault();
      if (form.elements.confirmation && form.elements.password.value !== form.elements.confirmation.value) {
        form.querySelector('.form-message').textContent = 'Parolele nu coincid.';
        return;
      }
      const buttons = form.querySelectorAll('button');
      buttons.forEach(button => { button.disabled = true; });
      form.querySelector('.form-message').textContent = '';
      try {
        await accountRequest({action: form.dataset.accountForm, email: form.elements.email.value.trim(), password: form.elements.password.value});
        location.reload();
      } catch (error) {
        form.querySelector('.form-message').textContent = error.message || 'Conexiunea a eșuat.';
        buttons.forEach(button => { button.disabled = false; });
      }
    }));
  }
}
// Evaluările sunt demonstrative: se calculează din id până când există date reale în baza de date.
function demoRating(id) {
  const number = Number(id) || 0;
  return {score: (4 + ((number * 7) % 10) / 10).toFixed(1), count: 12 + ((number * 37) % 180)};
}
function formatPrice(value) {
  const number = Number(value);
  return Number.isInteger(number) ? String(number) : number.toFixed(2);
}
function productCard(product) {
  const name = escapeHtml(product.name);
  const id = escapeHtml(product.id);
  const price = escapeHtml(formatPrice(product.price));
  const url = `produs.html?id=${encodeURIComponent(product.id)}`;
  const rating = demoRating(product.id);
  const image = `<img class="catalog-image" src="${imageUrl(product.image_url)}" alt="${name}" loading="lazy">`;
  return `<article class="product-card">${favoriteButton(product.id)}<a class="card-image" href="${url}">${image}</a><div class="card-meta"><span class="rating"><i class="bi bi-star-fill" aria-hidden="true"></i>${rating.score} <small>(${rating.count})</small></span><button class="card-cart-button" type="button" data-add-cart data-id="${id}" aria-label="Adaugă în coș: ${name}"><i class="bi bi-cart-plus" aria-hidden="true"></i></button></div><h3><a href="${url}">${name}</a></h3><strong>${price} lei</strong></article>`;
}
async function getProducts(params) {
  let response;
  let data;
  try {
    response = await fetch(`api/products.php?${params}`);
    data = await response.json();
  } catch (error) {
    console.error('Eroare la conectarea la API:', error);
    throw new Error('Catalogul nu este disponibil momentan. Verifică conexiunea sau încearcă mai târziu.');
  }
  if (!response.ok) throw new Error(data.error || 'Catalogul nu este disponibil momentan.');
  return data;
}
function showCatalogError(element, error) {
  console.error('Eroare catalog:', error);
  element.innerHTML = `<p class="catalog-error" role="alert">${escapeHtml(error.message || 'Catalogul nu este disponibil momentan.')}</p>`;
}
document.addEventListener('error', event => {
  if (event.target instanceof HTMLImageElement && event.target.classList.contains('catalog-image')) {
    const message = document.createElement('p');
    message.className = 'catalog-error';
    message.textContent = 'Imaginea produsului nu este disponibilă.';
    event.target.replaceWith(message);
  }
}, true);
const catalog = document.querySelector('#catalog-results');
const productFilters = document.querySelector('#product-filters');
if (catalog && productFilters) {
  const params = new URLSearchParams(location.search);
  const category = params.get('category');
  const initialCategory = [...productFilters.elements.category].find(input => input.value === category);
  if (initialCategory) initialCategory.checked = true;
  let searchTerm = (params.get('q') || '').trim().toLocaleLowerCase('ro');
  let requestNumber = 0;
  async function renderCatalog(pageNumber = 1) {
    const request = ++requestNumber;
    const data = new FormData(productFilters);
    const query = new URLSearchParams({page: String(pageNumber), q: searchTerm});
    data.getAll('category').forEach(value => query.append('category[]', value));
    for (const name of ['min', 'max', 'product_group', 'sort']) if (data.get(name) !== '') query.set(name, data.get(name));
    catalog.innerHTML = '<p>Se încarcă produsele...</p>';
    try {
      const result = await getProducts(query);
      if (request !== requestNumber) return;
      if (!result.products.length) {
        catalog.innerHTML = '<p>Nu am găsit produse pentru criteriile selectate.</p>';
        return;
      }
      const totalPages = Math.ceil(result.total / result.limit);
      catalog.innerHTML = `<p>${result.total} produse</p><div class="product-grid">${result.products.map(product => productCard(product)).join('')}</div><div class="pagination"><button class="button" type="button" data-page-number="${pageNumber - 1}" ${pageNumber <= 1 ? 'disabled' : ''}>Înapoi</button><span>Pagina ${pageNumber} din ${totalPages}</span><button class="button" type="button" data-page-number="${pageNumber + 1}" ${pageNumber >= totalPages ? 'disabled' : ''}>Înainte</button></div>`;
    } catch (error) {
      if (request === requestNumber) showCatalogError(catalog, error);
    }
  }
  catalog.addEventListener('click', event => {
    const button = event.target.closest('[data-page-number]');
    if (button) renderCatalog(Number(button.dataset.pageNumber));
  });
  productFilters.addEventListener('submit', event => { event.preventDefault(); renderCatalog(1); });
  productFilters.addEventListener('reset', () => { searchTerm = ''; setTimeout(() => renderCatalog(1), 0); });
  renderCatalog();
}
const recommended = document.querySelector('#recommended');
if (recommended) {
  recommended.innerHTML = '<p>Se încarcă produsele...</p>';
  getProducts(new URLSearchParams({limit: '4'}))
    .then(result => { recommended.innerHTML = result.products.length ? result.products.map(product => productCard(product)).join('') : '<p>Nu există produse în catalog.</p>'; })
    .catch(error => showCatalogError(recommended, error));
}
const productDetail = document.querySelector('#product-detail');
if (productDetail) {
  const id = new URLSearchParams(location.search).get('id');
  if (!id) {
    productDetail.innerHTML = '<p>Selectează un produs din <a href="produse.html">catalog</a>.</p>';
  } else {
    getProducts(new URLSearchParams({id})).then(({product}) => {
      document.title = `CasaNova Design | ${product.name}`;
      const name = escapeHtml(product.name);
      const specs = product.specifications;
      const features = specs ? `<li>Stil: ${escapeHtml(specs.style)}</li><li>Detalii: ${escapeHtml(specs.details)}</li><li>Spațiu: ${escapeHtml(specs.room_type)}</li>` : `<li>Categorie: ${escapeHtml(product.category)}</li><li>Tip: ${escapeHtml(product.product_group)}</li>`;
      const specifications = specs ? `<li>Material: ${escapeHtml(specs.material)}</li><li>Culoare: ${escapeHtml(specs.color)}</li><li>Formă: ${escapeHtml(specs.shape)}</li>` : '';
      const extraDescription = specs ? `<p>Designul ${escapeHtml(specs.style.toLocaleLowerCase('ro'))} se remarcă prin ${escapeHtml(specs.details.toLocaleLowerCase('ro'))}. Materialul este ${escapeHtml(specs.material.toLocaleLowerCase('ro'))}, iar culoarea este ${escapeHtml(specs.color.toLocaleLowerCase('ro'))}. Produsul este destinat spațiului de tip ${escapeHtml(specs.room_type.toLocaleLowerCase('ro'))}.</p>` : '';
      productDetail.innerHTML = `<div class="product-layout"><div class="product-image-wrap"><img class="product-main-image catalog-image" src="${imageUrl(product.image_url)}" alt="${name}"><div class="product-details"><details><summary><i class="bi bi-clipboard2-check" aria-hidden="true"></i> Descrierea produsului</summary><p class="product-detail-text">${escapeHtml(product.description)}</p>${extraDescription}</details><details><summary><i class="bi bi-brush" aria-hidden="true"></i> Parametri de bază</summary><ul>${features}</ul></details><details><summary><i class="bi bi-rulers" aria-hidden="true"></i> Dimensiuni și specificații</summary><ul>${specifications}<li>Dimensiuni: informații indisponibile</li></ul></details></div></div><aside class="product-aside"><h1>${name}</h1><p>${escapeHtml(product.category)} / ${escapeHtml(product.product_group)}</p><div class="purchase"><strong>${escapeHtml(product.price)} lei</strong><div class="purchase-actions"><label>Cantitate <input id="quantity" type="number" min="1" max="99" value="1"></label><button type="button" data-add-cart data-id="${escapeHtml(product.id)}">Adaugă în coș</button>${favoriteButton(product.id)}</div><div><h2><i class="bi bi-truck" aria-hidden="true"></i> &nbsp; Livrare</h2><p>Livrarea se face în 3–7 zile lucrătoare, direct la domiciliu.</p></div><div><h2><i class="bi bi-arrow-return-left" aria-hidden="true"></i> &nbsp; Retur</h2><p>Produsul poate fi returnat în 14 zile calendaristice, fără motiv.</p></div><div><h2><i class="bi bi-wallet2" aria-hidden="true"></i> &nbsp; Plată</h2><p>Plata online nu este disponibilă momentan. Pentru alte metode de plată, contactează-ne.</p></div></div></aside></div><section class="similar-products"><h2>Produse similare</h2><div class="recommended" id="similar-products"><p>Se încarcă produsele...</p></div></section>`;
      const similar = document.querySelector('#similar-products');
      getProducts(new URLSearchParams({similar: String(product.id)}))
        .then(result => { similar.innerHTML = result.products.length ? result.products.map(item => productCard(item)).join('') : '<p>Nu există produse similare în această categorie.</p>'; })
        .catch(error => showCatalogError(similar, error));
    }).catch(error => showCatalogError(productDetail, error));
  }
}

const reviews = [
  {name:'Mihaela Flori', date:'09.08.2025', category:'Servicii', rating:5, text:'Proiectarea 3D a fost extrem de utilă — am văzut exact cum va arăta mobilierul în casă și am putut ajusta fiecare detaliu înainte de producție.'},
  {name:'Dorin Musteață', date:'07.02.2025', category:'Servicii', rating:5, text:'Echipa de montaj a lucrat impecabil: rapid, curat și profesionist. Totul s-a potrivit perfect în spațiu.'},
  {name:'Cristina Rotaru', date:'12.04.2025', category:'Servicii', rating:4, text:'Consultanța lor m-a ajutat enorm; au propus soluții inteligente pentru un living mic, iar rezultatul final este peste așteptări.'},
  {name:'Fedor Apuseanu', date:'03.09.2025', category:'Produse', rating:4, text:'Canapeaua pe care am comandat-o este super confortabilă, materialul calitativ și finisajul foarte elegant.'},
  {name:'Florin Valentinescu', date:'19.11.2025', category:'Produse', rating:4, text:'Scaunele sunt solide și bine lucrate, exact pe gustul meu. Se potrivesc perfect cu masa din dining.'},
  {name:'George Onofrei', date:'2025', category:'Produse', rating:5, text:'Suportul de perete cu poliță este atât practic, cât și frumos — un detaliu care schimbă complet camera.'},
  {name:'Popescu Ion', date:'27.06.2025', category:'Produse', rating:5, text:'Ghivecele ceramice de perete sunt superbe și adaugă o notă proaspătă și modernă în bucătărie.'}
];
function reviewCard(review) {
  return `<article class="review-card"><span class="stars"><i class="bi bi-star-fill" aria-hidden="true"></i> ${review.rating}</span><h3>${review.name}</h3><p class="review-meta">${review.date}, Moldova</p><blockquote>„${review.text}”</blockquote><p>Achiziție verificată</p></article>`;
}
const reviewFilters = document.querySelector('#review-filters');
if (reviewFilters) {
  function renderReviews() {
    const data = new FormData(reviewFilters);
    const selected = data.getAll('category');
    const filtered = reviews.filter(r => (!selected.length || selected.includes(r.category)) && r.rating >= Number(data.get('rating')));
    for (const [id, category] of [['service-reviews', 'Servicii'], ['store-reviews', 'Produse']]) {
      const items = filtered.filter(r => r.category === category);
      document.getElementById(id).innerHTML = items.length ? items.map(reviewCard).join('') : '<p>Nu există recenzii pentru criteriile selectate.</p>';
    }
  }
  reviewFilters.addEventListener('submit', event => { event.preventDefault(); renderReviews(); });
  reviewFilters.addEventListener('reset', () => setTimeout(renderReviews, 0));
  renderReviews();
}
const aboutReviews = document.querySelector('#about-reviews');
if (aboutReviews) aboutReviews.innerHTML = reviews.slice(0, 6).map(reviewCard).join('');
document.querySelectorAll('[data-contact-form]').forEach(container => {
  container.innerHTML = `<form class="contact-form"><div class="form-row"><label>Nume/Prenume<input name="name" autocomplete="name" required></label><label>Email<input type="email" name="email" autocomplete="email" required></label></div><label>Tipul serviciului<input name="service" required></label><label>Mesaj (opțional)<textarea name="message"></textarea></label><button class="button" type="submit">Trimite</button><p class="form-message" role="status"></p></form>`;
  container.querySelector('form').addEventListener('submit', event => {
    event.preventDefault();
    container.querySelector('.form-message').textContent = 'Trimiterea mesajelor nu este disponibilă momentan.';
  });
});
document.addEventListener('click', async event => {
  const favorite = event.target.closest('[data-favorite]');
  if (favorite) {
    favorite.disabled = true;
    let active;
    try { active = await toggleFavorite(favorite.dataset.favorite); }
    catch (error) { showNotice(error.message || 'Nu s-a putut salva produsul.'); favorite.disabled = false; return; }
    favorite.disabled = false;
    favorite.classList.toggle('active', active);
    favorite.setAttribute('aria-pressed', String(active));
    favorite.setAttribute('aria-label', active ? 'Elimină din favorite' : 'Adaugă la favorite');
    favorite.querySelector('i').className = `bi ${active ? 'bi-heart-fill' : 'bi-heart'}`;
    if (page === 'favorites' && !active) renderFavorites();
    return;
  }
  const add = event.target.closest('[data-add-cart]');
  if (!add) return;
  const quantity = add.closest('.purchase-actions')?.querySelector('#quantity');
  if (quantity && !quantity.reportValidity()) return;
  add.disabled = true;
  try { await addToCart(add.dataset.id, quantity ? Number(quantity.value) : 1); showNotice('Produsul a fost adăugat în coș.'); }
  catch (error) { showNotice(error.message || 'Nu s-a putut actualiza coșul.'); }
  finally { add.disabled = false; }
});

const lei = value => `${value.toFixed(2)} lei`;
const favoritesList = document.querySelector('#favorites-list');
async function renderFavorites() {
  const ids = favorites();
  if (!ids.length) {
    favoritesList.innerHTML = '<p>Nu ai produse favorite. Explorează <a href="produse.html">catalogul</a> și apasă pe inimă pentru a salva produse.</p>';
    return;
  }
  try {
    const products = await getProductsByIds(ids);
    favoritesList.innerHTML = products.length ? `<div class="product-grid">${products.map(product => productCard(product)).join('')}</div>` : '<p>Produsele favorite nu mai sunt disponibile.</p>';
  } catch (error) {
    showCatalogError(favoritesList, error);
  }
}
if (favoritesList) renderFavorites();

const cartList = document.querySelector('#cart-list');
async function renderCart() {
  const items = cart();
  const ids = Object.keys(items);
  if (!ids.length) {
    cartList.innerHTML = '<p>Coșul este gol. Alege produse din <a href="produse.html">catalog</a>.</p>';
    return;
  }
  try {
    const products = await getProductsByIds(ids);
    if (!products.length) {
      cartList.innerHTML = '<p>Produsele din coș nu mai sunt disponibile.</p>';
      return;
    }
    const total = products.reduce((sum, product) => sum + Number(product.price) * items[product.id], 0);
    cartList.innerHTML = `<div class="cart-items">${products.map(product => {
      const id = escapeHtml(product.id);
      const name = escapeHtml(product.name);
      return `<article class="cart-item"><a href="produs.html?id=${id}"><img class="catalog-image" src="${imageUrl(product.image_url)}" alt="${name}" loading="lazy"></a><div><h3><a href="produs.html?id=${id}">${name}</a></h3><p>${escapeHtml(product.category)} / ${escapeHtml(product.product_group)}</p><p>${lei(Number(product.price))}</p></div><label>Cantitate <input type="number" min="1" max="99" value="${items[product.id]}" data-cart-quantity="${id}"></label><strong>${lei(Number(product.price) * items[product.id])}</strong><button class="text-button" type="button" data-cart-remove="${id}">Șterge</button></article>`;
    }).join('')}</div><aside class="cart-summary"><h2>Sumar comandă</h2><p>Total: <strong>${lei(total)}</strong></p><button class="button" type="button" data-checkout>Finalizează comanda</button><button class="text-button" type="button" data-cart-clear>Golește coșul</button><p class="filter-note">Comenzile nu sunt încă procesate.</p></aside>`;
  } catch (error) {
    showCatalogError(cartList, error);
  }
}
if (cartList) {
  renderCart();
  cartList.addEventListener('change', async event => {
    const input = event.target.closest('[data-cart-quantity]');
    if (!input) return;
    const quantity = Number(input.value);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      input.reportValidity();
      return;
    }
    input.disabled = true;
    try { await setCartQuantity(input.dataset.cartQuantity, quantity); await renderCart(); }
    catch (error) { showNotice(error.message || 'Nu s-a putut actualiza coșul.'); input.value = cart()[input.dataset.cartQuantity]; input.disabled = false; }
  });
  cartList.addEventListener('click', async event => {
    const remove = event.target.closest('[data-cart-remove]');
    const clear = event.target.closest('[data-cart-clear]');
    if (event.target.closest('[data-checkout]')) {
      if (!account) {
        showNotice('Autentifică-te pentru a putea plasa comanda.');
        setTimeout(() => { location.href = 'cont.html?from=cart'; }, 800);
      } else {
        showNotice('Finalizarea comenzii nu este disponibilă momentan.');
      }
      return;
    }
    if (remove || clear) {
      const button = remove || clear;
      button.disabled = true;
      try {
        if (remove) await setCartQuantity(remove.dataset.cartRemove, 0);
        else await changeItems(async () => {
          if (account) accountItems = await accountRequest({action: 'clear-cart'});
          else writeStore('casanova-cart', {});
          updateCounters();
        });
        await renderCart();
      } catch (error) { showNotice(error.message || 'Nu s-a putut actualiza coșul.'); button.disabled = false; }
    }
  });
}
}

async function getProductsByIds(ids) {
  const pages = [];
  for (let i = 0; i < ids.length; i += 50) {
    const response = await fetch(`api/products.php?${new URLSearchParams({ids: ids.slice(i, i + 50).join(',')})}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Catalogul nu este disponibil momentan.');
    pages.push(...data.products);
  }
  return pages;
}
startStorefront().catch(error => console.error('Eroare inițializare:', error));
