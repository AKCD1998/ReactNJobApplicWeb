const express = require("express");
const { mountJobs005 } = require("./jobs005");

const app = express();
app.get("/", (_req, res) => res.send("OK"));
app.get("/health", (_req, res) => res.json({ ok: true }));
mountJobs005(app);
app.listen(Number(process.env.PORT || 3003), "0.0.0.0");
