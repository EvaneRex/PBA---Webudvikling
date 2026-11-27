import { formatName } from "../lib/formatName.js";

const validateRegistration = (req, res, next) => {
  const { name, email, password, lifeStages } = req.body;
  const trimmedName = typeof name === "string" ? formatName(name) : "";
  const trimmedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";
  const nameRegex = /^[\p{L}\p{M} .'-]+$/u;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex =
    /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

  if (
    trimmedName.length < 2 ||
    trimmedName.length > 100 ||
    !nameRegex.test(trimmedName) ||
    !emailRegex.test(trimmedEmail) ||
    typeof password !== "string" ||
    !passwordRegex.test(password) ||
    !Array.isArray(lifeStages) ||
    lifeStages.length === 0 ||
    lifeStages.length > 10 ||
    !lifeStages.every(
      (slug) =>
        typeof slug === "string" && slug.length > 0 && slug.length <= 100,
    )
  ) {
    return res.status(400).json({
      message:
        "Udfyld felterne korrekt. Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn.",
    });
  }

  req.body.email = trimmedEmail;
  next();
};

export default validateRegistration;
