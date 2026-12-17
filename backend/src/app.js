import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import cookieParser from "cookie-parser";
import informationRoutes from "./routes/information.routes.js";
import userRoutes from "./routes/user.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { requireSameOrigin } from "./middleware/csrf.js";
import bookmarkRoutes from "./routes/bookmarks.routes.js";
import checklistRoutes from "./routes/checklist.routes.js";
import passwordResetRoutes from "./routes/passwordReset.routes.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import adminArticlesRoutes from "./routes/adminArticles.routes.js";
import adminArticleCreateRoutes from "./routes/adminArticleCreate.routes.js";

const app = express();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.use(helmet());
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(
  "/api/admin/articles",
  express.json({ limit: "128kb" }),
);
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(requireSameOrigin);

// Ratelimiting til backend, login+opret profil har sine egne lidt strammere ratelimiting
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);
app.use("/api", informationRoutes);
app.use("/api", userRoutes);
app.use("/api", adminRoutes);
app.use("/api", adminArticlesRoutes);
app.use("/api", adminArticleCreateRoutes);
app.use("/api", bookmarkRoutes);
app.use("/api", checklistRoutes);
app.use("/api", passwordResetRoutes);
if (process.env.NODE_ENV === "production") {
  const frontendPath = path.resolve(
    __dirname,
    "../../frontend/dist"
  );

  app.use("/api", (req, res) => {
    res.status(404).json({
      message: "API endpoint blev ikke fundet",
    });
  });

  app.use(express.static(frontendPath));

  app.get("/{*path}", (req, res) => {
    res.sendFile(path.join(frontendPath, "index.html"));
  });
}
app.use((error, req, res, next) => {
  console.error(error);

  res.status(500).json({
    message: "Der skete en serverfejl",
  });
});

export default app;
