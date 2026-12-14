import { Router } from "express";
import { listInstitutions, createInstitution, getInstitution, updateInstitution, listAdmins, createAdmin } from "../controllers/institutions.controller.js";
import { authenticateToken, asyncHandler } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", asyncHandler(listInstitutions));
router.post("/", asyncHandler(createInstitution));
router.get("/:id", asyncHandler(getInstitution));
router.put("/:id", asyncHandler(updateInstitution));
router.get("/:id/admins", asyncHandler(listAdmins));
router.post("/:id/admins", asyncHandler(createAdmin));

export const institutionsRoutes = router;
