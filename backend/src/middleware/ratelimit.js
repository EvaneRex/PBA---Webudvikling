import rateLimit from "express-rate-limit";

export const loginRatelimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "For mange loginforsøg. Prøv igen senere.",
  },
});

export const registerRatelimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message:
      "Grænse nået for antal forsøg på oprettelse af profil. Prøv igen senere.",
  },
});
