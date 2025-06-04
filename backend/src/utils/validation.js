const { body, validationResult } = require('express-validator');

const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Geçerli bir email adresi giriniz'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Şifre en az 8 karakter olmalıdır')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Şifre en az bir büyük harf, bir küçük harf ve bir rakam içermelidir'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Şifreler eşleşmiyor')
];

const onboardingValidation = [
  // Kişisel Bilgiler
  body('firstName')
    .notEmpty()
    .trim()
    .withMessage('Ad alanı zorunludur'),
  body('lastName')
    .notEmpty()
    .trim()
    .withMessage('Soyad alanı zorunludur'),
  body('birthDate')
    .notEmpty()
    .withMessage('Doğum tarihi zorunludur'),
  body('tcNo')
    .isLength({ min: 11, max: 11 })
    .withMessage('TC Kimlik No 11 haneli olmalıdır')
    .isNumeric()
    .withMessage('TC Kimlik No sadece rakamlardan oluşmalıdır'),

  // Eğitim Bilgileri
  body('studentNumber')
    .notEmpty()
    .withMessage('Öğrenci numarası zorunludur'),
  body('faculty')
    .notEmpty()
    .withMessage('Fakülte seçimi zorunludur'),
  body('department')
    .notEmpty()
    .withMessage('Bölüm zorunludur'),
  body('graduationYear')
    .isInt({ min: 1950, max: new Date().getFullYear() })
    .withMessage('Geçerli bir mezuniyet yılı giriniz'),

  // İletişim Bilgileri
  body('mobileNumber')
    .notEmpty()
    .withMessage('Cep telefonu zorunludur'),
  body('address.city')
    .notEmpty()
    .withMessage('Şehir zorunludur')
];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

module.exports = {
  registerValidation,
  onboardingValidation,
  validate
}; 