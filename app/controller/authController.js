const sendEmailverificationOtp = require("../helper/sendEmailverification");
const User = require("../model/user");
const Otp = require("../model/otpModel");
const { otpValidate } = require("../validators/authvalidator");
const { regsiterValidate } = require("../validators/authvalidator");
const { loginvalidate } = require("../validators/authvalidator");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const resetValidate = require("../validators/resetValidate");
const transporter = require("../config/emailConfig");
const resetLinkValidate = require("../validators/resetPasswordvalidator");

class AuthController {
  async signUp(req, res) {
    try {
      const { error, value } = regsiterValidate.validate(req.body);

      if (error) {
        return res.status(400).json({
          status: false,
          message: error.details.map((d) => d.message).join(", "),
        });
      }

      const { first_name, last_name, email, address, password } = value;

      const EmailCheck = await User.findOne({ email });
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      if (EmailCheck) {
        return res.status(400).json({
          status: false,
          message: "Email Already exist",
        });
      }

      const Data = await User.create({
        first_name,
        last_name,
        email,
        address,
        password: hashedPassword,
        is_verified: false,
      });

      await sendEmailverificationOtp(Data);

      res.status(200).json({
        status: true,
        message: "Register successfull and otp send you succesfully",
        data: {
          id: Data._id,
          name: `${Data.first_name} ${Data.last_name}`,
          email: Data.email,
          address: Data.address,
        },
      });
    } catch (err) {
      res.status(500).json({
        status: false,
        message: err.message,
      });
    }
  }

  async otp(req, res) {
    try {
      const { error, value } = otpValidate.validate(req.body);
      if (error) {
        return res.status(400).json({
          status: false,
          message: error.details.map((item) => item.message).join(),
        });
      }

      const { userId, otp } = value;

      console.log("Received userId:", userId);
      console.log("Received otp:", otp);

      const checkOtp = await Otp.findOne({
        userId: String(userId),
        otp: String(otp),
      });

      //console.log("OTP found:", checkOtp);

      if (!checkOtp) {
        return res.status(400).json({
          status: false,
          message: "Invalid OTP, please request a new one",
        });
      }

      const existuser = await User.findById(userId);
      if (!existuser) {
        return res.status(400).json({
          status: false,
          message: "User not found",
        });
      }

      if (existuser.is_verified) {
        return res.status(400).json({
          status: false,
          message: "Email already verified",
        });
      }

      if (new Date() > checkOtp.expiresAt) {
        console.log("OTP expired, resending...");
        await Otp.deleteMany({ userId });
        await sendEmailverificationOtp(existuser);
        return res.status(400).json({
          status: false,
          message: "OTP expired, A new OTP has been sent to your email.",
        });
      }

      existuser.is_verified = true;
      await Otp.deleteMany({ userId });
      await existuser.save();

      res.status(200).json({
        status: true,
        message: "OTP verified successfully",
      });
    } catch (err) {
      console.log("OTP VERIFY ERROR:", err);
      return res.status(500).json({
        status: false,
        message: "Something went wrong. Please try again.",
      });
    }
  }

  async signIn(req, res) {
    try {
      const { error, value } = loginvalidate.validate(req.body);
      if (error) {
        return res.status(400).json({
          status: false,
          message: error.details.map((d) => d.message).join(", "),
        });
      }

      const { email, password } = value;

      //  Find user (include password if select:false in schema)
      const user = await User.findOne({ email }).select(
        "+password +refreshToken",
      );

      if (!user) {
        return res.status(401).json({
          status: false,
          message: "Invalid email or password",
        });
      }

      //  Compare password
      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({
          status: false,
          message: "Invalid email or password",
        });
      }

      if (user.role === "admin") {
        if (!user.is_verified) {
          return res.status(403).json({
            status: false,
            message: "Admin not verified",
          });
        }
      } else if (user.role === "user") {
        // Optional: user verification check
        if (!user.is_verified) {
          return res.status(403).json({
            status: false,
            message: "User email not verified",
          });
        }
      }

      const accessToken = jwt.sign(
        { id: user._id, role: user.role },
        process.env.JWT_SECRET || "sagnikduttawebskitters",
        { expiresIn: "15m" },
      );

      const refreshToken = jwt.sign(
        { id: user._id, role: user.role },
        process.env.REFRESH_TOKEN_SECRET || "secrectKey",
        { expiresIn: 60 * 60 * 24 * 7 },
      );

      const hashedToken = await bcrypt.hash(refreshToken, 10);
      user.refreshToken = hashedToken;
      user.lastLogin = new Date();
      await user.save();

      //  Cookie
      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      //  ROLE-BASED RESPONSE
      let message = "";
      if (user.role === "admin") {
        message = "Admin login successful";
      } else {
        message = "User login successful";
      }

      return res.status(200).json({
        status: true,
        message,
        data: {
          id: user._id,
          name: `${user.first_name} ${user.last_name}`,
          email: user.email,
          role: user.role,
        },
        accessToken,
        refreshToken,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  async refreshToken(req, res) {
    try {
      const { refreshToken } = req.body;

      if (!refreshToken) {
        return res.status(401).json({
          status: false,
          message: "Refresh token required",
        });
      }

      let decoded;
      try {
        decoded = jwt.verify(
          refreshToken,
          process.env.REFRESH_TOKEN_SECRET || "secrectKey",
        );
      } catch (err) {
        return res.status(403).json({
          status: false,
          message: "Invalid or expired refresh token",
        });
      }

      //  Find user (both user/admin support)
      let account = await User.findById(decoded.id);
      console.log("get user account", account);

      // if (!account) {
      //   account = await Admin.findById(decoded.id);
      // }

      if (!account || !account.refreshToken) {
        return res.status(403).json({
          status: false,
          message: "Unauthorized",
        });
      }

      //  Compare hashed refresh token
      const isMatch = await bcrypt.compare(refreshToken, account.refreshToken);

      if (!isMatch) {
        return res.status(403).json({
          status: false,
          message: "Refresh token mismatch",
        });
      }

      //  Generate new tokens (rotation)
      const newAccessToken = jwt.sign(
        { id: account._id, role: account.role },
        process.env.JWT_SECRET || "sagnikduttawebskitters",
        { expiresIn: "15m" },
      );

      const newRefreshToken = jwt.sign(
        { id: account._id, role: account.role },
        process.env.REFRESH_TOKEN_SECRET || "secrectKey",
        { expiresIn: "7d" },
      );

      //  Hash new refresh token before saving
      const hashedToken = await bcrypt.hash(newRefreshToken, 10);
      account.refreshToken = hashedToken;
      await account.save();

      return res.status(200).json({
        status: true,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken, // optional (if you want frontend storage)
        message: "Token refreshed successfully",
      });
    } catch (err) {
      return res.status(500).json({
        status: false,
        message: "Server error",
        error: err.message,
      });
    }
  }

  async dashboard(req, res) {
    try {
      const userid = req.user.id;
      const user = await User.findOne({ _id: userid });
      return res.status(200).json({
        status: true,
        data: user,
        message: "Profile fetched successfully",
      });
    } catch (err) {
      return res.status(500).json({
        status: false,
        message: "Internal server error",
      });
    }
  }

  async userLogout(req, res) {
    try {
      const refreshToken = req.cookies?.refreshToken;

      // 1️ Check token exists
      if (!refreshToken) {
        return res.status(200).json({
          status: true,
          message: "Already logged out",
        });
      }

      let decoded;

      try {
        decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);
      } catch (err) {
        res.clearCookie("refreshToken");
        return res.status(200).json({
          status: true,
          message: "Logged out",
        });
      }

      const user = await User.findById(decoded.id).select("+refreshToken");

      if (user && user.refreshToken) {
        // 4  Compare hashed token
        const isMatch = await bcrypt.compare(refreshToken, user.refreshToken);

        if (isMatch) {
          user.refreshToken = null;
          await user.save();
        }
      }

      res.clearCookie("refreshToken", {
        httpOnly: true,
        // secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        path: "/",
      });

      return res.status(200).json({
        status: true,
        message: `${user?.role || "User"} logged out successfully`,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        status: false,
        message: "Server error",
      });
    }
  }

  async ResetLink(req, res) {
    try {
      const { error, value } = resetLinkValidate.validate(req.body);

      if (error) {
        return res.status(400).json({
          status: false,
          message: error.details.map((item) => item.message).join(", "),
        });
      }

      const { email } = value;

      const emailCheck = await User.findOne({ email });

      if (!emailCheck) {
        return res.status(400).json({
          status: false,
          message: "Email doesn't exist",
        });
      }

      const secret = emailCheck._id + process.env.JWT_SECRET;

      const secretToken = jwt.sign({ id: emailCheck._id }, secret, {
        expiresIn: "5m",
      });

      const resetLink = `http://localhost:3000/auth/reset-password/${emailCheck._id}/${secretToken}`;

      await transporter.sendMail({
        from: process.env.SMTP_EMAIL,
        to: emailCheck.email,
        subject: "Password reset link",
        html: `
        <p>Hello ${emailCheck.name},</p>
        <p>Please <a href="${resetLink}">Click here</a> to reset your password.</p>
      `,
      });

      return res.status(200).json({
        status: true,
        message:
          "Password reset link sent successfully. Please check your email.",
      });
    } catch (err) {
      return res.status(500).json({
        status: false,
        message: "Server Error",
        error: err.message,
      });
    }
  }

  async resetPassword(req, res) {
    try {
      const { id, token } = req.params;
      const { error, value } = resetValidate.validate(req.body);

      if (error) {
        return res.status(400).json({
          status: false,
          message: error.details.map((d) => d.message).join(", "),
        });
      }

      const { password, confirm_password } = value;

      const user = await User.findById(id);
      if (!user) {
        return res.status(400).json({
          status: false,
          message: "User not find",
        });
      }

      const secret = user._id + process.env.JWT_SECRET;
      try {
        jwt.verify(token, secret);
      } catch (err) {
        return res.status(400).json({
          status: false,
          message: "Invalid token",
          error: err.message,
        });
      }

      if (password !== confirm_password) {
        return res.status(400).json({
          status: false,
          message: "New Password and Confirm New Password do not match",
        });
      }

      const salt = await bcrypt.genSalt(10);
      const newHaspassword = await bcrypt.hash(password, salt);

      await User.findByIdAndUpdate(user._id, {
        $set: { password: newHaspassword },
      });

      res.status(200).json({
        status: true,
        message: "Reset your password successfully",
      });
    } catch (err) {
      return res.status(500).json({
        status: false,
        message: "Error showing",
        error: err.message,
      });
    }
  }
}

module.exports = new AuthController();
