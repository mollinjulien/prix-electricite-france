window.API = (() => {
  const BASE = "https://api.previsions-energie.workers.dev/france/v1/", $ = (id) => document.getElementById(id), E = { vue: "tomorrow", ex: "python" };
  const T = {
    fr: { intro: "Gratuit, sans inscription et sans clé. Chaque adresse ci-dessous renvoie notre dernière prévision, mise à jour chaque jour vers midi.", adresses: "Les adresses", quoi: "Contenu", pas: "Pas", ouvrir: "Copier l'adresse",
      f: { tomorrow: ["Prix de demain, avec sa fourchette", "15 min"], week: ["Prix des 7 prochains jours, avec sa fourchette", "1 h"], "solar-wind": ["Production solaire et éolienne de demain", "1 h"], history: ["Prix prévus pour le lendemain, depuis le 1er septembre 2026", "15 min"] },
      voir: "Voir une réponse", noms: { tomorrow: "Demain", week: "7 jours", "solar-wind": "Production" }, ex: "Exemples à copier", copier: "Copier", copie: "Copié", souci: "Réponse indisponible pour le moment.",
      excel: "1. Dans Excel : Données > À partir du web\n2. Coller cette adresse :\n   {u}\n3. Si les nombres s'affichent en texte : Transformer les données,\n   puis choisir la langue « Anglais (États-Unis) » pour ces colonnes\n4. Charger, puis Actualiser chaque jour après midi",
      savoir: "À savoir", regles: ["<b>Heure</b> : la prévision du lendemain paraît vers midi, en général entre 11 h 50 et 12 h 10. Avant, l'adresse renvoie encore celle de la veille : vérifiez le jour (<code>day</code> ou <code>start</code>).",
        "<b>Python</b> : gardez le <code>User-Agent</code> de l'exemple (le nom de votre choix), sinon la demande est refusée.",
        "<b>Champs</b> : <code>start</code> = début de la période, heure de Paris ; <code>price</code> = prix prévu en €/MWh ; <code>low</code> et <code>high</code> = fourchette, parfois vide ; <code>horizon</code> = nombre de jours d'avance ; <code>solar</code> et <code>wind</code> = production en GW.",
        "<b>Historique</b> : <code>live</code> vaut <code>true</code> si la prévision a été calculée le jour même, <code>false</code> si le modèle actuel a été rejoué sur le passé.",
        "<b>Fréquence</b> : une ou deux demandes par jour suffisent, les fichiers ne changent pas plus souvent. Les appels sont comptés, sans garder d'adresse IP.",
        "<b>Conditions</b> : usage non commercial, en citant « Julien Mollin, prévisions du prix day-ahead France » et le lien du site. Usage commercial, trading compris : autorisation écrite préalable (contact en bas de page).",
        "<b>Sans garantie</b> : ni d'exactitude, ni de disponibilité. Ce n'est pas un conseil d'investissement."] },
    en: { intro: "Free, no sign-up and no key. Each address below returns our latest forecast, updated every day around noon (Paris time).", adresses: "Addresses", quoi: "Content", pas: "Step", ouvrir: "Copy address",
      f: { tomorrow: ["Tomorrow's price, with its range", "15 min"], week: ["Price for the next 7 days, with its range", "1 h"], "solar-wind": ["Tomorrow's solar and wind output", "1 h"], history: ["Next-day price forecasts since 1 September 2026", "15 min"] },
      voir: "See a response", noms: { tomorrow: "Tomorrow", week: "7 days", "solar-wind": "Output" }, ex: "Examples to copy", copier: "Copy", copie: "Copied", souci: "Response unavailable right now.",
      excel: "1. In Excel: Data > From Web\n2. Paste this address:\n   {u}\n3. If numbers show up as text: Transform Data,\n   then pick the locale \"English (United States)\" for these columns\n4. Load, then Refresh every day after noon",
      savoir: "Good to know", regles: ["<b>Time</b>: the next-day forecast comes out around noon, usually between 11:50 and 12:10 Paris time. Before that, the address still returns the previous one: check the day (<code>day</code> or <code>start</code>).",
        "<b>Python</b>: keep the <code>User-Agent</code> from the example (any name you like), otherwise the request is refused.",
        "<b>Fields</b>: <code>start</code> = start of the period, Paris time; <code>price</code> = forecast price in €/MWh; <code>low</code> and <code>high</code> = range, sometimes empty; <code>horizon</code> = days ahead; <code>solar</code> and <code>wind</code> = output in GW.",
        "<b>History</b>: <code>live</code> is <code>true</code> when the forecast was made on the day, <code>false</code> when the current model was replayed on the past.",
        "<b>Frequency</b>: one or two requests a day are enough, the files do not change more often. Calls are counted, without keeping any IP address.",
        "<b>Terms</b>: non-commercial use, crediting “Julien Mollin, France day-ahead price forecasts” with a link to the site. Commercial use, trading included: prior written permission (contact at the bottom of the page).",
        "<b>No guarantee</b> of accuracy or availability. Not investment advice."] },
  };
  const EX = { python: `import pandas as pd\n\nprix = pd.read_csv("${BASE}tomorrow.csv",\n                   storage_options={"User-Agent": "mon-application/1.0"})\nprix["start"] = pd.to_datetime(prix["start"], utc=True).dt.tz_convert("Europe/Paris")\nprint(prix.head())`,
    javascript: `const r = await fetch("${BASE}tomorrow.json");\nconst { day, values } = await r.json();\nconsole.log(day, values[0].start, values[0].price);` };
  const EN = { python: EX.python.replaceAll("prix", "prices").replaceAll("pricesprices", "prices").replaceAll("prices-electricite", "prix-electricite").replace("mon-application", "my-app").replace("\n                   storage", "\n                     storage") };
  const echap = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  function copier(b, texte, l) {
    const fini = () => { const x = b.textContent; b.textContent = l.copie; setTimeout(() => { b.textContent = x; }, 1500); };
    navigator.clipboard ? navigator.clipboard.writeText(texte).then(fini, () => {}) : fini();
  }
  function reponse(l) {
    const v = E.vue;
    fetch(`api/v1/${v}.json`, { cache: "no-store" }).then((r) => { if (!r.ok) throw 0; return r.json(); }).then((d) => {
      if (v !== E.vue || !$("api-rep")) return;
      const { values, ...tete } = d; $("api-rep").textContent = JSON.stringify(tete, null, 2).replace(/\n}$/, "") + `,\n  "values": [\n` + values.slice(0, 4).map((x) => "    " + JSON.stringify(x)).join(",\n") + `,\n    … ${values.length} ${E.langue === "fr" ? "lignes en tout" : "rows in total"}\n  ]\n}`;
    }).catch(() => { if ($("api-rep")) $("api-rep").textContent = l.souci; });
  }
  function rendre(langue) {
    E.langue = langue === "en" ? "en" : "fr"; const l = T[E.langue], code = E.ex === "excel" ? l.excel.replace("{u}", BASE + "tomorrow.csv") : E.langue === "en" && EN[E.ex] ? EN[E.ex] : EX[E.ex];
    const seg = (id, L, val) => `<div class="segments" id="${id}" role="group">${L.map(([k, n]) => `<button type="button" data-v="${k}" aria-pressed="${k === val}">${n}</button>`).join("")}</div>`;
    const lien = (f, x) => `<button type="button" class="bouton" data-copie="${BASE}${f}.${x}" aria-label="${l.ouvrir} : ${f}.${x}">${l.copier} ${x.toUpperCase()}</button>`;
    $("api-corps").innerHTML = `<div class="carte"><h3 class="petit-titre">${l.adresses}</h3><p class="intro">${l.intro}</p><div class="cadre-table libre"><table class="table-donnees texte"><thead><tr><th>${l.quoi}</th><th>${l.pas}</th><th>${E.langue === "fr" ? "Adresse" : "Address"}</th><th></th></tr></thead><tbody>`
      + Object.entries(l.f).map(([f, [n, p]]) => { const X = f === "history" ? ["csv"] : ["json", "csv"]; return `<tr><td>${n}</td><td>${p}</td><td><a href="${BASE}${f}.${X[0]}" target="_blank" rel="noopener"><code>france/v1/${f}.${X[0]}</code></a></td><td><span class="api-liens">${X.map((x) => lien(f, x)).join("")}</span></td></tr>`; }).join("")
      + `</tbody></table></div></div>`
      + `<div class="carte"><h3 class="petit-titre">${l.voir}</h3>${seg("api-vue", Object.entries(l.noms), E.vue)}<div class="api-code"><pre id="api-rep" tabindex="0">…</pre></div></div>`
      + `<div class="carte"><h3 class="petit-titre">${l.ex}</h3>${seg("api-ex", [["python", "Python"], ["javascript", "JavaScript"], ["excel", "Excel"]], E.ex)}<div class="api-code"><pre tabindex="0">${echap(code)}</pre><button type="button" class="bouton" id="api-copie">${l.copier}</button></div></div>`
      + `<div class="carte"><h3 class="petit-titre">${l.savoir}</h3><ul class="api-regles">${l.regles.map((x) => `<li>${x}</li>`).join("")}</ul></div>`;
    $("api-corps").querySelectorAll("[data-copie]").forEach((b) => b.addEventListener("click", () => copier(b, b.dataset.copie, l)));
    $("api-copie").addEventListener("click", () => copier($("api-copie"), E.ex === "excel" ? BASE + "tomorrow.csv" : code, l));
    $("api-vue").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { E.vue = b.dataset.v; rendre(E.langue); }));
    $("api-ex").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { E.ex = b.dataset.v; rendre(E.langue); }));
    reponse(l);
  }
  return { rendre };
})();
