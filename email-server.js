/**
 * Basit Email Gönderme Backend Server
 * 
 * Bu server tarayıcıdan gelen email isteklerini alır ve SMTP ile gerçek mail gönderir
 * 
 * Kullanım: node email-server.js
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

// .env dosyasını yükle
dotenv.config();

const app = express();
const PORT = process.env.EMAIL_SERVER_PORT || 3001;

// Middleware
app.use(cors()); // Tüm origin'lere izin ver
app.use(express.json()); // JSON parse et

// SMTP Transporter oluştur
const createTransporter = () => {
  const config = {
    host: process.env.VITE_SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.VITE_SMTP_PORT || '587'),
    secure: process.env.VITE_SMTP_PORT === '465',
    auth: {
      user: process.env.VITE_SMTP_USER || '',
      pass: process.env.VITE_SMTP_PASS || '',
    },
    tls: {
      rejectUnauthorized: false
    }
  };

  console.log('📧 SMTP Config:', {
    host: config.host,
    port: config.port,
    secure: config.secure,
    user: config.auth.user,
    pass: config.auth.pass ? '***' : 'MISSING'
  });

  return nodemailer.createTransport(config);
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Email server is running',
    timestamp: new Date().toISOString()
  });
});

// SMTP connection test endpoint
app.get('/api/test-connection', async (req, res) => {
  try {
    console.log('🔌 Testing SMTP connection...');
    
    const transporter = createTransporter();
    await transporter.verify();
    
    console.log('✅ SMTP connection successful');
    res.json({ 
      success: true, 
      message: 'SMTP connection successful' 
    });
  } catch (error) {
    console.error('❌ SMTP connection failed:', error.message);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Email gönderme endpoint
app.post('/api/send-email', async (req, res) => {
  try {
    const { recipients, subject, html, text } = req.body;

    console.log('📧 Email sending request received:', {
      recipientCount: recipients?.length || 0,
      subject: subject
    });

    // Validation
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Recipients array is required and must not be empty'
      });
    }

    if (!subject || !subject.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Subject is required'
      });
    }

    if (!html && !text) {
      return res.status(400).json({
        success: false,
        error: 'Either html or text content is required'
      });
    }

    // SMTP ayarları kontrolü
    if (!process.env.VITE_SMTP_USER || !process.env.VITE_SMTP_PASS) {
      return res.status(500).json({
        success: false,
        error: 'SMTP credentials not configured in .env file'
      });
    }

    const transporter = createTransporter();
    const results = [];
    let sentCount = 0;
    let failedCount = 0;

    // Her alıcıya tek tek email gönder
    for (const recipient of recipients) {
      try {
        console.log(`📧 Sending email to: ${recipient.email}`);

        const mailOptions = {
          from: `"Bilgi Mezun Derneği" <${process.env.VITE_SMTP_FROM || process.env.VITE_SMTP_USER}>`,
          to: recipient.email,
          subject: subject,
          html: html || text,
          text: text || ''
        };

        const info = await transporter.sendMail(mailOptions);
        
        results.push({
          email: recipient.email,
          name: recipient.name,
          status: 'sent',
          messageId: info.messageId
        });

        sentCount++;
        console.log(`✅ Email sent to: ${recipient.email} (${info.messageId})`);

        // Rate limiting - 1 saniye bekle
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (error) {
        console.error(`❌ Failed to send email to ${recipient.email}:`, error.message);
        
        results.push({
          email: recipient.email,
          name: recipient.name,
          status: 'failed',
          error: error.message
        });
        failedCount++;
      }
    }

    console.log(`📊 Email sending completed: ${sentCount} sent, ${failedCount} failed`);

    res.json({
      success: sentCount > 0,
      results: results,
      totalSent: sentCount,
      totalFailed: failedCount,
      error: failedCount > 0 ? `${failedCount} email(s) failed to send` : undefined
    });

  } catch (error) {
    console.error('❌ Email API error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
});

// Test email endpoint
app.post('/api/send-test-email', async (req, res) => {
  try {
    const { to } = req.body;

    if (!to || !to.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Recipient email address is required'
      });
    }

    console.log(`🧪 Sending test email to: ${to}`);

    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Bilgi Mezun Derneği Test" <${process.env.VITE_SMTP_FROM || process.env.VITE_SMTP_USER}>`,
      to: to,
      subject: '🧪 SMTP Test Email - Bilgi Mezun Derneği',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #007bff;">🎉 Backend Server Test Başarılı!</h2>
          <p>Bu email backend server (email-server.js) üzerinden başarıyla gönderildi!</p>
          <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3>📊 Test Bilgileri:</h3>
            <ul>
              <li><strong>Server:</strong> Email Backend API</li>
              <li><strong>Port:</strong> ${PORT}</li>
              <li><strong>SMTP Host:</strong> ${process.env.VITE_SMTP_HOST}</li>
              <li><strong>SMTP Port:</strong> ${process.env.VITE_SMTP_PORT}</li>
              <li><strong>Test Zamanı:</strong> ${new Date().toLocaleString('tr-TR')}</li>
            </ul>
          </div>
          <p style="color: #28a745;">✅ Backend email sistemi çalışıyor!</p>
        </div>
      `,
      text: `
Backend Server Test Başarılı!

Bu email backend server üzerinden başarıyla gönderildi!

Test Bilgileri:
- Server: Email Backend API
- Port: ${PORT}
- SMTP Host: ${process.env.VITE_SMTP_HOST}
- SMTP Port: ${process.env.VITE_SMTP_PORT}
- Test Zamanı: ${new Date().toLocaleString('tr-TR')}

✅ Backend email sistemi çalışıyor!
      `
    };

    const info = await transporter.sendMail(mailOptions);
    
    console.log(`✅ Test email sent successfully: ${info.messageId}`);
    
    res.json({
      success: true,
      messageId: info.messageId,
      message: 'Test email sent successfully'
    });

  } catch (error) {
    console.error('❌ Test email failed:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

// Start server
app.listen(PORT, () => {
  console.log('\n' + '='.repeat(60));
  console.log('🚀 Email Backend Server Started!');
  console.log('='.repeat(60));
  console.log(`📡 Server running on: http://localhost:${PORT}`);
  console.log(`🏥 Health check: http://localhost:${PORT}/health`);
  console.log(`🧪 Test connection: http://localhost:${PORT}/api/test-connection`);
  console.log(`📧 Send email: POST http://localhost:${PORT}/api/send-email`);
  console.log('='.repeat(60));
  console.log('\n📧 SMTP Configuration:');
  console.log(`   Host: ${process.env.VITE_SMTP_HOST || 'NOT SET'}`);
  console.log(`   Port: ${process.env.VITE_SMTP_PORT || 'NOT SET'}`);
  console.log(`   User: ${process.env.VITE_SMTP_USER || 'NOT SET'}`);
  console.log(`   Pass: ${process.env.VITE_SMTP_PASS ? '***' : 'NOT SET'}`);
  console.log('='.repeat(60) + '\n');
  console.log('✅ Ready to send emails!\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('\n👋 Email server shutting down...');
  process.exit(0);
});

