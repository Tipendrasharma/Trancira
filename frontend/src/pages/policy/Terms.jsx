import React from "react";
import { Coins, ArrowsClockwise, LockKey, Scales } from "@phosphor-icons/react";
import LegalLayout from "./LegalLayout";
import LandingNavbar from "../../components/landing/LandingNavbar";

/* -------------------------------------------------------------------------
   FILL THESE IN. Anything in [square brackets] is a placeholder.
   Values marked (decide) are business decisions: set them to what you will
   actually honour, because this page is a promise to your customers.
   Change `effective` whenever the Terms change.
   ------------------------------------------------------------------------- */
const CO = {
  name: "Trancira",
  legalEntity: "[Registered company / proprietor name]",
  address: "[Registered office address, City, State, PIN, India]",
  supportEmail: "support@trancira.com",
  billingEmail: "billing@trancira.com",
  legalEmail: "legal@trancira.com",
  copyrightEmail: "copyright@trancira.com",
  grievanceName: "[Grievance Officer name]",
  grievanceEmail: "grievance@trancira.com",
  jurisdiction: "[City], India",
  effective: "December 25, 2026",

  freeMinutes: 30, // new-account free minutes
  maxUploadMb: 500,
  subscriptionRollover: "do not roll over to the next period", // (decide)
  payAsYouGoValidityMonths: 12, // (decide)
  graceDays: 3, // days after a failed renewal before downgrade (decide)
  priceNoticeDays: 30,
  refundWindowDays: 7, // first-purchase refund window (decide)
  refundUsagePercent: 10, // max % of minutes used to qualify (decide)
  renewalRefundHours: 48, // (decide)
  supportReplyDays: 3,
  exportDays: 30, // transcript export window after closure
  inactivityMonths: 12, // free accounts only
  liabilityFloorINR: "1,000",
  disputeDays: 30,
};

const SECTIONS = [
  {
    id: "agreement",
    title: "Agreement and eligibility",
    blocks: [
      { t: "p", text: `These Terms of Service (“Terms”) are a binding agreement between you and ${CO.legalEntity} (“${CO.name}”, “we”, “us”). They govern your use of the ${CO.name} website and transcription service (the “Service”). By creating an account or using the Service, you agree to these Terms and to our Privacy Policy. If you don’t agree, please don’t use the Service.` },
      { t: "p", text: `You must be at least 18 and legally able to enter a contract. If you use ${CO.name} for a company, you confirm that you have authority to bind it.` },
    ],
  },
  {
    id: "service",
    title: "What the Service does",
    blocks: [
      { t: "p", text: `${CO.name} turns spoken audio and video into text. You can upload a file (up to ${CO.maxUploadMb} MB) or submit a link such as a YouTube URL. We return a timestamped transcript that you can read, search, copy and export as SRT, VTT or TXT.` },
      { t: "ul", items: [
        "**Transcripts are automated.** They can contain mistakes, especially with names, accents, technical terms and noisy audio. Review them before you rely on them, and don’t use them as your only source for legal, medical, financial or safety decisions.",
        "**Keep your own copies.** The Service is not an archive. Export anything important.",
        "**Features change.** We may add, change or remove features. Features marked beta may be incomplete or change without notice.",
      ] },
    ],
  },
  {
    id: "account",
    title: "Your account",
    blocks: [
      { t: "ul", items: [
        "Give us accurate information and keep it up to date. You can sign up with email and a verification code, or with Google.",
        "Keep your password and sign-in methods secure. You are responsible for activity on your account.",
        "One account is for one person. Don’t share it or let others use your minutes.",
        `Tell us at ${CO.supportEmail} straight away if you think someone else has accessed your account.`,
      ] },
    ],
  },
  {
    id: "credits",
    title: "Credits and usage",
    blocks: [
      { t: "ul", items: [
        `**Credits are minutes.** They measure the length of audio or video we process. Every new account starts with ${CO.freeMinutes} free minutes.`,
        "**How minutes are used.** Minutes are deducted based on the duration of the media sent for AI transcription. When a video already has usable captions in its spoken language, we may use those instead, and no minutes are deducted.",
        "**If we fail, you don’t pay.** If a transcription fails because of an error on our side, we return the minutes to your balance.",
        `**Subscription minutes** are included for each billing period and ${CO.subscriptionRollover}. **Pay-as-you-go minutes** are valid for ${CO.payAsYouGoValidityMonths} months from purchase. **Free minutes** don’t expire while your account stays active.`,
        "**No cash value.** Minutes can’t be sold, transferred, or exchanged for money, and they belong to one account.",
        "**Fair use.** We may set reasonable limits, such as file size, number of simultaneous jobs and request rates, to keep the Service stable. We may restrict unusually heavy or automated use.",
      ] },
    ],
  },
  {
    id: "billing",
    title: "Plans, billing and renewal",
    blocks: [
      { t: "ul", items: [
        "**Prices and tax.** Prices are shown at checkout. Payments in INR are handled by Razorpay, and international payments in USD by Dodo Payments. Taxes, including GST where applicable, are added where required.",
        "**Subscriptions renew automatically.** Pro Monthly and Pro Annual plans renew at the end of each billing period, at the then-current price, until you cancel. By subscribing, you authorise us and our payment provider to charge your chosen payment method at each renewal. For recurring card or UPI payments, your bank or the provider may ask you to set up a mandate and may notify you before each charge.",
        `**Price changes.** We will give you at least ${CO.priceNoticeDays} days’ notice before a price increase. It applies from your next renewal, and you can cancel before then.`,
        `**Failed payments.** If a renewal payment fails, we may retry it. If it is still unpaid after ${CO.graceDays} days, your account moves to the free plan.`,
        "**We don’t store card details.** They go directly to our payment providers.",
      ] },
    ],
  },
  {
    id: "refunds",
    title: "Cancellation and refunds",
    blocks: [
      { t: "ul", items: [
        "**Cancel any time** from your dashboard. Cancelling stops future renewals, and you keep your paid features until the end of the period you’ve already paid for.",
        "**Processed minutes aren’t refundable.** Each transcription uses real compute resources, so completed transcripts count as services already delivered.",
        `**First purchase.** If you buy a plan or minutes pack for the first time and have used less than ${CO.refundUsagePercent}% of the minutes, email us within ${CO.refundWindowDays} days for a full refund.`,
        `**Unintended renewals.** If you were charged for a renewal you didn’t intend and haven’t used any of its minutes, contact us within ${CO.renewalRefundHours} hours and we will refund it.`,
        "**Failed or duplicate charges.** If you were charged but your plan wasn’t activated, or you were charged twice, we will fix it or refund the extra amount. Refunds go back to the original payment method, and banks usually take 5 to 7 business days to show them.",
        `**How to ask.** Email ${CO.billingEmail} from your account email with your payment ID. We reply within ${CO.supportReplyDays} business days.`,
        "**Exceptions.** We don’t refund accounts terminated for breaching these Terms. Nothing in this section limits rights you have under consumer protection law.",
      ] },
    ],
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    blocks: [
      { t: "p", text: "You agree not to use the Service to:" },
      { t: "ul", items: [
        "upload, submit or transcribe content that is illegal in India or where you live, including child sexual abuse material, content that promotes terrorism or violence, and intimate images shared without consent;",
        "infringe copyright, trademarks or other rights (see Section 9);",
        "record or transcribe people in breach of privacy or recording-consent laws, or process other people’s personal data without a lawful basis;",
        "harass, threaten, defame or defraud anyone, or pretend to be another person or organisation;",
        "upload malware, or probe, scan or test our systems for weaknesses without our written permission;",
        "get around usage limits, credit checks or paywalls, create multiple accounts to collect free minutes, or share or resell your account;",
        "access the Service with bots or scrapers, except through an API we provide;",
        "reverse engineer the Service, or use it to build or train a competing speech-to-text product.",
      ] },
      { t: "p", text: "We don’t review content in advance, but we may investigate reports, remove content, act on accounts that break these rules, and report illegal content to the authorities where the law requires." },
    ],
  },
  {
    id: "content",
    title: "Your content",
    blocks: [
      { t: "p", text: "You own your files, links and transcripts (“Your Content”). You give us a limited licence to host, process and display Your Content only to run the Service for you, including sending audio to our AI provider for transcription. That licence ends when you delete the content or close your account, subject to the backup period in our Privacy Policy. We don’t use Your Content to train AI models." },
      { t: "p", text: "You are responsible for Your Content. You confirm that you have the rights and permissions needed to submit it and, where a recording includes other people, any consents the law requires." },
    ],
  },
  {
    id: "copyright",
    title: "Copyright and third-party media",
    blocks: [
      { t: "ul", items: [
        "**Only submit media you’re allowed to transcribe.** That means content you own, have a licence for, or can use under a legal exception. A public link, for example on YouTube, doesn’t give you rights to the content.",
        "**No misuse of others’ work.** Don’t use the Service to copy, republish or redistribute other people’s copyrighted videos, audio or transcripts, or to get around a platform’s access restrictions. When you submit a YouTube link, YouTube’s Terms of Service also apply.",
        "**We don’t host videos.** We process the media you ask us to, and the transcript is provided only to you.",
        `**Copyright complaints.** If you believe something in ${CO.name} infringes your copyright, email ${CO.copyrightEmail} with: the work concerned, where it appears (a link or transcript ID), your contact details, a statement that you believe in good faith that the use is unauthorised, and a statement that your information is accurate and that you are the owner or authorised to act for them. We handle complaints under applicable law, including India’s Copyright Act, 1957, and may remove content and tell the user who submitted it.`,
        "**Counter-notices.** If you think we removed something by mistake, email us and explain why.",
        "**Repeat infringers.** We terminate accounts of users who repeatedly infringe copyright.",
      ] },
    ],
  },
  {
    id: "termination",
    title: "Suspension and termination",
    blocks: [
      { t: "p", text: "We may suspend or terminate your access, immediately where the situation is urgent, if:" },
      { t: "ul", items: [
        "you break these Terms, including the rules in Sections 7 and 9;",
        "we receive a valid legal order or copyright complaint about your content;",
        "we detect fraud, chargeback abuse, or a payment problem that stays unresolved;",
        "your use threatens the security or stability of the Service or other users;",
        `a free account has been inactive for more than ${CO.inactivityMonths} months (we’ll email you first).`,
      ] },
      { t: "p", text: "Where practical we will tell you why and give you a chance to fix the problem. If we suspend you by mistake, we will restore access and any minutes affected." },
      { t: "p", text: `You can close your account at any time from settings or by emailing ${CO.supportEmail}. When an account is closed, your right to use the Service ends. Unless we terminated you for illegal content or a legal requirement, you can ask for an export of your transcripts within ${CO.exportDays} days. Unused minutes are forfeited, except where the law requires otherwise, or where we end your account without cause, in which case we refund unused prepaid amounts. Sections that by their nature should continue, such as liability and disputes, survive.` },
    ],
  },
  {
    id: "availability",
    title: "Availability and changes to the Service",
    blocks: [
      { t: "p", text: `We work to keep ${CO.name} reliable, but we don’t guarantee uninterrupted service. The Service may be slow or unavailable because of maintenance, updates, outages, or events beyond our control, including problems at our hosting and AI providers, YouTube, payment gateways, or your own network. We’ll try to announce planned maintenance in advance. There is no uptime guarantee unless a signed agreement says so.` },
      { t: "p", text: `We may change features or free-plan limits. If we decide to discontinue the Service, we will give at least ${CO.priceNoticeDays} days’ notice and refund unused prepaid amounts.` },
    ],
  },
  {
    id: "disclaimers",
    title: "Disclaimers",
    blocks: [
      { t: "p", text: "The Service and all transcripts are provided “as is” and “as available”. To the extent the law allows, we disclaim all warranties, express or implied, including merchantability, fitness for a particular purpose, accuracy and non-infringement. We don’t promise that transcripts will be error-free or that the Service will be uninterrupted or completely secure. Nothing in these Terms removes warranties or rights that the law doesn’t let us exclude." },
    ],
  },
  {
    id: "liability",
    title: "Limitation of liability",
    blocks: [
      { t: "p", text: "To the maximum extent the law allows:" },
      { t: "ul", items: [
        "we are not liable for indirect, incidental, special, consequential or punitive damages, or for loss of profits, revenue, data, goodwill or business opportunities, even if we were told they were possible; and",
        `our total liability for all claims relating to the Service is limited to the greater of (a) the amount you paid us in the 12 months before the event that led to the claim, and (b) ₹${CO.liabilityFloorINR}.`,
      ] },
      { t: "p", text: "These limits don’t apply to liability that can’t legally be limited, such as liability for fraud, wilful misconduct, or death or personal injury caused by negligence. Some places don’t allow certain limits, so parts of this section may not apply to you." },
    ],
  },
  {
    id: "indemnity",
    title: "Indemnity",
    blocks: [
      { t: "p", text: `You will defend and compensate ${CO.name}, its owners and its team against third-party claims, losses and costs, including reasonable legal fees, arising from Your Content, your breach of these Terms, or your violation of law or of someone else’s rights. We will tell you promptly about any claim and let you take over its defence where that is reasonable.` },
    ],
  },
  {
    id: "disputes",
    title: "Governing law and disputes",
    blocks: [
      { t: "p", text: `These Terms are governed by the laws of India. Before starting a legal claim, please write to ${CO.legalEmail} and give us ${CO.disputeDays} days to resolve it. If we can’t, the courts at ${CO.jurisdiction} have exclusive jurisdiction. This doesn’t take away any consumer rights or forums that the law of your country gives you.` },
    ],
  },
  {
    id: "general",
    title: "Changes and general terms",
    blocks: [
      { t: "ul", items: [
        `**Changes to these Terms.** For material changes we will email you or notify you in the app at least ${CO.priceNoticeDays} days before they take effect. If you keep using the Service afterwards, you accept the new Terms. If you don’t agree, cancel before the date.`,
        "**Entire agreement.** These Terms and the Privacy Policy are the whole agreement between us about the Service.",
        "**If part is unenforceable,** the rest still applies. Not enforcing a right isn’t a waiver of it.",
        "**Assignment.** You can’t transfer your account or these Terms. We may transfer ours in a merger or sale of the business.",
        "**Events beyond our control.** Neither of us is liable for failure caused by events outside reasonable control, such as natural disasters, power or network failures, or government action.",
        "**Third-party services.** Google, YouTube, Razorpay, Dodo Payments and other providers have their own terms, which apply to your use of them.",
        "**Notices.** We’ll send notices to your account email. Send legal notices to the address below.",
      ] },
    ],
  },
  {
    id: "contact",
    title: "Contact us",
    blocks: [
      { t: "p", text: `Support: ${CO.supportEmail}. Billing and refunds: ${CO.billingEmail}. Legal notices: ${CO.legalEmail}. Copyright complaints: ${CO.copyrightEmail}.` },
      { t: "p", text: `**Grievance Officer** (under the Information Technology Act, 2000 and the Consumer Protection (E-Commerce) Rules, 2020): ${CO.grievanceName}, ${CO.grievanceEmail}. We acknowledge complaints within 48 hours and aim to resolve them within one month.` },
      { t: "p", text: `${CO.legalEntity}, ${CO.address}.` },
    ],
  },
];

const HIGHLIGHTS = [
  { icon: Coins, title: "Credits are minutes", text: `You start with ${CO.freeMinutes} free minutes. Using existing YouTube captions costs none.` },
  { icon: ArrowsClockwise, title: "Cancel any time", text: "Subscriptions renew automatically until you cancel. You keep access until the period ends." },
  { icon: LockKey, title: "Your content stays yours", text: "We process it only to run the Service and never train AI on it." },
  { icon: Scales, title: "Respect copyright", text: "Only submit media you’re allowed to transcribe." },
];

export default function TermsOfService() {
  return (
    <>
    <LandingNavbar />
    <LegalLayout
      title="Terms of Service"
      brand={CO.name}
      effective={CO.effective}
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
    </>
  );
}