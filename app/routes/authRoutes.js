const express = require("express");
const AuthController = require("../controller/authController");
const MapController = require("../controller/mapController");
const DoctorControllerUser = require("../controller/doctorController");
const AuthCheck = require("../middleware/auth");

const router = express.Router();
router.post("/auth/register", AuthController.signUp);
router.post("/auth/login", AuthController.signIn);

router.post("/auth/verify_otp", AuthController.otp);
router.post("/refresh-token", AuthController.refreshToken);
router.get("/user/dashboard", AuthCheck, AuthController.dashboard);
router.post("/user/logout", AuthCheck, AuthController.userLogout);

router.post(
  "/doctor/appointment",
  AuthCheck,
  DoctorControllerUser.appointmentCreate,
);

router.post("/auth/resetlink", AuthController.ResetLink);
router.post("/reset-password/:id/:token", AuthController.resetPassword);
router.post(
  "/user/doctor/list",
  AuthCheck,
  DoctorControllerUser.user_doctorListData,
);

router.get("/diagnostic/nearby", MapController.areaMap);
router.post(
  "/user/slot/list",

  DoctorControllerUser.getDoctorSlots,
);
router.get(
  "/user/history",

  DoctorControllerUser.historyUser,
);
module.exports = router;
