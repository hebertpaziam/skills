import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { SONAR_IMAGE } from "../scripts/lib/config.mjs";
import { planContainer, shouldStop } from "../scripts/lib/docker.mjs";
import { readCeTaskId } from "../scripts/lib/scanner-props.mjs";
import { tmpDir } from "./helpers.mjs";

test("planContainer", () => {
  assert.equal(planContainer(null), "create");
  assert.equal(planContainer({ running: true, image: SONAR_IMAGE, port: 9000 }), "reuse");
  assert.equal(planContainer({ running: false, image: SONAR_IMAGE, port: 9000 }), "start");
  assert.equal(planContainer({ running: true, image: "sonarqube:25.1-community", port: 9000 }), "recreate");
  assert.equal(planContainer({ running: false, image: "sonarqube:25.1-community", port: 9000 }), "recreate");
  assert.equal(planContainer({ running: false, image: SONAR_IMAGE, port: null }), "recreate");
});

test("shouldStop: só para o que esta execução iniciou e sem --keep", () => {
  assert.equal(shouldStop({ startedByUs: true, keep: false }), true);
  assert.equal(shouldStop({ startedByUs: true, keep: true }), false);
  assert.equal(shouldStop({ startedByUs: false, keep: false }), false, "container já rodava antes: não para");
});

test("readCeTaskId lê o report-task.txt do scanner", () => {
  const dir = tmpDir();
  assert.equal(readCeTaskId(dir), null);
  fs.writeFileSync(path.join(dir, "report-task.txt"), "projectKey=p\nceTaskId=AYx-123_abc\nceTaskUrl=http://x/api/ce/task?id=AYx-123_abc\n");
  assert.equal(readCeTaskId(dir), "AYx-123_abc");
});
