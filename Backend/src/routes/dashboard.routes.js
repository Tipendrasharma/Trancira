import express from "express";
import { authenticate } from "../middleware/auth.middleware.js";
import { getDashboardCredits } from "../controllers/dashboard.controller.js";

const router = express.Router();

router.get("/credits", authenticate, getDashboardCredits);

export default router;