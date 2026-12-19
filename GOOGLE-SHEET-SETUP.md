# ফর্মের উত্তর Google Sheet-এ + ইমেইল নোটিফিকেশন + অনুমোদনের মেইল (একবারের সেটআপ)

এই স্ক্রিপ্ট যা করবে:
- সদস্য আবেদন → "সদস্য আবেদন" ট্যাবে জমা, আপনাকে নোটিফিকেশন মেইল, আবেদনকারীকে নিশ্চিতকরণ মেইল (রেফারেন্স নম্বরসহ)।
- যোগাযোগ ফর্ম → "বার্তা" ট্যাব; লেখা পাঠান → "লেখা" ট্যাব (লেখকের কাছেও নিশ্চিতকরণ মেইল); নিউজলেটার → "নিউজলেটার" ট্যাব (স্বাগত মেইলসহ)।
- শিটে **স্ট্যাটাস** ঘরে "অনুমোদিত" লিখলেই আবেদনকারীর কাছে স্বাগত মেইল যাবে (WhatsApp গ্রুপ লিংকসহ)।

১. https://sheets.google.com → **Blank** শিট → নাম দিন "NCDICC সদস্য আবেদন"।
২. **Extensions → Apps Script**।
৩. সব মুছে নিচের কোড বসান। প্রথম ২ লাইনে নিজের ইমেইল ও WhatsApp গ্রুপ লিংক দিন।

```js
var EMAILS = 'আপনার-ইমেইল@gmail.com';        // নোটিফিকেশন যাদের কাছে যাবে (কমা দিয়ে একাধিক)
var WA_GROUP = '';                            // সদস্যদের WhatsApp গ্রুপ লিংক (ঐচ্ছিক)
var CLUB = 'NCDICC — নৌবাহিনী কলেজ ইসলামিক কালচারাল ক্লাব';

var HEAD = ['সময়','রেফ','নাম','শ্রেণি','রোল','সেকশন','গ্রুপ','ব্যাচ','রক্তের গ্রুপ','হোয়াটসঅ্যাপ','ইমেইল','ফেসবুক','থাকার ধরন','এলাকা','আগ্রহ','কুরআন তিলাওয়াত','অভিজ্ঞতা','কেন যোগ দিতে চান','কীভাবে জানলেন','স্ট্যাটাস'];
var KEYS = ['ref','name','class','roll','section','group','batch','blood','whatsapp','email','facebook','stay','area','interests','quran','experience','why','source'];

function tab(name, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) { sh.appendRow(head); sh.getRange(1,1,1,head.length).setFontWeight('bold').setBackground('#071a45').setFontColor('#ffffff'); sh.setFrozenRows(1); }
  return sh;
}

function doPost(e) {
  var d = {};
  try { d = JSON.parse(e.postData.contents); } catch (err) { return ContentService.createTextOutput('bad'); }
  if (d.formtype === 'member') {
    var sh = tab('সদস্য আবেদন', HEAD);
    var row = [new Date()]; KEYS.forEach(function (k) { row.push(String(d[k] || '')); }); row.push('অপেক্ষমাণ');
    sh.appendRow(row);
    MailApp.sendEmail(EMAILS, 'NCDICC: নতুন সদস্য আবেদন — ' + (d.name||''),
      'নতুন সদস্য আবেদন (রেফ: ' + (d.ref||'') + ')\n\nনাম: ' + (d.name||'') + '\nশ্রেণি/রোল/সেকশন: ' + (d['class']||'') + ' / ' + (d.roll||'') + ' / ' + (d.section||'') +
      '\nহোয়াটসঅ্যাপ: ' + (d.whatsapp||'') + '\nইমেইল: ' + (d.email||'') + '\nআগ্রহ: ' + (d.interests||'') + '\n\nঅনুমোদন দিতে শিটের "স্ট্যাটাস" ঘরে "অনুমোদিত" লিখুন।');
    if (d.email) MailApp.sendEmail(d.email, CLUB + ' — আবেদন গৃহীত',
      'আসসালামু আলাইকুম ' + (d.name||'') + ',\n\nআপনার সদস্য আবেদন পেয়েছি। রেফারেন্স নম্বর: ' + (d.ref||'') + '\nযাচাই শেষে আপনাকে জানানো হবে ইনশাআল্লাহ।\n\n— ' + CLUB);
  } else if (d.formtype === 'newsletter') {
    tab('নিউজলেটার', ['সময়','ইমেইল']).appendRow([new Date(), d.email||'']);
    if (d.email) MailApp.sendEmail(d.email, CLUB + ' — নিউজলেটারে স্বাগতম', 'আসসালামু আলাইকুম,\n\nআমাদের নিউজলেটারে যুক্ত হওয়ার জন্য জাযাকাল্লাহ খাইরান। নতুন কার্যক্রম ও ঘোষণা আপনাকে জানানো হবে ইনশাআল্লাহ।\n\n— ' + CLUB);
  } else if (d.formtype === 'write') {
    tab('লেখা', ['সময়','নাম','ব্যাচ','রোল','ইমেইল','হোয়াটসঅ্যাপ','ধরন','শিরোনাম','লেখা','ডক লিংক','স্ট্যাটাস']).appendRow([new Date(), d.name||'', d.batch||'', d.roll||'', d.email||'', d.whatsapp||'', d.category||'', d.title||'', d.body||'', d.doc_link||'', 'অপেক্ষমাণ']);
    MailApp.sendEmail(EMAILS, 'NCDICC: নতুন লেখা — ' + (d.title||''), 'লেখক: ' + (d.name||'') + '\nধরন: ' + (d.category||'') + '\nশিরোনাম: ' + (d.title||'') + '\n\n' + (d.body||d.doc_link||''));
    if (d.email) MailApp.sendEmail(d.email, CLUB + ' — লেখা পেয়েছি', 'আসসালামু আলাইকুম ' + (d.name||'') + ',\n\nআপনার লেখা "' + (d.title||'') + '" পেয়েছি। যাচাই শেষে ব্লগে প্রকাশ করা হবে ইনশাআল্লাহ।\n\n— ' + CLUB);
  } else {
    var m = tab('বার্তা', ['সময়','বিষয়','নাম','ইমেইল','ফোন','বার্তা']);
    m.appendRow([new Date(), d.subject||d.subj||'', d.name||'', d.email||'', d.phone||d.whatsapp||'', d.message||'']);
    MailApp.sendEmail(EMAILS, 'NCDICC: নতুন বার্তা — ' + (d.name||''), 'নাম: ' + (d.name||'') + '\nইমেইল: ' + (d.email||'') + '\n\n' + (d.message||''));
  }
  return ContentService.createTextOutput('ok');
}

/* শিটে স্ট্যাটাস বদলে "অনুমোদিত" করলে আবেদনকারীকে মেইল */
function onStatusEdit(e) {
  var sh = e.range.getSheet(); if (sh.getName() !== 'সদস্য আবেদন') return;
  var col = HEAD.length; if (e.range.getColumn() !== col || e.value !== 'অনুমোদিত') return;
  var r = e.range.getRow(), name = sh.getRange(r, 3).getValue(), mail = sh.getRange(r, 11).getValue();
  if (!mail) return;
  MailApp.sendEmail(mail, CLUB + ' — স্বাগতম, আপনি অনুমোদিত!',
    'আসসালামু আলাইকুম ' + name + ',\n\nমাশাআল্লাহ! আপনার সদস্য আবেদন অনুমোদিত হয়েছে।' + (WA_GROUP ? '\nআমাদের WhatsApp গ্রুপে যুক্ত হোন: ' + WA_GROUP : '') + '\n\n— ' + CLUB);
  sh.getRange(r, col).setNote('অনুমোদনের মেইল গেছে: ' + new Date());
}

/* একবার চালান: এটি "অনুমোদিত" মেইলের ট্রিগার বসায় */
function setup() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('onStatusEdit').forSpreadsheet(SpreadsheetApp.getActive()).onEdit().create();
}
```

৪. 💾 Save। ওপরের ফাংশন-মেনু থেকে **setup** বেছে ▶ Run → অনুমতি দিন (Advanced → Go to … → Allow)।
৫. **Deploy → New deployment** → ধরন **Web app** → Execute as: **Me**, Who has access: **Anyone** → Deploy।
৬. **Web app URL** (`https://script.google.com/macros/s/.../exec`) কপি করুন।
৭. সাইটের `/admin/` → ⚙ সাইট সেটিংস → **Google Sheet ফর্ম লিংক** ঘরে বসান (ও চাইলে WhatsApp গ্রুপ লিংক) → Save।
৮. টেস্ট: `/join/` ফর্ম পূরণ → শিটে সারি, দুটি মেইল। তারপর শিটে "স্ট্যাটাস" ঘরে `অনুমোদিত` লিখুন → আবেদনকারীর কাছে মেইল যাবে।

নোট: ইমেইল ঘরের কলাম ১১ ও নাম ঘরের কলাম ৩ ধরা আছে — কলামের ক্রম বদলাবেন না। কোড বদলালে: Deploy → **Manage deployments → ✏ → New version → Deploy**।
