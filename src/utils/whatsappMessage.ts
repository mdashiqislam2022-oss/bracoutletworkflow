import { ChequeCardEntry } from '../types';

const OFFICE_CONTACT_NUMBER = '01307257501';

const parseYmd = (s: string): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatDate = (d: Date): string =>
  d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

const toBanglaDigits = (n: number): string =>
  String(n).replace(/\d/g, (digit) => '০১২৩৪৫৬৭৮৯'[Number(digit)]);

/** Converts a Bangladeshi mobile number (e.g. 01722985305) into WhatsApp format (8801722985305). */
export const toWhatsAppNumber = (mobile?: string): string => {
  const digits = (mobile || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return '880' + digits.slice(1);
  return '880' + digits;
};

/** Builds the pending-delivery WhatsApp message for one account (cheque book and/or debit card). */
export const generateWhatsAppMessage = (
  pendingItems: ChequeCardEntry[],
  meta: { outletName: string; officerName: string }
): string => {
  const items = [...pendingItems].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'CHEQUE' ? -1 : 1;
    return a.receivedDate.localeCompare(b.receivedDate);
  });

  const describe = (item: ChequeCardEntry) => {
    const isCheque = item.type === 'CHEQUE';
    const received = parseYmd(item.receivedDate);
    const deadline = parseYmd(item.receivedDate);
    deadline.setDate(deadline.getDate() + 90);
    return {
      typeLabel: isCheque ? 'Cheque Book' : 'Debit Card',
      nameLabel: isCheque ? 'Cheque Name' : 'Card Name',
      name: isCheque ? (item as any).accountTitle : (item as any).cardName,
      receivedLabel: formatDate(received),
      deadlineLabel: formatDate(deadline)
    };
  };

  const lines: string[] = [];
  lines.push('আসসালামু আলাইকুম।');
  lines.push('');

  if (items.length === 1) {
    const d = describe(items[0]);
    lines.push(`আপনার অ্যাকাউন্ট (${items[0].accountNumber})-এর ${d.typeLabel} আমাদের ${meta.outletName} আউটলেটে এসে পৌঁছেছে।`);
    lines.push('');
    lines.push(`${d.nameLabel}: ${d.name}`);
    lines.push(`গ্রহণের তারিখ: ${d.receivedLabel}`);
    lines.push(`সংগ্রহের শেষ তারিখ: ${d.deadlineLabel}`);
  } else {
    lines.push(`আপনার অ্যাকাউন্ট (${items[0].accountNumber})-এর নিচের আইটেমগুলো আমাদের ${meta.outletName} আউটলেটে এসে পৌঁছেছে:`);
    lines.push('');
    items.forEach((item, idx) => {
      const d = describe(item);
      lines.push(`${toBanglaDigits(idx + 1)}) ${d.typeLabel}`);
      lines.push(`   ${d.nameLabel}: ${d.name}`);
      lines.push(`   গ্রহণের তারিখ: ${d.receivedLabel}`);
      lines.push(`   সংগ্রহের শেষ তারিখ: ${d.deadlineLabel}`);
      lines.push('');
    });
    lines.pop();
  }

  lines.push('');
  lines.push('অনুগ্রহ করে আউটলেট থেকে সংগ্রহ করে নেবেন।');
  lines.push('');
  lines.push(`কোনো প্রশ্ন বা জিজ্ঞাসা থাকলে আমাদের অফিসের নম্বরে যোগাযোগ করুন: ${OFFICE_CONTACT_NUMBER}`);
  lines.push('');
  lines.push('ধন্যবাদ');
  lines.push(meta.officerName);
  lines.push(`AFO, ${meta.outletName} Outlet`);

  return lines.join('\n');
};

/** Builds the 30+ day reminder message (for WhatsApp / SMS) for one account. */
export const generateReminderMessage = (
  pendingItems: ChequeCardEntry[],
  meta: { outletName: string; officerName: string }
): string => {
  const items = [...pendingItems].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'CHEQUE' ? -1 : 1;
    return a.receivedDate.localeCompare(b.receivedDate);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const DAY_MS = 24 * 60 * 60 * 1000;

  const describe = (item: ChequeCardEntry) => {
    const isCheque = item.type === 'CHEQUE';
    const received = parseYmd(item.receivedDate);
    const deadline = parseYmd(item.receivedDate);
    deadline.setDate(deadline.getDate() + 90);
    const daysWaiting = Math.max(0, Math.floor((today.getTime() - received.getTime()) / DAY_MS));
    const daysLeft = Math.max(0, Math.floor((deadline.getTime() - today.getTime()) / DAY_MS));
    return {
      typeLabel: isCheque ? 'Cheque Book' : 'Debit Card',
      name: isCheque ? (item as any).accountTitle : (item as any).cardName,
      daysWaiting,
      daysLeft,
      deadlineLabel: formatDate(deadline)
    };
  };

  const lines: string[] = [];
  lines.push('আসসালামু আলাইকুম।');
  lines.push('');
  lines.push(`রিমাইন্ডার: আপনার অ্যাকাউন্ট (${items[0].accountNumber})-এর নিচের আইটেম আমাদের ${meta.outletName} আউটলেটে সংগ্রহের অপেক্ষায় আছে:`);
  lines.push('');

  items.forEach((item) => {
    const d = describe(item);
    lines.push(`• ${d.typeLabel} (${d.name}) - ${toBanglaDigits(d.daysWaiting)} দিন ধরে অপেক্ষায়`);
    if (d.daysLeft > 0) {
      lines.push(`  সংগ্রহের শেষ তারিখ: ${d.deadlineLabel} (আর ${toBanglaDigits(d.daysLeft)} দিন বাকি)`);
    } else {
      lines.push(`  সংগ্রহের সময়সীমা শেষ হয়েছে (${d.deadlineLabel})`);
    }
  });

  lines.push('');
  lines.push('নির্ধারিত সময়ের মধ্যে সংগ্রহ না করলে নিয়ম অনুযায়ী আইটেমটি নষ্ট (destroy) করে ফেলা হবে। অনুগ্রহ করে দ্রুত আউটলেট থেকে সংগ্রহ করে নেবেন।');
  lines.push('');
  lines.push(`যোগাযোগ: ${OFFICE_CONTACT_NUMBER}`);
  lines.push('');
  lines.push('ধন্যবাদ');
  lines.push(meta.officerName);
  lines.push(`AFO, ${meta.outletName} Outlet`);

  return lines.join('\n');
};
