import { LanguageCode, NavSection } from '../types/router';

export interface Translations {
  nav: Record<NavSection, string>;
  navGroups: {
    overview: string;
    network: string;
    system: string;
  };
  subtitles: Record<NavSection, string>;
  actions: {
    quickSetup: string;
    saveChanges: string;
    discard: string;
    rebootRouter: string;
    logout: string;
    pauseHomeInternet: string;
    resumeHomeInternet: string;
    cancel: string;
    confirm: string;
    done: string;
    close: string;
    apply: string;
    back: string;
    next: string;
  };
  sidebar: {
    routerOnline: string;
    uptimeLabel: string;
  };
  header: {
    wanConnected: string;
    wanPaused: string;
  };
  status: {
    networkStatusLabel: string;
    heroHealthy: string;
    heroPaused: string;
    healthScore: string;
    download: string;
    upload: string;
    connectedDevices: string;
    publicIp: string;
    realtimeTraffic: string;
    systemLoad: string;
    liveNetworkMap: string;
    gamerMode: string;
    networkShield: string;
    intruderAlert: string;
    speedTestTitle: string;
    runSpeedTest: string;
    testingSpeed: string;
    ping: string;
    guestQrQuick: string;
    interfaceDetails: string;
    inspectFirmware: string;
  };
  common: {
    enabled: string;
    disabled: string;
    connected: string;
    disconnected: string;
    online: string;
    blocked: string;
    all: string;
    remove: string;
    resetFilters: string;
  };
  confirmations: {
    saveCriticalTitle: string;
    saveCriticalBody: string;
    factoryResetTitle: string;
    factoryResetBody: string;
    restoreTitle: string;
    restoreBody: string;
    pauseHomeTitle: string;
    pauseHomeBody: string;
  };
  alerts: {
    newDevicePrefix: string;
    allow: string;
    block: string;
    dismiss: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, Translations> = {
  en: {
    nav: {
      status: 'Dashboard',
      internet: 'Internet Settings',
      wireless: 'Wireless Setting',
      bandwidth: 'Bandwidth Control (QoS)',
      repeating: 'Wireless Repeating',
      parental: 'Parental Control',
      advanced: 'Advanced',
      administration: 'System Management',
    },
    navGroups: {
      overview: 'OVERVIEW',
      network: 'NETWORK',
      system: 'SYSTEM',
    },
    subtitles: {
      status: 'Live overview of your network',
      internet: 'Choose how your router connects to your provider',
      wireless: 'Tune Wi-Fi for speed, range and security',
      bandwidth: 'Prioritize devices and cap speeds',
      repeating: 'Bridge or extend upstream wireless networks',
      parental: 'Schedule device access and filter sites',
      advanced: 'IPv6, NAT, port forwarding, and diagnostics',
      administration: 'Firmware inspector, backups, logs, and LAN IP',
    },
    actions: {
      quickSetup: 'Quick Setup',
      saveChanges: 'Save & Apply',
      discard: 'Discard',
      rebootRouter: 'Reboot',
      logout: 'Logout',
      pauseHomeInternet: 'Pause Internet',
      resumeHomeInternet: 'Resume Internet',
      cancel: 'Cancel',
      confirm: 'Confirm',
      done: 'Done',
      close: 'Close',
      apply: 'Apply & Connect',
      back: 'Back',
      next: 'Next',
    },
    sidebar: {
      routerOnline: 'Router online',
      uptimeLabel: 'Uptime',
    },
    header: {
      wanConnected: 'WAN connected',
      wanPaused: 'WAN paused',
    },
    status: {
      networkStatusLabel: 'Network status',
      heroHealthy: 'Everything is running perfectly',
      heroPaused: 'Whole-home internet is paused',
      healthScore: 'Health score',
      download: 'Download',
      upload: 'Upload',
      connectedDevices: 'Connected devices',
      publicIp: 'Public IP',
      realtimeTraffic: 'Real-time traffic',
      systemLoad: 'System load',
      liveNetworkMap: 'Live network map',
      gamerMode: 'Gamer Mode',
      networkShield: 'Network Shield',
      intruderAlert: 'Intruder Alert',
      speedTestTitle: 'WAN Speed Test',
      runSpeedTest: 'Run Speed Test',
      testingSpeed: 'Measuring...',
      ping: 'Ping',
      guestQrQuick: 'Guest Wi-Fi QR',
      interfaceDetails: 'Interface & System Details',
      inspectFirmware: 'Inspect Firmware Binary',
    },
    common: {
      enabled: 'Enabled',
      disabled: 'Disabled',
      connected: 'Connected',
      disconnected: 'Disconnected',
      online: 'online',
      blocked: 'Blocked',
      all: 'All',
      remove: 'Remove',
      resetFilters: 'Reset Filters',
    },
    confirmations: {
      saveCriticalTitle: 'Apply Network Changes?',
      saveCriticalBody:
        'Changing WAN mode or LAN IP address may temporarily disconnect active devices and reload the admin gateway.',
      factoryResetTitle: 'Restore Factory Defaults?',
      factoryResetBody:
        'All custom Wi-Fi passwords, port forwarding rules, bandwidth caps, and parental schedules will be erased.',
      restoreTitle: 'Restore Backup Configuration?',
      restoreBody:
        'Applying this backup file will overwrite your current router settings and reconnect clients.',
      pauseHomeTitle: 'Pause Whole-Home Internet?',
      pauseHomeBody:
        'All wired and wireless clients will immediately lose internet access until you tap Resume Internet.',
    },
    alerts: {
      newDevicePrefix: 'New device connected:',
      allow: 'Allow',
      block: 'Block',
      dismiss: 'Dismiss',
    },
  },
  bn: {
    nav: {
      status: 'ড্যাশবোর্ড',
      internet: 'ইন্টারনেট সেটিংস',
      wireless: 'ওয়্যারলেস ম্যাট্রিক্স',
      bandwidth: 'ব্যান্ডউইথ কন্ট্রোল (QoS)',
      repeating: 'ওয়্যারলেস রিপিটার',
      parental: 'প্যারেন্টাল কন্ট্রোল',
      advanced: 'অ্যাডভান্সড',
      administration: 'সিস্টেম ম্যানেজমেন্ট',
    },
    navGroups: {
      overview: 'ওভারভিউ',
      network: 'নেটওয়ার্ক',
      system: 'সিস্টেম',
    },
    subtitles: {
      status: 'আপনার নেটওয়ার্কের লাইভ অবস্থা',
      internet: 'ISP-র সাথে রাউটারের সংযোগ নির্ধারণ করুন',
      wireless: 'গতি, রেঞ্জ ও নিরাপত্তার জন্য Wi-Fi টিউন করুন',
      bandwidth: 'ডিভাইস প্রায়োরিটি ও স্পিড সীমা ঠিক করুন',
      repeating: 'অন্য Wi-Fi রিপিট বা ব্রিজ করুন',
      parental: 'ডিভাইসের সময়সূচি ও সাইট ব্লক করুন',
      advanced: 'IPv6, NAT, পোর্ট ফরোয়ার্ডিং ও ডায়াগনস্টিক',
      administration: 'ফার্মওয়্যার, ব্যাকআপ, লগ ও LAN সেটিংস',
    },
    actions: {
      quickSetup: 'কুইক সেটআপ',
      saveChanges: 'সেভ ও অ্যাপ্লাই',
      discard: 'বাতিল',
      rebootRouter: 'রিবুট',
      logout: 'লগআউট',
      pauseHomeInternet: 'ইন্টারনেট পজ',
      resumeHomeInternet: 'ইন্টারনেট চালু করুন',
      cancel: 'বাতিল',
      confirm: 'নিশ্চিত করুন',
      done: 'সম্পন্ন',
      close: 'বন্ধ করুন',
      apply: 'সেটআপ সম্পন্ন করুন',
      back: 'পেছনে',
      next: 'পরবর্তী',
    },
    sidebar: {
      routerOnline: 'রাউটার অনলাইন',
      uptimeLabel: 'আপটাইম',
    },
    header: {
      wanConnected: 'WAN সংযুক্ত',
      wanPaused: 'WAN পজড',
    },
    status: {
      networkStatusLabel: 'নেটওয়ার্ক অবস্থা',
      heroHealthy: 'সবকিছু নিখুঁতভাবে চলছে',
      heroPaused: 'পুরো বাসার ইন্টারনেট পজ করা',
      healthScore: 'হেলথ স্কোর',
      download: 'ডাউনলোড',
      upload: 'আপলোড',
      connectedDevices: 'সংযুক্ত ডিভাইস',
      publicIp: 'পাবলিক IP',
      realtimeTraffic: 'রিয়েল-টাইম ট্রাফিক',
      systemLoad: 'সিস্টেম লোড',
      liveNetworkMap: 'লাইভ নেটওয়ার্ক ম্যাপ',
      gamerMode: 'গেমার মোড',
      networkShield: 'নেটওয়ার্ক শিল্ড',
      intruderAlert: 'অনুপ্রবেশ অ্যালার্ট',
      speedTestTitle: 'ইন্টারনেট স্পিড টেস্ট',
      runSpeedTest: 'স্পিড টেস্ট করুন',
      testingSpeed: 'মাপা হচ্ছে...',
      ping: 'পিং',
      guestQrQuick: 'গেস্ট Wi-Fi QR',
      interfaceDetails: 'ইন্টারফেস ও সিস্টেম তথ্য',
      inspectFirmware: 'ফার্মওয়্যার (.bin) যাচাই',
    },
    common: {
      enabled: 'চালু',
      disabled: 'বন্ধ',
      connected: 'সংযুক্ত',
      disconnected: 'বিচ্ছিন্ন',
      online: 'অনলাইন',
      blocked: 'ব্লকড',
      all: 'সব',
      remove: 'মুছুন',
      resetFilters: 'ফিল্টার রিসেট',
    },
    confirmations: {
      saveCriticalTitle: 'নেটওয়ার্ক পরিবর্তন নিশ্চিত করবেন?',
      saveCriticalBody:
        'WAN মোড বা LAN IP পরিবর্তন করলে সংযুক্ত ডিভাইসগুলো সাময়িকভাবে বিচ্ছিন্ন হয়ে পুনরায় যুক্ত হবে।',
      factoryResetTitle: 'ফ্যাক্টরি রিসেট করতে চান?',
      factoryResetBody:
        'সব কাস্টম Wi-Fi পাসওয়ার্ড, পোর্ট ফরোয়ার্ডিং ও ব্যান্ডউইথ সীমা মুছে ফ্যাক্টরি সেটিংস ফিরে আসবে।',
      restoreTitle: 'ব্যাকআপ কনফিগারেশন রিস্টোর করবেন?',
      restoreBody:
        'এই ব্যাকআপ ফাইলটি লোড করলে বর্তমান সেটিংস মুছে যাবে এবং ব্যাকআপের সেটিংস চালু হবে।',
      pauseHomeTitle: 'পুরো বাসার ইন্টারনেট পজ করবেন?',
      pauseHomeBody:
        'আপনি পুনরায় চালু না করা পর্যন্ত বাসার সব wired ও Wi-Fi ডিভাইসের ইন্টারনেট বন্ধ থাকবে।',
    },
    alerts: {
      newDevicePrefix: 'নতুন ডিভাইস যুক্ত হয়েছে:',
      allow: 'অনুমতি দিন',
      block: 'ব্লক করুন',
      dismiss: 'বাদ দিন',
    },
  },
};
