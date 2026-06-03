/**
 * ============================================================
 *  Minecraft Bot Player - Load Testing Script
 *  Dibuat untuk menguji kapasitas server Minecraft
 *  Library: Mineflayer (Node.js)
 *  Author: NebulaCloudID
 * ============================================================
 */

const mineflayer = require('mineflayer');
const readline   = require('readline');

// ============================================================
// INPUT INTERAKTIF — semua input selesai dulu, baru bot jalan
// ============================================================
async function getInput() {
  // Buat rl BARU di sini, jadi tidak bentrok dengan interval
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise(resolve => rl.question(q, resolve));

  console.log('');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║       🤖  Minecraft Bot Player - Load Testing            ║');
  console.log('║              github.com/NebulaCloudID                   ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('');

  const host     = (await ask('  🌐 Domain / IP server   : ')).trim() || 'localhost';
  const portRaw  = (await ask('  🔌 Port server (default 25565) : ')).trim();
  const port     = parseInt(portRaw) || 25565;
  const countRaw = (await ask('  🤖 Jumlah bot (default 10)     : ')).trim();
  const botCount = parseInt(countRaw) || 10;
  const ver      = (await ask('  🎮 Versi Minecraft (cth: 1.20.1): ')).trim() || '1.20.1';

  rl.close();
  console.log('');
  return { host, port, botCount, version: ver };
}

// ============================================================
// KONFIGURASI (diisi otomatis dari input)
// ============================================================
const CONFIG = {
  host: '',
  port: 25565,
  version: '1.20.1',
  botCount: 10,
  spawnDelay: 1500,
  reconnectDelay: 5000,
  autoReconnect: true,
  movement: {
    enabled: true,
    interval: 3000,
    jumpChance: 0.3,
    sprintChance: 0.4,
    sneakChance: 0.1,
    lookAroundChance: 0.5,
  },
  chat: {
    enabled: true,
    interval: 30000,
    messages: [
      'halo semua!',
      'server nya kenceng ga?',
      'tes tes',
      'woy ada yang main?',
      'lag ga nih?',
      'mantap',
      'nice server',
      'berapa ping kalian?',
    ],
  },
};

// ============================================================
// GENERATOR NAMA RANDOM
// ============================================================
const adjectives = [
  'Crazy', 'Cool', 'Epic', 'Dark', 'Swift', 'Iron', 'Fire', 'Storm',
  'Shadow', 'Neon', 'Hyper', 'Ultra', 'Mega', 'Super', 'Wild', 'Frost',
  'Blaze', 'Thunder', 'Sky', 'Void', 'Pixel', 'Turbo', 'Nitro', 'Rapid',
];
const nouns = [
  'Creeper', 'Warrior', 'Dragon', 'Knight', 'Hunter', 'Slayer', 'Master',
  'Phantom', 'Ninja', 'Ranger', 'Miner', 'Builder', 'Coder', 'Wizard',
  'Archer', 'Beast', 'Ghost', 'Legend', 'Pro', 'Gamer', 'Blade', 'Wolf',
];

function generateRandomName() {
  const adj  = adjectives[Math.floor(Math.random() * adjectives.length)];
  const noun = nouns[Math.floor(Math.random() * nouns.length)];
  const num  = Math.floor(Math.random() * 999);
  return `${adj}${noun}${num}`;
}

// ============================================================
// STATE
// ============================================================
const activeBots = new Map();
let totalConnected    = 0;
let totalDisconnected = 0;

// ============================================================
// GERAKAN HUMAN-LIKE
// ============================================================
function startHumanMovement(bot) {
  const directions = ['forward', 'back', 'left', 'right'];

  const interval = setInterval(() => {
    try {
      bot.clearControlStates();
      const cfg = CONFIG.movement;

      if (Math.random() < 0.6) {
        const dir = directions[Math.floor(Math.random() * directions.length)];
        bot.setControlState(dir, true);
        if (Math.random() < cfg.sprintChance) bot.setControlState('sprint', true);
        if (Math.random() < cfg.sneakChance)  bot.setControlState('sneak', true);

        if (Math.random() < cfg.jumpChance) {
          setTimeout(() => {
            try { bot.setControlState('jump', true); } catch (e) {}
            setTimeout(() => { try { bot.setControlState('jump', false); } catch (e) {} }, 300);
          }, 200);
        }

        setTimeout(() => { try { bot.clearControlStates(); } catch (e) {} },
          1000 + Math.random() * 2000);
      }

      if (Math.random() < cfg.lookAroundChance) {
        try {
          bot.look((Math.random() * 2 - 1) * Math.PI, Math.random() * 0.6 - 0.3, false);
        } catch (e) {}
      }
    } catch (e) {}
  }, CONFIG.movement.interval);

  bot._movementInterval = interval;
}

// ============================================================
// CHAT RANDOM
// ============================================================
function startRandomChat(bot) {
  if (!CONFIG.chat.enabled) return;
  const interval = setInterval(() => {
    try {
      const msgs = CONFIG.chat.messages;
      bot.chat(msgs[Math.floor(Math.random() * msgs.length)]);
    } catch (e) {}
  }, CONFIG.chat.interval + Math.random() * 10000);
  bot._chatInterval = interval;
}

// ============================================================
// CLEANUP BOT
// ============================================================
function cleanupBot(botName) {
  const bot = activeBots.get(botName);
  if (!bot) return;
  try { clearInterval(bot._movementInterval); } catch (e) {}
  try { clearInterval(bot._chatInterval); } catch (e) {}
  try { bot.clearControlStates(); } catch (e) {}
  activeBots.delete(botName);
}

// ============================================================
// BUAT SATU BOT
// ============================================================
function createBot(botName, index) {
  console.log(`  [Bot ${String(index + 1).padStart(3)}] Connecting → ${botName}...`);

  let bot;
  try {
    bot = mineflayer.createBot({
      host    : CONFIG.host,
      port    : CONFIG.port,
      username: botName,
      version : CONFIG.version,
      hideErrors           : false,
      checkTimeoutInterval : 30000,
    });
  } catch (err) {
    console.error(`  ❌ [${botName}] Gagal buat bot: ${err.message}`);
    return;
  }

  activeBots.set(botName, bot);

  bot.once('spawn', () => {
    totalConnected++;
    console.log(`  ✅ [${botName}] Connected! (Aktif: ${activeBots.size})`);
    if (CONFIG.movement.enabled) startHumanMovement(bot);
    startRandomChat(bot);
  });

  bot.on('kicked', (reason) => {
    totalDisconnected++;
    let r = reason;
    try { r = JSON.parse(reason)?.text || reason; } catch (e) {}
    console.log(`  ⚠️  [${botName}] Kicked: ${r}`);
    cleanupBot(botName);
    if (CONFIG.autoReconnect) {
      console.log(`  🔄 [${botName}] Reconnect dalam ${CONFIG.reconnectDelay / 1000}s...`);
      setTimeout(() => createBot(botName, index), CONFIG.reconnectDelay);
    }
  });

  bot.on('error', (err) => {
    // Filter error ECONNREFUSED agar tidak spam
    if (err.code === 'ECONNREFUSED') {
      console.log(`  ❌ [${botName}] Koneksi ditolak — cek IP/port server!`);
    } else if (err.code === 'ENOTFOUND') {
      console.log(`  ❌ [${botName}] Domain tidak ditemukan — cek domain server!`);
    } else {
      console.log(`  ❌ [${botName}] Error: ${err.message}`);
    }
    cleanupBot(botName);
    if (CONFIG.autoReconnect) {
      setTimeout(() => createBot(botName, index), CONFIG.reconnectDelay);
    }
  });

  bot.on('end', (reason) => {
    totalDisconnected++;
    console.log(`  🔌 [${botName}] Disconnect: ${reason}`);
    cleanupBot(botName);
    if (CONFIG.autoReconnect && reason !== 'manual') {
      setTimeout(() => createBot(botName, index), CONFIG.reconnectDelay);
    }
  });

  return bot;
}

// ============================================================
// SPAWN SEMUA BOT BERTAHAP
// ============================================================
async function spawnAllBots() {
  console.log('──────────────────────────────────────────────────────────');
  console.log(`  Server  : ${CONFIG.host}:${CONFIG.port}`);
  console.log(`  Versi   : ${CONFIG.version}`);
  console.log(`  Jumlah  : ${CONFIG.botCount} bot`);
  console.log(`  Delay   : ${CONFIG.spawnDelay}ms antar bot`);
  console.log('──────────────────────────────────────────────────────────');
  console.log('  Spawning bot...\n');

  const botNames = new Set();
  while (botNames.size < CONFIG.botCount) {
    botNames.add(generateRandomName());
  }

  const names = Array.from(botNames);
  for (let i = 0; i < CONFIG.botCount; i++) {
    createBot(names[i], i);
    if (i < CONFIG.botCount - 1) {
      await new Promise(resolve => setTimeout(resolve, CONFIG.spawnDelay));
    }
  }

  console.log('\n  ✅ Semua bot sudah di-spawn!');
  console.log('  📊 Status monitor aktif tiap 15 detik...\n');

  // ✅ FIX: Status monitor jalan SETELAH semua input & spawn selesai
  setInterval(() => {
    console.log(`\n  📊 STATUS → Aktif: ${activeBots.size} | Connect: ${totalConnected} | Disconnect: ${totalDisconnected}\n`);
  }, 15000);
}

// ============================================================
// CTRL+C — Matikan semua bot dengan bersih
// ============================================================
process.on('SIGINT', () => {
  console.log('\n\n  🛑 Menghentikan semua bot...');
  for (const [name, bot] of activeBots) {
    try { bot.quit('Script dihentikan'); } catch (e) {}
    cleanupBot(name);
  }
  console.log('  ✅ Semua bot disconnect. Bye!\n');
  process.exit(0);
});

// ============================================================
// MAIN — Input dulu, baru spawn
// ============================================================
(async () => {
  const input = await getInput();   // ← tunggu semua input selesai
  CONFIG.host     = input.host;
  CONFIG.port     = input.port;
  CONFIG.botCount = input.botCount;
  CONFIG.version  = input.version;
  await spawnAllBots();             // ← baru spawn bot
})();
