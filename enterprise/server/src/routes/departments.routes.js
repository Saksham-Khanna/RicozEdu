import { Router } from "express";
import { listDepartments, createDepartment, updateDepartment, deleteDepartment } from "../controllers/departments.controller.js";
import { authenticateToken } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/", listDepartments);
router.post("/", createDepartment);
router.put("/:id", updateDepartment);
router.delete("/:id", deleteDepartment);

export const departmentsRoutes = router;
