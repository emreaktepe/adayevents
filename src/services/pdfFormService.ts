/**
 * Bilgi Mezun Üyelik Başvuru Formu PDF üretici.
 *
 * Yaklaşım:
 *  - Eski "PDF template + koordinat tabanlı overlay" yaklaşımı yerine, PDF tamamen
 *    pdf-lib ile sıfırdan oluşturulur. Statik içerik (başlıklar, kabul metni,
 *    banka bilgileri, footer) kod içinde tanımlıdır; dinamik veriler
 *    `MembershipFormData` üzerinden gelir.
 *  - Türkçe karakter desteği için Roboto-Regular ve Roboto-Bold gömülür.
 *  - Otomatik text-wrap + section bazlı dikey akış (manuel koordinat yönetimi yok).
 *  - İmza opsiyonel olarak PNG dataURL olarak embed edilir.
 *
 * Dış API:
 *  - fillMembershipFormPdf(data): Uint8Array
 *  - fillMembershipFormBlob(data): Blob
 *  - fillMembershipFormFile(data, filename?): File
 *  - downloadFilledMembershipForm(data, filename?): Promise<void>
 */

import { PDFDocument, PDFFont, PDFPage, rgb, RGB } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

const FONT_REGULAR_URL = '/fonts/Roboto-Regular.ttf';
const FONT_BOLD_URL = '/fonts/Roboto-Regular.ttf'; // Bold yoksa regular fallback
const LOGO_URL = '/logo.jpg';

// Sayfa ölçüleri (A4 portrait)
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN_X = 45;
const MARGIN_TOP = 45;
const MARGIN_BOTTOM = 40;

// Renk paleti — kurumsal kimlik
const COLOR_PRIMARY: RGB = rgb(0.89, 0.024, 0.075);   // #E30613 — Bilgi kırmızısı
const COLOR_TEXT: RGB = rgb(0.13, 0.13, 0.13);
const COLOR_LABEL: RGB = rgb(0.35, 0.35, 0.35);
const COLOR_BORDER: RGB = rgb(0.78, 0.78, 0.78);
const COLOR_LIGHT_BG: RGB = rgb(0.97, 0.97, 0.97);
const COLOR_WHITE: RGB = rgb(1, 1, 1);

export interface MembershipFormData {
  firstName: string;
  lastName: string;
  birthPlace?: string;
  birthDate?: string;
  graduationSurname?: string;
  email: string;
  tcNo: string;
  phoneNumber: string;
  gender: 'male' | 'female' | 'prefer_not_to_say' | string;
  nationality?: string;
  memberId?: string;
  faculty: string;
  department: string;
  graduationYear: string | number;
  /** 'bachelor' | 'master' | 'phd' | 'associate' veya doğrudan etiket. */
  degree: string;
  company?: string;
  jobTitle?: string;
  homeAddress?: string;
  homeCityDistrict?: string;
  /** Referans üye ID'leri (BMxxxxxx). Opsiyonel. */
  referenceMemberIds?: string[];
  consentAccepted: boolean;
  /** PNG dataURL formatında imza (data:image/png;base64,...). Opsiyonel. */
  signatureDataUrl?: string | null;
  /** YYYY-MM-DD veya ISO; boşsa bugünün tarihi kullanılır. */
  formDate?: string;
}

// ─────────────────────────────────────────────────────────────────
// Asset cache (font + logo) — modül seviyesinde tek seferlik fetch
// ─────────────────────────────────────────────────────────────────

let cachedRegularFont: Uint8Array | null = null;
let cachedBoldFont: Uint8Array | null = null;
let cachedLogo: Uint8Array | null = null;

async function fetchBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} yüklenemedi: HTTP ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function loadAssets(): Promise<{
  regular: Uint8Array;
  bold: Uint8Array;
  logo: Uint8Array | null;
}> {
  const tasks: Promise<unknown>[] = [];
  if (!cachedRegularFont) tasks.push(fetchBytes(FONT_REGULAR_URL).then(b => (cachedRegularFont = b)));
  if (!cachedBoldFont) tasks.push(fetchBytes(FONT_BOLD_URL).then(b => (cachedBoldFont = b)));
  if (!cachedLogo) {
    // Logo opsiyonel — yüklenemezse yumuşakça atla
    tasks.push(
      fetchBytes(LOGO_URL)
        .then(b => (cachedLogo = b))
        .catch(() => (cachedLogo = null))
    );
  }
  await Promise.all(tasks);
  return { regular: cachedRegularFont!, bold: cachedBoldFont!, logo: cachedLogo };
}

// ─────────────────────────────────────────────────────────────────
// Yardımcılar
// ─────────────────────────────────────────────────────────────────

const TURKISH_MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
];

function formatDateTr(input?: string): string {
  const d = input ? new Date(input) : new Date();
  if (Number.isNaN(d.getTime())) return '—';
  return `${String(d.getDate()).padStart(2, '0')} ${TURKISH_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function genderLabel(gender: string): string {
  const v = (gender || '').toLowerCase().trim();
  if (['male', 'erkek', 'm'].includes(v)) return 'Erkek';
  if (['female', 'kadin', 'kadın', 'f'].includes(v)) return 'Kadın';
  if (v === 'prefer_not_to_say') return 'Belirtilmedi';
  return gender || '—';
}

function degreeLabel(degree: string): string {
  const v = (degree || '').toLowerCase().trim();
  if (['associate', 'on lisans', 'ön lisans', 'önlisans'].includes(v)) return 'Ön Lisans';
  if (['bachelor', 'lisans'].includes(v)) return 'Lisans';
  if (['master', 'yuksek lisans', 'yüksek lisans', 'yükseklisans'].includes(v)) return 'Yüksek Lisans';
  if (['phd', 'doktora'].includes(v)) return 'Doktora';
  return degree || '—';
}

/** Bir metni belirli genişlikte satırlara böler. */
function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  if (!text) return [];
  const paragraphs = String(text).split(/\n/);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = '';
    for (const w of words) {
      const candidate = current ? `${current} ${w}` : w;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

// ─────────────────────────────────────────────────────────────────
// Çizim primitive'leri (cursor mantığıyla, dikey akışlı)
// ─────────────────────────────────────────────────────────────────

interface DrawCtx {
  page: PDFPage;
  font: PDFFont;
  bold: PDFFont;
  /** Geçerli y pozisyonu (üstten aşağıya doğru ilerler — kullanım kolaylığı için).
   * pdf-lib alt-sol orijin; içeride cursor.y = PAGE_HEIGHT - actualY şeklinde tutulur. */
  cursorY: number;
}

function drawHeader(ctx: DrawCtx, logoImage: any | null) {
  const { page, font, bold } = ctx;

  // Üst kırmızı bant
  const bannerH = 70;
  page.drawRectangle({
    x: 0,
    y: PAGE_HEIGHT - bannerH,
    width: PAGE_WIDTH,
    height: bannerH,
    color: COLOR_PRIMARY
  });

  // Logo (varsa) — sol üstte
  if (logoImage) {
    const logoH = 44;
    const ratio = logoImage.width / logoImage.height;
    const logoW = logoH * ratio;
    page.drawImage(logoImage, {
      x: MARGIN_X,
      y: PAGE_HEIGHT - bannerH / 2 - logoH / 2,
      width: logoW,
      height: logoH
    });
  }

  // Başlıklar (sağ tarafta)
  page.drawText('İSTANBUL BİLGİ ÜNİVERSİTESİ', {
    x: MARGIN_X + 90,
    y: PAGE_HEIGHT - 28,
    size: 11,
    font: bold,
    color: COLOR_WHITE
  });
  page.drawText('MEZUNLAR DERNEĞİ', {
    x: MARGIN_X + 90,
    y: PAGE_HEIGHT - 44,
    size: 13,
    font: bold,
    color: COLOR_WHITE
  });
  page.drawText('Üyelik Başvuru Formu', {
    x: MARGIN_X + 90,
    y: PAGE_HEIGHT - 60,
    size: 9,
    font,
    color: COLOR_WHITE
  });

  ctx.cursorY = PAGE_HEIGHT - bannerH - 18;
}

function drawSectionHeader(ctx: DrawCtx, title: string) {
  const { page, bold } = ctx;
  const h = 18;
  const y = ctx.cursorY - h;
  page.drawRectangle({
    x: MARGIN_X,
    y,
    width: PAGE_WIDTH - 2 * MARGIN_X,
    height: h,
    color: COLOR_PRIMARY
  });
  page.drawText(title, {
    x: MARGIN_X + 10,
    y: y + 5,
    size: 10,
    font: bold,
    color: COLOR_WHITE
  });
  ctx.cursorY = y - 8;
}

interface FieldRowOpts {
  label: string;
  value?: string | null;
  /** Bu hücrenin kullanılabilir genişliği (default: tam satır). */
  width?: number;
}

/**
 * İki sütunlu bir satıra alan çizer. Her iki sütun da `FieldRowOpts` ile gelir.
 * `right` verilmezse `left` tüm satırı kaplar.
 */
function drawFieldRow(ctx: DrawCtx, left: FieldRowOpts, right?: FieldRowOpts) {
  const { page, font, bold } = ctx;
  const innerW = PAGE_WIDTH - 2 * MARGIN_X;
  const colGap = 14;
  const colW = right ? (innerW - colGap) / 2 : innerW;

  const labelSize = 8;
  const valueSize = 10;
  const lineHeight = valueSize + 4;
  const labelOffset = 12; // label'ın value'dan yukarıdaki yer

  const drawCol = (opts: FieldRowOpts, x: number) => {
    page.drawText(opts.label.toUpperCase(), {
      x,
      y: ctx.cursorY - labelOffset + 2,
      size: labelSize,
      font: bold,
      color: COLOR_LABEL
    });

    const value = opts.value && opts.value.trim() ? opts.value : '—';
    const lines = wrapText(value, font, valueSize, opts.width ?? colW);
    const linesToDraw = lines.length > 0 ? lines : ['—'];
    linesToDraw.forEach((line, idx) => {
      page.drawText(line, {
        x,
        y: ctx.cursorY - labelOffset - lineHeight * (idx + 1) + 2,
        size: valueSize,
        font,
        color: COLOR_TEXT
      });
    });

    // Çizgi
    const lineY = ctx.cursorY - labelOffset - lineHeight * (linesToDraw.length) - 1;
    page.drawLine({
      start: { x, y: lineY },
      end: { x: x + (opts.width ?? colW), y: lineY },
      thickness: 0.5,
      color: COLOR_BORDER
    });

    return labelOffset + lineHeight * linesToDraw.length + 8;
  };

  const leftConsumed = drawCol(left, MARGIN_X);
  const rightConsumed = right ? drawCol(right, MARGIN_X + colW + colGap) : 0;
  const consumed = Math.max(leftConsumed, rightConsumed);
  ctx.cursorY -= consumed;
}

/**
 * Çoklu seçimli alanları kutucuk + etiket olarak yatayda çizer.
 * Seçili olan kutucuğa "X" işareti konur.
 */
function drawCheckboxRow(
  ctx: DrawCtx,
  label: string,
  options: { label: string; selected: boolean }[]
) {
  const { page, font, bold } = ctx;
  const labelSize = 8;
  const optionSize = 9;
  const boxSize = 10;
  const optGap = 18;

  page.drawText(label.toUpperCase(), {
    x: MARGIN_X,
    y: ctx.cursorY - 10,
    size: labelSize,
    font: bold,
    color: COLOR_LABEL
  });

  let cursorX = MARGIN_X;
  const rowY = ctx.cursorY - 26;

  for (const opt of options) {
    page.drawRectangle({
      x: cursorX,
      y: rowY,
      width: boxSize,
      height: boxSize,
      borderColor: COLOR_LABEL,
      borderWidth: 0.8,
      color: opt.selected ? COLOR_PRIMARY : COLOR_WHITE
    });
    if (opt.selected) {
      page.drawText('X', {
        x: cursorX + 2,
        y: rowY + 1.5,
        size: 9,
        font: bold,
        color: COLOR_WHITE
      });
    }
    page.drawText(opt.label, {
      x: cursorX + boxSize + 5,
      y: rowY + 1.5,
      size: optionSize,
      font,
      color: COLOR_TEXT
    });

    const optWidth = boxSize + 5 + font.widthOfTextAtSize(opt.label, optionSize) + optGap;
    cursorX += optWidth;
  }

  ctx.cursorY -= 38;
}

function drawConsentBox(ctx: DrawCtx, accepted: boolean, text: string) {
  const { page, font, bold } = ctx;
  const innerW = PAGE_WIDTH - 2 * MARGIN_X;
  const padding = 10;
  const textWidth = innerW - padding * 2 - 24; // 24 = checkbox + gap
  const lines = wrapText(text, font, 9, textWidth);
  const lineHeight = 12;
  const boxH = padding * 2 + lines.length * lineHeight;

  const y = ctx.cursorY - boxH;
  page.drawRectangle({
    x: MARGIN_X,
    y,
    width: innerW,
    height: boxH,
    color: COLOR_LIGHT_BG,
    borderColor: COLOR_BORDER,
    borderWidth: 0.5
  });

  // Checkbox
  const cbSize = 12;
  page.drawRectangle({
    x: MARGIN_X + padding,
    y: y + boxH - padding - cbSize,
    width: cbSize,
    height: cbSize,
    borderColor: COLOR_LABEL,
    borderWidth: 0.8,
    color: accepted ? COLOR_PRIMARY : COLOR_WHITE
  });
  if (accepted) {
    page.drawText('X', {
      x: MARGIN_X + padding + 2.5,
      y: y + boxH - padding - cbSize + 2,
      size: 10,
      font: bold,
      color: COLOR_WHITE
    });
  }

  lines.forEach((line, idx) => {
    page.drawText(line, {
      x: MARGIN_X + padding + cbSize + 8,
      y: y + boxH - padding - lineHeight * (idx + 1) + 2,
      size: 9,
      font,
      color: COLOR_TEXT
    });
  });

  ctx.cursorY = y - 12;
}

async function drawSignatureSection(
  ctx: DrawCtx,
  pdfDoc: PDFDocument,
  formDateStr: string,
  signatureDataUrl?: string | null
) {
  const { page, font, bold } = ctx;
  const innerW = PAGE_WIDTH - 2 * MARGIN_X;
  const colW = (innerW - 14) / 2;
  const blockH = 70;
  const y = ctx.cursorY - blockH;

  // Tarih kutusu
  page.drawRectangle({
    x: MARGIN_X, y, width: colW, height: blockH,
    borderColor: COLOR_BORDER, borderWidth: 0.5
  });
  page.drawText('TARİH', {
    x: MARGIN_X + 8, y: y + blockH - 14, size: 8, font: bold, color: COLOR_LABEL
  });
  page.drawText(formDateStr, {
    x: MARGIN_X + 8, y: y + blockH / 2 - 6, size: 12, font: bold, color: COLOR_PRIMARY
  });

  // İmza kutusu
  const sigX = MARGIN_X + colW + 14;
  page.drawRectangle({
    x: sigX, y, width: colW, height: blockH,
    borderColor: COLOR_BORDER, borderWidth: 0.5
  });
  page.drawText('İMZA', {
    x: sigX + 8, y: y + blockH - 14, size: 8, font: bold, color: COLOR_LABEL
  });

  if (signatureDataUrl) {
    try {
      const base64 = signatureDataUrl.split(',')[1];
      const sigBytes = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
      const sigImg = await pdfDoc.embedPng(sigBytes);
      const innerPad = 6;
      const maxW = colW - innerPad * 2;
      const maxH = blockH - 24;
      const dims = sigImg.scaleToFit(maxW, maxH);
      page.drawImage(sigImg, {
        x: sigX + (colW - dims.width) / 2,
        y: y + (blockH - dims.height) / 2 - 4,
        width: dims.width,
        height: dims.height
      });
    } catch (err) {
      console.warn('İmza eklenemedi:', err);
      page.drawText('(İmza eklenmedi)', {
        x: sigX + 8, y: y + blockH / 2 - 6, size: 9, font, color: COLOR_LABEL
      });
    }
  } else {
    page.drawText('(İmza eklenmedi)', {
      x: sigX + 8, y: y + blockH / 2 - 6, size: 9, font, color: COLOR_LABEL
    });
  }

  ctx.cursorY = y - 16;
}

/**
 * Banka bilgileri kutusu.
 * Sayfa altında, page footer'ın hemen üstünde sabit Y'de yerleştirilir
 * (cursor mantığı kullanılmaz). Layout: üst satırda Banka + Şube + Hesap No
 * yan yana 3 sütun, alt satırda IBAN tek başına geniş satır.
 */
function drawBankFooter(page: PDFPage, font: PDFFont, bold: PDFFont) {
  const innerW = PAGE_WIDTH - 2 * MARGIN_X;
  const blockH = 62;
  const gapToPageFooter = 14;
  const y = MARGIN_BOTTOM - 8 + 14 + gapToPageFooter; // page footer baseline + height + gap

  page.drawRectangle({
    x: MARGIN_X, y, width: innerW, height: blockH,
    color: COLOR_LIGHT_BG, borderColor: COLOR_PRIMARY, borderWidth: 0.6
  });

  // Başlık (kırmızı şerit)
  const headerH = 16;
  page.drawRectangle({
    x: MARGIN_X, y: y + blockH - headerH, width: innerW, height: headerH,
    color: COLOR_PRIMARY
  });
  page.drawText('DERNEK HESAP NUMARASI', {
    x: MARGIN_X + 10, y: y + blockH - headerH + 4,
    size: 9, font: bold, color: COLOR_WHITE
  });

  const labelSize = 7;
  const valueSize = 10;
  const colGap = 12;

  // Üst satır — 3 sütun
  const topY = y + 28;
  const colW = (innerW - colGap * 4) / 3;
  const cols = [
    { label: 'Banka', value: 'Garanti BBVA Bankası' },
    { label: 'Şube', value: 'Etiler – 340' },
    { label: 'Hesap No', value: '6291154' }
  ];
  cols.forEach((c, idx) => {
    const cx = MARGIN_X + colGap + idx * (colW + colGap);
    page.drawText(c.label.toUpperCase(), {
      x: cx, y: topY + 12, size: labelSize, font: bold, color: COLOR_LABEL
    });
    page.drawText(c.value, {
      x: cx, y: topY, size: valueSize, font, color: COLOR_TEXT
    });
  });

  // Alt satır — IBAN tek başına
  const bottomY = y + 6;
  page.drawText('IBAN', {
    x: MARGIN_X + colGap, y: bottomY + 12,
    size: labelSize, font: bold, color: COLOR_LABEL
  });
  page.drawText('TR52 0006 2000 3400 0006 2911 54', {
    x: MARGIN_X + colGap, y: bottomY,
    size: valueSize, font: bold, color: COLOR_TEXT
  });
}

function drawPageFooter(page: PDFPage, font: PDFFont, bold: PDFFont) {
  const y = MARGIN_BOTTOM - 8;
  // Üst çizgi
  page.drawLine({
    start: { x: MARGIN_X, y: y + 18 },
    end: { x: PAGE_WIDTH - MARGIN_X, y: y + 18 },
    thickness: 0.5,
    color: COLOR_BORDER
  });
  page.drawText('#BilgiMezun', {
    x: MARGIN_X, y, size: 9, font: bold, color: COLOR_PRIMARY
  });
  const center = 'www.bilgimezun.com  •  info@bilgimezun.com.tr';
  const cw = font.widthOfTextAtSize(center, 8);
  page.drawText(center, {
    x: (PAGE_WIDTH - cw) / 2, y, size: 8, font, color: COLOR_LABEL
  });
  const right = `Oluşturulma: ${formatDateTr()}`;
  const rw = font.widthOfTextAtSize(right, 7);
  page.drawText(right, {
    x: PAGE_WIDTH - MARGIN_X - rw, y, size: 7, font, color: COLOR_LABEL
  });
}

// ─────────────────────────────────────────────────────────────────
// Sabit içerik
// ─────────────────────────────────────────────────────────────────

/**
 * Üyelik kabul / aidat taahhüt metni.
 * Bu metin hem PDF'in onay kutusunda hem de onboarding form arayüzündeki
 * zorunlu kabul kutusunda gösterilir — tek kaynaktan tutuluyor.
 */
export const MEMBERSHIP_CONSENT_TEXT =
  'İletişim bilgilerimin İstanbul Bilgi Üniversitesi ve Mezunlar Derneği tarafından ' +
  'güncellenmesi ile benimle iletişime geçilmesini kabul ediyorum. Mezunlar Derneğine üye ' +
  'olmak istiyorum. (Dernekler Kanununa göre üye olmamda herhangi bir sakınca yoktur. ' +
  'İlk seferde mahsus olmak üzere giriş ödentisi olarak 1000 TL ve gelecek yılların Dernek ' +
  'Yönetim Kurulu tarafından belirlenecek aidatlarını ödemeyi kabul ve taahhüt ederim.)';

// Geriye dönük uyumluluk için eski isim
const CONSENT_TEXT = MEMBERSHIP_CONSENT_TEXT;

// ─────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────

export async function fillMembershipFormPdf(data: MembershipFormData): Promise<Uint8Array> {
  const { regular, bold, logo } = await loadAssets();

  const pdfDoc = await PDFDocument.create();
  pdfDoc.registerFontkit(fontkit);

  const fontRegular = await pdfDoc.embedFont(regular, { subset: true });
  const fontBold = await pdfDoc.embedFont(bold, { subset: true });
  const logoImage = logo ? await pdfDoc.embedJpg(logo).catch(() => null) : null;

  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

  const ctx: DrawCtx = {
    page,
    font: fontRegular,
    bold: fontBold,
    cursorY: PAGE_HEIGHT
  };

  drawHeader(ctx, logoImage);

  // ── KİMLİK BİLGİLERİ ──────────────────────────────
  drawSectionHeader(ctx, 'KİMLİK BİLGİLERİ');
  drawFieldRow(ctx,
    { label: 'Ad Soyad', value: `${data.firstName ?? ''} ${data.lastName ?? ''}`.trim() },
    { label: 'Üye Numarası', value: data.memberId || '—' }
  );
  drawFieldRow(ctx,
    { label: 'TC Kimlik No', value: data.tcNo },
    { label: 'Telefon', value: data.phoneNumber }
  );
  drawFieldRow(ctx,
    { label: 'Doğum Yeri', value: data.birthPlace },
    { label: 'Doğum Tarihi', value: data.birthDate ? formatDateTr(data.birthDate) : '—' }
  );
  drawFieldRow(ctx,
    { label: 'E-posta', value: data.email },
    { label: 'Mezuniyet Soyadı', value: data.graduationSurname || data.lastName }
  );
  drawCheckboxRow(ctx, 'Cinsiyet', [
    { label: 'Kadın', selected: genderLabel(data.gender) === 'Kadın' },
    { label: 'Erkek', selected: genderLabel(data.gender) === 'Erkek' },
    { label: 'Belirtilmedi', selected: genderLabel(data.gender) === 'Belirtilmedi' }
  ]);
  if (data.nationality) {
    drawFieldRow(ctx, { label: 'Uyruk', value: data.nationality });
  }

  // ── EĞİTİM BİLGİLERİ ──────────────────────────────
  drawSectionHeader(ctx, 'EĞİTİM BİLGİLERİ');
  drawFieldRow(ctx, { label: 'Fakülte / Enstitü', value: data.faculty });
  drawFieldRow(ctx,
    { label: 'Bölüm', value: data.department },
    { label: 'Mezuniyet Yılı', value: String(data.graduationYear ?? '—') }
  );
  drawCheckboxRow(ctx, 'Derece', [
    { label: 'Ön Lisans', selected: degreeLabel(data.degree) === 'Ön Lisans' },
    { label: 'Lisans', selected: degreeLabel(data.degree) === 'Lisans' },
    { label: 'Yüksek Lisans', selected: degreeLabel(data.degree) === 'Yüksek Lisans' },
    { label: 'Doktora', selected: degreeLabel(data.degree) === 'Doktora' }
  ]);

  // ── MESLEK BİLGİLERİ ──────────────────────────────
  drawSectionHeader(ctx, 'MESLEK BİLGİLERİ');
  drawFieldRow(ctx,
    { label: 'Şirket / Kurum', value: data.company },
    { label: 'Pozisyon / Ünvan', value: data.jobTitle }
  );

  // ── ADRES BİLGİLERİ ──────────────────────────────
  drawSectionHeader(ctx, 'ADRES BİLGİLERİ');
  drawFieldRow(ctx,
    { label: 'Ev Adresi', value: data.homeAddress },
    { label: 'İl / İlçe', value: data.homeCityDistrict }
  );

  // ── REFERANSLAR (varsa) ──────────────────────────
  if (data.referenceMemberIds && data.referenceMemberIds.length > 0) {
    drawSectionHeader(ctx, 'REFERANSLAR');
    const refsText = data.referenceMemberIds
      .filter(r => r && r.trim())
      .map((r, i) => `${i + 1}. ${r.trim()}`)
      .join('   ');
    drawFieldRow(ctx, { label: 'Referans Üye ID', value: refsText || '—' });
  }

  // ── ONAY ──────────────────────────────────────────
  drawConsentBox(ctx, data.consentAccepted, CONSENT_TEXT);

  // ── TARİH + İMZA ──────────────────────────────────
  await drawSignatureSection(ctx, pdfDoc, formatDateTr(data.formDate), data.signatureDataUrl);

  // ── BANKA + Sayfa Altı Footer (sabit pozisyonda) ──
  drawBankFooter(page, fontRegular, fontBold);
  drawPageFooter(page, fontRegular, fontBold);

  pdfDoc.setTitle('Bilgi Mezun Üyelik Başvuru Formu');
  pdfDoc.setAuthor(`${data.firstName} ${data.lastName}`.trim());
  pdfDoc.setSubject('Üyelik başvurusu');
  pdfDoc.setProducer('Bilgi Mezun Sistemi');
  pdfDoc.setCreator('Bilgi Mezun Sistemi');

  return pdfDoc.save();
}

export async function fillMembershipFormBlob(data: MembershipFormData): Promise<Blob> {
  const bytes = await fillMembershipFormPdf(data);
  return new Blob([bytes as unknown as ArrayBuffer], { type: 'application/pdf' });
}

export async function downloadFilledMembershipForm(
  data: MembershipFormData,
  filename = 'Uye_Basvuru_Formu_Dolu.pdf'
): Promise<void> {
  const blob = await fillMembershipFormBlob(data);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function fillMembershipFormFile(
  data: MembershipFormData,
  filename = 'Uye_Basvuru_Formu_Dolu.pdf'
): Promise<File> {
  const blob = await fillMembershipFormBlob(data);
  return new File([blob], filename, { type: 'application/pdf' });
}
