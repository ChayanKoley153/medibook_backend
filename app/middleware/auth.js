const jwt = require("jsonwebtoken");

const AuthCheck = (req, res, next) => {
  try {
    // Get Authorization header
    const authHeader = req.headers.authorization;

    //  No header
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        status: false,
        message: "Access denied. No token provided",
      });
    }

    //  Extract token
    const token = authHeader.split(" ")[1];

    //  Empty token
    if (!token) {
      return res.status(401).json({
        status: false,
        message: "Token missing",
      });
    }

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || "sagnikduttawebskitters",
    );

    //  Attach user info
    req.user = {
      id: decoded.id,
      first_name: decoded.first_name,
      last_name: decoded.last_name,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (err) {
    // Handle JWT errors properly
    if (err.name === "TokenExpiredError") {
      return res.status(401).json({
        status: false,
        message: "Token expired",
      });
    }

    if (err.name === "JsonWebTokenError") {
      return res.status(401).json({
        status: false,
        message: "Invalid token",
      });
    }

    return res.status(500).json({
      status: false,
      message: "Authentication failed",
    });
  }
};

module.exports = AuthCheck;
