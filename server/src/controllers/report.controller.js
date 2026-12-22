
import mongoose from "mongoose";
import Scan from "../models/Scan.js";
import { generateScanReport } from "../services/report.service.js";

export async function downloadScanReport(req, res) {
  const { scanId } = req.params;

  if (!mongoose.isValidObjectId(scanId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid scan ID.",
    });
  }

  const scan = await Scan.findOne({
    _id: scanId,
    userId: req.user._id,
    status: "COMPLETED",
  });

  if (!scan) {
    return res.status(404).json({
      success: false,
      message: "Completed scan report not found.",
    });
  }

  const filename = `cybershield-report-${scan._id}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${filename}"`
  );
  res.setHeader("Cache-Control", "private, no-store");

  const pdf = generateScanReport(scan, req.user);

  pdf.on("error", (error) => {
    console.error("PDF generation error:", error);

    if (!res.headersSent) {
      res.status(500).end("Unable to generate the security report.");
    } else {
      res.destroy(error);
    }
  });

  pdf.pipe(res);
}
