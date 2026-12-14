import { Router } from "express";
import { listMaterials, createMaterial, deleteMaterial } from "../controllers/materials.controller.js";
import { authenticateToken } from "../utils/http.js";
import { checkModule } from "../middleware/moduleGuard.js";
import { uploadSingle } from "../utils/upload.js";

const router = Router();
router.use(authenticateToken);
router.use(checkModule("materials"));

router.get("/", listMaterials);
router.post("/", uploadSingle, createMaterial);
router.delete("/:id", deleteMaterial);

export const materialsRoutes = router;
