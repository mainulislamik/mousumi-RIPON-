const BN_UNDER_100 = [
  'শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়',
  'দশ', 'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোল', 'সতেরো', 'আঠারো', 'উনিশ',
  'বিশ', 'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আঠাশ', 'ঊনত্রিশ',
  'ত্রিশ', 'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'ঊনচল্লিশ',
  'চল্লিশ', 'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'ঊনপঞ্চাশ',
  'পঞ্চাশ', 'একান্ন', 'বায়ান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'ঊনষাট',
  'ষাট', 'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'ঊনসত্তর',
  'সত্তর', 'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'ঊনআশি',
  'আশি', 'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'ঊননব্বই',
  'নব্বই', 'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই',
];

function integerToBengaliWords(num) {
  const n = Math.floor(Math.max(0, num));
  if (n < 100) return BN_UNDER_100[n];
  const parts = [];
  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;
  if (crore > 0) parts.push(`${integerToBengaliWords(crore)} কোটি`);
  if (lakh > 0) parts.push(`${BN_UNDER_100[lakh]} লক্ষ`);
  if (thousand > 0) parts.push(`${BN_UNDER_100[thousand]} হাজার`);
  if (hundred > 0) parts.push(`${BN_UNDER_100[hundred]} শত`);
  if (rest > 0) parts.push(BN_UNDER_100[rest]);
  return parts.join(' ');
}

export function numberToBengaliWords(amount) {
  const val = Math.max(0, Number(amount) || 0);
  const taka = Math.floor(val);
  const poisha = Math.round((val - taka) * 100);
  const takaWords = `${integerToBengaliWords(taka)} টাকা`;
  if (poisha > 0 && poisha < 100) {
    return `${takaWords} ${BN_UNDER_100[poisha]} পয়সা মাত্র।`;
  }
  return `${takaWords} মাত্র।`;
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Open a printable Mousumi Stores A4 cash memo window for a given invoice.
 */
export function openMousumiMemo(inv, shops = []) {
  const shopObj = (inv.shop_id && shops.find((s) => s.id === inv.shop_id)) || {
    name: inv.shop_name,
    phone: inv.shop_phone,
    address: inv.shop_address,
  };
  const invDate = new Date(inv.created_at || Date.now());
  const dateStr = invDate.toLocaleDateString('bn-BD');
  const timeStr = invDate.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', hour12: true });
  const memoNoStr = String(inv.id);

  const items = Array.isArray(inv.items) ? inv.items : [];
  const itemsHtml = items
    .map(
      (item, idx) => `
      <tr>
        <td class="c-sl">${idx + 1}</td>
        <td><b>${escapeHtml(item.name)}</b> <span style="font-size:12px;color:#5b6275;">(SKU: ${escapeHtml(item.sku)})</span></td>
        <td class="c-qty">${item.quantity}</td>
        <td class="c-unit">পিস</td>
        <td class="c-rate">৳${Number(item.unit_price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
        <td class="c-amt">৳${Number(item.total_price || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
      </tr>
    `
    )
    .join('');

  const sub = items.reduce((acc, i) => acc + Number(i.total_price || 0), 0);
  const transport = Math.max(0, Number(inv.transport_fee || 0));
  const grand = Number(inv.total_amount || 0);
  const disc = inv.discount != null ? Math.max(0, Number(inv.discount)) : Math.max(0, sub + transport - grand);
  const paid = inv.paid_amount != null ? Math.max(0, Number(inv.paid_amount)) : grand;
  const due = inv.due_amount != null ? Math.max(0, Number(inv.due_amount)) : Math.max(0, grand - paid);
  const amountInWords = numberToBengaliWords(grand);

  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  printWindow.document.write(`
      <!DOCTYPE html>
      <html lang="bn">
      <head>
      <meta charset="UTF-8">
      <title>মেসার্স মৌসুমী স্টোর্স - ক্যাশমেমো #${memoNoStr}</title>
      <link rel="preconnect" href="https://fonts.googleapis.com">
      <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Noto+Serif+Bengali:wght@700;800&display=swap" rel="stylesheet">
      <style>
        :root{
          --brand:#1f2f8f;
          --brand-2:#3b4fd1;
          --accent:#e8ecff;
          --ink:#1b1f2a;
          --muted:#5b6275;
          --line:#cfd5ea;
        }
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:'Hind Siliguri',sans-serif;background:#fff;color:var(--ink);padding:20px}
        .page{width:210mm;min-height:297mm;margin:0 auto;background:#fff;padding:12mm 14mm;display:flex;flex-direction:column;position:relative;overflow:hidden}
        .page::before{content:"MS";position:absolute;font:800 260px/1 'Noto Serif Bengali',serif;color:rgba(31,47,143,.035);top:42%;left:50%;transform:translate(-50%,-50%) rotate(-18deg);pointer-events:none}
        .head{display:flex;align-items:center;gap:16px}
        .logo{width:74px;height:74px;flex:none;border-radius:50%;background:linear-gradient(135deg,var(--brand-2),var(--brand));color:#fff;display:grid;place-items:center;font:700 30px/1 Arial,sans-serif;box-shadow:0 0 0 4px var(--accent)}
        .title-wrap{flex:1}
        .tag{display:inline-block;background:var(--brand);color:#fff;font-size:13px;font-weight:600;padding:2px 14px;border-radius:20px;letter-spacing:.5px}
        .shop{font:800 38px/1.15 'Noto Serif Bengali',serif;color:var(--brand);margin:4px 0 2px}
        .prop{font-size:14px;color:var(--muted)}
        .prop b{color:var(--ink)}
        .memo-no{text-align:right;flex:none}
        .memo-no small{display:block;font-size:12px;color:var(--muted)}
        .memo-no span{font:700 26px 'Hind Siliguri',sans-serif;color:#c0262d}
        .dealer{margin-top:10px;background:var(--accent);border-radius:8px;padding:7px 12px;font-size:13px;line-height:1.5}
        .dealer b{color:var(--brand)}
        .addr{display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;font-size:13.5px;margin-top:6px;padding-bottom:8px;border-bottom:3px double var(--brand)}
        .info{display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;margin:12px 0}
        .field{display:flex;align-items:flex-end;gap:6px;font-size:14px}
        .field label{white-space:nowrap;font-weight:600;color:var(--brand)}
        .field span{flex:1;border-bottom:1px dotted #8a90a8;padding-bottom:2px;font-weight:600}
        .full{grid-column:1/-1}
        table{width:100%;border-collapse:collapse;font-size:14px;margin-top:10px}
        thead th{background:var(--brand);color:#fff;font-weight:600;padding:7px 6px}
        thead th:first-child{border-radius:6px 0 0 0}
        thead th:last-child{border-radius:0 6px 0 0}
        tbody td{border-bottom:1px solid var(--line);padding:6px;height:34px}
        tbody tr:nth-child(even){background:#f7f8fd}
        .c-sl{width:44px;text-align:center}
        .c-qty{width:70px;text-align:center}.c-unit{width:70px;text-align:center}.c-rate{width:110px;text-align:right}.c-amt{width:120px;text-align:right}
        .bottom{display:flex;gap:20px;margin-top:15px}
        .words{flex:1;font-size:14px}
        .words label{font-weight:600;color:var(--brand)}
        .words .val{border-bottom:1px dotted #8a90a8;min-height:48px;padding:4px 0}
        .totals{width:270px;font-size:14px}
        .totals .row{display:flex;justify-content:space-between;align-items:center;padding:6px 10px;border-bottom:1px solid var(--line)}
        .totals .grand{background:var(--brand);color:#fff;border-radius:6px;font-weight:700;font-size:16px;margin:4px 0;padding:8px 10px}
        .totals .due{color:#c0262d;font-weight:700}
        .sign{margin-top:60px;display:flex;justify-content:space-between;font-size:14px}
        .sign div{width:190px;text-align:center;border-top:1px solid var(--ink);padding-top:4px}
        .foot{text-align:center;font-size:12px;color:var(--muted);margin-top:20px}
        @page{size:A4;margin:0}
        @media print{
          body{padding:0}
          *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
        }
      </style>
      </head>
      <body>
      <div class="page">
        <div class="head">
          <div class="logo">MS</div>
          <div class="title-wrap">
            <span class="tag">ক্যাশমেমো</span>
            <div class="shop">মেসার্স মৌসুমী স্টোর্স</div>
            <div class="prop">প্রোঃ <b>খন্দকার জিয়াউর রহমান (রিপন)</b></div>
          </div>
          <div class="memo-no">
            <small>মেমো নং</small>
            <span>${memoNoStr}</span>
          </div>
        </div>
        <div class="dealer">
          <b>ডিলারঃ</b> কিয়াম মেটাল ইন্ডাস্ট্রিজ, নাসির গ্লাস, ওশিলা গ্লাস, (RFL) ইটালিয়ানো মেলামাইন, টপার, উইনার, ডিপলেইউ প্লাস্টিক কোম্পানী
        </div>
        <div class="addr">
          <span>📍 সদর রোড, বাকেরগঞ্জ</span>
          <span>📞 ০১৭৬৭-৯৫০৭০৭, ০১৭২২-২৪১৯৫৭ (আলামিন)</span>
        </div>
        <div class="info">
          <div class="field"><label>তারিখঃ</label><span>${dateStr}</span></div>
          <div class="field"><label>সময়ঃ</label><span>${timeStr}</span></div>
          <div class="field"><label>নামঃ</label><span>${escapeHtml(shopObj.name || 'সাধারণ ক্রেতা')}</span></div>
          <div class="field"><label>মোবাইলঃ</label><span>${escapeHtml(shopObj.phone || '')}</span></div>
          <div class="field full"><label>ঠিকানাঃ</label><span>${escapeHtml(shopObj.address || 'বাকেরগঞ্জ, বরিশাল')}</span></div>
        </div>
        <table>
          <thead>
            <tr>
              <th class="c-sl">ক্রঃ</th>
              <th style="text-align:left">মালের বিবরণ</th>
              <th class="c-qty">পরিমাণ</th>
              <th class="c-unit">একক</th>
              <th class="c-rate">দর (৳)</th>
              <th class="c-amt">টাকা</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        <div class="bottom">
          <div class="words">
            <label>কথায়ঃ</label>
            <div class="val">${escapeHtml(amountInWords)}</div>
            <div style="margin-top:10px;"><label>পেমেন্ট মেথড:</label> <span>${escapeHtml(inv.payment_method || 'Cash')}</span></div>
          </div>
          <div class="totals">
            <div class="row"><span>মোট</span><span>৳${sub.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
            <div class="row"><span>ছাড় (−)</span><span>৳${disc.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
            <div class="row"><span>পরিবহন/অন্যান্য (+)</span><span>৳${transport.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
            <div class="row grand"><span>সর্বমোট</span><span>৳${grand.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
            <div class="row"><span>জমা</span><span>৳${paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
            <div class="row due"><span>বাকি</span><span>৳${due.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
          </div>
        </div>
        <div class="sign">
          <div>ক্রেতার স্বাক্ষর</div>
          <div>বিক্রেতার স্বাক্ষর</div>
        </div>
        <div class="foot">বিক্রিত মাল ফেরত নেওয়া হয় না। আপনার সহযোগিতার জন্য ধন্যবাদ।</div>
      </div>
      <script>
        window.onload = function() { window.print(); }
      </script>
      </body>
      </html>
    `);
  printWindow.document.close();
}
