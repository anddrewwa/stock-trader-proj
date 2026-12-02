// Runs the ten self-tests without a browser.
// Usage: node test.js
require("./src/core.js").selfTests().then(lines => {
  console.log(lines.join("\n"));
  if (lines.some(l => l.startsWith("FAILED"))) process.exit(1);
});
