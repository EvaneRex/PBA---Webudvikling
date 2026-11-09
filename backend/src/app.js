import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import informationRoutes from "./routes/information.routes.js";
import userRoutes from "./routes/user.routes.js";
import session from "express-session";

const app = express();

app.use(helmet());

app.use(cors({ origin: "http://localhost:5173", credentials: true }));

app.use(express.json());

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false, // ret til true hvis den kommer online
      sameSite: "lax",
    },
  }),
);

app.use("/api", informationRoutes);

app.use("/api", userRoutes);
app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).json({
    message: "Der skete en serverfejl",
  });
});

export default app;
