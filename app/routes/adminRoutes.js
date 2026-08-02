const express = require("express");
const adminController = require("../controller/adminController");
const mapController = require("../controller/mapController");
const AuthCheck = require("../middleware/auth");
const router = express.Router();

//router.use(checkRole("admin"));
router.use(AuthCheck);

router.post("/admin/doctor/create", adminController.createDoctor);
router.get("/admin/doctor/list", adminController.doctorListData);
router.post("/admin/doctor/delete", adminController.doctorDelete);
router.post("/admin/doctor/update", adminController.doctorUpdate);
router.get("/admin/doctor/details/:id", adminController.doctorDetails);
router.post("/admin/doctor/department", adminController.departmentCreate);

router.put("/admin/doctor/appointment/:id", adminController.confirmAppointment);
router.put(
  "/admin/doctor/appointment/cancelld/:id",
  adminController.cancelledAppointment,
);

router.get("/admin/doctor/appointment/list", adminController.appointMentList);

router.get(
  `/admin/departments/:departmentId/doctors`, adminController.departmentwiseDoctor,
);

router.get(`/admin/departments/list`, adminController.departmentList);

router.post(`/admin/department/delete`, adminController.departMentdelete);
router.get(
  `/admin/appointment/acceptedlist`,
  adminController.appointMentAccpetlist,
);


// center  create
router.post("/admin/diagnostic/create", mapController.createCenter);

// center list
router.get("/admin/diagnostic/list", mapController.centerList);

// center update
router.post("/admin/diagnostic/update", mapController.updateCenter);

// center delete
router.post("/admin/diagnostic/delete", mapController.deleteCenter);

module.exports = router;
