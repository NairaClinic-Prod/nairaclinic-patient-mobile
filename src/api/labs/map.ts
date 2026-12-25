import type {
  BranchDetail,
  LabBranchSummary,
  LabBooking,
  LabCatalogueTest,
  LabOption,
  LabPackageDetail,
  LabPackageListItem,
  LabPackageSummary,
  LabPackageTest,
  PackageLabOption,
  PriceRequest,
  RawBooking,
  RawBranchDetail,
  RawBranchSummary,
  RawCatalogueTest,
  RawLabPackageDetail,
  RawLabPackageListItem,
  RawPackageLab,
  RawPackageTest,
  RawPackageView,
  RawRequest,
  RawSearchResult,
} from './type';

export function toLabOption(raw: RawSearchResult): LabOption {
  const matched = raw.matched.map((entry) => ({
    requested: entry.requested,
    priceKobo: entry.test?.priceKobo ?? null,
    testId: entry.test?.id ?? null,
  }));
  const found = raw.matched.flatMap((entry) => (entry.test ? [entry.test] : []));
  return {
    id: raw.branch.id,
    labName: raw.branch.labName,
    branchName: raw.branch.name,
    address: raw.branch.address || raw.branch.area,
    distanceKm: raw.distanceKm,
    labVisits: raw.branch.labVisits,
    homeCollection: raw.branch.homeCollection,
    homeFeeKobo: raw.branch.homeFeeKobo,
    homeAreas: raw.branch.homeAreas ?? [],
    turnaroundHours: found.reduce((most, test) => Math.max(most, test.turnaroundHours), 0),
    matched,
    matchedCount: found.length,
    subtotalKobo: found.reduce((sum, test) => sum + test.priceKobo, 0),
    discountPercent: raw.discountPercent ?? 0,
    serviceFeeKobo: raw.serviceFeeKobo ?? 0,
  };
}

// a lab's total worked out the way checkout does: discount off the tests only, then fees and the service fee
export function labCardTotal(testsKobo: number, feeKobo: number, discountPercent: number, serviceFeeKobo: number) {
  const discountKobo = testsKobo > 0 ? Math.min(Math.round((testsKobo * Math.min(Math.max(discountPercent, 0), 100)) / 100), testsKobo) : 0;
  return { discountKobo, totalKobo: testsKobo - discountKobo + feeKobo + serviceFeeKobo };
}

export function toBooking(raw: RawBooking): LabBooking {
  return {
    id: raw.id,
    orderedBy: raw.orderedBy ?? null,
    startedBy: raw.startedBy ?? null,
    reference: raw.reference,
    status: raw.status,
    consultationId: raw.consultationId ?? null,
    source: raw.source ?? 'single',
    packageName: raw.packageName ?? null,
    isFullPackage: raw.isFullPackage ?? false,
    testsKobo: raw.testsKobo ?? raw.items.reduce((sum, item) => sum + item.priceKobo, 0),
    contactName: raw.contactName ?? '',
    contactPhone: raw.contactPhone ?? '',
    sampleIssue: raw.sampleIssue ?? null,
    labName: raw.lab.name,
    branchName: raw.lab.branchName,
    address: raw.lab.address,
    collection: raw.collection,
    slotStart: raw.slotStart,
    slotEnd: raw.slotEnd ?? raw.slotStart,
    walkIn: raw.walkIn ?? false,
    items: raw.items.map((item) => ({
      id: item.id,
      name: item.name,
      priceKobo: item.priceKobo,
      released: item.reportStatus === 'released',
    })),
    homeFeeKobo: raw.homeFeeKobo ?? 0,
    serviceFeeKobo: raw.serviceFeeKobo ?? 0,
    deliveryFeeKobo: raw.deliveryFeeKobo ?? 0,
    totalKobo: raw.totalKobo,
    paid: raw.paid,
    canCancel: raw.canCancel ?? false,
    resultDelivery: raw.resultDelivery ?? 'collection',
    deliveryStatus: raw.deliveryStatus ?? null,
    collector: raw.collector ?? null,
    cancelReason: raw.cancelReason ?? null,
    refundStatus: raw.refundStatus ?? null,
    results: (raw.results ?? []).map((result) => ({
      id: result.id,
      fileName: result.fileName,
      testNames: result.testNames,
      version: result.version ?? 1,
      releasedAt: result.releasedAt,
      url: result.url,
    })),
    history: raw.history ?? [],
    calendarAdded: raw.calendarAdded ?? false,
  };
}

function toBranchSummary(raw: RawBranchSummary): LabBranchSummary {
  return {
    id: raw.id,
    labName: raw.labName,
    name: raw.name,
    area: raw.area,
    address: raw.address,
    phone: raw.phone,
    labVisits: raw.labVisits,
    homeCollection: raw.homeCollection,
    homeFeeKobo: raw.homeFeeKobo,
    homeAreas: raw.homeAreas ?? [],
    hours: raw.hours ?? [],
  };
}

function toPackageTest(raw: RawPackageTest): LabPackageTest {
  return {
    id: raw.id,
    name: raw.name,
    sample: raw.sample,
    description: raw.description ?? '',
    priceKobo: raw.priceKobo,
    shareKobo: raw.shareKobo,
    requiresPresence: raw.requiresPresence,
    kind: raw.kind,
    turnaroundHours: raw.turnaroundHours ?? null,
  };
}

export function toPackageSummary(raw: RawPackageView): LabPackageSummary {
  return {
    id: raw.id,
    branchId: raw.branchId,
    name: raw.name,
    description: raw.description ?? '',
    imageUrl: raw.imageUrl,
    priceKobo: raw.priceKobo,
    individualTotalKobo: raw.individualTotalKobo,
    savingsKobo: raw.savingsKobo,
    kind: raw.kind,
    bookable: raw.bookable,
    tests: raw.tests.map(toPackageTest),
  };
}

export function toLabPackageListItem(raw: RawLabPackageListItem): LabPackageListItem {
  return {
    ...toPackageSummary(raw),
    lab: raw.lab,
    distanceKm: raw.distanceKm,
    inArea: raw.inArea,
  };
}

export function toLabPackageDetail(raw: RawLabPackageDetail): LabPackageDetail {
  return { package: toPackageSummary(raw.package), branch: toBranchSummary(raw.branch) };
}

export function toBranchDetail(raw: RawBranchDetail): BranchDetail {
  return {
    branch: toBranchSummary(raw.branch),
    tests: raw.tests.map((test: RawCatalogueTest): LabCatalogueTest => ({
      id: test.id,
      name: test.name,
      category: test.category ?? '',
      sample: test.sample,
      priceKobo: test.priceKobo,
      turnaroundHours: test.turnaroundHours,
      requiresPresence: test.requiresPresence,
      kind: test.kind,
      description: test.description ?? '',
    })),
    packages: raw.packages.map(toPackageSummary),
  };
}

export function toPackageLabOption(raw: RawPackageLab): PackageLabOption {
  const branch = toBranchSummary(raw.branch);
  return {
    id: branch.id,
    labName: branch.labName,
    branchName: branch.name,
    area: branch.area,
    address: branch.address,
    labVisits: branch.labVisits,
    homeCollection: branch.homeCollection,
    homeFeeKobo: branch.homeFeeKobo,
    homeAreas: branch.homeAreas,
    hours: branch.hours,
    inArea: raw.inArea,
    distanceKm: raw.distanceKm,
    turnaroundHours: raw.turnaroundHours,
    discountPercent: raw.discountPercent ?? 0,
    serviceFeeKobo: raw.serviceFeeKobo ?? 0,
  };
}

export function toPriceRequest(raw: RawRequest): PriceRequest {
  return {
    id: raw.id,
    startedBy: raw.startedBy ?? null,
    reference: raw.reference,
    consultationId: raw.consultationId ?? null,
    widenedAt: raw.widenedAt ?? null,
    widerLabs: raw.widerLabs ?? 0,
    canWiden: raw.canWiden ?? false,
    noLabsAround: raw.noLabsAround ?? false,
    tests: raw.tests,
    area: raw.area,
    collection: raw.collection,
    status: raw.status,
    expiresAt: raw.expiresAt,
    createdAt: raw.createdAt,
    availableNow: (raw.availableNow ?? []).map((entry) => ({
      branchId: entry.branchId,
      labName: entry.labName,
      branchName: entry.branchName,
      area: entry.area ?? '',
      address: entry.address ?? '',
      distanceKm: entry.distanceKm,
      matchedCount: entry.matchedCount ?? entry.lines.filter((l) => l.priceKobo !== null).length,
      lines: (entry.lines ?? []).map((l) => ({
        name: l.name,
        testId: l.testId ?? null,
        priceKobo: l.priceKobo,
      })),
    })),
    replies: raw.responses.map((reply) => ({
      id: reply.id,
      branchId: reply.branchId,
      lab: `${reply.labName} · ${reply.branchName}`,
      labName: reply.labName,
      branchName: reply.branchName,
      address: reply.address ?? '',
      lines: reply.lines ?? [],
      homeFeeKobo: reply.homeFeeKobo ?? 0,
      turnaroundHours: reply.turnaroundHours,
      message: reply.message,
      repliedAt: reply.repliedAt ?? raw.createdAt,
      note: [
        reply.turnaroundHours ? `Results in about ${reply.turnaroundHours} hours` : null,
        reply.message,
      ]
        .filter(Boolean)
        .join(' · '),
      totalKobo: reply.totalKobo,
      homeCollection: reply.homeCollection,
    })),
  };
}
