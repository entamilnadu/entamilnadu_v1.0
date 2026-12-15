const assert = require("node:assert/strict");
const {resolveWindowFocusTarget} = require("./build/window-focus.js");
assert.deepEqual(resolveWindowFocusTarget("chat", undefined), {type:"window",id:"chat"});
assert.deepEqual(resolveWindowFocusTarget("docs", "chat"), {type:"window",id:"docs"});
assert.equal(resolveWindowFocusTarget("chat", "chat"), null, "Unchanged active window must not steal focus from its controls");
assert.deepEqual(resolveWindowFocusTarget(undefined, "chat"), {type:"launcher"}, "Minimizing or closing the last window restores focus to the launcher");
assert.equal(resolveWindowFocusTarget(undefined, undefined), null);
console.log("Desktop active-window focus restoration regressions passed");
