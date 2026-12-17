import { formatName } from "../lib/formatName.js";

const allowedRoles = new Set(["EDITOR", "READ_ONLY_ADMIN"]);
const nameRegex = /^[\p{L}\p{M} .'-]+$/u;
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateAdminRoles(req, res, next) {
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body)) {
    return res.status(400).json({
      message: "Ugyldige konto-oplysninger",
    });
  }

  const { name, email, role } = req.body;
  const formattedName = typeof name === "string" ? formatName(name) : "";
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (
    formattedName.length < 2 ||
    formattedName.length > 100 ||
    !nameRegex.test(formattedName) ||
    normalizedEmail.length > 254 ||
    !emailRegex.test(normalizedEmail) ||
    !allowedRoles.has(role)
  ) {
    return res.status(400).json({
      message: "Kontrollér navn, e-mail og rolle",
    });
  }

  req.body.name = formattedName;
  req.body.email = normalizedEmail;

  next();
}

export default validateAdminRoles;
