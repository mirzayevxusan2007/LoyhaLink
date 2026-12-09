// ============================================================
// Umumiy konstantalar. DIQQAT: kalitlar (education, grant, ...) firestore.rules
// ichidagi ro'yxatlar bilan bir xil bo'lishi shart.
// ============================================================
export const PRODUCT_CATEGORIES = { presentation: 'PowerPoint', education: 'Ta’lim', business: 'Biznes', design: 'Dizayn' };
export const PROJECT_CATEGORIES = { education: 'Ta’lim', technology: 'Texnologiya', social: 'Ijtimoiy', ecology: 'Ekologiya' };
export const SUPPORT_TYPES = { grant: 'Grant', sponsorship: 'Homiylik', preorder: 'Oldindan buyurtma', skill: 'Ko‘nikma bilan yordam' };
export const PRODUCT_FORMATS = ['PDF', 'PPTX', 'Excel / XLSX', 'Word / DOCX', 'Canva / Figma', 'Notion', 'Video / Kurs', 'Boshqa'];
export const TALENT_SKILLS = { dev: 'Dasturlash', design: 'Grafik dizayn', marketing: 'Marketing', translation: 'Tarjima va tahrir', finance: 'Moliyaviy tahlil', other: 'Boshqa' };
export const STATUS_LABELS = { pending: 'Ko‘rib chiqilmoqda', approved: 'Tasdiqlangan', rejected: 'Rad etilgan' };
export const TYPE_LABELS = { projects: 'Loyiha', products: 'Mahsulot', talents: 'Mutaxassis', platform: 'Platforma' };

export const LIMITS = {
  submitPerDay: 5,          // kuniga (24 soat) yuborish mumkin bo'lgan e'lonlar soni
  interestPerDay: 20,       // kuniga qiziqish bildirishlar soni
  imageMaxBytes: 2 * 1024 * 1024,
  imageTypes: { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
};

export const PILOT_NOTICE = 'Platforma pilot bosqichida, to‘lov qabul qilinmaydi.';
export const CONSENT_VERSION = '2026-12';
