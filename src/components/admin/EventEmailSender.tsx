import React, { useState, useEffect } from 'react';
import { 
  Mail, 
  Send, 
  Users, 
  Check, 
  X, 
  AlertCircle, 
  Loader, 
  Eye,
  Edit3,
  UserCheck,
  UserX
} from 'lucide-react';
import { emailService, EmailRecipient } from '../../services/emailService';
import { emailAPI } from '../../api/emailAPI';
import Button from '../ui/Button';
import Badge from '../ui/Badge';

interface EventEmailSenderProps {
  event: any;
  onClose: () => void;
}

const EventEmailSender: React.FC<EventEmailSenderProps> = ({ event, onClose }) => {
  const [recipients, setRecipients] = useState<EmailRecipient[]>([]);
  const [selectedRecipients, setSelectedRecipients] = useState<string[]>([]);
  const [emailType, setEmailType] = useState<'event_notification' | 'event_reminder' | 'custom'>('event_notification');
  const [customSubject, setCustomSubject] = useState('');
  const [customContent, setCustomContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetchingRecipients, setFetchingRecipients] = useState(true);
  const [sendingResults, setSendingResults] = useState<any>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [includeAllAlumni, setIncludeAllAlumni] = useState(false);

  useEffect(() => {
    fetchRecipients();
  }, [event.id, includeAllAlumni]);

  const fetchRecipients = async () => {
    try {
      setFetchingRecipients(true);
      
      let recipientList: EmailRecipient[] = [];
      
      if (includeAllAlumni) {
        // Get all approved alumni
        const allAlumni = await emailService.getAllAlumni();
        recipientList = [...recipientList, ...allAlumni];
      }
      
      // Get event registrations
      const eventRecipients = await emailService.getEventRecipients(event.id);
      
      // Merge and deduplicate by email
      const allRecipients = [...recipientList, ...eventRecipients];
      const uniqueRecipients = allRecipients.reduce((acc: EmailRecipient[], current) => {
        const existingIndex = acc.findIndex(r => r.email === current.email);
        if (existingIndex === -1) {
          acc.push(current);
        }
        return acc;
      }, []);
      
      setRecipients(uniqueRecipients);
      
      // Auto-select event registrations
      if (!includeAllAlumni) {
        setSelectedRecipients(eventRecipients.map(r => r.id));
      }
      
    } catch (error: any) {
      console.error('Error fetching recipients:', error);
      alert('Alıcı listesi yüklenirken hata oluştu: ' + error.message);
    } finally {
      setFetchingRecipients(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedRecipients.length === recipients.length) {
      setSelectedRecipients([]);
    } else {
      setSelectedRecipients(recipients.map(r => r.id));
    }
  };

  const handleRecipientToggle = (recipientId: string) => {
    setSelectedRecipients(prev => 
      prev.includes(recipientId) 
        ? prev.filter(id => id !== recipientId)
        : [...prev, recipientId]
    );
  };

  const handleSendEmails = async () => {
    if (selectedRecipients.length === 0) {
      alert('Lütfen en az bir alıcı seçin.');
      return;
    }

    if (emailType === 'custom' && (!customSubject.trim() || !customContent.trim())) {
      alert('Özel mesaj için konu ve içerik gereklidir.');
      return;
    }

    try {
      setLoading(true);
      setSendingResults(null);

      // Seçilen alıcıları doğrudan email/name ile hazırla
      const selectedRecipientData = recipients
        .filter(r => selectedRecipients.includes(r.id))
        .map(r => ({ email: r.email, name: r.name }));

      // Konu belirle
      let subject = customSubject;
      if (emailType === 'event_notification') {
        subject = `🎉 Yeni Etkinlik: ${event.title}`;
      } else if (emailType === 'event_reminder') {
        subject = `⏰ Hatırlatma: ${event.title}`;
      } else if (!subject) {
        subject = `📅 ${event.title} Hakkında`;
      }

      // HTML içerik — özel mesajda kullanıcı içeriği, diğerlerinde etkinlik detaylı şablon
      const html = emailType === 'custom'
        ? customContent
        : emailService.generateEventEmailHtml(event, emailType, subject);
      const text = emailType === 'custom'
        ? undefined
        : emailService.generateEventEmailText(event, emailType);

      const result = await emailAPI.sendEmails({
        recipients: selectedRecipientData,
        subject,
        html,
        text,
      });
      setSendingResults(result);

      if (result.success) {
        alert(`Email gönderimi tamamlandı! ${result.totalSent} başarılı, ${result.totalFailed} başarısız.`);
      } else {
        alert('Email gönderimi başarısız: ' + result.error);
      }

    } catch (error: any) {
      console.error('Error sending emails:', error);
      alert('Email gönderimi sırasında hata oluştu: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const getEmailTemplates = () => {
    return emailService.generateEmailTemplates();
  };

  const selectedCount = selectedRecipients.length;
  const templates = getEmailTemplates();

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-xl font-semibold flex items-center gap-2">
              <Mail className="w-5 h-5 text-blue-600" />
              Email Gönder: {event.title}
            </h2>
            <p className="text-gray-600 text-sm mt-1">
              Etkinlik katılımcılarına email gönderin
            </p>
          </div>
          <Button variant="outline" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex h-[calc(90vh-120px)]">
          {/* Left Panel - Recipients */}
          <div className="w-1/2 border-r overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Alıcılar ({recipients.length})
                </h3>
                <div className="flex gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={includeAllAlumni}
                      onChange={(e) => setIncludeAllAlumni(e.target.checked)}
                      className="rounded"
                    />
                    Tüm Mezunlar
                  </label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleSelectAll}
                    disabled={fetchingRecipients}
                  >
                    {selectedRecipients.length === recipients.length ? 'Hiçbirini Seçme' : 'Tümünü Seç'}
                  </Button>
                </div>
              </div>

              {fetchingRecipients ? (
                <div className="flex items-center justify-center py-8">
                  <Loader className="w-6 h-6 animate-spin text-blue-600" />
                  <span className="ml-2">Alıcılar yükleniyor...</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {recipients.map((recipient) => (
                    <div
                      key={recipient.id}
                      className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${
                        selectedRecipients.includes(recipient.id)
                          ? 'bg-blue-50 border-blue-200'
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                      onClick={() => handleRecipientToggle(recipient.id)}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedRecipients.includes(recipient.id)}
                          onChange={() => handleRecipientToggle(recipient.id)}
                          className="rounded"
                        />
                        <div>
                          <p className="font-medium text-sm">{recipient.name}</p>
                          <p className="text-xs text-gray-600">{recipient.email}</p>
                        </div>
                      </div>
                      <Badge 
                        variant={
                          recipient.type === 'alumni' ? 'success' : 
                          recipient.type === 'guest' ? 'warning' : 'secondary'
                        }
                        className="text-xs"
                      >
                        {recipient.type === 'alumni' ? '👨‍🎓 Mezun' : 
                         recipient.type === 'guest' ? '👤 Misafir' : '👤 Kullanıcı'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel - Email Content */}
          <div className="w-1/2 overflow-y-auto">
            <div className="p-6">
              <h3 className="font-semibold mb-4">Email İçeriği</h3>

              {/* Email Type Selection */}
              <div className="mb-4">
                <label className="block text-sm font-medium mb-2">Email Tipi</label>
                <select
                  value={emailType}
                  onChange={(e) => setEmailType(e.target.value as any)}
                  className="w-full p-2 border rounded-lg"
                >
                  <option value="event_notification">🎉 Etkinlik Duyurusu</option>
                  <option value="event_reminder">⏰ Etkinlik Hatırlatması</option>
                  <option value="custom">✏️ Özel Mesaj</option>
                </select>
              </div>

              {/* Custom Email Fields */}
              {emailType === 'custom' && (
                <div className="space-y-4 mb-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Konu</label>
                    <input
                      type="text"
                      value={customSubject}
                      onChange={(e) => setCustomSubject(e.target.value)}
                      placeholder="Email konusu..."
                      className="w-full p-2 border rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">İçerik (HTML)</label>
                    <textarea
                      value={customContent}
                      onChange={(e) => setCustomContent(e.target.value)}
                      placeholder="Email içeriği... {{name}} kullanarak kişiselleştirebilirsiniz."
                      rows={8}
                      className="w-full p-2 border rounded-lg font-mono text-sm"
                    />
                  </div>
                </div>
              )}

              {/* Template Preview */}
              {emailType !== 'custom' && (
                <div className="mb-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Şablon Önizlemesi</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      <strong>Konu:</strong> {templates[emailType].subject}
                    </p>
                    <p className="text-xs text-gray-500">
                      Email içeriği otomatik olarak etkinlik bilgileriyle doldurulacaktır.
                    </p>
                  </div>
                </div>
              )}

              {/* Send Button */}
              <div className="space-y-4">
                <Button
                  onClick={handleSendEmails}
                  disabled={loading || selectedCount === 0}
                  className="w-full"
                >
                  {loading ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin mr-2" />
                      Gönderiliyor...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      {selectedCount} Kişiye Email Gönder
                    </>
                  )}
                </Button>

                {/* Sending Results */}
                {sendingResults && (
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2 flex items-center gap-2">
                      {sendingResults.success ? (
                        <Check className="w-4 h-4 text-green-600" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-red-600" />
                      )}
                      Gönderim Sonuçları
                    </h4>
                    <div className="text-sm space-y-1">
                      <p>✅ Başarılı: {sendingResults.totalSent}</p>
                      <p>❌ Başarısız: {sendingResults.totalFailed}</p>
                      {sendingResults.error && (
                        <p className="text-red-600">Hata: {sendingResults.error}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventEmailSender;

