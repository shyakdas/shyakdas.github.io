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
  // Apps with "playUpload": false in seed.json (not on Google Play yet, so uploads go by hand) get
  // Cut release and Build release instead of the Play buttons, and a Release build box.
  const tracksFor = (app, best) => (app.playUpload === false || best["release-build"] ? [["release-build", "Release build"], ...TRACKS] : TRACKS);
  const CACHE_MS = 180000;
  const REGRESSION = "regression.yml";
  const HUB_REPO = "shyakdas/shyakdas.github.io";
  const TOKEN_KEY = "releases:github-token";
  const POLL_MS = 15000;
  const OPEN_KEY = "releases:open-apps";
  const list = document.getElementById("list");
  const errBox = document.getElementById("err");

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = (u) => (/^https:\/\/github\.com\//.test(u || "") ? u : "#");
  // Phosphor icons (MIT), regular weight, drawn in the text colour.
  const ICONS = {
    "arrows-clockwise": "M224,48V96a8,8,0,0,1-8,8H168a8,8,0,0,1,0-16h28.69L182.06,73.37a79.56,79.56,0,0,0-56.13-23.43h-.45A79.52,79.52,0,0,0,69.59,72.71,8,8,0,0,1,58.41,61.27a96,96,0,0,1,135,.79L208,76.69V48a8,8,0,0,1,16,0ZM186.41,183.29a80,80,0,0,1-112.47-.66L59.31,168H88a8,8,0,0,0,0-16H40a8,8,0,0,0-8,8v48a8,8,0,0,0,16,0V179.31l14.63,14.63A95.43,95.43,0,0,0,130,222.06h.53a95.36,95.36,0,0,0,67.07-27.33,8,8,0,0,0-11.18-11.44Z",
    "check": "M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z",
    "x": "M205.66,194.34a8,8,0,0,1-11.32,11.32L128,139.31,61.66,205.66a8,8,0,0,1-11.32-11.32L116.69,128,50.34,61.66A8,8,0,0,1,61.66,50.34L128,116.69l66.34-66.35a8,8,0,0,1,11.32,11.32L139.31,128Z",
    "warning": "M236.8,188.09,149.35,36.22h0a24.76,24.76,0,0,0-42.7,0L19.2,188.09a23.51,23.51,0,0,0,0,23.72A24.35,24.35,0,0,0,40.55,224h174.9a24.35,24.35,0,0,0,21.33-12.19A23.51,23.51,0,0,0,236.8,188.09ZM222.93,203.8a8.5,8.5,0,0,1-7.48,4.2H40.55a8.5,8.5,0,0,1-7.48-4.2,7.59,7.59,0,0,1,0-7.72L120.52,44.21a8.75,8.75,0,0,1,15,0l87.45,151.87A7.59,7.59,0,0,1,222.93,203.8ZM120,144V104a8,8,0,0,1,16,0v40a8,8,0,0,1-16,0Zm20,36a12,12,0,1,1-12-12A12,12,0,0,1,140,180Z",
    "circle-notch": "M232,128a104,104,0,0,1-208,0c0-41,23.81-78.36,60.66-95.27a8,8,0,0,1,6.68,14.54C60.15,61.59,40,93.27,40,128a88,88,0,0,0,176,0c0-34.73-20.15-66.41-51.34-80.73a8,8,0,0,1,6.68-14.54C208.19,49.64,232,87,232,128Z",
    "key": "M216.57,39.43A80,80,0,0,0,83.91,120.78L28.69,176A15.86,15.86,0,0,0,24,187.31V216a16,16,0,0,0,16,16H72a8,8,0,0,0,8-8V208H96a8,8,0,0,0,8-8V184h16a8,8,0,0,0,5.66-2.34l9.56-9.57A79.73,79.73,0,0,0,160,176h.1A80,80,0,0,0,216.57,39.43ZM224,98.1c-1.09,34.09-29.75,61.86-63.89,61.9H160a63.7,63.7,0,0,1-23.65-4.51,8,8,0,0,0-8.84,1.68L116.69,168H96a8,8,0,0,0-8,8v16H72a8,8,0,0,0-8,8v16H40V187.31l58.83-58.82a8,8,0,0,0,1.68-8.84A63.72,63.72,0,0,1,96,95.92c0-34.14,27.81-62.8,61.9-63.89A64,64,0,0,1,224,98.1ZM192,76a12,12,0,1,1-12-12A12,12,0,0,1,192,76Z",
    "arrow-square-out": "M224,104a8,8,0,0,1-16,0V59.32l-66.33,66.34a8,8,0,0,1-11.32-11.32L196.68,48H152a8,8,0,0,1,0-16h64a8,8,0,0,1,8,8Zm-40,24a8,8,0,0,0-8,8v72H48V80h72a8,8,0,0,0,0-16H48A16,16,0,0,0,32,80V208a16,16,0,0,0,16,16H176a16,16,0,0,0,16-16V136A8,8,0,0,0,184,128Z",
    "rocket-launch": "M223.85,47.12a16,16,0,0,0-15-15c-12.58-.75-44.73.4-71.41,27.07L132.69,64H74.36A15.91,15.91,0,0,0,63,68.68L28.7,103a16,16,0,0,0,9.07,27.16l38.47,5.37,44.21,44.21,5.37,38.49a15.94,15.94,0,0,0,10.78,12.92,16.11,16.11,0,0,0,5.1.83A15.91,15.91,0,0,0,153,227.3L187.32,193A15.91,15.91,0,0,0,192,181.64V123.31l4.77-4.77C223.45,91.86,224.6,59.71,223.85,47.12ZM74.36,80h42.33L77.16,119.52,40,114.34Zm74.41-9.45a76.65,76.65,0,0,1,59.11-22.47,76.46,76.46,0,0,1-22.42,59.16L128,164.68,91.32,128ZM176,181.64,141.67,216l-5.19-37.17L176,139.31Zm-74.16,9.5C97.34,201,82.29,224,40,224a8,8,0,0,1-8-8c0-42.29,23-57.34,32.86-61.85a8,8,0,0,1,6.64,14.56c-6.43,2.93-20.62,12.36-23.12,38.91,26.55-2.5,36-16.69,38.91-23.12a8,8,0,1,1,14.56,6.64Z",
    "git-branch": "M232,64a32,32,0,1,0-40,31v17a8,8,0,0,1-8,8H96a23.84,23.84,0,0,0-8,1.38V95a32,32,0,1,0-16,0v66a32,32,0,1,0,16,0V144a8,8,0,0,1,8-8h88a24,24,0,0,0,24-24V95A32.06,32.06,0,0,0,232,64ZM64,64A16,16,0,1,1,80,80,16,16,0,0,1,64,64ZM96,192a16,16,0,1,1-16-16A16,16,0,0,1,96,192ZM200,80a16,16,0,1,1,16-16A16,16,0,0,1,200,80Z",
    "flask": "M221.69,199.77,160,96.92V40h8a8,8,0,0,0,0-16H88a8,8,0,0,0,0,16h8V96.92L34.31,199.77A16,16,0,0,0,48,224H208a16,16,0,0,0,13.72-24.23ZM110.86,103.25A7.93,7.93,0,0,0,112,99.14V40h32V99.14a7.93,7.93,0,0,0,1.14,4.11L183.36,167c-12,2.37-29.07,1.37-51.75-10.11-15.91-8.05-31.05-12.32-45.22-12.81ZM48,208l28.54-47.58c14.25-1.74,30.31,1.85,47.82,10.72,19,9.61,35,12.88,48,12.88a69.89,69.89,0,0,0,19.55-2.7L208,208Z",
    "users": "M117.25,157.92a60,60,0,1,0-66.5,0A95.83,95.83,0,0,0,3.53,195.63a8,8,0,1,0,13.4,8.74,80,80,0,0,1,134.14,0,8,8,0,0,0,13.4-8.74A95.83,95.83,0,0,0,117.25,157.92ZM40,108a44,44,0,1,1,44,44A44.05,44.05,0,0,1,40,108Zm210.14,98.7a8,8,0,0,1-11.07-2.33A79.83,79.83,0,0,0,172,168a8,8,0,0,1,0-16,44,44,0,1,0-16.34-84.87,8,8,0,1,1-5.94-14.85,60,60,0,0,1,55.53,105.64,95.83,95.83,0,0,1,47.22,37.71A8,8,0,0,1,250.14,206.7Z",
    "git-merge": "M208,112a32.05,32.05,0,0,0-30.69,23l-42.21-6a8,8,0,0,1-4.95-2.71L94.43,84.55A32,32,0,1,0,72,87v82a32,32,0,1,0,16,0V101.63l30,35a24,24,0,0,0,14.83,8.14l44,6.28A32,32,0,1,0,208,112ZM64,56A16,16,0,1,1,80,72,16,16,0,0,1,64,56ZM96,200a16,16,0,1,1-16-16A16,16,0,0,1,96,200Zm112-40a16,16,0,1,1,16-16A16,16,0,0,1,208,160Z",
    "caret-down": "M213.66,101.66l-80,80a8,8,0,0,1-11.32,0l-80-80A8,8,0,0,1,53.66,90.34L128,164.69l74.34-74.35a8,8,0,0,1,11.32,11.32Z",
    "hourglass-medium": "M200,75.64V40a16,16,0,0,0-16-16H72A16,16,0,0,0,56,40V76a16.07,16.07,0,0,0,6.4,12.8L114.67,128,62.4,167.2A16.07,16.07,0,0,0,56,180v36a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V180.36a16.09,16.09,0,0,0-6.35-12.77L141.27,128l52.38-39.6A16.05,16.05,0,0,0,200,75.64ZM72,40H184V75.64L178.23,80H77.33L72,76Zm56,78L98.67,96h58.4Zm56,98H72V180l48-36v24a8,8,0,0,0,16,0V144.08l48,36.28Z",
  };
  const svg = (name, cls = "") => `<svg class="i${cls ? " " + cls : ""}" viewBox="0 0 256 256" aria-hidden="true" focusable="false"><path fill="currentColor" d="${ICONS[name]}"/></svg>`;

  // The token lives only in this browser's localStorage and is only ever sent to api.github.com.
  let token = "";
  try { token = localStorage.getItem(TOKEN_KEY) || ""; } catch (_) {}
  // mode: "link" (no token, buttons open GitHub), "run" (token of someone on the deploy list, buttons
  // start runs here) or "blocked" (token of someone who is not on the list).
  let mode = "link";
  // Which app cards have their release section open. Cards start closed; the choice is kept in this
  // browser so a refresh (or the live polling while a run goes) doesn't close them again.
  const openApps = new Set();
  try { for (const r of JSON.parse(localStorage.getItem(OPEN_KEY) || "[]")) if (typeof r === "string") openApps.add(r); } catch (_) {}
  const saveOpen = () => { try { localStorage.setItem(OPEN_KEY, JSON.stringify([...openApps])); } catch (_) {} };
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
    if (run === null) return `<span class="pill none">${svg("hourglass-medium")}Deploy workflow not on main yet</span>`;
    if (!run) return `<span class="pill none">${svg("hourglass-medium")}No runs yet</span>`;
    const running = run.status !== "completed";
    const waiting = run.status === "waiting";
    const passed = run.conclusion === "success";
    const title = run.display_title && run.display_title !== run.name ? run.display_title : run.name || "Deploy";
    let word, cls, ic;
    if (waiting) { word = `${title}: waiting for your approval`; cls = "wait"; ic = svg("hourglass-medium"); }
    else if (running) { word = `${title}: running`; cls = "run"; ic = svg("circle-notch", "spin"); }
    else if (passed) { word = `${title}: passed`; cls = "ok"; ic = svg("check"); }
    else if (run.conclusion === "cancelled") { word = `${title}: cancelled`; cls = "none"; ic = svg("x"); }
    else { word = `${title}: failed${failure ? " at " + failure.text : ""}. Open the run`; cls = "bad"; ic = svg("x"); }
    const url = (!running && !passed && failure && failure.url) || run.html_url;
    return `<a class="pill ${cls}" href="${esc(safeUrl(url))}" target="_blank" rel="noopener" title="Open this run on GitHub">${ic}<span>${esc(word)} · ${esc(when(run.created_at).split(" · ").pop())}</span></a>`;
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
    [/Cut the release branch/, "cut"],
    [/Regression on the release branch|Release cut ready/, "regression"],
    [/upload to closed testing/, "closed"],
    [/Build the signed release bundle/, "build"],
    [/Promote closed testing to production/, "production"],
  ];
  const stageOf = (name) => { for (const [re, k] of JOB_STAGE) if (re.test(name || "")) return k; return ""; };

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
    const fresh0 = activeJob && stageOf(activeJob.name) === "cut";

    // Apps not on Google Play yet build a signed bundle for an upload by hand instead of the two Play
    // stages; apps with "regression": "" in seed.json have no Regression stage.
    const playUpload = app.playUpload !== false;
    const hasRegression = app.regression !== "";
    const st = [
      { key: "cut", name: "Branch cut", state: "todo", text: "Not cut yet" },
      ...(hasRegression ? [{ key: "regression", name: "Regression", state: "todo", text: "Not run" }] : []),
      playUpload
        ? { key: "closed", name: "Closed testing", state: "todo", text: "Not uploaded" }
        : { key: "build", name: "Signed build", state: "todo", text: "Not built" },
      { key: "pr", name: "Release PR merged", state: "todo", text: "No release PR" },
      ...(playUpload ? [{ key: "production", name: "Production", state: "todo", text: "Not live" }] : []),
    ];
    const at = (k) => st.findIndex((x) => x.key === k);
    const set = (k, v) => { const i = at(k); if (i >= 0) st[i] = { ...st[i], ...v }; };
    const stateOf = (k) => (at(k) >= 0 ? st[at(k)].state : "");
    let version = "";
    let pr = null;
    if (branch && !fresh0) {
      set("cut", { state: "done", text: branch, url: `${repoUrl}/tree/${branch}` });
      const lineTags = (tags || []).map((t) => t.name).filter((n) => new RegExp("^v" + line.replace(".", "\\.") + "\\.\\d+$").test(n)).sort(verCmp);
      const closed = records.filter((r) => r.track === "closed-testing" && inLine(r.versionName, line))
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))[0];
      const prod = records.filter((r) => r.track === "production" && inLine(r.versionName, line))
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))[0];
      const built = records.filter((r) => r.track === "release-build" && inLine(r.versionName, line))
        .sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)))[0];
      version = lineTags[0] ? lineTags[0].slice(1) : line + ".0";

      const reg = !hasRegression ? null : await gh(`${base}/actions/workflows/${app.regression || REGRESSION}/runs?branch=${encodeURIComponent(branch)}&per_page=1`, { optional: true, fresh }).catch(() => null);
      const rr = reg && (reg.workflow_runs || [])[0];
      if (rr) {
        const running = rr.status !== "completed";
        set("regression", {
          state: running ? "run" : rr.conclusion === "success" ? "done" : rr.conclusion === "cancelled" ? "todo" : "bad",
          text: running ? "Running" : rr.conclusion === "success" ? "Passed · " + when(rr.updated_at).split(" · ").pop() : rr.conclusion === "cancelled" ? "Cancelled" : "Failed",
          url: rr.html_url,
        });
      }
      const shipped = playUpload ? closed : built;
      const shipKey = playUpload ? "closed" : "build";
      if (shipped) set(shipKey, { state: "done", text: `${shipped.versionName} (${shipped.versionCode}) · ${when(shipped.publishedAt).split(" · ").pop()}`, url: shipped.url });
      else if (lineTags[0]) set(shipKey, { state: "done", text: "Tagged " + lineTags[0], url: `${repoUrl}/releases/tag/${lineTags[0]}` });

      pr = (pulls || []).filter((p) => p.head && p.head.ref === branch).sort((a, b) => b.number - a.number)[0] || null;
      if (pr) {
        set("pr", pr.merged_at
          ? { state: "done", text: `#${pr.number} merged · ${when(pr.merged_at).split(" · ").pop()}`, url: pr.html_url }
          : pr.state === "open"
            ? { state: "wait", text: `#${pr.number} open: merge it once this version is out`, url: pr.html_url }
            : { state: "todo", text: `#${pr.number} closed without merging`, url: pr.html_url });
      }
      if (prod) set("production", { state: "done", text: `${prod.versionName} (${prod.versionCode}) · ${when(prod.publishedAt).split(" · ").pop()}`, url: prod.url });
    }

    // Overlay the Deploy run that is going on now, or the last one if it failed after this branch was cut.
    if (activeJob) {
      const k = stageOf(activeJob.name);
      if (at(k) >= 0) {
        const approval = k === "production" && (deployRun.status === "waiting" || activeJob.status === "waiting");
        const step = (activeJob.steps || []).find((x) => x.status === "in_progress");
        set(k, {
          state: approval ? "wait" : "run",
          text: approval ? "Waiting for your approval: review it on GitHub" : step ? "Running: " + step.name : "Running now",
          url: approval ? deployRun.html_url : activeJob.html_url || deployRun.html_url,
        });
      }
    } else if (failedJob) {
      const k = stageOf(failedJob.name);
      const since = pr ? Date.parse(pr.created_at) - 3600e3 : 0;
      if (at(k) >= 0 && stateOf(k) !== "done" && Date.parse(deployRun.created_at) >= since) {
        const step = (failedJob.steps || []).find((x) => x.conclusion === "failure");
        set(k, { state: "bad", text: "Failed" + (step ? " at " + step.name : ""), url: failedJob.html_url || deployRun.html_url });
      }
    }

    // What to press next.
    let next = "cut";
    if (live) next = "";
    else if (branch && !fresh0) {
      if (!playUpload) next = stateOf("build") === "done" ? "cut" : "build";
      else if (stateOf("production") === "done") next = "cut";
      else if (stateOf("closed") === "done") next = "production";
      else next = "closed";
    }
    return { st, branch: fresh0 ? "" : branch, version, next, live };
  }

  const STEP_ICON = { cut: "git-branch", regression: "flask", closed: "users", build: "key", pr: "git-merge", production: "rocket-launch" };
  function flowBox(p) {
    const done = p.st.filter((x) => x.state === "done").length;
    const total = p.st.length;
    const title = p.branch ? `Release ${esc(p.version)} <small>on ${esc(p.branch)}</small>` : p.live ? "New release <small>cutting the branch now</small>" : "No release in progress";
    const nextHint = p.next === "closed" ? "next, Send to closed testing ships this branch"
      : p.next === "production" ? "next, Ship to production once testers are happy"
      : p.next === "build" ? "next, Build release makes the signed bundle to upload in Play Console"
      : "next, Cut release starts the next version";
    const count = p.live ? (mode === "run" ? `${done} of ${total} done · a run is going on, this updates by itself` : `${done} of ${total} done · a run is going on, press Refresh to follow it`) : `${done} of ${total} done · ${nextHint}`;
    const nextAt = p.next ? p.st.findIndex((x) => x.key === p.next) : -1;
    const steps = p.st.map((x, i) => {
      const state = x.state === "todo" && i === nextAt ? "next" : x.state;
      const ic = state === "done" ? svg("check") : state === "bad" ? svg("x") : state === "run" ? svg("circle-notch", "spin") : state === "wait" ? svg("hourglass-medium") : svg(STEP_ICON[x.key] || "check");
      const text = state === "next" ? `Up next · ${x.text}` : x.text;
      const t = x.url ? `<a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(text)}</a>` : esc(text);
      const sr = { done: "Done", bad: "Failed", run: "Running", wait: "Waiting", next: "Next", todo: "Not started" }[state] || "";
      return `<li class="${state}"><span class="dot" aria-hidden="true">${ic}</span><div><b>${esc(x.name)}<span class="sr">: ${sr}</span></b><small>${t}</small></div></li>`;
    }).join("");
    const bad = p.st.some((x) => x.state === "bad");
    return `<section class="flow" aria-label="Current release"><div class="fh"><b>${title}</b><small>${esc(count)}</small></div>
      <div class="bar${bad ? " bad" : ""}" role="progressbar" aria-label="Release progress" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${done}"><span data-pct="${Math.round((done / total) * 100)}"></span></div><ol class="rsteps">${steps}</ol></section>`;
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
    const icon = app.icon ? `<img class="icon" src="${esc(app.icon)}" alt="">` : `<div class="letter" aria-hidden="true">${esc((app.name || app.repo)[0].toUpperCase())}</div>`;
    const tag = semverMax(tags || []);
    const noTopic = app.missingTopic ? ` · <b>add the ${TOPIC} topic</b>` : "";
    const tip = (pick) => mode === "run" ? "Starts this run on GitHub after you confirm." : mode === "blocked" ? "This token's account is not on the deploy list." : `Opens GitHub. In Run workflow pick ${pick}.`;
    const btn = (key, label, pick) => {
      const cls = mode === "blocked" ? "off" : flow.next === key ? "primary" : "secondary";
      return `<a class="rb ${cls}" href="${deployUrl}" target="_blank" rel="noopener" data-action="${key}" data-repo="${esc(app.repo)}" data-app="${esc(app.name || app.repo)}" data-version="${esc(flow.version)}"${mode === "blocked" ? ' aria-disabled="true" tabindex="-1"' : ""} title="${esc(tip(pick))}">${label}</a>`;
    };
    // The next step comes first and is the only filled button; the others stay as outlines.
    const playUpload = app.playUpload !== false;
    const order = (playUpload ? ["cut", "closed", "production"] : ["cut", "build"]).sort((a, b) => (b === flow.next) - (a === flow.next));
    const BTN = { cut: ["Cut release", "release-cut"], closed: ["Send to closed testing", "closed-testing"], production: ["Ship to production", "production"], build: ["Build release", "release-build"] };
    const help = !playUpload
      ? (mode === "run" ? "Each button asks first, then starts the run on GitHub. Nothing goes to Google Play: download the bundle from the run and upload it in Play Console."
        : mode === "blocked" ? "Buttons are off: the saved token's account is not on the deploy list."
        : "Each button asks first, then opens GitHub's Run workflow for this app: pick release-cut or release-build there. Nothing goes to Google Play.")
      : mode === "run" ? (flow.next === "production" ? "Production waits for your approval on GitHub after you start it." : "Each button asks first, then starts the run on GitHub. Production still waits for your approval there.")
      : mode === "blocked" ? "Buttons are off: the saved token's account is not on the deploy list."
      : "Each button asks first, then opens GitHub's Run workflow for this app: pick release-cut, closed-testing or production there.";
    const open = openApps.has(app.repo);
    const moreId = "rel-" + String(app.repo).replace(/[^A-Za-z0-9_-]/g, "-");
    const what = flow.branch ? `release ${flow.version}` : "release";
    const toggleLabel = `${open ? "Hide" : "Show"} ${what} details for ${app.name || app.repo}`;
    return `<article class="app${open ? " open" : ""}" data-live="${flow.live ? 1 : 0}">
      <div class="head"><div class="who">${icon}<div><h3>${esc(app.name || app.repo)}</h3>
      <small>${esc(app.package || "")}${app.package ? " · " : ""}<a href="${repoUrl}" target="_blank" rel="noopener">${esc(app.repo)}</a>${tag ? " · latest tag " + esc(tag) : ""}${noTopic}</small></div></div>
      ${runBadge(run, failure)}
      <button class="toggle" type="button" aria-expanded="${open}" aria-controls="${moreId}" aria-label="${esc(toggleLabel)}" title="${esc(toggleLabel)}" data-repo="${esc(app.repo)}" data-what="${esc(what)}" data-app="${esc(app.name || app.repo)}">${svg("caret-down")}</button></div>
      <div class="tracks">${tracksFor(app, best).map(([k, label]) => trackBox(label, best[k])).join("")}</div>
      <div class="more" id="${moreId}"${open ? "" : " inert"}><div class="more-in">
      ${flowBox(flow)}
      <div class="actions">
        ${order.map((k) => btn(k, BTN[k][0], BTN[k][1])).join("")}
        <small>${esc(help)}</small>
      </div></div></div></article>`;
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
      if (names.length) document.getElementById("deployers").textContent = "Who can deploy: " + names.map((n) => "@" + n).join(", ") + ". Edit .github/deployers.txt in this site's repo to change it.";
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

  const tokenTitle = document.getElementById("token-title");
  const tokenMark = document.getElementById("token-mark");
  const tokenPill = document.getElementById("token-pill");
  const tokenSteps = document.getElementById("token-help-steps");
  const MARK = { ok: "key", blocked: "warning", bad: "x", checking: "circle-notch", none: "key" };
  function showTokenState(state, title, message) {
    tokenTitle.textContent = title;
    tokenText.textContent = message;
    tokenBox.dataset.state = state;
    tokenMark.innerHTML = svg(MARK[state] || "key", state === "checking" ? "spin" : "");
    tokenForm.hidden = state === "ok" || state === "blocked";
    tokenSteps.hidden = tokenForm.hidden;
    tokenPill.hidden = state !== "ok";
    tokenForget.hidden = !token;
    tokenForget.className = "rb " + (state === "blocked" || state === "bad" ? "secondary" : "tertiary");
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
      until = " Expires " + (isNaN(d) ? expires : d.toLocaleDateString(undefined, { dateStyle: "medium" })) + ".";
    }
    return { ok: true, login: user.login, allowed, until };
  }

  async function applyToken() {
    if (!token) {
      mode = "link";
      showTokenState("none", "Connect GitHub to run releases here", "Without a token the buttons open GitHub, and you start each run there. Add a token to start runs from this page and follow them live.");
      return;
    }
    const r = await checkToken(token).catch(() => ({ ok: false, message: "Could not reach GitHub to check the token." }));
    if (!r.ok) {
      mode = "link";
      showTokenState("bad", "The saved token doesn't work", r.message + " Until then the buttons open GitHub.");
      return;
    }
    if (!r.allowed) {
      mode = "blocked";
      showTokenState("blocked", `Connected as @${r.login}`, `@${r.login} is not on the deploy list, so the buttons stay off. Ask shyakdas to add you to .github/deployers.txt, or use another token.`);
      return;
    }
    mode = "run";
    showTokenState("ok", `Connected as @${r.login}`, `Token saved in this browser only.${r.until} The buttons start runs here and the page follows them live.`);
  }

  tokenForm.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const t = tokenInput.value.trim();
    if (!t) return;
    tokenInput.value = "";
    showTokenState("checking", "Checking the token", "Asking GitHub whose token this is…");
    const r = await checkToken(t).catch(() => ({ ok: false, message: "Could not reach GitHub to check the token." }));
    if (!r.ok) { showTokenState("bad", "That token didn't work", r.message + " It was not saved."); return; }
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
  const TRACK = { cut: "release-cut", closed: "closed-testing", production: "production", build: "release-build" };
  const ASK = {
    cut: (a) => [`Cut a release for ${a}?`, `This makes the next release branch, sets the version, opens the release PR and runs Regression. Nothing goes to Google Play.`, "", "Start release cut"],
    closed: (a) => [`Send ${a} to closed testing?`, `This builds ${a} from the release branch (or cuts one first), runs Regression if needed, uploads it to your testers on Google Play and tags it.`, "", "Start closed testing"],
    build: (a) => [`Build a signed release of ${a}?`, `This builds ${a} from the release branch (or cuts one first), signs it, tags it and keeps the bundle on the run page for you to download. Nothing goes to Google Play.`, "", "Start release build"],
    production: (a, v) => [`Ship ${a}${v ? " " + v : ""} to production?`, `This promotes the build your testers have now to everyone on Google Play.`, "It reaches every user and can't be taken back from here.", "Yes, start production"],
  };
  let pending = null;
  // The arrow on each card opens or closes its release section (tracker and buttons).
  list.addEventListener("click", (ev) => {
    const t = ev.target.closest("button.toggle");
    if (!t) return;
    const card = t.closest(".app");
    const more = card && card.querySelector(".more");
    if (!more) return;
    const open = !card.classList.contains("open");
    card.classList.toggle("open", open);
    more.inert = !open;
    t.setAttribute("aria-expanded", String(open));
    const label = `${open ? "Hide" : "Show"} ${t.dataset.what} details for ${t.dataset.app}`;
    t.setAttribute("aria-label", label);
    t.title = label;
    if (open) openApps.add(t.dataset.repo); else openApps.delete(t.dataset.repo);
    saveOpen();
  });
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
    const [title, body, warn, startLabel] = ASK[action](a.dataset.app, a.dataset.version);
    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-body").textContent = body;
    verRow.hidden = !(mode === "run" && action !== "production");
    verInput.value = "";
    setVersionError("");
    const how = mode === "run"
      ? (action === "production" ? "GitHub will ask you to approve it before anything goes live. You can still stop it there." : "The run starts on GitHub right away. You can follow it from the card.")
      : `This opens GitHub. Nothing starts until you pick ${TRACK[action]} there and press Run workflow.`;
    document.getElementById("confirm-how").textContent = (warn ? warn + " " : "") + how;
    document.getElementById("confirm-note").className = "callout" + (action === "production" ? " warn" : "");
    document.getElementById("confirm-note-icon").innerHTML = svg(action === "production" ? "warning" : mode === "run" ? "arrows-clockwise" : "arrow-square-out");
    const go = document.getElementById("confirm-go");
    go.className = "rb " + (action === "production" ? "danger" : "primary");
    go.textContent = mode === "run" ? startLabel : action === "production" ? "Yes, continue to GitHub" : "Continue to GitHub";
    pending = { href: a.href, repo: a.dataset.repo, app: a.dataset.app, action };
    dlg.returnValue = "";
    document.documentElement.classList.add("modal-open");
    dlg.showModal();
  });
  // The version is checked before the popup closes, so a typo can be fixed in place.
  const VERSION_HELP = document.getElementById("confirm-version-help").textContent;
  function setVersionError(msg) {
    verRow.classList.toggle("invalid", !!msg);
    verInput.setAttribute("aria-invalid", msg ? "true" : "false");
    document.getElementById("confirm-version-help").textContent = msg || VERSION_HELP;
  }
  verInput.addEventListener("input", () => setVersionError(""));
  document.getElementById("confirm-form").addEventListener("submit", (ev) => {
    if (!ev.submitter || ev.submitter.value !== "go" || verRow.hidden) return;
    const v = verInput.value.trim().replace(/^v/, "");
    if (v && !/^\d+\.\d+\.\d+$/.test(v)) {
      ev.preventDefault();
      setVersionError("Use three numbers, like 1.2.0, or leave it blank.");
      verInput.focus();
    }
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

  for (const el of document.querySelectorAll("[data-icon]")) el.outerHTML = svg(el.dataset.icon);
  document.getElementById("refresh").addEventListener("click", () => load(true));
  applyToken().finally(() => load(false));
})();
