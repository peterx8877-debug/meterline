const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { PGlite } = require("@electric-sql/pglite");
const { createApp, schema } = require("./hosted.cjs"),
  { encodeReport } = require("./cost.js");
test("database-backed report, social image, validated AI intake and transactional email", async () => {
  const db = new PGlite();
  await db.exec(schema);
  const origin = "https://meterline.example",
    row = {
      name: "Private workload",
      model: "GPT-6.2 Sol",
      calls: 10000,
      input: 1000,
      output: 300,
      batch: true,
    };
  let mail,
    modelCalls = 0;
  const remote = async (url, options) => {
    if (url.includes("resend.com")) {
      mail = JSON.parse(options.body);
      return Response.json({ id: "test" });
    }
    modelCalls++;
    return Response.json({
      choices: [{ message: { content: JSON.stringify({ workloads: [row] }) } }],
    });
  };
  const server = createApp(
    db,
    {
      PUBLIC_ORIGIN: origin,
      GROQ_API_KEY: "test",
      RESEND_API_KEY: "test",
      MAIL_FROM: "test@example.org",
    },
    remote,
  ).listen(0, "127.0.0.1");
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const root = "http://127.0.0.1:" + server.address().port;
    const post = (path, body, source = origin) =>
      fetch(root + path, {
        method: "POST",
        headers: { origin: source, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    assert.match(await (await fetch(root)).text(), /data-hosted="1"/);
    assert.equal((await post("/api/reports", { fragment: "bad" })).status, 400);
    assert.equal(
      (await post("/api/reports", {}, "https://elsewhere.example")).status,
      403,
    );
    const saved = await post("/api/reports", { fragment: encodeReport([row]) });
    assert.equal(saved.status, 201);
    const { id, url } = await saved.json();
    assert.equal(url, origin + "/r/" + id);
    const preview = await (await fetch(root + "/r/" + id)).text();
    assert.match(preview, /og:image/);
    assert(!preview.includes("Private workload"));
    const png = await fetch(root + "/image/" + id);
    assert.equal(png.headers.get("content-type"), "image/png");
    assert.equal(
      Buffer.from(await png.arrayBuffer())
        .subarray(1, 4)
        .toString(),
      "PNG",
    );
    const parsed = await post("/parse", { text: "sample" });
    assert.equal((await parsed.json())[0].batch, false);
    await db.query("UPDATE quotas SET used=40 WHERE service='inference'");
    assert.equal((await post("/parse", { text: "sample" })).status, 429);
    assert.equal(modelCalls, 1);
    assert.equal(
      (await post("/api/leads", { id, email: "test@example.org" })).status,
      202,
    );
    assert(mail.text.includes(url));
    assert.deepEqual(mail.to, ["test@example.org"]);
    const stored = (await db.query("SELECT status FROM leads")).rows;
    assert.equal(stored[0].status, "accepted");
    assert(!preview.includes("test@example.org"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  }
});
