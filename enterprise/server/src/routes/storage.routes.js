import { Router } from "express";
import { downloadFile } from "../controllers/storage.controller.js";
import { authenticateToken, asyncHandler } from "../utils/http.js";

const router = Router();
router.use(authenticateToken);

router.get("/files/:fileId", asyncHandler(downloadFile));

export const storageRoutes = router;
