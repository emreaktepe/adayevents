const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM,
      to,
      subject,
      html
    });
    return info;
  } catch (error) {
    console.error('Email sending failed:', error);
    throw new Error('Failed to send email');
  }
};

const emailTemplates = {
  welcome: (name) => ({
    subject: 'Welcome to Alumni Network',
    html: `
      <h1>Welcome ${name}!</h1>
      <p>Thank you for joining our alumni network. We're excited to have you on board.</p>
      <p>You can now access all the features of our platform.</p>
    `
  }),
  resetPassword: (resetLink) => ({
    subject: 'Password Reset Request',
    html: `
      <h1>Password Reset</h1>
      <p>You requested a password reset. Click the link below to reset your password:</p>
      <a href="${resetLink}">Reset Password</a>
      <p>If you didn't request this, please ignore this email.</p>
    `
  }),
  verifyEmail: (verificationLink) => ({
    subject: 'Verify Your Email',
    html: `
      <h1>Email Verification</h1>
      <p>Please verify your email address by clicking the link below:</p>
      <a href="${verificationLink}">Verify Email</a>
    `
  })
};

module.exports = {
  sendEmail,
  emailTemplates
}; 