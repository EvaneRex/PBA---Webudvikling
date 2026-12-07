const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const tokenRegex = /^[a-f0-9]{64}$/;
const passwordRegex =
  /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;

export function validatePasswordResetRequest(req, res, next) {
  const email =
    typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

  if (!email || email.length > 254 || !emailRegex.test(email)) {
    return res.status(400).json({ message: "Indtast en gyldig emailadresse." });
  }

  req.body.email = email;
  next();
}

export function validatePasswordResetConfirm(req, res, next) {
  const { token, newPassword } = req.body ?? {};

  if (
    typeof token !== "string" ||
    !tokenRegex.test(token) ||
    typeof newPassword !== "string" ||
    newPassword.length > 200
  ) {
    return res.status(400).json({
      message: "Nulstillingslinket eller adgangskoden er ugyldig.",
    });
  }

  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({
      message:
        "Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn.",
    });
  }

  next();
}
