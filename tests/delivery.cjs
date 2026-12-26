const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--no-sandbox"],
  });
  const p = await b.newPage({
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
  });
  let errors = [],
    external = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("request", (r) => {
    if (!/^(http:\/\/127\.0\.0\.1:3000|data:|blob:)/.test(r.url()))
      external.push(r.url());
  });
  await p.goto("http://127.0.0.1:3000/Stack-app.html");
  await p.waitForSelector("#preview[data-ready=true]");
  await p.screenshot({ path: "review/stack-v1-onboarding.png" });
  await p.locator('[data-a="intro-done"]').click();
  await p.waitForSelector('[data-a="sample"]');
  await p.waitForTimeout(200);
  await p.screenshot({ path: "review/stack-v1-home.png" });
  await p.locator('[data-a="sample"]').click();
  await p.waitForURL(/#photos$/);
  await p.locator('[data-a="go:editor"]').last().click();
  await p.waitForSelector("#preview[data-ready=true]");
  await p.locator('[data-a="go:caption"]').click();
  await p.locator("#caption-input").fill("our little moments");
  await p.locator('[data-a="caption-scope:all"]').click();
  await p.locator('[data-a="apply-caption"]').click();
  await p.locator('[data-a="go:editor"]').last().click();
  await p.waitForSelector("#preview[data-ready=true]");
  await p.waitForTimeout(500);
  await p.screenshot({ path: "review/stack-v1-editor.png" });
  await p.locator('[data-a="go:themes"]').click();
  await p.waitForSelector(".theme-card");
  await p.screenshot({ path: "review/stack-v1-themes.png" });
  if (errors.length || external.length)
    throw Error(JSON.stringify({ errors, external }));
  console.log(
    "Standalone over HTTP: PASS; no external requests; no page errors",
  );
  fs.writeFileSync(
    "review/portable-results.json",
    JSON.stringify({ errors, external, standaloneOverHTTP: true }, null, 2),
  );
  const html = `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:44px;background:#101214;color:#f4f1eb;font-family:Arial,'Noto Sans CJK KR',sans-serif}.top{display:flex;justify-content:space-between;align-items:end;margin-bottom:32px}.brand{font:52px Georgia}.tag{font-size:11px;color:#a9b9ce;letter-spacing:.15em;margin-bottom:12px}.sub{font-size:14px;color:#a5a8ad;line-height:1.8}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:24px}h2{font-size:13px;font-weight:400;margin:0 0 14px;color:#b1b7bd}img{width:100%;display:block;border:1px solid #41464c;border-radius:30px;box-shadow:0 20px 40px #0005}.footer{font-size:12px;color:#a5a8ad;margin-top:24px}</style><div class="top"><div><div class="tag">STACK · APP 1.0</div><div class="brand">Stack</div></div><div class="sub">작은 순간을, 한 편으로.<br>실제 실행 화면 · 사진 편집 · MP4 저장 · 오프라인</div></div><div class="grid">${[
    ["onboarding", "01 / 온보딩"],
    ["home", "02 / 홈"],
    ["editor", "03 / 영상 편집"],
    ["themes", "04 / 테마"],
  ]
    .map(
      ([id, label]) =>
        `<article><h2>${label}</h2><img src="stack-v1-${id}.png"></article>`,
    )
    .join(
      "",
    )}</div><div class="footer">생성한 예시 사진으로 실제 앱에서 구성한 화면입니다. 사진과 작업은 기기 내부에 저장합니다.</div>`;
  fs.writeFileSync("review/stack-v1-presentation.html", html);
  await p.setViewportSize({ width: 1600, height: 1160 });
  await p.goto("http://127.0.0.1:3000/review/stack-v1-presentation.html");
  await p.waitForFunction(() => [...document.images].every((i) => i.complete));
  await p.screenshot({ path: "review/stack-v1-board.png", fullPage: true });
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
