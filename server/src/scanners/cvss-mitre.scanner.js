
const MITRE_MAPPINGS = [
  {
    pattern: /server information disclosure/i,
    tactic: "Reconnaissance",
    techniqueId: "T1592.004",
    techniqueName: "Gather Victim Host Information: Software",
    confidence: "LOW",
    rationale:
      "Server software information may help an adversary identify technologies used by a target. The observed disclosure does not establish exploitation or malicious activity.",
  },
  {
    pattern: /potentially exposed .* service/i,
    tactic: "Discovery",
    techniqueId: "T1046",
    techniqueName: "Network Service Discovery",
    confidence: "LOW",
    rationale:
      "The publicly reachable service may be relevant to network service discovery. An open port alone does not confirm a vulnerability or malicious activity.",
  },
];

function getMitreMapping(finding) {
  const text = [
    finding.title,
    finding.description,
    finding.evidence,
  ]
    .filter(Boolean)
    .join(" ");

  const mapping = MITRE_MAPPINGS.find((item) =>
    item.pattern.test(text)
  );

  if (!mapping) {
    return {
      status: "NOT_MAPPED",
      tactic: "",
      techniqueId: "",
      techniqueName: "",
      confidence: "NONE",
      rationale:
        "No sufficiently supported MITRE ATT&CK Enterprise technique mapping was identified for this finding.",
    };
  }

  return {
    status: "MAPPED",
    tactic: mapping.tactic,
    techniqueId: mapping.techniqueId,
    techniqueName: mapping.techniqueName,
    confidence: mapping.confidence,
    rationale: mapping.rationale,
  };
}

export function enrichFindings(findings = []) {
  if (!Array.isArray(findings)) {
    return [];
  }

  return findings.map((finding) => ({
    ...finding,
    mitre: getMitreMapping(finding),
  }));
}

export function assessFindingMitre(finding) {
  return getMitreMapping(finding || {});
}
