"""Visuel « l'application mobile est là » : story/TikTok 1080×1920 et publication 1080×1350
(Facebook, LinkedIn, Instagram), à partir d'un seul gabarit.

    python3 build.py        # écrit app-story.html et app-post.html
    node render.js          # (dans ce dossier) → app-story.png et app-post.png
"""
import pathlib

here = pathlib.Path(__file__).parent
logo = (here.parent / 'logo/quelbus-logo-fond-sombre.svg').read_text().replace('<svg ', '<svg class="logo" ', 1)

# nom : (hauteur, classe) ; la story garde le haut et le bas libres pour l'interface de TikTok
FORMATS = {'story': 1920, 'post': 1350}

PIN = '<svg viewBox="0 0 24 24" width="30" height="30"><path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z"/></svg>'
LIVE = '<svg viewBox="0 0 24 24" width="30" height="30"><circle cx="12" cy="12" r="3.2" fill="currentColor"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
CLOCK = '<svg viewBox="0 0 24 24" width="30" height="30"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7v5.5l3.5 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
BUS = '<svg viewBox="0 0 24 24" width="30" height="30"><path fill="currentColor" d="M6 2h12a3 3 0 0 1 3 3v12a2 2 0 0 1-1 1.7V21a1 1 0 0 1-1 1h-1.5a1 1 0 0 1-1-1v-2h-9v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2.3A2 2 0 0 1 3 17V5a3 3 0 0 1 3-3Zm0 4v6h12V6H6Zm1.5 8.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm9 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z"/></svg>'
NAV = '<svg viewBox="0 0 24 24" width="26" height="26"><path fill="currentColor" d="M21 3 3 10.5l7.5 3 3 7.5L21 3Z"/></svg>'
WALK = '<svg viewBox="0 0 24 24" width="18" height="18"><circle cx="13" cy="4" r="2" fill="currentColor"/><path d="M10 21l2-6 2.5 2.5V21M8 12l2.5-4.5L14 9l2 3M12 15l-1-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

TEMPLATE = '''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<!-- Généré par build.py : modifier le gabarit dans ce fichier, pas le HTML. -->
<link href="../../video/fonts.css" rel="stylesheet" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  :root { --ink: #1a1613; --cream: #faf7f2; --accent: #ce5b22; --accent-ink: #9e4014; --peach: #f0a27a;
    --muted: #6b6259; --ok: #2f7d4a; --soft: #f6f1e9; --border: #e6dfd5; }
  body { width: 1080px; height: HEIGHTpx; overflow: hidden; position: relative;
    font-family: Archivo, Helvetica, Arial, sans-serif; background: var(--ink); color: var(--cream); }
  .stripes { position: absolute; inset: 0; background: repeating-linear-gradient(-12deg, transparent 0 74px, rgba(255,255,255,.035) 74px 80px); }
  .glow { position: absolute; width: 1200px; height: 1200px; border-radius: 50%;
    background: radial-gradient(circle, rgba(206,91,34,.34), rgba(206,91,34,0) 62%); }
  .wrap { position: relative; height: 100%; display: flex; flex-direction: column; }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .logo { height: 54px; width: auto; }
  .new { font-size: 26px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--ink);
    background: var(--peach); padding: 14px 24px; border-radius: 999px; }
  h1 { font-weight: 900; letter-spacing: -.04em; line-height: 1; text-wrap: balance; }
  h1 span { display: block; color: var(--accent); margin-top: 8px; }

  /* Téléphone */
  .phone { flex: none; background: #0d0b0a; border-radius: 64px; padding: 16px; position: relative;
    box-shadow: 0 0 0 3px #3a332d, 0 60px 120px -30px rgba(0,0,0,.85), 0 0 120px -20px rgba(206,91,34,.35); }
  .screen { text-align: left; background: var(--cream); color: var(--ink); border-radius: 50px; overflow: hidden; height: 100%;
    display: flex; flex-direction: column; position: relative; }
  .notch { position: absolute; top: 14px; left: 50%; width: 110px; height: 30px; margin-left: -55px; border-radius: 20px; background: #0d0b0a; z-index: 3; }
  .status { display: flex; justify-content: space-between; padding: 18px 34px 0; font-size: 19px; font-weight: 700; height: 52px; }
  .map { height: 210px; position: relative; background: #ebe5d9; overflow: hidden; }
  .map svg { position: absolute; inset: 0; }
  .search { margin: -38px 18px 0; position: relative; z-index: 2; background: #fff; border-radius: 22px; padding: 16px 20px;
    box-shadow: 0 10px 30px -10px rgba(26,22,19,.35); }
  .field { display: flex; align-items: center; gap: 12px; font-size: 21px; font-weight: 700; }
  .field + .field { margin-top: 10px; padding-top: 10px; border-top: 2px solid var(--soft); }
  .ring { width: 18px; height: 18px; border-radius: 50%; border: 5px solid var(--ok); flex: none; }
  .ring.end { border-color: var(--accent); }
  .field small { display: block; font-size: 14px; font-weight: 700; color: var(--muted); letter-spacing: .06em; text-transform: uppercase; }
  .results { padding: 16px 18px 0; flex: 1; }
  .rtitle { font-size: 25px; font-weight: 900; letter-spacing: -.02em; }
  .rsub { font-size: 16px; color: var(--muted); font-weight: 600; margin-top: 2px; }
  .rcard { margin-top: 12px; background: #fff; border: 3px solid var(--accent); border-radius: 22px; padding: 14px 16px; }
  .best { font-size: 13px; font-weight: 800; letter-spacing: .06em; text-transform: uppercase; color: var(--accent-ink); }
  .rhead { display: flex; gap: 12px; align-items: center; margin-top: 6px; }
  .lb { font-size: 22px; font-weight: 800; color: #fff; background: var(--accent); border-radius: 10px; padding: 5px 11px; }
  .lb.dark { background: var(--ink); }
  .rdir { font-size: 19px; font-weight: 800; line-height: 1.1; }
  .rdir small { display: block; font-size: 14px; color: var(--muted); font-weight: 600; margin-top: 2px; }
  .leg { display: flex; gap: 10px; margin-top: 10px; }
  .pin { width: 16px; height: 16px; border-radius: 50%; border: 4px solid var(--ok); margin-top: 4px; flex: none; }
  .pin.end { border-color: var(--accent); }
  .leg small { display: block; font-size: 12px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--muted); }
  .leg b { display: block; font-size: 17px; font-weight: 800; }
  .leg i { display: flex; align-items: center; gap: 4px; font-style: normal; font-size: 13px; color: var(--muted); font-weight: 600; }
  .rcard.plain { border-color: var(--border); opacity: .9; }
  .tabs { display: flex; justify-content: space-around; padding: 12px 8px 22px; background: #fff; border-top: 2px solid var(--border); }
  .tab { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 13px; font-weight: 700; color: #8a8175; }
  .tab svg { width: 26px; height: 26px; }
  .tab.on { color: var(--accent); }

  /* Fonctions */
  .feats { list-style: none; display: flex; flex-direction: column; }
  .feat { display: flex; gap: 22px; align-items: flex-start; }
  .ico { flex: none; width: 64px; height: 64px; border-radius: 20px; display: grid; place-items: center;
    background: rgba(206,91,34,.16); color: var(--peach); border: 2px solid rgba(240,162,122,.28); }
  .feat b { display: block; font-weight: 800; letter-spacing: -.01em; color: var(--cream); line-height: 1.15; }
  .feat div span { display: block; font-weight: 600; color: #cfc6ba; line-height: 1.3; margin-top: 4px; }

  .cta { display: flex; align-items: center; flex-wrap: wrap; }
  .url { font-weight: 900; letter-spacing: -.02em; color: var(--ink); background: var(--peach); border-radius: 999px; white-space: nowrap; }
  .url em { font-style: normal; opacity: .62; }
  .free { font-weight: 700; color: #cfc6ba; line-height: 1.35; }
  .free strong { color: var(--cream); display: flex; align-items: center; gap: 10px; }
  .droid { width: 30px; height: 30px; color: #8fd19e; }

  /* ---------- Publication 1080×1350 ---------- */
  .post .wrap { padding: 60px 72px 70px; }
  .post .glow { left: 360px; top: 300px; }
  .post h1 { font-size: 80px; margin-top: 44px; }
  .post .mid { margin-top: 52px; display: flex; gap: 48px; align-items: stretch; flex: 1; min-height: 0; }
  .post .phone { width: 420px; height: 100%; transform: rotate(-3deg); margin: 6px 0 0 8px; }
  .post .side { flex: 1; display: flex; flex-direction: column; justify-content: space-between; padding-top: 18px; }
  .post .feats { gap: 34px; }
  .post .feat b { font-size: 31px; }
  .post .feat span { font-size: 23px; }
  .post .cta { flex-direction: column; align-items: flex-start; gap: 16px; }
  .post .url { font-size: 38px; padding: 16px 30px; }
  .post .free { font-size: 23px; padding-left: 8px; }

  /* ---------- Story / TikTok 1080×1920 ---------- */
  .story .wrap { padding: 160px 84px 0; align-items: center; text-align: center; }
  .story .glow { left: -60px; top: 480px; }
  .story .top { width: 100%; }
  .story h1 { font-size: 92px; margin-top: 48px; }
  .story .mid, .story .side { display: flex; flex-direction: column; align-items: center; width: 100%; }
  .story .phone { width: 440px; height: 760px; margin-top: 44px; }
  .story .phone .map { height: 170px; }
  .story .feats { margin-top: 40px; flex-direction: row; gap: 18px; width: 100%; }
  .story .feat { flex: 1; flex-direction: column; align-items: center; gap: 14px; }
  .story .feat b { font-size: 26px; }
  .story .feat div span { display: none; }
  .story .cta { margin-top: 40px; flex-direction: column; gap: 18px; }
  .story .url { font-size: 54px; padding: 20px 44px; }
  .story .free { font-size: 28px; }
  .story .free strong { justify-content: center; }
</style>
</head>
<body class="FORMAT">
  <div class="stripes"></div>
  <div class="glow"></div>
  <div class="wrap">
    <div class="top">LOGO<span class="new">Nouveau</span></div>

    <h1>L’appli QuelBus est là&nbsp;!<span>Votre bus dans la poche.</span></h1>

    <div class="mid">
      <div class="phone"><div class="screen">
        <div class="notch"></div>
        <div class="status"><span>7:42</span><span>●●● 4G ▮</span></div>
        <div class="map">
          <svg viewBox="0 0 470 230" preserveAspectRatio="xMidYMid slice" width="100%" height="100%">
            <rect width="470" height="230" fill="#ebe5d9"/>
            <path d="M-10 60 Q120 40 200 90 T480 70" stroke="#fff" stroke-width="16" fill="none"/>
            <path d="M90 -10 L150 240" stroke="#fff" stroke-width="12" fill="none"/>
            <path d="M300 -10 Q280 120 340 240" stroke="#fff" stroke-width="12" fill="none"/>
            <path d="M-10 170 L480 150" stroke="#fff" stroke-width="10" fill="none"/>
            <path d="M380 0 L470 60 L470 0Z" fill="#cfe0c4"/>
            <path d="M0 200 Q60 180 120 230 L0 230Z" fill="#bcd3e0"/>
            <path d="M118 66 Q150 110 210 120 T330 140 T400 104" stroke="#ce5b22" stroke-width="9" fill="none" stroke-linecap="round"/>
            <circle cx="118" cy="66" r="12" fill="#fff" stroke="#2f7d4a" stroke-width="7"/>
            <circle cx="400" cy="104" r="12" fill="#fff" stroke="#ce5b22" stroke-width="7"/>
            <g transform="translate(250 118)"><rect x="-22" y="-16" width="44" height="32" rx="9" fill="#1a1613"/><text x="0" y="7" font-size="17" font-weight="800" fill="#fff" text-anchor="middle" font-family="Archivo">775</text></g>
          </svg>
        </div>
        <div class="search">
          <div class="field"><span class="ring"></span><div><small>Départ</small>Ma position · Angré</div></div>
          <div class="field"><span class="ring end"></span><div><small>Destination</small>Pont Lycée Technique</div></div>
        </div>
        <div class="results">
          <p class="rtitle">Vos bus</p>
          <p class="rsub">3 lignes directes</p>
          <div class="rcard">
            <p class="best">Le plus pratique</p>
            <div class="rhead"><span class="lb">775</span><p class="rdir">CHU Treichville<small>Bus SOTRA · 16 arrêts</small></p></div>
            <div class="leg"><span class="pin"></span><div><small>Montez à</small><b>Petro Ivoire Angré</b><i>WALK 80 m à pied</i></div></div>
            <div class="leg"><span class="pin end"></span><div><small>Descendez à</small><b>Pont Lycée Technique</b></div></div>
          </div>
          <div class="rcard plain">
            <div class="rhead"><span class="lb dark">81</span><p class="rdir">Gare Sud Plateau<small>Bus SOTRA · 19 arrêts</small></p></div>
          </div>
        </div>
        <div class="tabs">
          <span class="tab on">NAV Trajet</span><span class="tab">LIVE En direct</span><span class="tab">CLOCK Près de moi</span><span class="tab">BUS Lignes</span>
        </div>
      </div></div>

      <div class="side">
      <ul class="feats">
        <li class="feat"><span class="ico">PIN</span><div><b>Quel bus prendre</b><span>Où monter, où descendre, même avec un changement.</span></div></li>
        <li class="feat"><span class="ico">LIVE</span><div><b>Les bus en direct</b><span>Sur la carte, partagés par les voyageurs.</span></div></li>
        <li class="feat"><span class="ico">CLOCK</span><div><b>Près de moi</b><span>Les prochains passages aux arrêts autour de vous.</span></div></li>
        <li class="feat"><span class="ico">BUS</span><div><b>Toutes les lignes</b><span>SOTRA, gbakas et wôrô-wôrôs, arrêt par arrêt.</span></div></li>
      </ul>
      <div class="cta">
        <span class="url">quelbus.ci<em>/application</em></span>
        <p class="free"><strong>DROID Android · Gratuit · sans inscription</strong></p>
      </div>
      </div>
    </div>
  </div>
</body>
</html>
'''

DROID = '<svg class="droid" viewBox="0 0 24 24"><path fill="currentColor" d="M7 9h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-1v2.5a1.5 1.5 0 0 1-3 0V18h-2v2.5a1.5 1.5 0 0 1-3 0V18H7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1Zm-3 0a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-3 0v-5A1.5 1.5 0 0 1 4 9Zm16 0a1.5 1.5 0 0 1 1.5 1.5v5a1.5 1.5 0 0 1-3 0v-5A1.5 1.5 0 0 1 20 9ZM6.2 8a6 6 0 0 1 11.6 0H6.2Zm3.3-2.2a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6Zm5 0a.8.8 0 1 0 0-1.6.8.8 0 0 0 0 1.6ZM7.6 1.4l1.6 2.2M16.4 1.4l-1.6 2.2"/></svg>'

for name, height in FORMATS.items():
    html = TEMPLATE.replace('LOGO', logo).replace('HEIGHT', str(height)).replace('FORMAT', name)
    for key, svg in (('PIN', PIN), ('LIVE', LIVE), ('CLOCK', CLOCK), ('BUS', BUS), ('NAV', NAV), ('WALK', WALK), ('DROID', DROID)):
        html = html.replace(f'>{key} ', f'>{svg} ').replace(f'>{key}<', f'>{svg}<')
    (here / f'app-{name}.html').write_text(html)
    print(f'app-{name}.html prêt')
