
import { getDashboardData } from "../services/dashboard.service.js";

export async function getDashboard(req, res) {
  const dashboard = await getDashboardData(req.user._id);

  return res.status(200).json({
    success: true,
    message: "Dashboard data retrieved successfully.",
    data: dashboard,
  });
}
