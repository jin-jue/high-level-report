(function () {
  const rootPath = document.body.dataset.root || "../../";
  const dataPath = document.body.dataset.report || "./data.json";

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function sourceBadge(type) {
    if (!type) return "";
    const label =
      type === "official" ? "Official" :
      type === "benchmark" ? "Benchmark" :
      type === "reported" ? "Reported" :
      type === "press" ? "Press" : type;
    return '<span class="badge badge-' + escapeHtml(type) + '">' + escapeHtml(label) + "</span>";
  }

  function barsHtml(chart) {
    const max = Math.max.apply(null, chart.bars.map(function (b) { return Number(b.value) || 0; }).concat([0.0001]));
    return (
      '<article class="card">' +
        "<h3>" + escapeHtml(chart.title) + "</h3>" +
        '<p class="muted">' + escapeHtml(chart.caption || "") + " " + sourceBadge(chart.sourceType) + "</p>" +
        '<div class="bars" role="img" aria-label="' + escapeHtml(chart.title) + '">' +
          chart.bars.map(function (bar) {
            const pct = Math.max(4, Math.round((Number(bar.value) / max) * 100));
            return (
              '<div class="bar-row">' +
                '<div class="bar-meta"><span>' + escapeHtml(bar.label) + "</span><strong>" + escapeHtml(bar.display) + "</strong></div>" +
                '<div class="bar-track"><div class="bar-fill" data-width="' + pct + '"></div></div>' +
                (bar.meta ? '<div class="metric-detail">' + escapeHtml(bar.meta) + "</div>" : "") +
              "</div>"
            );
          }).join("") +
        "</div>" +
      "</article>"
    );
  }

  function tableHtml(table, clickable) {
    return (
      '<div class="table-wrap" tabindex="0" role="region" aria-label="' + escapeHtml(table.caption || "Data table") + '">' +
        "<table>" +
          (table.caption ? "<caption class=\"visually-hidden\">" + escapeHtml(table.caption) + "</caption>" : "") +
          "<thead><tr>" + table.columns.map(function (c) { return "<th scope=\"col\">" + escapeHtml(c) + "</th>"; }).join("") + "</tr></thead>" +
          "<tbody>" +
            table.rows.map(function (row, idx) {
              const id = clickable ? ' data-niche-index="' + idx + '"' : "";
              return "<tr" + id + ">" + row.map(function (cell, i) {
                const tag = i === 0 ? "th" : "td";
                const scope = i === 0 ? ' scope="row"' : "";
                return "<" + tag + scope + ">" + escapeHtml(cell) + "</" + tag + ">";
              }).join("") + "</tr>";
            }).join("") +
          "</tbody>" +
        "</table>" +
      "</div>"
    );
  }

  function scatterSvg(niches, axes, quadrants) {
    const w = 640, h = 420, pad = 56;
    const innerW = w - pad * 2, innerH = h - pad * 2;
    function xPos(score) { return pad + (score / 100) * innerW; }
    function yPos(score) { return pad + innerH - (score / 100) * innerH; }
    const placed = [];
    const points = niches.map(function (n) {
      let x = xPos(n.reachScore);
      let y = yPos(n.payoutScore);
      let guard = 0;
      while (placed.some(function (p) { return Math.hypot(p.x - x, p.y - y) < 24; }) && guard < 16) {
        const angle = (guard * 0.9) + (n.rank * 0.4);
        x += Math.cos(angle) * 12;
        y += Math.sin(angle) * 12;
        guard += 1;
      }
      placed.push({ x: x, y: y });
      return (
        '<g class="point" data-niche-id="' + escapeHtml(n.id) + '" tabindex="0" role="button" aria-label="Inspect ' + escapeHtml(n.name) + '">' +
          '<circle class="hit" cx="' + x + '" cy="' + y + '" r="16" fill="transparent"></circle>' +
          '<circle cx="' + x + '" cy="' + y + '" r="9"></circle>' +
          '<text x="' + (x + 12) + '" y="' + (y - 10) + '">#' + n.rank + "</text>" +
        "</g>"
      );
    }).join("");
    return (
      '<svg class="scatter" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="Reach versus monetization scatter chart">' +
        '<rect x="' + pad + '" y="' + pad + '" width="' + innerW + '" height="' + innerH + '" fill="none" class="axis"></rect>' +
        '<line class="grid" x1="' + (pad + innerW / 2) + '" y1="' + pad + '" x2="' + (pad + innerW / 2) + '" y2="' + (pad + innerH) + '"></line>' +
        '<line class="grid" x1="' + pad + '" y1="' + (pad + innerH / 2) + '" x2="' + (pad + innerW) + '" y2="' + (pad + innerH / 2) + '"></line>' +
        '<text class="q-label" x="' + (pad + 8) + '" y="' + (pad + 14) + '">' + escapeHtml(quadrants[0]) + "</text>" +
        '<text class="q-label" x="' + (pad + innerW - 8) + '" y="' + (pad + 14) + '" text-anchor="end">' + escapeHtml(quadrants[1]) + "</text>" +
        '<text class="q-label" x="' + (pad + 8) + '" y="' + (pad + innerH - 8) + '">' + escapeHtml(quadrants[2]) + "</text>" +
        '<text class="q-label" x="' + (pad + innerW - 8) + '" y="' + (pad + innerH - 8) + '" text-anchor="end">' + escapeHtml(quadrants[3]) + "</text>" +
        '<text class="axis-label" x="' + (w / 2) + '" y="' + (h - 16) + '" text-anchor="middle">' + escapeHtml(axes.x[0] + "  →  " + axes.x[1]) + "</text>" +
        '<text class="axis-label" transform="translate(16 ' + (h / 2) + ') rotate(-90)" text-anchor="middle">' + escapeHtml(axes.y[0] + "  →  " + axes.y[1]) + "</text>" +
        points +
      "</svg>"
    );
  }

  function inspectorHtml(n) {
    if (!n) return '<p class="empty">Select a niche to inspect its playbook.</p>';
    return (
      '<div class="inspector" id="niche-inspector">' +
        "<h3>Niche Playbook Inspector · #" + n.rank + " " + escapeHtml(n.name) + "</h3>" +
        '<dl class="props">' +
          prop("Reach vs payout", n.reachLabel + " reach · " + n.payoutLabel) +
          prop("Audience / density", n.audience || n.premiumDensity || "—") +
          prop("RPM / payout profile", n.rpmRange || n.monetizationMix || "—") +
          prop("Best platform features", n.bestFeatures) +
          prop("Winning hooks and cadence", n.hooksAndCadence) +
          prop("Essence angle", n.essenceAngle) +
        "</dl>" +
        '<div class="proscons">' +
          "<div><strong>What makes this niche win</strong><ul>" + (n.wins || []).map(function (w) { return "<li>" + escapeHtml(w) + "</li>"; }).join("") + "</ul></div>" +
          "<div><strong>Risks and demonetization traps</strong><ul>" + (n.risks || []).map(function (w) { return "<li>" + escapeHtml(w) + "</li>"; }).join("") + "</ul></div>" +
        "</div>" +
      "</div>"
    );
  }

  function prop(label, value) {
    return '<div class="prop"><dt>' + escapeHtml(label) + "</dt><dd>" + escapeHtml(value || "—") + "</dd></div>";
  }

  function renderReport(data) {
    document.title = data.title + " · High-Level Reports";
    const toc = document.getElementById("toc-list");
    toc.innerHTML = data.toc.map(function (item) {
      return '<li><a href="#' + escapeHtml(item.id) + '">' + escapeHtml(item.label) + "</a></li>";
    }).join("");

    const app = document.getElementById("report-root");
    const updateFilters = data.updates.filters || [];
    const monthFilters = data.updates.monthFilters || [];

    app.innerHTML =
      '<section class="hero section" id="overview" tabindex="-1">' +
        '<p class="kicker">' + escapeHtml(data.kicker || data.platformLabel) + " · Updated " + escapeHtml(data.updated) + "</p>" +
        "<h1 id=\"content\" tabindex=\"-1\">" + escapeHtml(data.title) + "</h1>" +
        '<p class="lede">' + escapeHtml(data.summary) + "</p>" +
        '<div class="metrics">' +
          data.metrics.map(function (m) {
            return '<article class="metric"><div class="metric-value">' + escapeHtml(m.value) + "</div><div class=\"metric-label\">" + escapeHtml(m.label) + "</div><div class=\"metric-detail\">" + escapeHtml(m.detail || "") + " " + sourceBadge(m.sourceType) + "</div></article>";
          }).join("") +
        "</div>" +
        "<p>" + escapeHtml(data.overview) + "</p>" +
        (data.shortVersion ? "<ul>" + data.shortVersion.map(function (s) { return "<li>" + escapeHtml(s) + "</li>"; }).join("") + "</ul>" : "") +
        '<div class="callout" data-tone="info"><strong>' + escapeHtml(data.takeawayLead || "Takeaway") + "</strong>" + escapeHtml(data.takeaway) + "</div>" +
      "</section>" +

      '<section class="section" id="updates" tabindex="-1">' +
        '<div class="section-head"><div><h2>' + escapeHtml(data.updates.heading) + "</h2><p class=\"muted\">" + escapeHtml(data.updates.caption || "") + "</p></div></div>" +
        '<div class="filters" id="update-filters">' +
          updateFilters.map(function (f, i) {
            return '<button type="button" class="filter-btn' + (i === 0 ? " is-active" : "") + '" data-update-filter="' + escapeHtml(f.value) + '">' + escapeHtml(f.label) + "</button>";
          }).join("") +
        "</div>" +
        (monthFilters.length ? '<div class="filters" id="month-filters" style="margin-top:8px">' +
          monthFilters.map(function (f, i) {
            return '<button type="button" class="filter-btn' + (i === 0 ? " is-active" : "") + '" data-month-filter="' + escapeHtml(f.value) + '">' + escapeHtml(f.label) + "</button>";
          }).join("") +
        "</div>" : "") +
        '<div class="timeline" id="timeline"></div>' +
      "</section>" +

      (data.trends ? (
        '<section class="section" id="trends" tabindex="-1">' +
          '<div class="section-head"><div><h2>' + escapeHtml(data.trends.heading) + "</h2><p class=\"muted\">" + escapeHtml(data.trends.caption || "") + "</p></div></div>" +
          '<div class="filters" id="trend-filters"></div>' +
          '<div class="timeline" id="trend-list"></div>' +
        "</section>"
      ) : "") +

      '<section class="section" id="mechanics" tabindex="-1">' +
        '<div class="section-head"><div><h2>' + escapeHtml(data.mechanics.heading) + "</h2><p class=\"muted\">" + escapeHtml(data.mechanics.caption || "") + "</p></div></div>" +
        "<p>" + escapeHtml(data.mechanics.intro) + "</p>" +
        '<div class="chart-grid">' + data.mechanics.charts.map(barsHtml).join("") + "</div>" +
        (data.mechanics.callouts || []).map(function (c) {
          return '<div class="callout" data-tone="' + escapeHtml(c.tone || "info") + '"><strong>' + escapeHtml(c.lead) + "</strong>" + escapeHtml(c.body) + "</div>";
        }).join("") +
        (data.mechanics.properties ? '<article class="card"><h3>' + escapeHtml(data.mechanics.propertiesTitle || "Rules") + '</h3><dl class="props">' + data.mechanics.properties.map(function (p) { return prop(p.label, p.value); }).join("") + "</dl></article>" : "") +
        (data.mechanics.tables || []).map(function (t) {
          return "<h3>" + escapeHtml(t.caption) + " " + sourceBadge(t.sourceType) + "</h3>" + tableHtml(t, false);
        }).join("") +
        (data.mechanics.notes ? "<ul>" + data.mechanics.notes.map(function (n) { return "<li>" + escapeHtml(n) + "</li>"; }).join("") + "</ul>" : "") +
      "</section>" +

      '<section class="section" id="niches" tabindex="-1">' +
        '<div class="section-head"><div><h2>' + escapeHtml(data.niches.heading) + "</h2><p class=\"muted\">" + escapeHtml(data.niches.caption || "") + "</p></div></div>" +
        '<div class="callout"><strong>Editorial note</strong>' + escapeHtml(data.niches.caveat || "") + "</div>" +
        '<div class="toolbar">' +
          '<button type="button" class="filter-btn is-active" data-niche-filter="all">All 10</button>' +
          '<button type="button" class="filter-btn" data-niche-filter="high_payout">High Payout</button>' +
          '<button type="button" class="filter-btn" data-niche-filter="high_reach">High Reach</button>' +
          '<button type="button" class="filter-btn" data-niche-filter="essence_fit">Essence Fit</button>' +
          '<input class="search" id="niche-search" type="search" placeholder="Search niches" aria-label="Search niches">' +
          '<label class="visually-hidden" for="niche-select">Inspect niche playbook</label>' +
          '<select class="search" id="niche-select"></select>' +
        "</div>" +
        '<div class="scatter-wrap" id="scatter"></div>' +
        '<div id="niche-table"></div>' +
        '<div id="inspector-slot"></div>' +
      "</section>" +

      '<section class="section" id="playbook" tabindex="-1">' +
        '<div class="section-head"><div><h2>' + escapeHtml(data.playbook.heading) + "</h2><p class=\"muted\">" + escapeHtml(data.playbook.caption || "") + "</p></div></div>" +
        '<div class="workflow">' + data.playbook.workflow.map(function (s) {
          return '<article class="step-card"><strong>' + escapeHtml(s.label) + "</strong><p class=\"muted\">" + escapeHtml(s.detail) + "</p></article>";
        }).join("") + "</div>" +
        '<div class="steps">' + data.playbook.steps.map(function (s) {
          return "<article><h3>" + escapeHtml(s.title) + "</h3><p>" + escapeHtml(s.detail) + "</p></article>";
        }).join("") + "</div>" +
        "<h3>Essence pillar-to-format map</h3>" +
        tableHtml({ caption: "Essence pillar mapping", columns: data.playbook.pillars.columns, rows: data.playbook.pillars.rows }, false) +
        "<h3>Guardrails</h3><ul>" + data.playbook.guardrails.map(function (g) { return "<li>" + escapeHtml(g) + "</li>"; }).join("") + "</ul>" +
        (data.playbook.blueprint ? (
          '<div class="code-block">' +
            '<div class="copy-row"><strong>' + escapeHtml(data.playbook.blueprintLabel || "Routine blueprint") + '</strong>' +
            '<span><button type="button" class="copy-btn" id="copy-blueprint">Copy</button> <span class="copy-status" id="copy-status" role="status"></span></span></div>' +
            '<pre id="blueprint-text">' + escapeHtml(data.playbook.blueprint) + "</pre>" +
          "</div>"
        ) : "") +
      "</section>" +

      (data.caveats ? '<section class="section" id="caveats" tabindex="-1"><h2>Caveats</h2><ul>' + data.caveats.map(function (c) { return "<li>" + escapeHtml(c) + "</li>"; }).join("") + "</ul></section>" : "") +

      '<section class="section" id="sources" tabindex="-1">' +
        '<div class="section-head"><div><h2>Verified Sources Directory</h2><p class="muted">' + data.sources.length + " verified sources from the research file.</p></div>" +
        '<input class="search" id="source-search" type="search" placeholder="Search sources" aria-label="Search sources"></div>' +
        '<details open><summary>Show or hide source cards</summary><div class="sources-grid" id="sources-grid"></div></details>' +
      "</section>";

    const state = {
      updateFilter: "all",
      monthFilter: "all",
      nicheFilter: "all",
      nicheQuery: "",
      selectedNicheId: data.niches.items[0].id,
      sourceQuery: "",
      trendFilter: "all",
    };

    function renderTimeline() {
      const key = data.updates.filterKey;
      const items = data.updates.items.filter(function (item) {
        const groupOk = state.updateFilter === "all" || item[key] === state.updateFilter;
        const monthOk = state.monthFilter === "all" || item.month === state.monthFilter || String(item.date).indexOf(state.monthFilter) === 0;
        return groupOk && monthOk;
      });
      const el = document.getElementById("timeline");
      el.innerHTML = items.length ? items.map(function (item) {
        return (
          '<article class="timeline-item">' +
            '<div class="timeline-top"><strong>' + escapeHtml(item.date) + "</strong><span class=\"status status-" + escapeHtml(item.statusTone || "success") + '">' + escapeHtml(item.status) + "</span></div>" +
            "<h3>" + escapeHtml(item.title) + "</h3>" +
            "<p>" + escapeHtml(item.detail) + "</p>" +
            (item.impact ? "<p class=\"muted\"><strong>Creator impact:</strong> " + escapeHtml(item.impact) + "</p>" : "") +
            (item.reaction ? "<p class=\"muted\"><strong>Reaction:</strong> " + escapeHtml(item.reaction) + "</p>" : "") +
          "</article>"
        );
      }).join("") : '<p class="empty">No updates match these filters.</p>';
    }

    function renderTrends() {
      if (!data.trends) return;
      const periods = ["all"].concat(Array.from(new Set(data.trends.items.map(function (t) { return t.period; }))));
      document.getElementById("trend-filters").innerHTML = periods.map(function (p) {
        return '<button type="button" class="filter-btn' + (state.trendFilter === p ? " is-active" : "") + '" data-trend-filter="' + escapeHtml(p) + '">' + escapeHtml(p === "all" ? "All waves" : p) + "</button>";
      }).join("");
      const items = data.trends.items.filter(function (t) { return state.trendFilter === "all" || t.period === state.trendFilter; });
      document.getElementById("trend-list").innerHTML = items.map(function (t) {
        return '<article class="timeline-item"><div class="timeline-top"><strong>' + escapeHtml(t.period) + "</strong></div><h3>" + escapeHtml(t.trend) + "</h3><p>" + escapeHtml(t.signal) + "</p><p class=\"muted\"><strong>Essence opportunity:</strong> " + escapeHtml(t.opportunity) + "</p></article>";
      }).join("");
    }

    function filteredNiches() {
      const q = state.nicheQuery.trim().toLowerCase();
      return data.niches.items.filter(function (n) {
        const catOk = state.nicheFilter === "all" || (n.categories || []).indexOf(state.nicheFilter) !== -1;
        const text = [n.name, n.bestFeatures, n.essenceAngle, n.rpmRange, n.audience].join(" ").toLowerCase();
        return catOk && (!q || text.indexOf(q) !== -1);
      });
    }

    function renderNiches() {
      const list = filteredNiches();
      if (list.length && !list.some(function (n) { return n.id === state.selectedNicheId; })) {
        state.selectedNicheId = list[0].id;
      }
      document.getElementById("scatter").innerHTML = list.length
        ? scatterSvg(list, data.niches.axes, data.niches.quadrants) +
          '<div class="scatter-legend">' + list.map(function (n) {
            return '<button type="button" class="filter-btn' + (n.id === state.selectedNicheId ? " is-active" : "") + '" data-niche-jump="' + escapeHtml(n.id) + '">#' + n.rank + "</button>";
          }).join("") + "</div>"
        : '<p class="empty">No niches match these filters.</p>';
      document.getElementById("niche-select").innerHTML = data.niches.items.map(function (n) {
        return '<option value="' + escapeHtml(n.id) + '"' + (n.id === state.selectedNicheId ? " selected" : "") + ">#" + n.rank + " — " + escapeHtml(n.name) + "</option>";
      }).join("");
      document.getElementById("niche-table").innerHTML = tableHtml({
        caption: "Top 10 niches",
        columns: ["#", "Niche", "Reach", "Payout", "Best features", "Primary risk"],
        rows: list.map(function (n) {
          return [String(n.rank), n.name, n.reachLabel, n.payoutLabel, n.bestFeatures, n.riskSummary];
        }),
      }, true);
      const selected = list.find(function (n) { return n.id === state.selectedNicheId; }) || null;
      document.getElementById("inspector-slot").innerHTML = inspectorHtml(selected);
      document.querySelectorAll("#niche-table tbody tr").forEach(function (row, idx) {
        const niche = list[idx];
        if (!niche) return;
        row.dataset.nicheId = niche.id;
        if (niche.id === state.selectedNicheId) row.classList.add("is-selected");
        row.addEventListener("click", function () { selectNiche(niche.id); });
      });
      document.querySelectorAll(".scatter .point").forEach(function (pt) {
        if (pt.dataset.nicheId === state.selectedNicheId) pt.classList.add("is-active");
        pt.addEventListener("click", function () { selectNiche(pt.dataset.nicheId); });
        pt.addEventListener("keydown", function (e) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            selectNiche(pt.dataset.nicheId);
          }
        });
      });
      document.querySelectorAll("[data-niche-jump]").forEach(function (btn) {
        btn.addEventListener("click", function () { selectNiche(btn.dataset.nicheJump); });
      });
    }

    function selectNiche(id) {
      state.selectedNicheId = id;
      renderNiches();
      document.getElementById("niche-inspector")?.scrollIntoView({ block: "nearest" });
    }

    function renderSources() {
      const q = state.sourceQuery.trim().toLowerCase();
      const items = data.sources.filter(function (s) {
        const text = [s.title, s.site, s.date, s.url].join(" ").toLowerCase();
        return !q || text.indexOf(q) !== -1;
      });
      document.getElementById("sources-grid").innerHTML = items.map(function (s, i) {
        return (
          '<a class="source-card" href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener noreferrer">' +
            "<strong>" + (i + 1) + ". " + escapeHtml(s.title) + "</strong>" +
            '<div class="source-meta">' + escapeHtml(s.site) + " · " + escapeHtml(s.date) + "</div>" +
            '<div class="source-meta">' + escapeHtml(s.url) + "</div>" +
          "</a>"
        );
      }).join("") || '<p class="empty">No sources match that search.</p>';
    }

    document.getElementById("update-filters").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-update-filter]");
      if (!btn) return;
      state.updateFilter = btn.dataset.updateFilter;
      document.querySelectorAll("[data-update-filter]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      renderTimeline();
    });
    document.getElementById("month-filters")?.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-month-filter]");
      if (!btn) return;
      state.monthFilter = btn.dataset.monthFilter;
      document.querySelectorAll("[data-month-filter]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
      renderTimeline();
    });
    document.getElementById("trend-filters")?.addEventListener("click", function (e) {
      const btn = e.target.closest("[data-trend-filter]");
      if (!btn) return;
      state.trendFilter = btn.dataset.trendFilter;
      renderTrends();
    });
    document.querySelectorAll("[data-niche-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.nicheFilter = btn.dataset.nicheFilter;
        document.querySelectorAll("[data-niche-filter]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        renderNiches();
      });
    });
    document.getElementById("niche-search").addEventListener("input", function (e) {
      state.nicheQuery = e.target.value;
      renderNiches();
    });
    document.getElementById("niche-select").addEventListener("change", function (e) {
      selectNiche(e.target.value);
    });
    document.getElementById("source-search").addEventListener("input", function (e) {
      state.sourceQuery = e.target.value;
      renderSources();
    });
    document.getElementById("copy-blueprint")?.addEventListener("click", async function () {
      const text = data.playbook.blueprint;
      const status = document.getElementById("copy-status");
      try {
        await navigator.clipboard.writeText(text);
        status.textContent = "Copied";
      } catch {
        status.textContent = "Copy failed";
      }
      setTimeout(function () { status.textContent = ""; }, 2000);
    });

    renderTimeline();
    renderTrends();
    renderNiches();
    renderSources();
    requestAnimationFrame(function () {
      document.querySelectorAll(".bar-fill").forEach(function (el) {
        el.style.width = el.dataset.width + "%";
      });
    });
    setupScrollspy();
  }

  function setupScrollspy() {
    const links = Array.from(document.querySelectorAll("#toc-list a"));
    const sections = links.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);
    function sync() {
      let current = sections[0];
      const y = window.scrollY + 120;
      sections.forEach(function (sec) {
        if (sec.offsetTop <= y) current = sec;
      });
      links.forEach(function (a) {
        a.setAttribute("aria-current", current && a.getAttribute("href") === "#" + current.id ? "true" : "false");
      });
    }
    document.addEventListener("scroll", sync, { passive: true });
    sync();
  }

  fetch(dataPath)
    .then(function (res) {
      if (!res.ok) throw new Error("Failed to load report data");
      return res.json();
    })
    .then(renderReport)
    .catch(function (err) {
      document.getElementById("report-root").innerHTML = '<p class="empty">Could not load this report. ' + escapeHtml(err.message) + "</p>";
    });

  document.getElementById("back-to-top")?.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const toc = document.querySelector(".toc");
  const tocToggle = document.querySelector(".toc-toggle");
  if (toc && tocToggle && window.matchMedia("(max-width: 980px)").matches) {
    toc.classList.add("is-collapsed");
    tocToggle.setAttribute("aria-expanded", "false");
  }
  tocToggle?.addEventListener("click", function () {
    const collapsed = toc.classList.toggle("is-collapsed");
    tocToggle.setAttribute("aria-expanded", String(!collapsed));
  });
  document.getElementById("toc-list")?.addEventListener("click", function (e) {
    if (e.target.closest("a") && window.matchMedia("(max-width: 980px)").matches && toc && tocToggle) {
      toc.classList.add("is-collapsed");
      tocToggle.setAttribute("aria-expanded", "false");
    }
  });

  function syncHeaderHeight() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
  }
  syncHeaderHeight();
  window.addEventListener("resize", syncHeaderHeight);
})();
