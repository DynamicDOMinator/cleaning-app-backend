const nodemailer = require('nodemailer');
const logger = require('./logger');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    if (!process.env.SMTP_HOST) {
      logger.warn('Email not configured, skipping send');
      return;
    }
    const transport = getTransporter();
    const result = await transport.sendMail({
      from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
      to,
      subject,
      html,
      text,
    });
    logger.info(`Email sent to ${to}: ${result.messageId}`);
    return result;
  } catch (error) {
    logger.error('Email send error:', error.message);
    throw error;
  }
};

const sendOTPEmail = async (email, otp, type = 'verify') => {
  const subjects = {
    verify: 'Email Verification — United Cleaning',
    reset: 'Password Reset — United Cleaning',
    login: 'Login OTP — United Cleaning',
  };

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f7f9fc; padding: 30px; border-radius: 12px;">
      <div style="text-align: center; margin-bottom: 30px;">
        <h1 style="color: #1677FF; margin: 0;">شركة المتحدة لخدمات النظافة</h1>
        <p style="color: #666; margin-top: 5px;">United Cleaning Services</p>
      </div>
      <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.05);">
        <h2 style="color: #121212; margin-top: 0;">Your Verification Code</h2>
        <p style="color: #666;">Use the following OTP to complete your action. It expires in 10 minutes.</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 40px; font-weight: bold; color: #1677FF; letter-spacing: 8px; background: #f0f7ff; padding: 15px 30px; border-radius: 8px; display: inline-block;">${otp}</span>
        </div>
        <p style="color: #999; font-size: 13px;">If you didn't request this, please ignore this email.</p>
      </div>
    </div>
  `;

  return sendEmail({ to: email, subject: subjects[type] || subjects.verify, html });
};

const sendWelcomeEmail = async (email, name) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #f7f9fc; padding: 30px; border-radius: 12px;">
      <h1 style="color: #1677FF; text-align: center;">Welcome to United Cleaning! 🎉</h1>
      <p style="color: #333;">Dear ${name},</p>
      <p style="color: #555;">Your account has been created successfully. We're excited to have you on board!</p>
      <p style="color: #555;">Book your first cleaning service and enjoy a clean, fresh home.</p>
      <div style="text-align: center; margin: 30px 0;">
        <a href="${process.env.CLIENT_URL}" style="background: #1677FF; color: white; padding: 14px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">Get Started</a>
      </div>
    </div>
  `;
  return sendEmail({ to: email, subject: 'Welcome to United Cleaning! 🧹', html });
};

module.exports = { sendEmail, sendOTPEmail, sendWelcomeEmail };
