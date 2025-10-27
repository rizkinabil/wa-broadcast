import qrcode from 'qrcode-terminal';
import pkg from 'whatsapp-web.js';
import XLSX from 'xlsx';

const { Client, LocalAuth } = pkg;

/**
 * Baca Excel -> array of contact object
 */
function loadContacts(filePath) {
  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });

  return rows.map((row) => ({
    name: String(row.name || '').trim(),
    phone: String(row.phone || '').replace(/[^0-9]/g, ''), // keep digits only
    event_date: String(row.event_date || '').trim(),
    event_location: String(row.event_location || '').trim(),
  }));
}

/**
 * Template pesan WA formal
 */
function buildMessage({ name, event_date, event_location }) {
  return (
    `Halo Bapak/Ibu ${name},\n\n` +
    `Dengan hormat kami informasikan undangan Pelantikan dan Serah Terima Jabatan di lingkungan Instansi A.\n\n` +
    `Waktu  : ${event_date}\n` +
    `Tempat : ${event_location}\n\n` +
    `Mohon konfirmasi kehadiran Bapak/Ibu apakah dapat hadir atau berhalangan hadir melalui pesan ini.\n\n` +
    `Terima kasih.`
  );
}

/**
 * Init WhatsApp client
 */
const client = new Client({
  authStrategy: new LocalAuth({
    dataPath: './session', // simpan session login biar gak scan QR terus
  }),
  puppeteer: {
    headless: false, // set true kalau mau hidden / silent mode
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  },
});

/**
 * QR code handler (first time login)
 */
client.on('qr', (qr) => {
  console.log('SCAN QR INI PAKE WHATSAPP KAMU:');
  qrcode.generate(qr, { small: true });
});

/**
 * Ready handler (udah login & WA siap kirim)
 */
client.on('ready', async () => {
  console.log('Client siap ✅');

  const contacts = loadContacts('./contact-test.xlsx');
  console.log(`Total kontak yang akan dikirim: ${contacts.length}`);

  for (const c of contacts) {
    const chatId = `${c.phone}@c.us`;
    const msg = buildMessage(c);

    console.log(`Kirim ke ${c.name} (${c.phone}) ...`);
    try {
      await client.sendMessage(chatId, msg);
      console.log(`✔ Sukses kirim ke ${c.name}`);
    } catch (err) {
      console.error(`✖ Gagal kirim ke ${c.name}:`, err.message);
    }

    // delay antar pesan biar ga kebaca spam
    await delayMs(2500);
  }

  console.log('SEMUA SELESAI ✅');
  process.exit(0);
});

/**
 * Utility delay
 */
function delayMs(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

client.initialize();
