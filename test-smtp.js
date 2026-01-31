/**
 * Basit SMTP Test Scripti
 * 
 * Bu script .env dosyasındaki SMTP bilgilerini kullanarak test emaili gönderir
 * 
 * Kullanım: node test-smtp.js <alici-email>
 * Örnek: node test-smtp.js test@example.com
 */

import dotenv from 'dotenv';
import nodemailer from 'nodemailer';

// .env dosyasını yükle
dotenv.config();

// Komut satırı argümanlarını al
const recipientEmail = process.argv[2];

if (!recipientEmail) {
  console.error('❌ Hata: Alıcı email adresi belirtmelisiniz!');
  console.log('\n📖 Kullanım: node test-smtp.js <alici-email>');
  console.log('📖 Örnek: node test-smtp.js test@example.com\n');
  process.exit(1);
}

// Email regex ile basit validasyon
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(recipientEmail)) {
  console.error('❌ Hata: Geçersiz email adresi formatı!');
  process.exit(1);
}

// SMTP ayarlarını kontrol et
console.log('\n📧 SMTP Test Scripti Başlatılıyor...\n');
console.log('=' .repeat(60));
console.log('📋 SMTP Konfigürasyonu:');
console.log('=' .repeat(60));

const smtpConfig = {
  host: process.env.VITE_SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.VITE_SMTP_PORT || '587'),
  secure: process.env.VITE_SMTP_PORT === '465', // true for 465, false for other ports
  auth: {
    user: process.env.VITE_SMTP_USER || '',
    pass: process.env.VITE_SMTP_PASS || '',
  },
  tls: {
    rejectUnauthorized: false
  }
};

console.log(`🌐 Host:     ${smtpConfig.host}`);
console.log(`🔌 Port:     ${smtpConfig.port}`);
console.log(`🔒 Secure:   ${smtpConfig.secure ? 'Evet (SSL)' : 'Hayır (TLS)'}`);
console.log(`👤 User:     ${smtpConfig.auth.user}`);
console.log(`🔑 Password: ${smtpConfig.auth.pass ? '***' + smtpConfig.auth.pass.slice(-3) : 'MISSING'}`);
console.log(`📬 From:     ${process.env.VITE_SMTP_FROM || smtpConfig.auth.user}`);
console.log(`📨 To:       ${recipientEmail}`);
console.log('=' .repeat(60));

// SMTP bilgileri eksik mi kontrol et
if (!smtpConfig.auth.user || !smtpConfig.auth.pass) {
  console.error('\n❌ HATA: SMTP kullanıcı adı veya şifre eksik!');
  console.log('\n📝 .env dosyasında aşağıdaki değişkenleri tanımlamanız gerekiyor:');
  console.log('   VITE_SMTP_USER=your-email@gmail.com');
  console.log('   VITE_SMTP_PASS=your-app-password');
  console.log('\n💡 Gmail için App Password oluşturma:');
  console.log('   1. Google hesabınıza giriş yapın');
  console.log('   2. https://myaccount.google.com/apppasswords adresine gidin');
  console.log('   3. "App passwords" seçeneğini bulun');
  console.log('   4. Yeni bir app password oluşturun');
  console.log('   5. Oluşturulan şifreyi .env dosyasına ekleyin\n');
  process.exit(1);
}

// Nodemailer transporter oluştur
console.log('\n🔧 SMTP Transporter oluşturuluyor...');
const transporter = nodemailer.createTransport(smtpConfig);

// Test fonksiyonu
async function testSMTP() {
  try {
    // 1. Bağlantı testi
    console.log('\n🔌 SMTP sunucuya bağlanılıyor...');
    await transporter.verify();
    console.log('✅ SMTP bağlantısı başarılı!\n');

    // 2. Test emaili hazırla
    const testDate = new Date().toLocaleString('tr-TR', {
      dateStyle: 'full',
      timeStyle: 'long'
    });

    const mailOptions = {
      from: `"Bilgi Mezun Derneği - Test" <${process.env.VITE_SMTP_FROM || smtpConfig.auth.user}>`,
      to: recipientEmail,
      subject: '🧪 SMTP Test - Bilgi Mezun Derneği',
      html: `
        <!DOCTYPE html>
        <html lang="tr">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>SMTP Test</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f5f5f5;">
          <div style="max-width: 600px; margin: 40px auto; background-color: white; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 40px 20px; text-align: center;">
              <h1 style="color: white; margin: 0; font-size: 28px; font-weight: 600;">
                🎉 SMTP Test Başarılı!
              </h1>
              <p style="color: rgba(255,255,255,0.9); margin: 10px 0 0 0; font-size: 16px;">
                Bilgi Mezun Derneği Email Sistemi
              </p>
            </div>
            
            <!-- Content -->
            <div style="padding: 40px 30px;">
              <div style="background: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px; margin-bottom: 30px; border-radius: 4px;">
                <p style="margin: 0; color: #166534; font-size: 16px; font-weight: 500;">
                  ✅ Email sisteminiz tamamen çalışıyor!
                </p>
              </div>

              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                Bu test emaili, Bilgi Mezun Derneği'nin SMTP server'ından başarıyla gönderildi.
                Artık admin panelinden etkinlik katılımcılarına toplu mail gönderebilirsiniz.
              </p>
              
              <!-- Test Info Box -->
              <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 25px; margin: 30px 0;">
                <h3 style="color: #111827; margin: 0 0 20px 0; font-size: 18px; font-weight: 600;">
                  📊 Test Bilgileri
                </h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <tr>
                    <td style="padding: 10px 0; color: #6b7280; font-weight: 500; width: 140px;">
                      🌐 SMTP Server:
                    </td>
                    <td style="padding: 10px 0; color: #111827; font-weight: 500;">
                      ${smtpConfig.host}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #6b7280; font-weight: 500;">
                      🔌 Port:
                    </td>
                    <td style="padding: 10px 0; color: #111827; font-weight: 500;">
                      ${smtpConfig.port} ${smtpConfig.secure ? '(SSL)' : '(TLS)'}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #6b7280; font-weight: 500;">
                      📬 Gönderen:
                    </td>
                    <td style="padding: 10px 0; color: #111827; font-weight: 500;">
                      ${process.env.VITE_SMTP_FROM || smtpConfig.auth.user}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #6b7280; font-weight: 500;">
                      📨 Alıcı:
                    </td>
                    <td style="padding: 10px 0; color: #111827; font-weight: 500;">
                      ${recipientEmail}
                    </td>
                  </tr>
                  <tr>
                    <td style="padding: 10px 0; color: #6b7280; font-weight: 500;">
                      ⏰ Test Zamanı:
                    </td>
                    <td style="padding: 10px 0; color: #111827; font-weight: 500;">
                      ${testDate}
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Next Steps -->
              <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <h4 style="color: #1e40af; margin: 0 0 15px 0; font-size: 16px; font-weight: 600;">
                  📝 Sonraki Adımlar
                </h4>
                <ul style="margin: 0; padding-left: 20px; color: #1e40af;">
                  <li style="margin: 8px 0;">Admin paneline giriş yapın</li>
                  <li style="margin: 8px 0;">Etkinlik yönetimi sayfasına gidin</li>
                  <li style="margin: 8px 0;">Bir etkinlik seçin</li>
                  <li style="margin: 8px 0;">"Email Gönder" butonuna tıklayın</li>
                  <li style="margin: 8px 0;">Katılımcılara toplu mail gönderin</li>
                </ul>
              </div>

              <!-- Warning Box -->
              <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 30px 0; border-radius: 4px;">
                <p style="margin: 0; color: #92400e; font-size: 14px;">
                  <strong>⚠️ Önemli:</strong> Gmail kullanıyorsanız, "Less secure app access" ayarını açmanız 
                  veya App Password kullanmanız gerekebilir.
                </p>
              </div>

            </div>
            
            <!-- Footer -->
            <div style="background: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 14px;">
                Bu test emaili Bilgi Mezun Derneği email sistemi tarafından gönderilmiştir.
              </p>
              <p style="margin: 0; color: #6b7280; font-size: 14px;">
                📧 <a href="mailto:${process.env.VITE_SMTP_FROM || smtpConfig.auth.user}" 
                     style="color: #3b82f6; text-decoration: none;">
                  ${process.env.VITE_SMTP_FROM || smtpConfig.auth.user}
                </a>
                | 🌐 <a href="https://bilgimezun.com" 
                       style="color: #3b82f6; text-decoration: none;">
                  bilgimezun.com
                </a>
              </p>
            </div>
            
          </div>
        </body>
        </html>
      `,
      text: `
SMTP TEST BAŞARILI! ✅

Bu test emaili Bilgi Mezun Derneği'nin SMTP server'ından başarıyla gönderildi.

📊 Test Bilgileri:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🌐 SMTP Server:  ${smtpConfig.host}
🔌 Port:         ${smtpConfig.port} ${smtpConfig.secure ? '(SSL)' : '(TLS)'}
📬 Gönderen:     ${process.env.VITE_SMTP_FROM || smtpConfig.auth.user}
📨 Alıcı:        ${recipientEmail}
⏰ Test Zamanı:  ${testDate}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

✅ Email sisteminiz tamamen çalışıyor!

Artık admin panelinden etkinlik katılımcılarına toplu mail gönderebilirsiniz.

📝 Sonraki Adımlar:
  • Admin paneline giriş yapın
  • Etkinlik yönetimi sayfasına gidin
  • Bir etkinlik seçin
  • "Email Gönder" butonuna tıklayın
  • Katılımcılara toplu mail gönderin

⚠️ Önemli: Gmail kullanıyorsanız, "Less secure app access" ayarını 
açmanız veya App Password kullanmanız gerekebilir.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Bu test emaili Bilgi Mezun Derneği email sistemi tarafından 
gönderilmiştir.

📧 ${process.env.VITE_SMTP_FROM || smtpConfig.auth.user}
🌐 https://bilgimezun.com
      `
    };

    // 3. Email gönder
    console.log('📧 Test emaili gönderiliyor...');
    console.log('   Alıcı:', recipientEmail);
    console.log('   Konu:', mailOptions.subject);
    
    const info = await transporter.sendMail(mailOptions);
    
    console.log('\n' + '=' .repeat(60));
    console.log('✅ TEST BAŞARILI!');
    console.log('=' .repeat(60));
    console.log(`📨 Message ID: ${info.messageId}`);
    console.log(`📬 Alıcı: ${recipientEmail}`);
    console.log(`⏰ Gönderim Zamanı: ${testDate}`);
    
    if (info.response) {
      console.log(`📡 Sunucu Yanıtı: ${info.response}`);
    }
    
    console.log('=' .repeat(60));
    console.log('\n✨ Email kutunuzu kontrol edin!');
    console.log('📮 Spam klasörünü de kontrol etmeyi unutmayın.\n');

  } catch (error) {
    console.error('\n' + '=' .repeat(60));
    console.error('❌ SMTP TEST BAŞARISIZ!');
    console.error('=' .repeat(60));
    console.error('Hata:', error.message);
    console.error('=' .repeat(60));
    
    // Yaygın hataları yakala ve çözüm öner
    if (error.code === 'EAUTH') {
      console.error('\n🔐 AUTHENTICATION HATASI (EAUTH)');
      console.error('\n💡 Olası Çözümler:');
      console.error('   1. SMTP kullanıcı adı ve şifresini kontrol edin');
      console.error('   2. Gmail kullanıyorsanız App Password oluşturun:');
      console.error('      → https://myaccount.google.com/apppasswords');
      console.error('   3. "Less secure app access" ayarını açın (önerilmez)');
      console.error('   4. 2FA (İki Faktörlü Doğrulama) kullanıyorsanız App Password zorunludur');
    } else if (error.code === 'ECONNECTION' || error.code === 'ETIMEDOUT') {
      console.error('\n🌐 BAĞLANTI HATASI');
      console.error('\n💡 Olası Çözümler:');
      console.error('   1. İnternet bağlantınızı kontrol edin');
      console.error('   2. SMTP host ve port bilgilerini kontrol edin');
      console.error('   3. Firewall ayarlarını kontrol edin');
      console.error('   4. VPN kullanıyorsanız kapatmayı deneyin');
    } else if (error.code === 'ESOCKET') {
      console.error('\n🔌 SOCKET HATASI');
      console.error('\n💡 Olası Çözümler:');
      console.error('   1. SSL/TLS port numarasını kontrol edin');
      console.error('   2. Port 587 için secure: false olmalı');
      console.error('   3. Port 465 için secure: true olmalı');
    }
    
    console.error('\n📝 Detaylı Hata Bilgisi:');
    console.error(error);
    console.error('\n');
    process.exit(1);
  }
}

// Test'i çalıştır
testSMTP();

