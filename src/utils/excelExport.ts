import * as XLSX from 'xlsx';
import { getDerbisDeadlineInfo, getDerbisStatusLabel } from './derbis';

export interface ExcelExportOptions {
  filename?: string;
  sheetName?: string;
  headers?: string[];
}

export class ExcelExportService {
  static exportToExcel(data: any[], options: ExcelExportOptions = {}) {
    const {
      filename = `aidat_odemeler_${new Date().toISOString().split('T')[0]}.xlsx`,
      sheetName = 'Aidat Ödemeleri',
    } = options;

    // Workbook oluştur
    const workbook = XLSX.utils.book_new();

    // Worksheet oluştur
    const worksheet = XLSX.utils.json_to_sheet(data);

    // Kolon genişliklerini ayarla
    const colWidths = Object.keys(data[0] || {}).map(key => ({
      wch: Math.max(key.length, 15)
    }));
    worksheet['!cols'] = colWidths;

    // Worksheet'i workbook'a ekle
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);

    // Dosyayı indir
    XLSX.writeFile(workbook, filename);
  }

  static exportDuesPayments(payments: any[], year?: number) {
    const filename = year 
      ? `aidat_odemeler_${year}.xlsx`
      : `aidat_odemeler_tum_yillar.xlsx`;

    this.exportToExcel(payments, {
      filename,
      sheetName: 'Aidat Ödemeleri'
    });
  }

  static exportDuesStatistics(statistics: any[]) {
    const filename = `aidat_istatistikleri_${new Date().toISOString().split('T')[0]}.xlsx`;

    const exportData = statistics.map(stat => ({
      'Yıl': stat.year,
      'Toplam Kullanıcı': stat.total_users,
      'Ödeme Yapan': stat.paid_users,
      'Bekleyen': stat.pending_users,
      'Reddedilen': stat.rejected_users,
      'Ödeme Yapmayan': stat.not_paid_users,
      'Toplam Tahsilat': stat.total_collected,
      'Ödeme Oranı (%)': stat.payment_percentage,
    }));

    this.exportToExcel(exportData, {
      filename,
      sheetName: 'Aidat İstatistikleri'
    });
  }

  static exportSystemUsers(users: any[], year?: number) {
    const filename = year 
      ? `sistem_kullanicilari_${year}.xlsx`
      : `sistem_kullanicilari_${new Date().toISOString().split('T')[0]}.xlsx`;

    const exportData = users.map(user => {
      // Hem doğrudan hem nested alumni alanlarını destekle (SystemUser/PendingAlumni map'leri farklı)
      const alumni = user.alumni || user;
      const derbisInfo = getDerbisDeadlineInfo({
        is_legacy_member: alumni.is_legacy_member,
        admin_approval_status: alumni.admin_approval_status,
        admin_approval_date: alumni.admin_approval_date,
        derbis_registered: alumni.derbis_registered,
        derbis_registered_at: alumni.derbis_registered_at,
      });

      return {
        'Üye ID': user.member_id || alumni.member_id || (user.id ? `BU-${new Date().getFullYear().toString().slice(-2)}${user.id.slice(-4).toUpperCase()}` : 'Yok'),
        'Ad': user.first_name || alumni.first_name || '',
        'Soyad': user.last_name || alumni.last_name || '',
        'Email': user.email || '',
        'Telefon': user.phone_number || '',
        'Öğrenci No': user.student_number || '',
        'Mezuniyet Yılı': user.graduation_year || alumni.graduation_year || '',
        'Fakülte': user.faculty || alumni.faculty || '',
        'Bölüm': user.department || alumni.department || '',
        'Rol': user.role === 'alumni' ? 'Mezun' : user.role === 'admin' ? 'Yönetici' : user.role === 'moderator' ? 'Moderatör' : user.role || '',
        'Üye Tipi': alumni.is_legacy_member ? 'Eski Üye' : 'Yeni Üye',
        'Durum': user.is_active ? 'Aktif' : 'Pasif',
        'Kayıt Tarihi': user.created_at ? new Date(user.created_at).toLocaleDateString('tr-TR') : '',
        'Son Giriş': user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleDateString('tr-TR') : 'Hiç giriş yapmamış',
        'Aidat Durumu': user.duesStatus ? this.getDuesStatusText(user.duesStatus) : 'Bilgi yok',
        'Son Ödeme Tarihi': user.duesStatus?.lastPaymentDate ? new Date(user.duesStatus.lastPaymentDate).toLocaleDateString('tr-TR') : 'Hiç ödeme yapmamış',
        'Toplam Borç': user.duesStatus?.totalOwed ? `${user.duesStatus.totalOwed} TL` : '0 TL',
        'Gecikmiş Yıllar': user.duesStatus?.overdueYears?.length ? user.duesStatus.overdueYears.join(', ') : 'Yok',
        'Ödenen Yıllar': user.duesStatus?.paidYears?.length ? user.duesStatus.paidYears.join(', ') : 'Yok',
        'DERBİS Durumu': derbisInfo.registered
          ? 'Kayıtlı'
          : derbisInfo.applicable
            ? getDerbisStatusLabel(derbisInfo)
            : 'Bekleniyor',
        'DERBİS Kayıt Tarihi': alumni.derbis_registered_at ? new Date(alumni.derbis_registered_at).toLocaleDateString('tr-TR') : '',
        'DERBİS Son Tarih': derbisInfo.deadline ? derbisInfo.deadline.toLocaleDateString('tr-TR') : '',
        'DERBİS Kalan Gün': derbisInfo.daysRemaining ?? '',
      };
    });

    // Kolon genişliklerini özel ayarla
    const customOptions = {
      ...this.getCustomColumnWidths(),
      filename,
      sheetName: 'Sistem Kullanıcıları'
    };

    this.exportToExcelWithCustomFormat(exportData, customOptions);
  }

  private static getDuesStatusText(duesStatus: any): string {
    if (!duesStatus) return 'Bilgi yok';
    
    if (duesStatus.overdueYears?.length > 0) {
      return 'Ödenmedi';
    }
    
    switch (duesStatus.currentYearStatus) {
      case 'paid': return 'Ödendi';
      case 'pending': return 'Beklemede';
      case 'not_paid': return 'Ödenmedi';
      default: return 'Bilgi yok';
    }
  }

  private static getCustomColumnWidths() {
    return {
      'Üye ID': 15,
      'Ad': 12,
      'Soyad': 12,
      'Email': 25,
      'Telefon': 15,
      'Öğrenci No': 12,
      'Mezuniyet Yılı': 12,
      'Fakülte': 20,
      'Bölüm': 25,
      'Rol': 10,
      'Üye Tipi': 12,
      'Durum': 8,
      'Kayıt Tarihi': 12,
      'Son Giriş': 15,
      'Aidat Durumu': 15,
      'Son Ödeme Tarihi': 15,
      'Toplam Borç': 12,
      'Gecikmiş Yıllar': 15,
      'Ödenen Yıllar': 15,
      'DERBİS Durumu': 25,
      'DERBİS Kayıt Tarihi': 18,
      'DERBİS Son Tarih': 18,
      'DERBİS Kalan Gün': 14,
    };
  }

  private static exportToExcelWithCustomFormat(data: any[], options: any) {
    // Workbook oluştur
    const workbook = XLSX.utils.book_new();

    // Worksheet oluştur
    const worksheet = XLSX.utils.json_to_sheet(data);

    // Özel kolon genişlikleri
    const columnWidths: Record<string, number> = options.filename ? this.getCustomColumnWidths() : {};
    const colWidths = Object.keys(data[0] || {}).map(key => ({
      wch: columnWidths[key] || Math.max(key.length, 15)
    }));
    worksheet['!cols'] = colWidths;

    // Header stilini ayarla (kalın yazı)
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    for (let col = range.s.c; col <= range.e.c; col++) {
      const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
      if (!worksheet[cellAddress]) continue;
      worksheet[cellAddress].s = {
        font: { bold: true },
        fill: { fgColor: { rgb: "E6E6FA" } },
        border: {
          top: { style: "thin" },
          bottom: { style: "thin" },
          left: { style: "thin" },
          right: { style: "thin" }
        }
      };
    }

    // Worksheet'i workbook'a ekle
    XLSX.utils.book_append_sheet(workbook, worksheet, options.sheetName || 'Sheet1');

    // Dosyayı indir
    XLSX.writeFile(workbook, options.filename || 'export.xlsx');
  }
}
