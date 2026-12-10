import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";

const source = fs.readFileSync(new URL("../client.js", import.meta.url), "utf8");
const start = source.indexOf("function canMove");
const end = source.indexOf("function listOf");
assert.ok(start > 0 && end > start, "canMove is present in client.js");
const canMove = new Function(`${source.slice(start, end)}\nreturn canMove;`)();

function list(scrollTop, clientHeight, scrollHeight) {
	return { scrollTop, clientHeight, scrollHeight };
}

test("a list taller than the viewport can move down and up", () => {
	const tall = list(0, 200, 800);
	assert.equal(canMove(tall, 12), true);
	assert.equal(canMove(tall, -12), false);
	tall.scrollTop = 100;
	assert.equal(canMove(tall, -8), true);
	tall.scrollTop = 600;
	assert.equal(canMove(tall, 20), false);
});

test("a list that fits does not move", () => {
	assert.equal(canMove(list(0, 400, 400), 10), false);
	assert.equal(canMove(list(0, 400, 401), 10), false);
});

test("a zero step is ignored", () => {
	assert.equal(canMove(list(10, 100, 400), 0), false);
});
