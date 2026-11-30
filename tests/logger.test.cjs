const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTs } = require("./load-ts.cjs");

const { logger, createRequestId } = loadTs("lib/logger.ts");

test("CustomLogger records structured entries and supports filtering and stats", () => {
  logger.clearLogs();

  const reqId = createRequestId();
  assert.ok(reqId.startsWith("req-"));

  logger.info("vlsm.allocated", "Alokasi berhasil", {
    requestId: reqId,
    durationMs: 4,
    context: { segments: 3 },
  });
  logger.warn("subnet.invalid_ip", "IP tidak valid", {
    requestId: reqId,
    context: { receivedIp: "999.1.1.1" },
  });
  logger.error("vlsm.capacity_exceeded", "Kapasitas penuh", {
    requestId: reqId,
    context: { requested: 300 },
  });

  const stats = logger.getStats();
  assert.equal(stats.total, 3);
  assert.equal(stats.byLevel.INFO, 1);
  assert.equal(stats.byLevel.WARN, 1);
  assert.equal(stats.byLevel.ERROR, 1);

  const errors = logger.getLogs({ level: "ERROR" });
  assert.equal(errors.length, 1);
  assert.equal(errors[0].event, "vlsm.capacity_exceeded");
  assert.equal(errors[0].requestId, reqId);
  assert.deepEqual(errors[0].context, { requested: 300 });

  logger.clearLogs();
  assert.equal(logger.getStats().total, 0);
});
