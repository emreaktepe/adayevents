const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendVerificationEmail = async (email, token) => {
  const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${token}`;
  
  const mailOptions = {
    from: '"Bilgi Mezunlar Derneği" <noreply@bilgimezun.org>',
    to: email,
    subject: 'Email Adresinizi Doğrulayın',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h1 style="color: #1976d2; text-align: center;">Bilgi Mezunlar Derneği</h1>
        <h2>Hoş Geldiniz!</h2>
        <p>Mezunlar derneğimize kayıt olduğunuz için teşekkür ederiz.</p>
        <p>Email adresinizi doğrulamak için aşağıdaki butona tıklayın:</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationUrl}" 
             style="background-color: #1976d2; color: white; padding: 12px 30px; 
                    text-decoration: none; border-radius: 5px; display: inline-block;">
            Email Adresimi Doğrula
          </a>
        </div>
        <p>Ya da aşağıdaki linki tarayıcınıza kopyalayabilirsiniz:</p>
        <p style="background-color: #f5f5f5; padding: 10px; word-break: break-all;">
          ${verificationUrl}
        </p>
        <p>Bu link 24 saat geçerlidir.</p>
        <hr style="margin: 30px 0;">
        <p style="color: #666; font-size: 12px;">
          Bu emaili siz talep etmediyseniz, lütfen dikkate almayın.
        </p>
      </div>
    `,
  };
  
  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('Email sending error:', error);
    throw new Error('Email gönderilemedi');
  }
};

module.exports = {
  sendVerificationEmail
}; 