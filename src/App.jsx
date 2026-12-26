import { useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Check, ChevronDown, Copy, Download, ExternalLink, Eye, Gift, Heart, ImagePlus, Lock, Menu, Plus, Search, Share2, Sparkles, Trash2, Upload, X } from 'lucide-react';
import QRCode from 'qrcode';
import { CATEGORIES, TEMPLATES, getTemplate } from './data/templates';
import { createId, deletePage, getMyPages, getPage, hostedStorageEnabled, imageToDataUrl, savePage } from './lib/storage';

const initialDraft = (template) => ({
  id: null,
  templateId: template.id,
  recipient: 'Someone special',
  from: 'With love',
  headline: template.sampleTitle,
  message: template.sampleMessage,
  reveal: 'There is one more thing I want you to know…',
  date: '',
  passcode: '',
  musicUrl: '',
  photos: [],
  palette: template.palette,
  updatedAt: Date.now()
});

function routeInfo() {
  const parts = window.location.pathname.split('/').filter(Boolean);
  if (parts[0] === 'create') return { page: 'editor', templateId: parts[1] };
  if (parts[0] === 'p') return { page: 'view', id: parts[1] };
  if (parts[0] === 'my-pages') return { page: 'mine' };
  return { page: 'home' };
}
function navigate(path) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function App() {
  const [route, setRoute] = useState(routeInfo);
  const [activeCategory, setActiveCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('featured');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onPop = () => setRoute(routeInfo());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const openEditor = (id) => navigate('/create/' + id);
  const goHome = () => navigate('/');
  return (
    <div className="app-shell">
      <Header onHome={goHome} onPages={() => navigate('/my-pages')} onBrowse={() => { goHome(); setTimeout(() => document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' }), 50); }} menuOpen={menuOpen} setMenuOpen={setMenuOpen} />
      {route.page === 'editor'
        ? <Editor key={route.templateId} template={getTemplate(route.templateId)} onBack={goHome} />
        : route.page === 'view'
          ? <SharedPage key={route.id} id={route.id} onHome={goHome} />
          : route.page === 'mine'
            ? <MyPages onHome={goHome} onEdit={(id) => openEditor(id)} />
            : <Home onCreate={openEditor} activeCategory={activeCategory} setActiveCategory={setActiveCategory} query={query} setQuery={setQuery} sort={sort} setSort={setSort} />}
      <Footer onHome={goHome} />
    </div>
  );
}

function Header({ onHome, onPages, onBrowse, menuOpen, setMenuOpen }) {
  return <header className="site-header">
    <div className="header-inner">
      <button className="brand" onClick={onHome} aria-label="Little Things home">
        <span className="brand-mark"><Heart size={18} fill="currentColor" /></span>
        <span>little things<span className="brand-period">.</span><small>made with a little love</small></span>
      </button>
      <nav className={menuOpen ? 'nav-links nav-open' : 'nav-links'}>
        <button onClick={onBrowse}>Explore designs</button>
        <a href="#how-it-works">How it works</a>
        <button onClick={onPages}>My pages</button>
      </nav>
      <div className="header-actions">
        <button className="text-button my-pages-button" onClick={onPages}>My pages</button>
        <button className="button button-dark header-cta" onClick={onBrowse}>Make a page <ArrowRight size={15}/></button>
        <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X/> : <Menu/>}</button>
      </div>
    </div>
  </header>;
}

function Home({ onCreate, activeCategory, setActiveCategory, query, setQuery, sort, setSort }) {
  const [favorites, setFavorites] = useState(() => {
    try { return JSON.parse(localStorage.getItem('little-things-favorites') || '[]'); } catch { return []; }
  });
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [surprise, setSurprise] = useState(false);
  const toggleFavorite = (id) => setFavorites((current) => {
    const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
    localStorage.setItem('little-things-favorites', JSON.stringify(next));
    return next;
  });
  const pickSurprise = () => {
    const pool = TEMPLATES.filter((t) => activeCategory === 'all' || t.category === activeCategory);
    if (pool.length) onCreate(pool[Math.floor(Math.random() * pool.length)].id);
  };
  const filtered = useMemo(() => {
    let items = TEMPLATES.filter((t) => (activeCategory === 'all' || t.category === activeCategory) && (t.title + ' ' + t.category + ' ' + t.tagline).toLowerCase().includes(query.toLowerCase()) && (!favoritesOnly || favorites.includes(t.id)));
    if (sort === 'az') items = [...items].sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'new') items = [...items].sort((a, b) => Number(b.isNew) - Number(a.isNew));
    return items;
  }, [activeCategory, query, sort, favoritesOnly, favorites]);

  return <>
    <main>
      <section className="hero-section">
        <div className="hero-backdrop blob-one"></div><div className="hero-backdrop blob-two"></div>
        <div className="hero-content">
          <div className="eyebrow"><span className="eyebrow-dot"></span> A LITTLE SPACE ON THE INTERNET, JUST FOR THEM</div>
          <h1>Some feelings deserve<br/> <em>their own little page.</em></h1>
          <p className="hero-copy">A birthday wish. A tiny apology. A “just because”. Turn your words and favourite photos into a page they’ll want to keep.</p>
          <div className="hero-actions">
            <button className="button button-dark button-large" onClick={() => document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' })}>Find your feeling <ArrowRight size={17}/></button>
            <a className="quiet-link" href="#how-it-works">See how it works <ArrowDown size={15}/></a>
          </div>
          <div className="hero-proof"><span className="avatar-stack"><i>♡</i><i>✿</i><i>☻</i></span><span>Made for the people who make life lovely.</span></div>
        </div>
        <div className="hero-art" aria-label="Sample greeting card preview">
          <div className="floating-note note-left"><span>little note</span><b>you make<br/>days brighter</b><span className="note-flower">✿</span></div>
          <div className="hero-card">
            <div className="hero-card-top"><span>✦ A NOTE FOR YOU ✦</span><span>01 / 01</span></div>
            <div className="hero-card-illustration"><div className="sun-disc"></div><div className="hill hill-back"></div><div className="hill hill-front"></div><span className="tiny-heart">♥</span><span className="tiny-star star-a">✦</span><span className="tiny-star star-b">✳</span></div>
            <div className="hero-card-copy"><small>TO MY FAVOURITE HUMAN</small><h3>You're a little<br/><em>bit of magic.</em></h3><p>And the world is softer with you in it.</p><div className="scribble">with love, always ♡</div></div>
          </div>
          <div className="floating-note note-right"><span>made just for you</span><div className="flower-bunch">🌷🌼</div><b>keep this<br/>little memory</b></div>
          <div className="hero-sticker">100%<br/><small>from the heart</small></div>
        </div>
        <div className="hero-bottom"><span>01 — PICK A DESIGN</span><span>02 — MAKE IT YOURS</span><span>03 — SEND A LITTLE LOVE ↗</span></div>
      </section>

      <section className="feeling-section section-wrap">
        <div className="section-kicker">START WITH A FEELING</div>
        <div className="section-heading-row"><div><h2>What do you want<br/><em>them to feel?</em></h2></div><p>We'll find a little design<br/>that says it just right.</p></div>
        <div className="feeling-grid">
          {CATEGORIES.slice(1).map((cat, i) => <button className={'feeling-tile feeling-' + i} key={cat.id} onClick={() => { setActiveCategory(cat.id); document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' }); }}>
            <span className="feeling-emoji">{cat.emoji}</span><span><b>{cat.label}</b><small>{['For their big day','For your forever friend','For the words you owe','For your favourite person','For another year of us','For no reason at all'][i]}</small></span><ArrowUpRightIcon/>
          </button>)}
        </div>
      </section>

      <section className="steps-section" id="how-it-works">
        <div className="section-wrap">
          <div className="center-heading"><div className="section-kicker">NO DESIGN SKILLS. NO BIG DEAL.</div><h2>A little page in <em>three little steps.</em></h2><p>All the thoughtful bits, none of the complicated bits.</p></div>
          <div className="steps-grid">
            <Step num="01" icon="✿" title="Pick a feeling" text="Birthday, love, sorry, or something that doesn't fit a label. Find a design that feels like them." />
            <Step num="02" icon="✎" title="Make it yours" text="Add your own words, swap in your photos, pick your colours. Watch your page come together." />
            <Step num="03" icon="↗" title="Send the moment" text="Get a private link and a QR code. Send it wherever your favourite people are." />
          </div>
        </div>
      </section>

      <section className="gallery-section section-wrap" id="templates">
        <div className="gallery-heading">
          <div><div className="section-kicker">THE LITTLE DESIGN LIBRARY</div><h2>Find your <em>kind of lovely.</em></h2><p>Thoughtfully made starting points. Make every last detail yours.</p></div>
          <div className="gallery-count"><strong>{TEMPLATES.length}</strong><span>little designs<br/>and counting</span></div>
        </div>
        <div className="gallery-toolbar">
          <label className="search-box"><Search size={18}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search birthday, sorry, cute…" /><kbd>⌕</kbd></label>
          <label className="sort-select"><span>Sort by</span><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="featured">Curated</option><option value="new">Recently added</option><option value="az">A to Z</option></select><ChevronDown size={14}/></label>
        </div>
        <div className="gallery-tools-row">
          <button className={favoritesOnly ? 'filter-toggle active' : 'filter-toggle'} onClick={() => setFavoritesOnly(!favoritesOnly)}><Heart size={14} fill={favoritesOnly ? 'currentColor' : 'none'}/> {favoritesOnly ? 'Showing favourites' : 'My favourites'} <span>{favorites.length}</span></button>
          <button className="surprise-button" onClick={pickSurprise}><Sparkles size={15}/> Surprise me</button>
        </div>
        <div className="category-pills">{CATEGORIES.map((cat) => <button key={cat.id} onClick={() => setActiveCategory(cat.id)} className={activeCategory === cat.id ? 'category-pill active' : 'category-pill'}>{cat.emoji} {cat.label}{cat.id === 'all' && <span>{TEMPLATES.length}</span>}</button>)}</div>
        <div className="gallery-meta"><span>{filtered.length} designs to fall for</span><span>♡ made with care</span></div>
        <div className="template-grid">
          {filtered.map((template, index) => <TemplateCard template={template} key={template.id} index={index} onCreate={onCreate} favorite={favorites.includes(template.id)} onFavorite={() => toggleFavorite(template.id)} />)}
        </div>
        {filtered.length === 0 && <div className="empty-state"><span>🌱</span><h3>No little things found.</h3><p>Try a different word or choose another feeling.</p><button className="button button-outline" onClick={() => { setQuery(''); setActiveCategory('all'); }}>Show every design</button></div>}
      </section>

      <section className="closing-section"><div className="closing-flower">✿</div><div className="section-kicker">A LITTLE GOES A LONG WAY</div><h2>Make someone feel<br/><em>extra loved today.</em></h2><p>It doesn't have to be a special day to make someone feel special.</p><button className="button button-dark button-large" onClick={() => document.getElementById('templates')?.scrollIntoView({ behavior: 'smooth' })}>Make a little page <Heart size={16}/></button><div className="closing-caption">made with a whole lot of ♡</div></section>
    </main>
  </>;
}

function ArrowUpRightIcon() { return <span className="arrow-up-right">↗</span>; }
function Step({ num, icon, title, text }) {
  return <div className="step-card"><div className="step-top"><span>{num}</span><i>{icon}</i></div><h3>{title}</h3><p>{text}</p><div className="step-line"></div></div>;
}
function TemplateCard({ template, index, onCreate, favorite, onFavorite }) {
  return <article className="template-card">
    <button className="template-art" style={{ '--card-bg': template.palette.bg, '--card-ink': template.palette.ink, '--card-accent': template.palette.accent }} onClick={() => onCreate(template.id)} aria-label={'Customize ' + template.title}>
      <div className={'mini-scene scene-' + (index % 5)}>
        <span className="scene-eyebrow">{template.category.toUpperCase()} · A LITTLE NOTE</span>
        <span className="scene-emoji">{template.emoji}</span>
        <strong>{template.title}</strong>
        <small>{template.tagline}</small>
        <span className="scene-heart">♡</span>
      </div>
      <span className="art-open">Make it yours <ArrowRight size={13}/></span>
    </button>
    <button className={favorite ? 'favorite-button is-favorite' : 'favorite-button'} onClick={onFavorite} aria-label={favorite ? 'Remove from favourites' : 'Add to favourites'} title={favorite ? 'Remove from favourites' : 'Save this design'}><Heart size={16} fill={favorite ? 'currentColor' : 'none'}/></button>
    <div className="template-info"><div><span className="template-category">{template.category}</span><h3>{template.title} <span>{template.emoji}</span></h3><p>{template.tagline}</p></div><button className="circle-arrow" onClick={() => onCreate(template.id)} aria-label={'Customize ' + template.title}><ArrowUpRightIcon/></button></div>
  </article>;
}

function Editor({ template, onBack }) {
  const [draft, setDraft] = useState(() => initialDraft(template));
  const [tab, setTab] = useState('words');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const update = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const upload = async (event) => {
    const files = Array.from(event.target.files || []).slice(0, 6 - draft.photos.length);
    try {
      const results = await Promise.all(files.map(imageToDataUrl));
      update('photos', [...draft.photos, ...results]);
    } catch (err) { setError(err.message || 'Could not add that photo.'); }
    event.target.value = '';
  };
  const publish = async () => {
    setSaving(true); setError('');
    try {
      const page = { ...draft, id: draft.id || createId(), updatedAt: Date.now() };
      await savePage(page);
      setDraft(page);
      setSuccess(true);
    } catch (err) { setError(err.message || 'Something went wrong. Please try again.'); }
    finally { setSaving(false); }
  };
  const chosenPalette = template.palette;
  return <main className="editor-page">
    <div className="editor-topbar"><button className="back-link" onClick={onBack}><ArrowLeft size={17}/> Back to designs</button><div className="editor-breadcrumb">YOUR LITTLE PAGE <span>/</span> {template.title.toUpperCase()}</div><span className="autosave-note"><span></span> Draft in this browser</span></div>
    <div className="editor-heading"><div><div className="section-kicker">LET'S MAKE IT PERSONAL</div><h1>Make it <em>yours.</em></h1><p>Little details make the loveliest memories.</p></div><div className="editor-template-chip"><span>{template.emoji}</span><div><small>YOU PICKED</small><b>{template.title}</b></div></div></div>
    <div className="editor-layout">
      <section className="editor-panel">
        <div className="editor-tabs"><button className={tab === 'words' ? 'selected' : ''} onClick={() => setTab('words')}>01 <span>Words</span></button><button className={tab === 'photos' ? 'selected' : ''} onClick={() => setTab('photos')}>02 <span>Photos</span></button><button className={tab === 'extras' ? 'selected' : ''} onClick={() => setTab('extras')}>03 <span>Little extras</span></button></div>
        {tab === 'words' && <div className="editor-fields">
          <Field label="WHO IS THIS LITTLE PAGE FOR?" hint="A name, nickname, or inside joke">
            <input value={draft.recipient} onChange={(e) => update('recipient', e.target.value)} maxLength={50} placeholder="e.g. sunshine, Aanya…" />
          </Field>
          <Field label="A LITTLE HEADLINE"><input value={draft.headline} onChange={(e) => update('headline', e.target.value)} maxLength={90} /></Field>
          <Field label="YOUR MESSAGE" hint="Say it in your own words. The good stuff.">
            <textarea rows="5" value={draft.message} onChange={(e) => update('message', e.target.value)} maxLength={1000} />
            <div className="field-counter">{draft.message.length}/1000</div>
          </Field>
          <Field label="A LAST LITTLE NOTE"><textarea rows="2" value={draft.reveal} onChange={(e) => update('reveal', e.target.value)} maxLength={220}/></Field>
          <Field label="FROM"><input value={draft.from} onChange={(e) => update('from', e.target.value)} maxLength={50}/></Field>
        </div>}
        {tab === 'photos' && <div className="editor-fields">
          <Field label="YOUR FAVOURITE MOMENTS" hint="Add up to 6 photos. Images are resized in your browser.">
            <label className="upload-zone"><Upload size={24}/><b>Choose photos</b><span>JPG, PNG, WebP or GIF · up to 12 MB each</span><input type="file" accept="image/*" multiple onChange={upload}/></label>
          </Field>
          <div className="photo-grid">{draft.photos.map((photo, i) => <div className="uploaded-photo" key={i}><img src={photo} alt={'Uploaded memory ' + (i + 1)}/><button onClick={() => update('photos', draft.photos.filter((_, index) => index !== i))} aria-label="Remove photo"><X size={14}/></button></div>)}{draft.photos.length === 0 && <div className="photo-placeholder"><ImagePlus size={22}/><span>Your photos will find a home here.</span></div>}</div>
        </div>}
        {tab === 'extras' && <div className="editor-fields">
          <Field label="A DATE TO REMEMBER" hint="Optional. Add a birthday, anniversary or countdown date."><input type="date" value={draft.date} onChange={(e) => update('date', e.target.value)} /></Field>
          <Field label="A SECRET PASSCODE" hint="Optional visual gate in this prototype only. Do not use it for sensitive content."><input value={draft.passcode} onChange={(e) => update('passcode', e.target.value)} maxLength={32} placeholder="Leave blank for an open page"/></Field>
          <Field label="YOUR SONG" hint="Optional Spotify or YouTube link. Playback depends on the recipient's browser and provider."><input value={draft.musicUrl} onChange={(e) => update('musicUrl', e.target.value)} placeholder="Paste a song link"/></Field>
          <Field label="PICK YOUR COLOURS" hint="Give this page its own little mood.">
            <div className="palette-picker">
              {[
                { name: 'Rose', bg: '#fff0ed', ink: '#513b3b', accent: '#d88b91' },
                { name: 'Midnight', bg: '#25283b', ink: '#fff5e9', accent: '#d6a6b5' },
                { name: 'Sage', bg: '#edf1e6', ink: '#35463b', accent: '#8da58a' },
                { name: 'Butter', bg: '#fff4d8', ink: '#59472e', accent: '#d7a84f' },
                { name: 'Lilac', bg: '#f0eafa', ink: '#443957', accent: '#a58acb' },
                { name: 'Paper', bg: '#fffaf2', ink: '#51483f', accent: '#bd9b7d' }
              ].map((palette) => <button type="button" key={palette.name} className={'palette-swatch ' + (draft.palette?.name === palette.name ? 'chosen' : '')} onClick={() => update('palette', palette)} style={{ '--swatch': palette.bg, '--swatch-ink': palette.ink }}><span></span><small>{palette.name}</small></button>)}
            </div>
          </Field>
          <div className="extra-note"><Lock size={18}/><div><b>A note on privacy</b><p>Pages use an unlisted random link. This prototype passcode is a frontend-only gate and can be bypassed by a technical user. Never put sensitive information here.</p></div></div>
        </div>}
        {error && <p className="form-error">{error}</p>}
        <div className="editor-panel-bottom"><button className="button button-outline" onClick={() => setTab(tab === 'words' ? 'photos' : tab === 'photos' ? 'extras' : 'words')}> {tab === 'extras' ? 'Back to words' : 'Next step'} <ArrowRight size={15}/></button><button className="button button-dark" onClick={publish} disabled={saving}>{saving ? 'Making your page…' : success ? 'Update my page' : 'Create my page'} <Sparkles size={15}/></button></div>
      </section>
      <aside className="live-preview-panel"><div className="preview-label"><span><Eye size={15}/> LIVE PREVIEW</span><span className="live-dot">UPDATING</span></div><div className="preview-device"><CardPreview template={template} draft={draft}/></div><p className="preview-footnote">A little glimpse of how it will feel when they open it.</p></aside>
    </div>
    {success && <PublishModal page={draft} template={template} onClose={() => setSuccess(false)} />}
  </main>;
}
function Field({ label, hint, children }) {
  return <div className="field"><span className="field-label">{label}</span>{hint && <small className="field-hint">{hint}</small>}<div className="field-control">{children}</div></div>;
}
function CardPreview({ template, draft }) {
  const palette = draft.palette || template.palette;
  return <div className="card-preview" style={{ '--preview-bg': palette.bg, '--preview-ink': palette.ink, '--preview-accent': palette.accent }}>
    <div className="preview-top-line"><span>✦ MADE FOR YOU ✦</span><span>♡</span></div>
    <div className="preview-illustration"><span>{template.emoji}</span><i>✦</i><b>✿</b></div>
    <div className="preview-message"><small>DEAR {draft.recipient || 'SOMEONE SPECIAL'}</small><h2>{draft.headline || template.sampleTitle}</h2><p>{draft.message || 'Your lovely words will appear here.'}</p></div>
    {draft.photos.length > 0 && <div className="preview-photos">{draft.photos.slice(0, 3).map((photo, i) => <img src={photo} key={i} alt="Your memory"/> )}</div>}
    <div className="preview-signoff">{draft.reveal}<br/><b>{draft.from}</b></div>
  </div>;
}

function PublishModal({ page, template, onClose }) {
  const [qr, setQr] = useState('');
  const [copied, setCopied] = useState(false);
  const link = window.location.origin + '/p/' + page.id;
  useEffect(() => { QRCode.toDataURL(link, { width: 240, margin: 1, color: { dark: '#302b2a', light: '#ffffff' } }).then(setQr).catch(() => {}); }, [link]);
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); }
    catch { setCopied(false); window.prompt('Copy your page link:', link); }
  };
  const share = 'https://wa.me/?text=' + encodeURIComponent('I made a little something for you ♡ ' + link);
  const download = () => {
    const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const photos = (page.photos || []).map((src) => '<img src="' + src + '" alt="A shared memory">').join('');
    const standalone = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      escapeHtml(page.headline) + '</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:28px;background:@@BG@@;color:@@INK@@;font-family:Georgia,serif}.card{width:min(680px,100%);padding:clamp(28px,7vw,70px);background:@@BG@@;text-align:center;box-shadow:0 20px 60px #5f3f3a1c}.eyebrow{font:10px Arial,sans-serif;letter-spacing:3px;opacity:.65}.emoji{font-size:64px;margin:36px 0 20px}.to{font:10px Arial,sans-serif;letter-spacing:2px;opacity:.65}.title{font-size:clamp(30px,7vw,48px);font-weight:normal;line-height:1.15;margin:14px 0 25px}.message{font-size:18px;line-height:1.9;white-space:pre-wrap}.photos{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin:28px 0}.photos img{width:min(42%,220px);max-height:260px;object-fit:cover}.reveal{font-style:italic;font-size:18px;line-height:1.7;margin-top:34px}.from{font-size:20px;margin-top:15px}</style></head><body><main class="card"><div class="eyebrow">✦ A LITTLE PAGE MADE FOR YOU ✦</div><div class="emoji">' +
      escapeHtml(template.emoji) + '</div><div class="to">DEAR ' + escapeHtml(page.recipient) + '</div><h1 class="title">' + escapeHtml(page.headline) +
      '</h1><div class="message">' + escapeHtml(page.message) + '</div><div class="photos">' + photos + '</div><div class="reveal">' +
      escapeHtml(page.reveal) + '</div><div class="from">' + escapeHtml(page.from) + ' ♡</div></main></body></html>';
    const palette = page.palette || template.palette;
    const bg = palette.bg;
    const ink = palette.ink;
    const html = standalone.replaceAll('@@BG@@', bg).replaceAll('@@INK@@', ink);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = 'little-page-' + page.id + '.html';
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  };
  return <div className="modal-backdrop" role="dialog" aria-modal="true"><div className="publish-modal">
    <button className="modal-close" onClick={onClose}><X/></button>
    <div className="publish-confetti">✦ ✿ ♡</div><div className="section-kicker">IT'S A LITTLE REAL NOW</div><h2>Your page is <em>ready.</em></h2><p>A tiny piece of the internet, made with a whole lot of heart.</p>
    <div className="share-link-box"><span>{link}</span><button onClick={copy}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? 'Copied!' : 'Copy link'}</button></div>
    <div className="publish-actions"><a className="button button-dark" href={share} target="_blank" rel="noreferrer"><Share2 size={16}/> Share on WhatsApp</a><button className="button button-outline" onClick={() => { onClose(); navigate('/p/' + page.id); }}>Open your page <ExternalLink size={15}/></button><button className="button button-outline" onClick={download}><Download size={15}/> Save HTML</button></div>
    {qr && <div className="qr-wrap"><img src={qr} alt="QR code for your page"/><span>Or let them scan a little hello.</span></div>}
    {!hostedStorageEnabled && <div className="local-warning">This preview is saved in this browser only. Add Supabase settings to make the link open on other devices.</div>}
    <button className="publish-done" onClick={onClose}>Back to editing</button>
  </div></div>;
}

function SharedPage({ id, onHome }) {
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [password, setPassword] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { let alive = true; getPage(id).then((result) => { if (alive) { setPage(result); setLoading(false); } }); return () => { alive = false; }; }, [id]);
  if (loading) return <main className="center-state"><div className="loading-heart">♡</div><p>Finding your little page…</p></main>;
  if (!page) return <main className="center-state"><span>🌷</span><h1>This little page wandered off.</h1><p>It may have been removed, or this browser doesn't have access to it.</p><button className="button button-dark" onClick={onHome}>Make a new page</button></main>;
  const template = getTemplate(page.templateId);
  if (page.passcode && !unlocked) return <main className="locked-page"><div className="lock-card"><span className="lock-icon"><Lock/></span><div className="section-kicker">A LITTLE SOMETHING, JUST FOR YOU</div><h1>There's a note<br/><em>waiting inside.</em></h1><p>Someone made this little page just for you. Enter the secret word to open it.</p><form onSubmit={(e) => { e.preventDefault(); if (password === page.passcode) setUnlocked(true); else setError('Not quite. Try the secret word again.'); }}><input autoFocus value={password} onChange={(e) => { setPassword(e.target.value); setError(''); }} placeholder="Your secret word"/><button className="button button-dark">Open my note <ArrowRight size={15}/></button></form>{error && <span className="form-error">{error}</span>}</div></main>;
  return <main className="shared-page">
    <div className="shared-top"><button className="back-link" onClick={onHome}> <Heart size={15}/> little things</button><span>MADE WITH LOVE, JUST FOR YOU</span></div>
    <div className="shared-page-inner"><div className="shared-kicker">✦ A LITTLE PAGE FOR ✦</div><div className="shared-recipient">{page.recipient}</div><CardPreview template={template} draft={page}/><div className="shared-actions"><button className="button button-dark" onClick={() => document.getElementById('full-note')?.scrollIntoView({ behavior: 'smooth' })}>Open your note <ArrowDown size={15}/></button></div>
    <section id="full-note" className="full-note"><div className="section-kicker">A FEW WORDS FROM THE HEART</div><h1>{page.headline}</h1><p>{page.message}</p>{page.photos?.length > 0 && <div className="shared-photo-grid">{page.photos.map((photo, i) => <img src={photo} key={i} alt={'Shared memory ' + (i + 1)}/>)}</div>}<blockquote>{page.reveal}</blockquote><div className="shared-sign">{page.from} ♡</div>{page.date && <div className="shared-date">A date to remember · {new Date(page.date + 'T00:00:00').toLocaleDateString(undefined, { dateStyle: 'long' })}</div>}</section>
    <div className="shared-bottom">A tiny page, with a whole lot of love. <span>♡</span></div></div>
  </main>;
}

function MyPages({ onHome, onEdit }) {
  const [pages, setPages] = useState([]);
  useEffect(() => { getMyPages().then(setPages); }, []);
  const remove = async (id) => { if (!window.confirm('Delete this page from your saved pages?')) return; await deletePage(id); setPages(await getMyPages()); };
  return <main className="my-pages-page section-wrap"><button className="back-link" onClick={onHome}><ArrowLeft size={16}/> Back home</button><div className="section-kicker">YOUR LITTLE CORNER</div><h1>Pages you've <em>made.</em></h1><p className="my-pages-intro">Your saved pages live in this browser. Keep the lovely things close.</p>
    {pages.length === 0 ? <div className="empty-state my-empty"><span>♡</span><h3>No pages made. Yet.</h3><p>Your first little page is only a few clicks away.</p><button className="button button-dark" onClick={onHome}>Explore the designs <ArrowRight size={16}/></button></div> : <div className="my-page-grid">{pages.map((page) => { const template = getTemplate(page.templateId); return <article className="my-page-card" key={page.id}><div className="my-page-art" style={{ background: (page.palette || template.palette).bg, color: (page.palette || template.palette).ink }}><span>{template.emoji}</span><b>{page.headline}</b><small>FOR {page.recipient}</small></div><div className="my-page-meta"><div><b>{template.title}</b><small>Updated {new Date(page.updatedAt).toLocaleDateString()}</small></div><button className="circle-arrow" onClick={() => onEdit(page.templateId)} title="Make another"><ArrowUpRightIcon/></button></div><div className="my-page-buttons"><button className="button button-outline" onClick={() => navigate('/p/' + page.id)}>Open page <ExternalLink size={14}/></button><button className="icon-button danger" onClick={() => remove(page.id)} aria-label="Delete page"><Trash2 size={16}/></button></div></article>; })}</div>}
  </main>;
}
function Footer({ onHome }) {
  return <footer className="site-footer"><div className="footer-top"><button className="brand footer-brand" onClick={onHome}><span className="brand-mark"><Heart size={17} fill="currentColor"/></span><span>little things<span className="brand-period">.</span><small>made with a little love</small></span></button><p>A little corner of the internet<br/>for the people who matter.</p><a href="mailto:hello@example.com">Say hello ↗</a></div><div className="footer-bottom"><span>© {new Date().getFullYear()} Little Things. Made with ♡.</span><span>Not a big thing. Just your thing.</span><span className="footer-links"><a href="#how-it-works">How it works</a><button onClick={() => navigate('/my-pages')}>My pages</button></span></div></footer>;
}

export default App;