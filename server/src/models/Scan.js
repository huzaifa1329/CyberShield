
import mongoose from "mongoose";

const findingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },

    severity: {
      type: String,
      enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"],
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    evidence: {
      type: String,
      default: "",
    },

    recommendation: {
      type: String,
      required: true,
    },

    // Optional input vector, only when supported by evidence.
    cvssVector: {
      type: String,
      default: "",
    },

    // Consolidated CVSS assessment.
    cvss: {
      status: {
        type: String,
        enum: [
          "SCORED",
          "NOT_SCORED",
          "INVALID_VECTOR",
        ],
        default: "NOT_SCORED",
      },

      version: {
        type: String,
        default: "3.1",
      },

      score: {
        type: Number,
        min: 0,
        max: 10,
        default: null,
      },

      severity: {
        type: String,
        enum: [
          "CRITICAL",
          "HIGH",
          "MEDIUM",
          "LOW",
          "NONE",
          "NOT_ASSESSED",
        ],
        default: "NOT_ASSESSED",
      },

      vector: {
        type: String,
        default: "",
      },

      note: {
        type: String,
        default: "",
      },
    },

    // Evidence-based MITRE ATT&CK mapping.
    mitre: {
      status: {
        type: String,
        enum: ["MAPPED", "NOT_MAPPED"],
        default: "NOT_MAPPED",
      },

      tactic: {
        type: String,
        default: "",
      },

      techniqueId: {
        type: String,
        default: "",
      },

      techniqueName: {
        type: String,
        default: "",
      },

      confidence: {
        type: String,
        enum: ["HIGH", "MEDIUM", "LOW", "NONE"],
        default: "NONE",
      },

      rationale: {
        type: String,
        default: "",
      },
    },
  },
  { _id: false }
);

const tlsSchema = new mongoose.Schema(
  {
    certificatePresent: {
      type: Boolean,
      default: false,
    },

    authorized: {
      type: Boolean,
      default: false,
    },

    hostnameValid: {
      type: Boolean,
      default: false,
    },

    protocol: {
      type: String,
      default: "",
    },

    cipher: {
      type: String,
      default: "",
    },

    issuer: {
      type: String,
      default: "",
    },

    subject: {
      type: String,
      default: "",
    },

    validFrom: {
      type: Date,
      default: null,
    },

    validTo: {
      type: Date,
      default: null,
    },

    daysRemaining: {
      type: Number,
      default: null,
    },

    fingerprint256: {
      type: String,
      default: "",
    },

    authorizationError: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const networkSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["COMPLETED", "FAILED"],
      default: "FAILED",
    },

    scannedHost: {
      type: String,
      default: "",
    },

    scannedPorts: {
      type: [Number],
      default: [],
    },

    openPorts: {
      type: [
        new mongoose.Schema(
          {
            port: Number,
            protocol: String,
            state: String,
            service: String,
          },
          { _id: false }
        ),
      ],
      default: [],
    },

    openPortCount: {
      type: Number,
      default: 0,
    },

    errorMessage: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const dkimRecordSchema = new mongoose.Schema(
  {
    selector: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["FOUND", "NOT_FOUND"],
      default: "NOT_FOUND",
    },

    records: {
      type: [String],
      default: [],
    },

    errorMessage: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const caaRecordSchema = new mongoose.Schema(
  {
    critical: {
      type: Number,
      default: 0,
    },

    issue: {
      type: String,
      default: "",
    },

    issuewild: {
      type: String,
      default: "",
    },

    iodef: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const mxRecordSchema = new mongoose.Schema(
  {
    priority: {
      type: Number,
      default: 0,
    },

    exchange: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const dnsSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["COMPLETED", "PARTIAL", "FAILED"],
      default: "FAILED",
    },

    domain: {
      type: String,
      default: "",
    },

    spf: {
      status: {
        type: String,
        enum: ["FOUND", "NOT_FOUND"],
        default: "NOT_FOUND",
      },

      records: {
        type: [String],
        default: [],
      },
    },

    dmarc: {
      status: {
        type: String,
        enum: ["FOUND", "NOT_FOUND"],
        default: "NOT_FOUND",
      },

      records: {
        type: [String],
        default: [],
      },

      policy: {
        type: String,
        default: "",
      },
    },

    dkim: {
      status: {
        type: String,
        enum: ["FOUND", "NOT_VERIFIED", "ERROR"],
        default: "NOT_VERIFIED",
      },

      checkedSelectors: {
        type: [String],
        default: [],
      },

      discoveredSelectors: {
        type: [String],
        default: [],
      },

      records: {
        type: [dkimRecordSchema],
        default: [],
      },

      errorCount: {
        type: Number,
        default: 0,
      },
    },

    dnssec: {
      status: {
        type: String,
        enum: ["VALIDATED", "NOT_VALIDATED", "ERROR"],
        default: "ERROR",
      },

      description: {
        type: String,
        default: "",
      },

      errorMessage: {
        type: String,
        default: "",
      },
    },

    caa: {
      status: {
        type: String,
        enum: ["FOUND", "NOT_FOUND"],
        default: "NOT_FOUND",
      },

      records: {
        type: [caaRecordSchema],
        default: [],
      },
    },

    mx: {
      status: {
        type: String,
        enum: ["FOUND", "NOT_FOUND"],
        default: "NOT_FOUND",
      },

      records: {
        type: [mxRecordSchema],
        default: [],
      },
    },

    findings: {
      type: [findingSchema],
      default: [],
    },

    errorMessage: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const owaspFindingSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: "",
    },

    severity: {
      type: String,
      enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"],
      default: "INFO",
    },

    evidence: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const owaspCategorySchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: "",
    },

    name: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: [
        "OBSERVED_FINDINGS",
        "NO_FINDINGS_FROM_AVAILABLE_CHECKS",
        "NOT_ASSESSED",
      ],
      default: "NOT_ASSESSED",
    },

    findingCount: {
      type: Number,
      default: 0,
    },

    findings: {
      type: [owaspFindingSchema],
      default: [],
    },

    coverageNote: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const owaspSchema = new mongoose.Schema(
  {
    framework: {
      type: String,
      default: "OWASP Top 10",
    },

    version: {
      type: String,
      default: "2021",
    },

    status: {
      type: String,
      enum: ["COMPLETED", "PARTIAL", "FAILED"],
      default: "FAILED",
    },

    assessedCategories: {
      type: Number,
      default: 0,
    },

    totalCategories: {
      type: Number,
      default: 10,
    },

    categoriesWithFindings: {
      type: Number,
      default: 0,
    },

    categories: {
      type: [owaspCategorySchema],
      default: [],
    },

    note: {
      type: String,
      default: "",
    },
  },
  { _id: false }
);

const scanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    target: {
      type: String,
      required: true,
    },

    status: {
      type: String,
      enum: ["COMPLETED", "FAILED"],
      default: "COMPLETED",
    },

    httpStatus: {
      type: Number,
      default: null,
    },

    finalUrl: {
      type: String,
      default: "",
    },

    httpsAvailable: {
      type: Boolean,
      default: false,
    },

    server: {
      type: String,
      default: "",
    },

    scanDuration: {
      type: Number,
      default: 0,
    },

    riskScore: {
      type: Number,
      default: 0,
    },

    riskLevel: {
      type: String,
      enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW", "SECURE"],
      default: "SECURE",
    },

    findings: {
      type: [findingSchema],
      default: [],
    },

    errorMessage: {
      type: String,
      default: "",
    },

    tls: {
      type: tlsSchema,
      default: () => ({}),
    },

    network: {
      type: networkSchema,
      default: () => ({}),
    },

    dns: {
      type: dnsSchema,
      default: () => ({}),
    },

    owasp: {
      type: owaspSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

scanSchema.index({ userId: 1, createdAt: -1 });

const Scan = mongoose.model("Scan", scanSchema);

export default Scan;
