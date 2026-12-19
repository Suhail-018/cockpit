import { FWM_SCRIPT, VISA_DATA_SCRIPT } from "./shared-data";

export interface V31Routes {
  home: string;
  v3: string;
  journeys: string;
  detail: string;
  book: string;
  plan: string;
  explore: string;
  visa: string;
  flights: string;
  canton: string;
  about: string;
  myTrips: string;
}

export function buildV31HomeHtml(origin: string, liveScriptTag: string, routes: V31Routes): string {
  const routesJson = JSON.stringify(routes);
  const orgUrl = `${origin}${routes.home}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Four Winds Travel — Curated Journeys, Flights &amp; Visas from Addis Ababa</title>
<meta name="description" content="Four Winds, Addis Ababa: curated journeys, Canton Fair 2027 business travel, international flights and visa guidance for Ethiopian travellers — Dubai, Paris, China, Safari and more.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Four Winds">
<meta property="og:title" content="Four Winds — Curated travel from Addis Ababa">
<meta property="og:description" content="Flights, visas, hand-picked hotels and guided itineraries arranged by one Addis Ababa team, with clear written quotes.">
<meta property="og:url" content="${orgUrl}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TravelAgency",
        "@id": `${orgUrl}#org`,
        name: "Four Winds Travel & Tour Company",
        url: orgUrl,
        telephone: "8283",
        address: { "@type": "PostalAddress", addressLocality: "Addis Ababa", addressCountry: "ET" },
        areaServed: { "@type": "Country", name: "Ethiopia" },
      },
      { "@type": "WebSite", name: "Four Winds", url: orgUrl, publisher: { "@id": `${orgUrl}#org` } },
    ],
  })}</script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,600;0,700;1,500&family=Outfit:wght@300;400;500;600&family=Noto+Sans+Ethiopic:wght@400;600&family=Noto+Serif+Ethiopic:wght@600;700&display=swap" rel="stylesheet">
<style>
:root{
  color-scheme:light;
  --bg:#ffffff;
  --bg2:#faf8f5;
  --card:#ffffff;
  --ink:#141821;
  --muted:#525b6b;
  --line:#e5e7eb;
  --line2:#d1d5db;
  --olive:#4a5827;
  --olive2:#3a461e;
  --forest:#141821;
  --forest2:#1e2432;
  --red:#c41e3a;
  --red2:#a0162e;
  --gold:#a47936;
  --gold-soft:#f5efe4;
  --sh:0 1px 2px rgba(20,24,33,.04),0 10px 28px -18px rgba(20,24,33,.14);
  --sh-lg:0 2px 6px rgba(20,24,33,.05),0 22px 48px -24px rgba(20,24,33,.20);
  --r:20px;
  --serif:"Playfair Display","Noto Serif Ethiopic",Georgia,serif;
  --sans:Outfit,"Noto Sans Ethiopic",system-ui,-apple-system,sans-serif;
  --ease:cubic-bezier(.22,1,.36,1);
  --t-free:#157347;--t-arr:#9a5b08;--t-ev:#1d4ed8;--t-emb:#b42338;
}
*{box-sizing:border-box;min-width:0}
html{scroll-behavior:smooth;scroll-padding-top:88px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 var(--sans);overflow-x:clip;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
img{display:block;max-width:100%}
a{color:inherit;text-decoration:none}
button{font:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}
h1,h2,h3{font-family:var(--serif);font-weight:600;line-height:1.08;margin:0;text-wrap:balance;letter-spacing:-.015em}
.wrap{width:min(1240px,90%);margin-inline:auto}
.ico{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round;flex:none}
:focus-visible{outline:2px solid var(--red);outline-offset:3px;border-radius:10px}
.rv{opacity:0;transform:translateY(20px);transition:opacity .75s var(--ease) var(--d,0s),transform .75s var(--ease) var(--d,0s)}
.rv.in{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){
  *,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
  .rv{opacity:1;transform:none}
}

/* ---------- shared primitives ---------- */
.sec{padding-block:clamp(56px,7vw,96px)}
.sec.alt{background:var(--bg2);border-block:1px solid var(--line)}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--ink)}
.eyebrow i{width:24px;height:1.5px;background:var(--gold);display:block}
.eyebrow.red{color:var(--red)}.eyebrow.red i{background:var(--red)}
.eyebrow.gold{color:var(--gold)}.eyebrow.gold i{background:var(--gold)}
.sec-h{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px 28px;margin-bottom:clamp(26px,3.2vw,40px)}
.sec-h h2{font-size:clamp(30px,3.4vw,46px);margin-top:10px}
.sec-h h2 em{font-style:italic;font-weight:500;color:var(--red)}
.sec-h p{margin:10px 0 0;color:var(--muted);max-width:52ch;font-size:16px}
.sec-actions{display:flex;align-items:center;gap:14px;flex-wrap:wrap}

.btn{--bh:46px;display:inline-flex;align-items:center;justify-content:center;gap:9px;height:var(--bh);padding:0 22px;border-radius:999px;font-weight:500;font-size:14.5px;white-space:nowrap;transition:transform .28s var(--ease),background .25s,border-color .25s,box-shadow .25s,color .25s}
.btn .ico{width:16px;height:16px;transition:transform .28s var(--ease)}
.btn:hover .ico.mv{transform:translateX(3px)}
.btn.red{background:var(--red);color:#fff;box-shadow:0 10px 24px -12px rgba(196,30,58,.65)}
.btn.red:hover{background:var(--red2);transform:translateY(-1px)}
.btn.dark{background:var(--ink);color:#fff}
.btn.dark:hover{background:#232a3a;transform:translateY(-1px)}
.btn.light{background:#fff;color:var(--ink);border:1px solid var(--line)}
.btn.light:hover{background:var(--bg2);border-color:var(--line2);transform:translateY(-1px)}
.btn.ghost{border:1px solid var(--line);background:var(--card);color:var(--ink)}
.btn.ghost:hover{border-color:var(--ink);background:var(--bg2)}
.btn.glass{border:1px solid var(--line2);background:#fff;color:var(--ink)}
.btn.glass:hover{border-color:var(--ink);background:var(--bg2)}

.lnk{display:inline-flex;align-items:center;gap:7px;font-size:14.5px;font-weight:500;color:var(--ink);transition:color .25s}
.lnk .ico{width:16px;height:16px;transition:transform .28s var(--ease)}
.lnk:hover{color:var(--red)}.lnk:hover .ico{transform:translateX(3px)}
.lnk.red{color:var(--red)}

.heart{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);color:var(--ink);border:1px solid var(--line);transition:transform .25s var(--ease),background .25s}
.heart svg{width:19px;height:19px;fill:transparent;stroke:currentColor;stroke-width:1.8;transition:fill .2s,stroke .2s}
.heart:hover{transform:scale(1.07);background:#fff}
.heart[aria-pressed=true]{background:#fff;color:var(--red);border-color:rgba(196,30,58,.25)}
.heart[aria-pressed=true] svg{fill:var(--red);stroke:var(--red)}

/* ---------- header ---------- */
.nav{position:fixed;inset:0 0 auto;z-index:60;background:rgba(255,255,255,.92);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2);border-bottom:1px solid var(--line);transition:background .3s,box-shadow .3s}
.nav.solid{background:rgba(255,255,255,.98);box-shadow:0 8px 24px -20px rgba(20,24,33,.22)}
.nav-in{height:72px;display:flex;align-items:center;justify-content:space-between;gap:20px}
.brand{display:flex;align-items:center;gap:10px;flex:none}
.brand .star{width:34px;height:34px;transition:transform .7s var(--ease)}
.brand:hover .star{transform:rotate(45deg)}
.brand b{display:block;font-size:15.5px;font-weight:600;letter-spacing:.05em;line-height:1;color:var(--ink)}
.brand small{display:block;font-size:9px;letter-spacing:.14em;color:var(--muted);margin-top:3px;text-transform:uppercase}
.links{display:flex;align-items:center;gap:6px}
.links a{position:relative;padding:8px 13px;border-radius:999px;font-size:14.5px;font-weight:450;color:var(--ink);transition:color .2s,background .2s;white-space:nowrap}
.links a:hover{color:var(--red);background:var(--bg2)}
.nav-tools{display:flex;align-items:center;gap:10px;flex:none}
.mt-lnk{display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:var(--bg2);font-size:14px;font-weight:500;color:var(--ink);transition:border-color .2s,background .2s}
.mt-lnk:hover{border-color:var(--ink);background:#fff}
.mt-lnk .ico{width:15px;height:15px;color:var(--ink)}
.tb{position:relative;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;border:1px solid var(--line);background:var(--card);transition:border-color .2s,background .2s}
.tb:hover{border-color:var(--ink);background:var(--bg2)}
.badge{position:absolute;top:-3px;right:-3px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:var(--red);color:#fff;font-size:10.5px;font-weight:600;display:grid;place-items:center;transform:scale(0);transition:transform .25s var(--ease)}
.badge.on{transform:scale(1)}
.nav .btn{--bh:40px;padding:0 18px;font-size:14px}
.burger{display:none}
.mnav{display:none}
@media (max-width:1040px){
  .links,.nav .btn,.mt-lnk{display:none}
  .burger{display:grid}
  .mnav{display:grid;gap:4px;position:absolute;top:78px;left:5%;right:5%;padding:14px;border-radius:20px;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh-lg);opacity:0;visibility:hidden;transform:translateY(-8px);transition:.28s var(--ease)}
  .mnav.open{opacity:1;visibility:visible;transform:none}
  .mnav a,.mnav button{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:12px;font-size:15.5px;font-weight:450;text-align:left}
  .mnav a:hover,.mnav button:hover{background:var(--bg2)}
  .mnav .m-cta{margin-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .mnav .btn{display:inline-flex;--bh:44px;width:100%}
}

/* ---------- hero (warm editorial sand & crisp white — no heavy dark overlay) ---------- */
.hero{position:relative;padding-top:72px;background:var(--bg2);border-bottom:1px solid var(--line)}
.hero-stage{position:relative;display:flex;flex-direction:column;justify-content:space-between}
.hero-body{position:relative;z-index:2;padding-block:clamp(34px,4.5vw,56px) clamp(24px,3vw,32px);display:grid;grid-template-columns:minmax(0,1.06fr) minmax(320px,.94fr);gap:clamp(28px,4vw,52px);align-items:center}
.hero-copy{color:var(--ink)}
.hero-copy h1{font-size:clamp(36px,4.2vw,58px);font-weight:600;line-height:1.06;margin-top:14px;letter-spacing:-.022em;color:var(--ink);max-width:15ch}
.hero-copy h1 em{font-style:italic;font-weight:500;color:var(--red)}
.hero-copy p{margin:16px 0 0;max-width:46ch;font-size:clamp(15.5px,1.2vw,17.5px);line-height:1.62;color:var(--muted);font-weight:400}
.hero-cta{display:flex;align-items:center;gap:12px;margin-top:26px;flex-wrap:wrap}

/* editorial hero visual frame + crisp white live next-departure card */
.hero-media{position:relative;border-radius:24px;overflow:hidden;aspect-ratio:4/3;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh-lg)}
.hero-media>img{width:100%;height:100%;object-fit:cover;object-position:center 42%}
.next-card{position:absolute;left:16px;right:16px;bottom:16px;padding:15px 16px;border-radius:18px;background:rgba(255,255,255,.96);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--line);color:var(--ink);box-shadow:var(--sh);cursor:pointer;transition:transform .28s var(--ease),border-color .25s,box-shadow .25s}
.next-card:hover{transform:translateY(-2px);border-color:var(--ink);box-shadow:var(--sh-lg)}
.next-top{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:10.5px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:10px}
.next-live{display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;background:#ecfdf3;color:#157347;border:1px solid #bbf7d0;letter-spacing:.04em;font-weight:600}
.next-live i{width:6px;height:6px;border-radius:50%;background:#16a34a;display:block}
.next-row{display:flex;align-items:center;gap:13px}
.next-row img{width:64px;height:64px;border-radius:12px;object-fit:cover;flex:none;border:1px solid var(--line)}
.next-row b{display:block;font-family:var(--serif);font-size:19.5px;font-weight:600;line-height:1.15;color:var(--ink)}
.next-meta{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:5px;font-size:13px;color:var(--muted)}
.next-meta span{display:inline-flex;align-items:center;gap:5px}
.next-meta .ico{width:14px;height:14px;color:var(--ink)}
.next-go{margin-left:auto;width:36px;height:36px;border-radius:50%;background:var(--bg2);border:1px solid var(--line);color:var(--ink);display:grid;place-items:center;flex:none;transition:background .25s,color .25s,border-color .25s,transform .25s var(--ease)}
.next-card:hover .next-go{background:var(--red);border-color:var(--red);color:#fff;transform:translateX(2px)}

/* floating 3-tab search dock */
.dock-wrap{position:relative;z-index:5;padding-bottom:clamp(28px,3.6vw,42px)}
.dtabs{display:inline-flex;gap:4px;padding:4px;border-radius:14px 14px 0 0;background:var(--card);border:1px solid var(--line);border-bottom:0;margin-left:16px}
.dtabs button{height:38px;padding:0 18px;border-radius:10px;font-size:14px;font-weight:500;color:var(--muted);transition:background .2s,color .2s}
.dtabs button:hover{color:var(--ink);background:var(--bg2)}
.dtabs button[aria-selected=true]{background:var(--ink);color:#fff}
.dock{display:flex;align-items:center;gap:10px;padding:12px;border-radius:20px;background:var(--card);box-shadow:var(--sh-lg);border:1px solid var(--line);color:var(--ink)}
.dock[hidden]{display:none!important}
.df{position:relative;flex:1}
.df-b,.dfx{width:100%;height:54px;display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:13px;border:1px solid var(--line);background:var(--bg2);text-align:left;transition:border-color .2s,background .2s,box-shadow .2s}
.df-b:hover,.df.open .df-b,.dfx:focus-within{border-color:var(--ink);background:#fff;box-shadow:0 0 0 3px rgba(20,24,33,.06)}
.df-b>.ico{width:17px;height:17px;color:var(--ink)}
.df-b .v{flex:1;overflow:hidden}
.df-b small,.dfx small{display:block;font-size:10.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);line-height:1.1}
.df-b b{display:block;font-size:14.5px;font-weight:500;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.df-b .cv{width:15px;height:15px;color:var(--muted);transition:transform .25s}
.df.open .cv{transform:rotate(180deg)}
.df-p{position:absolute;left:0;top:calc(100% + 8px);min-width:100%;max-height:290px;overflow:auto;padding:6px;border-radius:14px;background:#fff;border:1px solid var(--line);box-shadow:var(--sh-lg);display:none;z-index:20}
.df.open .df-p{display:grid;gap:2px}
.df-p span{padding:9px 12px;border-radius:9px;cursor:pointer;font-size:14.5px;white-space:nowrap;color:var(--ink)}
.df-p span:hover,.df-p span[aria-selected=true]{background:var(--bg2)}
.df-p span[aria-selected=true]{color:var(--red);font-weight:500}
.df-p .stepper{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:8px 10px}
.df-p .stepper button{width:34px;height:34px;border-radius:50%;border:1px solid var(--line2);font-size:17px;display:grid;place-items:center}
.df-p .stepper button:hover{background:var(--bg2)}
.dfx{flex-direction:column;align-items:stretch;justify-content:center;gap:2px;flex:1}
.dfx input,.dfx select{border:0;outline:0;background:none;padding:0;font:500 14.5px/1.3 var(--sans);color:var(--ink);width:100%}
.dfx.n{flex:.55}.dfx.d{flex:.85}.dfx.w{flex:1.15}
.dvr{flex:1.65;min-height:54px;display:flex;align-items:center;gap:12px;padding:8px 14px;border-radius:13px;background:var(--bg2);border:1px solid var(--line);font-size:13.5px;line-height:1.35;color:var(--muted)}
.dvr .ico{width:20px;height:20px;color:var(--red)}
.dvr b{display:block;font-weight:600;color:var(--ink)}
.dock .btn{--bh:54px;border-radius:13px;padding:0 24px;flex:none}

/* trust strip */
.trust{background:var(--card);border-bottom:1px solid var(--line)}
.trust-in{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;padding-block:18px}
.trust-item{display:flex;align-items:center;gap:10px;font-size:13.5px;color:var(--muted)}
.trust-item .ico{width:17px;height:17px;color:var(--ink)}
.trust-item b{color:var(--ink);font-weight:600}

@media (max-width:980px){
  .hero-body{grid-template-columns:1fr;align-items:start}
  .dock{display:grid;grid-template-columns:1fr 1fr}
  .dfx.w,.dvr,.dock .btn{grid-column:1/-1}
  .trust-in{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media (max-width:540px){
  .dtabs{margin-left:0}
  .dock{grid-template-columns:1fr}
  .trust-in{grid-template-columns:1fr}
  .next-card{position:static;margin-top:12px;box-shadow:none}
  .hero-media{overflow:visible;background:transparent;border:0;box-shadow:none;aspect-ratio:auto}
  .hero-media>img{aspect-ratio:4/3;border-radius:20px;border:1px solid var(--line)}
}

/* ---------- departing soon rail ---------- */
.fbar{display:none;align-items:center;flex-wrap:wrap;gap:10px 16px;margin:-10px 0 18px;padding:12px 16px;border-radius:14px;background:var(--bg2);font-size:14.5px;color:var(--muted)}
.fbar.on{display:flex}
.fbar b{color:var(--ink)}
.fbar button{color:var(--red);font-weight:500;text-decoration:underline;text-underline-offset:3px}
.rail-w{position:relative}
.rail{display:flex;gap:22px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:6px max(5%,calc((100% - 1240px)/2)) 24px;scroll-padding-inline:max(5%,calc((100% - 1240px)/2));cursor:grab}
.rail::-webkit-scrollbar{display:none}
.rail.drag{cursor:grabbing;scroll-snap-type:none}.rail.drag *{pointer-events:none}
.tc{flex:0 0 clamp(296px,25vw,344px);scroll-snap-align:start;border-radius:22px;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);overflow:hidden;display:flex;flex-direction:column;cursor:pointer;transition:transform .35s var(--ease),box-shadow .35s,border-color .25s}
.tc:hover{transform:translateY(-5px);box-shadow:var(--sh-lg);border-color:var(--line2)}
.tc[hidden]{display:none}
.tc figure{margin:0;position:relative;aspect-ratio:4/3;overflow:hidden;background:var(--bg2)}
.tc figure img{width:100%;height:100%;object-fit:cover;transition:transform .9s var(--ease)}
.tc:hover figure img{transform:scale(1.05)}
.tc-tag{position:absolute;left:14px;top:14px;display:inline-flex;align-items:center;height:28px;padding:0 11px;border-radius:999px;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border:1px solid var(--line);color:var(--ink);font-size:12px;font-weight:500;letter-spacing:.01em}
.tc .heart{position:absolute;right:12px;top:12px}
.tc-b{padding:18px 20px 20px;display:flex;flex-direction:column;flex:1}
.tc-b h3{font-family:var(--serif);font-size:23px;font-weight:600;line-height:1.18;color:var(--ink)}
.tc-reg{color:var(--muted);font-size:13.5px;margin-top:4px}
.tc-i{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;list-style:none;margin:16px 0 0;padding:14px 0 0;border-top:1px solid var(--line)}
.tc-i li{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
.tc-i svg{width:19px;height:19px;fill:none;stroke:var(--ink);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.tc-i small{font-size:11px;line-height:1.2;color:var(--muted)}
.tc-f{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:auto;padding-top:16px}
.tc-p{margin:0;font-size:20px;font-weight:700;color:var(--ink);line-height:1.1;font-variant-numeric:tabular-nums}
.tc-p small{display:block;font-size:12px;font-weight:400;color:var(--muted);margin-top:3px}
.tc-p.rq{font-size:16px;font-weight:500;color:var(--muted)}
.tc-go{display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 16px;border-radius:999px;background:var(--ink);color:#fff;font-size:13.5px;font-weight:500;transition:background .25s}
.tc-go .ico{width:14px;height:14px;transition:transform .25s var(--ease)}
.tc:hover .tc-go{background:var(--red)}.tc:hover .tc-go .ico{transform:translateX(3px)}
.nb{position:absolute;top:125px;z-index:4;width:48px;height:48px;border-radius:50%;background:#fff;border:1px solid var(--line);box-shadow:var(--sh);display:grid;place-items:center;transition:transform .25s var(--ease),opacity .25s,background .2s}
.nb:hover{transform:scale(1.06);background:var(--bg2)}.nb:disabled{opacity:0;pointer-events:none}
.nb.p{left:max(14px,calc((100% - 1240px)/2 - 24px))}.nb.n{right:max(14px,calc((100% - 1240px)/2 - 24px))}
@media (max-width:680px){.nb{display:none}}

/* ---------- explore interactive map ---------- */
.ex{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,.96fr) minmax(0,1.08fr) 92px;gap:clamp(18px,2.2vw,30px);align-items:center}
.ex-t h2{font-size:clamp(32px,3.3vw,46px);margin:14px 0 14px}
.ex-t p{color:var(--muted);margin:0 0 24px;max-width:34ch}
.ex-btns{display:flex;flex-wrap:wrap;gap:10px}
.fc{position:relative;border-radius:22px;overflow:hidden;background:var(--card);box-shadow:var(--sh);cursor:pointer;border:1px solid var(--line);display:flex;flex-direction:column}
.fc-img{position:relative;aspect-ratio:4/3;overflow:hidden;background:var(--bg2)}
.fc .im{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:opacity .7s var(--ease),transform 1.1s var(--ease)}
.fc .im.out{opacity:0;transform:scale(1.06)}.fc:hover .im:not(.out){transform:scale(1.04)}
.fc-chip{position:absolute;left:14px;top:14px;z-index:2;height:28px;padding:0 11px;border-radius:999px;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);border:1px solid var(--line);color:var(--ink);font-size:12px;font-weight:500;display:inline-flex;align-items:center}
.fc .heart{position:absolute;right:12px;top:12px;z-index:2}
.fc-b{position:relative;padding:20px;color:var(--ink);background:var(--card);display:flex;align-items:flex-end;justify-content:space-between;gap:12px}
.fc-b h3{font-family:var(--serif);font-size:clamp(21px,1.7vw,25px);font-weight:600;line-height:1.15;color:var(--ink)}
.fc-b small{display:block;color:var(--muted);font-size:13.5px;margin:5px 0 8px}
.fc-b .pr{font-size:19.5px;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums}.fc-b .pr span{font-size:12.5px;font-weight:400;color:var(--muted)}
.fc-b .go{flex:none;width:40px;height:40px;border-radius:50%;background:var(--ink);color:#fff;display:grid;place-items:center;transition:transform .3s var(--ease),background .25s}
.fc:hover .go{background:var(--red);transform:translateX(2px)}
.map{position:relative;aspect-ratio:840/1060}
.map svg{position:absolute;inset:0;width:100%;height:100%;-webkit-mask:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent),linear-gradient(transparent,#000 6%,#000 94%,transparent);-webkit-mask-composite:source-in;mask:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent),linear-gradient(transparent,#000 6%,#000 94%,transparent);mask-composite:intersect}
.mdots{fill:none;stroke:#cbd2dc;stroke-width:6;stroke-linecap:round}
.meth{fill:none;stroke:var(--red);stroke-opacity:.7;stroke-width:6;stroke-linecap:round}
.mpl{fill:var(--red);stroke:#fff;stroke-width:1.6;stroke-linejoin:round}
.rt{fill:none;stroke:#94a3b8;stroke-width:3.2;stroke-linecap:round;stroke-dasharray:0 10;opacity:.75;transition:stroke .35s,stroke-width .3s,opacity .35s}
@keyframes rflow{to{stroke-dashoffset:-20}}
.map .rt.act{stroke:var(--red);opacity:1;stroke-width:4.4;animation:rflow 1.6s linear infinite}
.pinG{cursor:pointer;transform-box:fill-box;transform-origin:50% 50%;transition:transform .3s var(--ease)}
.pinG circle{fill:#fff;stroke:var(--red);stroke-width:3.6;transition:fill .25s}
.pinG path{fill:var(--red);transition:fill .25s}
.pinG.act circle,.pinG:hover circle{fill:var(--red)}
.pinG.act path,.pinG:hover path{fill:#fff}
.pinG.act{transform:scale(1.18)}
.mlabel{position:absolute;padding:4px 10px;border-radius:8px;background:#fff;border:1px solid var(--line);box-shadow:var(--sh);font-size:12.5px;font-weight:500;white-space:nowrap;translate:-50% calc(-100% - 16px);pointer-events:none;transition:left .45s var(--ease),top .45s var(--ease)}
.ths{display:flex;flex-direction:column;gap:14px}
.th{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:12.5px;font-weight:500;color:var(--muted);transition:color .2s}
.th img{width:80px;height:66px;border-radius:12px;object-fit:cover;border:2px solid transparent;box-shadow:var(--sh);transition:transform .28s var(--ease),border-color .25s}
.th:hover img{transform:translateY(-2px)}
.th[aria-pressed=true]{color:var(--ink)}
.th[aria-pressed=true] img{border-color:var(--red)}
@media (max-width:1060px){
  .ex{grid-template-columns:1fr 1fr}
  .ex-t{grid-column:1/-1}
  .ths{grid-column:1/-1;flex-direction:row;justify-content:center;flex-wrap:wrap}
}
@media (max-width:620px){.ex{grid-template-columns:1fr}.fc{max-width:380px;width:100%;margin:auto}}

/* ---------- canton fair spotlight (warm editorial cream + crisp white cards) ---------- */
.cf{display:grid;grid-template-columns:1.02fr .98fr;gap:clamp(28px,4vw,52px);align-items:center;padding:clamp(28px,4vw,52px);border-radius:26px;background:var(--bg2);border:1px solid var(--line);color:var(--ink);position:relative;overflow:hidden;box-shadow:var(--sh)}
.cf h2{font-size:clamp(32px,3.6vw,50px);margin:14px 0 14px;color:var(--ink)}
.cf p{margin:0 0 24px;color:var(--muted);max-width:46ch;font-size:16px}
.cd{display:flex;gap:10px;margin-bottom:24px}
.cd div{width:clamp(64px,6vw,78px);padding:12px 0;border-radius:14px;background:var(--card);border:1px solid var(--line);text-align:center}
.cd b{font-size:clamp(22px,2.1vw,28px);font-weight:600;line-height:1;font-variant-numeric:tabular-nums;display:block;color:var(--ink)}
.cd small{display:block;font-size:10.5px;font-weight:600;letter-spacing:.1em;color:var(--muted);margin-top:6px}
.ph{display:flex;justify-content:space-between;gap:12px;font-size:14px;border-top:1px solid var(--line);padding-top:18px;color:var(--muted)}
.ph b{color:var(--ink);font-weight:600}
.seat{height:7px;border-radius:999px;background:var(--line);margin-top:11px;overflow:hidden}
.seat i{display:block;height:100%;width:var(--w,92%);border-radius:999px;background:linear-gradient(90deg,var(--red),#e04860);transition:width 1.2s var(--ease)}
.cf-row{display:flex;align-items:center;gap:14px;margin-top:24px;flex-wrap:wrap}
.cf-row small{color:var(--muted);font-size:13.5px}
.cfi{margin:0;border-radius:22px;overflow:hidden;cursor:pointer;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);display:flex;flex-direction:column}
.cfi-img{position:relative;aspect-ratio:16/10;overflow:hidden;background:var(--bg2)}
.cfi img{width:100%;height:100%;object-fit:cover;transition:transform .9s var(--ease)}.cfi:hover img{transform:scale(1.04)}
.cfi figcaption{padding:20px 22px;display:flex;align-items:flex-end;justify-content:space-between;gap:14px;color:var(--ink);background:var(--card)}
.cfi .tag{display:inline-block;padding:4px 10px;border-radius:999px;background:var(--bg2);border:1px solid var(--line);color:var(--ink);font-size:11.5px;font-weight:600;margin-bottom:8px}
.cfi h3{font-family:var(--serif);font-size:23px;font-weight:600;color:var(--ink)}
.cfi .pr{font-size:19px;font-weight:700;color:var(--ink);margin-top:5px;font-variant-numeric:tabular-nums}.cfi .pr span{font-size:13px;font-weight:400;color:var(--muted)}
@media (max-width:900px){.cf{grid-template-columns:1fr}}

/* ---------- visa hub preview ---------- */
.flg{display:inline-block;flex:none;width:30px;height:20px;border-radius:4px;overflow:hidden;box-shadow:0 0 0 1px rgba(20,24,16,.12);background:var(--bg2)}.flg svg{display:block;width:100%;height:100%}
.t-free{--tc:var(--t-free)}.t-arr{--tc:var(--t-arr)}.t-ev{--tc:var(--t-ev)}.t-emb{--tc:var(--t-emb)}
.hv-g{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1.55fr);gap:24px;align-items:stretch}
.hvc{display:flex;flex-direction:column;padding:24px;border-radius:24px;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh)}
.hvc-h small{font-size:11px;font-weight:600;letter-spacing:.15em;color:var(--red)}
.hvc-h h3{font-size:clamp(24px,2.2vw,30px);margin:6px 0 16px}
.hvc-c{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.hvc-c button{display:grid;justify-items:center;gap:6px;padding:10px 4px;border-radius:14px;border:1px solid var(--line);background:var(--bg);font-size:12.5px;font-weight:500;transition:border-color .2s,background .2s,transform .2s}
.hvc-c button:hover{border-color:var(--forest);transform:translateY(-1px)}
.hvc-c button[aria-checked=true]{border-color:var(--red);background:rgba(196,30,58,.05);box-shadow:0 0 0 2px rgba(196,30,58,.12)}
.hvc-c .flg{width:28px;height:28px;border-radius:50%}
.hvc-s{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:13.5px;color:var(--muted)}
.hvc-s select{flex:1;height:42px;padding:0 32px 0 12px;border-radius:12px;border:1px solid var(--line2);background:var(--card) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%235e5c50' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3C/svg%3E") right 10px center/14px no-repeat;color:var(--ink);font:14px var(--sans);appearance:none;cursor:pointer}
.hvr{display:grid;grid-template-columns:92px minmax(0,1fr);gap:14px;align-items:center;margin-top:18px;padding-top:18px;border-top:1px dashed var(--line2)}
.hvr b{display:block;font:600 20px/1.2 var(--serif);color:var(--tc)}
.hvr p{margin:5px 0 0;font-size:14px;color:var(--muted);line-height:1.5}
.hvf{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 0}
.hvf div{padding:11px 13px;border-radius:14px;background:var(--bg2)}
.hvf dt{font-size:11.5px;color:var(--muted)}.hvf dd{margin:2px 0 0;font-size:14px;font-weight:600}
.hva{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:auto;padding-top:18px}
.hva .btn{--bh:42px;padding:0 18px;font-size:14px}
.vst{display:block;width:92px;height:92px;color:var(--tc);overflow:visible;transform:rotate(-10deg)}
.vst g{filter:url(#ink)}.vst circle{fill:none;stroke:currentColor}.vst .o{stroke-width:3.2}.vst .i{stroke-width:1.2}
.vst text{fill:currentColor;font-family:var(--sans);font-weight:700;text-anchor:middle}.vst .rt{font-size:9.6px;letter-spacing:1.6px}.vst .bt{font-size:15px}.vst .st{font-size:7.6px;letter-spacing:1.2px;font-weight:600}

.vz-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px}
.vz{border-radius:22px;overflow:hidden;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);display:flex;flex-direction:column;transition:transform .3s var(--ease),box-shadow .3s}
.vz:hover{transform:translateY(-4px);box-shadow:var(--sh-lg)}
.vz figure{margin:0;position:relative;aspect-ratio:16/9;overflow:hidden;background:var(--bg2)}
.vz figure img{width:100%;height:100%;object-fit:cover;transition:transform .8s var(--ease)}.vz:hover figure img{transform:scale(1.04)}
.vchip{position:absolute;left:14px;top:14px;display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 12px 0 8px;border-radius:9px;background:var(--c);color:#fff;font-size:11.5px;font-weight:600;letter-spacing:.1em}
.vchip svg{width:24px;height:16px;border-radius:2px}
.vz-b{padding:18px 20px;display:flex;flex-direction:column;flex:1}
.vz-b small{font-size:13px;color:var(--muted)}
.vz-b h3{font-size:21px;line-height:1.22;margin:6px 0 8px}
.vz-b p{margin:0 0 14px;color:var(--muted);font-size:14.5px;line-height:1.5}
.vz-f{margin-top:auto;padding-top:12px;border-top:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;gap:10px}
.vz-f .src{display:inline-flex;align-items:center;gap:5px;font-size:12.5px;color:var(--muted);text-decoration:underline;text-underline-offset:3px;overflow:hidden}
.vz-f .src span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.vz-f .src .ico{width:13px;height:13px}
.vz-f .vgo{display:inline-flex;align-items:center;gap:5px;font-size:13.5px;font-weight:500;color:var(--red);white-space:nowrap}
.vz-f .vgo .ico{width:14px;height:14px}
.vz-note{display:flex;gap:8px;align-items:center;font-size:13.5px;color:var(--muted);margin:20px 0 0}
.vz-note .ico{width:16px;height:16px;color:var(--olive)}
@media (max-width:1020px){.hv-g{grid-template-columns:1fr}}
@media (max-width:640px){.vz-grid{grid-template-columns:1fr}}

/* ---------- services + steps + plan banner ---------- */
.srv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.srv{position:relative;padding:26px;border-radius:22px;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);display:flex;flex-direction:column;cursor:pointer;transition:transform .3s var(--ease),border-color .25s,box-shadow .3s}
.srv:hover{transform:translateY(-4px);border-color:var(--line2);box-shadow:var(--sh-lg)}
.srv-top{display:flex;align-items:center;justify-content:space-between;margin-bottom:20px}
.srv-ic{width:46px;height:46px;border-radius:14px;background:var(--bg2);border:1px solid var(--line);color:var(--ink);display:grid;place-items:center;transition:background .25s,color .25s,border-color .25s}
.srv:hover .srv-ic{background:var(--ink);border-color:var(--ink);color:#fff}
.srv-ic .ico{width:22px;height:22px}
.srv-tag{font-size:12px;font-weight:500;color:var(--muted);padding:4px 10px;border-radius:999px;background:var(--bg2)}
.srv h3{font-family:var(--serif);font-size:23px;margin-bottom:8px}
.srv p{margin:0 0 20px;color:var(--muted);font-size:15px;line-height:1.55}
.srv-go{margin-top:auto;display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:500;color:var(--ink);transition:color .2s}
.srv:hover .srv-go{color:var(--red)}
.srv-go .ico{width:15px;height:15px;transition:transform .25s var(--ease)}
.srv:hover .srv-go .ico{transform:translateX(3px)}
@media (max-width:940px){.srv-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:580px){.srv-grid{grid-template-columns:1fr}}

.steps-wrap{margin-top:clamp(44px,6vw,76px);padding-top:clamp(40px,5vw,64px);border-top:1px solid var(--line)}
.steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px;margin-top:26px}
.stp{padding:24px;border-radius:20px;background:var(--card);border:1px solid var(--line);transition:transform .3s var(--ease),border-color .25s,box-shadow .3s}
.stp:hover{transform:translateY(-3px);border-color:var(--line2);box-shadow:var(--sh)}
.stp-n{font-family:var(--serif);font-size:28px;font-weight:500;color:var(--gold);line-height:1;margin-bottom:14px;display:block}
.stp h3{font-family:var(--sans);font-size:17px;font-weight:600;margin-bottom:6px}
.stp p{margin:0;font-size:14.5px;color:var(--muted);line-height:1.5}
@media (max-width:900px){.steps{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.steps{grid-template-columns:1fr}}

.plan-band{margin-top:clamp(36px,4.5vw,56px);padding:clamp(26px,3.2vw,40px) clamp(26px,3.6vw,44px);border-radius:24px;background:var(--bg2);border:1px solid var(--line);color:var(--ink);display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}
.plan-band h3{font-size:clamp(24px,2.4vw,32px);color:var(--ink)}
.plan-band p{margin:6px 0 0;color:var(--muted);font-size:15.5px;max-width:52ch}
.plan-actions{display:flex;gap:10px;flex-wrap:wrap}

/* ---------- about + my trips + telegram ---------- */
.ab{display:grid;grid-template-columns:1fr 1.05fr;border-radius:26px;overflow:hidden;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh)}
.ab-media{position:relative;min-height:420px;background:var(--bg2)}
.ab-media img.main{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ab-inset{position:absolute;right:20px;bottom:20px;width:154px;border-radius:16px;overflow:hidden;border:3px solid #fff;box-shadow:var(--sh-lg);background:#fff}
.ab-inset img{width:100%;aspect-ratio:4/3;object-fit:cover}
.ab-inset span{display:block;padding:6px 10px;font-size:11.5px;font-weight:600;color:var(--ink);background:#fff;border-top:1px solid var(--line)}
.ab-c{padding:clamp(28px,4.2vw,56px)}
.ab-c h2{font-size:clamp(30px,3vw,42px);margin:14px 0 16px;color:var(--ink)}
.ab-c p{color:var(--muted);margin:0 0 24px;max-width:48ch;font-size:16px}
.pillars{display:grid;grid-template-columns:1fr 1fr;gap:14px;border-top:1px solid var(--line);margin-top:26px;padding-top:24px}
.pil{display:flex;gap:10px;align-items:flex-start}
.pil .ico{color:var(--ink);margin-top:2px}
.pil b{display:block;font-size:14.5px;font-weight:600;color:var(--ink)}
.pil small{display:block;font-size:13px;color:var(--muted);line-height:1.4;margin-top:2px}
@media (max-width:880px){.ab{grid-template-columns:1fr}.ab-media{min-height:280px}.pillars{grid-template-columns:1fr}}

/* my trips + telegram (crisp white cards + warm cream accents) */
.portal-grid{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:24px;align-items:stretch;margin-top:clamp(32px,4vw,48px)}
.mt-card{border-radius:26px;padding:clamp(28px,3.6vw,44px);background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);display:grid;grid-template-columns:minmax(0,1fr) minmax(240px,.92fr);gap:28px;align-items:center}
.mt-card h3{font-size:clamp(28px,2.8vw,38px);margin:12px 0 12px;color:var(--ink)}
.mt-card h3 em{font-style:italic;font-weight:500;color:var(--red)}
.mt-card p{color:var(--muted);margin:0 0 24px;font-size:15.5px}
.mt-pts{display:grid;gap:8px;margin-top:22px;font-size:14px;color:var(--ink)}
.mt-pts span{display:flex;align-items:center;gap:8px}
.mt-pts .ico{width:16px;height:16px;color:var(--t-free)}

.pass{border-radius:20px;background:var(--card);border:1px solid var(--line);box-shadow:var(--sh);overflow:hidden}
.pass-top{padding:16px 18px;background:var(--bg2);color:var(--ink);border-bottom:1px solid var(--line);display:flex;justify-content:space-between;align-items:center}
.pass-top small{display:block;font-size:10.5px;font-weight:600;letter-spacing:.14em;color:var(--muted);text-transform:uppercase}
.pass-top b{font-family:var(--serif);font-size:19px;font-weight:600;color:var(--ink)}
.pass-code{padding:4px 9px;border-radius:8px;background:var(--card);border:1px solid var(--line);color:var(--ink);font-size:12px;font-weight:600;letter-spacing:.08em}
.pass-body{padding:16px 18px;display:grid;gap:12px}
.pass-row{display:flex;justify-content:space-between;align-items:center;font-size:13.5px;padding-bottom:10px;border-bottom:1px dashed var(--line)}
.pass-row:last-child{border-bottom:0;padding-bottom:0}
.pass-row span{color:var(--muted)}
.pass-row b{color:var(--ink);font-weight:600}
.pass-st{display:inline-flex;align-items:center;gap:6px;font-weight:600;color:var(--t-free);font-size:13px}
.pass-st.ev{color:var(--t-ev)}

.tg-card{border-radius:26px;padding:clamp(26px,3vw,34px);background:var(--card);color:var(--ink);display:flex;flex-direction:column;border:1px solid var(--line);box-shadow:var(--sh)}
.tg-h{display:flex;align-items:center;gap:14px}
.tg-ic{width:46px;height:46px;border-radius:14px;background:#e0f2fe;color:#0284c7;border:1px solid #bae6fd;display:grid;place-items:center;flex:none}
.tg-ic .ico{width:22px;height:22px}
.tg-h b{display:block;font-size:18px;font-weight:600;color:var(--ink)}
.tg-h small{font-size:13.5px;color:var(--muted)}
.tg-feed{list-style:none;margin:20px 0;padding:0;display:grid;gap:10px}
.tg-feed li{display:flex;gap:12px;align-items:center;padding:11px;border-radius:14px;background:var(--bg2);border:1px solid var(--line);cursor:pointer;transition:border-color .2s,background .2s}
.tg-feed li:hover{border-color:var(--line2);background:#f4f0e8}
.tg-feed img{width:46px;height:46px;border-radius:10px;object-fit:cover;flex:none}
.tg-feed b{display:block;font-size:14px;font-weight:600;color:var(--ink)}
.tg-feed span{display:block;font-size:12.5px;color:var(--muted);line-height:1.35;margin-top:2px}
.tg-foot{margin-top:auto;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.tg-foot .btn{background:var(--ink);color:#fff;--bh:44px}
.tg-foot .btn:hover{background:#232a3a}
.tg-foot small{font-size:13px;color:var(--muted)}
@media (max-width:1020px){.portal-grid{grid-template-columns:1fr}}
@media (max-width:700px){.mt-card{grid-template-columns:1fr}}

/* ---------- footer (warm editorial cream + high-contrast navy ink) ---------- */
.ft{position:relative;overflow:hidden;background:var(--bg2);color:var(--ink);border-top:1px solid var(--line);padding:clamp(54px,6vw,84px) 0 30px}
.ft-g{display:grid;grid-template-columns:1.6fr repeat(4,minmax(0,1fr));gap:30px;position:relative;z-index:1}
.ft h2{font-size:clamp(30px,3vw,42px);color:var(--ink);margin-bottom:20px;line-height:1.12}
.sub{display:flex;gap:10px;flex-wrap:wrap;max-width:420px}
.sub input{flex:1 1 200px;height:46px;padding:0 18px;border-radius:999px;border:1px solid var(--line2);background:var(--card);color:var(--ink);font:15.5px var(--sans);outline:0;transition:border-color .25s}
.sub input:focus{border-color:var(--ink)}
.sub input::placeholder{color:var(--muted)}
.sub input.bad{border-color:var(--red)}
.sub .btn{background:var(--ink);color:#fff}
.sub .btn:hover{background:#232a3a}
.sub-msg{font-size:13.5px;min-height:20px;margin-top:10px;color:var(--muted)}
.ft h4{margin:6px 0 14px;font-size:13px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink)}
.ft ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.ft li,.ft li a{font-size:14.5px;color:var(--muted);transition:color .2s}
.ft li a:hover{color:var(--ink)}
.ft-b{position:relative;z-index:1;display:flex;justify-content:space-between;align-items:center;gap:16px;border-top:1px solid var(--line);margin-top:clamp(44px,6vw,76px);padding-top:22px;font-size:13.5px;color:var(--muted);flex-wrap:wrap}
.wm{position:absolute;left:0;right:0;bottom:-.16em;font:600 clamp(100px,18vw,280px)/1 var(--serif);color:rgba(20,24,33,.035);white-space:nowrap;text-align:right;padding-right:2vw;pointer-events:none}
@media (max-width:920px){.ft-g{grid-template-columns:1fr 1fr}.ft-g>:first-child{grid-column:1/-1}}

/* ---------- modal, drawer & toast ---------- */
.ov{position:fixed;inset:0;z-index:80;display:grid;place-items:center;padding:16px;background:rgba(20,24,33,.48);backdrop-filter:blur(6px);opacity:0;visibility:hidden;transition:.3s var(--ease)}
.ov.on{opacity:1;visibility:visible}
.md{position:relative;width:min(560px,100%);max-height:calc(100svh - 32px);overflow:auto;border-radius:24px;background:#fff;border:1px solid var(--line);color:var(--ink);box-shadow:0 36px 76px -28px rgba(20,24,33,.36);transform:translateY(20px) scale(.98);transition:transform .35s var(--ease)}
.ov.on .md{transform:none}
.md-h{position:relative;height:175px;overflow:hidden;background:var(--bg2)}
.md-h img{width:100%;height:100%;object-fit:cover}
.md-h::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 32%,rgba(20,24,33,.76))}
.md-h h3{position:absolute;z-index:1;left:24px;bottom:18px;right:60px;color:#fff;font-family:var(--serif);font-size:26px;line-height:1.15}
.md-h small{display:block;font-family:var(--sans);font-size:13.5px;opacity:.9;font-weight:400;margin-top:4px}
.md-b{padding:22px 24px 24px}.md-b>p{margin:0 0 16px;color:var(--muted);font-size:15px}
.x{position:absolute;z-index:3;right:14px;top:14px;width:38px;height:38px;border-radius:50%;background:rgba(255,255,255,.94);border:1px solid var(--line);color:var(--ink);display:grid;place-items:center;transition:transform .25s var(--ease)}
.x:hover{transform:rotate(90deg)}
.md-inc{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;list-style:none;margin:0 0 18px;padding:14px 8px;border-radius:14px;background:var(--bg2);border:1px solid var(--line)}
.md-inc li{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
.md-inc svg{width:19px;height:19px;fill:none;stroke:var(--ink);stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round}
.md-inc small{font-size:11px;color:var(--muted);line-height:1.2}
.md-hl{list-style:none;margin:0 0 18px;padding:0;display:grid;gap:6px;font-size:14px;color:var(--ink)}
.md-hl li{display:flex;align-items:center;gap:8px}.md-hl .ico{width:15px;height:15px;color:var(--t-free)}
.fg{display:grid;grid-template-columns:1fr 1fr;gap:12px}.fg .w{grid-column:1/-1}
.fl{display:grid;gap:6px;font-size:13px;font-weight:500;color:var(--ink)}
.fl input,.fl select{height:46px;padding:0 14px;border-radius:12px;border:1px solid var(--line);background:var(--bg2);color:var(--ink);font:15.5px var(--sans);outline:0;width:100%}
.fl input:focus,.fl select:focus{border-color:var(--ink);background:#fff}
.stepper{display:flex;align-items:center;height:46px;border-radius:12px;border:1px solid var(--line);background:var(--bg2)}
.stepper button{width:46px;height:100%;font-size:19px;color:var(--ink)}.stepper b{flex:1;text-align:center;font-weight:600;color:var(--ink)}
.tot{display:flex;justify-content:space-between;align-items:baseline;margin:18px 0;padding-top:16px;border-top:1px dashed var(--line)}
.tot b{font-size:22px;color:var(--ink);font-variant-numeric:tabular-nums}
.md-actions{display:flex;gap:10px;flex-wrap:wrap}
.md-actions .btn.red{flex:1}
.done{text-align:center;padding:8px 0}
.done svg.big{width:56px;height:56px;color:var(--t-free);margin:0 auto 10px}
.done pre{text-align:left;white-space:pre-wrap;background:var(--bg2);border:1px solid var(--line);padding:14px;border-radius:12px;font:13.5px/1.5 var(--sans);margin:14px 0}
.done .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}

.dr{position:fixed;z-index:85;top:0;right:0;bottom:0;width:min(390px,100%);background:#fff;border-left:1px solid var(--line);box-shadow:-24px 0 60px -24px rgba(20,24,33,.24);transform:translateX(105%);transition:transform .4s var(--ease);display:flex;flex-direction:column}
.dr.on{transform:none}
.dr header{display:flex;justify-content:space-between;align-items:center;padding:22px 22px 14px;border-bottom:1px solid var(--line)}
.dr h3{font-size:24px;color:var(--ink)}.dr .x{position:static;background:var(--bg2)}
.dr ul{list-style:none;margin:0;padding:16px 22px;overflow:auto;display:grid;gap:12px}
.dr li{display:flex;gap:12px;align-items:center;padding:10px;border-radius:14px;background:var(--bg2);border:1px solid var(--line);cursor:pointer}
.dr li img{width:68px;height:54px;border-radius:10px;object-fit:cover}
.dr li small{display:block;color:var(--muted);font-size:13px}
.dr .empty{color:var(--muted);font-size:14.5px}

.toast{position:fixed;z-index:95;left:50%;bottom:24px;translate:-50% 0;visibility:hidden;padding:12px 18px;border-radius:14px;background:var(--ink);color:#fff;font-size:14px;box-shadow:0 18px 36px -18px rgba(20,24,33,.45);transform:translateY(calc(100% + 40px));transition:transform .35s var(--ease),visibility .35s;max-width:calc(100% - 32px)}
.toast.on{transform:none;visibility:visible}
</style>
</head>
<body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<defs><filter id="ink" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.5" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter></defs>
<symbol id="logo2" viewBox="0 0 40 40"><path d="m20 9.5 2.6 7.9 7.9 2.6-7.9 2.6L20 30.5l-2.6-7.9L9.5 20l7.9-2.6z" fill="#8f1428" transform="rotate(45 20 20)"/><path d="M20 1.5 23.6 16.4 38.5 20 23.6 23.6 20 38.5 16.4 23.6 1.5 20 16.4 16.4z" fill="#c41e3a"/><path d="M20 1.5 23.6 16.4 20 20zM38.5 20 23.6 23.6 20 20zM20 38.5 16.4 23.6 20 20zM1.5 20 16.4 16.4 20 20z" fill="#e2566d"/></symbol>
<symbol id="i-right" viewBox="0 0 24 24"><path d="M5 12h14m-5-5 5 5-5 5"/></symbol>
<symbol id="i-left" viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></symbol>
<symbol id="i-chev" viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6"/></symbol>
<symbol id="i-down" viewBox="0 0 24 24"><path d="m6 9.5 6 6 6-6"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
<symbol id="i-menu" viewBox="0 0 24 24"><path d="M4 8h16M4 16h16"/></symbol>
<symbol id="i-heart" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10C19.5 15.6 12 20 12 20z"/></symbol>
<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></symbol>
<symbol id="i-tag" viewBox="0 0 24 24"><path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle cx="8.5" cy="8.5" r="1.6"/></symbol>
<symbol id="i-cal" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3v4M15.5 3v4M8 14h2M12 14h2M8 17h2"/></symbol>
<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c0-3 2.5-5.2 5.5-5.2s5.5 2.2 5.5 5.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M16 13.8c2.6 0 4.5 2 4.5 4.7"/></symbol>
<symbol id="i-plane" viewBox="0 0 24 24"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/></symbol>
<symbol id="i-pass" viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/></symbol>
<symbol id="i-bed" viewBox="0 0 24 24"><path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.8"/></symbol>
<symbol id="i-car" viewBox="0 0 24 24"><path d="M4 16v-3.5L6 7.5h12l2 5V16M4 16h16M4 16v2.5h3V16M17 16v2.5h3V16"/><circle cx="8" cy="13" r=".8"/><circle cx="16" cy="13" r=".8"/></symbol>
<symbol id="i-compass" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.4 4.8-5"/></symbol>
<symbol id="i-bag" viewBox="0 0 24 24"><rect x="4" y="7.5" width="16" height="12.5" rx="2"/><path d="M9 7.5V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5v2M9 7.5v12.5M15 7.5v12.5"/></symbol>
<symbol id="i-card" viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10.5h18"/></symbol>
<symbol id="i-file" viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24"><rect x="6.5" y="2.5" width="11" height="19" rx="2.2"/><path d="M11 18.2h2"/></symbol>
<symbol id="i-send" viewBox="0 0 24 24"><path d="M21 3 3 10.5l7 2.5 2.5 7zM10 13l5.5-5.5"/></symbol>
<symbol id="i-copy" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></symbol>
<symbol id="i-ext" viewBox="0 0 24 24"><path d="M14 4.5h5.5V10M19.5 4.5 11 13M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/></symbol>
<symbol id="i-guide" viewBox="0 0 24 24"><circle cx="12" cy="7" r="3.5"/><path d="M5 21v-1.5a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5V21M12 14.5l-1.5 3 1.5 3.5 1.5-3.5z"/></symbol>
<symbol id="i-meal" viewBox="0 0 24 24"><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M16.5 3c-1.9 1-3 3.4-3 6.5h3V21M16.5 3v18"/></symbol>
<symbol id="i-ship" viewBox="0 0 24 24"><path d="M3 18c1.5 1.2 3 1.2 4.5 0s3-1.2 4.5 0 3 1.2 4.5 0 3-1.2 4.5 0M5 15l-1.5-4h17L19 15M7 11V7h10v4M12 7V4"/></symbol>
<symbol id="i-binoc" viewBox="0 0 24 24"><circle cx="6.5" cy="15.5" r="3.5"/><circle cx="17.5" cy="15.5" r="3.5"/><path d="M10 15.5h4M4 14l2-8h3l1 6M20 14l-2-8h-3l-1 6"/></symbol>
<symbol id="i-badge" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M10 4V2.5h4V4M9 16h6"/><circle cx="12" cy="10.5" r="2.4"/></symbol>
<symbol id="i-beach" viewBox="0 0 24 24"><path d="M3 20h18M12.5 20 9 9.5M3.5 10.5a8.5 8.5 0 0 1 15.5-3z"/><path d="M9 9.5c1-2.5 3.5-4 6-4.5"/></symbol>
<symbol id="i-sun2" viewBox="0 0 24 24"><circle cx="12" cy="9" r="3.5"/><path d="M12 2.5v1.5M5.5 9H4M20 9h-1.5M7.2 4.2l1 1M16.8 4.2l-1 1M3 19c3-3 6-3 9-1s6 2 9-1"/></symbol>
</svg>

<!-- ===================== HEADER ===================== -->
<header class="nav" id="nav">
  <div class="wrap nav-in">
    <a class="brand" href="#top" aria-label="Four Winds home">
      <svg class="star"><use href="#logo2"/></svg>
      <span><b>FOUR WINDS</b><small>Addis Ababa · Travel</small></span>
    </a>
    <nav class="links" aria-label="Primary">
      <a href="${routes.journeys}">Journeys</a>
      <a href="${routes.flights}">Flights</a>
      <a href="${routes.visa}">Visa Hub</a>
      <a href="${routes.canton}">Canton Fair</a>
      <a href="${routes.plan}">Plan a trip</a>
      <a href="${routes.about}">About</a>
    </nav>
    <div class="nav-tools">
      <a class="mt-lnk" href="${routes.myTrips}"><svg class="ico"><use href="#i-bag"/></svg>My Trips</a>
      <button class="tb" id="navSaved" aria-label="Saved trips"><svg class="ico"><use href="#i-heart"/></svg><span class="badge" id="savedCount">0</span></button>
      <a class="btn red" href="${routes.flights}">Book a flight<svg class="ico mv"><use href="#i-right"/></svg></a>
      <button class="tb burger" id="burger" aria-label="Open menu" aria-expanded="false"><svg class="ico"><use href="#i-menu"/></svg></button>
    </div>
  </div>
  <div class="mnav" id="mnav">
    <a href="${routes.journeys}">Journeys</a>
    <a href="${routes.flights}">Flights</a>
    <a href="${routes.visa}">Visa Hub</a>
    <a href="${routes.canton}">Canton Fair 2027</a>
    <a href="${routes.plan}">Plan a trip</a>
    <a href="${routes.about}">About Four Winds</a>
    <button type="button" id="mSaved">Saved trips</button>
    <div class="m-cta">
      <a class="btn ghost" href="${routes.myTrips}">My Trips</a>
      <a class="btn red" href="${routes.flights}">Book a flight</a>
    </div>
  </div>
</header>

<!-- ===================== HERO ===================== -->
<section class="hero" id="top">
  <div class="hero-stage">
    <div class="wrap hero-body">
      <div class="hero-copy">
        <span class="eyebrow gold"><i></i>Addis Ababa · Travel Concierge</span>
        <h1>Curated journeys from Addis Ababa <em>to the world.</em></h1>
        <p>Flights, visas, hand-picked hotels and guided itineraries — arranged by one Addis Ababa team, with clear written quotes before you pay.</p>
        <div class="hero-cta">
          <a class="btn red" href="#departing">Explore departures<svg class="ico mv"><use href="#i-right"/></svg></a>
          <a class="btn glass" href="${routes.plan}">Plan a custom trip</a>
        </div>
      </div>

      <div class="hero-media">
        <img src="/site/img/g-dubai.webp" alt="Golden-hour skyline view from a Four Winds international destination">
        <article class="next-card" id="hUp" tabindex="0" aria-label="Next group departure">
          <div class="next-top">
            <span>Next Group Departure</span>
            <span class="next-live"><i></i>Live seats</span>
          </div>
          <div class="next-row">
            <img id="upI" src="/site/img/j-uae.webp" alt="">
            <div>
              <b id="upN">UAE Circuit</b>
              <div class="next-meta">
                <span id="upD"><svg class="ico"><use href="#i-cal"/></svg>20 Dec departure</span>
                <span id="upS"><svg class="ico"><use href="#i-users"/></svg>24 seats left</span>
              </div>
            </div>
            <span class="next-go" aria-hidden="true"><svg class="ico"><use href="#i-chev"/></svg></span>
          </div>
        </article>
      </div>
    </div>

    <div class="wrap dock-wrap">
      <div class="dtabs" role="tablist" aria-label="What are you searching for?">
        <button type="button" role="tab" aria-selected="true" aria-controls="dock" data-dk="dock">Journeys</button>
        <button type="button" role="tab" aria-selected="false" aria-controls="dkFly" data-dk="dkFly">Flights</button>
        <button type="button" role="tab" aria-selected="false" aria-controls="dkVisa" data-dk="dkVisa">Visa check</button>
      </div>

      <form class="dock" id="dock" aria-label="Find journeys">
        <div class="df" data-f="region"><button type="button" class="df-b" aria-haspopup="listbox" aria-expanded="false"><svg class="ico"><use href="#i-pin"/></svg><span class="v"><small>Where to?</small><b>All regions</b></span><svg class="ico cv"><use href="#i-down"/></svg></button><div class="df-p" role="listbox"></div></div>
        <div class="df" data-f="style"><button type="button" class="df-b" aria-haspopup="listbox" aria-expanded="false"><svg class="ico"><use href="#i-tag"/></svg><span class="v"><small>Style</small><b>All journeys</b></span><svg class="ico cv"><use href="#i-down"/></svg></button><div class="df-p" role="listbox"></div></div>
        <div class="df" data-f="when"><button type="button" class="df-b" aria-haspopup="listbox" aria-expanded="false"><svg class="ico"><use href="#i-cal"/></svg><span class="v"><small>When</small><b>Any month</b></span><svg class="ico cv"><use href="#i-down"/></svg></button><div class="df-p" role="listbox"></div></div>
        <div class="df" data-f="trav"><button type="button" class="df-b" aria-haspopup="dialog" aria-expanded="false"><svg class="ico"><use href="#i-users"/></svg><span class="v"><small>Travellers</small><b>2 travellers</b></span><svg class="ico cv"><use href="#i-down"/></svg></button><div class="df-p"><div class="stepper"><span>Travellers</span><button type="button" data-tv="-1" aria-label="Fewer travellers">−</button><b id="tvN">2</b><button type="button" data-tv="1" aria-label="More travellers">+</button></div></div></div>
        <button class="btn red" id="find" type="submit">Find journeys<svg class="ico mv"><use href="#i-right"/></svg></button>
      </form>

      <form class="dock" id="dkFly" aria-label="Search flights" hidden autocomplete="off">
        <label class="dfx"><small>From</small><input name="from" value="Addis Ababa (ADD)" list="dkAp"></label>
        <label class="dfx w"><small>To</small><input name="to" placeholder="City or airport" list="dkAp" required></label>
        <label class="dfx d"><small>Depart</small><input name="dep" type="date" required></label>
        <label class="dfx d"><small>Return</small><input name="ret" type="date"></label>
        <label class="dfx n"><small>Travellers</small><select name="pax"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option><option>6</option><option>7</option><option>8</option><option>9</option></select></label>
        <button class="btn red" type="submit">Search flights<svg class="ico mv"><use href="#i-right"/></svg></button>
        <datalist id="dkAp"></datalist>
      </form>

      <form class="dock" id="dkVisa" aria-label="Check a visa" hidden>
        <label class="dfx w"><small>Destination (Ethiopian passport)</small><select name="to" id="dkVs"></select></label>
        <div class="dvr" id="dkVr" aria-live="polite"><svg class="ico"><use href="#i-pass"/></svg><span>Pick a country to see current entry requirements.</span></div>
        <button class="btn red" type="submit">Full visa guide<svg class="ico mv"><use href="#i-right"/></svg></button>
      </form>
    </div>
  </div>
</section>

<div class="trust" aria-label="Four Winds commitments">
  <div class="wrap trust-in">
    <div class="trust-item"><svg class="ico"><use href="#i-file"/></svg><span><b>Written quotes</b> before you pay</span></div>
    <div class="trust-item"><svg class="ico"><use href="#i-card"/></svg><span>Pay in <b>ETB via Telebirr &amp; bank</b></span></div>
    <div class="trust-item"><svg class="ico"><use href="#i-phone"/></svg><span>Dedicated <b>Addis Ababa advisors · 8283</b></span></div>
    <div class="trust-item"><svg class="ico"><use href="#i-bag"/></svg><span>Live tracking in <b>My Trips</b></span></div>
  </div>
</div>

<!-- ===================== DEPARTING SOON ===================== -->
<section class="sec" id="departing">
  <div class="wrap sec-h rv">
    <div>
      <span class="eyebrow"><i></i>Curated Departures</span>
      <h2>Departing soon</h2>
      <p>All-in packages priced per person in ETB, with your written quote confirming every flight, hotel and visa detail.</p>
    </div>
    <div class="sec-actions">
      <a class="lnk" href="${routes.journeys}">View all journeys<svg class="ico"><use href="#i-right"/></svg></a>
      <button class="btn ghost" type="button" data-open="advisor">Custom dates?</button>
    </div>
  </div>
  <div class="wrap fbar" id="fbar" aria-live="polite"></div>
  <div class="rail-w">
    <button class="nb p" id="prev" aria-label="Previous journeys"><svg class="ico"><use href="#i-left"/></svg></button>
    <div class="rail" id="rail" tabindex="0" aria-label="Departing soon journeys"></div>
    <button class="nb n" id="next" aria-label="Next journeys"><svg class="ico"><use href="#i-chev"/></svg></button>
  </div>
</section>

<!-- ===================== INTERACTIVE ROUTE MAP ===================== -->
<section class="sec alt" id="explore">
  <div class="wrap ex" id="ex">
    <div class="ex-t rv">
      <span class="eyebrow"><i></i>From Addis Ababa</span>
      <h2>Explore our routes across the globe</h2>
      <p>Select any destination to preview flight times from Bole International Airport, live pricing and curated itineraries.</p>
      <div class="ex-btns">
        <a class="btn dark" href="${routes.explore}">Open full map<svg class="ico mv"><use href="#i-right"/></svg></a>
        <button class="btn ghost" type="button" id="tour">Play route tour</button>
      </div>
    </div>
    <article class="fc rv" style="--d:.08s" id="fc" tabindex="0" aria-live="polite">
      <div class="fc-img">
        <img class="im" src="/site/img/g-dubai.webp" alt=""><img class="im out" alt="">
        <span class="fc-chip" id="fcChip">5 Nights</span>
        <button class="heart" id="fcHeart" aria-pressed="false" aria-label="Save trip"><svg><use href="#i-heart"/></svg></button>
      </div>
      <div class="fc-b">
        <div>
          <h3 id="fcT">Dubai &amp; Middle East</h3>
          <small id="fcS">United Arab Emirates</small>
          <div class="pr" id="fcP">99,999 ETB <span>per person</span></div>
        </div>
        <span class="go" aria-hidden="true"><svg class="ico"><use href="#i-right"/></svg></span>
      </div>
    </article>
    <div class="map rv" style="--d:.16s" id="map">
      <svg id="mapSvg" viewBox="150 20 840 1060" role="img" aria-label="Routes from Addis Ababa to Europe, Middle East, Africa and Asia"></svg>
      <span class="mlabel" id="mlabel">Dubai</span>
    </div>
    <div class="ths rv" style="--d:.22s" id="ths"></div>
  </div>
</section>

<!-- ===================== CANTON FAIR SPOTLIGHT ===================== -->
<section class="sec" id="canton">
  <div class="wrap">
    <div class="cf rv">
      <div>
        <span class="eyebrow gold"><i></i>Business Travel · Flagship Departure</span>
        <h2 class="fyear">Canton Fair 2027</h2>
        <p>Meet manufacturers and compare suppliers at the world’s largest trade exhibition in Guangzhou. We arrange your Chinese visa, flights, hotel near the fair and official buyer badge.</p>
        <div class="cd" id="cd" aria-live="off">
          <div><b id="cdD">00</b><small>DAYS</small></div>
          <div><b id="cdH">00</b><small>HRS</small></div>
          <div><b id="cdM">00</b><small>MIN</small></div>
          <div><b id="cdS">00</b><small>SEC</small></div>
        </div>
        <div class="ph"><span>Phase 1 · Electronics &amp; machinery</span><span id="cfSeatsLabel"><b id="seatsL">37</b> of <span id="seatsCap">40</span> seats left</span></div>
        <div class="seat" id="seat"><i></i></div>
        <div class="cf-row">
          <a class="btn red" href="${routes.canton}">Explore Canton Fair package<svg class="ico mv"><use href="#i-right"/></svg></a>
          <small>Phase 1 opens 15 April 2027, Guangzhou</small>
        </div>
      </div>
      <figure class="cfi" tabindex="0" id="cfCard">
        <div class="cfi-img"><img src="/site/img/j-canton.webp" alt="Guangzhou Canton Tower and Pearl River skyline at dusk"></div>
        <figcaption>
          <div>
            <span class="tag">Guangzhou · Canton Fair</span>
            <h3>Guangzhou Business Package</h3>
            <div class="pr" id="cfPrice">99,999 ETB <span>per person</span></div>
          </div>
          <span class="btn dark" style="--bh:40px;padding:0 16px;font-size:13.5px">Details<svg class="ico"><use href="#i-right"/></svg></span>
        </figcaption>
      </figure>
    </div>
  </div>
</section>

<!-- ===================== VISA & TRAVEL UPDATES ===================== -->
<section class="sec alt" id="visa">
  <div class="wrap">
    <div class="sec-h rv">
      <div>
        <span class="eyebrow red"><i></i>Know Before You Go</span>
        <h2>Visa &amp; travel <em>updates</em></h2>
        <p>Check entry rules for Ethiopian passport holders in one tap and track recent embassy changes before you book.</p>
      </div>
      <a class="btn dark" href="${routes.visa}">Open the Visa Hub<svg class="ico mv"><use href="#i-right"/></svg></a>
    </div>

    <div class="hv-g">
      <article class="hvc rv" aria-labelledby="hvT">
        <header class="hvc-h">
          <small>INSTANT CHECK · ETHIOPIAN PASSPORT</small>
          <h3 id="hvT">Do I need a visa?</h3>
        </header>
        <div class="hvc-c" id="hvC" role="radiogroup" aria-label="Popular destinations"></div>
        <label class="hvc-s"><span>Or any of <b id="hvN">17</b></span><select id="hvS" aria-label="All destinations"></select></label>
        <div id="hvR" aria-live="polite"></div>
      </article>
      <div class="vz-grid rv" style="--d:.1s" id="vzGrid"></div>
    </div>
    <p class="vz-note rv"><svg class="ico"><use href="#i-check"/></svg>Checked December 2026 from official sources. We re-confirm exact requirements in writing with every quote.</p>
  </div>
</section>

<!-- ===================== SERVICES + STEPS + PLANNER ===================== -->
<section class="sec" id="help">
  <div class="wrap">
    <div class="sec-h rv">
      <div>
        <span class="eyebrow"><i></i>Full-Service Concierge</span>
        <h2>How we help</h2>
        <p>Everything under one roof in Addis Ababa — from complex multi-stop flights to embassy checklists and arrival transfers.</p>
      </div>
      <button class="btn ghost" type="button" data-open="advisor">Talk to an advisor<svg class="ico mv"><use href="#i-right"/></svg></button>
    </div>
    <div class="srv-grid rv" id="srvGrid"></div>

    <div class="steps-wrap" id="steps">
      <span class="eyebrow rv"><i></i>How It Works</span>
      <h2 class="rv" style="font-size:clamp(28px,2.8vw,38px);margin-top:10px">Four calm steps to take-off</h2>
      <div class="steps">
        <div class="stp rv"><span class="stp-n">01</span><h3>Share your plan</h3><p>Browse live departures or tell us your dates, destination and travellers.</p></div>
        <div class="stp rv" style="--d:.06s"><span class="stp-n">02</span><h3>Receive a clear quote</h3><p>Your Addis Ababa advisor sends a written breakdown with flights, hotel and visa.</p></div>
        <div class="stp rv" style="--d:.12s"><span class="stp-n">03</span><h3>Pay in ETB</h3><p>Confirm securely via Telebirr, local bank transfer or at our office.</p></div>
        <div class="stp rv" style="--d:.18s"><span class="stp-n">04</span><h3>Track in My Trips</h3><p>Follow visa milestones, upload documents and access your itinerary anytime.</p></div>
      </div>
    </div>

    <div class="plan-band rv">
      <div>
        <h3>Not sure where to go yet?</h3>
        <p>Answer four quick questions about your vibe, month and budget — get matched itineraries or a bespoke proposal in 60 seconds.</p>
      </div>
      <div class="plan-actions">
        <a class="btn red" href="${routes.plan}">Build your trip<svg class="ico mv"><use href="#i-right"/></svg></a>
        <button class="btn ghost" type="button" data-open="advisor">Speak with an advisor</button>
      </div>
    </div>
  </div>
</section>

<!-- ===================== ABOUT + MY TRIPS + TELEGRAM ===================== -->
<section class="sec alt" id="about">
  <div class="wrap">
    <div class="ab rv">
      <div class="ab-media">
        <img class="main" src="/site/img/p-when.webp" alt="Curated travel maps and itinerary planning desk at Four Winds">
        <div class="ab-inset">
          <img src="/site/img/p-lal.webp" alt="Rock-hewn church of Lalibela, Ethiopia">
          <span>Rooted in Ethiopia</span>
        </div>
      </div>
      <div class="ab-c">
        <span class="eyebrow"><i></i>About Four Winds</span>
        <h2>Travel should feel effortless.</h2>
        <p>We are an Addis Ababa travel and tour agency built around personal accountability. One team coordinates your flights, prepares your visa file, vets your hotel and stays reachable until you land back home.</p>
        <a class="btn ghost" href="${routes.about}">Read our story<svg class="ico mv"><use href="#i-right"/></svg></a>
        <div class="pillars">
          <div class="pil"><svg class="ico"><use href="#i-guide"/></svg><div><b>One dedicated advisor</b><small>From first quote to safe return — no call-centre hand-offs.</small></div></div>
          <div class="pil"><svg class="ico"><use href="#i-pass"/></svg><div><b>Visa expertise</b><small>Up-to-date embassy checklists for Ethiopian passports.</small></div></div>
          <div class="pil"><svg class="ico"><use href="#i-card"/></svg><div><b>Transparent ETB quotes</b><small>Every fee written down before you commit a birr.</small></div></div>
          <div class="pil"><svg class="ico"><use href="#i-phone"/></svg><div><b>Reachable on 8283</b><small>Local Addis Ababa office plus direct Telegram support.</small></div></div>
        </div>
      </div>
    </div>

    <div class="portal-grid">
      <div class="mt-card rv">
        <div>
          <span class="eyebrow red"><i></i>Traveller Portal</span>
          <h3>Your itinerary, <em>always with you</em></h3>
          <p>Already booked with Four Winds? Sign in to My Trips with your booking code and phone to follow visa progress, upload documents and review verified payments.</p>
          <a class="btn dark" href="${routes.myTrips}">Open My Trips<svg class="ico mv"><use href="#i-right"/></svg></a>
          <div class="mt-pts">
            <span><svg class="ico"><use href="#i-check"/></svg>Live visa &amp; e-ticket status</span>
            <span><svg class="ico"><use href="#i-check"/></svg>Report bank transfers &amp; see receipts</span>
            <span><svg class="ico"><use href="#i-check"/></svg>Direct message changes to your advisor</span>
          </div>
        </div>
        <div class="pass" aria-hidden="true">
          <div class="pass-top">
            <div><small>MY TRIPS · LIVE PORTAL</small><b>UAE Circuit</b></div>
            <span class="pass-code">FW-2026</span>
          </div>
          <div class="pass-body">
            <div class="pass-row"><span>Departure</span><b>20 Dec · Bole (ADD)</b></div>
            <div class="pass-row"><span>Payment</span><span class="pass-st">● Deposit verified</span></div>
            <div class="pass-row"><span>UAE e-Visa</span><span class="pass-st ev">● In progress</span></div>
            <div class="pass-row"><span>Advisor</span><b>Hana · Addis Desk</b></div>
          </div>
        </div>
      </div>

      <aside class="tg-card rv" style="--d:.1s">
        <div class="tg-h">
          <span class="tg-ic"><svg class="ico"><use href="#i-send"/></svg></span>
          <div><b>Four Winds on Telegram</b><small>@fourwindstravel · Alerts &amp; new seats first</small></div>
        </div>
        <ul class="tg-feed">
          <li data-go="#canton"><img src="/site/img/j-canton.webp" alt=""><div><b>Canton Fair 2027 · Phase 1</b><span>Guangzhou seats open — visa, flights and hotel handled.</span></div></li>
          <li data-go="#visa"><img src="/site/img/v-thailand.webp" alt=""><div><b>Visa alert · Thailand</b><span>Entry rules updated — e-Visa + TDAC now required.</span></div></li>
          <li data-go="#departing"><img src="/site/img/g-dubai.webp" alt=""><div><b>UAE city breaks</b><span>Dubai &amp; Abu Dhabi packages departing soon from ADD.</span></div></li>
        </ul>
        <div class="tg-foot">
          <a class="btn" href="https://t.me/fourwindstravel" target="_blank" rel="noopener">Open @fourwindstravel<svg class="ico mv"><use href="#i-right"/></svg></a>
          <small>Or call 8283</small>
        </div>
      </aside>
    </div>
  </div>
</section>

<!-- ===================== FOOTER ===================== -->
<footer class="ft" id="contact">
  <div class="wm" aria-hidden="true">Four Winds</div>
  <div class="wrap ft-g">
    <div>
      <h2>Where will the<br>winds take you?</h2>
      <form class="sub" id="sub" novalidate>
        <input type="email" id="subI" placeholder="Enter your email" aria-label="Email address">
        <button class="btn" type="submit">Subscribe<svg class="ico mv"><use href="#i-right"/></svg></button>
      </form>
      <div class="sub-msg" id="subM" aria-live="polite"></div>
    </div>
    <div>
      <h4>Journeys</h4>
      <ul>
        <li><a href="${routes.journeys}">All journeys</a></li>
        <li><a href="#departing">Departing soon</a></li>
        <li><a href="${routes.canton}">Canton Fair 2027</a></li>
        <li><a href="${routes.explore}">Route map</a></li>
      </ul>
    </div>
    <div>
      <h4>Services</h4>
      <ul>
        <li><a href="${routes.flights}">Book a flight</a></li>
        <li><a href="${routes.visa}">Visa Hub</a></li>
        <li><a href="${routes.plan}">Custom trip planner</a></li>
        <li><a href="#" data-open="advisor">Talk to an advisor</a></li>
      </ul>
    </div>
    <div>
      <h4>Travellers</h4>
      <ul>
        <li><a href="${routes.myTrips}">My Trips portal</a></li>
        <li><a href="#steps">How booking works</a></li>
        <li><a href="${routes.about}">About Four Winds</a></li>
        <li><a href="${routes.v3}">Compare classic v3</a></li>
      </ul>
    </div>
    <div>
      <h4>Addis Ababa</h4>
      <ul>
        <li>Addis Ababa, Ethiopia</li>
        <li><a href="tel:8283">Hotline: 8283</a></li>
        <li><a href="https://t.me/fourwindstravel" target="_blank" rel="noopener">Telegram @fourwindstravel</a></li>
        <li><a href="#" data-open="advisor">Send an enquiry</a></li>
      </ul>
    </div>
  </div>
  <div class="wrap ft-b">
    <span>© 2026 Four Winds Travel &amp; Tour Company · Addis Ababa</span>
    <span>Prices shown in ETB · Written quote confirms every booking</span>
  </div>
</footer>

<!-- ===================== OVERLAYS ===================== -->
<div class="ov" id="ov" aria-hidden="true"><div class="md" role="dialog" aria-modal="true" aria-labelledby="mdT" id="md"></div></div>
<aside class="dr" id="dr" aria-label="Saved trips" aria-hidden="true">
  <header><h3>Saved trips</h3><button class="x" id="drX" aria-label="Close"><svg class="ico"><use href="#i-close"/></svg></button></header>
  <ul id="drL"></ul>
</aside>
<div class="toast" id="toast" role="status"></div>

${liveScriptTag}
<script>
{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n).toLocaleString('en-US');
const ic=(n,c='ico')=>\`<svg class="\${c}"><use href="#\${n}"/></svg>\`;
const ROUTES=${routesJson};
const FAIR={year:2027,start:new Date('2027-04-15T09:00:00+08:00')};
const FWS_API=window.FWS||{trips:a=>a,next:a=>a,live:{},form:async()=>({ok:false}),sub:async()=>({ok:false}),note:()=>'Copy the details below and send them to us on Telegram @fourwindstravel or call 8283.'};

/* ---------- live data (synced with cockpit via FWS) ---------- */
const TRIPS=FWS_API.trips([
  {id:'dubai',area:'Middle East',name:'Dubai',region:'Middle East · Dubai Shopping & Skyline',nights:5,price:99999,img:'/site/img/g-dubai.webp',visa:'e-Visa',tags:['City','Shopping','Beach'],href:ROUTES.detail},
  {id:'paris',area:'Europe',name:'Paris',region:'Europe · Paris Essentials',nights:4,price:78995,img:'/site/img/j-paris.webp',visa:'Schengen visa',tags:['City','Culture'],href:ROUTES.journeys+'/paris'},
  {id:'safari',area:'Africa',name:'East Africa Safari',region:'Africa · Kenya & Tanzania',nights:5,price:null,img:'/site/img/j-safari.webp',visa:'No visa (Kenya)',tags:['Safari','Nature'],href:ROUTES.journeys+'/safari'},
  {id:'singapore',area:'Asia',name:'Singapore',region:'Asia · Marina Bay & Gardens',nights:5,price:85000,img:'/site/img/j-singapore.webp',visa:'Visa-free 30d',tags:['City','Beach','Shopping'],href:ROUTES.journeys+'/singapore'},
  {id:'guangzhou',area:'Asia',name:'Canton Fair · Guangzhou',region:'Asia · Business Travel 2027',nights:null,chip:'Phase 1',price:99999,img:'/site/img/j-canton.webp',visa:'Embassy visa',tags:['Business','City','Shopping'],href:ROUTES.canton},
  {id:'zanzibar',area:'Africa',name:'Zanzibar',region:'Africa · Indian Ocean Escape',nights:null,price:null,img:'/site/img/g-beach.webp',visa:'e-Visa',tags:['Beach','Nature'],href:ROUTES.journeys+'/zanzibar'},
  {id:'abudhabi',area:'Middle East',name:'Abu Dhabi',region:'Middle East · Culture & Desert',nights:null,price:null,img:'/site/img/g-resort.webp',visa:'e-Visa',tags:['City','Culture'],href:ROUTES.journeys+'/abudhabi'}
]);
const T=Object.fromEntries(TRIPS.map(t=>[t.id,t]));
const chipOf=t=>t.chip||(t.nights?t.nights+' Nights':'Flexible');

const INC={flight:['Flights','i-plane'],hotel:['Hotel','i-bed'],lodge:['Lodge','i-bed'],resort:['Resort','i-beach'],visa:['Visa','i-pass'],visas:['Visa help','i-pass'],transfer:['Transfers','i-car'],breakfast:['Breakfast','i-meal'],meals:['All meals','i-meal'],tour:['City tour','i-compass'],guide:['Guide','i-guide'],spice:['Spice tour','i-compass'],cruise:['Cruise','i-ship'],drives:['Game drives','i-binoc'],badge:['Fair badge','i-badge'],desert:['Desert','i-sun2']};
const INCS={dubai:['flight','hotel','visa','transfer','tour'],paris:['flight','hotel','visas','cruise','breakfast'],safari:['flight','lodge','drives','meals','guide'],singapore:['flight','hotel','visas','transfer','tour'],guangzhou:['flight','hotel','visa','badge','transfer'],zanzibar:['flight','resort','transfer','breakfast','spice'],abudhabi:['flight','hotel','visa','transfer','desert']};
const HL={dubai:['Old & new Dubai city tour','Souks and flagship malls','UAE e-Visa arranged for you'],paris:['Seine river cruise','Daily breakfast included','Schengen visa file support'],safari:['Guided game drives','Full-board safari lodges','Kenya & Tanzania route'],singapore:['Marina Bay city tour','Return airport transfers','SG Arrival Card guidance'],guangzhou:['Official Canton Fair badge','Hotel close to Pazhou Complex','Phase 1 opens 15 April 2027'],zanzibar:['Beach resort with breakfast','Guided spice farm tour','Return airport transfers'],abudhabi:['Evening desert safari','Abu Dhabi city tour','UAE e-Visa arranged for you']};

/* ---------- toast & saved ---------- */
let tt;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}
let saved=new Set();try{saved=new Set(JSON.parse(localStorage.getItem('fw-saved')||'[]'))}catch{}
const persist=()=>{try{localStorage.setItem('fw-saved',JSON.stringify([...saved]))}catch{}};
function renderDrawer(){const L=$('#drL'),items=[...saved].filter(id=>T[id]);L.innerHTML=items.length?items.map(id=>\`<li data-id="\${id}"><img src="\${T[id].img}" alt=""><div><b>\${esc(T[id].name)}</b><small>\${esc(T[id].region)}</small></div></li>\`).join(''):'<p class="empty">Tap the heart on any journey to keep it here.</p>'}
function syncHearts(){$$('[data-like]').forEach(b=>b.setAttribute('aria-pressed',saved.has(b.dataset.like)));const c=$('#savedCount');c.textContent=saved.size;c.classList.toggle('on',saved.size>0);renderDrawer()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-like]');if(!b)return;e.preventDefault();e.stopPropagation();const id=b.dataset.like;saved.has(id)?saved.delete(id):saved.add(id);persist();syncHearts();toast(saved.has(id)?\`Saved \${T[id]?T[id].name:'journey'}\`:'Removed from saved')},true);

/* ---------- nav ---------- */
const nav=$('#nav');
addEventListener('scroll',()=>nav.classList.toggle('solid',scrollY>12),{passive:true});
$('#burger').addEventListener('click',e=>{const m=$('#mnav'),o=!m.classList.contains('open');m.classList.toggle('open',o);e.currentTarget.setAttribute('aria-expanded',o)});
$$('#mnav a').forEach(a=>a.addEventListener('click',()=>$('#mnav').classList.remove('open')));
const go=sel=>$(sel)?.scrollIntoView({behavior:RM?'auto':'smooth'});
$$('[data-go]').forEach(el=>el.addEventListener('click',e=>{e.preventDefault();go(el.dataset.go)}));

/* ---------- next departure card (live) ---------- */
const NEXT=FWS_API.next([
  {n:'UAE Circuit',d:'2026-12-20',img:'/site/img/j-uae.webp',s:'24 seats left',go:()=>{location.href=ROUTES.detail}},
  {n:'Canton Fair · Phase 1',d:'2027-04-15',img:'/site/img/j-canton.webp',s:'Seats limited',go:()=>{location.href=ROUTES.canton}}
]);
const nx=NEXT.map(t=>({...t,in:Math.round((Date.parse(t.d)-Date.parse(new Date(Date.now()+108e5).toISOString().slice(0,10)))/864e5)})).find(t=>t.in>=0)||NEXT[NEXT.length-1];
{
  const dt=new Date(nx.d+'T12:00:00+03:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const w=nx.in<=0?'today':nx.in===1?'tomorrow':nx.in<60?\`in \${nx.in} days\`:'';
  $('#upN').textContent=nx.n;$('#upI').src=nx.img;
  $('#upD').innerHTML=\`\${ic('i-cal')}\${dt}\${w?' · '+w:' departure'}\`;
  $('#upS').innerHTML=\`\${ic('i-users')}\${esc(nx.s)}\`;
  $('#hUp').setAttribute('aria-label','Next group departure: '+nx.n);
}
$('#hUp').addEventListener('click',()=>nx.go());
$('#hUp').addEventListener('keydown',e=>{if(e.key==='Enter')nx.go()});

/* ---------- reveal observer ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;e.target.classList.add('in');io.unobserve(e.target)}),{threshold:.12});
$$('.rv').forEach(el=>io.observe(el));

/* ---------- search dock (journeys / flights / visa) ---------- */
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const DK={region:{o:['All regions','Middle East','Europe','Africa','Asia'],i:0},style:{o:['All journeys','City','Beach','Safari','Shopping','Business','Culture'],i:0},when:{o:['Any month',...MONTHS],i:0},trav:2};
const dock=$('#dock');
function dkPop(){$$('.df',dock).forEach(df=>{const f=df.dataset.f;if(f==='trav')return;$('.df-p',df).innerHTML=DK[f].o.map((v,j)=>\`<span role="option" data-j="\${j}" aria-selected="\${j===DK[f].i}">\${esc(v)}</span>\`).join('')})}
function dkSet(f){const b=$(\`.df[data-f="\${f}"] .df-b b\`,dock);b.textContent=f==='trav'?\`\${DK.trav} traveller\${DK.trav>1?'s':''}\`:DK[f].o[DK[f].i]}
const dkClose=()=>$$('.df',dock).forEach(d=>{d.classList.remove('open');$('.df-b',d).setAttribute('aria-expanded',false)});
dkPop();
dock.addEventListener('click',e=>{
  const df=e.target.closest('.df'),tv=e.target.closest('[data-tv]');
  if(tv){DK.trav=Math.max(1,Math.min(20,DK.trav+ +tv.dataset.tv));$('#tvN').textContent=DK.trav;dkSet('trav');return}
  const op=e.target.closest('[data-j]');
  if(op&&df){DK[df.dataset.f].i=+op.dataset.j;dkPop();dkSet(df.dataset.f);dkClose();return}
  if(e.target.closest('.df-b')){const was=df.classList.contains('open');dkClose();if(!was){df.classList.add('open');$('.df-b',df).setAttribute('aria-expanded',true)}}
});
document.addEventListener('click',e=>{if(!e.target.closest('#dock .df'))dkClose()});
dock.addEventListener('submit',e=>{e.preventDefault();dkClose();applyFilter(true)});

/* ---------- departing rail ---------- */
const rail=$('#rail');
rail.innerHTML=TRIPS.map(t=>\`<article class="tc" data-id="\${t.id}" tabindex="0">
  <figure><img src="\${t.img}" alt="\${esc(t.name)}" loading="lazy"><span class="tc-tag">\${esc(chipOf(t))} · \${esc(t.visa)}</span><button class="heart" data-like="\${t.id}" aria-pressed="false" aria-label="Save \${esc(t.name)}"><svg><use href="#i-heart"/></svg></button></figure>
  <div class="tc-b">
    <h3>\${esc(t.name)}</h3>
    <div class="tc-reg">\${esc(t.region)}</div>
    <ul class="tc-i" aria-label="Included">\${(INCS[t.id]||[]).slice(0,4).map(k=>\`<li><svg><use href="#\${INC[k][1]}"/></svg><small>\${esc(INC[k][0])}</small></li>\`).join('')}</ul>
    <div class="tc-f">
      <p class="tc-p\${t.price?'':' rq'}">\${t.price?fmt(t.price)+' ETB<small>per person</small>':'Price on request'}</p>
      <span class="tc-go">View trip\${ic('i-right')}</span>
    </div>
  </div>
</article>\`).join('');
$$('.tc',rail).forEach(c=>{
  const ot=()=>openTrip(c.dataset.id,{pax:DK.trav,month:DK.when.i?DK.when.i-1:undefined});
  c.addEventListener('click',()=>{if(!rail.moved)ot()});
  c.addEventListener('keydown',e=>{if(e.key==='Enter')ot()});
});
const rStep=()=>$('.tc',rail).offsetWidth+22;
$('#prev').onclick=()=>rail.scrollBy({left:-rStep(),behavior:'smooth'});
$('#next').onclick=()=>rail.scrollBy({left:rStep(),behavior:'smooth'});
const navBtns=()=>{$('#prev').disabled=rail.scrollLeft<8;$('#next').disabled=rail.scrollLeft>rail.scrollWidth-rail.clientWidth-8};
rail.addEventListener('scroll',navBtns,{passive:true});addEventListener('resize',navBtns);navBtns();
let dx=0,sl=0,down=false;
rail.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;down=true;rail.moved=false;dx=e.clientX;sl=rail.scrollLeft});
addEventListener('pointermove',e=>{if(!down)return;const d=e.clientX-dx;if(Math.abs(d)>6){rail.moved=true;rail.classList.add('drag')}rail.scrollLeft=sl-d});
addEventListener('pointerup',()=>{if(!down)return;down=false;rail.classList.remove('drag');setTimeout(()=>rail.moved=false,50)});

function applyFilter(scroll){
  const r=DK.region.i?DK.region.o[DK.region.i]:null,st=DK.style.i?DK.style.o[DK.style.i]:null;let n=0;
  $$('.tc',rail).forEach(c=>{const t=T[c.dataset.id],ok=(!r||t.area===r)&&(!st||t.tags.includes(st));c.hidden=!ok;if(ok)n++});
  if(!n){$$('.tc',rail).forEach(c=>c.hidden=false);toast('No exact match yet — showing every journey')}
  const parts=[r,st,DK.when.i?DK.when.o[DK.when.i]:null,\`\${DK.trav} traveller\${DK.trav>1?'s':''}\`].filter(Boolean),fb=$('#fbar');
  fb.innerHTML=n&&(r||st)?\`<span>Showing <b>\${n}</b> journey\${n>1?'s':''} · \${esc(parts.join(' · '))}</span><button type="button" id="fclr">Clear filters</button>\`:'';
  fb.classList.toggle('on',!!(n&&(r||st)));
  rail.scrollTo({left:0});setTimeout(navBtns,300);if(scroll)go('#departing');
}
document.addEventListener('click',e=>{if(e.target.id==='fclr'){DK.region.i=0;DK.style.i=0;dkPop();dkSet('region');dkSet('style');applyFilter(false)}});

/* ---------- interactive explore route map ---------- */
${FWM_SCRIPT}
const MVB=[150,20,840,1060],ADDIS=[38.75,9.03];
const PTS={paris:FWM.p(2.35,48.86),istanbul:FWM.p(28.98,41.01),dubai:FWM.p(55.27,25.2),kampala:FWM.p(32.58,.35),nairobi:FWM.p(36.82,-1.29),south:FWM.p(28.05,-26.2),east:[1010,430],east2:[1010,650],west:[130,560]},HUB=FWM.p(...ADDIS);
const priceHTML=id=>{const t=T[id];return t&&t.price?\`\${fmt(t.price)} ETB <span>per person</span>\`:'Price on request'};
const FEAT=[
  {k:'dubai',ll:[55.27,25.2],t:'Dubai & Middle East',c:chipOf(T.dubai),s:'United Arab Emirates',img:'/site/img/g-dubai.webp',n:'Dubai',pin:'dubai'},
  {k:'paris',ll:[2.35,48.86],t:'Paris & Europe',c:chipOf(T.paris),s:'Paris Essentials',img:'/site/img/j-paris.webp',n:'Paris',pin:'paris'},
  {k:'guangzhou',ll:[113.26,23.13],t:'Canton Fair · Guangzhou',c:'Phase 1',s:'Business travel',img:'/site/img/j-canton.webp',n:'Canton Fair',pin:'east'},
  {k:'safari',ll:[36.82,-1.29],t:'East Africa Safari',c:chipOf(T.safari),s:'Kenya & Tanzania',img:'/site/img/j-safari.webp',n:'Safari',pin:'nairobi'}
];
const svg=$('#mapSvg');
const curve=(a,b)=>{const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=b[0]-a[0],dy=b[1]-a[1];return \`M\${a[0]} \${a[1]}Q\${mx-dy*.18} \${my+dx*.18} \${b[0]} \${b[1]}\`};
const arrive=p=>{const q=curve(HUB,p).match(/Q([\\d.-]+) ([\\d.-]+)/);return Math.atan2(p[1]-q[2],p[0]-q[1])*180/Math.PI};
svg.innerHTML=\`<path class="mdots" d="\${FWM.dots}"/><path class="meth" d="\${FWM.eth}"/>\`+
  Object.entries(PTS).map(([k,p])=>\`<path class="rt" data-k="\${k}" d="\${curve(HUB,p)}"/>\`).join('')+
  Object.entries(PTS).filter(([k])=>!/east|west/.test(k)).map(([k,p])=>\`<g class="pinG" data-k="\${k}"><g transform="translate(\${p[0].toFixed(1)} \${p[1].toFixed(1)})"><circle r="17"/><path transform="rotate(\${arrive(p).toFixed(0)}) scale(.95)" d="\${FWM.plane}"/></g></g>\`).join('')+
  \`<circle cx="\${HUB[0]}" cy="\${HUB[1]}" r="11" fill="#c41e3a" stroke="#fff" stroke-width="3.5"/><path id="dot" class="mpl" d="\${FWM.plane}" opacity="0"/>\`;
$('#ths').innerHTML=FEAT.map((f,i)=>\`<button class="th" data-f="\${i}" aria-pressed="\${i===0}"><img src="\${f.img}" alt=""><span>\${esc(f.n)}</span></button>\`).join('');
let fi=0,dotRaf;const fc=$('#fc');
function moveDot(k){
  cancelAnimationFrame(dotRaf);const p=$(\`.rt[data-k="\${k}"]\`,svg),d=$('#dot');
  if(!p||RM){d.setAttribute('opacity',0);return}
  const L=p.getTotalLength(),t0=performance.now();d.setAttribute('opacity',1);
  (function a(t){const k2=((t-t0)/3600)%1,pt=p.getPointAtLength(L*k2),p2=p.getPointAtLength(Math.min(L,L*k2+2)),an=Math.atan2(p2.y-pt.y,p2.x-pt.x)*180/Math.PI;d.setAttribute('transform',\`translate(\${pt.x.toFixed(1)} \${pt.y.toFixed(1)}) rotate(\${an.toFixed(1)}) scale(1.3)\`);d.setAttribute('opacity',Math.min(1,Math.sin(k2*Math.PI)*4));dotRaf=requestAnimationFrame(a)})(t0);
}
function feat(i){
  fi=i;const f=FEAT[i];$$('.th').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
  const [a,b]=$$('.im',fc),vis=a.classList.contains('out')?b:a,hid=vis===a?b:a;
  if(vis.getAttribute('src')!==f.img){hid.src=f.img;hid.classList.remove('out');vis.classList.add('out')}
  $('#fcChip').textContent=f.c;$('#fcT').textContent=f.t;
  $('#fcS').textContent=f.s+(f.ll?\` · ≈ \${FWM.hours(ADDIS,f.ll)} h flight\`:'');
  $('#fcP').innerHTML=priceHTML(f.k);$('#fcHeart').dataset.like=f.k;syncHearts();
  $$('.rt',svg).forEach(p=>p.classList.toggle('act',p.dataset.k===f.pin));
  $$('.pinG',svg).forEach(g=>g.classList.toggle('act',g.dataset.k===f.pin));
  const P=PTS[f.pin],lb=$('#mlabel');lb.textContent=f.n;
  lb.style.left=Math.min(84,Math.max(14,(P[0]-MVB[0])/MVB[2]*100))+'%';
  lb.style.top=Math.max(8,(P[1]-MVB[1])/MVB[3]*100)+'%';
  moveDot(f.pin);
}
$('#ths').addEventListener('click',e=>{const b=e.target.closest('.th');if(b)feat(+b.dataset.f)});
svg.addEventListener('click',e=>{const g=e.target.closest('.pinG');if(!g)return;const i=FEAT.findIndex(f=>f.pin===g.dataset.k);i>=0?feat(i):toast('Ask an advisor to plan a custom route here')});
fc.addEventListener('click',e=>{if(!e.target.closest('.heart'))openTrip(FEAT[fi].k)});
fc.addEventListener('keydown',e=>{if(e.key==='Enter')openTrip(FEAT[fi].k)});
$('#tour').addEventListener('click',()=>{let k=0;const step=()=>{feat(k);if(++k<FEAT.length)setTimeout(step,1800)};step()});
feat(0);

/* ---------- canton fair live seats, price & countdown ---------- */
{
  const cj=FWS_API.live&&FWS_API.live.journeys&&FWS_API.live.journeys.canton;
  let left=37,cap=40,pr=T.guangzhou.price||99999;
  if(cj){
    if(cj.price)pr=cj.price;
    const d=(cj.deps||[]).find(x=>x.onSale&&x.left>0)||(cj.deps||[])[0];
    if(d){left=Math.max(0,d.left);cap=d.cap||Math.max(40,left)}
  }
  $('#seatsL').textContent=left;$('#seatsCap').textContent=cap;
  $('#seat i').style.setProperty('--w',Math.min(100,Math.round((left/cap)*100))+'%');
  $('#cfPrice').innerHTML=\`\${fmt(pr)} ETB <span>per person</span>\`;
  $('#cfCard').addEventListener('click',()=>{location.href=ROUTES.canton});
  $('#cfCard').addEventListener('keydown',e=>{if(e.key==='Enter')location.href=ROUTES.canton});
  const two=n=>String(n).padStart(2,'0');
  const cd=()=>{let ms=Math.max(0,FAIR.start-Date.now());const d=Math.floor(ms/864e5);ms-=d*864e5;const h=Math.floor(ms/36e5);ms-=h*36e5;const m=Math.floor(ms/6e4),s=Math.floor((ms-m*6e4)/1e3);$('#cdD').textContent=d>99?String(d):two(d);$('#cdH').textContent=two(h);$('#cdM').textContent=two(m);$('#cdS').textContent=two(s)};
  cd();setInterval(cd,1000);
}

/* ---------- visa instant check + updates ---------- */
{
  ${VISA_DATA_SCRIPT}
  let stN=0;
  function stamp(v){const t=VT[v.t],id='vsp'+(++stN),txt=\`\${v.n} · \${v.city} · CHECKED DEC 2026 · \`;
    return \`<svg class="vst t-\${v.t}" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="\${id}" d="M60,60 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0"/></defs><g><circle class="o" cx="60" cy="60" r="56"/><circle class="i" cx="60" cy="60" r="35"/><text class="rt"><textPath href="#\${id}" textLength="272" lengthAdjust="spacingAndGlyphs">\${esc(txt.toUpperCase())}</textPath></text><text class="st" x="60" y="49">\${t.st[0]}</text><text class="bt" x="60" y="67">\${t.st[1]}</text><text class="st" x="60" y="79" style="font-size:6px">\${t.st[2]}</text></g></svg>\`}
  const VX=Object.fromEntries(VD.map(v=>[v.id,v]));
  const applyable=id=>VD.some(v=>v.id===id&&(v.t==='ev'||v.t==='emb'));
  const POP=['uae','china','schengen','thailand','kenya','singapore','tanzania','usa'];
  $('#hvN').textContent=VD.length;
  $('#hvC').innerHTML=POP.map(id=>\`<button type="button" role="radio" data-hv="\${id}" aria-checked="\${id==='uae'}">\${flag(VX[id].f)}\${esc(nm(VX[id]))}</button>\`).join('');
  $('#hvS').innerHTML='<option value="">Choose a country…</option>'+Object.entries(RG).map(([r,l])=>\`<optgroup label="\${l}">\${VD.filter(v=>v.rg===r).map(v=>\`<option value="\${v.id}">\${esc(v.n)}</option>\`).join('')}</optgroup>\`).join('');
  function hvShow(id){
    const v=VX[id];$$('[data-hv]').forEach(b=>b.setAttribute('aria-checked',b.dataset.hv===id));$('#hvS').value=POP.includes(id)?'':id;
    $('#hvR').innerHTML=\`<div class="hvr t-\${v.t}">\${stamp(v)}<div><b>\${esc(nm(v))}: \${VT[v.t].l.toLowerCase()}</b><p>\${esc(v.line)}</p></div></div>
    <dl class="hvf"><div><dt>Stay</dt><dd>\${esc(v.stay)}</dd></div><div><dt>Processing</dt><dd>\${esc(v.proc)}</dd></div></dl>
    <div class="hva"><a class="btn dark" href="\${ROUTES.visa}?to=\${id}">Full guide &amp; apply-by date</a>\${applyable(id)?\`<a class="lnk red" href="\${ROUTES.visa}?apply=\${id}">Apply with our team\${ic('i-right')}</a>\`:''}</div>\`;
  }
  $('#hvC').addEventListener('click',e=>{const b=e.target.closest('[data-hv]');if(b)hvShow(b.dataset.hv)});
  $('#hvS').addEventListener('change',e=>{if(e.target.value)hvShow(e.target.value)});
  hvShow('uae');

  const UPD=[
    {d:'15 Sep 2026',k:'s',tag:'Stricter',id:'thailand',img:'/site/img/v-thailand.webp',h:'Thailand ends visa on arrival for most',p:'Ethiopian travellers now apply for the Thai e-Visa before flying, then submit the TDAC arrival card.',src:['Royal Thai Government','https://thailand.prd.go.th/en/content/category/detail/id/48/iid/538547']},
    {d:'10 Apr 2026',k:'n',tag:'New step',id:'schengen',img:'/site/img/j-paris.webp',h:'Europe’s Entry/Exit System is live',p:'First Schengen entry now records fingerprints and a photo instead of a passport stamp. Allow extra border time.',src:['European Commission','https://home-affairs.ec.europa.eu/policies/schengen-borders-and-visa/smart-borders/entry-exit-system_en']},
    {d:'2 Apr 2026',k:'s',tag:'Stricter',id:'usa',img:'/site/img/p-when.webp',h:'US visitor visas may require a bond',p:'Some Ethiopian B1/B2 applicants may be asked for a refundable bond up to $15,000 before issuance.',src:['AllAfrica','https://allafrica.com/stories/202603260068.html']},
    {d:'Jul 2025',k:'e',tag:'Easier',id:'kenya',img:'/site/img/j-safari.webp',h:'Kenya drops the eTA for Ethiopians',p:'Ethiopian passports are exempt: no visa and no eTA required for stays up to 90 days.',src:['Cliffe Dekker Hofmeyr',CDH]}
  ];
  const UC={s:'#931b2c',n:'#9c5d08',e:'#1b7338'};
  $('#vzGrid').innerHTML=UPD.map(u=>{const v=VX[u.id];return \`<article class="vz"><figure><img src="\${u.img}" alt="" loading="lazy"><span class="vchip" style="--c:\${UC[u.k]}"><svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice">\${FL[v.f]}</svg>\${esc(u.tag.toUpperCase())}</span></figure><div class="vz-b"><small>\${u.d} · \${esc(nm(v))}</small><h3>\${esc(u.h)}</h3><p>\${esc(u.p)}</p><div class="vz-f"><a class="src" href="\${u.src[1]}" target="_blank" rel="noopener">\${ic('i-ext')}<span>\${esc(u.src[0])}</span></a><a class="vgo" href="\${ROUTES.visa}?to=\${u.id}">\${esc(nm(v))} guide\${ic('i-right')}</a></div></div></article>\`}).join('');

  /* wire Hero Search Dock tabs (Flights & Visa) */
  const tabs=$$('.dtabs [data-dk]');
  tabs.forEach(b=>b.addEventListener('click',()=>{
    tabs.forEach(x=>x.setAttribute('aria-selected',x===b));
    ['dock','dkFly','dkVisa'].forEach(id=>$('#'+id).hidden=id!==b.dataset.dk);
  }));
  const AP=[['Dubai','DXB'],['Abu Dhabi','AUH'],['Guangzhou','CAN'],['Beijing','PEK'],['Shanghai','PVG'],['Paris','CDG'],['London','LHR'],['Frankfurt','FRA'],['Rome','FCO'],['Istanbul','IST'],['Doha','DOH'],['Jeddah','JED'],['Riyadh','RUH'],['Cairo','CAI'],['Nairobi','NBO'],['Zanzibar','ZNZ'],['Johannesburg','JNB'],['Mauritius','MRU'],['Bangkok','BKK'],['Singapore','SIN'],['Kuala Lumpur','KUL'],['Delhi','DEL'],['Washington','IAD'],['Toronto','YYZ'],['Lalibela','LLI'],['Bahir Dar','BJR'],['Addis Ababa','ADD']];
  $('#dkAp').innerHTML=AP.map(([c,k])=>\`<option value="\${c} (\${k})">\`).join('');
  const ff=$('#dkFly'),iso=d=>d.toISOString().slice(0,10),d0=new Date();d0.setDate(d0.getDate()+21);const d1=new Date(d0);d1.setDate(d1.getDate()+7);
  ff.dep.value=iso(d0);ff.ret.value=iso(d1);ff.dep.min=ff.ret.min=iso(new Date(Date.now()+864e5));
  ff.dep.addEventListener('change',()=>{ff.ret.min=ff.dep.value;if(ff.ret.value&&ff.ret.value<ff.dep.value)ff.ret.value=ff.dep.value});
  ff.addEventListener('submit',e=>{e.preventDefault();const code=v=>(v.match(/\\(([A-Z]{3})\\)/)||[])[1]||(AP.find(([c])=>c.toLowerCase()===v.trim().toLowerCase())||[])[1]||'';const to=code(ff.to.value);if(!to){ff.to.focus();toast('Choose a destination from the list');return}location.href=ROUTES.flights+'?'+new URLSearchParams({from:code(ff.from.value)||'ADD',to,dep:ff.dep.value,ret:ff.ret.value,pax:ff.pax.value})});
  $('#dkVs').innerHTML='<option value="">Choose a country…</option>'+Object.entries(RG).map(([r,l])=>\`<optgroup label="\${l}">\${VD.filter(v=>v.rg===r).map(v=>\`<option value="\${v.id}">\${esc(v.n)}</option>\`).join('')}</optgroup>\`).join('');
  $('#dkVs').addEventListener('change',e=>{const v=VX[e.target.value];$('#dkVr').innerHTML=\`\${ic('i-pass')}<span>\${v?\`<b>\${esc(VT[v.t].l)}</b>\${esc(v.line)}\`:'Pick a country to see current entry requirements.'}</span>\`});
  $('#dkVisa').addEventListener('submit',e=>{e.preventDefault();const id=$('#dkVs').value;location.href=ROUTES.visa+(id?'?to='+id:'')});
}

/* ---------- services grid ---------- */
const SV=[
  {t:'Flight booking',c:'Live fares',ic:'i-plane',p:'Compare carriers out of Addis Ababa — search, hold and ticket domestic or international routes.',act:()=>openForm('flight')},
  {t:'Visa assistance',c:'Visa Hub',ic:'i-pass',p:'Document checklists, embassy appointments and follow-up for UAE, Schengen, China and more.',act:()=>openForm('visa')},
  {t:'Hotel booking',c:'Hand-picked',ic:'i-bed',p:'Vetted stays near where you need to be — from Canton Fair hubs to quiet beach resorts.',act:()=>openForm('advisor','Hotel booking')},
  {t:'Tour packages',c:'All-in ETB',ic:'i-compass',p:'Ready-made departures bundling flights, hotel, guides and transfers into one clear price.',act:()=>go('#departing')},
  {t:'Transfers & cars',c:'On arrival',ic:'i-car',p:'Reliable airport pickups, private chauffeurs and rentals waiting the moment you land.',act:()=>openForm('advisor','Car rental & transfers')},
  {t:'Custom trips',c:'Tailor-made',ic:'i-users',p:'Honeymoons, family holidays or executive delegations — designed around your dates and budget.',act:()=>openForm('advisor','Custom trip')}
];
$('#srvGrid').innerHTML=SV.map((s,i)=>\`<article class="srv" data-sv="\${i}" tabindex="0"><div class="srv-top"><span class="srv-ic">\${ic(s.ic)}</span><span class="srv-tag">\${esc(s.c)}</span></div><h3>\${esc(s.t)}</h3><p>\${esc(s.p)}</p><span class="srv-go">Start request\${ic('i-right')}</span></article>\`).join('');
$('#srvGrid').addEventListener('click',e=>{const c=e.target.closest('[data-sv]');if(c)SV[+c.dataset.sv].act()});
$('#srvGrid').addEventListener('keydown',e=>{const c=e.target.closest('[data-sv]');if(c&&e.key==='Enter')SV[+c.dataset.sv].act()});

/* ---------- footer subscribe (live via FWS.sub) ---------- */
$('#sub').addEventListener('submit',e=>{
  e.preventDefault();const i=$('#subI'),v=i.value.trim();
  if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(v)){i.classList.add('bad');$('#subM').textContent='Please enter a valid email address.';return}
  i.classList.remove('bad');$('#subM').textContent='Signing you up…';i.value='';
  FWS_API.sub(v).then(r=>{$('#subM').textContent=r&&r.ok?\`Thanks — \${v} is signed up for Four Winds news.\`:'We couldn’t sign you up just now. Please try again later.'});
});

/* ---------- overlays & live lead forms ---------- */
let lastF;
function openOv(o){lastF=document.activeElement;o.classList.add('on');o.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';setTimeout(()=>$('button,input,select',o)?.focus({preventScroll:true}),50)}
function closeOv(){$$('.ov.on').forEach(o=>{o.classList.remove('on');o.setAttribute('aria-hidden','true')});$('#dr').classList.remove('on');$('#dr').setAttribute('aria-hidden','true');document.body.style.overflow='';lastF?.focus?.({preventScroll:true})}
$$('.ov').forEach(o=>o.addEventListener('click',e=>{if(e.target===o)closeOv()}));
addEventListener('keydown',e=>{if(e.key==='Escape')closeOv()});
const md=$('#md');
function bindForm(sum){
  $('.x',md).onclick=closeOv;const f=$('#mf',md);
  f.addEventListener('submit',async e=>{
    e.preventDefault();if(!f.reportValidity())return;
    const txt=\`Four Winds request\\n\${sum()}\\nName: \${f.name.value}\\nPhone: \${f.phone.value}\`;
    const fwR=await FWS_API.form(f,txt);
    f.outerHTML=\`<div class="md-b done"><svg class="big" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.7 2.7 5.3-5.5"/></svg><h3 style="font-size:26px">\${fwR.ok?'Request sent':'Your request is ready'}</h3><p style="color:var(--muted);margin:8px 0 0">\${FWS_API.note(fwR)}</p><pre>\${esc(txt)}</pre><div class="row"><button class="btn red" id="cp">\${ic('i-copy')}Copy details</button><button class="btn ghost" id="cl">Done</button></div></div>\`;
    $('#cp',md).onclick=async ev=>{try{await navigator.clipboard.writeText(txt);ev.currentTarget.lastChild.textContent='Copied';toast('Request copied')}catch{toast('Select and copy the text above')}};
    $('#cl',md).onclick=closeOv;
  });
}
function openTrip(id,o={}){
  const t=T[id];if(!t)return;
  if(id==='guangzhou'){location.href=ROUTES.canton;return}
  FWS_API.ctx={kind:'advisor',topic:t.name};
  let pax=o.pax||2;
  const incList=(INCS[id]||[]).map(k=>\`<li><svg><use href="#\${INC[k][1]}"/></svg><small>\${esc(INC[k][0])}</small></li>\`).join('');
  const hlList=(HL[id]||[]).map(h=>\`<li>\${ic('i-check')}\${esc(h)}</li>\`).join('');
  md.innerHTML=\`<div class="md-h"><img src="\${t.img}" alt=""><h3 id="mdT">\${esc(t.name)}<small>\${esc(t.region)} · \${esc(chipOf(t))}</small></h3></div><button class="x" aria-label="Close">\${ic('i-close')}</button>
  <form class="md-b" id="mf"><p>Pick your preferred month and travellers — we’ll send a written ETB quote with everything included.</p>
  <ul class="md-inc">\${incList}</ul><ul class="md-hl">\${hlList}</ul>
  <div class="fg"><label class="fl">Travel month<select name="month">\${MONTHS.map((m,i)=>\`<option \${i===(o.month??11)?'selected':''}>\${m} \${i>=new Date().getMonth()?new Date().getFullYear():new Date().getFullYear()+1}</option>\`).join('')}</select></label>
  <div class="fl">Travellers<div class="stepper"><button type="button" data-d="-1" aria-label="Fewer travellers">−</button><b id="pax">\${pax}</b><button type="button" data-d="1" aria-label="More travellers">+</button></div></div>
  <label class="fl">Full name<input name="name" required autocomplete="name"></label><label class="fl">Phone<input name="phone" required type="tel" autocomplete="tel" placeholder="+251"></label></div>
  <div class="tot"><span>Estimated total</span><b id="tot"></b></div>
  <div class="md-actions"><button class="btn red" type="submit">Request written quote\${ic('i-right')}</button><a class="btn ghost" href="\${t.href}">Full page</a></div></form>\`;
  const upd=()=>{$('#pax',md).textContent=pax;$('#tot',md).textContent=t.price?fmt(t.price*pax)+' ETB':'Quoted on request'};upd();
  $$('[data-d]',md).forEach(b=>b.onclick=()=>{pax=Math.max(1,Math.min(20,pax+ +b.dataset.d));upd()});
  bindForm(()=>\`Trip: \${t.name} (\${t.region})\\nMonth: \${md.querySelector('select').value}\\nTravellers: \${pax}\\nEstimate: \${t.price?fmt(t.price*pax)+' ETB':'on request'}\`);
  openOv($('#ov'));
}
function openForm(kind,topic){
  FWS_API.ctx={kind,topic};
  const F={flight:{h:'Book a flight',s:'From Addis Ababa (ADD)',img:'/site/img/g-dubai.webp'},visa:{h:'Visa assistance',s:'Tell us where you are travelling',img:'/site/img/v-thailand.webp'},advisor:{h:'Talk to an advisor',s:topic||'A real Addis Ababa advisor replies',img:'/site/img/p-when.webp'}}[kind];
  md.innerHTML=\`<div class="md-h"><img src="\${F.img}" alt=""><h3 id="mdT">\${F.h}<small>\${esc(F.s)}</small></h3></div><button class="x" aria-label="Close">\${ic('i-close')}</button>
  <form class="md-b" id="mf"><div class="fg">\${kind==='flight'?\`<label class="fl">From<input name="from" value="Addis Ababa (ADD)"></label><label class="fl">To<input name="to" required placeholder="City or airport"></label><label class="fl">Departure<input name="date" type="date" required></label><label class="fl">Return<input name="ret" type="date"></label>\`:kind==='visa'?\`<label class="fl w">Destination country<input name="country" required value="\${esc(topic||'')}" placeholder="e.g. UAE, France, China"></label><label class="fl">Travel month<select name="month">\${MONTHS.map(m=>\`<option>\${m}</option>\`).join('')}</select></label><label class="fl">Passport holders<input name="pax" type="number" min="1" value="1"></label>\`:\`<label class="fl w">I need help with<input name="topic" value="\${esc(topic||'')}" placeholder="Hotels, transfers, a custom trip…"></label>\`}
  <label class="fl">Full name<input name="name" required autocomplete="name"></label><label class="fl">Phone<input name="phone" required type="tel" placeholder="+251" autocomplete="tel"></label></div>
  <div style="height:18px"></div><div class="md-actions"><button class="btn red" type="submit">\${kind==='flight'?'Request live fares':'Send request'}\${ic('i-right')}</button></div></form>\`;
  const fd=md.querySelector('[name=date]');if(fd){const d=new Date();d.setDate(d.getDate()+14);fd.value=d.toISOString().slice(0,10)}
  bindForm(()=>[...new FormData($('#mf',md))].filter(([k,v])=>v&&k!=='name'&&k!=='phone').map(([k,v])=>\`\${k[0].toUpperCase()+k.slice(1)}: \${v}\`).join('\\n'));
  openOv($('#ov'));
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-open]');if(b){e.preventDefault();openForm(b.dataset.open)}});

/* ---------- saved drawer ---------- */
const openDr=e=>{e&&e.preventDefault();$('#mnav').classList.remove('open');renderDrawer();$('#dr').classList.add('on');$('#dr').setAttribute('aria-hidden','false')};
$('#navSaved').addEventListener('click',openDr);$('#mSaved').addEventListener('click',openDr);$('#drX').addEventListener('click',closeOv);
$('#drL').addEventListener('click',e=>{const l=e.target.closest('li');if(l){closeOv();openTrip(l.dataset.id)}});

syncHearts();
}
</script>
</body>
</html>`;
}
