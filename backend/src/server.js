import "dotenv/config";
import app from "./app.js";
import session from "express-session";

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
// Indsæt en const der refere til api som så referes i alt kode, indtil til det er klart
