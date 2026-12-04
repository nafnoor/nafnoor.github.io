// Renders the site from data/site.json and data/publications.json.
(async function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const load = async (path, fallback) => {
    try {
      const r = await fetch(path, { cache: "no-cache" });
      return r.ok ? await r.json() : fallback;
    } catch { return fallback; }
  };
  const [site, pubData] = await Promise.all([
    load("data/site.json", {}),
    load("data/publications.json", { publications: [] }),
  ]);

  const ICON = {
    email: '<path d="M2 4h20v16H2V4zm2 2v.5l8 5 8-5V6H4zm16 2.8-8 5-8-5V18h16V8.8z"/>',
    google_scholar: '<path d="M12 2 1 9l4 2.6V16c0 2.2 3.1 4 7 4s7-1.8 7-4v-4.4L23 9 12 2zm0 15c-2.8 0-5-1.3-5-3v-2.4l5 3.3 5-3.3V14c0 1.7-2.2 3-5 3z"/>',
    orcid: '<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8.2 7.3a.9.9 0 1 1 0 1.8.9.9 0 0 1 0-1.8zM7.5 10h1.4v7.3H7.5V10zm3.3 0h3.1c2.6 0 4 1.8 4 3.7 0 2-1.5 3.6-4 3.6h-3.1V10zm1.4 1.3v4.8h1.6c1.7 0 2.6-1.1 2.6-2.4 0-1.2-.8-2.4-2.6-2.4h-1.6z"/>',
    researchgate: '<path d="M3 3h18v18H3V3zm6.5 4C7.6 7 7 8.4 7 10.3v3.4C7 15.6 7.6 17 9.5 17c1.5 0 2.3-.8 2.5-2.2h-1.3c-.1.6-.4 1-1.2 1-.9 0-1.2-.7-1.2-1.9v-3.8c0-1.2.3-1.9 1.2-1.9.8 0 1.1.4 1.2 1H12C11.8 7.8 11 7 9.5 7zm4.5 2v8h1.3v-3.3h.9l1.5 3.3H19l-1.7-3.5c.8-.4 1.3-1.1 1.3-2.2 0-1.5-1-2.3-2.6-2.3H14zm1.3 1.1h.9c.9 0 1.3.4 1.3 1.2s-.4 1.3-1.3 1.3h-.9v-2.5z"/>',
    linkedin: '<path d="M4 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM2.5 8.5h3V21h-3V8.5zm6 0h2.9v1.7c.4-.8 1.4-1.9 3.4-1.9 3.5 0 4.2 2.2 4.2 5.2V21h-3v-6.6c0-1.6 0-3.5-2.2-3.5s-2.4 1.6-2.4 3.4V21h-3V8.5z"/>',
    github: '<path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.3-3.4-1.3-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.3 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z"/>',
    twitter: '<path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z"/>',
    pen: '<path d="M21.7 2.3a1 1 0 0 0-1.1-.2C14 5 9.6 8.4 7.3 12.6l-2.6.7a1 1 0 0 0-.6.5L2.1 18a1 1 0 0 0 1.3 1.3l1.6-.6-2.7 2.7 1.4 1.4 2.7-2.7-.6 1.6A1 1 0 0 0 7.1 23l4.2-2a1 1 0 0 0 .5-.6l.7-2.6c4.2-2.3 7.6-6.7 10.4-13.3a1 1 0 0 0-.2-1.1zM11 14.6 9.4 13l7.2-7.2 1.6 1.6z"/>',
    trophy: '<path d="M18 3V2H6v1H2v3c0 2.8 2 5 4.7 5.4A6 6 0 0 0 11 15v3H8v3h8v-3h-3v-3a6 6 0 0 0 4.3-3.6C20 11 22 8.8 22 6V3h-4zM4 6V5h2v4.2A3 3 0 0 1 4 6zm16 0a3 3 0 0 1-2 3.2V5h2v1z"/>',
  };
  const LABEL = { email: "Email", google_scholar: "Google Scholar", orcid: "ORCID", researchgate: "ResearchGate", linkedin: "LinkedIn", github: "GitHub", twitter: "X / Twitter" };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ""}</svg>`;

  // ---------- name / photo ----------
  const name = (site.name || "").trim();
  const parts = name.split(/\s+/);
  const last = parts.length > 1 ? parts.pop() : "";
  $("name").innerHTML = `${esc(parts.join(" "))} ${last ? `<span class="last">${esc(last)}</span>` : ""}`;
  $("mobile-brand").textContent = name || "Home";
  document.title = name ? `${name} | Academic Homepage` : document.title;
  $("photo").src = site.photo || "assets/me.jpeg";
  $("footer-name").textContent = name;
  $("year").textContent = new Date().getFullYear();
  if (site.cv) { $("cv").href = site.cv; $("cv").hidden = false; }

  const links = site.links || {};
  $("subheading").innerHTML = [site.title, site.affiliation, site.location,
    links.email ? `<a href="mailto:${esc(links.email)}">${esc(links.email)}</a>` : ""]
    .filter(Boolean).map((x, i) => (i ? '<span class="sep">·</span>' : "") + (x.startsWith("<a") ? x : esc(x))).join("");

  const socialHTML = Object.entries(links).filter(([, v]) => v).map(([k, v]) => {
    const href = k === "email" ? `mailto:${v}` : v;
    return `<li><a href="${esc(href)}" target="_blank" rel="noopener" title="${LABEL[k] || k}" aria-label="${LABEL[k] || k}">${svg(k)}</a></li>`;
  }).join("");
  $("links").innerHTML = socialHTML;
  $("links-footer").innerHTML = socialHTML;

  // ---------- about ----------
  $("about-text").innerHTML = (site.about || []).map((p) => `<p>${p}</p>`).join("");
  $("interests").innerHTML = (site.interests || []).map((i) => `<li>${esc(i)}</li>`).join("");
  $("education").innerHTML = (site.education || []).map((e) =>
    `<li><b>${esc(e.degree)}</b>${esc(e.institution)}<br><span class="yrs">${esc(e.years)}</span></li>`).join("");
  if ((site.news || []).length) {
    $("news").innerHTML = site.news.map((n) =>
      `<li>${svg("pen")}<span>${n.text}${n.date ? `<span class="date">${esc(n.date)}</span>` : ""}</span></li>`).join("");
  } else $("news-wrap").hidden = true;

  // ---------- publications ----------
  const me = (site.highlight_author || [name]).filter(Boolean).map((n) => n.toLowerCase());
  const pubs = pubData.publications || [];
  const TYPE_LABEL = { all: "All", journal: "Journal", conference: "Conference", preprint: "Preprint", book: "Book / Chapter", thesis: "Thesis", other: "Other" };
  const types = ["all", ...new Set(pubs.map((p) => p.type || "other"))];
  let activeType = "all", query = "";

  const fmtAuthors = (authors = []) => {
    const list = authors.length > 12 ? [...authors.slice(0, 10), "…", authors[authors.length - 1]] : authors;
    return list.map((a) => me.includes(a.toLowerCase()) ? `<span class="me">${esc(a)}</span>` : esc(a)).join(", ");
  };

  const totalCites = pubs.reduce((s, p) => s + (p.citations || 0), 0);
  $("pub-stats").textContent = pubs.length ? `${pubs.length} publications${totalCites ? ` · ${totalCites.toLocaleString()} citations` : ""}` : "";
  if (pubData.updated) {
    const srcNames = { orcid: "ORCID", openalex: "OpenAlex", semanticscholar: "Semantic Scholar", manual: "manual entries" };
    const srcs = [...new Set(pubs.flatMap((p) => p.sources || []))].map((s) => srcNames[s] || s);
    $("pub-updated").textContent = `Automatically updated on ${pubData.updated}${srcs.length ? ` from ${srcs.join(", ")}` : ""}.`;
  }

  $("pub-filters").innerHTML = types.length > 2 ? types.map((t) =>
    `<button class="chip${t === "all" ? " on" : ""}" data-type="${t}">${TYPE_LABEL[t] || t}</button>`).join("") : "";
  $("pub-filters").addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    activeType = b.dataset.type;
    document.querySelectorAll(".chip").forEach((c) => c.classList.toggle("on", c === b));
    renderPubs();
  });
  $("pub-search").addEventListener("input", (e) => { query = e.target.value.trim().toLowerCase(); renderPubs(); });

  function renderPubs() {
    if (!pubs.length) { $("pub-list").innerHTML = `<p class="empty">Publications will appear here once the update workflow has run.</p>`; return; }
    const shown = pubs.filter((p) =>
      (activeType === "all" || (p.type || "other") === activeType) &&
      (!query || [p.title, p.venue, ...(p.authors || [])].join(" ").toLowerCase().includes(query)));
    if (!shown.length) { $("pub-list").innerHTML = `<p class="empty">No matching publications.</p>`; return; }
    const groups = {};
    shown.forEach((p) => (groups[p.year || "Forthcoming"] ||= []).push(p));
    const order = Object.keys(groups).sort((a, b) => (isNaN(b) ? 1e9 : b) - (isNaN(a) ? 1e9 : a));
    $("pub-list").innerHTML = order.map((y) => `<div class="year">${esc(y)}</div>${groups[y].map((p) => `
      <article class="pub">
        <div class="pub-title">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</div>
        ${p.authors?.length ? `<div class="pub-authors">${fmtAuthors(p.authors)}</div>` : ""}
        ${p.venue ? `<div class="pub-venue">${esc(p.venue)}</div>` : ""}
        <div class="pub-meta">
          <span class="tag type">${esc(TYPE_LABEL[p.type] || p.type || "Other")}</span>
          ${p.doi ? `<a class="tag" href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">DOI</a>` : ""}
          ${p.pdf ? `<a class="tag" href="${esc(p.pdf)}" target="_blank" rel="noopener">PDF</a>` : ""}
          ${p.citations ? `<span class="tag">Cited by ${p.citations}</span>` : ""}
        </div>
      </article>`).join("")}`).join("");
  }
  renderPubs();

  // ---------- teaching / experience / awards / projects ----------
  $("teaching-list").innerHTML = (site.teaching || []).map((t) => `
    <div class="item">
      <div>
        <h3>${esc(t.role)}</h3>
        <div class="sub">${esc(t.course)} · ${esc(t.institution)}</div>
        ${t.details ? `<p>${t.details}</p>` : ""}
      </div>
      <div class="date">${esc(t.period)}</div>
    </div>`).join("");

  $("experience-list").innerHTML = (site.experience || []).map((x) => `
    <div class="item">
      <div>
        <h3>${esc(x.position)}</h3>
        <div class="sub">${esc(x.organization)}${x.location ? ` · ${esc(x.location)}` : ""}</div>
        ${(x.details || []).length ? `<ul>${x.details.map((d) => `<li>${d}</li>`).join("")}</ul>` : ""}
      </div>
      <div class="date">${esc(x.period)}</div>
    </div>`).join("");

  $("awards-list").innerHTML = (site.awards || []).map((a) =>
    `<li>${svg("trophy")}<span><b>${esc(a.title)}</b>${a.org ? ` — ${esc(a.org)}` : ""}</span><span class="yr">${esc(a.year)}</span></li>`).join("");

  $("projects-list").innerHTML = (site.projects || []).map((p) => `
    <div class="card">
      ${p.image ? `<img src="${esc(p.image)}" alt="" loading="lazy">` : ""}
      <h3>${p.link ? `<a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</h3>
      <p>${p.description || ""}</p>
      <div class="pub-meta">${(p.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
    </div>`).join("");

  // ---------- contact ----------
  const c = site.contact || {};
  $("contact-text").innerHTML = c.text ? `<p>${c.text}</p>` : "";
  $("contact-email").innerHTML = links.email ? `<h3>Email</h3><a href="mailto:${esc(links.email)}">${esc(links.email)}</a>` : "";
  $("contact-address").innerHTML = c.address ? `<h3>Office</h3>${c.address}` : "";

  // ---------- nav: mobile menu + active section ----------
  const nav = document.querySelector(".nav"), btn = document.querySelector(".menu-btn");
  btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
  nav.addEventListener("click", (e) => { if (e.target.tagName === "A") { nav.classList.remove("open"); btn.setAttribute("aria-expanded", false); } });
  const navLinks = [...nav.querySelectorAll("a")];
  const obs = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${en.target.id}`));
  }), { rootMargin: "-45% 0px -50% 0px" });
  document.querySelectorAll("main section").forEach((s) => obs.observe(s));
})();
