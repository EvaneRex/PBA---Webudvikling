const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const normalizedEmail =
    typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!normalizedEmail || typeof password !== "string" || !password) {
    return res.status(400).json({
      message: "Email og adgangskode skal udfyldes",
    });
  }
  req.body.email = normalizedEmail;
  next();
};

export default validateLogin;
