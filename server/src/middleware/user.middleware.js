
export const requireUser = (req, res, next) => {
  if (!req.user || req.user.role !== "user") {
    return res.status(403).json({
      success: false,
      message: "Website scanning is available to standard user accounts only.",
    });
  }

  next();
};
