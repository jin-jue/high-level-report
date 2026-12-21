(function () {
  const CHECKLIST_KEY = "poe2-act-bonuses-checklist-v1";
  const dataPath = document.body.dataset.report || "./data.json";

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function slugify(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }

  function questId(quest) {
    return "act" + quest.act + "-" + slugify(quest.zone) + "-" + slugify(quest.name);
  }

  function readChecklist() {
    try {
      const raw = localStorage.getItem(CHECKLIST_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeChecklist(state) {
    try {
      localStorage.setItem(CHECKLIST_KEY, JSON.stringify(state));
    } catch {
      /* private mode or blocked storage */
    }
  }

  function isPermanentWarning(quest) {
    const flag = String(quest.missableOrChoice || "");
    return /PERMANENT|ONE-TIME|Choice \(check build defense\)/i.test(flag);
  }

  function isMissable(quest) {
    return /Missable/i.test(String(quest.missableOrChoice || ""));
  }

  function rewardMatches(quest, filter) {
    if (filter === "all") return true;
    const cat = quest.rewardCategory;
    if (filter === "spirit") return cat === "Spirit";
    if (filter === "passive") return cat === "Passive Points";
    if (filter === "resist") return cat === "Resistance";
    if (filter === "life-mana") return cat === "Life" || cat === "Mana";
    if (filter === "charm") return cat === "Charm Slot";
    if (filter === "choice") return cat === "Permanent Choice" || cat === "Choice" || /CHOICE|Choice/i.test(quest.missableOrChoice || "");
    if (filter === "unlock") return cat === "Unlock" || cat === "Ascendancy";
    return true;
  }

  function classMatchesAttribute(cls, attr) {
    if (attr === "all") return true;
    return String(cls.attributes || "").toLowerCase().indexOf(attr) !== -1;
  }

  function classMatchesRole(cls, role) {
    if (role === "all") return true;
    return (cls.bestBuilds || []).some(function (b) {
      return String(b.role || "").toLowerCase().indexOf(role) !== -1;
    });
  }

  function colorClass(color) {
    const first = String(color || "").split("/")[0].trim().toLowerCase();
    if (first.indexOf("yellow") !== -1) return "color-yellow";
    if (first.indexOf("gold") !== -1) return "color-gold";
    if (first.indexOf("blue") !== -1) return "color-blue";
    if (first.indexOf("teal") !== -1) return "color-teal";
    if (first.indexOf("green") !== -1) return "color-green";
    if (first.indexOf("orange") !== -1) return "color-orange";
    if (first.indexOf("red") !== -1) return "color-red";
    if (first.indexOf("brown") !== -1) return "color-brown";
    if (first.indexOf("purple") !== -1) return "color-purple";
    return "color-gold";
  }

  function groupedRules(items) {
    const groups = [];
    items.forEach(function (item) {
      if (item.category === "Endgame & Trading") {
        groups.push({
          category: "Endgame & Atlas",
          do: "Pre-roll Waystones in batches and 3-to-1 reforge excess low Waystones.",
          dont: "Don't run bare white Waystones in mid-to-high tiers, or enter T15+ Citadels undergeared (1 attempt only).",
          why: "Modifier count increases Waystone drops and unlocks up to 3 Tablet slots (6+ mods), and Citadels allow only one attempt.",
        });
        groups.push({
          category: "Trading & Town Loop",
          do: "Use a Quad Dump Tab with Tab Affinities and use Currency Exchange for stackables.",
          dont: "Don't buy stash tabs right before a 3-week sale weekend.",
          why: "Affinity dump tabs keep the town loop fast, Currency Exchange converts stackables instantly, and sales save ~20% on points.",
        });
        return;
      }
      groups.push(item);
    });
    return groups;
  }

  function render(data) {
    document.title = data.title + " · High-Level Reports";
    const quests = data.secretQuestsAndBonuses || [];
    const classes = data.classes || [];
    const builds = classes.flatMap(function (cls) {
      return (cls.bestBuilds || []).map(function (build) {
        return Object.assign({ classId: cls.id, className: cls.name }, build);
      });
    });
    const sources = data.sources || [];
    const directory = data.creatorDirectory || { websites: [], tools: [], youtubeChannels: [] };
    const snapshot = data.patchSnapshot || {};
    const stash = data.stashGuide || {};

    const root = document.getElementById("report-root");
    root.innerHTML =
      '<section class="hero section poe2-hero" id="overview" tabindex="-1">' +
        '<p class="kicker">Path of Exile 2 · Updated ' + escapeHtml(data.updated) + "</p>" +
        "<h1 id=\"content\" tabindex=\"-1\">" + escapeHtml(data.title) + "</h1>" +
        '<div class="badge-row">' +
          '<span class="pill-badge">Patch ' + escapeHtml(snapshot.version || "1.0.0c Hotfix 5") + "</span>" +
          '<span class="pill-badge gold">' + escapeHtml(snapshot.league || "Conquerors of Wraeclast") + "</span>" +
          '<span class="pill-badge">Updated Dec 21, 2026</span>' +
        "</div>" +
        '<p class="lede">' + escapeHtml(data.summary) + "</p>" +
        '<div class="metrics kpi-5">' +
          kpi("10", "Playable Classes", "Includes Duelist & Shadow (new in 1.0)") +
          kpi("26", "Ascendancies", "Marauder & Templar still upcoming") +
          kpi(String(builds.length), "Top Builds", "December 2026 consensus 1.0 builds") +
          kpi(String(quests.length), "Act 1-6 Permanent Bonuses", "+100 Spirit, 24 Weapon Set pts, +40% res, +1 Charm") +
          kpi(String(sources.length), "Verified Sources", "Patch notes, guides, tools, and databases") +
        "</div>" +
        '<div class="snapshot-grid">' +
          '<article class="card"><h2>1.0 snapshot</h2><dl class="props">' +
            prop("Live patch", data.patchVersion) +
            prop("Release", (snapshot.releaseDate || "") + " · Latest hotfix " + (snapshot.latestHotfixDate || "")) +
            prop("Platforms", (snapshot.platforms || []).join(", ")) +
            prop("Access", snapshot.freeToPlay ? "Free-to-play after the Dec 11, 2026 1.0 launch" : "See patch notes") +
          "</dl></article>" +
          '<article class="card"><h2>Campaign totals</h2><p class="muted">+100 Spirit, 24 Weapon Set Passive Skill Points, +40% Elemental Resistances (including tattoos), +1 Charm Slot, +20 flat &amp; +5% Max Life, +5% Max Mana, plus permanent choices and crafting/trial unlocks.</p>' +
            '<p class="muted">Atlas tree: 75 points. Waystones T1-T16, 3 Atlas Masters, and 100+ Conquerors castles.</p></article>' +
        "</div>" +
        "<h2>Major 1.0 &amp; 1.0.0c changes</h2><ul>" +
          (snapshot.majorChanges || []).map(function (item) { return "<li>" + escapeHtml(item) + "</li>"; }).join("") +
        "</ul>" +
        '<details class="card"><summary>Announced upcoming changes (pending)</summary><ul>' +
          (snapshot.upcomingChanges || []).map(function (item) { return "<li>" + escapeHtml(item) + "</li>"; }).join("") +
        "</ul></details>" +
      "</section>" +

      '<section class="section" id="classes" tabindex="-1">' +
        '<div class="section-head"><div><h2>Classes &amp; Best Builds</h2><p class="muted">Select a class, filter by attribute or role, or jump straight to S-tier 1.0 builds.</p></div></div>' +
        '<search class="toolbar" id="class-toolbar">' +
          '<button type="button" class="filter-btn is-active" data-class-filter="all">All Classes</button>' +
          '<button type="button" class="filter-btn" data-class-filter="s-tier">S-Tier Builds</button>' +
          '<button type="button" class="filter-btn" data-attr-filter="all">All attributes</button>' +
          '<button type="button" class="filter-btn" data-attr-filter="strength">Strength</button>' +
          '<button type="button" class="filter-btn" data-attr-filter="dexterity">Dexterity</button>' +
          '<button type="button" class="filter-btn" data-attr-filter="intelligence">Intelligence</button>' +
          '<label class="visually-hidden" for="role-filter">Filter by role</label>' +
          '<select class="search" id="role-filter">' +
            '<option value="all">All roles</option>' +
            '<option value="league starter">League Starter</option>' +
            '<option value="mapper">Mapper</option>' +
            '<option value="bosser">Bosser</option>' +
            '<option value="ssf">SSF</option>' +
            '<option value="hardcore">Hardcore</option>' +
            '<option value="budget">Budget</option>' +
          "</select>" +
        "</search>" +
        '<div class="class-grid" id="class-grid"></div>' +
        '<div id="class-detail"></div>' +
      "</section>" +

      '<section class="section" id="bonuses" tabindex="-1">' +
        '<div class="section-head"><div><h2>Act 1–6 Secret Quests &amp; Permanent Bonuses</h2><p class="muted">Check off each bonus as you play. Progress is saved in this browser.</p></div></div>' +
        '<div class="callout" data-tone="warning"><strong>Permanent and missable rewards</strong>Venom Crypts and Ancestral Tattoos are permanent one-time choices. Spirit bosses, resistance bosses, and Weapon Set books can be revisited, but skipping them leaves the character weaker until you backtrack.</div>' +
        '<search class="toolbar">' +
          '<div class="filters" id="act-filters"></div>' +
        "</search>" +
        '<div class="filters" id="reward-filters"></div>' +
        '<search class="toolbar" style="margin-top:10px">' +
          '<label class="visually-hidden" for="quest-search">Search quests and bonuses</label>' +
          '<input class="search" id="quest-search" type="search" placeholder="Search zone, quest, or reward">' +
        "</search>" +
        '<div class="progress-bar">' +
          '<strong id="quest-progress">0 / ' + quests.length + " completed</strong>" +
          '<div class="progress-track" aria-hidden="true"><div class="progress-fill" id="quest-progress-fill"></div></div>' +
          '<button type="button" class="ghost-btn" id="reset-checklist">Reset Checklist</button>' +
        "</div>" +
        '<div class="quest-list" id="quest-list"></div>' +
      "</section>" +

      '<section class="section" id="stash" tabindex="-1">' +
        '<div class="section-head"><div><h2>Stash Organization Blueprint</h2><p class="muted">Must-buy tabs, affinities, dump-tab loop, and keep vs salvage rules.</p></div></div>' +
        "<h3>Must-buy stash tabs</h3>" +
        '<div class="stash-grid" id="stash-buy"></div>' +
        "<h3>Recommended tab layout &amp; affinity setup</h3>" +
        '<div class="layout-grid" id="stash-layout"></div>' +
        "<h3>Dump-tab &amp; loot-cleanup workflow</h3>" +
        '<div class="workflow-strip" id="stash-workflow"></div>' +
        "<h3>Keep vs Salvage vs Disenchant vs Vendor vs 3-to-1 Reforge</h3>" +
        tableHtml({
          caption: "Loot cleanup matrix",
          columns: ["Item Type", "Best Action", "Output", "When To Pivot"],
          rows: (stash.salvageVsDisenchantVsVendor || []).map(function (row) {
            return [row.itemType, row.action, row.output, row.whenToPivot];
          }),
        }) +
        '<details class="card" style="margin-top:16px"><summary>Platform and sale rules</summary><ul>' +
          (stash.platformAndSaleNotes || []).map(function (n) { return "<li>" + escapeHtml(n) + "</li>"; }).join("") +
        "</ul></details>" +
      "</section>" +

      '<section class="section" id="rules" tabindex="-1">' +
        '<div class="section-head"><div><h2>What To Do &amp; What NOT To Do</h2><p class="muted">Golden rules grouped for campaign, crafting, defenses, Atlas, and the town loop.</p></div></div>' +
        '<div class="filters" id="rule-filters"></div>' +
        '<div class="rule-grid" id="rule-grid"></div>' +
      "</section>" +

      '<section class="section" id="gameplay" tabindex="-1">' +
        '<div class="section-head"><div><h2>Core Gameplay Guidelines</h2><p class="muted">Campaign, combat, crafting, Atlas, and trade lookup cards for mid-session reference.</p></div></div>' +
        '<div class="gameplay-tabs" id="gameplay-tabs"></div>' +
        '<div id="gameplay-panels"></div>' +
      "</section>" +

      '<section class="section" id="directory" tabindex="-1">' +
        '<div class="section-head"><div><h2>Websites, Companion Tools &amp; YouTube</h2><p class="muted">Verified PoE2 sites, tools, and creators from the Dec 21, 2026 research file.</p></div>' +
        '<label class="visually-hidden" for="directory-search">Search directory</label>' +
        '<input class="search" id="directory-search" type="search" placeholder="Search directory"></div>' +
        '<div class="filters" id="directory-filters"></div>' +
        '<div class="directory-grid" id="directory-grid"></div>' +
        '<div class="section-head" style="margin-top:28px"><div><h2>Verified Sources</h2><p class="muted">' + sources.length + " verified sources from the research file.</p></div>" +
        '<label class="visually-hidden" for="source-search">Search sources</label>' +
        '<input class="search" id="source-search" type="search" placeholder="Search sources"></div>' +
        '<div class="sources-grid" id="sources-grid"></div>' +
      "</section>";

    const state = {
      classFilter: "all",
      attrFilter: "all",
      roleFilter: "all",
      selectedClassId: classes[0] ? classes[0].id : "",
      actFilter: "all",
      rewardFilter: "all",
      questQuery: "",
      checklist: readChecklist(),
      ruleFilter: "all",
      gameplayId: (data.coreGuidelines[0] && data.coreGuidelines[0].id) || "",
      directoryFilter: "all",
      directoryQuery: "",
      sourceQuery: "",
    };

    function visibleClasses() {
      return classes.filter(function (cls) {
        const attrOk = classMatchesAttribute(cls, state.attrFilter);
        const roleOk = classMatchesRole(cls, state.roleFilter);
        if (state.classFilter === "s-tier") {
          return attrOk && roleOk && (cls.bestBuilds || []).some(function (b) { return b.tier === "S"; });
        }
        if (state.classFilter !== "all" && state.classFilter !== cls.id) return false;
        return attrOk && roleOk;
      });
    }

    function renderClasses() {
      const list = visibleClasses();
      if (list.length && !list.some(function (c) { return c.id === state.selectedClassId; }) && state.classFilter !== "s-tier") {
        state.selectedClassId = list[0].id;
      }
      document.getElementById("class-grid").innerHTML = classes.map(function (cls) {
        if (!list.some(function (c) { return c.id === cls.id; })) return "";
        const active = state.classFilter !== "s-tier" && cls.id === state.selectedClassId;
        return (
          '<button type="button" class="class-chip' + (active ? " is-active" : "") + '" data-class-id="' + escapeHtml(cls.id) + '">' +
            "<strong>" + escapeHtml(cls.name) + "</strong>" +
            '<span class="muted">' + escapeHtml(cls.archetype) + "</span>" +
            '<span class="tag-row">' +
              (cls.isNewIn10 ? '<span class="tag new">New in 1.0</span>' : "") +
              '<span class="tag">' + escapeHtml(cls.attributes) + "</span>" +
              '<span class="tag">' + escapeHtml(cls.difficulty) + "</span>" +
            "</span>" +
          "</button>"
        );
      }).join("") || '<p class="empty">No classes match these filters.</p>';

      const detail = document.getElementById("class-detail");
      if (state.classFilter === "s-tier") {
        const sBuilds = builds.filter(function (b) {
          const cls = classes.find(function (c) { return c.id === b.classId; });
          return b.tier === "S" && cls && classMatchesAttribute(cls, state.attrFilter) && classMatchesRole(cls, state.roleFilter);
        });
        detail.innerHTML = sBuilds.length
          ? '<div class="build-grid">' + sBuilds.map(buildCard).join("") + "</div>"
          : '<p class="empty">No S-tier builds match these filters.</p>';
        return;
      }

      const selected = list.find(function (c) { return c.id === state.selectedClassId; }) || list[0];
      if (!selected) {
        detail.innerHTML = '<p class="empty">Select a class to inspect ascendancies and builds.</p>';
        return;
      }
      const shownBuilds = (selected.bestBuilds || []).filter(function (b) {
        return state.roleFilter === "all" || String(b.role || "").toLowerCase().indexOf(state.roleFilter) !== -1;
      });
      detail.innerHTML =
        '<article class="class-panel">' +
          '<p class="kicker">' + escapeHtml(selected.attributes) + " · " + escapeHtml(selected.difficulty) + "</p>" +
          "<h3>" + escapeHtml(selected.name) + " — " + escapeHtml(selected.archetype) + "</h3>" +
          "<h3>Ascendancies</h3><ul>" +
            selected.ascendancies.map(function (a) {
              return "<li><strong>" + escapeHtml(a.name) + ":</strong> " + escapeHtml(a.identity) + "</li>";
            }).join("") +
          "</ul>" +
          "<h3>Leveling tips</h3><ul>" + selected.levelingTips.map(function (t) { return "<li>" + escapeHtml(t) + "</li>"; }).join("") + "</ul>" +
          '<div class="proscons">' +
            "<div><strong>Strengths</strong><ul>" + selected.pros.map(function (t) { return "<li>" + escapeHtml(t) + "</li>"; }).join("") + "</ul></div>" +
            "<div><strong>Weaknesses</strong><ul>" + selected.cons.map(function (t) { return "<li>" + escapeHtml(t) + "</li>"; }).join("") + "</ul></div>" +
          "</div>" +
          "<h3>Best current 1.0 builds</h3>" +
          (shownBuilds.length
            ? '<div class="build-grid">' + shownBuilds.map(function (b) {
                return buildCard(Object.assign({ className: selected.name }, b));
              }).join("") + "</div>"
            : '<p class="empty">No builds for this class match the role filter.</p>') +
        "</article>";
    }

    function renderQuestFilters() {
      const acts = ["all", "1", "2", "3", "4", "5", "6"];
      document.getElementById("act-filters").innerHTML = acts.map(function (act) {
        return '<button type="button" class="filter-btn' + (state.actFilter === act ? " is-active" : "") + '" data-act-filter="' + act + '">' + (act === "all" ? "All acts" : "Act " + act) + "</button>";
      }).join("");
      const rewards = [
        ["all", "All rewards"],
        ["spirit", "Spirit"],
        ["passive", "Passive Skill Points"],
        ["resist", "Resistances"],
        ["life-mana", "Life/Mana"],
        ["charm", "Charm Slot"],
        ["choice", "Permanent Choices"],
        ["unlock", "Unlocks"],
      ];
      document.getElementById("reward-filters").innerHTML = rewards.map(function (pair) {
        return '<button type="button" class="filter-btn' + (state.rewardFilter === pair[0] ? " is-active" : "") + '" data-reward-filter="' + pair[0] + '">' + pair[1] + "</button>";
      }).join("");
    }

    function filteredQuests() {
      const q = state.questQuery.trim().toLowerCase();
      return quests.filter(function (quest) {
        const actOk = state.actFilter === "all" || String(quest.act) === state.actFilter;
        const rewardOk = rewardMatches(quest, state.rewardFilter);
        const text = [quest.zone, quest.name, quest.type, quest.reward, quest.howToGet, quest.missableOrChoice].join(" ").toLowerCase();
        return actOk && rewardOk && (!q || text.indexOf(q) !== -1);
      });
    }

    function renderQuests() {
      const list = filteredQuests();
      const done = quests.filter(function (quest) { return state.checklist[questId(quest)]; }).length;
      document.getElementById("quest-progress").textContent = done + " / " + quests.length + " completed";
      document.getElementById("quest-progress-fill").style.width = Math.round((done / quests.length) * 100) + "%";
      document.getElementById("quest-list").innerHTML = list.length ? list.map(function (quest) {
        const id = questId(quest);
        const checked = !!state.checklist[id];
        const warning = isPermanentWarning(quest);
        return (
          '<article class="quest-card' + (checked ? " is-done" : "") + (warning ? " is-warning" : "") + '">' +
            '<input class="quest-check" type="checkbox" id="' + escapeHtml(id) + '" data-quest-id="' + escapeHtml(id) + '"' + (checked ? " checked" : "") + ">" +
            "<div>" +
              '<p class="kicker">Act ' + escapeHtml(quest.act) + " · " + escapeHtml(quest.zone) + " (L" + escapeHtml(quest.areaLevel) + ")</p>" +
              '<h3><label for="' + escapeHtml(id) + '">' + escapeHtml(quest.name) + "</label></h3>" +
              '<div class="tag-row">' +
                '<span class="tag">' + escapeHtml(quest.type) + "</span>" +
                (warning ? "" : '<span class="tag">' + escapeHtml(quest.rewardCategory) + "</span>") +
                (warning ? '<span class="tag danger">Permanent choice</span>' : "") +
                (isMissable(quest) ? '<span class="tag warn">Missable</span>' : "") +
                (!warning && !isMissable(quest) ? '<span class="tag">' + escapeHtml(quest.missableOrChoice) + "</span>" : "") +
              "</div>" +
              "<p><strong>Reward:</strong> " + escapeHtml(quest.reward) + "</p>" +
              "<p class=\"muted\"><strong>How to get:</strong> " + escapeHtml(quest.howToGet) + "</p>" +
              (warning || isMissable(quest) ? '<p class="muted">' + escapeHtml(quest.missableOrChoice) + "</p>" : "") +
            "</div>" +
          "</article>"
        );
      }).join("") : '<p class="empty">No bonuses match these filters.</p>';
    }

    function renderStash() {
      document.getElementById("stash-buy").innerHTML = (stash.buyPriority || []).map(function (tab) {
        return (
          '<article class="card">' +
            '<p class="kicker">Priority #' + escapeHtml(tab.rank) + "</p>" +
            "<h3>" + escapeHtml(tab.tabName) + "</h3>" +
            "<p><strong>" + escapeHtml(tab.costPoints) + " pts</strong> · " + escapeHtml(tab.salePriceNote) + "</p>" +
            "<p>" + escapeHtml(tab.why) + "</p>" +
            '<p class="muted">' + escapeHtml(tab.whoNeedsIt) + "</p>" +
          "</article>"
        );
      }).join("");
      document.getElementById("stash-layout").innerHTML = (stash.recommendedLayout || []).map(function (row) {
        return (
          '<article class="layout-card">' +
            '<p class="kicker">Order ' + escapeHtml(row.order) + "</p>" +
            "<h3>" + escapeHtml(row.tabOrFolder) + "</h3>" +
            '<p><span class="color-chip ' + colorClass(row.color) + '"></span>' + escapeHtml(row.color) + "</p>" +
            "<p><strong>Affinity:</strong> " + escapeHtml(row.affinity) + "</p>" +
            '<p class="muted">' + escapeHtml(row.purpose) + "</p>" +
          "</article>"
        );
      }).join("");
      document.getElementById("stash-workflow").innerHTML = (stash.dumpWorkflow || []).map(function (step, i) {
        return '<article class="workflow-step"><strong>Step ' + (i + 1) + "</strong><p class=\"muted\">" + escapeHtml(step.replace(/^\d+\.\s*/, "")) + "</p></article>";
      }).join("");
    }

    function renderRules() {
      const rules = groupedRules(data.dosAndDonts || []);
      const cats = ["all"].concat(Array.from(new Set(rules.map(function (r) { return r.category; }))));
      document.getElementById("rule-filters").innerHTML = cats.map(function (cat) {
        return '<button type="button" class="filter-btn' + (state.ruleFilter === cat ? " is-active" : "") + '" data-rule-filter="' + escapeHtml(cat) + '">' + escapeHtml(cat === "all" ? "All categories" : cat) + "</button>";
      }).join("");
      const shown = rules.filter(function (r) { return state.ruleFilter === "all" || r.category === state.ruleFilter; });
      document.getElementById("rule-grid").innerHTML = shown.map(function (rule) {
        return (
          '<article class="rule-card">' +
            '<p class="kicker" style="grid-column:1/-1">' + escapeHtml(rule.category) + "</p>" +
            '<div class="rule-do"><strong>Do</strong><p>' + escapeHtml(rule.do) + "</p></div>" +
            '<div class="rule-dont"><strong>Don\'t</strong><p>' + escapeHtml(rule.dont) + "</p></div>" +
            '<p class="rule-why"><strong>Why:</strong> ' + escapeHtml(rule.why) + "</p>" +
          "</article>"
        );
      }).join("");
    }

    function renderGameplay() {
      const items = data.coreGuidelines || [];
      document.getElementById("gameplay-tabs").innerHTML = items.map(function (item) {
        return '<button type="button" class="filter-btn' + (state.gameplayId === item.id ? " is-active" : "") + '" data-gameplay-id="' + escapeHtml(item.id) + '">' + escapeHtml(item.title) + "</button>";
      }).join("");
      document.getElementById("gameplay-panels").innerHTML = items.map(function (item) {
        const open = state.gameplayId === item.id;
        return (
          '<details class="card gameplay-panel" data-gameplay-panel="' + escapeHtml(item.id) + '"' + (open ? " open" : "") + ">" +
            "<summary>" + escapeHtml(item.title) + "</summary>" +
            '<p class="muted">' + escapeHtml(item.tagline) + "</p>" +
            "<ul>" + item.points.map(function (p) { return "<li>" + escapeHtml(p) + "</li>"; }).join("") + "</ul>" +
          "</details>"
        );
      }).join("");
    }

    function directoryItems() {
      return []
        .concat((directory.websites || []).map(function (item) { return Object.assign({ kind: "websites", kindLabel: "Website" }, item); }))
        .concat((directory.tools || []).map(function (item) { return Object.assign({ kind: "tools", kindLabel: "Tool" }, item); }))
        .concat((directory.youtubeChannels || []).map(function (item) { return Object.assign({ kind: "youtube", kindLabel: "YouTube" }, item); }));
    }

    function renderDirectory() {
      const kinds = [
        ["all", "All"],
        ["websites", "Websites"],
        ["tools", "Tools"],
        ["youtube", "YouTube"],
      ];
      document.getElementById("directory-filters").innerHTML = kinds.map(function (pair) {
        return '<button type="button" class="filter-btn' + (state.directoryFilter === pair[0] ? " is-active" : "") + '" data-directory-filter="' + pair[0] + '">' + pair[1] + "</button>";
      }).join("");
      const q = state.directoryQuery.trim().toLowerCase();
      const items = directoryItems().filter(function (item) {
        const kindOk = state.directoryFilter === "all" || item.kind === state.directoryFilter;
        const text = [item.name, item.handle, item.bestFor, item.highlights, item.url].join(" ").toLowerCase();
        return kindOk && (!q || text.indexOf(q) !== -1);
      });
      document.getElementById("directory-grid").innerHTML = items.length ? items.map(function (item) {
        return (
          '<article class="directory-card">' +
            '<p class="kicker">' + escapeHtml(item.kindLabel) + (item.handle ? " · " + escapeHtml(item.handle) : "") + "</p>" +
            "<h3>" + escapeHtml(item.name) + "</h3>" +
            "<p><strong>" + escapeHtml(item.bestFor) + "</strong></p>" +
            '<p class="muted">' + escapeHtml(item.highlights) + "</p>" +
            '<p><a href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(item.url) + "</a></p>" +
          "</article>"
        );
      }).join("") : '<p class="empty">No directory entries match that filter.</p>';
    }

    function renderSources() {
      const q = state.sourceQuery.trim().toLowerCase();
      const items = sources.filter(function (s) {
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

    document.getElementById("class-toolbar").addEventListener("click", function (e) {
      const classBtn = e.target.closest("[data-class-filter]");
      const attrBtn = e.target.closest("[data-attr-filter]");
      if (classBtn) {
        state.classFilter = classBtn.dataset.classFilter;
        document.querySelectorAll("[data-class-filter]").forEach(function (b) { b.classList.toggle("is-active", b === classBtn); });
        renderClasses();
      }
      if (attrBtn) {
        state.attrFilter = attrBtn.dataset.attrFilter;
        document.querySelectorAll("[data-attr-filter]").forEach(function (b) { b.classList.toggle("is-active", b === attrBtn); });
        renderClasses();
      }
    });
    document.getElementById("class-grid").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-class-id]");
      if (!btn) return;
      state.selectedClassId = btn.dataset.classId;
      if (state.classFilter === "s-tier") {
        state.classFilter = btn.dataset.classId;
        document.querySelectorAll("[data-class-filter]").forEach(function (b) {
          b.classList.toggle("is-active", b.dataset.classFilter === "all" ? false : b.dataset.classFilter === state.classFilter);
        });
        document.querySelector('[data-class-filter="all"]').classList.remove("is-active");
      } else if (state.classFilter !== "all") {
        state.classFilter = btn.dataset.classId;
      }
      renderClasses();
    });
    document.getElementById("role-filter").addEventListener("change", function (e) {
      state.roleFilter = e.target.value;
      renderClasses();
    });
    document.getElementById("act-filters").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-act-filter]");
      if (!btn) return;
      state.actFilter = btn.dataset.actFilter;
      renderQuestFilters();
      renderQuests();
    });
    document.getElementById("reward-filters").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-reward-filter]");
      if (!btn) return;
      state.rewardFilter = btn.dataset.rewardFilter;
      renderQuestFilters();
      renderQuests();
    });
    document.getElementById("quest-search").addEventListener("input", function (e) {
      state.questQuery = e.target.value;
      renderQuests();
    });
    document.getElementById("quest-list").addEventListener("change", function (e) {
      const box = e.target.closest("[data-quest-id]");
      if (!box) return;
      state.checklist[box.dataset.questId] = box.checked;
      writeChecklist(state.checklist);
      renderQuests();
    });
    document.getElementById("reset-checklist").addEventListener("click", function () {
      state.checklist = {};
      writeChecklist(state.checklist);
      renderQuests();
    });
    document.getElementById("rule-filters").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-rule-filter]");
      if (!btn) return;
      state.ruleFilter = btn.dataset.ruleFilter;
      renderRules();
    });
    document.getElementById("gameplay-tabs").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-gameplay-id]");
      if (!btn) return;
      state.gameplayId = btn.dataset.gameplayId;
      renderGameplay();
    });
    document.getElementById("directory-filters").addEventListener("click", function (e) {
      const btn = e.target.closest("[data-directory-filter]");
      if (!btn) return;
      state.directoryFilter = btn.dataset.directoryFilter;
      renderDirectory();
    });
    document.getElementById("directory-search").addEventListener("input", function (e) {
      state.directoryQuery = e.target.value;
      renderDirectory();
    });
    document.getElementById("source-search").addEventListener("input", function (e) {
      state.sourceQuery = e.target.value;
      renderSources();
    });

    renderClasses();
    renderQuestFilters();
    renderQuests();
    renderStash();
    renderRules();
    renderGameplay();
    renderDirectory();
    renderSources();
    setupScrollspy();
  }

  function kpi(value, label, detail) {
    return '<article class="metric"><div class="metric-value">' + escapeHtml(value) + '</div><div class="metric-label">' + escapeHtml(label) + '</div><div class="metric-detail">' + escapeHtml(detail) + "</div></article>";
  }

  function prop(label, value) {
    return '<div class="prop"><dt>' + escapeHtml(label) + "</dt><dd>" + escapeHtml(value || "—") + "</dd></div>";
  }

  function buildCard(build) {
    return (
      '<article class="build-card">' +
        '<div class="tag-row"><span class="tag tier-' + escapeHtml(String(build.tier || "").toLowerCase()) + '">' + escapeHtml(build.tier) + "-Tier</span>" +
        '<span class="tag">' + escapeHtml(build.className) + "</span>" +
        '<span class="tag">' + escapeHtml(build.ascendancy) + "</span></div>" +
        "<h3>" + escapeHtml(build.name) + "</h3>" +
        '<p class="muted">' + escapeHtml(build.role) + "</p>" +
        '<div class="skill-row">' + (build.keySkills || []).map(function (s) { return '<span class="tag">' + escapeHtml(s) + "</span>"; }).join("") + "</div>" +
        "<p>" + escapeHtml(build.summary) + "</p>" +
        '<p class="muted">Creator: ' + escapeHtml(build.creator) + "</p>" +
        '<p><a href="' + escapeHtml(build.sourceUrl) + '" target="_blank" rel="noopener noreferrer">Open source guide</a></p>' +
      "</article>"
    );
  }

  function tableHtml(table) {
    return (
      '<div class="table-wrap poe2-table" tabindex="0" role="region" aria-label="' + escapeHtml(table.caption || "Data table") + '">' +
        "<table>" +
          (table.caption ? "<caption class=\"visually-hidden\">" + escapeHtml(table.caption) + "</caption>" : "") +
          "<thead><tr>" + table.columns.map(function (c) { return "<th scope=\"col\">" + escapeHtml(c) + "</th>"; }).join("") + "</tr></thead>" +
          "<tbody>" +
            table.rows.map(function (row) {
              return "<tr>" + row.map(function (cell, i) {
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

  function setupScrollspy() {
    const nav = document.getElementById("section-nav");
    const links = Array.from(nav.querySelectorAll("a"));
    const sections = links.map(function (a) { return document.querySelector(a.getAttribute("href")); }).filter(Boolean);

    function setCurrent(id) {
      links.forEach(function (a) {
        const on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("target-current", on);
        a.setAttribute("aria-current", on ? "true" : "false");
      });
    }

    if (CSS.supports("scroll-target-group: auto")) {
      const sync = function () {
        const current = nav.querySelector("a:target-current") || links[0];
        if (current) setCurrent(current.getAttribute("href").slice(1));
      };
      document.addEventListener("scrollend", sync);
      sync();
    } else {
      const observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      }, { rootMargin: "-40% 0px -50% 0px", threshold: 0 });
      sections.forEach(function (sec) { observer.observe(sec); });
    }
  }

  fetch(dataPath)
    .then(function (res) {
      if (!res.ok) throw new Error("Failed to load cheat sheet data");
      return res.json();
    })
    .then(render)
    .catch(function (err) {
      document.getElementById("report-root").innerHTML = '<p class="empty">Could not load this cheat sheet. ' + escapeHtml(err.message) + "</p>";
    });

  document.getElementById("back-to-top")?.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  function syncHeaderHeight() {
    const header = document.querySelector(".site-header");
    if (!header) return;
    document.documentElement.style.setProperty("--header-h", header.offsetHeight + "px");
  }
  syncHeaderHeight();
  window.addEventListener("resize", syncHeaderHeight);
})();
