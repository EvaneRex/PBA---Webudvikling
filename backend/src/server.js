import "dotenv/config";
import app from "./app.js";
import session from "express-session";

const PORT = process.env.PORT || 3000;

app.use("/api", userRoutes);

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

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
// Indsæt en const der refere til api som så referes i alt kode, indtil til det er klart
