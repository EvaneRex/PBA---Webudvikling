const validateRegistration = (req, res, next) => {
  const { name, email, password, lifeStages } = req.body;

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex =
    /^(?=.*[a-zæøå])(?=.*[A-ZÆØÅ])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/i;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    !emailRegex.test(email) ||
    !passwordRegex.test(password) ||
    !Array.isArray(lifeStages) ||
    lifeStages.length === 0
  ) {
    return res.status(400).json({
      message:
        "Udfyld navn og email korrekt. Adgangskoden skal have mindst 8 tegn, stort og lille bogstav, et tal og et specialtegn.",
    });
  }

  next();
};

export default validateRegistration;
