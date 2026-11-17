import "dotenv/config";
import app from "./app.js";
import { prisma } from "./lib/prisma.js";

const PORT = process.env.PORT || 3000;
const SESSION_CLEANUP_INTERVAL = 60 * 60 * 1000;

async function deleteExpiredSessions() {
  try {
    await prisma.session.deleteMany({
      where: {
        expiresAt: {
          lte: new Date(),
        },
      },
    });
  } catch (error) {
    console.error("Kunne ikke slette udløbne sessions:", error);
  }
}

deleteExpiredSessions();

const cleanupInterval = setInterval(
  deleteExpiredSessions,
  SESSION_CLEANUP_INTERVAL,
);

cleanupInterval.unref();

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
