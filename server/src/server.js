import express from "express";
import {connectDB, disconnectDB} from "./database/mongodb.js";
import {PORT, BACKEND_URL, FRONTEND_URL} from "./config/env.config.js";
import authRouter from "./routes/auth.routes.js";
import arcjetMiddleware from "./middlewares/arcjet.middlewares.js";
import errorMiddleware from "./middlewares/error.middlewares.js";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import morgan from "morgan";
import cors from "cors";
import {registerProcessGuards, configureServerLifecycle} from "./utils/processHandlers.js";

const app = express();
const port = PORT || 3000;

// Initializing services
registerProcessGuards(); 
app.set("trust proxy", 1);
app.use(morgan('dev'));
app.use(express.json("100kb"));
app.use(express.urlencoded({
  extended:false,
  limit: "100kb"
}));
app.use(cookieParser());
app.use(helmet());
app.use(arcjetMiddleware);
app.use(errorMiddleware);
app.use(cors({
  origin: FRONTEND_URL,
  credentials: true
}));

// Default route
app.get("/", (req, res) => {
  res.status(200).json({
    success:true, 
    message: "BrowserOS Backend Server"
  });
});

// Work routes
app.use("/api/v1/auth", authRouter);

const startServer = async () => {
  const conn = await connectDB();
  const serverInstance = app.listen(port, '0.0.0.0', 2048, ()=>{
    console.log(`Server running: ${BACKEND_URL}:${port}`);
  });
  return {conn, serverInstance};
}


// Connections
try {
  const { conn, serverInstance } = await startServer();
  
  configureServerLifecycle(serverInstance, async () => {
    await disconnectDB(conn);
  });
} catch (error) {
  console.error("Failed to start server:", error);
  process.exit(1);
}
