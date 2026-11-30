const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTs } = require("./load-ts.cjs");

const { VlsmAllocator, VlsmAllocationError } = loadTs("lib/VlsmAllocator.ts");
const { IPv4Address } = loadTs("lib/IPv4Address.ts");

test("VLSM allocates subnets largest-first without overlapping", () => {
  const report = VlsmAllocator.allocate("192.168.10.0", 24, [
    { name: "Server", hostsNeeded: 10 },
    { name: "Lab Jaringan", hostsNeeded: 50 },
    { name: "Link Router", hostsNeeded: 2 },
    { name: "Ruang Dosen", hostsNeeded: 25 },
  ]);

  assert.equal(report.baseCidr, "192.168.10.0/24");
  assert.equal(report.allocations.length, 4);
  assert.deepEqual(
    report.allocations.map((a) => [a.name, a.cidr]),
    [
      ["Lab Jaringan", "192.168.10.0/26"],
      ["Ruang Dosen", "192.168.10.64/27"],
      ["Server", "192.168.10.96/28"],
      ["Link Router", "192.168.10.112/30"],
    ]
  );
  assert.equal(report.allocatedAddresses, 116);
  assert.equal(report.remainingAddresses, 140);

  let previousEnd = -1;
  for (const item of report.allocations) {
    const start = IPv4Address.parse(item.subnet.network).toInt();
    const end = IPv4Address.parse(item.subnet.broadcast).toInt();
    assert.ok(start > previousEnd, `Overlap detected at ${item.cidr}`);
    assert.ok(item.subnet.totalHosts >= item.hostsNeeded);
    previousEnd = end;
  }
});

test("VLSM throws CAPACITY_EXCEEDED when requested hosts exceed base block", () => {
  assert.throws(
    () =>
      VlsmAllocator.allocate("192.168.10.0", 24, [
        { name: "Gedung A", hostsNeeded: 200 },
        { name: "Gedung B", hostsNeeded: 100 },
      ]),
    (err) => err instanceof VlsmAllocationError && err.code === "CAPACITY_EXCEEDED"
  );
});

test("VLSM rejects invalid base IP and invalid prefix", () => {
  assert.throws(
    () => VlsmAllocator.allocate("192.168.01.0", 24, [{ name: "A", hostsNeeded: 10 }]),
    (err) => err instanceof VlsmAllocationError && err.code === "INVALID_BASE_IP"
  );
  assert.throws(
    () => VlsmAllocator.allocate("192.168.10.0", 31, [{ name: "A", hostsNeeded: 10 }]),
    (err) => err instanceof VlsmAllocationError && err.code === "INVALID_PREFIX"
  );
});
