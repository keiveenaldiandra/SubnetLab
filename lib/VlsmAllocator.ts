import { IPv4Address } from "./IPv4Address";
import { SubnetCalculator, SubnetResult } from "./SubnetCalculator";

export interface VlsmRequirement {
  name: string;
  hostsNeeded: number;
}

export interface VlsmAllocatedSubnet {
  name: string;
  hostsNeeded: number;
  prefix: number;
  cidr: string;
  blockSize: number;
  subnet: SubnetResult;
  wastedHosts: number;
  utilizationPercent: number;
}

export interface VlsmAllocationReport {
  baseNetwork: string;
  baseBroadcast: string;
  basePrefix: number;
  baseCidr: string;
  totalBlockAddresses: number;
  allocatedAddresses: number;
  remainingAddresses: number;
  overallUtilizationPercent: number;
  allocations: VlsmAllocatedSubnet[];
}

export class VlsmAllocationError extends Error {
  constructor(
    public readonly code: "INVALID_BASE_IP" | "INVALID_PREFIX" | "INVALID_REQUIREMENTS" | "CAPACITY_EXCEEDED",
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "VlsmAllocationError";
  }
}

export class VlsmAllocator {
  static prefixForHosts(hostsNeeded: number): number {
    let hostBits = 2;
    while (2 ** hostBits - 2 < hostsNeeded && hostBits < 32) {
      hostBits += 1;
    }
    return 32 - hostBits;
  }

  static allocate(
    baseIpText: string,
    basePrefix: number,
    requirements: VlsmRequirement[]
  ): VlsmAllocationReport {
    const parsedBase = IPv4Address.parse(baseIpText);
    if (!parsedBase) {
      throw new VlsmAllocationError(
        "INVALID_BASE_IP",
        "Alamat IP jaringan dasar tidak valid. Contoh: 192.168.10.0.",
        { baseIpText }
      );
    }

    if (!Number.isInteger(basePrefix) || basePrefix < 8 || basePrefix > 30) {
      throw new VlsmAllocationError(
        "INVALID_PREFIX",
        "Prefix jaringan dasar untuk VLSM harus berupa bilangan bulat antara /8 sampai /30.",
        { basePrefix }
      );
    }

    if (!Array.isArray(requirements) || requirements.length === 0) {
      throw new VlsmAllocationError(
        "INVALID_REQUIREMENTS",
        "Minimal satu segmen/kebutuhan host harus diisi."
      );
    }

    const sanitized = requirements.map((req, idx) => {
      const name = typeof req.name === "string" ? req.name.trim() : "";
      const hostsNeeded = Number(req.hostsNeeded);
      if (!name) {
        throw new VlsmAllocationError(
          "INVALID_REQUIREMENTS",
          `Nama segmen pada baris ${idx + 1} tidak boleh kosong.`,
          { index: idx }
        );
      }
      if (!Number.isInteger(hostsNeeded) || hostsNeeded < 1 || hostsNeeded > 16_777_214) {
        throw new VlsmAllocationError(
          "INVALID_REQUIREMENTS",
          `Kebutuhan host untuk "${name}" harus berupa bilangan bulat minimal 1.`,
          { name, hostsNeeded }
        );
      }
      return { name, hostsNeeded, originalIndex: idx };
    });

    const baseCalc = new SubnetCalculator(parsedBase, basePrefix).calculate();
    const baseNetInt = IPv4Address.parse(baseCalc.network)!.toInt();
    const baseBcastInt = IPv4Address.parse(baseCalc.broadcast)!.toInt();
    const totalBlockAddresses = 2 ** (32 - basePrefix);

    // Largest-first ordering prevents fragmentation and guarantees alignment
    const sorted = [...sanitized].sort(
      (a, b) => b.hostsNeeded - a.hostsNeeded || a.originalIndex - b.originalIndex
    );

    let cursor = baseNetInt;
    let allocatedAddresses = 0;
    const allocations: VlsmAllocatedSubnet[] = [];

    for (const req of sorted) {
      const prefix = VlsmAllocator.prefixForHosts(req.hostsNeeded);
      const blockSize = 2 ** (32 - prefix);

      if (prefix < basePrefix) {
        throw new VlsmAllocationError(
          "CAPACITY_EXCEEDED",
          `Segmen "${req.name}" membutuhkan ${req.hostsNeeded} host (/${prefix}), melebihi kapasitas jaringan dasar ${baseCalc.network}/${basePrefix}.`,
          {
            segment: req.name,
            hostsNeeded: req.hostsNeeded,
            requiredPrefix: prefix,
            baseCidr: `${baseCalc.network}/${basePrefix}`,
          }
        );
      }

      // Align cursor to blockSize boundary
      const remainder = (cursor - baseNetInt) % blockSize;
      if (remainder !== 0) {
        cursor += blockSize - remainder;
      }

      const endInt = cursor + blockSize - 1;
      if (endInt > baseBcastInt) {
        throw new VlsmAllocationError(
          "CAPACITY_EXCEEDED",
          `Kapasitas blok ${baseCalc.network}/${basePrefix} tidak cukup untuk segmen "${req.name}" (${req.hostsNeeded} host).`,
          {
            segment: req.name,
            hostsNeeded: req.hostsNeeded,
            allocatedAddresses,
            totalBlockAddresses,
            remainingAddresses: Math.max(0, baseBcastInt - cursor + 1),
          }
        );
      }

      const networkIp = IPv4Address.fromInt(cursor);
      const subnet = new SubnetCalculator(networkIp, prefix).calculate();
      const wastedHosts = subnet.totalHosts - req.hostsNeeded;
      const utilizationPercent = Number(((req.hostsNeeded / subnet.totalHosts) * 100).toFixed(1));

      allocations.push({
        name: req.name,
        hostsNeeded: req.hostsNeeded,
        prefix,
        cidr: `${subnet.network}/${prefix}`,
        blockSize,
        subnet,
        wastedHosts,
        utilizationPercent,
      });

      allocatedAddresses += blockSize;
      cursor = endInt + 1;
    }

    const remainingAddresses = totalBlockAddresses - allocatedAddresses;
    const totalRequestedHosts = sorted.reduce((sum, item) => sum + item.hostsNeeded, 0);
    const overallUtilizationPercent = Number(
      ((totalRequestedHosts / totalBlockAddresses) * 100).toFixed(1)
    );

    return {
      baseNetwork: baseCalc.network,
      baseBroadcast: baseCalc.broadcast,
      basePrefix,
      baseCidr: `${baseCalc.network}/${basePrefix}`,
      totalBlockAddresses,
      allocatedAddresses,
      remainingAddresses,
      overallUtilizationPercent,
      allocations,
    };
  }
}
