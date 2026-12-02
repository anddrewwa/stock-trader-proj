// Rebuilds stock_trader.html from the source files in src/.
// Usage: node build.js
const fs = require("fs"), path = require("path");
const src = f => fs.readFileSync(path.join(__dirname, "src", f), "utf8");
const out = src("page.html").replace("/*CORE*/", () => src("core.js")).replace("/*UI*/", () => src("ui.js"));
fs.writeFileSync(path.join(__dirname, "stock_trader.html"), out);
console.log("Wrote stock_trader.html");
