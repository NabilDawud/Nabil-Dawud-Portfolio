import type { Localized } from "./types";

/** The day the text of the privacy page last changed. */
export const PRIVACY_DATE = "2026-12-29";

export interface PrivacySection {
  title: Localized;
  text: Localized<string[]>;
  links?: { label: Localized; href: string }[];
}

/** Every sentence says what the code does today. Change it together with the forms, the rate limiter, the cookie or the video uploader. */
export const privacySections: PrivacySection[] = [
  {
    title: { en: "When you write to me", ar: "عندما تراسلني" },
    text: {
      en: [
        "The contact form sends me your name, your email address, the subject and your message. It also sends your IP address, which helps me recognise spam.",
        "The CV form sends me your name, your email address, your organization if you give one, and why you are asking.",
        "Both arrive in my private inbox through Resend, an email service. I use them only to answer you. I don't sell them or use them for advertising.",
      ],
      ar: [
        "يرسل لي نموذج التواصل اسمك وبريدك الإلكتروني وموضوع رسالتك ونصها، ومعها عنوان IP الخاص بك ليساعدني على تمييز الرسائل المزعجة.",
        "ويرسل لي نموذج طلب السيرة الذاتية اسمك وبريدك الإلكتروني وجهة عملك إن كتبتها، وسبب الطلب.",
        "تصل الرسائل إلى بريدي الخاص عبر Resend، وهي خدمة لإرسال البريد. أستخدمها للرد عليك فقط، ولا أبيعها ولا أستخدمها في الإعلانات.",
      ],
    },
  },
  {
    title: { en: "When you visit the site", ar: "عندما تزور الموقع" },
    text: {
      en: [
        "There are no ads and no visitor tracking here. One cookie, and the same note in your browser's storage, remember whether you read the site in English or Arabic.",
        "The site runs on Vercel, which handles technical data such as your IP address to deliver the pages. When you send a form, Upstash counts requests from your IP address for a short time, to stop spam.",
      ],
      ar: [
        "لا توجد هنا إعلانات ولا تتبّع للزوار. ملف تعريف ارتباط (Cookie) واحد، ومعه ملاحظة مماثلة في ذاكرة متصفحك، يتذكران اللغة التي تقرأ بها الموقع.",
        "يعمل الموقع على Vercel، وهي تعالج بيانات تقنية مثل عنوان IP لتوصل لك الصفحات. وعندما ترسل نموذجاً، تعدّ خدمة Upstash الطلبات القادمة من عنوانك لفترة قصيرة، لمنع الرسائل المزعجة.",
      ],
    },
  },
  {
    title: { en: "My YouTube uploader", ar: "أداة رفع الفيديو إلى YouTube" },
    text: {
      en: [
        "VPS-YouTube-Uploader is a small tool that I made for myself. It uses YouTube API Services to upload my own videos to my own channel, and to manage their titles, covers and playlists.",
        "I am its only user. It keeps the access key of my channel on my own server, and it doesn't collect, store or share data about viewers or anyone else.",
        "Google's privacy policy applies to YouTube. Access can be taken back at any time in the Google account settings.",
      ],
      ar: [
        "VPS-YouTube-Uploader أداة صغيرة صنعتها لنفسي. تستخدم خدمات YouTube API لرفع فيديوهاتي إلى قناتي، ولإدارة عناوينها وأغلفتها وقوائم تشغيلها.",
        "أنا مستخدمها الوحيد. تحفظ مفتاح الوصول إلى قناتي على خادمي الخاص، ولا تجمع بيانات عن المشاهدين أو غيرهم ولا تخزنها ولا تشاركها.",
        "تنطبق سياسة خصوصية Google على YouTube، ويمكن إلغاء الوصول في أي وقت من إعدادات حساب Google.",
      ],
    },
    links: [
      { label: { en: "Google's privacy policy", ar: "سياسة خصوصية Google" }, href: "https://policies.google.com/privacy" },
      { label: { en: "Google account access", ar: "صلاحيات حساب Google" }, href: "https://myaccount.google.com/permissions" },
    ],
  },
  {
    title: { en: "Questions, or something to delete", ar: "سؤال، أو شيء تريد حذفه" },
    text: {
      en: ["Write to me through the contact page if you have a question, or if you want me to delete a message you sent."],
      ar: ["راسلني من صفحة التواصل إن كان لديك سؤال، أو إن أردت أن أحذف رسالة أرسلتها."],
    },
    links: [{ label: { en: "Contact", ar: "تواصل معي" }, href: "/contact" }],
  },
];
