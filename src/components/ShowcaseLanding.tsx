import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  Copy,
  Globe,
  Mail,
  MessageCircle,
  Moon,
  Router,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { LanguageCode, ThemePreference } from '../types/router';
import { DeviceSimulatorStage } from './DeviceSimulatorStage';

const TENDA_F6_HERO_IMG = './assets/aistudio/image_73f212b3.png';

interface ShowcaseLandingProps {
  lang: LanguageCode;
  theme: ThemePreference;
  onChangeLang: (lang: LanguageCode) => void;
  onChangeTheme: (theme: ThemePreference) => void;
}

export function ShowcaseLanding({
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
}: ShowcaseLandingProps) {
  const isBn = lang === 'bn';

  const [buyerName, setBuyerName] = useState('');
  const [buyerContact, setBuyerContact] = useState('');
  const [buyerNote, setBuyerNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [orderRef, setOrderRef] = useState<{
    refId: string;
    summary: string;
  } | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedField, setCopiedField] = useState<'wa' | 'email' | null>(null);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const singlePkg = SITE_CONFIG.packages[0];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = buyerName.trim();
    const cleanContact = buyerContact.trim();
    if (cleanName.length < 2) {
      setFormError(isBn ? 'অনুগ্রহ করে আপনার নাম লিখুন' : 'Please enter your name');
      return;
    }
    if (cleanContact.length < 6) {
      setFormError(
        isBn
          ? 'যোগাযোগের জন্য সঠিক ফোন, হোয়াটসঅ্যাপ বা ইমেইল দিন'
          : 'Please enter a valid WhatsApp, phone, or email'
      );
      return;
    }
    setFormError(null);
    const refId = `F6-${Date.now().toString().slice(-6)}`;
    const summary = [
      `Order Ref: ${refId}`,
      `Firmware: ${SITE_CONFIG.productModel} (${SITE_CONFIG.baseVersion})`,
      `Package: ${isBn ? singlePkg.nameBn : singlePkg.nameEn} (${isBn ? singlePkg.priceLabelBn : singlePkg.priceBdt})`,
      `Buyer: ${cleanName}`,
      `Contact: ${cleanContact}`,
      ...(buyerNote.trim() ? [`Notes: ${buyerNote.trim()}`] : []),
    ].join('\n');
    setOrderRef({ refId, summary });
    setCopiedSummary(false);
  };

  const handleCopySummary = async () => {
    if (!orderRef) return;
    try {
      await navigator.clipboard.writeText(orderRef.summary);
      setCopiedSummary(true);
      window.setTimeout(() => setCopiedSummary(false), 2400);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const handleCopyContact = async (field: 'wa' | 'email', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 2200);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const faqs = isBn
    ? [
        {
          q: 'এই ফার্মওয়্যার ফ্ল্যাশ করলে কি রাউটার ব্রিক (নষ্ট) হওয়ার ঝুঁকি আছে?',
          a: 'সঠিক হার্ডওয়্যার ভার্সন (Tenda F6 V5, বেস V12.02.01.74_multi) ব্যবহার করলে কোনো ঝুঁকি নেই। এতে কার্নেল, বুটলোডার এবং ওয়াই-ফাই ড্রাইভার কোড একদম অপরিবর্তিত রাখা হয়েছে—শুধু WebUI বদলানো হয়েছে এবং RTK0 ~CRC32 ও cs6c Sum16 চেকসাম যাচাই করা আছে।',
        },
        {
          q: 'কেনার পর কীভাবে রাউটারে আপগ্রেড করব?',
          a: 'কোনো আলাদা সফটওয়্যার লাগবে না। আপনার বর্তমান Tenda F6 রাউটারের অ্যাডমিন প্যানেলে (192.168.0.1) গিয়ে System Management -> Firmware Upgrade অপশন থেকে প্যাচড .bin ফাইলটি সিলেক্ট করলেই ৬০ সেকেন্ডে আপগ্রেড হয়ে যাবে।',
        },
        {
          q: 'পরে চাইলে কি আবার আসল Tenda ফার্মওয়্যারে ফিরে যাওয়া যাবে?',
          a: 'হ্যাঁ। এই নতুন কনসোলের সিস্টেম ম্যানেজমেন্ট পেজ থেকেই যেকোনো সময় অফিশিয়াল Tenda স্টক .bin ফাইল আপলোড করে আগের অবস্থায় ফিরে যেতে পারবেন।',
        },
      ]
    : [
        {
          q: 'Is there any risk of bricking my Tenda F6 V5 during flashing?',
          a: 'When flashed on supported Tenda F6 V5 hardware (V12.02.01.74_multi_US series), the MIPS kernel, bootloader, and Wi-Fi calibration data remain completely untouched. Only the WebUI partition is rebuilt with verified RTK0 ~CRC32 and cs6c Sum16 checksums.',
        },
        {
          q: 'How do I install the firmware after purchase?',
          a: 'No programmer or TFTP tool is required. Log into your stock router at 192.168.0.1, open Administration -> Firmware Upgrade, select the delivered .bin file, and wait about 60 seconds for the reboot.',
        },
        {
          q: 'Can I revert back to stock Tenda firmware later?',
          a: 'Yes. The Administration page preserves standard GoAhead upgrade compatibility, allowing you to flash any stock Tenda F6 V5 .bin image at any time.',
        },
      ];

  const isDarkActive =
    theme === 'dark' ||
    (theme === 'auto' &&
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <div id="top" className="min-h-screen router-canvas-bg text-slate-900 dark:text-slate-100 transition-colors duration-150">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-slate-800/80 bg-white/90 dark:bg-[#070C0F]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('top');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            {SITE_CONFIG.brandName}
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => scrollToSection('simulator')}
              className="hover:text-teal-700 dark:hover:text-teal-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBn ? 'লাইভ ডেমো' : 'Simulator'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('flash-guide')}
              className="hover:text-teal-700 dark:hover:text-teal-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBn ? 'ফ্ল্যাশ নিয়ম' : 'Flash Guide'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-teal-700 dark:hover:text-teal-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBn ? 'ফিচারসমূহ' : 'Capabilities'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="hover:text-teal-700 dark:hover:text-teal-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBn ? 'প্যাকেজ' : 'Pricing'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="hover:text-teal-700 dark:hover:text-teal-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isBn ? 'জিজ্ঞাসা' : 'FAQ'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('contact')}
              className="hover:text-teal-700 dark:hover:text-teal-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Contact Me
            </button>
          </nav>

          <button
            type="button"
            onClick={() => scrollToSection('simulator')}
            className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isBn ? 'সিমুলেশন দেখুন' : 'Try Live Demo'}
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Section 1: Hero Showcase */}
        <section className="pt-8 pb-12 lg:pt-12 lg:pb-16 space-y-8">
          {/* Sub-header metadata & display preferences */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400 font-medium">
              <span>{SITE_CONFIG.productModel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{SITE_CONFIG.baseVersion}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{SITE_CONFIG.exactSizeBytes}</span>
              <span aria-hidden="true">·</span>
              <span>{isBn ? 'ডেস্কটপ ও মোবাইল কনসোল' : 'Desktop & Mobile WebUI'}</span>
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317]">
                {(['en', 'bn'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLang(code)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      lang === code
                        ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {code === 'en' ? 'EN' : 'বাংলা'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => onChangeTheme(isDarkActive ? 'light' : 'dark')}
                aria-label={isBn ? 'থিম পরিবর্তন করুন' : 'Toggle theme'}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500/40 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isDarkActive ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                <span>{isDarkActive ? (isBn ? 'লাইট' : 'Light') : (isBn ? 'ডার্ক' : 'Dark')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.12]"
                style={{ fontSize: 'clamp(2.1rem, 3.7vw, 3.35rem)' }}
              >
                {isBn
                  ? 'আপনার Tenda F6 রাউটারের জন্য আধুনিক ডেস্কটপ ও মোবাইল ফার্মওয়্যার'
                  : 'Modernize Your Tenda F6 Router with a Dual-View Firmware Console'}
              </h1>

              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {isBn
                  ? 'পুরনো জটিল ইন্টারফেস বদলে দিন দ্রুত, রেসপনসিভ এবং বাংলা-ইংরেজি সমর্থিত ড্যাশবোর্ডে। কেনার আগেই নিচের লাইভ সিমুলেটরে মোবাইল ও ডেস্কটপ ভিউ আলাদাভাবে চালিয়ে প্রতিটি ফাংশন যাচাই করে নিন।'
                  : 'Replace the dated stock WebUI with a responsive dark and light administration console featuring real-time QoS speed control, Bengali and English support, Wi-Fi QR sharing, and a dedicated mobile menu. Inspect every screen in Desktop or Mobile view below before purchasing.'}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => scrollToSection('simulator')}
                  className="rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-6 py-3 text-sm font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isBn ? 'লাইভ সিমুলেশন চালু করুন' : 'Launch Live Simulator'}
                </button>
                <button
                  type="button"
                  onClick={() => scrollToSection('pricing')}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B1317] hover:border-teal-500/50 px-5 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isBn ? 'মূল্য ও লাইসেন্স দেখুন' : 'View Pricing & Order'}
                </button>
              </div>
            </div>

            {/* Hero Hardware Photography */}
            <div className="lg:col-span-6">
              <div className="h-full min-h-[260px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-br from-slate-100 to-teal-50/40 dark:from-[#0B1317] dark:to-[#09181A] overflow-hidden relative flex items-center justify-center">
                <Router className="h-12 w-12 text-teal-600/30 dark:text-teal-400/20 absolute" aria-hidden="true" />
                <img
                  src={TENDA_F6_HERO_IMG}
                  alt={
                    isBn
                      ? 'Tenda F6 ৪-অ্যান্টেনা ওয়্যারলেস রাউটার'
                      : 'Tenda F6 4-antenna wireless N300 router'
                  }
                  referrerPolicy="no-referrer"
                  className="relative z-10 w-full h-full object-cover object-center"
                />
              </div>
            </div>
          </div>

          {/* 4-Column Hardware Proof Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                val: SITE_CONFIG.exactSizeBytes,
                label: isBn ? 'সঠিক ফ্ল্যাশ ফিট (.bin)' : 'Exact Flash Fit (.bin)',
              },
              {
                val: '12',
                label: isBn ? 'নতুন তৈরি WebUI পেজ' : 'Rebuilt WebUI Pages',
              },
              {
                val: 'EN / বাংলা',
                label: isBn ? 'সম্পূর্ণ দ্বিভাষিক মেনু' : 'Native Bilingual Console',
              },
              {
                val: 'RTK0 / cs6c',
                label: isBn ? 'বুটলোডার চেকসাম যাচাইকৃত' : 'Bootloader CRC Verified',
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] px-4 py-3.5"
              >
                <div className="font-mono text-lg font-bold tabular-nums text-teal-700 dark:text-teal-400">
                  {item.val}
                </div>
                <div className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  {item.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Section 2: Interactive Dual-View Firmware Simulator */}
        <section id="simulator" className="py-10 lg:py-14 border-t border-slate-200/80 dark:border-slate-800/80 space-y-5">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isBn
                ? '01. লাইভ ফার্মওয়্যার সিমুলেটর (ডেস্কটপ ও মোবাইল ভিউ)'
                : '01. Interactive Live Firmware Simulator'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {isBn
                ? 'উপরের বাটন থেকে Desktop View অথবা Mobile View বেছে নিন। প্রতিটি মেনু, QoS স্পিড কন্ট্রোল, ডিভাইস ব্লক, কুইক সেটআপ উইজার্ড এবং মোবাইলের More মেনু সরাসরি ক্লিক করে পরীক্ষা করুন।'
                : 'Switch between the full 1280px Desktop View and 390px Mobile View above the frame. Click through live QoS bandwidth limits, Wi-Fi QR codes, Quick Setup, and the mobile bottom navigation menu.'}
            </p>
          </div>

          <DeviceSimulatorStage
            lang={lang}
            onChangeLang={onChangeLang}
            onRequestPurchase={() => scrollToSection('pricing')}
          />
        </section>

        {/* Section 3: Core Capabilities & Hardware Architecture */}
        <section id="features" className="py-10 lg:py-14 border-t border-slate-200/80 dark:border-slate-800/80 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isBn
                ? '02. ফার্মওয়্যারের মূল সুবিধাসমূহ ও হার্ডওয়্যার নিরাপত্তা'
                : '02. Core Capabilities & Binary Integrity'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {isBn
                ? 'আসল রাউটারের সিগন্যাল ও হার্ডওয়্যার ড্রাইভার অক্ষুণ্ণ রেখে শুধুমাত্র ইউজার ইন্টারফেসকে আধুনিক করা হয়েছে।'
                : 'Engineered specifically for the Tenda F6 V5 memory map so stock wireless RF stability and router throughput remain unaffected.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 space-y-2.5">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {isBn
                  ? '০১. রিয়েল-টাইম ডাউনলোড/আপলোড গতি ও QoS নিয়ন্ত্রণ'
                  : '01. Real-Time WAN Speed Telemetry & Per-Device QoS'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn
                  ? 'স্ট্যাটাস ড্যাশবোর্ডে রাউটারের আসল ডাউনলোড ও আপলোড স্পিড দেখা যায়—কোনো ভুয়া অ্যানিমেশন নয়। কোন ডিভাইস কত KB/s ব্যবহার করছে তা দেখে সাথে সাথে স্পিড লিমিট সেট করুন অথবা ১-ক্লিকে ব্ল্যাকলিস্টে পাঠান।'
                  : 'Status telemetry and bandwidth monitors read actual /goform/getStatus and /goform/getQos payloads with zero simulated idle jitter. Search attached devices, edit custom local nicknames, apply speed caps, or block unknown MAC addresses directly.'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400">
                <Smartphone className="h-4 w-4" />
                <span className="text-xs font-semibold">
                  {isBn ? 'মোবাইল-প্রথম ডিজাইন' : 'Touch-Ready Layout'}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? '০২. নিখুঁত মোবাইল নেভিগেশন' : '02. Dedicated Mobile Bar & More Sheet'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn
                  ? 'ফোন থেকে লগইন করলে ডেস্কটপ সাইডবারের বদলে নিচে ফিক্সড ট্যাব বার এবং ভাসমান More মেনু ওপেন হয়, যেখান থেকে কুইক সেটআপ ও রিবুট এক ট্যাপেই করা যায়।'
                  : 'On phones, a thumb-friendly 5-tab bar and floating More sheet surface repeating modes, parental controls, Quick Setup, and reboot controls cleanly.'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 space-y-2.5">
              <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400">
                <Globe className="h-4 w-4" />
                <span className="text-xs font-semibold">
                  {isBn ? 'বহুভাষিক ও থিম' : 'Localization & Themes'}
                </span>
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {isBn ? '০৩. বাংলা ভাষা ও ডার্ক/লাইট মোড' : '03. Instant Bengali/English & Dark Mode'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn
                  ? 'রিয়েল-টাইমে ইংরেজি ও বাংলা ভাষা পরিবর্তনের পাশাপাশি লাইট, ডার্ক ও সিস্টেম-অটো থিম সেভ থাকে।'
                  : 'Switch smoothly between English and Bengali across login, dashboard, and system tools, paired with Light, Dark, and Auto OS theme modes.'}
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
              <div className="sm:col-span-7 p-6 flex flex-col justify-center space-y-2.5">
                <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400">
                  <ShieldCheck className="h-4 w-4" />
                  <span className="text-xs font-semibold">
                    {isBn ? 'ফ্ল্যাশ নিরাপত্তা যাচাইকৃত' : 'Hardware Partition Safety'}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                  {isBn
                    ? '০৪. অরিজিনাল Tenda F6 V5 (RTL8196E) বাইনারি স্ট্রাকচার'
                    : '04. Stock Tenda F6 V5 Partition Alignment'}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {isBn
                    ? 'মোট সাইজ ৯৫৮,৪৬৪ বাইট; আসল eCos কার্নেল ও ওয়্যারলেস ক্যালিব্রেশন স্পর্শ করা হয়নি। সাধারণ স্টক WebUI থেকেই নিরাপদে ফ্ল্যাশ করা যায়।'
                    : 'Only the GoAhead websRomPageIndex region is repacked inside the exact 958,464-byte RTK0 image, leaving the kernel, Wi-Fi MIB calibration, and post-web sections intact.'}
                </p>
              </div>
              <div className="sm:col-span-5 bg-slate-50 dark:bg-[#070C0F] p-5 flex flex-col justify-center space-y-2.5 border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">{isBn ? 'মোট ফ্ল্যাশ সাইজ' : 'Flash Image Size'}</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">958,464 B</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">{isBn ? 'RTK0 চেকসাম' : 'RTK0 Header CRC'}</span>
                  <span className="font-mono font-semibold tabular-nums text-teal-700 dark:text-teal-400">{SITE_CONFIG.rtkCrcHex}</span>
                </div>
                <div className="flex items-center justify-between py-1.5 border-b border-slate-200/80 dark:border-slate-800">
                  <span className="text-slate-500 dark:text-slate-400">{isBn ? 'cs6c Sum16' : 'cs6c Sum16 Check'}</span>
                  <span className="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">0x0000 OK</span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-500 dark:text-slate-400">{isBn ? 'Wi-Fi ও কার্নেল' : 'MIPS Kernel & RF'}</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">{isBn ? 'অপরিবর্তিত' : 'Untouched'}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Firmware Package & Direct Order */}
        <section id="pricing" className="py-10 lg:py-14 border-t border-slate-200/80 dark:border-slate-800/80 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isBn
                ? '03. ফার্মওয়্যার মূল্য ও ডাইরেক্ট অর্ডার'
                : '03. Firmware Packages & Direct Order'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {isBn
                ? 'সিমুলেটরে সব ফাংশন দেখে সন্তুষ্ট হলে নিচের ফর্মটি পূরণ করে ফ্ল্যাশ-রেডি ফার্মওয়্যার ফাইলটি সংগ্রহ করুন।'
                : 'Once you have explored the desktop and mobile simulator, submit your contact info below to receive the flash-ready firmware package.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Single Package Card */}
            <div className="lg:col-span-6 rounded-2xl border border-teal-600 dark:border-teal-500 p-6 sm:p-7 flex flex-col justify-between space-y-6 bg-white dark:bg-[#0B1317]">
              <div className="space-y-5">
                <div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                    {isBn ? 'Single Router License' : singlePkg.nameEn}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                    {isBn ? singlePkg.summaryBn : singlePkg.summaryEn}
                  </p>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-4xl font-bold tabular-nums text-slate-900 dark:text-slate-50">
                    {isBn ? singlePkg.priceLabelBn : singlePkg.priceBdt}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    {isBn ? '· এককালীন পেমেন্ট (৳150)' : '· One-time license (150 BDT)'}
                  </span>
                </div>

                <ul className="space-y-3 pt-4 border-t border-slate-200/80 dark:border-slate-800">
                  {(isBn ? singlePkg.itemsBn : singlePkg.itemsEn).map((line) => (
                    <li key={line} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                      <Check className="h-4 w-4 text-teal-600 dark:text-teal-400 shrink-0 mt-1" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => scrollToSection('order-form')}
                className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isBn ? 'অর্ডার ফর্ম পূরণ করুন' : 'Proceed to Order'}
              </button>
            </div>

            {/* Order Request Form */}
            <form
              id="order-form"
              onSubmit={handleOrderSubmit}
              className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 sm:p-7 space-y-4"
            >
              <div>
                <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                  {isBn ? 'অর্ডার ও ডেলিভারি অনুরোধ' : 'Request Firmware Package'}
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'Single Router License (১৫০ টাকা) — তথ্য দিলে অর্ডার রেফারেন্স তৈরি হবে।'
                    : 'Single Router License (৳150) — Fill in your details to generate an order reference.'}
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="buyerName" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {isBn ? 'আপনার নাম' : 'Your Name'}
                  </label>
                  <input
                    id="buyerName"
                    type="text"
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder={isBn ? 'যেমন: রাশেদ আহমেদ' : 'e.g. Alex Rahman'}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070C0F] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label htmlFor="buyerContact" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {isBn ? 'হোয়াটসঅ্যাপ / মোবাইল / ইমেইল' : 'WhatsApp / Phone / Email'}
                  </label>
                  <input
                    id="buyerContact"
                    type="text"
                    value={buyerContact}
                    onChange={(e) => setBuyerContact(e.target.value)}
                    placeholder={isBn ? '017XXXXXXXX বা email' : '+8801XXXXXXXXX or email'}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070C0F] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label htmlFor="buyerNote" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {isBn ? 'কাস্টম নোট (ঐচ্ছিক)' : 'Notes (Optional)'}
                  </label>
                  <textarea
                    id="buyerNote"
                    rows={2}
                    value={buyerNote}
                    onChange={(e) => setBuyerNote(e.target.value)}
                    placeholder={
                      isBn
                        ? 'কাস্টম Wi-Fi নাম বা ISP ব্র্যান্ডিং চাইলে লিখুন'
                        : 'Mention custom default SSID or ISP branding request'
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#070C0F] px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2.5 text-sm font-semibold text-white dark:text-slate-950 transition-colors cursor-pointer"
              >
                {isBn ? 'অর্ডার সামারি তৈরি করুন' : 'Create Order Summary'}
              </button>

              {orderRef && (
                <div className="rounded-xl border border-teal-500/35 bg-teal-50/70 dark:bg-teal-500/10 p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-teal-900 dark:text-teal-200">
                    <span>{isBn ? 'অর্ডার রেফারেন্স প্রস্তুত' : 'Order Reference Ready'}</span>
                    <span className="font-mono tabular-nums">{orderRef.refId}</span>
                  </div>
                  <pre className="text-[11px] font-mono text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
                    {orderRef.summary}
                  </pre>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCopySummary}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#070C0F] border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>
                        {copiedSummary
                          ? isBn
                            ? 'কপি হয়েছে'
                            : 'Copied'
                          : isBn
                            ? 'সামারি কপি করুন'
                            : 'Copy Summary'}
                      </span>
                    </button>
                    <a
                      href={`https://wa.me/${SITE_CONFIG.seller.whatsappNumber}?text=${encodeURIComponent(orderRef.summary)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 dark:bg-teal-500 px-3 py-1.5 text-xs font-semibold text-white dark:text-slate-950"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{isBn ? 'হোয়াটসঅ্যাপে পাঠান' : 'Send via WhatsApp'}</span>
                    </a>
                    <a
                      href={`mailto:${SITE_CONFIG.seller.supportEmail}?subject=${encodeURIComponent(`Tenda F6 Firmware Order ${orderRef.refId}`)}&body=${encodeURIComponent(orderRef.summary)}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#070C0F] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>{isBn ? 'ইমেইল' : 'Email'}</span>
                    </a>
                  </div>
                </div>
              )}
              <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Contact Me
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-400">
                  <a
                    href={`https://wa.me/${SITE_CONFIG.seller.whatsappNumber}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-400 font-mono"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    <span>WhatsApp: {SITE_CONFIG.seller.whatsappDisplay}</span>
                  </a>
                  <a
                    href={`mailto:${SITE_CONFIG.seller.supportEmail}`}
                    className="inline-flex items-center gap-1.5 hover:text-teal-600 dark:hover:text-teal-400 font-mono"
                  >
                    <Mail className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                    <span>Email: {SITE_CONFIG.seller.supportEmail}</span>
                  </a>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* Section 5: Step-by-Step Firmware Flashing Guide */}
        <section id="flash-guide" className="py-10 lg:py-14 border-t border-slate-200/80 dark:border-slate-800/80 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isBn
                ? '04. ফার্মওয়্যার ফ্ল্যাশ করার প্রক্রিয়া (ধাপে ধাপে)'
                : '04. How to Flash the Firmware (Step by Step)'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {isBn
                ? 'কোনো বাড়তি টুল বা কেবল কনফিগারেশন ছাড়াই আপনার আসল Tenda F6 (V5) রাউটারের স্টক কনসোল থেকে নিচের ৪টি ধাপ অনুসরণ করে ১ মিনিটেই ফ্ল্যাশ করতে পারবেন।'
                : 'No programmer or TFTP tool is required. Follow these four steps inside your stock Tenda F6 (V5) web interface to upgrade safely in under a minute.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Step 1 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                  {isBn ? 'ধাপ ০১' : 'Step 01'}
                </span>
                <span className="font-mono">192.168.0.1 / tendawifi.com</span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'রাউটার অ্যাডমিন প্যানেলে লগইন' : 'Connect & Open Router Admin'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn ? (
                  <>
                    আপনার ফোন বা পিসি রাউটারের Wi-Fi বা LAN পোর্টে সংযুক্ত করে ব্রাউজারে{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
                      192.168.0.1
                    </mark>{' '}
                    অথবা{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
                      tendawifi.com
                    </mark>{' '}
                    লিখে প্রবেশ করুন এবং লগইন পাসওয়ার্ড দিন।
                  </>
                ) : (
                  <>
                    Connect your computer or phone to the Tenda F6 via Wi-Fi or Ethernet, open{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
                      192.168.0.1
                    </mark>{' '}
                    or{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-teal-800 dark:text-teal-300">
                      tendawifi.com
                    </mark>{' '}
                    in a browser, and sign in.
                  </>
                )}
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                  {isBn ? 'ধাপ ০২' : 'Step 02'}
                </span>
                <span className="font-mono">Administration → System Info</span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'অ্যাডমিনিস্ট্রেশন ও হার্ডওয়্যার ভার্সন যাচাই' : 'Verify V5 Hardware Version'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn ? (
                  <>
                    বাম মেনু থেকে{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Administration
                    </mark>{' '}
                    অপশনে ক্লিক করুন। পেজের নিচে{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Firmware Version
                    </mark>{' '}
                    ঘরে{' '}
                    <span className="font-mono text-xs font-semibold">V12.02.01.xx</span> লেখা আছে কিনা দেখে নিন (এটি Tenda F6 V5 নির্দেশ করে)।
                  </>
                ) : (
                  <>
                    Open{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Administration
                    </mark>{' '}
                    from the left menu and verify under{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Firmware Version
                    </mark>{' '}
                    that your stock build begins with{' '}
                    <span className="font-mono text-xs font-semibold">V12.02.01.xx</span> (Tenda F6 V5).
                  </>
                )}
              </p>
            </div>

            {/* Step 3 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                  {isBn ? 'ধাপ ০৩' : 'Step 03'}
                </span>
                <span className="font-mono">Firmware Upgrade → Local → Browse</span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'প্যাচড .bin ফাইল সিলেক্ট ও আপলোড' : 'Select Local .bin Firmware File'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn ? (
                  <>
                    একই{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Administration
                    </mark>{' '}
                    পেজে{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Firmware Upgrade
                    </mark>{' '}
                    সেকশনে যান। সেখানে{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Local
                    </mark>{' '}
                    অপশন বা{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Browse / Choose File
                    </mark>{' '}
                    বাটনে ক্লিক করে আমাদের দেওয়া <span className="font-mono text-xs font-semibold">.bin</span> ফাইলটি সিলেক্ট করুন।
                  </>
                ) : (
                  <>
                    Stay inside{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Administration
                    </mark>{' '}
                    and scroll to{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Firmware Upgrade
                    </mark>
                    . Click{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Local
                    </mark>{' '}
                    (or{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      Browse
                    </mark>
                    ) and select the delivered <span className="font-mono text-xs font-semibold">.bin</span> file.
                  </>
                )}
              </p>
            </div>

            {/* Step 4 */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                  {isBn ? 'ধাপ ০৪' : 'Step 04'}
                </span>
                <span className="font-mono">OK / Upgrade → Reboot (~60s)</span>
              </div>
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {isBn ? 'কনফার্ম, রিবুট ও ক্যাশ রিফ্রেশ' : 'Confirm Upgrade & Refresh Browser'}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {isBn ? (
                  <>
                    পপ-আপ এলে{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      OK
                    </mark>{' '}
                    ক্লিক করুন এবং প্রায় ৬০ সেকেন্ড রাউটার রিবুট হওয়া পর্যন্ত অপেক্ষা করুন (পাওয়ার বন্ধ করবেন না)। রিবুট শেষে ব্রাউজারে হার্ড রিফ্রেশ (
                    <span className="font-mono text-xs font-semibold">Ctrl + F5</span>) দিলেই নতুন কনসোল চালু হয়ে যাবে।
                  </>
                ) : (
                  <>
                    Click{' '}
                    <mark className="rounded bg-teal-500/15 px-1.5 py-0.5 font-semibold text-teal-800 dark:text-teal-300">
                      OK
                    </mark>{' '}
                    to start flashing and wait ~60 seconds without unplugging power. Once the router finishes rebooting, run a hard refresh (
                    <span className="font-mono text-xs font-semibold">Ctrl + F5</span>) on{' '}
                    <span className="font-mono text-xs font-semibold">192.168.0.1</span> to load the new UI.
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/35 bg-amber-50/70 dark:bg-amber-500/[0.08] px-5 py-4 text-xs sm:text-sm text-slate-800 dark:text-amber-100 leading-relaxed">
            <strong className="font-semibold">
              {isBn ? 'গুরুত্বপূর্ণ সতর্কতা:' : 'Important Flashing Notice:'}
            </strong>{' '}
            {isBn
              ? 'ফ্ল্যাশ চলাকালীন ৬০ সেকেন্ড রাউটারের পাওয়ার প্লাগ বা কেবল খুলবেন না। সম্ভব হলে LAN কেবল দিয়ে আপগ্রেড করুন এবং কেবল V5 (V12.02.01.xx) মডেলের জন্যই এই ফাইল ব্যবহার করুন।'
              : 'Do not turn off power or unplug the Ethernet cable during the 60-second upgrade progress bar. Prefer a wired LAN connection when flashing, and ensure your label confirms V5 hardware.'}
          </div>
        </section>

        {/* Section 6: FAQ */}
        <section id="faq" className="py-10 lg:py-14 border-t border-slate-200/80 dark:border-slate-800/80 space-y-5">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isBn ? '05. সাধারণ প্রশ্নোত্তর' : '05. Frequently Asked Questions'}
            </h2>
          </div>

          <div className="space-y-2.5 max-w-3xl">
            {faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left text-sm font-semibold text-slate-900 dark:text-slate-100 cursor-pointer"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-teal-500' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 7: Contact Me */}
        <section id="contact" className="py-10 lg:py-14 border-t border-slate-200/80 dark:border-slate-800/80 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {isBn ? '06. Contact Me (সরাসরি যোগাযোগ)' : '06. Contact Me'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {isBn
                ? 'ফার্মওয়্যার অর্ডার, ফ্ল্যাশ সংক্রান্ত সহায়তা বা কাস্টম ব্র্যান্ডিংয়ের জন্য সরাসরি নিচের WhatsApp অথবা ইমেইলে যোগাযোগ করুন।'
                : 'Reach out directly via WhatsApp or Email for instant Single Router License delivery, flashing assistance, or custom router inquiries.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl">
            {/* WhatsApp Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-semibold">
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp</span>
                </div>
                <div className="font-mono text-lg sm:text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {SITE_CONFIG.seller.whatsappDisplay}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'দ্রুত অর্ডার ও লাইভ সাপোর্টের জন্য WhatsApp-এ মেসেজ দিন।'
                    : 'Fastest channel for firmware .bin delivery and setup support.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://wa.me/${SITE_CONFIG.seller.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{isBn ? 'হোয়াটসঅ্যাপে মেসেজ দিন' : 'Message on WhatsApp'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyContact('wa', SITE_CONFIG.seller.whatsappDisplay)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070C0F] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500/40 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>
                    {copiedField === 'wa'
                      ? isBn
                        ? 'কপি হয়েছে'
                        : 'Copied'
                      : isBn
                        ? 'নম্বর কপি করুন'
                        : 'Copy Number'}
                  </span>
                </button>
              </div>
            </div>

            {/* Email Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1317] p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-teal-700 dark:text-teal-400 text-xs font-semibold">
                  <Mail className="h-4 w-4" />
                  <span>Email</span>
                </div>
                <div className="font-mono text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 break-all">
                  {SITE_CONFIG.seller.supportEmail}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isBn
                    ? 'ইমেইলের মাধ্যমে .bin ফাইল ও অর্ডার তথ্য নিতে মেইল করুন।'
                    : 'Send order inquiries, custom SSID requests, or support questions.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${SITE_CONFIG.seller.supportEmail}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 dark:bg-teal-500 dark:hover:bg-teal-400 px-4 py-2 text-xs font-semibold text-white dark:text-slate-950 transition-colors whitespace-nowrap"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{isBn ? 'ইমেইল পাঠান' : 'Send Email'}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopyContact('email', SITE_CONFIG.seller.supportEmail)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#070C0F] px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-teal-500/40 cursor-pointer"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>
                    {copiedField === 'email'
                      ? isBn
                        ? 'কপি হয়েছে'
                        : 'Copied'
                      : isBn
                        ? 'ইমেইল কপি করুন'
                        : 'Copy Email'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200/90 dark:border-slate-800/80 bg-white/70 dark:bg-[#070C0F]/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="font-display font-bold text-slate-900 dark:text-slate-100">
              {SITE_CONFIG.brandName}
            </span>
            <span aria-hidden="true">·</span>
            <span>{SITE_CONFIG.productModel}</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href={`https://wa.me/${SITE_CONFIG.seller.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-teal-600 dark:hover:text-teal-400 font-mono"
            >
              WhatsApp: {SITE_CONFIG.seller.whatsappDisplay}
            </a>
            <a
              href={`mailto:${SITE_CONFIG.seller.supportEmail}`}
              className="hover:text-teal-600 dark:hover:text-teal-400 font-mono"
            >
              {SITE_CONFIG.seller.supportEmail}
            </a>
            <button
              type="button"
              onClick={() => scrollToSection('simulator')}
              className="hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer"
            >
              {isBn ? 'লাইভ ডেমো' : 'Simulator'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('pricing')}
              className="hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer"
            >
              {isBn ? 'প্যাকেজ' : 'Pricing'}
            </button>
            <button
              type="button"
              onClick={() => onChangeLang(isBn ? 'en' : 'bn')}
              className="hover:text-teal-600 dark:hover:text-teal-400 cursor-pointer"
            >
              {isBn ? 'English' : 'বাংলা'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
