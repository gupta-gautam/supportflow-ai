/**
 * Rule-based DEMO fallback. This is plain keyword matching, not AI.
 * It is used only when the n8n webhook is not configured or unavailable,
 * and every place that shows its output labels it as a demo fallback.
 */
import type { Category, Priority, Sentiment } from '../types';
import { firstName } from './format';

const count = (text: string, words: RegExp[]): number =>
  words.reduce((n, re) => n + (re.test(text) ? 1 : 0), 0);

const BILLING = [
  /invoice/, /charge/, /refund/, /payment/, /billing/, /subscription/, /receipt/, /\bvat\b/,
  /\bcard\b/, /price|pricing/, /renew/, /overcharg/,
];
const TECHNICAL = [
  /error/, /\bbug\b/, /crash/, /not working/, /broken/, /\bslow/, /loading/, /\bapi\b/,
  /\b500\b/, /outage/, /\bdown\b/, /freez/, /timeout/, /integration/, /fail/,
];
const ACCOUNT = [
  /password/, /log ?in/, /sign ?in/, /\baccount\b/, /locked/, /\b2fa\b/, /verification/,
  /profile/, /username/, /change (my )?email/,
];

const HIGH = [
  /urgent/, /asap/, /immediately/, /outage/, /\bdown\b/, /double charg|charged twice/,
  /fraud/, /unauthori[sz]ed/, /hacked|security/, /data loss|lost (all )?(my )?data/,
  /production/, /critical/, /crash/, /\b500\b/, /locked/,
];
const LOW = [
  /\bquestion\b/, /how (do|can) i/, /how to/, /feature request/, /suggestion/,
  /would be great/, /\bthanks?\b/, /wondering/, /pricing/,
];

const NEGATIVE = [
  /angry/, /frustrat/, /terrible/, /worst/, /unacceptable/, /disappoint/, /awful/,
  /ridiculous/, /still (not|no)/, /cancel/, /useless/, /horrible/, /again/, /twice/,
  /not received|never (arrived|received)/,
];
const POSITIVE = [
  /thank/, /great/, /love/, /awesome/, /excellent/, /appreciate/, /helpful/, /happy/, /perfect/,
];

export function classifyByRules(text: string): {
  category: Category;
  priority: Priority;
  sentiment: Sentiment;
} {
  const t = text.toLowerCase();

  const scores: [Category, number][] = [
    ['Billing', count(t, BILLING)],
    ['Technical', count(t, TECHNICAL)],
    ['Account', count(t, ACCOUNT)],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  const category: Category = scores[0][1] > 0 ? scores[0][0] : 'General';

  const neg = count(t, NEGATIVE);
  const pos = count(t, POSITIVE);
  const sentiment: Sentiment = neg > pos ? 'Negative' : pos > neg ? 'Positive' : 'Neutral';

  let priority: Priority = 'Medium';
  if (count(t, HIGH) > 0) priority = 'High';
  else if (count(t, LOW) > 0 && sentiment !== 'Negative') priority = 'Low';

  return { category, priority, sentiment };
}

export function suggestedReply(category: Category, customerName: string): string {
  const name = firstName(customerName);
  const body: Record<Category, string> = {
    Billing:
      'Thanks for flagging this billing issue. We are reviewing the charges on your account and will confirm the correct amount or arrange any needed correction. Could you share the order or invoice number so we can find it quickly?',
    Technical:
      'Sorry you are running into this problem. Our technical team is looking into it. To speed things up, please tell us which device and browser you use and send a screenshot or the exact error message if you have one.',
    Account:
      'Thanks for reaching out about your account. For your security, we will verify your identity before making changes. Please confirm the email address on the account and we will guide you through the next steps.',
    General:
      'Thanks for getting in touch. We have received your message and a member of our team will follow up shortly. If you can share any extra details, such as an order number, we can help faster.',
  };
  return `Hi ${name},\n\n${body[category]}\n\nBest regards,\nSupportFlow Team`;
}

export function demoChatReply(message: string): string {
  const m = message.toLowerCase();
  if (/refund|money back|charged twice|double charg|charge/.test(m)) {
    return 'I am sorry about the billing problem. In demo mode I cannot see your payment records, but a support ticket lets our team review the charge. Please share your order number and create a ticket from the Tickets page.';
  }
  if (/password|log ?in|sign ?in|locked|2fa/.test(m)) {
    return 'For login problems, try the "Forgot password" link on the sign-in page first. If the account is locked or the reset email does not arrive, create a ticket and the team will verify your identity and help.';
  }
  if (/order|ship|deliver|track|package/.test(m)) {
    return 'I cannot look up live order data in demo mode. Please have your order number ready and create a ticket so the team can check the shipment status for you.';
  }
  if (/crash|error|bug|slow|not working|broken/.test(m)) {
    return 'Sorry about the trouble. Please note your device, browser and the exact error message, then create a ticket so the technical team can investigate.';
  }
  if (/price|pricing|plan|cost/.test(m)) {
    return 'Plan details depend on your account. A team member can send you the current pricing. Create a ticket with the subject "Pricing question" and we will reply by email.';
  }
  if (/human|agent|person|someone/.test(m)) {
    return 'I can hand this over to the team. Create a ticket from the Tickets page, describe the issue, and an agent will follow up by email.';
  }
  if (/^(hi|hello|hey)\b/.test(m)) {
    return 'Hello! I am the SupportFlow demo assistant. Ask me about orders, billing, login problems or technical issues.';
  }
  return 'Thanks for your message. This is a canned demo reply because the n8n chat webhook is not configured. Connect the AI Chat workflow to get real AI answers.';
}
