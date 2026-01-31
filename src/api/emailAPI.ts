// Nodemailer sadece Node.js environment'da çalışır
// Browser'da simülasyon modu kullanacağız
let nodemailer: any = null;

// Sadece Node.js environment'da nodemailer'ı import et
if (typeof window === 'undefined') {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    nodemailer = require('nodemailer');
  } catch (_error) {
    console.warn('Nodemailer not available in browser environment');
  }
}

interface EmailRecipient {
  email: string;
  name: string;
}

interface SendEmailRequest {
  recipients: EmailRecipient[];
  subject: string;
  html: string;
  text?: string;
}

interface EmailResult {
  email: string;
  name: string;
  status: 'sent' | 'failed';
  error?: string;
  messageId?: string;
}

interface EmailResponse {
  success: boolean;
  results: EmailResult[];
  totalSent: number;
  totalFailed: number;
  error?: string;
}

class EmailAPI {
  private createTransporter() {
    // Browser environment'da nodemailer çalışmaz
    if (typeof window !== 'undefined') {
      console.log('🌐 Running in browser - using simulation mode');
      return null;
    }

    if (!nodemailer) {
      throw new Error('Nodemailer not available');
    }

    // Ana projenin .env dosyasından SMTP ayarlarını oku
    const config = {
      host: import.meta.env.VITE_SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(import.meta.env.VITE_SMTP_PORT || '587'),
      secure: import.meta.env.VITE_SMTP_PORT === '465', // true for 465, false for other ports
      auth: {
        user: import.meta.env.VITE_SMTP_USER || '',
        pass: import.meta.env.VITE_SMTP_PASS || '',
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
  }

  async testConnection(): Promise<boolean> {
    try {
      // Browser environment'da simülasyon
      if (typeof window !== 'undefined') {
        // SMTP bilgileri var mı kontrol et
        if (!import.meta.env.VITE_SMTP_USER || !import.meta.env.VITE_SMTP_PASS) {
          return false;
        }
        
        return true;
      }

      const transporter = this.createTransporter();
      if (!transporter) return false;
      
      await transporter.verify();
      return true;
    } catch (error: any) {
      console.error('❌ SMTP connection failed:', error.message);
      return false;
    }
  }

  async sendEmails(request: SendEmailRequest): Promise<EmailResponse> {
    try {
      // SMTP ayarlarını kontrol et
      if (!import.meta.env.VITE_SMTP_USER || !import.meta.env.VITE_SMTP_PASS) {
        throw new Error('SMTP bilgileri .env dosyasında tanımlanmamış. VITE_SMTP_USER ve VITE_SMTP_PASS gerekli.');
      }

      const results: EmailResult[] = [];
      let sentCount = 0;
      let failedCount = 0;

      // Browser environment'da backend API'ye istek gönder
      if (typeof window !== 'undefined') {
        try {
          // Backend API'ye istek gönder
          const backendUrl = import.meta.env.VITE_EMAIL_BACKEND_URL || 'http://localhost:3001';
          const response = await fetch(`${backendUrl}/api/send-email`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              recipients: request.recipients,
              subject: request.subject,
              html: request.html,
              text: request.text
            })
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Backend API request failed');
          }

          const data = await response.json();
          
          return {
            success: data.success,
            results: data.results || [],
            totalSent: data.totalSent || 0,
            totalFailed: data.totalFailed || 0,
            error: data.error
          };

        } catch (error: any) {
          console.error('❌ Backend API error:', error);
          
          // Backend'e bağlanılamadıysa kullanıcıya bilgi ver
          if (error.message.includes('fetch') || error.message.includes('Failed to fetch')) {
            throw new Error('Email backend sunucusuna bağlanılamadı. Lütfen email-server.js çalıştırın: node email-server.js');
          }
          
          throw error;
        }
      }

      // Node.js environment - gerçek email gönderimi
      const transporter = this.createTransporter();
      if (!transporter) {
        throw new Error('Transporter not available');
      }

      // Her alıcıya tek tek email gönder
      for (const recipient of request.recipients) {
        try {
          const mailOptions = {
            from: `"Bilgi Mezun Derneği" <${import.meta.env.VITE_SMTP_FROM || import.meta.env.VITE_SMTP_USER}>`,
            to: recipient.email,
            subject: request.subject,
            html: request.html,
            text: request.text
          };

          const info = await transporter.sendMail(mailOptions);
          
          results.push({
            email: recipient.email,
            name: recipient.name,
            status: 'sent',
            messageId: info.messageId
          });

          sentCount++;

          // Rate limiting - 1 saniye bekle
          await new Promise(resolve => setTimeout(resolve, 1000));

        } catch (error: any) {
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

      const response: EmailResponse = {
        success: sentCount > 0,
        results,
        totalSent: sentCount,
        totalFailed: failedCount,
        error: failedCount > 0 ? `${failedCount} email gönderilemedi` : undefined
      };

      return response;

    } catch (error: any) {
      console.error('❌ Email API error:', error);
      return {
        success: false,
        results: [],
        totalSent: 0,
        totalFailed: 0,
        error: error.message || 'Email gönderimi sırasında hata oluştu'
      };
    }
  }

  async sendTestEmail(to: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      if (!import.meta.env.VITE_SMTP_USER || !import.meta.env.VITE_SMTP_PASS) {
        throw new Error('SMTP bilgileri .env dosyasında tanımlanmamış.');
      }

      // Browser environment'da simülasyon
      if (typeof window !== 'undefined') {
        // Simülasyon delay
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const messageId = `sim-test-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        
        return {
          success: true,
          messageId: messageId
        };
      }

      const transporter = this.createTransporter();
      if (!transporter) {
        throw new Error('Transporter not available');
      }
      
      const mailOptions = {
        from: `"Bilgi Mezun Derneği Test" <${import.meta.env.VITE_SMTP_FROM || import.meta.env.VITE_SMTP_USER}>`,
        to: to,
        subject: '🧪 SMTP Test Email - Bilgi Mezun Derneği',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #007bff;">🎉 SMTP Test Başarılı!</h2>
            
            <p>Merhaba,</p>
            
            <p>Bu email Bilgi Mezun Derneği'nin SMTP server'ından başarıyla gönderildi!</p>
            
            <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>📊 Test Bilgileri:</h3>
              <ul>
                <li><strong>SMTP Server:</strong> ${import.meta.env.VITE_SMTP_HOST}</li>
                <li><strong>Port:</strong> ${import.meta.env.VITE_SMTP_PORT}</li>
                <li><strong>From:</strong> ${import.meta.env.VITE_SMTP_FROM || import.meta.env.VITE_SMTP_USER}</li>
                <li><strong>Test Zamanı:</strong> ${new Date().toLocaleString('tr-TR')}</li>
              </ul>
            </div>
            
            <p style="color: #28a745;">✅ Email sistemi tamamen çalışıyor!</p>
            <p>Artık admin panelinden etkinlik emaillerini gönderebilirsiniz.</p>
            
            <hr style="margin: 30px 0;">
            <p style="color: #666; font-size: 12px;">
              Bu test emaili Bilgi Mezun Derneği email sistemi tarafından gönderilmiştir.<br>
              <a href="mailto:${import.meta.env.VITE_SMTP_FROM || import.meta.env.VITE_SMTP_USER}">${import.meta.env.VITE_SMTP_FROM || import.meta.env.VITE_SMTP_USER}</a>
            </p>
          </div>
        `,
        text: `
SMTP Test Başarılı!

Bu email Bilgi Mezun Derneği'nin SMTP server'ından başarıyla gönderildi!

Test Bilgileri:
- SMTP Server: ${import.meta.env.VITE_SMTP_HOST}
- Port: ${import.meta.env.VITE_SMTP_PORT}
- From: ${import.meta.env.VITE_SMTP_FROM || import.meta.env.VITE_SMTP_USER}
- Test Zamanı: ${new Date().toLocaleString('tr-TR')}

✅ Email sistemi tamamen çalışıyor!
Artık admin panelinden etkinlik emaillerini gönderebilirsiniz.
        `
      };

      const info = await transporter.sendMail(mailOptions);
      
      return {
        success: true,
        messageId: info.messageId
      };

    } catch (error: any) {
      console.error('❌ Test email failed:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export const emailAPI = new EmailAPI();
