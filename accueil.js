/* Page d'entrée du site du prix (07/12/2026) : quatre cartes (J+1, J+7, performance, production) avec une petite courbe lue dans les données du site. */
"use strict";
const $ = (id) => document.getElementById(id);
const etat = { langue: "fr", d: undefined, s: undefined };     // undefined = en chargement, null = indisponible
const FR = () => etat.langue === "fr";
const t = (fr, en) => (FR() ? fr : en);
function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sans effet */ } }

const loc = () => (FR() ? "fr-FR" : "en-GB");
const nombre = (x, d = 0) => new Intl.NumberFormat(loc(), { minimumFractionDigits: d, maximumFractionDigits: d }).format(x).replace(/ /g, " ");
const dateDe = (iso) => new Date(iso + "T12:00:00Z");
const jourLong = (iso) => new Intl.DateTimeFormat(loc(), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(dateDe(iso));
const jourCourt = (iso) => new Intl.DateTimeFormat(loc(), { weekday: "short", timeZone: "UTC" }).format(dateDe(iso)).replace(".", "");
const jourMois = (iso) => new Intl.DateTimeFormat(loc(), { day: "numeric", month: "short", timeZone: "UTC" }).format(dateDe(iso));
const aujourdhui = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
function publieLe(s) {                      // "2026-12-06T11:50+01:00" -> "6 déc. à 11 h 50"
  if (!s) return "";
  const [d, h] = s.slice(0, 16).split("T");
  return FR() ? `${jourMois(d)} à ${h.replace(":", " h ")}` : `${jourMois(d)}, ${h}`;
}
function quand(iso) {                       // titre de la courbe : aujourd'hui, demain ou la date
  const a = aujourdhui(), dem = new Date(dateDe(a).getTime() + 864e5).toISOString().slice(0, 10);
  if (iso === dem) return t("Demain", "Tomorrow");
  if (iso === a) return t("Aujourd'hui", "Today");
  return t("Dernière prévision", "Latest forecast");
}
const moyenne = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const somme = (a) => a.reduce((s, x) => s + (x || 0), 0);
function extreme(a, sens) { let k = -1, m = sens > 0 ? -Infinity : Infinity; a.forEach((x, i) => { if (x != null && (sens > 0 ? x > m : x < m)) { m = x; k = i; } }); return { k, m }; }
const heureQ = (k) => (FR() ? `${Math.floor(k / 4)} h ${String((k % 4) * 15).padStart(2, "0")}` : `${String(Math.floor(k / 4)).padStart(2, "0")}:${String((k % 4) * 15).padStart(2, "0")}`);

/* ------------------------------------------------------------ dessin SVG */
const W = 320, H = 124, HB = 104;
function echelle(series, zero) {
  const v = series.flat().filter((x) => x != null);
  let lo = Math.min(...v), hi = Math.max(...v);
  if (zero) lo = Math.min(0, lo);
  const marge = (hi - lo) * 0.08 || 1;
  return { lo: zero && lo >= 0 ? 0 : lo - marge, hi: hi + marge };
}
const X = (i, n) => (n > 1 ? (i / (n - 1)) * W : W / 2);
const Y = (v, e) => HB - ((v - e.lo) / (e.hi - e.lo)) * (HB - 8);
function chemin(a, e) {
  let d = "", ouvert = false;
  a.forEach((x, i) => {
    if (x == null) { ouvert = false; return; }
    d += `${ouvert ? "L" : "M"}${X(i, a.length).toFixed(1)} ${Y(x, e).toFixed(1)}`; ouvert = true;
  });
  return d;
}
function bande(bas, haut, e) {
  const idx = bas.map((x, i) => (x != null && haut[i] != null ? i : -1)).filter((i) => i >= 0), n = bas.length;
  if (!idx.length) return "";
  const pt = (i, v) => `${X(i, n).toFixed(1)} ${Y(v, e).toFixed(1)}`;
  return "M" + idx.map((i) => pt(i, haut[i])).join("L") + "L" + idx.slice().reverse().map((i) => pt(i, bas[i])).join("L") + "Z";
}
function axeHeures(n) {                     // 0 h, 6 h, 12 h, 18 h, 24 h sur un jour de n points
  let g = "";
  [0, 6, 12, 18, 24].forEach((h) => {
    const x = (h / 24) * W;
    if (h > 0 && h < 24) g += `<line class="grille" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="6" y2="${HB}"/>`;
    g += `<text class="axe" x="${Math.min(W - 8, Math.max(8, x)).toFixed(1)}" y="${H - 4}" text-anchor="middle">${h} h</text>`;
  });
  return g + `<line class="grille" x1="0" x2="${W}" y1="${HB}" y2="${HB}"/>`;
}
function axeJours(jours) {                  // séparations et initiales des 7 jours
  let g = "";
  jours.forEach((j, k) => {
    const x0 = (k / jours.length) * W, xm = ((k + 0.5) / jours.length) * W;
    if (k > 0) g += `<line class="grille" x1="${x0.toFixed(1)}" x2="${x0.toFixed(1)}" y1="6" y2="${HB}"/>`;
    g += `<text class="axe" x="${xm.toFixed(1)}" y="${H - 4}" text-anchor="middle">${jourCourt(j)}</text>`;
  });
  return g + `<line class="grille" x1="0" x2="${W}" y1="${HB}" y2="${HB}"/>`;
}
const svg = (contenu) => `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${contenu}</svg>`;
const titre = (gauche, droite) => `<figcaption class="courbe-titre"><span>${gauche}</span>${droite ? `<span class="direct">${droite}</span>` : ""}</figcaption>`;
const legende = (items) => `<div class="legende">${items.map(([c, l]) => `<span style="--c: ${c}">${l}</span>`).join("")}</div>`;
const chiffre = (c, dt, dd, unite, sous) => `<div style="--c: ${c}"><dt>${dt}</dt><dd>${dd}${unite ? `<small>${unite}</small>` : ""}${sous ? `<span class="sous">${sous}</span>` : ""}</dd></div>`;
function animer(fig) { fig.querySelectorAll(".trace").forEach((p) => { try { p.style.setProperty("--long", Math.ceil(p.getTotalLength())); } catch (e) { /* sans effet */ } }); }
function vide(fig, ch, msg) { fig.innerHTML = `<div class="courbe-vide">${msg}</div>`; ch.innerHTML = ""; }
const MSG_CHARGE = () => t("Chargement…", "Loading…"), MSG_ABSENT = () => t("Indisponible pour l'instant", "Unavailable right now");

/* ------------------------------------------------------------ carte J+1 */
function carteJ1() {
  const fig = $("courbe-j1"), ch = $("chiffres-j1"), d = etat.d;
  if (d === undefined) return vide(fig, ch, MSG_CHARGE());
  const j = d && d.jours && [...d.jours].reverse().find((x) => x.principal && x[x.principal]);
  if (!j) return vide(fig, ch, MSG_ABSENT());
  const p = j.principal, prev = j[p], reel = j.reel && j.reel.some((x) => x != null) ? j.reel : null;
  const bas = j.bas || null, haut = j.haut || null, e = echelle([prev, reel || [], bas || [], haut || []]);
  fig.innerHTML = titre(`${quand(j.jour)} · ${jourLong(j.jour)}`, j.genere ? `${t("publiée le", "published")} ${publieLe(j.genere)}` : "")
    + svg(axeHeures(prev.length) + (bas && haut ? `<path class="bande apparait" d="${bande(bas, haut, e)}"/>` : "")
      + (reel ? `<path class="ligne-reel apparait" d="${chemin(reel, e)}"/>` : "") + `<path class="ligne-prev trace" d="${chemin(prev, e)}"/>`)
    + legende([["var(--orange)", t("prévision", "forecast")], ...(reel ? [["var(--reel)", t("prix du marché", "market price")]] : []), ...(bas ? [["var(--orange-doux)", t("fourchette 8 fois sur 10", "8-in-10 range")]] : [])]);
  animer(fig);
  const m = moyenne(prev), err = reel && j.erreurs && j.erreurs[p] ? j.erreurs[p].mae : null, P = extreme(prev, 1);
  ch.innerHTML = chiffre("var(--orange)", t("Prix moyen prévu", "Forecast average"), nombre(m, 1), "€/MWh", reel ? `${t("marché", "market")} : ${nombre(moyenne(reel), 1)} €` : "")
    + (err != null ? chiffre("var(--reel)", t("Erreur moyenne", "Mean error"), nombre(err, 1), "€/MWh", t("au quart d'heure", "per quarter-hour"))
      : chiffre("var(--reel)", t("Heure la plus chère", "Priciest time"), heureQ(P.k), "", `${nombre(P.m)} €/MWh`));
  $("carte-j1").setAttribute("aria-label", t(`Prévision J+1 du ${jourLong(j.jour)} : ${nombre(m, 1)} €/MWh en moyenne. Voir la prévision.`,
    `Forecast for ${jourLong(j.jour)}: €${nombre(m, 1)}/MWh on average. See the forecast.`));
}

/* ------------------------------------------------------------ carte J+7 */
function carteJ7() {
  const fig = $("courbe-j7"), ch = $("chiffres-j7"), s = etat.s;
  if (s === undefined) return vide(fig, ch, MSG_CHARGE());
  const J = s && s.jours && s.jours.filter((x) => x.prix && x.prix.length);
  if (!J || !J.length) return vide(fig, ch, MSG_ABSENT());
  const prix = J.flatMap((x) => x.prix), bas = J.flatMap((x) => x.bas || x.prix.map(() => null)), haut = J.flatMap((x) => x.haut || x.prix.map(() => null));
  const e = echelle([prix, bas, haut]), avecBande = bas.some((x) => x != null);
  fig.innerHTML = titre(`${jourMois(J[0].jour)} → ${jourMois(J[J.length - 1].jour)}`, s.emis ? `${t("publiée le", "published")} ${publieLe(s.emis)}` : "")
    + svg(axeJours(J.map((x) => x.jour)) + (avecBande ? `<path class="bande apparait" d="${bande(bas, haut, e)}"/>` : "") + `<path class="ligne-prev trace" d="${chemin(prix, e)}"/>`)
    + legende([["var(--orange)", t("prix prévu, heure par heure", "forecast price, hour by hour")], ...(avecBande ? [["var(--orange-doux)", t("fourchette", "range")]] : [])]);
  animer(fig);
  const moy = J.map((x) => ({ j: x.jour, m: moyenne(x.prix) })), cher = moy.reduce((a, b) => (b.m > a.m ? b : a)), bon = moy.reduce((a, b) => (b.m < a.m ? b : a));
  const nomJ = (iso) => new Intl.DateTimeFormat(loc(), { weekday: "long", day: "numeric", timeZone: "UTC" }).format(dateDe(iso));
  ch.innerHTML = chiffre("var(--orange)", t("Jour le plus cher", "Priciest day"), nombre(cher.m), "€/MWh", nomJ(cher.j))
    + chiffre("var(--reel)", t("Jour le moins cher", "Cheapest day"), nombre(bon.m), "€/MWh", nomJ(bon.j));
  $("carte-j7").setAttribute("aria-label", t(`Prévision des 7 prochains jours : jour le plus cher ${nomJ(cher.j)}. Voir les 7 jours.`, `7-day forecast: priciest day ${nomJ(cher.j)}. See the 7 days.`));
}

/* ------------------------------------------------------------ carte performance (30 derniers jours jugés) */
function cartePerf() {
  const fig = $("courbe-perf"), ch = $("chiffres-perf"), d = etat.d;
  if (d === undefined) return vide(fig, ch, MSG_CHARGE());
  const tous = (d && d.jours || []).filter((x) => x.principal && x.erreurs && x.erreurs[x.principal] && x.erreurs.hier);
  const direct = tous.filter((x) => x.source === "direct"), J = (direct.length >= 10 ? direct : tous).slice(-30);
  if (!J.length) return vide(fig, ch, MSG_ABSENT());
  const v = J.map((x) => x.erreurs[x.principal].mae), hv = J.map((x) => x.erreurs.hier.mae), max = Math.max(...v) * 1.1, n = v.length, l = W / n;
  let barres = "";
  v.forEach((x, i) => {
    const h = (x / max) * (HB - 8), y = HB - h;
    barres += `<rect class="barre${i === n - 1 ? " forte" : ""} monte" style="animation-delay:${(i * 0.018).toFixed(3)}s" x="${(i * l + l * 0.18).toFixed(1)}" y="${y.toFixed(1)}" width="${(l * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5"/>`;
  });
  const axe = `<line class="grille" x1="0" x2="${W}" y1="${HB}" y2="${HB}"/><text class="axe" x="2" y="${H - 4}">${jourMois(J[0].jour)}</text><text class="axe" x="${W - 2}" y="${H - 4}" text-anchor="end">${jourMois(J[n - 1].jour)}</text>`;
  fig.innerHTML = titre(t(`Erreur de chaque jour · ${n} derniers jours`, `Daily error · last ${n} days`), "") + svg(axe + barres)
    + legende([["var(--barre)", t("erreur moyenne du jour (€/MWh)", "mean error of the day (€/MWh)")]]);
  const m = moyenne(v), gain = 1 - somme(v) / somme(hv);
  ch.innerHTML = chiffre("var(--orange)", t(`Erreur moyenne · ${n} j`, `Mean error · ${n} d`), nombre(m, 1), "€/MWh", t("au quart d'heure", "per quarter-hour"))
    + chiffre("#2a9d63", t("Contre le repère naïf", "Against the naive benchmark"), `<span class="bon">${gain >= 0 ? "−" : "+"}${nombre(Math.abs(gain) * 100)} %</span>`, "", t("d'erreur par rapport au prix de la veille", "error compared with the day-before price"));
  $("carte-perf").setAttribute("aria-label", t(`Performance : erreur moyenne de ${nombre(m, 1)} €/MWh sur ${n} jours. Voir les résultats.`, `Performance: mean error €${nombre(m, 1)}/MWh over ${n} days. See the results.`));
}

/* ------------------------------------------------------------ carte production */
function carteProd() {
  const fig = $("courbe-prod"), ch = $("chiffres-prod"), d = etat.d;
  if (d === undefined) return vide(fig, ch, MSG_CHARGE());
  const j = d && d.jours && [...d.jours].reverse().find((x) => x.prod && x.prod.sol && x.prod.eol);
  if (!j) return vide(fig, ch, MSG_ABSENT());
  const sol = j.prod.sol, eol = j.prod.eol, e = echelle([sol, eol], true);
  fig.innerHTML = titre(`${quand(j.jour)} · ${jourLong(j.jour)}`, "")
    + svg(axeHeures(sol.length) + `<path class="ligne-eol trace" d="${chemin(eol, e)}"/><path class="ligne-sol trace" d="${chemin(sol, e)}"/>`)
    + legende([["var(--sol)", t("solaire prévu (GW)", "solar forecast (GW)")], ["var(--eol)", t("éolien prévu (GW)", "wind forecast (GW)")]]);
  animer(fig);
  const gs = somme(sol), ge = somme(eol), ps = extreme(sol, 1);
  ch.innerHTML = chiffre("var(--sol)", t("Solaire", "Solar"), nombre(gs, gs < 10 ? 1 : 0), "GWh", ps.m > 0 ? `${t("pic", "peak")} ${nombre(ps.m, 1)} GW` : "")
    + chiffre("var(--eol)", t("Éolien", "Wind"), nombre(ge, ge < 10 ? 1 : 0), "GWh", `${t("pic", "peak")} ${nombre(extreme(eol, 1).m, 1)} GW`);
  $("carte-prod").setAttribute("aria-label", t(`Production prévue le ${jourLong(j.jour)} : solaire ${nombre(gs)} GWh, éolien ${nombre(ge)} GWh. Voir la production.`,
    `Forecast output on ${jourLong(j.jour)}: solar ${nombre(gs)} GWh, wind ${nombre(ge)} GWh. See the output.`));
}

/* ------------------------------------------------------------ réglages */
function afficher() {
  document.documentElement.lang = etat.langue;
  $("langue").textContent = FR() ? "EN" : "FR";
  $("langue").setAttribute("aria-label", FR() ? "Switch to English" : "Passer en français");
  $("theme").setAttribute("aria-pressed", String(document.documentElement.dataset.theme === "dark"));
  $("theme").setAttribute("title", t("Mode nuit", "Dark mode"));
  document.title = t("Prix de l’électricité en France · prévision à J+1 et J+7", "French electricity price · day-ahead and 7-day forecast");
  carteJ1(); carteJ7(); cartePerf(); carteProd();
}
const COURRIEL = "74.76.73.73.70.75.71.7c.73.70.6c.75.47.6e.74.68.70.73.35.6a.76.74";     // même codage que prix.html : l'adresse n'existe qu'au clic
function demarrer() {
  etat.langue = lire("langue") || "fr";                                          // mêmes réglages que prix.html
  $("langue").addEventListener("click", () => { etat.langue = FR() ? "en" : "fr"; ecrire("langue", etat.langue); afficher(); });
  $("theme").addEventListener("click", () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    ecrire("theme", document.documentElement.dataset.theme); afficher();
  });
  $("courriel").addEventListener("click", (e) => {
    e.preventDefault(); const m = COURRIEL.split(".").map((x) => String.fromCharCode(parseInt(x, 16) - 7)).join("");
    e.currentTarget.textContent = m; e.currentTarget.href = "mailto:" + m; location.href = "mailto:" + m;
  });
  afficher();
  const charger = (u) => fetch(u, { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  charger("data/donnees.json").then((d) => { etat.d = d; carteJ1(); cartePerf(); carteProd(); });
  charger("data/semaine.json").then((s) => { etat.s = s; carteJ7(); });
}
document.addEventListener("DOMContentLoaded", demarrer);
