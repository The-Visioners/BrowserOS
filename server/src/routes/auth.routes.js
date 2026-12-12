import {Router} from "express";
import {loginUser, registerUser, logoutUser, logoutAllUsers, getMe, rotateToken} from "../controllers/auth.controllers.js";
import {protect} from "../middlewares/auth.middlewares.js";

const authRouter = Router();

authRouter.post("/sign-in", loginUser);
authRouter.post("/sign-up", registerUser);
authRouter.get("/sign-out", logoutUser);
authRouter.get("/sign-out-all", logoutAllUsers);
authRouter.get("/me", protect, getMe);
authRouter.get("/refresh-token", rotateToken);

export default authRouter;