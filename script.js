/* OLIVE / NOIR — all behaviour. Photos, prices and text are edited in index.html, not here. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches, wide = matchMedia("(min-width: 900px)").matches;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Preloader (with fallback so a slow image never blocks the site)
  const hidePre = () => $("#preloader")?.classList.add("done");
  addEventListener("load", () => setTimeout(hidePre, 1200)); setTimeout(hidePre, 3500);

  // Header, menu, year
  const nav = $(".main-nav"), toggle = $(".menu-toggle"), header = $(".site-header");
  toggle?.addEventListener("click", () => toggle.setAttribute("aria-expanded", String(nav.classList.toggle("open"))));
  $$(".main-nav a").forEach(a => a.addEventListener("click", () => { nav.classList.remove("open"); toggle?.setAttribute("aria-expanded", "false"); }));
  const bar0 = $("#scroll-progress");
  addEventListener("scroll", () => {
    header.classList.toggle("solid", scrollY > 60);
    bar0.style.transform = `scaleX(${Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))})`;   // gold progress line at the top
  }, { passive: true });
  $("#year").textContent = new Date().getFullYear();

  // Package buttons prefill the message (never overwrite what the visitor typed)
  document.addEventListener("click", e => {
    const a = e.target.closest("[data-package]"), m = $("#booking-form textarea[name=message]");
    if (a && m && !m.value.trim()) m.value = `I'm interested in the ${a.dataset.package} package. `;
  });

  // Portfolio: wrap each <img> in the grid, filter tabs, lightbox
  const grid = $("#photo-grid"), box = $("#lightbox"), lbImg = $("img", box), moreBtn = $("#see-more");
  const limit = +grid.dataset.limit || 8;   // how many photos show before "See more" (change data-limit in index.html)
  let frames = [], cur = 0, expanded = false, pending = 0;
  const pad = n => String(n).padStart(2, "0");
  const lock = () => document.body.style.overflow = box.classList.contains("open") ? "hidden" : "";
  const items = () => $$(".gallery-item", grid).filter(f => !f.hidden);
  const shown = () => items().filter(f => !f.classList.contains("more-hidden"));
  const refresh = () => {
    const list = items(), extra = list.length - limit;
    list.forEach((f, i) => f.classList.toggle("more-hidden", !expanded && i >= limit));
    $("#gallery-count").textContent = list.length ? `${pad(list.length)} FRAMES` : "";
    $("#gallery-empty").hidden = pending > 0 || list.length > 0;
    moreBtn.hidden = pending > 0 || extra <= 0;
    $("span", moreBtn).textContent = expanded ? "Show less" : `See more (${extra})`;
    moreBtn.setAttribute("aria-expanded", String(expanded));
  };
  const bar = $(".filter-bar"), labels = {};
  // tabs are built from the categories that really have photos
  const buildTabs = () => {
    $$("button[data-filter]:not([data-filter=all])", bar).forEach(b => b.remove());
    [...new Set($$(".gallery-item", grid).map(f => f.dataset.cat).filter(Boolean))].forEach(c => {
      const b = document.createElement("button"); b.dataset.filter = c; b.setAttribute("aria-pressed", "false");
      b.textContent = labels[c] || c[0].toUpperCase() + c.slice(1); bar.insertBefore(b, $("#gallery-count"));
    });
  };
  $$("#photo-grid > img").forEach(im => {
    const f = document.createElement("figure"); f.className = "gallery-item"; f.tabIndex = 0; f.dataset.cat = im.dataset.cat || "";
    const cat = im.dataset.cat || "", label = im.dataset.label || cat || "Photograph"; if (im.dataset.label && !labels[cat]) labels[cat] = im.dataset.label;
    if (!im.alt) { const name = decodeURIComponent(im.getAttribute("src").split("/").pop().replace(/\.[^.]+$/, "")).replace(/^\d+[-_ ]*/, "").replace(/[-_]+/g, " ").trim(); im.alt = name ? name[0].toUpperCase() + name.slice(1) : label; }
    im.replaceWith(f); f.append(im); f.insertAdjacentHTML("beforeend", `<figcaption>${esc(im.alt)}</figcaption>`);
    // check the file really exists; empty slots (missing files) are removed so they never count or show
    pending++; const settle = ok => { if (!ok) f.remove(); pending--; if (!pending) buildTabs(); refresh(); };
    const probe = new Image(); probe.onload = () => settle(true); probe.onerror = () => settle(false); probe.src = im.src;
  });
  bar.addEventListener("click", e => {
    const b = e.target.closest("button[data-filter]"); if (!b) return;
    $$("button[data-filter]", bar).forEach(x => { x.classList.toggle("active", x === b); x.setAttribute("aria-pressed", String(x === b)); });
    $$(".gallery-item", grid).forEach(f => f.hidden = !(b.dataset.filter === "all" || f.dataset.cat === b.dataset.filter));
    expanded = false; grid.classList.remove("swap"); void grid.offsetWidth; grid.classList.add("swap"); refresh();
  });
  moreBtn.addEventListener("click", () => {
    expanded = !expanded; refresh();
    if (expanded) items().slice(limit).forEach(f => f.classList.add("pop")); else { $$(".pop", grid).forEach(f => f.classList.remove("pop")); $("#portfolio").scrollIntoView({ behavior: "smooth" }); }
  });
  refresh();
  const show = () => { const im = frames[cur]; lbImg.src = im.src; lbImg.alt = im.alt; $(".lightbox-caption", box).textContent = im.alt; $(".lightbox-counter", box).textContent = `${pad(cur + 1)} / ${pad(frames.length)}`; };
  const step = d => { cur = (cur + d + frames.length) % frames.length; show(); };
  const openBox = fig => { frames = shown().map(f => $("img", f)); cur = frames.indexOf($("img", fig)); if (cur < 0) return; show(); box.classList.add("open"); box.setAttribute("aria-hidden", "false"); lock(); };
  const closeBox = () => { box.classList.remove("open"); box.setAttribute("aria-hidden", "true"); lock(); };
  grid.addEventListener("click", e => { const f = e.target.closest(".gallery-item"); if (f) openBox(f); });
  grid.addEventListener("keydown", e => { const f = e.target.closest(".gallery-item"); if (f && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openBox(f); } });
  $(".lightbox-close", box).onclick = closeBox; $(".lightbox-prev", box).onclick = () => step(-1); $(".lightbox-next", box).onclick = () => step(1);
  box.addEventListener("click", e => { if (e.target === box) closeBox(); });
  document.addEventListener("keydown", e => {
    if (!box.classList.contains("open")) return;
    if (e.key === "Escape") closeBox(); if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1);
  });

  // Booking form
  const form = $("#booking-form"), msg = $("#form-message");
  form.addEventListener("submit", async e => {
    e.preventDefault(); if (!form.reportValidity()) return;
    const data = Object.fromEntries(new FormData(form).entries()), btn = $("button[type=submit]", form), label = $("span", btn);
    btn.disabled = true; label.textContent = "Sending enquiry..."; msg.textContent = "";
    if (data.website) { msg.textContent = "Your enquiry has been submitted."; form.reset(); }   // honeypot: bots only
    else if (form.dataset.endpoint) {
      try {
        const res = await fetch(form.dataset.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ ...data, status: "Pending", source: "Portfolio website", submittedAt: new Date().toISOString() }), redirect: "follow" });
        const out = await res.json();
        if (!res.ok || !out.ok) throw new Error(out.error || "Service error");
        msg.textContent = "Your enquiry has been submitted. The photographer will contact you after reviewing availability."; form.reset();
      } catch (err) { msg.textContent = "Could not confirm submission. Please contact the photographer directly using the email or phone in the footer."; }
    } else {
      const body = `New photography enquiry\n\nName: ${data.name}\nEmail: ${data.email}\nPhone: ${data.phone}\nCategory: ${data.category}\nPreferred date: ${data.date}\nPreferred time: ${data.time}\nLocation: ${data.location || "Not provided"}\nMessage: ${data.message || "Not provided"}\n\nStatus: Pending`;
      msg.textContent = "Opening your email app. Please review and press Send to submit your enquiry.";
      location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent("Photography enquiry — " + data.name)}&body=${encodeURIComponent(body)}`;
    }
    btn.disabled = false; label.textContent = "Send booking enquiry";
  });
  const d = new Date(); $('input[name="date"]').min = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  // Motion: scroll reveal, cursor, magnetic buttons, parallax (desktop, no reduced-motion)
  const rev = $$(".reveal");
  if (!reduce && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } }), { threshold: .12, rootMargin: "0px 0px -35px 0px" });
    rev.forEach(el => io.observe(el));
  } else rev.forEach(el => el.classList.add("visible"));
  if (!reduce && wide) {
    const dot = $(".cursor-dot"), ring = $(".cursor-ring"); let x = 0, y = 0, rx = 0, ry = 0;
    addEventListener("mousemove", e => { x = e.clientX; y = e.clientY; dot.style.left = x + "px"; dot.style.top = y + "px"; });
    (function f() { rx += (x - rx) * .16; ry += (y - ry) * .16; ring.style.left = rx + "px"; ring.style.top = ry + "px"; requestAnimationFrame(f); })();
    document.addEventListener("mouseover", e => ring.classList.toggle("hover", !!e.target.closest("a,button,.gallery-item")));
    $$(".magnetic").forEach(el => { el.addEventListener("mousemove", e => { const r = el.getBoundingClientRect(); el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .08}px,${(e.clientY - r.top - r.height / 2) * .08}px)`; }); el.addEventListener("mouseleave", () => el.style.transform = ""); });
    const hero = $(".hero-image"), mani = $(".manifesto-bg");
    addEventListener("scroll", () => {
      if (scrollY < innerHeight) hero.style.transform = `translateY(${scrollY * .12}px)`;
      const r = mani.parentElement.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) mani.style.transform = `translateY(${r.top * .035}px)`;
    }, { passive: true });
  }
})();
