
import Scan from "../models/Scan.js";

const RISK_LEVELS = [
  "CRITICAL",
  "HIGH",
  "MEDIUM",
  "LOW",
  "SECURE",
];

export async function getDashboardData(userId) {
  const match = { userId };

  const [
    summaryResult,
    riskResult,
    activityResult,
    recentScans,
  ] = await Promise.all([
    Scan.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          totalScans: { $sum: 1 },
          completedScans: {
            $sum: {
              $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0],
            },
          },
          failedScans: {
            $sum: {
              $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0],
            },
          },
          averageRiskScore: { $avg: "$riskScore" },
          totalFindings: {
            $sum: { $size: { $ifNull: ["$findings", []] } },
          },
        },
      },
    ]),

    Scan.aggregate([
      { $match: match },
      {
        $group: {
          _id: "$riskLevel",
          count: { $sum: 1 },
        },
      },
    ]),

    Scan.aggregate([
      { $match: match },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          total: { $sum: 1 },
        },
      },

      // Select the latest seven days first.
      { $sort: { _id: -1 } },
      { $limit: 7 },

      // Restore chronological order for the chart.
      { $sort: { _id: 1 } },
    ]),

    Scan.find(match)
      .sort({ createdAt: -1 })
      .limit(8)
      .select(
        "target status riskScore riskLevel createdAt scanDuration httpStatus"
      ),
  ]);

  const summary = summaryResult[0] || {
    totalScans: 0,
    completedScans: 0,
    failedScans: 0,
    averageRiskScore: 0,
    totalFindings: 0,
  };

  const riskDistribution = RISK_LEVELS.map((level) => ({
    name: level,
    value: riskResult.find((item) => item._id === level)?.count || 0,
  }));

  const activityMap = new Map(
    activityResult.map((item) => [item._id, item.total])
  );

  const activity = [];

  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - i);

    const key = date.toISOString().slice(0, 10);

    activity.push({
      date: key,
      scans: activityMap.get(key) || 0,
    });
  }

  return {
    summary: {
      totalScans: summary.totalScans,
      completedScans: summary.completedScans,
      failedScans: summary.failedScans,
      averageRiskScore: Math.round(summary.averageRiskScore || 0),
      totalFindings: summary.totalFindings,
    },
    riskDistribution,
    activity,
    recentScans,
  };
}
