"""Builds design/brand/brand-guide.html (Klax! brand guidelines, edition 02)."""
import json, os, sys

ROOT = sys.argv[1]
SCR = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(ROOT, 'design/brand')

light = open(f'{B}/klax-logo-for-light-backgrounds.svg').read()
dark = open(f'{B}/klax-logo-for-dark-backgrounds.svg').read()
ICONS = json.load(open(f'{B}/icons.json'))
FONT = f'file://{ROOT}/src/assets/fonts/HeyJune.ttf'
PHOTO = f'file://{ROOT}/src/assets/img/login-hero.jpg'
APP = f'file://{B}/img/app-dashboard.png'

TOTAL = 11
_uid = [0]


def uid():
    _uid[0] += 1
    return _uid[0]


def logo(svg, w, fill=None, tag=None):
    h = round(w * 32.4505 / 70.0923, 1)
    s = svg.replace('width="280" height="129.6"', f'width="{w}" height="{h}"').replace('role="img" aria-labelledby="t"', 'aria-hidden="true"')
    s = s.replace('<title id="t">KLAX! Business AI. Simplified.</title>', '')
    if fill:  # recolour the wordmark
        s = s.replace('<g fill="#000000">', f'<g fill="{fill}">', 1)
    if tag:
        parts = s.rsplit('<g fill="', 1)
        s = parts[0] + '<g fill="' + tag + parts[1][parts[1].index('"'):]
    return s


def wordmark(w, fill='#000000'):
    """The KLAX! letters without the tagline (crop the viewBox to the wordmark)."""
    s = logo(light, w, fill=fill)
    h = round(w * 22.6 / 70.0923, 1)
    s = s.replace(f'height="{round(w * 32.4505 / 70.0923, 1)}" viewBox="0 0 70.0923 32.4505"', f'height="{h}" viewBox="0 -0.1 70.0923 22.6"')
    return s


def buddy(size, mood='normal', solid=False):
    """Buddy from the supplied artwork: yellow core to 66%, soft fade to #F7F7F7 at 80%."""
    i = uid()
    fill = '#F9FF2E' if solid else f'url(#bg{i})'
    defs = '' if solid else (f'<defs><radialGradient id="bg{i}" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" '
                             f'gradientTransform="translate(187.063 187.063) rotate(90) scale(187.063)">'
                             f'<stop offset="0.66" stop-color="#F9FF2E"/><stop offset="1" stop-color="#F7F7F7" stop-opacity="0.8"/></radialGradient></defs>')
    eyeL = '<ellipse cx="125.652" cy="187.063" rx="27.3981" ry="37.7905" fill="#000"/>'
    eyeR = '<ellipse cx="235.246" cy="187.063" rx="27.3981" ry="37.7905" fill="#000"/>'
    chev = 'fill="none" stroke="#000" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"'
    gt = f'<polyline points="104,160 150,187 104,214" {chev}/>'
    lt = f'<polyline points="257,160 211,187 257,214" {chev}/>'
    eyes = {'normal': eyeL + eyeR, 'wink': gt + eyeR, 'fun': gt + lt}[mood]
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 375 375" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
            f'<circle cx="187.063" cy="187.063" r="187.063" fill="{fill}"/>{eyes}{defs}</svg>')


def icon(name, size=28, stroke=1.6):
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="{stroke}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICONS[name]}</svg>')


def head(n, name, dark_page=False):
    return f'<header class="ph"><span><b>{n:02d}</b> / {TOTAL}</span><span>{name}</span></header>'


def foot(page):
    return f'<footer class="pf"><span>Klax! · Brand guidelines · Edition 02</span><span>{page}</span></footer>'


OK = '<span class="ok">✓</span>'
NO = '<span class="no">✕</span>'
pages = []
P = lambda html: pages.append(html)

# ---------------------------------------------------------------- cover
P(f'''<section class="page cover">
  <div class="cover-top"><span>KLAX! / BRAND GUIDELINES</span><span>EDITION 02 · NOVEMBER 2026</span></div>
  <div>
    <p class="eyebrow y">— The brand book —</p>
    <div style="margin:8mm 0 12mm">{logo(dark, 540)}</div>
    <div class="cover-row">{buddy(150, solid=True)}<div><p class="cover-tag">Brand<br>guidelines</p>
      <p class="eyebrow" style="color:#B5B5B5;margin-top:3mm">A field guide to our name, logo, colour, type, mascot &amp; voice</p></div></div>
  </div>
  <div class="cover-top"><span>KLAX! · VERSION 2.0</span><span>FOR TEAM &amp; PARTNERS</span></div>
</section>''')

# ---------------------------------------------------------------- contents
toc = ['Positioning &amp; promise', 'Name &amp; naming story', 'Logo', 'Colour', 'Typography', 'Meet Buddy',
       'Voice &amp; speech bubbles', 'Product principles', 'Imagery', 'Iconography', 'Brand applied']
rows = ''.join(f'<li><span class="num">{i + 1:02d}</span>{t}</li>' for i, t in enumerate(toc))
P(f'''<section class="page">
  <header class="ph"><span><b>00</b> / {TOTAL}</span><span>CONTENTS</span></header>
  <div class="split">
    <div>
      <h1 class="big">A book about a yellow buddy that makes work easier.</h1>
      <p class="lead">Klax! is a smart, no-nonsense helper for AI-powered business solutions. This guide is the source of truth for how the brand looks, sounds and behaves, across product, web, sales decks and merchandise.</p>
      <p>Read it once, then keep it close. When something here disagrees with a deck, a banner or a freshly shipped landing page, this book wins.</p>
      <div class="note"><b>New in edition 02</b><br>Official name spelling “Klax!” · accessible text greys · Buddy as the favicon · a two-family type system · product screens as the reference application.</div>
    </div>
    <ol class="toc">{rows}<li><span class="num">—</span>Quick reference</li></ol>
  </div>
  {foot(2)}
</section>''')

# ---------------------------------------------------------------- 01 positioning
P(f'''<section class="page">
  {head(1, 'POSITIONING &amp; PROMISE')}
  <div class="split">
    <div>
      <span class="chip-y">The one-liner</span>
      <div style="margin:5mm 0 3mm">{wordmark(230)}</div>
      <p class="h-sub">Business AI. Simplified.</p>
      <hr>
      <p class="eyebrow">Primary market</p>
      <p>Deutschsprachiger Mittelstand: kleine und mittlere Unternehmen, die KI ohne Programmierkenntnisse nutzen wollen.</p>
      <p class="cap">German-speaking small and mid-sized businesses that want to use AI without writing code.</p>
    </div>
    <div>
      <p class="lead"><b>Klax!</b> ist dein smarter, unkomplizierter Helfer für KI-gestützte Business-Lösungen. Plug-and-Play-Funktionen sind sofort verfügbar, intuitiv bedienbar und passen sich deinen Bedürfnissen an.</p>
      <p>Mit Klax! wird Automatisierung einfach: Routinearbeit erledigt sich von selbst, smarte Vorschläge bringen Effizienz und Freude in deinen Arbeitsalltag. Klax! macht Business AI für jeden zugänglich und sorgt dafür, dass Unternehmen leichter und schneller wachsen.</p>
      <p>Mit Klax! hast du einen cleveren KI-Buddy, der Automatisierung spielend leicht macht. Intuitiv, unterstützend und sofort einsatzbereit.</p>
    </div>
  </div>
  <div class="cards3" style="margin-top:12mm">
    <div class="card"><p class="eyebrow">We are</p><p class="h-card">A buddy, not a tool.</p><p class="cap">Helpful and present, never another dashboard to learn.</p></div>
    <div class="card"><p class="eyebrow">We feel</p><p class="h-card">Sunny, sharp, supportive.</p><p class="cap">Warm in tone, precise in what we do.</p></div>
    <div class="card"><p class="eyebrow">We promise</p><p class="h-card">AI without the asterisks.</p><p class="cap">No fine print, no setup projects, no jargon.</p></div>
  </div>
  {foot(3)}
</section>''')

# ---------------------------------------------------------------- 02 name
cands = [('zimple', 'Business AI. Zimplified.'), ('snap', 'Business AI. Schnell und einfach.'), ('drop', 'Business AI. Just a drop away.'),
         ('clap', 'Business AI. The easy way.')]
cand_html = ''.join(f'<div class="cand"><p class="eyebrow">Candidate</p><p class="cand-n">{n}</p><p class="cap">{t}</p></div>' for n, t in cands)
P(f'''<section class="page">
  {head(2, 'NAME &amp; NAMING STORY')}
  <p class="eyebrow">How we write it</p>
  <h2 class="title">Klax!</h2>
  <p class="lead" style="max-width:150mm">In all copy, headlines and visuals the company and product name is <b>Klax!</b>, always with the exclamation mark. Older spellings on the website are being cleaned up.</p>
  <div class="name"><span class="pill ok-pill">Klax!</span><span class="pill no-pill">Klax AI</span><span class="pill no-pill">Klax</span><span class="pill no-pill">KLAX AI</span><span class="pill no-pill">Klax.ai</span><span class="pill no-pill">KlaxAI</span></div>
  <p class="cap">The logo artwork is drawn in capitals (KLAX!). In text, always write <b>Klax!</b>, also at the start of a sentence.</p>

  <p class="eyebrow" style="margin-top:12mm">Naming story</p>
  <h3>Six candidates. One stuck the landing.</h3>
  <p style="max-width:160mm">Before Klax!, short single-syllable names competed for the role. They are kept here so future product names from the same team stay tonally consistent.</p>
  <div class="cands"><div class="cand sel"><p class="eyebrow"><span class="star">★ Selected</span></p><p class="cand-n">klax</p><p class="cap">Business AI. Einfach und klar.</p></div>{cand_html}</div>
  <div class="why">
    <div>{buddy(96, 'fun', solid=True)}</div>
    <div><p class="eyebrow y">Why Klax! won</p><p class="why-t">“KLAX!”</p>
    <p>In German, <i>“das ist ein Klacks”</i> means <i>“that’s a piece of cake”</i>. The name carries the whole promise in one syllable. The exclamation mark makes it audible: short, punchy and friendly, like a sound effect. That is how AI should feel when it just works.</p></div>
  </div>
  {foot(4)}
</section>''')

# ---------------------------------------------------------------- 03 logo (1)
P(f'''<section class="page">
  {head(3, 'LOGO')}
  <div class="split">
    <div><p class="eyebrow">The wordmark</p><h2 class="title">Hand-painted &amp; loud on purpose.</h2></div>
    <div><p>The KLAX! wordmark is drawn in <b>HEY JUNE</b>, a chunky brush-marker face. Its rounded brush ends make the logo feel human in a category full of geometric tech logotypes. <b>Always keep the exclamation mark.</b></p>
    <p>The primary lockup pairs the wordmark with the tagline “Business AI. Simplified.” Use the files supplied; never rebuild the logo.</p></div>
  </div>
  <div class="tile big-tile">{logo(light, 300)}</div>
  <p class="cap-u">Primary lockup · wordmark + tagline</p>
  <h3>Colour variants</h3>
  <div class="grid3">
    <div><div class="tile">{logo(light, 150)}</div><p class="cap-u">Black on white · default</p><p class="cap">klax-logo-for-light-backgrounds.svg</p></div>
    <div><div class="tile dark">{logo(dark, 150)}</div><p class="cap-u">Yellow on black · night</p><p class="cap">klax-logo-for-dark-backgrounds.svg</p></div>
    <div><div class="tile yel">{logo(light, 150)}</div><p class="cap-u">Black on yellow · brand moments</p><p class="cap">Covers, social avatars, merch only</p></div>
  </div>
  {foot(5)}
</section>''')

# ---------------------------------------------------------------- 03 logo (2)
P(f'''<section class="page">
  {head(3, 'LOGO')}
  <div class="grid2">
    <div><h3 style="margin-top:0">Clear space</h3>
      <div class="tile" style="height:50mm"><div class="cs">{logo(light, 150)}<i class="x a">x</i><i class="x b">x</i><i class="x c">x</i><i class="x d">x</i></div></div>
      <p class="cap">Keep a margin equal to the height of the K stem (x) on all four sides. Never let copy, edges or photo subjects into that zone.</p></div>
    <div><h3 style="margin-top:0">Minimum sizes</h3>
      <div class="tile" style="height:50mm;flex-direction:column;gap:3mm;align-items:flex-start;padding:0 8mm">
        <div class="ms">{logo(light, 110)}<span class="cap-u">Print · 24 mm wide</span></div>
        <div class="ms">{logo(light, 72)}<span class="cap-u">Screen · 64 px wide</span></div>
        <div class="ms">{buddy(32)}<span class="cap-u">Favicon · 32 px square</span></div>
      </div>
      <p class="cap">Below these sizes the brush ends break up. Use Buddy alone instead.</p></div>
  </div>
  <h3>App icon &amp; favicon</h3>
  <div class="grid2">
    <div class="tile" style="height:34mm;gap:8mm">{buddy(80)}{buddy(48)}{buddy(32)}{buddy(16)}</div>
    <div class="tile dark" style="height:34mm;gap:8mm">{buddy(80, solid=True)}{buddy(48, solid=True)}{buddy(32, solid=True)}</div>
  </div>
  <p class="cap">Buddy’s face is the icon: browser tab, app icon and social avatar. File: klax-favicon.svg. On black, Buddy becomes a solid disc with no halo.</p>
  <h3>Do &amp; don’t</h3>
  <div class="grid4">
    <div><div class="tile sm">{wordmark(110)}</div><p class="lbl">{OK} Black on white</p></div>
    <div><div class="tile sm dark">{wordmark(110, '#F9FF2E')}</div><p class="lbl">{OK} Yellow on black</p></div>
    <div><div class="tile sm grad">{wordmark(110, '#FFFFFF')}</div><p class="lbl">{NO} No other colours or gradients</p></div>
    <div><div class="tile sm"><span style="font:700 26pt Poppins">KLAX!</span></div><p class="lbl">{NO} Never reset it in another font</p></div>
    <div><div class="tile sm"><span style="display:inline-block;transform:scaleX(1.45)">{wordmark(80)}</span></div><p class="lbl">{NO} No stretching or squashing</p></div>
    <div><div class="tile sm"><span style="display:inline-block;transform:rotate(-12deg)">{wordmark(100)}</span></div><p class="lbl">{NO} No rotating</p></div>
    <div><div class="tile sm"><span style="filter:drop-shadow(3px 4px 0 #6D6D6D)">{wordmark(100)}</span></div><p class="lbl">{NO} No shadows or effects</p></div>
    <div><div class="tile sm">{wordmark(110, '#F9FF2E')}</div><p class="lbl">{NO} No yellow logo on light</p></div>
  </div>
  {foot(6)}
</section>''')

# ---------------------------------------------------------------- 04 colour (1)
sec = [('Snow', '#F6F6F6', 'Panels, sunk surfaces'), ('Line', '#E7E7E7', 'Borders, dividers'), ('Line strong', '#D1D1D1', 'Input borders'),
       ('Secondary', '#6D6D6D', 'Captions · 5.2:1'), ('Body', '#3D3D3D', 'Long body text · 10.9:1'), ('Yellow tint', '#FCFEE8', 'Soft highlight panels')]
sec_html = ''.join(f'<div class="ss"><div class="ss-chip" style="background:{h}"></div><b>{n}</b><span>{h} · {r}</span></div>' for n, h, r in sec)
P(f'''<section class="page">
  {head(4, 'COLOUR')}
  <div class="split">
    <div><p class="eyebrow">Palette</p><h2 class="title">One loud yellow. One quiet black.</h2></div>
    <div><p>The palette is intentionally tiny. A single signature yellow does the talking; everything else gets out of the way. Neutrals exist to keep the yellow loud.</p></div>
  </div>
  <div class="grid3 prim">
    <div class="pc" style="background:#F9FF2E"><p class="eyebrow">Primary · Buddy yellow</p><p class="pc-hex">#F9FF2E</p><p class="pc-rgb">RGB 249 · 255 · 46</p></div>
    <div class="pc" style="background:#000;color:#fff"><p class="eyebrow" style="color:#fff">Ink · Klax black</p><p class="pc-hex" style="color:#F9FF2E">#000000</p><p class="pc-rgb" style="color:#B5B5B5">RGB 0 · 0 · 0</p></div>
    <div class="pc" style="background:#fff;border:1px solid #E7E7E7"><p class="eyebrow">Paper · white</p><p class="pc-hex">#FFFFFF</p><p class="pc-rgb">RGB 255 · 255 · 255 · page #FDFDFC</p></div>
  </div>
  <div class="grid3" style="margin-top:2mm">
    <p class="cap">The accent. Buddy, CTAs, key words and graphic accents. Text on it is always black (19.1:1).</p>
    <p class="cap">All headlines, body type and Buddy’s eyes. The dark background. Never substitute an off-black.</p>
    <p class="cap">The default page. Use generously: yellow only sings on a quiet ground.</p>
  </div>
  <p class="eyebrow" style="margin-top:9mm">Secondary &amp; supporting</p>
  <div class="sss">{sec_html}</div>
  <p class="cap" style="margin-top:4mm">Updated in edition 02: text greys now meet WCAG AA. <b>#6D6D6D is the lightest grey allowed for text</b>; lighter greys are for lines and surfaces only.</p>
  {foot(7)}
</section>''')

# ---------------------------------------------------------------- 04 colour (2)
P(f'''<section class="page">
  {head(4, 'COLOUR')}
  <p class="eyebrow">Using the yellow</p>
  <h2 class="title">A highlighter, not a paint bucket.</h2>
  <p style="max-width:165mm">Use Buddy yellow for CTAs, key words and graphic accents. Don’t use it for large layout areas or for text on light backgrounds: yellow on white is about 1.1:1 and fails contrast requirements. Full yellow fields are reserved for brand moments such as covers, stickers and social avatars.</p>
  <div class="grid4" style="margin-top:6mm">
    <div><div class="tile sm"><span class="cta">Get started</span></div><p class="lbl">{OK} CTA: yellow with black text</p></div>
    <div><div class="tile sm"><span>Let agents do <mark>the work</mark></span></div><p class="lbl">{OK} Key word highlight</p></div>
    <div><div class="tile sm"><span style="color:#F9FF2E;font-weight:500">Read the guide</span></div><p class="lbl">{NO} Yellow text on light</p></div>
    <div><div class="tile sm" style="background:#F9FF2E;border-color:#F9FF2E"><span style="font-size:8pt">Long paragraph of body text on a yellow page…</span></div><p class="lbl">{NO} Yellow behind body text</p></div>
  </div>
  <h3>Contrast</h3>
  <table class="tbl">
    <tr><th>Pairing</th><th>Ratio</th><th>Use</th></tr>
    <tr><td><span class="sw-dot" style="background:#000"></span> Black on white</td><td>21:1</td><td>{OK} Everything</td></tr>
    <tr><td><span class="sw-dot" style="background:#F9FF2E"></span> Black on yellow</td><td>19.1:1</td><td>{OK} Buttons, highlights, brand moments</td></tr>
    <tr><td><span class="sw-dot" style="background:#000"></span> Yellow on black</td><td>19.1:1</td><td>{OK} Dark sections, night logo</td></tr>
    <tr><td><span class="sw-dot" style="background:#3D3D3D"></span> Body grey on white</td><td>10.9:1</td><td>{OK} Long text</td></tr>
    <tr><td><span class="sw-dot" style="background:#6D6D6D"></span> Secondary grey on white</td><td>5.2:1</td><td>{OK} Captions, metadata</td></tr>
    <tr><td><span class="sw-dot" style="background:#F9FF2E;border:1px solid #E7E7E7"></span> Yellow on white</td><td>1.1:1</td><td>{NO} Never for text or thin lines</td></tr>
  </table>
  <h3>Approved pairings</h3>
  <div class="grid4">
    <div class="tile sm yel">{wordmark(100)}</div>
    <div class="tile sm">{wordmark(100)}</div>
    <div class="tile sm dark">{wordmark(100, '#F9FF2E')}</div>
    <div class="tile sm" style="background:#F6F6F6">{wordmark(100)}</div>
  </div>
  {foot(8)}
</section>''')

# ---------------------------------------------------------------- 05 type (1)
P(f'''<section class="page">
  {head(5, 'TYPOGRAPHY')}
  <div class="split">
    <div><p class="eyebrow">Type system</p><h2 class="title">Two families. Clear hierarchy.</h2></div>
    <div><p><b>HEY JUNE</b> carries the personality: the wordmark and the largest display moments only. <b>Poppins</b> is the everyday workhorse for everything else, from headlines to buttons and fine print.</p>
    <p class="cap">Changed in edition 02: Helvetica Neue is retired. Poppins now also covers UI labels and dense data, matching the product.</p></div>
  </div>
  <div class="spec-dark">
    <div class="sd-top"><div><p class="eyebrow y">Display · 01</p><p class="sd-name">HEY JUNE</p><p class="sd-sub">Brush display · one weight · use sparingly</p></div>
    <p class="sd-sub" style="text-align:right;max-width:70mm">Display moments only. Never for body, UI, or anything below about 40 px. Licensed typeface: ask the Klax! team for access.</p></div>
    <p class="display sd-big">KLAX! Buddy Yellow.</p>
    <div class="sd-row"><div><p class="display" style="font-size:40pt;line-height:1">Aa</p><p class="sd-sub">Capitals only</p></div>
    <p class="display" style="font-size:15pt;line-height:1.35">ABCDEFGHIJKLM<br>NOPQRSTUVWXYZ<br>0123456789 ?!&amp;@%</p></div>
  </div>
  <div class="spec-light">
    <div class="sd-top"><div><p class="eyebrow">Body &amp; headlines · 02</p><p class="sd-name" style="font-family:Poppins;font-weight:600">Poppins</p><p class="sd-sub" style="color:#6D6D6D">Geometric sans · Regular, Medium, SemiBold · free on Google Fonts</p></div>
    <p class="cap" style="text-align:right">fonts.google.com/specimen/Poppins</p></div>
    <p style="font:600 26pt/1.15 Poppins;color:#000;margin:5mm 0">Hallo, ich bin Buddy. Ich mache deinen Arbeitsalltag einfacher.</p>
    <div class="weights"><div><span style="font-weight:400">Aa</span><p class="cap-u">Regular · 400</p><p class="cap">Body text</p></div><div><span style="font-weight:500">Aa</span><p class="cap-u">Medium · 500</p><p class="cap">Labels, buttons, emphasis</p></div><div><span style="font-weight:600">Aa</span><p class="cap-u">SemiBold · 600</p><p class="cap">Headlines</p></div></div>
  </div>
  {foot(9)}
</section>''')

# ---------------------------------------------------------------- 05 type (2)
P(f'''<section class="page">
  {head(5, 'TYPOGRAPHY')}
  <p class="eyebrow">Type scale</p>
  <h2 class="title">Sizes that stay in their lane.</h2>
  <table class="tbl scale">
    <tr><th>Token</th><th>Family</th><th>Sample</th><th>Size / line</th><th>Weight</th></tr>
    <tr><td><b>Display</b></td><td>HEY JUNE</td><td><span class="display" style="font-size:40pt;line-height:1">KLAX!</span></td><td>40–105 / 100%</td><td>Regular</td></tr>
    <tr><td><b>H1</b></td><td>Poppins</td><td><span style="font:600 22pt/1.1 Poppins;color:#000">Ihr Unternehmen auf dem nächsten Level</span></td><td>40 / 110%</td><td>600</td></tr>
    <tr><td><b>H2</b></td><td>Poppins</td><td><span style="font:600 16pt/1.2 Poppins;color:#000">Produktentwicklungsprinzipien</span></td><td>28 / 120%</td><td>600</td></tr>
    <tr><td><b>Body</b></td><td>Poppins</td><td><span style="font:400 12pt/1.6 Poppins;color:#3D3D3D">Klax! macht Business AI für jeden zugänglich.</span></td><td>16 / 160%</td><td>400</td></tr>
    <tr><td><b>Bubble</b></td><td>Poppins</td><td><span style="font:600 11pt/1.3 Poppins;color:#000">Soll ich das übernehmen?</span></td><td>16–20 / 130%</td><td>600</td></tr>
    <tr><td><b>Label</b></td><td>Poppins</td><td><span style="font:500 10.5pt/1.2 Poppins;color:#000">Log in · Sign up · Features</span></td><td>14 / 120%</td><td>500</td></tr>
    <tr><td><b>Caption</b></td><td>Poppins</td><td><span style="font:400 9pt/1.5 Poppins;color:#6D6D6D">Updated 5 minutes ago · Scout</span></td><td>12 / 150%</td><td>400</td></tr>
  </table>
  <div class="grid2" style="margin-top:8mm">
    <div class="card"><p class="h-card">Rules</p><ul>
      <li>HEY JUNE never below 40 px, never for sentences longer than a headline.</li>
      <li>One HEY JUNE moment per page or screen.</li>
      <li>Body text left-aligned, 60–75 characters per line.</li>
      <li>No letter-spacing on Poppins body; small caps labels may track +8%.</li></ul></div>
    <div class="card"><p class="h-card">Fallbacks</p><ul>
      <li>No HEY JUNE licence? Use the logo artwork for the wordmark and Poppins SemiBold for headlines.</li>
      <li>Poppins unavailable (e.g. Office): Arial or Helvetica, same weights.</li>
      <li>Never fake HEY JUNE with another brush or comic font.</li></ul></div>
  </div>
  {foot(10)}
</section>''')

# ---------------------------------------------------------------- 06 buddy (1)
P(f'''<section class="page">
  {head(6, 'MEET BUDDY')}
  <div class="hero-y">
    <div>{buddy(210, 'wink')}</div>
    <div><p class="eyebrow">The mascot</p><p class="display" style="font-size:48pt;line-height:1;color:#000">Buddy.</p>
    <p style="color:#000">Buddy ist das leuchtend-gelbe Maskottchen von Klax!, dein sympathischer Begleiter für alles rund um Business AI. Buddy steht für clevere Unterstützung, jede Menge Energie und unkomplizierte Hilfe im Arbeitsalltag.</p>
    <p style="color:#3D3D3D">In the product, Buddy is the superagent: it welcomes users, runs onboarding and hands work to the other agents.</p></div>
  </div>
  <div class="split" style="margin-top:10mm">
    <div><p class="eyebrow">Expressions</p><h2 class="title">Three faces. That’s the whole set.</h2></div>
    <div><p><b>Normal</b> is the default, for anywhere Buddy is simply present. <b>Wink</b> appears when Buddy is doing something clever or sharing a tip. <b>Fun</b> is the celebration face, saved for wins, success states and onboarding finales.</p></div>
  </div>
  <div class="grid3">
    <div class="face">{buddy(120)}<p class="face-n">“normal”</p><p class="cap-u">Idle · default · ambient</p></div>
    <div class="face">{buddy(120, 'wink')}<p class="face-n">“wink”</p><p class="cap-u">Clever · thinking · tip</p></div>
    <div class="face">{buddy(120, 'fun')}<p class="face-n">“fun”</p><p class="cap-u">Win · celebration · success</p></div>
  </div>
  {foot(11)}
</section>''')

# ---------------------------------------------------------------- 06 buddy (2)
P(f'''<section class="page">
  {head(6, 'MEET BUDDY')}
  <p class="eyebrow">Buddy on backgrounds</p>
  <div class="grid4" style="margin-top:3mm">
    <div><div class="tile bb">{buddy(110)}</div><p class="lbl"><b>On white</b><br>Soft halo · default</p></div>
    <div><div class="tile bb yel">{buddy(110)}</div><p class="lbl"><b>On yellow</b><br>Halo reads as a ring</p></div>
    <div><div class="tile bb dark">{buddy(110, solid=True)}</div><p class="lbl"><b>On black</b><br>Solid disc · no halo</p></div>
    <div><div class="tile bb photo" style="background-image:url('{PHOTO}');background-position:center 15%;justify-content:flex-end;align-items:flex-end;padding:3mm">{buddy(70)}</div><p class="lbl"><b>On photo</b><br>Floats on top of the subject</p></div>
  </div>
  <div class="anat">
    <div class="anat-fig">{buddy(200)}<div class="ring"></div><div class="axis-h"></div><div class="axis-v"></div>
      <span class="al" style="top:6mm">← Halo · fade to #F7F7F7</span><span class="al" style="top:24mm">← Core · solid to 66%</span><span class="al" style="top:42mm">← Eyes · 14.6 × 20.2% of Ø</span></div>
    <div><p class="eyebrow">Anatomy</p><p class="h-card" style="font-size:15pt">Built from one circle &amp; two dots.</p>
    <p>Buddy is a radial gradient: yellow <b>#F9FF2E</b> from the centre to 66% of the radius, then a soft fade to <b>#F7F7F7</b> at 80% opacity at the edge. The eyes are black ellipses centred vertically, at 33.5% and 62.7% from the left.</p>
    <p>For wink and fun, swap an eye for a rounded chevron (› or ‹) of the same height.</p>
    <p><b>Don’t</b> skew, rotate, recolour, outline or add facial features. Buddy is round, yellow and has two eyes. That’s it.</p></div>
  </div>
  <div class="grid2" style="margin-top:7mm">
    <div class="card"><p class="h-card">In the product</p><ul><li>Inline SVG, so the eyes can blink and look around.</li><li>Moves between fixed anchors; never covers what the user is typing.</li><li>Only Buddy, the primary action and a running agent may use the yellow.</li></ul></div>
    <div class="card"><p class="h-card">Sizes</p><ul><li>Product: 28, 56, 96, 132 px.</li><li>On photos: at least 72 px, clear space 0.5 × diameter.</li><li>Favicon: 32 px square, 16 px minimum.</li></ul></div>
  </div>
  {foot(12)}
</section>''')

# ---------------------------------------------------------------- 07 voice
P(f'''<section class="page">
  {head(7, 'VOICE &amp; SPEECH BUBBLES')}
  <div class="split">
    <div><p class="eyebrow">How Buddy talks</p><h2 class="title">Helpful, plain, one sentence.</h2></div>
    <div><p>Buddy speaks in short, friendly lines: usually one sentence, never more than two. German and English both work; in German we use <i>du</i>, never <i>Sie</i>. No exclamation spam, no emoji, no AI-speak. Buddy is a colleague who knows their job.</p></div>
  </div>
  <div class="grid2">
    <div><h3 style="margin-top:0">The speech bubble</h3>
      <div class="tile" style="height:56mm;justify-content:flex-start;padding-left:10mm;gap:5mm">{buddy(96, 'wink')}<span class="bubble">Hi, ich bin Buddy! Ich mache deinen Arbeitsalltag einfacher.</span></div>
      <ul class="small"><li>Container: white pill, radius 33 px, shadow 0 4 4 rgba(0,0,0,.25).</li><li>Padding: 20–24 px vertical, 26–32 px horizontal.</li><li>Type: Poppins SemiBold 16–20 px, black.</li><li>The bubble sits beside Buddy, level with the eyes.</li></ul></div>
    <div><h3 style="margin-top:0">Tone of voice</h3>
      <div class="tone">
        <p>{OK} <b>“Soll ich das übernehmen?”</b><span>Offers help, doesn’t insist.</span></p>
        <p>{OK} <b>“Klar, in zwei Klicks erledigt.”</b><span>Confident, specific, light.</span></p>
        <p>{OK} <b>“Wow, surprisingly easy.”</b><span>A reaction, never marketing.</span></p>
        <p>{NO} <b>“Leveraging cutting-edge AI…”</b><span>No buzzwords. Ever.</span></p>
        <p>{NO} <b>“Let’s GOOO!!!” with rockets</b><span>Buddy doesn’t yell. Or use emoji.</span></p>
        <p>{NO} <b>“Sehr geehrte Damen und Herren…”</b><span>We use du, never Sie.</span></p>
      </div></div>
  </div>
  <h3>In context</h3>
  <div class="grid3">
    <div class="ctx yel">{buddy(64)}<span class="bubble">Soll ich das automatisieren?</span></div>
    <div class="ctx">{buddy(64, 'wink')}<span class="bubble" style="background:#F6F6F6">Tipp: drei Schritte gespart.</span></div>
    <div class="ctx dark">{buddy(64, 'fun', solid=True)}<span class="bubble" style="background:#F9FF2E">Geschafft, der Workflow läuft.</span></div>
  </div>
  {foot(13)}
</section>''')

# ---------------------------------------------------------------- 08 principles
prin = [('Simplicity first.', 'Intuitive Funktionen, keine technischen Vorkenntnisse nötig.', 'If a new user has to read a tooltip, the feature isn’t done.'),
        ('Plug-and-Play.', 'Sofort einsatzbereit, reibungslos nutzbar.', 'Setup is measured in minutes, not days or engineers.'),
        ('Unterstützende Nutzerführung.', 'Aktive Hilfe und smarte Vorschläge im Alltag.', 'Buddy nudges; never lectures, never blocks.'),
        ('Sympathie &amp; Freude.', 'Freundliches, motivierendes und leichtes Nutzererlebnis.', 'Work software is allowed to be charming.'),
        ('Effizienz als Kernnutzen.', 'Spürbarer Mehrwert und Zeitersparnis für Nutzer.', 'Every interaction should leave the user with more time, not less.'),
        ('Flexibilität.', 'Anpassbar an verschiedene Anforderungen und Unternehmensgrössen.', 'The same product for the freelancer and the 200-person team.'),
        ('Inklusivität.', 'Für alle zugänglich, barrierefrei und vielseitig einsetzbar.', 'WCAG AA is the floor, not the ceiling.')]
prin_html = ''.join(f'<div class="pr"><span class="display pr-n">{i + 1:02d}</span><b>{t}</b><p>{de}<br><span>{en}</span></p></div>' for i, (t, de, en) in enumerate(prin))
P(f'''<section class="page darkpage">
  {head(8, 'PRODUCT PRINCIPLES')}
  <p class="eyebrow y">Produktentwicklungsprinzipien</p>
  <div class="split" style="align-items:end"><p class="display" style="font-size:54pt;line-height:1;color:#F9FF2E">Seven rules.</p>
  <p style="color:#B5B5B5">Every feature we ship, from the marketing site to the deepest settings screen, is measured against these. If a decision breaks one of these rules, the rule wins.</p></div>
  <div class="prs">{prin_html}</div>
  {foot(14)}
</section>''')

# ---------------------------------------------------------------- 09 imagery
P(f'''<section class="page">
  {head(9, 'IMAGERY')}
  <div class="split">
    <div><p class="eyebrow">Photography style · Bildwelt</p><h2 class="title">Real people. Real desks. Buddy floating by.</h2></div>
    <div><p>Photography is warm, natural-light and candid: small teams at small desks, getting real work done. Buddy floats on top of the image with a speech bubble, never replaces it. Avoid sterile stock, generic gradients and AI-generated faces.</p></div>
  </div>
  <div class="photo-hero" style="background-image:url('{PHOTO}')"><div class="ph-b">{buddy(80)}<span class="bubble">Hallo, ich bin Buddy. Ich mache deinen Arbeitsalltag einfacher.</span></div></div>
  <p class="cap-u">Composition example · Buddy lives on top of the photo, never inside it</p>
  <div class="grid3" style="margin-top:5mm">
    <div><div class="tile ph-sm" style="background-image:url('{PHOTO}');background-position:50% 30%"><span style="position:absolute;left:4mm;bottom:4mm">{buddy(46)}</span></div><p class="lbl"><span class="tagdo">Do</span> Natural light, a real task in view.</p></div>
    <div><div class="tile ph-sm" style="background-image:url('{PHOTO}');background-position:50% 75%"><span style="position:absolute;right:4mm;top:4mm">{buddy(46, 'wink')}</span></div><p class="lbl"><span class="tagdo">Do</span> Close, focused, warm props.</p></div>
    <div><div class="tile ph-sm grad"><span style="color:#fff;font:600 11pt Poppins;text-align:center">Glossy 3D render &amp;<br>“AI handshake” stock</span></div><p class="lbl"><span class="tagno">Don’t</span> Tech clichés, glowing brains, robot hands.</p></div>
  </div>
  <div class="grid2" style="margin-top:6mm">
    <div class="card"><p class="h-card">Image rules</p><ul><li>Natural or window light, soft shadows.</li><li>Warm neutrals: wood, denim, brick, paper.</li><li>Real screens on laptops and tablets.</li><li>Two-shot or candid solo, eye line on the task.</li><li>Leave breathing room so Buddy can land.</li></ul></div>
    <div class="card"><p class="h-card">Buddy placement</p><ul><li>Float Buddy on the photo; never collage it inside.</li><li>The halo stays soft white on any photo.</li><li>At least 72 px; clear space 0.5 × diameter.</li><li>One Buddy per photo unless telling a two-beat story.</li><li>The speech bubble follows Buddy or appears alone.</li></ul></div>
  </div>
  {foot(15)}
</section>''')

# ---------------------------------------------------------------- 10 icons
ic = [('zap', 'Automate', 'automatisieren &amp; Zeit sparen'), ('trending-up', 'Grow', 'optimieren &amp; schneller wachsen'),
      ('sparkles', 'Generate', 'smart suggestions &amp; drafts'), ('bot', 'Agents', 'your AI teammates')]
ic_html = ''.join(f'<div><div class="tile sm" style="height:30mm">{icon(n, 34)}</div><p class="lbl"><b>{t}</b><br>{d}</p></div>' for n, t, d in ic)
chips = ''.join(f'<span class="ichip">{icon(n, 16, 2)}{d}</span>' for n, _, d in ic[:3])
P(f'''<section class="page">
  {head(10, 'ICONOGRAPHY')}
  <div class="split">
    <div><p class="eyebrow">Icon set</p><h2 class="title">Clean, friendly, one line.</h2></div>
    <div><p>Icons are simple line drawings with rounded ends, from the Lucide family used in the product. They sit next to short labels and never carry decoration; the brand expression comes from Buddy, not the icons.</p>
    <p class="cap">Changed in edition 02: line icons replace the solid set, so marketing matches the product.</p></div>
  </div>
  <div class="grid4">{ic_html}</div>
  <div class="card" style="display:flex;gap:10mm;align-items:center;margin-top:7mm">
    <div class="grid24">{icon('zap', 96, 1.6)}<div class="safe"></div></div>
    <table class="tbl" style="flex:1"><tr><th colspan="2">Specs</th></tr>
      <tr><td>Grid</td><td>24 × 24 px, drawn at 16, 20 or 24 px</td></tr>
      <tr><td>Stroke</td><td>1.5–1.6 px at 20 px · round caps and joins</td></tr>
      <tr><td>Colour</td><td>One ink per row: black, or grey #6D6D6D when quiet</td></tr>
      <tr><td>Fill</td><td>None. No two-tone, no yellow icons</td></tr>
      <tr><td>Label</td><td>Poppins Medium 13–14 px, beside or below</td></tr>
      <tr><td>Source</td><td>lucide.dev (ISC licence)</td></tr></table>
  </div>
  <p class="eyebrow" style="margin-top:8mm">In context · chips &amp; feature rows</p>
  <div class="card" style="display:flex;gap:3mm;flex-wrap:wrap">{chips}</div>
  {foot(16)}
</section>''')

# ---------------------------------------------------------------- 11 applied
P(f'''<section class="page">
  {head(11, 'BRAND APPLIED')}
  <div class="split">
    <div><p class="eyebrow">In production</p><h2 class="title">All of the above, in one screen.</h2></div>
    <div><p>The Klax! app is the reference application of the system: the KLAX! logo top left, Buddy and the agents in the sidebar, black for the one committing action, yellow only where something is alive.</p></div>
  </div>
  <div class="shot"><img src="{APP}" alt=""></div>
  <p class="cap-u">The agent dashboard · 1440 px</p>
  <div class="grid3" style="margin-top:5mm">
    <div class="card"><p class="h-card">Logo</p><p class="cap">Light version, top left of the sidebar, 70 px wide. Clicking it returns to the dashboard.</p></div>
    <div class="card"><p class="h-card">Yellow</p><p class="cap">Buddy, the working shimmer on a busy agent, and the active option. Nothing else.</p></div>
    <div class="card"><p class="h-card">Type</p><p class="cap">Poppins 400 and 500 throughout. HEY JUNE only for greetings and onboarding questions.</p></div>
  </div>
  {foot(17)}
</section>''')

# ---------------------------------------------------------------- quick reference
P(f'''<section class="page">
  <header class="ph"><span><b>—</b></span><span>QUICK REFERENCE</span></header>
  <p class="eyebrow">Cheat sheet</p>
  <h2 class="title">Everything on one page.</h2>
  <table class="tbl qr">
    <tr><td>Name</td><td>Klax! (logo artwork reads KLAX!)</td></tr>
    <tr><td>One-liner</td><td>Business AI. Simplified.</td></tr>
    <tr><td>Primary accent</td><td>Buddy yellow #F9FF2E · highlights, CTAs, Buddy</td></tr>
    <tr><td>Ink</td><td>#000000 · text, dark backgrounds</td></tr>
    <tr><td>Backgrounds</td><td>Light #FFFFFF (page #FDFDFC) · Dark #000000</td></tr>
    <tr><td>Text</td><td>Primary #000000 · Body #3D3D3D · Secondary #6D6D6D</td></tr>
    <tr><td>Lines &amp; panels</td><td>#E7E7E7 · #D1D1D1 · #F6F6F6 · tint #FCFEE8</td></tr>
    <tr><td>Display font</td><td>HEY JUNE Regular · 40 px and up · licensed</td></tr>
    <tr><td>Text font</td><td>Poppins 400 / 500 / 600 · Google Fonts</td></tr>
    <tr><td>Logo minimums</td><td>24 mm print · 64 px screen · clear space = K stem height</td></tr>
    <tr><td>Favicon</td><td>Buddy face · 32 px (16 px min)</td></tr>
    <tr><td>Voice</td><td>One sentence, du not Sie, no emoji, no buzzwords</td></tr>
    <tr><td>Files</td><td>klax-logo-for-light-backgrounds.svg · klax-logo-for-dark-backgrounds.svg · klax-favicon.svg</td></tr>
  </table>
  <div class="note" style="margin-top:8mm"><b>Questions, edge cases or new applications?</b> Bring them to the Klax! brand team before shipping.</div>
  {foot(18)}
</section>''')

# ---------------------------------------------------------------- back cover
P(f'''<section class="page cover back">
  <div></div>
  <div style="text-align:center">{buddy(150, 'fun', solid=True)}<div style="margin:9mm auto 0;width:max-content">{logo(dark, 330)}</div>
  <div style="width:24mm;height:1px;background:#6D6D6D;margin:9mm auto"></div>
  <p class="eyebrow" style="color:#fff">Edition 02 · November 2026 · Brand &amp; Buddy v2.0</p></div>
  <div></div>
</section>''')

CSS = f'''
@font-face{{font-family:'HEY JUNE';src:url('{FONT}') format('truetype');font-weight:400}}
@page{{size:A4;margin:0}}
*{{box-sizing:border-box;margin:0;padding:0}}
html{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
body{{font-family:Poppins,Arial,sans-serif;color:#000;font-size:9.5pt;line-height:1.6}}
.page{{width:210mm;height:297mm;padding:16mm 16mm 18mm;position:relative;page-break-after:always;overflow:hidden;background:#fff}}
.page:last-child{{page-break-after:auto}}
.display{{font-family:'HEY JUNE',Poppins,sans-serif;font-weight:400;letter-spacing:0}}
p{{color:#3D3D3D;margin-bottom:2.5mm}}
b{{font-weight:600;color:#000}}
.ph{{display:flex;justify-content:space-between;font-size:7.5pt;letter-spacing:.12em;color:#6D6D6D;border-bottom:1px solid #000;padding-bottom:2.5mm;margin-bottom:11mm}}
.ph b{{color:#000}}
.darkpage{{background:#000}} .darkpage .ph{{border-color:#444;color:#B5B5B5}} .darkpage .ph b{{color:#fff}}
.pf{{position:absolute;left:16mm;right:16mm;bottom:9mm;display:flex;justify-content:space-between;font-size:7pt;color:#6D6D6D}}
.eyebrow{{font-size:7.5pt;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#6D6D6D;margin-bottom:2mm}}
.eyebrow.y{{color:#F9FF2E}}
.title{{font:600 25pt/1.12 Poppins;color:#000;margin-bottom:6mm;letter-spacing:-.01em}}
.big{{font:600 30pt/1.08 Poppins;letter-spacing:-.015em;margin-bottom:7mm}}
.lead{{font-size:12pt;line-height:1.55;color:#000}}
h3{{font:600 12pt Poppins;margin:8mm 0 3mm}}
hr{{border:0;border-top:1px solid #000;margin:7mm 0 5mm}}
.cap{{font-size:8pt;color:#6D6D6D;line-height:1.5;margin-top:1.5mm}}
.cap-u{{font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#3D3D3D;margin-top:2.5mm;font-weight:500}}
.split{{display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-bottom:6mm}}
.grid2{{display:grid;grid-template-columns:1fr 1fr;gap:6mm}}
.grid3{{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}}
.grid4{{display:grid;grid-template-columns:repeat(4,1fr);gap:4mm}}
.tile{{border:1px solid #E7E7E7;border-radius:3mm;background:#fff;height:50mm;display:flex;align-items:center;justify-content:center;position:relative;overflow:hidden}}
.tile.sm{{height:25mm;font-size:9pt;text-align:center;padding:2mm}}
.tile.dark{{background:#000;border-color:#000}} .tile.yel{{background:#F9FF2E;border-color:#F9FF2E}}
.tile.grad{{background:linear-gradient(135deg,#F06CD0,#5B8CFF);border:0}}
.big-tile{{height:78mm;background:#F6F6F6;border:0}}
.card{{border:1px solid #E7E7E7;border-radius:3mm;padding:5mm;background:#fff}}
.card ul,.small{{padding-left:4mm;font-size:8.5pt;color:#3D3D3D}} .card li,.small li{{margin:1mm 0}}
.h-card{{font:600 12pt/1.3 Poppins;color:#000;margin-bottom:2mm}}
.h-sub{{font:600 17pt/1.15 Poppins;color:#000}}
.note{{background:#FCFEE8;border-radius:3mm;padding:5mm;font-size:8.5pt;color:#3D3D3D;margin-top:8mm}}
.chip-y{{display:inline-block;background:#F9FF2E;border-radius:99px;padding:1mm 3.5mm;font-size:7pt;font-weight:600;letter-spacing:.14em;text-transform:uppercase}}
.cover{{background:#000;color:#fff;display:flex;flex-direction:column;justify-content:space-between;padding:14mm 16mm}}
.cover-top{{display:flex;justify-content:space-between;font-size:7pt;letter-spacing:.16em;color:#B5B5B5;font-weight:500}}
.cover-row{{display:flex;gap:9mm;align-items:center}}
.cover-tag{{font:600 26pt/1.1 Poppins;color:#fff;margin:0}}
.toc{{list-style:none;border-top:1px solid #000}}
.toc li{{display:flex;gap:6mm;padding:3.2mm 0;border-bottom:1px solid #E7E7E7;font-size:11pt;color:#000}}
.num{{font-weight:600;font-size:8.5pt;width:8mm;padding-top:1mm}}
.cards3{{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm}}
.name{{display:flex;gap:3mm;margin:5mm 0 2mm}}
.pill{{border-radius:99px;padding:1.5mm 5mm;font-size:10pt;border:1px solid #E7E7E7}}
.ok-pill{{background:#000;color:#fff;border-color:#000}} .no-pill{{color:#6D6D6D;text-decoration:line-through}}
.cands{{display:grid;grid-template-columns:repeat(5,1fr);gap:3mm;margin-top:5mm}}
.cand{{border:1px solid #E7E7E7;border-radius:3mm;padding:4mm 3mm;text-align:center;background:#F6F6F6}}
.cand.sel{{background:#F9FF2E;border:1.5px solid #000}}
.cand-n{{font:italic 700 18pt/1.1 Poppins;color:#000;margin:1mm 0}}
.star{{background:#000;color:#F9FF2E;padding:.4mm 2mm;border-radius:1mm}}
.why{{display:flex;gap:8mm;align-items:center;background:#000;border-radius:3mm;padding:8mm;margin-top:7mm}}
.why p{{color:#D1D1D1}} .why i{{color:#fff}}
.why-t{{font-family:'HEY JUNE';font-size:30pt;line-height:1.1;color:#F9FF2E !important}}
.cs{{position:relative;padding:9mm;outline:1px dashed #888}}
.x{{position:absolute;width:5mm;height:5mm;background:#F9FF2E;font:600 6.5pt/5mm Poppins;font-style:normal;text-align:center}}
.x.a{{left:0;top:0}} .x.b{{right:0;top:0}} .x.c{{left:0;bottom:0}} .x.d{{right:0;bottom:0}}
.ms{{display:flex;align-items:center;gap:5mm}} .ms .cap-u{{margin:0}}
.lbl{{font-size:7.8pt;color:#3D3D3D;margin-top:2mm;line-height:1.45}}
.ok{{display:inline-flex;width:4mm;height:4mm;border-radius:50%;background:#067647;color:#fff;font-size:6pt;align-items:center;justify-content:center;margin-right:1.2mm}}
.no{{display:inline-flex;width:4mm;height:4mm;border-radius:50%;background:#B42318;color:#fff;font-size:6pt;align-items:center;justify-content:center;margin-right:1.2mm}}
.prim .pc{{height:62mm;border-radius:3mm;padding:5mm;display:flex;flex-direction:column;justify-content:space-between}}
.pc-hex{{font-family:'HEY JUNE';font-size:28pt;line-height:1;color:#000;margin:auto 0 1mm}}
.pc-rgb{{font-size:7.5pt;margin:0;color:#3D3D3D}}
.sss{{display:grid;grid-template-columns:repeat(6,1fr);gap:3mm}}
.ss{{font-size:7.5pt;display:flex;flex-direction:column;color:#6D6D6D;line-height:1.4}}
.ss-chip{{height:20mm;border-radius:2mm;border:1px solid #E7E7E7;margin-bottom:2mm}}
.ss b{{font-size:8.5pt;font-weight:500}}
.cta{{background:#F9FF2E;border-radius:99px;padding:2mm 5mm;font-weight:500;color:#000}}
mark{{background:#F9FF2E;color:#000;padding:0 1mm}}
.tbl{{width:100%;border-collapse:collapse;font-size:8.5pt}}
.tbl th{{text-align:left;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;color:#6D6D6D;font-weight:500;padding:2mm 0;border-bottom:1px solid #000}}
.tbl td{{padding:2.4mm 3mm 2.4mm 0;border-bottom:1px solid #E7E7E7;color:#3D3D3D;vertical-align:middle}}
.tbl.scale td:nth-child(3){{width:85mm}}
.qr td:first-child{{color:#000;font-weight:600;width:42mm}} .qr td{{font-size:9.5pt;padding:3.2mm 0}}
.sw-dot{{display:inline-block;width:3.5mm;height:3.5mm;border-radius:50%;vertical-align:-0.5mm;margin-right:2mm}}
.spec-dark{{background:#000;color:#fff;border-radius:3mm;padding:7mm;margin-bottom:5mm}}
.spec-light{{background:#F6F6F6;border-radius:3mm;padding:7mm}}
.sd-top{{display:flex;justify-content:space-between;gap:8mm}}
.sd-name{{font:600 15pt Poppins;color:#fff;margin:0}} .spec-light .sd-name{{color:#000}}
.sd-sub{{font-size:7.5pt;color:#B5B5B5;margin:0}}
.sd-big{{font-size:44pt;line-height:1.05;color:#F9FF2E;margin:6mm 0}}
.sd-row{{display:flex;gap:16mm;align-items:flex-end}} .sd-row p{{color:#fff}}
.weights{{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid #D1D1D1;padding-top:4mm}}
.weights span{{font-size:28pt;line-height:1.1;color:#000}}
.hero-y{{background:#FCFEE8;border-radius:3mm;padding:8mm;display:flex;gap:9mm;align-items:center}}
.face{{background:#F6F6F6;border-radius:3mm;padding:7mm 4mm 5mm;text-align:center}}
.face-n{{font:600 12pt Poppins;color:#000;margin:3mm 0 0}}
.tile.bb{{height:40mm}}
.photo,.photo-hero,.ph-sm{{background-size:cover;background-position:center 40%}}
.anat{{display:grid;grid-template-columns:96mm 1fr;gap:6mm;background:#F6F6F6;border-radius:3mm;padding:7mm;margin-top:7mm;align-items:center}}
.anat-fig{{position:relative;height:56mm}}
.anat-fig svg{{position:absolute;left:0;top:0;width:56mm;height:56mm}}
.ring{{position:absolute;left:9.5mm;top:9.5mm;width:37mm;height:37mm;border-radius:50%;border:1px dashed #000}}
.axis-h{{position:absolute;left:0;top:28mm;width:56mm;border-top:1px solid #000}}
.axis-v{{position:absolute;left:28mm;top:0;height:56mm;border-left:1px solid #000}}
.al{{position:absolute;left:58mm;font-size:6pt;letter-spacing:.08em;text-transform:uppercase;font-weight:600;white-space:nowrap}}
.bubble{{background:#fff;border-radius:33px;box-shadow:0 4px 4px rgba(0,0,0,.25);padding:4mm 5.5mm;font:600 10pt/1.3 Poppins;color:#000;max-width:62mm}}
.tone p{{display:flex;flex-wrap:wrap;align-items:baseline;border-bottom:1px solid #E7E7E7;padding:2.2mm 0;margin:0;font-size:9pt}}
.tone span:not(.ok):not(.no){{display:block;width:100%;padding-left:5.2mm;font-size:7.5pt;color:#6D6D6D}}
.ctx{{border:1px solid #E7E7E7;border-radius:3mm;height:52mm;padding:6mm;display:flex;flex-direction:column;justify-content:space-between}}
.ctx.yel{{background:#F9FF2E;border-color:#F9FF2E}} .ctx.dark{{background:#000;border-color:#000}}
.ctx .bubble{{font-size:9pt;align-self:flex-start}}
.prs{{margin-top:8mm;border-top:1px solid #333}}
.pr{{display:grid;grid-template-columns:22mm 60mm 1fr;gap:4mm;align-items:baseline;padding:4.2mm 0;border-bottom:1px solid #333}}
.pr-n{{font-size:26pt;color:#F9FF2E;line-height:1}}
.pr b{{color:#fff;font-size:11pt}} .pr p{{color:#D1D1D1;margin:0;font-size:8.8pt}} .pr p span{{color:#8F8F8F}}
.photo-hero{{height:68mm;border-radius:3mm;position:relative}}
.ph-b{{position:absolute;left:7mm;bottom:7mm;display:flex;align-items:center;gap:4mm}}
.ph-sm{{height:32mm}}
.tagdo,.tagno{{display:inline-block;border-radius:99px;padding:.3mm 2.5mm;font-size:6.5pt;font-weight:600;letter-spacing:.1em;text-transform:uppercase;margin-right:1.5mm}}
.tagdo{{background:#F9FF2E}} .tagno{{background:#B42318;color:#fff}}
.grid24{{position:relative;width:44mm;height:44mm;border:1px dashed #888;display:flex;align-items:center;justify-content:center;flex:none}}
.safe{{position:absolute;inset:5.5mm;border:1px dashed #D1D1D1}}
.ichip{{display:inline-flex;align-items:center;gap:2mm;border:1px solid #000;border-radius:99px;padding:1.6mm 4mm;font-size:8.5pt;font-weight:500}}
.shot{{border:1px solid #E7E7E7;border-radius:3mm;overflow:hidden;box-shadow:0 8px 28px -10px rgba(61,61,61,.25)}}
.shot img{{display:block;width:100%}}
.back{{justify-content:center}}
'''

html = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Klax! — Brand guidelines</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;1,700&display=swap" rel="stylesheet">
<style>{CSS}</style></head><body>{''.join(pages)}</body></html>'''
open(f'{B}/brand-guide.html', 'w').write(html)
print(len(pages), 'pages')
