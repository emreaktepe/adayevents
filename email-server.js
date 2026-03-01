/**
 * Email Gönderme Backend Server (Resend API)
 *
 * Bu server tarayıcıdan gelen email isteklerini alır ve Resend API ile mail gönderir
 *
 * Kullanım: node email-server.js
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Resend } from 'resend';

// .env dosyasını yükle
dotenv.config();

const app = express();
const PORT = process.env.EMAIL_SERVER_PORT || 3001;

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'noreply@notify.bilgimezun.com.tr';

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Email server is running',
    provider: 'resend',
    timestamp: new Date().toISOString()
  });
});

// Resend API connection test endpoint
app.get('/api/test-connection', async (req, res) => {
  try {
    console.log('🔌 Testing Resend API connection...');

    if (!process.env.RESEND_API_KEY) {
      throw new Error('RESEND_API_KEY is not configured');
    }

    // Resend API'yi test et - domains listesini çek
    await resend.domains.list();

    console.log('✅ Resend API connection successful');
    res.json({
      success: true,
      message: 'Resend API connection successful'
    });
  } catch (error) {
    console.error('❌ Resend API connection failed:', error.message);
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

    if (!process.env.RESEND_API_KEY) {
      return res.status(500).json({
        success: false,
        error: 'RESEND_API_KEY not configured in .env file'
      });
    }

    const results = [];
    let sentCount = 0;
    let failedCount = 0;

    // Her alıcıya tek tek email gönder
    for (const recipient of recipients) {
      try {
        console.log(`📧 Sending email to: ${recipient.email}`);

        const { data, error } = await resend.emails.send({
          from: `Bilgi Mezun Derneği <${FROM_EMAIL}>`,
          to: [recipient.email],
          subject: subject,
          html: html || text,
          text: text || undefined
        });

        if (error) {
          throw new Error(error.message);
        }

        results.push({
          email: recipient.email,
          name: recipient.name,
          status: 'sent',
          messageId: data?.id
        });

        sentCount++;
        console.log(`✅ Email sent to: ${recipient.email} (${data?.id})`);

        // Rate limiting - 100ms bekle (Resend rate limit'e uyum)
        await new Promise(resolve => setTimeout(resolve, 100));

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

    const { data, error } = await resend.emails.send({
      from: `Bilgi Mezun Derneği Test <${FROM_EMAIL}>`,
      to: [to],
      subject: '🧪 Resend API Test Email - Bilgi Mezun Derneği',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #007bff;">🎉 Backend Server Test Başarılı!</h2>
          <p>Bu email Resend API üzerinden başarıyla gönderildi!</p>
          <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h3>📊 Test Bilgileri:</h3>
            <ul>
              <li><strong>Server:</strong> Email Backend API</li>
              <li><strong>Port:</strong> ${PORT}</li>
              <li><strong>Provider:</strong> Resend</li>
              <li><strong>From:</strong> ${FROM_EMAIL}</li>
              <li><strong>Test Zamanı:</strong> ${new Date().toLocaleString('tr-TR')}</li>
            </ul>
          </div>
          <p style="color: #28a745;">✅ Resend API email sistemi çalışıyor!</p>
        </div>
      `,
      text: `
Backend Server Test Başarılı!

Bu email Resend API üzerinden başarıyla gönderildi!

Test Bilgileri:
- Server: Email Backend API
- Port: ${PORT}
- Provider: Resend
- From: ${FROM_EMAIL}
- Test Zamanı: ${new Date().toLocaleString('tr-TR')}

✅ Resend API email sistemi çalışıyor!
      `
    });

    if (error) {
      throw new Error(error.message);
    }

    console.log(`✅ Test email sent successfully: ${data?.id}`);

    res.json({
      success: true,
      messageId: data?.id,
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
  console.log('\n📧 Resend Configuration:');
  console.log(`   API Key: ${process.env.RESEND_API_KEY ? '***' + process.env.RESEND_API_KEY.slice(-6) : 'NOT SET'}`);
  console.log(`   From: ${FROM_EMAIL}`);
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
