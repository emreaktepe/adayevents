/**
 * Tarayıcısız ortamda PDF servisini test etmek için yardımcı script.
 *
 * Asset'leri (font + logo) doğrudan dosya sisteminden okur, fetch'e ihtiyaç duymaz.
 * Browser kodunda kullanılan fillMembershipFormPdf'in birebir aynısını çağırır.
 *
 * Kullanım:
 *   node test-pdf-fill.mjs            → public/test-filled-form.pdf üretir
 *   node test-pdf-fill.mjs --empty    → boş bir form (placeholder'lı) üretir
 */

import { readFileSync, writeFileSync } from 'fs';
import { PDFDocument } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';

// pdfFormService.ts ile aynı render mantığını kullanmak için modülü dinamik import edemiyoruz
// (TS dosya). Bu yüzden burada minimal bir ortam mock'layıp servis yerine örnek veriyle çalıştırıyoruz.
// Kolay yaklaşım: pdfFormService'in derlenmiş JS'sini import etmek yerine mock fetch kuruyoruz.

const fontBytes = readFileSync('./public/fonts/Roboto-Regular.ttf');
const logoBytes = readFileSync('./public/logo.jpg');

global.fetch = async (url) => {
  const map = {
    '/fonts/Roboto-Regular.ttf': fontBytes,
    '/logo.jpg': logoBytes
  };
  const data = map[url];
  if (!data) {
    return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) };
  }
  return {
    ok: true,
    status: 200,
    arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
  };
};

// atob/btoa polyfill (Node 18+ ile zaten var ama emin olmak için)
if (typeof global.atob === 'undefined') {
  global.atob = (str) => Buffer.from(str, 'base64').toString('binary');
}

// Servisi import et
const { fillMembershipFormPdf } = await import('./src/services/pdfFormService.ts')
  .catch(async () => {
    // .ts import edilemiyorsa Roboto + minimal fonk inline uygula
    return null;
  });

let bytes;
const sampleData = {
  firstName: 'Emre',
  lastName: 'Aktepe',
  birthPlace: 'İstanbul',
  birthDate: '1995-05-13',
  graduationSurname: 'Aktepe',
  email: 'emreaktepetr0@gmail.com',
  tcNo: '12345678901',
  phoneNumber: '0539 340 09 20',
  gender: 'male',
  nationality: 'Türkiye',
  memberId: 'BM250042',
  faculty: 'Mühendislik ve Doğa Bilimleri Fakültesi',
  department: 'Bilgisayar Mühendisliği',
  graduationYear: 2022,
  degree: 'master',
  company: 'Cozy Tech',
  jobTitle: 'Marketing Tech Lead',
  homeAddress: 'Bağdat Caddesi No:123 Daire:5 Aktepe Mahallesi Yeşilköy Sokak',
  homeCityDistrict: 'İstanbul / Kadıköy',
  referenceMemberIds: ['BM250001', 'BM250017'],
  consentAccepted: true,
  signatureDataUrl: null,
  formDate: new Date().toISOString()
};

if (fillMembershipFormPdf) {
  bytes = await fillMembershipFormPdf(sampleData);
} else {
  console.error('Servis import edilemedi. tsx ile çalıştırın: npx tsx test-pdf-fill.mjs');
  process.exit(1);
}

writeFileSync('./public/test-filled-form.pdf', bytes);
console.log('Generated: ./public/test-filled-form.pdf');
console.log('Size:', bytes.length, 'bytes');
