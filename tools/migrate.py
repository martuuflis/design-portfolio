"""Migrate a Framer-published site into static HTML with local assets.

Usage: python3 -I migrate.py <src_dir_with_html> <out_dir>
"""
import hashlib, html, os, re, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

SRC, OUT = sys.argv[1], sys.argv[2]
OLD = "https://martagracia.framer.website"
NEW = "https://martuuflis.github.io/design-portfolio"
PAGES = {  # source file -> output file
    "home.html": "index.html",
    "trials.html": "trials.html",
    "mundimoto-website.html": "mundimoto-website.html",
    "positive-ebidta.html": "positive-ebidta.html",
    "why-second-hand-motorbikes.html": "why-second-hand-motorbikes.html",
    "design-for-teachers.html": "design-for-teachers.html",
}
ASSET_RE = re.compile(
    r"https://(?:framerusercontent\.com/(?:images|assets|third-party-assets)|fonts\.gstatic\.com)/[^\"' ),\\<>]+"
)
os.makedirs(os.path.join(OUT, "assets"), exist_ok=True)


def local_name(url):
    real = html.unescape(url)
    base = real.split("?")[0].rsplit("/", 1)[-1]
    stem, _, ext = base.rpartition(".")
    if not stem:
        stem, ext = base, "bin"
    if "?" in real:
        stem += "-" + hashlib.sha1(real.encode()).hexdigest()[:8]
    if "fonts.gstatic.com" in real:
        stem = "font-" + stem
    return f"assets/{stem}.{ext}"


def fetch(url):
    real = html.unescape(url)
    dest = os.path.join(OUT, local_name(url))
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return None
    try:
        req = urllib.request.Request(real, headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(req, timeout=60) as r:
            data = r.read()
        with open(dest, "wb") as f:
            f.write(data)
        return None
    except Exception as e:  # noqa: BLE001
        return f"{real}: {e}"


def remove_element(doc, start_pattern, tag="div"):
    """Remove a balanced <tag ...>...</tag> element that starts at start_pattern."""
    m = re.search(start_pattern, doc)
    if not m:
        return doc
    i, depth = m.start(), 0
    for t in re.finditer(rf"<(/?){tag}\b[^>]*>", doc[i:]):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return doc[:i] + doc[i + t.end():]
    return doc


APPEAR_CSS = """<style id="appear-css">[data-appear]{transition:opacity .7s cubic-bezier(.44,0,.56,1),transform .7s cubic-bezier(.44,0,.56,1)}[data-appear].is-in{opacity:1!important;transform:none!important}</style>
<noscript><style>[data-appear]{opacity:1!important;transform:none!important}</style></noscript>"""
APPEAR_JS = """<script>
(function(){var els=[].slice.call(document.querySelectorAll('[data-appear]'));
if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('is-in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -5% 0px'});
els.forEach(function(e){io.observe(e)});})();
// Ticker (logo strip): duplicate items and scroll them at 10px/s like the Framer Ticker component.
(function(){var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
[].forEach.call(document.querySelectorAll('section[style*="mask-image"]'),function(s){
  s.style.opacity='1';s.style.overflow='hidden';
  var ul=s.querySelector('ul');if(!ul||reduce)return;
  var items=[].slice.call(ul.children),n=items.length;
  for(var k=0;k<2;k++)items.forEach(function(li){var c=li.cloneNode(true);c.setAttribute('aria-hidden','true');ul.appendChild(c)});
  function start(){var gap=parseFloat(getComputedStyle(ul).columnGap)||0,w=0;
    for(var i=0;i<n;i++)w+=ul.children[i].getBoundingClientRect().width+gap;
    if(!w)return;if(ul._anim)ul._anim.cancel();
    ul._anim=ul.animate([{transform:'translateX(0px)'},{transform:'translateX(-'+w+'px)'}],{duration:w*100,iterations:Infinity,easing:'linear'});}
  if(document.readyState==='complete')start();else window.addEventListener('load',start);
  window.addEventListener('resize',start);});})();
// Fixed-image reveal: each image stays pinned to the viewport while its clipped container scrolls past.
(function(){var els=[].slice.call(document.querySelectorAll('[data-fixed-reveal]'));if(!els.length)return;
var tops=[];function measure(){tops=els.map(function(e){var t=e.style.transform;e.style.transform='none';var r=e.getBoundingClientRect();e.style.transform=t;return r.height?r.top+window.scrollY:null});update()}
function update(){var y=window.scrollY;els.forEach(function(e,i){if(tops[i]==null)return;e.style.transform='translateY('+(y-tops[i])+'px)'})}
var ticking=false;window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(function(){ticking=false;update()})}},{passive:true});
window.addEventListener('resize',measure);window.addEventListener('load',measure);measure();})();
</script>"""


def keep_script(attrs, body):
    # Keep only the site's own Google Tag Manager snippet.
    return "googletagmanager.com/gtm.js" in body


def transform(doc):
    # Scripts: drop Framer runtime/analytics/editor scripts, keep GTM.
    doc = re.sub(
        r"<script([^>]*)>(.*?)</script>",
        lambda m: m.group(0) if keep_script(m.group(1), m.group(2)) else "",
        doc,
        flags=re.S,
    )
    doc = re.sub(r'<link rel="modulepreload"[^>]*>', "", doc)
    doc = re.sub(r'<meta name="framer-search-index[^>]*>', "", doc)
    # "Made in Framer" badge.
    doc = remove_element(doc, r'<div id="__framer-badge-container"')
    # Responsive image sizes that Framer's script would have restored.
    doc = re.sub(r'\ssizes="[^"]*"(\s[^>]*?)data-framer-original-sizes="([^"]*)"', r' sizes="\2"\1', doc)
    doc = re.sub(r'data-framer-original-sizes="([^"]*)"', r'sizes="\1"', doc)
    # Appear animations: mark elements Framer hides until its JS animates them in.
    doc = re.sub(
        r'(<[a-z]+\b[^>]*?)(\sstyle="[^"]*will-change:transform;opacity:0(?:\.001)?;transform:[^"]*")',
        r"\1 data-appear\2",
        doc,
    )
    # Fixed-image reveal scroll effect: Framer hides these until its JS positions them.
    doc = doc.replace(
        'style="will-change:transform;visibility:hidden;opacity:1;transform:none"',
        'data-fixed-reveal style="will-change:transform;opacity:1;transform:none"',
    )
    # URLs: old site -> relative / new canonical.
    doc = doc.replace(f'rel="canonical" href="{OLD}/"', f'rel="canonical" href="{NEW}/"')
    doc = doc.replace(f'content="{OLD}/"', f'content="{NEW}/"')
    doc = re.sub(re.escape(OLD) + r"/?", "./", doc)
    # Broken email link in the Framer site -> mailto.
    doc = doc.replace('href="https://martagraib@gmail.com" target="_blank" rel="noopener"', 'href="mailto:martagraib@gmail.com"')
    doc = doc.replace('href="https://martagraib@gmail.com"', 'href="mailto:martagraib@gmail.com"')
    # Assets -> local (og/twitter images must stay absolute).
    def repl(m):
        return local_name(m.group(0))
    doc = re.sub(r'(<meta [^>]*content=")(' + ASSET_RE.pattern + ')', lambda m: m.group(1) + NEW + "/" + local_name(m.group(2)), doc)
    doc = ASSET_RE.sub(repl, doc)
    doc = doc.replace('<link href="https://fonts.gstatic.com" rel="preconnect" crossorigin>', "")
    doc = doc.replace("</head>", APPEAR_CSS + "\n</head>", 1)
    doc = doc.replace("</body>", APPEAR_JS + "\n</body>", 1)
    # Footer reveal animation (hand-written, lives in assets/).
    doc = doc.replace("</head>", '<link rel="stylesheet" href="assets/footer.css">\n</head>', 1)
    doc = doc.replace("</body>", '<script src="assets/footer.js" defer></script>\n</body>', 1)
    # Sticky step images in "My design methodology" (home page only).
    if 'id="process"' in doc:
        doc = doc.replace("</head>", '<link rel="stylesheet" href="assets/process.css">\n</head>', 1)
        doc = doc.replace("</body>", '<script src="assets/process.js" defer></script>\n</body>', 1)
        # "My design stack" heading: same h2 preset as "What my teammates say about me".
        doc = re.sub(
            r'<p style="--font-selector:R0Y7RE0gTW9uby01MDA=;[^"]*" class="framer-text">My design stack</p>',
            '<h2 class="framer-text framer-styles-preset-ettx7" data-styles-preset="WGf0PE3EJ" style="--framer-text-alignment:center">My design stack</h2>',
            doc,
        )
        # Testimonials copy edits.
        doc = doc.replace("Worked together at Tekman &amp; Mundimoto", "Worked together at Tekman")
        for full, short in {"Jordi Pellat Massó": "Jordi Pellat", "Joan Vilà Cunyat": "Joan Vilà",
                            "Manuel Gijón Agudo": "Manuel Gijón", "Miguel Herrranz Castro": "Miguel Herranz",
                            "Miguel March Piris": "Miguel March"}.items():
            doc = doc.replace(">" + full + "<", ">" + short + "<")  # first surname only
        # "My design stack": parallax logo grid instead of the ticker.
        doc = doc.replace("</head>", '<link rel="stylesheet" href="assets/stack.css">\n</head>', 1)
        doc = doc.replace("</head>", '<link rel="stylesheet" href="assets/testimonials.css">\n</head>', 1)
        doc = doc.replace("</body>", '<script src="assets/testimonials.js" defer></script>\n</body>', 1)
        # Hero load intro.
        doc = doc.replace("</head>", '<link rel="stylesheet" href="assets/intro.css">\n</head>', 1)
        doc = doc.replace("</body>", '<script src="assets/intro.js" defer></script>\n</body>', 1)
        # Project cards: per-card entrance + hover.
        doc = doc.replace("</head>", '<link rel="stylesheet" href="assets/projects.css">\n</head>', 1)
        doc = doc.replace("</body>", '<script src="assets/projects.js" defer></script>\n</body>', 1)
        doc = doc.replace("</body>", '<script src="assets/stack.js" defer></script>\n</body>', 1)
    return versioned(doc)


def versioned(doc):
    """Add ?v=<content hash> to the hand-written assets, so browsers fetch the new
    file after a deploy instead of a cached old one."""
    def add(m):
        path = os.path.join(OUT, m.group(1))
        if not os.path.exists(path):
            return m.group(0)
        v = hashlib.sha1(open(path, "rb").read()).hexdigest()[:8]
        return m.group(1) + "?v=" + v + '"'
    return re.sub(r'(assets/(?:footer|process|stack|testimonials|intro|projects)\.(?:css|js))(?:\?v=\w+)?"', add, doc)


urls = set()
docs = {}
for src in PAGES:
    d = open(os.path.join(SRC, src), encoding="utf-8").read()
    docs[src] = d
    urls.update(ASSET_RE.findall(d))
print(f"{len(urls)} asset URLs")
with ThreadPoolExecutor(16) as ex:
    errors = [e for e in ex.map(fetch, sorted(urls)) if e]
for e in errors:
    print("FAILED", e)
for src, out in PAGES.items():
    with open(os.path.join(OUT, out), "w", encoding="utf-8") as f:
        f.write(transform(docs[src]))
    print("wrote", out)
