export const SITE_CONFIG = {
  brandName: 'F6 NextGen Firmware',
  productModel: 'Tenda F6 V5 (N300)',
  baseVersion: 'V12.02.01.74_multi_US',
  exactSizeBytes: '958,464 B',
  rtkCrcHex: '0xb67183bb',
  // Update these contact details before deploying to GitHub Pages or Netlify
  seller: {
    whatsappNumber: '8801864573879',
    whatsappDisplay: '+8801864573879',
    telegramHandle: 'f6nextgen',
    supportEmail: 'ajoydas130@gmail.com',
  },
  packages: [
    {
      id: 'single',
      nameEn: 'Single Router License',
      nameBn: 'সিঙ্গেল রাউটার লাইসেন্স',
      priceBdt: '৳150',
      priceLabelBn: '১৫০ টাকা',
      summaryEn: 'Complete firmware package for upgrading your Tenda F6 V5 router.',
      summaryBn: 'আপনার Tenda F6 V5 রাউটার আপগ্রেডের জন্য সম্পূর্ণ ফার্মওয়্যার প্যাকেজ।',
      itemsEn: [
        'Verified flash-ready .bin firmware image (958,464 B)',
        'Step-by-step stock WebUI upgrade guide',
        'Dual Desktop & Mobile UI with English + বাংলা',
        'Future bug-fix patches & stock revert guide included',
      ],
      itemsBn: [
        'যাচাইকৃত ফ্ল্যাশ-রেডি .bin ফার্মওয়্যার ফাইল (958,464 B)',
        'স্টক ওয়েব কনসোল থেকে ফ্ল্যাশ করার সম্পূর্ণ গাইড',
        'ডেস্কটপ ও মোবাইল ভিউসহ বাংলা ও ইংরেজি ভাষা',
        'ভবিষ্যৎ বাগ-ফিক্স আপডেট ও স্টক রিস্টোর গাইড ফ্রি',
      ],
    },
  ],
} as const;
