(() => {
  // This page can hold a GitHub token, so it never runs inside someone else's frame.
  if (window.top !== window.self) { document.body.textContent = ""; return; }
  const OWNER = "shyakdas";
  const TOPIC = "play-app";
  const WORKFLOW = "deploy.yml";
  // Release workflows whose runs count as deploys on the badge: the shared Deploy and the older
  // Cut Release flow. Only runs started with Run workflow count.
  const RELEASE_WORKFLOWS = [WORKFLOW, "cut-release.yml"];
  const TRACKS = [["closed-testing", "Closed testing"], ["production", "Production"]];
  const CACHE_MS = 180000;
  const REGRESSION = "regression.yml";
  const HUB_REPO = "shyakdas/shyakdas.github.io";
  const TOKEN_KEY = "releases:github-token";
  const POLL_MS = 15000;
  const list = document.getElementById("list");
  const errBox = document.getElementById("err");

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https:\/\/github\.com\//.test(u || "") ? u : "#");

  // The token lives only in this browser's localStorage and is only ever sent to api.github.com.
  let token = "";
  try { token = localStorage.getItem(TOKEN_KEY) || ""; } catch (_) {}
  // mode: "link" (no token, buttons open GitHub), "run" (token of someone on the deploy list, buttons
  // start runs here) or "blocked" (token of someone who is not on the list).
  let mode = "link";
  const headers = (extra = {}) => ({ Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", ...(token ? { Authorization: "Bearer " + token } : {}), ...extra });

  async function gh(path, { optional = false, fresh = false } = {}) {
    const key = "gh:" + path;
    const hit = !fresh && JSON.parse(sessionStorage.getItem(key) || "null");
    if (hit && Date.now() - hit.t < (token ? POLL_MS : CACHE_MS)) return hit.d;
    const res = await fetch("https://api.github.com/" + path, { headers: headers() });
    if (res.status === 404 && optional) return null;
    if (!res.ok) {
      if (res.status === 401 && token) throw new Error("GitHub refused the saved token. It may have expired or been deleted. Press Forget token and add a new one.");
      const limited = res.status === 403 || res.status === 429;
      throw new Error(limited ? (token ? "GitHub is limiting reads for this token right now. Try again in a minute." : "GitHub's hourly limit for reads without a key is used up. Try again in a while, or add a token.") : "GitHub answered " + res.status + " for " + path);
    }
    const data = await res.json();
    try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (_) {}
    return data;
  }

  function when(iso) {
    if (!iso) return "";
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso);
    const d = new Date(dateOnly ? iso + "T12:00:00" : iso);
    const abs = dateOnly
      ? d.toLocaleDateString(undefined, { dateStyle: "medium" })
      : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    if (dateOnly) return abs;
    const mins = Math.round((Date.now() - d) / 60000);
    const rel = mins < 1 ? "just now" : mins < 60 ? mins + " min ago" : mins < 1440 ? Math.round(mins / 60) + " h ago" : Math.round(mins / 1440) + " days ago";
    return abs + " · " + rel;
  }

  function semverMax(tags) {
    const ok = tags.map((t) => t.name).filter((n) => /^v\d+\.\d+\.\d+$/.test(n));
    ok.sort((a, b) => {
      const pa = a.slice(1).split(".").map(Number), pb = b.slice(1).split(".").map(Number);
      return pb[0] - pa[0] || pb[1] - pa[1] || pb[2] - pa[2];
    });
    return ok[0] || "";
  }

  function recordsFrom(releases) {
    const out = [];
    for (const r of releases || []) {
      const re = /<!-- play-release: (\{.*?\}) -->/g;
      let m;
      while ((m = re.exec(r.body || ""))) {
        try { out.push({ ...JSON.parse(m[1]), url: r.html_url }); } catch (_) {}
      }
    }
    return out;
  }

  function latestPerTrack(records) {
    const best = {};
    for (const r of records) {
      const cur = best[r.track];
      if (!cur || String(r.publishedAt) > String(cur.publishedAt)) best[r.track] = r;
    }
    return best;
  }

  // For a failed run, finds the job and step that failed, so the badge can say which part broke.
  async function failedAt(base, run, fresh) {
    try {
      const data = await gh(`${base}/actions/runs/${run.id}/jobs?per_page=50`, { optional: true, fresh });
      const jobs = (data && data.jobs) || [];
      if (!jobs.length) return { text: "the workflow file has an error", url: run.html_url };
      const job = jobs.find((j) => j.conclusion === "failure") || jobs.find((j) => j.conclusion && j.conclusion !== "success" && j.conclusion !== "skipped");
      if (!job) return null;
      const step = (job.steps || []).find((st) => st.conclusion === "failure");
      const jobName = String(job.name || "").replace(/^[^/]+ \/ /, "");
      return { text: step ? `${jobName} › ${step.name}` : jobName, url: job.html_url || run.html_url };
    } catch (_) {
      return null;
    }
  }

  function runBadge(run, failure) {
    if (run === null) return `<span class="status"><i></i>Deploy workflow not on main yet</span>`;
    if (!run) return `<span class="status"><i></i>No deploys yet</span>`;
    const running = run.status !== "completed";
    const passed = run.conclusion === "success";
    const cls = running ? "run" : passed ? "ok" : "bad";
    const title = run.display_title && run.display_title !== run.name ? run.display_title : run.name || "Deploy";
    let word;
    if (running) word = run.status === "waiting" ? `${title}: waiting for approval` : `${title}: running`;
    else if (passed) word = `${title}: passed`;
    else if (run.conclusion === "cancelled") word = `${title}: cancelled`;
    else word = `${title}: failed${failure ? " at " + failure.text : ""}. Open the run`;
    const url = (!running && !passed && failure && failure.url) || run.html_url;
    return `<a class="status ${cls}" href="${esc(safeUrl(url))}" target="_blank" rel="noopener" title="Open this run on GitHub"><i></i>${esc(word)} · ${esc(when(run.created_at).split(" · ").pop())}</a>`;
  }

  function trackBox(label, rec) {
    if (!rec) return `<div class="track none"><h4>${label}</h4><div class="ver">Not yet</div></div>`;
    const seeded = rec.seeded ? `<span class="tag">before pipeline</span>` : "";
    const by = rec.by ? " · @" + esc(rec.by) : "";
    const link = rec.url ? ` · <a href="${esc(safeUrl(rec.url))}" target="_blank" rel="noopener">release</a>` : "";
    return `<div class="track"><h4>${label}${seeded}</h4><div class="ver">${esc(rec.versionName)} <span>(${esc(rec.versionCode)})</span></div><div class="when">${esc(when(rec.publishedAt))}${by}${link}</div></div>`;
  }

  const verParts = (v) => String(v || "").replace(/^v/, "").split(".").map((n) => parseInt(n, 10) || 0);
  const verCmp = (a, b) => { const pa = verParts(a), pb = verParts(b); return pb[0] - pa[0] || pb[1] - pa[1] || (pb[2] || 0) - (pa[2] || 0); };
  const inLine = (v, line) => String(v || "") === line || String(v || "").startsWith(line + ".");

  // Jobs of the shared release workflow, matched to the stage of the progress tracker they belong to.
  const JOB_STAGE = [
    [/Cut the release branch/, 0],
    [/Regression on the release branch|Release cut ready/, 1],
    [/upload to closed testing/, 2],
    [/Promote closed testing to production/, 4],
  ];
  const stageOf = (name) => { for (const [re, i] of JOB_STAGE) if (re.test(name || "")) return i; return -1; };

  // The current release is the newest release/X.Y branch. Each stage is worked out from public data:
  // the branch, the Regression run on it, the GitHub Releases the pipeline writes (or seed.json), the
  // release PR, and the Deploy run in progress or the last one that failed.
  async function progress(app, base, ctx, fresh) {
    const { refs, pulls, tags, best, records, deployRun, repoUrl } = ctx;
    const branches = (refs || []).map((r) => r.ref.replace("refs/heads/", "")).filter((b) => /^release\/\d+\.\d+$/.test(b));
    branches.sort((a, b) => verCmp(a.slice(8), b.slice(8)));
    const branch = branches[0] || "";
    const line = branch.slice(8);

    let jobs = [];
    const live = deployRun && deployRun.status !== "completed";
    const failed = deployRun && deployRun.status === "completed" && deployRun.conclusion === "failure";
    if (live || failed) {
      const data = await gh(`${base}/actions/runs/${deployRun.id}/jobs?per_page=50`, { optional: true, fresh }).catch(() => null);
      jobs = (data && data.jobs) || [];
    }
    const activeJob = live ? jobs.find((j) => j.status !== "completed") : null;
    const failedJob = failed ? jobs.find((j) => j.conclusion === "failure") : null;
    // A Deploy run that is cutting a new branch right now starts a fresh tracker.
    const fresh0 = activeJob && stageOf(activeJob.name) === 0;

    const st = [
      { name: "Branch cut", state: "todo", text: "Not cut yet" },
      { name: "Regression", state: "todo", text: "Not run" },
      { name: "Closed testing", state: "todo", text: "Not uploaded" },
      { name: "Release PR merged", state: "todo", text: "No release PR" },
      { name: "Production", state: "todo", text: "Not live" },
    ];
    let version = "";
    let pr = null;
    if (branch && !fresh0) {
      st[0] = { ...st[0], state: "done", text: branch, url: `${repoUrl}/tree/${branch}` };
      const lineTags = (tags || []).map((t) => t.name).filter((n) => new RegExp("^v" + line.replace(".", "\\.") + "\\.\\d+$").test(n)).sort(verCmp);
      const closed = records.filter((r) => r.track === "closed-testing" && inLine(r.versionName, line))
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))[0];
      const prod = records.filter((r) => r.track === "production" && inLine(r.versionName, line))
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))[0];
      version = lineTags[0] ? lineTags[0].slice(1) : line + ".0";

      const reg = await gh(`${base}/actions/workflows/${app.regression || REGRESSION}/runs?branch=${encodeURIComponent(branch)}&per_page=1`, { optional: true, fresh }).catch(() => null);
      const rr = reg && (reg.workflow_runs || [])[0];
      if (rr) {
        const running = rr.status !== "completed";
        st[1] = {
          ...st[1],
          state: running ? "run" : rr.conclusion === "success" ? "done" : rr.conclusion === "cancelled" ? "todo" : "bad",
          text: running ? "Running" : rr.conclusion === "success" ? "Passed · " + when(rr.updated_at).split(" · ").pop() : rr.conclusion === "cancelled" ? "Cancelled" : "Failed",
          url: rr.html_url,
        };
      }
      if (closed) st[2] = { ...st[2], state: "done", text: `${closed.versionName} (${closed.versionCode}) · ${when(closed.publishedAt).split(" · ").pop()}`, url: closed.url };
      else if (lineTags[0]) st[2] = { ...st[2], state: "done", text: "Tagged " + lineTags[0], url: `${repoUrl}/releases/tag/${lineTags[0]}` };

      pr = (pulls || []).filter((p) => p.head && p.head.ref === branch).sort((a, b) => b.number - a.number)[0] || null;
      if (pr) {
        st[3] = pr.merged_at
          ? { ...st[3], state: "done", text: `#${pr.number} merged · ${when(pr.merged_at).split(" · ").pop()}`, url: pr.html_url }
          : pr.state === "open"
            ? { ...st[3], state: "wait", text: `#${pr.number} open: merge it once this version is out`, url: pr.html_url }
            : { ...st[3], state: "todo", text: `#${pr.number} closed without merging`, url: pr.html_url };
      }
      if (prod) st[4] = { ...st[4], state: "done", text: `${prod.versionName} (${prod.versionCode}) · ${when(prod.publishedAt).split(" · ").pop()}`, url: prod.url };
    }

    // Overlay the Deploy run that is going on now, or the last one if it failed after this branch was cut.
    if (activeJob) {
      const i = stageOf(activeJob.name);
      if (i >= 0) {
        const approval = i === 4 && (deployRun.status === "waiting" || activeJob.status === "waiting");
        const step = (activeJob.steps || []).find((x) => x.status === "in_progress");
        st[i] = {
          ...st[i],
          state: approval ? "wait" : "run",
          text: approval ? "Waiting for your approval: review it on GitHub" : step ? "Running: " + step.name : "Running now",
          url: approval ? deployRun.html_url : activeJob.html_url || deployRun.html_url,
        };
      }
    } else if (failedJob) {
      const i = stageOf(failedJob.name);
      const since = pr ? Date.parse(pr.created_at) - 3600e3 : 0;
      if (i >= 0 && st[i].state !== "done" && Date.parse(deployRun.created_at) >= since) {
        const step = (failedJob.steps || []).find((x) => x.conclusion === "failure");
        st[i] = { ...st[i], state: "bad", text: "Failed" + (step ? " at " + step.name : ""), url: failedJob.html_url || deployRun.html_url };
      }
    }

    // What to press next.
    let next = "cut";
    if (live) next = "";
    else if (branch && !fresh0) {
      if (st[4].state === "done") next = "cut";
      else if (st[2].state === "done") next = "production";
      else next = "closed";
    }
    return { st, branch: fresh0 ? "" : branch, version, next, live };
  }

  function flowBox(p) {
    const done = p.st.filter((x) => x.state === "done").length;
    const title = p.branch ? `Release ${esc(p.version)} <small>on ${esc(p.branch)}</small>` : p.live ? "New release <small>cutting the branch now</small>" : "No release in progress";
    const hint = p.live ? (mode === "run" ? "A run is going on. This updates by itself." : "A run is going on. Refresh to follow it.")
      : p.next === "closed" ? "Next: Deploy to closed testing ships this branch."
      : p.next === "production" ? "Next: Deploy to production, after testers are happy."
      : "Next: Cut release starts the next version.";
    const steps = p.st.map((x) => {
      const text = x.url ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.text)}</a>` : esc(x.text);
      return `<li class="${x.state}"><i aria-hidden="true"></i><div><b>${esc(x.name)}</b><small>${text}</small></div></li>`;
    }).join("");
    return `<section class="flow" aria-label="Current release"><div class="fh"><b>${title}</b><small>${done} of 5 done · ${esc(hint)}</small></div>
      <div class="bar"><span data-pct="${Math.round((done / 5) * 100)}"></span></div><ol class="rsteps">${steps}</ol></section>`;
  }

  async function loadApp(app, fresh) {
    const base = `repos/${OWNER}/${app.repo}`;
    const [releases, tags, refs, pulls, ...runLists] = await Promise.all([
      gh(`${base}/releases?per_page=30`, { optional: true, fresh }),
      gh(`${base}/tags?per_page=100`, { optional: true, fresh }),
      gh(`${base}/git/matching-refs/heads/release`, { optional: true, fresh }),
      gh(`${base}/pulls?state=all&per_page=30`, { optional: true, fresh }),
      ...RELEASE_WORKFLOWS.map((wf) => gh(`${base}/actions/workflows/${wf}/runs?event=workflow_dispatch&per_page=1`, { optional: true, fresh })),
    ]);
    const found = runLists.filter((r) => r !== null);
    const runs = found.length ? { workflow_runs: found.flatMap((r) => r.workflow_runs || []).sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))) } : null;
    const seeded = (app.releases || []).map((r) => ({ ...r, seeded: true }));
    const records = [...seeded, ...recordsFrom(releases)];
    const best = latestPerTrack(records);
    const run = runs === null ? null : (runs.workflow_runs || [])[0];
    const deployRun = runLists[0] && (runLists[0].workflow_runs || [])[0];
    const failure = run && run.status === "completed" && run.conclusion !== "success" && run.conclusion !== "cancelled"
      ? await failedAt(base, run, fresh) : null;
    const repoUrl = `https://github.com/${OWNER}/${app.repo}`;
    const deployUrl = `${repoUrl}/actions/workflows/${WORKFLOW}`;
    const flow = await progress(app, base, { refs, pulls, tags, best, records, deployRun, repoUrl }, fresh);
    const icon = app.icon ? `<img class="icon" src="${esc(app.icon)}" alt="">` : `<div class="letter">${esc((app.name || app.repo)[0].toUpperCase())}</div>`;
    const tag = semverMax(tags || []);
    const noTopic = app.missingTopic ? ` · <b>add the ${TOPIC} topic</b>` : "";
    const tip = (pick) => mode === "run" ? "Starts this run on GitHub after you confirm." : mode === "blocked" ? "This token's account is not on the deploy list." : `Opens GitHub. In Run workflow pick ${pick}.`;
    const btn = (key, cls, label, pick) => `<a class="btn ${cls}${flow.next === key ? " next" : ""}${mode === "blocked" ? " off" : ""}" href="${deployUrl}" target="_blank" rel="noopener" data-action="${key}" data-repo="${esc(app.repo)}" data-app="${esc(app.name || app.repo)}" data-version="${esc(flow.version)}"${mode === "blocked" ? ' aria-disabled="true"' : ""} title="${esc(tip(pick))}">${label}${flow.next === key ? ' <span class="tag">next</span>' : ""}</a>`;
    const help = mode === "run" ? "Each button asks first, then starts the run on GitHub. Production still waits for your approval there."
      : mode === "blocked" ? "Buttons are off: the saved token's account is not on the deploy list."
      : "Each opens GitHub's Run workflow for this app: pick release-cut, closed-testing or production there.";
    return `<article class="app" data-live="${flow.live ? 1 : 0}">
      <div class="head"><div class="who">${icon}<div><h3>${esc(app.name || app.repo)}</h3>
      <small>${esc(app.package || "")}${app.package ? " · " : ""}<a href="${repoUrl}" target="_blank" rel="noopener">${esc(app.repo)}</a>${tag ? " · latest tag " + esc(tag) : ""}${noTopic}</small></div></div>
      ${runBadge(run, failure)}</div>
      <div class="tracks">${TRACKS.map(([k, label]) => trackBox(label, best[k])).join("")}</div>
      ${flowBox(flow)}
      <div class="actions">
        ${btn("cut", "ghost", "Cut release", "release-cut")}
        ${btn("closed", "pm", "Deploy to closed testing", "closed-testing")}
        ${btn("production", "mt", "Deploy to production", "production")}
        <small>${esc(help)}</small>
      </div></article>`;
  }

  let loading = false;
  let pollTimer = 0;
  let pollUntil = 0;
  async function load(fresh) {
    if (loading) { clearTimeout(pollTimer); pollTimer = setTimeout(() => load(fresh), 1500); return; }
    loading = true;
    clearTimeout(pollTimer);
    errBox.hidden = true;
    try {
      const [seed, repos] = await Promise.all([
        fetch("seed.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : { apps: [] })).catch(() => ({ apps: [] })),
        gh(`users/${OWNER}/repos?per_page=100&type=owner&sort=pushed`, { fresh }),
      ]);
      const apps = new Map();
      for (const r of repos) {
        if ((r.topics || []).includes(TOPIC) && !r.archived) apps.set(r.name.toLowerCase(), { repo: r.name, name: r.name });
      }
      for (const s of seed.apps || []) {
        const key = s.repo.toLowerCase();
        apps.set(key, { ...s, missingTopic: !apps.has(key) });
      }
      if (!apps.size) { list.innerHTML = `<p class="note">No repos have the ${TOPIC} topic yet.</p>`; return; }
      const cards = await Promise.all([...apps.values()].map((a) => loadApp(a, fresh).catch((e) => `<article class="app"><h3>${esc(a.name || a.repo)}</h3><p class="err">${esc(e.message)}</p></article>`)));
      list.innerHTML = cards.join("");
      for (const bar of list.querySelectorAll(".bar span[data-pct]")) bar.style.width = bar.dataset.pct + "%";
    } catch (e) {
      errBox.textContent = e.message;
      errBox.hidden = false;
    }
    loading = false;
    // With a token, follow runs live: refresh while any run is going, and for two minutes after
    // starting one (a new run takes a few seconds to show up).
    if (token && mode === "run" && (list.querySelector('[data-live="1"]') || Date.now() < pollUntil)) {
      pollTimer = setTimeout(() => load(true), POLL_MS);
    }
    deployers().then((names) => {
      if (names.length) document.getElementById("deployers").textContent = "Can deploy: " + names.map((n) => "@" + n).join(", ") + " (edit .github/deployers.txt in this site's repo to change).";
    });
  }

  // The deploy list, read from this site (or from the repo through the API if the site doesn't serve it).
  let deployerList = null;
  async function deployers() {
    if (deployerList) return deployerList;
    const parse = (t) => String(t || "").split("\n").map((l) => l.replace(/#.*/, "").trim()).filter(Boolean);
    let names = [];
    try {
      const r = await fetch("../.github/deployers.txt", { cache: "no-store" });
      if (r.ok) names = parse(await r.text());
    } catch (_) {}
    if (!names.length) {
      try {
        const r = await fetch(`https://api.github.com/repos/${HUB_REPO}/contents/.github/deployers.txt?ref=main`, { headers: headers({ Accept: "application/vnd.github.raw" }) });
        if (r.ok) names = parse(await r.text());
      } catch (_) {}
    }
    if (names.length) deployerList = names;
    return names;
  }

  // Token panel.
  const tokenText = document.getElementById("token-text");
  const tokenForm = document.getElementById("token-form");
  const tokenInput = document.getElementById("token-input");
  const tokenForget = document.getElementById("token-forget");
  const tokenBox = document.getElementById("token");

  function showTokenState(state, message) {
    tokenText.textContent = message;
    tokenBox.dataset.state = state;
    tokenForm.hidden = state === "ok" || state === "blocked";
    tokenForget.hidden = !token;
  }

  // Checks a token: whose it is, when it expires, and whether that account is on the deploy list.
  async function checkToken(t) {
    const res = await fetch("https://api.github.com/user", { headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + t } });
    if (res.status === 401) return { ok: false, message: "GitHub refused this token. Check that you copied all of it and that it hasn't expired." };
    if (!res.ok) return { ok: false, message: "GitHub answered " + res.status + " when checking the token. Try again in a minute." };
    const user = await res.json();
    const expires = res.headers.get("github-authentication-token-expiration");
    const names = (await deployers()).map((n) => n.toLowerCase());
    const allowed = names.includes(String(user.login || "").toLowerCase());
    let until = "";
    if (expires) {
      const d = new Date(expires.replace(" UTC", "Z").replace(" ", "T").replace(/ ([+-]\d{2})(\d{2})$/, "$1:$2"));
      until = isNaN(d) ? " · expires " + expires : " · expires " + d.toLocaleDateString(undefined, { dateStyle: "medium" });
    }
    return { ok: true, login: user.login, allowed, until };
  }

  async function applyToken() {
    if (!token) {
      mode = "link";
      showTokenState("none", "Without a GitHub token, the buttons open GitHub's Run workflow page. Add a token to start runs here and follow them live.");
      return;
    }
    const r = await checkToken(token).catch(() => ({ ok: false, message: "Could not reach GitHub to check the token." }));
    if (!r.ok) {
      mode = "link";
      showTokenState("bad", r.message + " Until then the buttons open GitHub.");
      return;
    }
    if (!r.allowed) {
      mode = "blocked";
      showTokenState("blocked", `Connected as @${r.login}${r.until}, but @${r.login} is not on the deploy list, so the buttons are off. Ask shyakdas to add you to .github/deployers.txt.`);
      return;
    }
    mode = "run";
    showTokenState("ok", `Connected as @${r.login}${r.until}. The buttons start runs here and the page follows them live.`);
  }

  tokenForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const t = tokenInput.value.trim();
    if (!t) return;
    tokenInput.value = "";
    showTokenState("checking", "Checking the token with GitHub…");
    const r = await checkToken(t).catch(() => ({ ok: false, message: "Could not reach GitHub to check the token." }));
    if (!r.ok) { showTokenState("bad", r.message); return; }
    token = t;
    try { localStorage.setItem(TOKEN_KEY, t); } catch (_) {}
    await applyToken();
    load(true);
  });

  tokenForget.addEventListener("click", () => {
    token = "";
    try { localStorage.removeItem(TOKEN_KEY); } catch (_) {}
    clearTimeout(pollTimer);
    applyToken();
    load(false);
  });

  // Starts the app's Deploy to Google Play workflow on main with the chosen track.
  async function dispatch(repo, track, version, details = true) {
    const inputs = { track };
    if (track !== "production" && version) inputs.version = version;
    const res = await fetch(`https://api.github.com/repos/${OWNER}/${encodeURIComponent(repo)}/actions/workflows/${WORKFLOW}/dispatches`, {
      method: "POST",
      headers: headers({ "Content-Type": "application/json" }),
      body: JSON.stringify(details ? { ref: "main", inputs, return_run_details: true } : { ref: "main", inputs }),
    });
    if (res.status === 204) return { ok: true };
    let data = null;
    try { data = await res.json(); } catch (_) {}
    // Older API versions don't know return_run_details; start the run without it then.
    if (details && res.status === 422 && /return_run_details/i.test(JSON.stringify(data || ""))) return dispatch(repo, track, version, false);
    if (res.ok) return { ok: true, url: data && (data.html_url || data.run_url) };
    if (res.status === 401) return { ok: false, message: "GitHub refused the token. It may have expired. Press Forget token and add a new one." };
    if (res.status === 403 || res.status === 404) return { ok: false, message: `This token can't start runs in ${repo}. On GitHub, give it that repo with Actions: Read and write.` };
    return { ok: false, message: `GitHub didn't start the run (${res.status}${data && data.message ? ": " + data.message : ""}).` };
  }

  // A short message at the bottom of the screen, with an optional link to the run.
  const toast = document.getElementById("toast");
  let toastTimer = 0;
  function say(text, url, bad) {
    toast.textContent = text;
    if (url && safeUrl(url) !== "#") {
      const a = document.createElement("a");
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener";
      a.textContent = "Open the run";
      toast.append(" ", a);
    }
    toast.classList.toggle("bad", !!bad);
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, bad ? 12000 : 8000);
  }

  // Every action button asks first, in a dialog that names the app and what the run will do.
  const dlg = document.getElementById("confirm");
  const verRow = document.getElementById("confirm-version-row");
  const verInput = document.getElementById("confirm-version");
  const TRACK = { cut: "release-cut", closed: "closed-testing", production: "production" };
  const ASK = {
    cut: (a) => [`Cut a release for ${a}?`, `It makes the next release branch, sets the version, opens the release PR and runs Regression. Nothing goes to Google Play.`, "", "Start release cut"],
    closed: (a) => [`Deploy ${a} to closed testing?`, `It builds ${a} from the release branch (or cuts one first), runs Regression if needed, uploads it to your testers on Google Play and tags it.`, "", "Start closed testing"],
    production: (a) => [`Deploy ${a} to production?`, `After you approve it on GitHub, the build your testers have now goes live to everyone on Google Play.`, "This reaches every user and can't be taken back from here.", "Yes, start production"],
  };
  let pending = null;
  list.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[data-action]");
    if (!a) return;
    if (mode === "blocked") { ev.preventDefault(); return; }
    if (typeof dlg.showModal !== "function") {
      if (mode === "run") { ev.preventDefault(); say("This browser can't show the confirm step, so use GitHub's Run workflow page instead.", a.href, true); }
      return;
    }
    ev.preventDefault();
    const action = a.dataset.action;
    const [title, body, warn, startLabel] = ASK[action](a.dataset.app);
    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-body").textContent = body;
    const w = document.getElementById("confirm-warn");
    w.textContent = warn;
    w.hidden = !warn;
    verRow.hidden = !(mode === "run" && action !== "production");
    verInput.value = "";
    document.getElementById("confirm-how").textContent = mode === "run"
      ? (action === "production" ? "Continue starts the run now. GitHub then asks you to approve it before anything goes live." : "Continue starts the run on GitHub now.")
      : `Continue opens GitHub. Nothing starts until you pick ${TRACK[action]} there and press Run workflow.`;
    dlg.classList.toggle("danger", action === "production");
    document.getElementById("confirm-go").textContent = mode === "run" ? startLabel : action === "production" ? "Yes, continue to GitHub" : "Continue to GitHub";
    pending = { href: a.href, repo: a.dataset.repo, app: a.dataset.app, action };
    dlg.returnValue = "";
    document.documentElement.classList.add("modal-open");
    dlg.showModal();
  });
  // A click on the dimmed area around the dialog (the dialog element itself, outside its form) cancels.
  dlg.addEventListener("click", (ev) => { if (ev.target === dlg) dlg.close("cancel"); });
  dlg.addEventListener("close", async () => {
    document.documentElement.classList.remove("modal-open");
    const p = pending;
    pending = null;
    if (dlg.returnValue !== "go" || !p) return;
    if (mode !== "run") { window.open(p.href, "_blank", "noopener"); return; }
    const version = verInput.value.trim().replace(/^v/, "");
    if (version && !/^\d+\.\d+\.\d+$/.test(version)) { say(`Version must look like 1.2.0, so nothing was started for ${p.app}.`, "", true); return; }
    say(`Starting ${TRACK[p.action]} for ${p.app}…`);
    const r = await dispatch(p.repo, TRACK[p.action], version).catch(() => ({ ok: false, message: "Could not reach GitHub, so nothing was started." }));
    if (!r.ok) { say(r.message, "", true); return; }
    say(`Started ${TRACK[p.action]} for ${p.app}${version ? " " + version : ""}.${p.action === "production" ? " Approve it on GitHub when it asks." : ""}`, r.url);
    pollUntil = Date.now() + 120000;
    clearTimeout(pollTimer);
    pollTimer = setTimeout(() => load(true), 4000);
  });

  document.getElementById("refresh").addEventListener("click", () => load(true));
  applyToken().finally(() => load(false));
})();
