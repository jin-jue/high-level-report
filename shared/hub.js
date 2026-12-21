(function () {
  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  const state = { platform: "all", query: "" };

  function render(manifest) {
    const grid = document.getElementById("report-grid");
    const q = state.query.trim().toLowerCase();
    const reports = manifest.reports.filter(function (r) {
      const platformOk = state.platform === "all" || r.platform === state.platform;
      const text = [r.title, r.summary, r.platformLabel, r.headlineMetric.value, r.headlineMetric.label].join(" ").toLowerCase();
      return platformOk && (!q || text.indexOf(q) !== -1);
    });
    grid.innerHTML = reports.length ? reports.map(function (r) {
      return (
        '<a class="report-card" href="' + escapeHtml(r.href) + '">' +
          '<p class="kicker">' + escapeHtml(r.platformLabel) + " · Updated " + escapeHtml(r.updated) + "</p>" +
          "<h2>" + escapeHtml(r.title) + "</h2>" +
          '<p class="muted">' + escapeHtml(r.summary) + "</p>" +
          '<p><strong>' + escapeHtml(r.headlineMetric.value) + "</strong> · " + escapeHtml(r.headlineMetric.label) + "</p>" +
          "<span>Open report →</span>" +
        "</a>"
      );
    }).join("") : '<p class="empty">No reports match that filter.</p>';
  }

  fetch("./reports.json")
    .then(function (res) {
      if (!res.ok) throw new Error("Failed to load reports.json");
      return res.json();
    })
    .then(function (manifest) {
      document.getElementById("hub-summary").textContent = manifest.site.summary;
      const filters = document.getElementById("hub-filters");
      filters.innerHTML = [{ id: "all", label: "All platforms" }].concat(manifest.platforms).map(function (p, i) {
        return '<button type="button" class="filter-btn' + (i === 0 ? " is-active" : "") + '" data-platform="' + escapeHtml(p.id) + '">' + escapeHtml(i === 0 ? "All categories" : p.label) + "</button>";
      }).join("");
      filters.addEventListener("click", function (e) {
        const btn = e.target.closest("[data-platform]");
        if (!btn) return;
        state.platform = btn.dataset.platform;
        filters.querySelectorAll("[data-platform]").forEach(function (b) { b.classList.toggle("is-active", b === btn); });
        render(manifest);
      });
      document.getElementById("hub-search").addEventListener("input", function (e) {
        state.query = e.target.value;
        render(manifest);
      });
      render(manifest);
    })
    .catch(function (err) {
      document.getElementById("report-grid").innerHTML = '<p class="empty">Could not load the report directory. ' + escapeHtml(err.message) + "</p>";
    });
})();
