
const METRICS = {
  AV: { N: 0.85, A: 0.62, L: 0.55, P: 0.20 },
  AC: { L: 0.77, H: 0.44 },
  PR: {
    U: { N: 0.85, L: 0.62, H: 0.27 },
    C: { N: 0.85, L: 0.68, H: 0.50 },
  },
  UI: { N: 0.85, R: 0.62 },
  C: { H: 0.56, L: 0.22, N: 0 },
  I: { H: 0.56, L: 0.22, N: 0 },
  A: { H: 0.56, L: 0.22, N: 0 },
};

const REQUIRED_BASE_METRICS = [
  "AV",
  "AC",
  "PR",
  "UI",
  "S",
  "C",
  "I",
  "A",
];

const VALID_SCOPE = ["U", "C"];

function roundUp(value) {
  // CVSS 3.1 Roundup function with floating-point tolerance.
  return Math.ceil(value * 10 - 1e-10) / 10;
}

function severityFromScore(score) {
  if (score === 0) return "NONE";
  if (score < 4) return "LOW";
  if (score < 7) return "MEDIUM";
  if (score < 9) return "HIGH";
  return "CRITICAL";
}

function notScored(note) {
  return {
    status: "NOT_SCORED",
    version: "3.1",
    score: null,
    severity: "NOT_ASSESSED",
    vector: "",
    note,
  };
}

function invalidVector(vector, note) {
  return {
    status: "INVALID_VECTOR",
    version: "3.1",
    score: null,
    severity: "NOT_ASSESSED",
    vector,
    note,
  };
}

function parseVector(vector) {
  if (typeof vector !== "string" || !vector.trim()) {
    return null;
  }

  const input = vector.trim();

  const normalized = input.startsWith("CVSS:3.1/")
    ? input
    : `CVSS:3.1/${input}`;

  if (!normalized.startsWith("CVSS:3.1/")) {
    return null;
  }

  const metricParts = normalized
    .slice("CVSS:3.1/".length)
    .split("/");

  const values = {};

  for (const part of metricParts) {
    const pieces = part.split(":");

    if (pieces.length !== 2) {
      return null;
    }

    const [key, value] = pieces;

    // Duplicate metrics are invalid.
    if (Object.hasOwn(values, key)) {
      return null;
    }

    values[key] = value;
  }

  // This calculator supports Base metrics only.
  // Temporal and Environmental metrics are not silently ignored.
  const allowedMetrics = new Set(REQUIRED_BASE_METRICS);

  if (Object.keys(values).some(
    (key) => !allowedMetrics.has(key)
  )) {
    return null;
  }

  if (
    REQUIRED_BASE_METRICS.some(
      (key) => !Object.hasOwn(values, key)
    )
  ) {
    return null;
  }

  if (!VALID_SCOPE.includes(values.S)) {
    return null;
  }

  if (
    !Object.hasOwn(METRICS.AV, values.AV) ||
    !Object.hasOwn(METRICS.AC, values.AC) ||
    !Object.hasOwn(METRICS.PR[values.S], values.PR) ||
    !Object.hasOwn(METRICS.UI, values.UI) ||
    !Object.hasOwn(METRICS.C, values.C) ||
    !Object.hasOwn(METRICS.I, values.I) ||
    !Object.hasOwn(METRICS.A, values.A)
  ) {
    return null;
  }

  return {
    normalized,
    values,
  };
}

export function calculateCvss31(vector) {
  if (!vector || typeof vector !== "string") {
    return notScored(
      "A complete CVSS 3.1 Base Vector is required."
    );
  }

  const parsed = parseVector(vector);

  if (!parsed) {
    return invalidVector(
      vector.trim(),
      "The supplied CVSS 3.1 Base Vector is invalid, incomplete, or contains unsupported metrics."
    );
  }

  const { normalized, values } = parsed;

  const av = METRICS.AV[values.AV];
  const ac = METRICS.AC[values.AC];
  const pr = METRICS.PR[values.S][values.PR];
  const ui = METRICS.UI[values.UI];

  const c = METRICS.C[values.C];
  const i = METRICS.I[values.I];
  const a = METRICS.A[values.A];

  const impact =
    1 - (1 - c) * (1 - i) * (1 - a);

  let impactSubScore;

  if (values.S === "U") {
    impactSubScore = 6.42 * impact;
  } else {
    impactSubScore =
      7.52 * (impact - 0.029) -
      3.25 * Math.pow(impact - 0.02, 15);
  }

  const exploitability =
    8.22 * av * ac * pr * ui;

  let score = 0;

  if (impact > 0) {
    if (values.S === "U") {
      score = Math.min(
        impactSubScore + exploitability,
        10
      );
    } else {
      score = Math.min(
        1.08 * (impactSubScore + exploitability),
        10
      );
    }

    score = roundUp(score);
  }

  return {
    status: "SCORED",
    version: "3.1",
    score,
    severity: severityFromScore(score),
    vector: normalized,
    note:
      "CVSS 3.1 Base Score calculated from the supplied vector. All vector metrics must be supported by verified evidence.",
  };
}

export function assessFindingCvss(finding) {
  const vector =
    finding?.cvssVector ||
    finding?.cvss?.vector ||
    "";

  if (!vector) {
    return notScored(
      "The current assessment evidence is insufficient to assign a defensible CVSS Base Vector. No score has been fabricated."
    );
  }

  return calculateCvss31(vector);
}
