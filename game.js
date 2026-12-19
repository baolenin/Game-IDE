// game.js - Logic chính cho "Cao Tốc Sinh Tồn"
// Auto-trim UI (lọc bỏ chấm sáng ✦ thừa trên khung thẻ) + Scroll nội bộ drawer + SVG weather icons + AudioManager + i18n
import { GAME_CONFIG, ASSET_PATHS, getUpgradeCost, getPrestigeReqCoins, getPrestigeGain } from "./config.js";
import { GACHA_POOL, RARITY_CONFIG, rollFromGachaPool } from "./data-gacha.js";
import { audioManager } from "./audio.js";
import { i18n } from "./i18n.js";

const t = (key, vars) => i18n.t(key, vars);

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

// Helper hiển thị icon tiền tệ không nền kèm fallback emoji nếu thiếu ảnh
function resIcon(kind, small = false) {
  const map = {
    coin: { src: ASSET_PATHS.icons?.coin, fb: "💰" },
    gem: { src: ASSET_PATHS.icons?.gem, fb: "💎" },
    ticket: { src: ASSET_PATHS.icons?.ticket, fb: "🎟️" },
  };
  const info = map[kind] || map.coin;
  if (!info.src) return info.fb;
  return `<img class="res-icon${small ? " sm" : ""}" src="${info.src}" alt="${kind}" onerror="this.replaceWith(document.createTextNode('${info.fb}'))" />`;
}

// Icon SVG sắc nét cho cả 4 thời tiết (khắc phục lỗi font ô vuông trắng ở "Sương")
function getWeatherIconSvg(id) {
  if (id === "clear") {
    return `<svg class="weather-icon" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3.6" fill="#ffd166" stroke="#b37412" stroke-width="0.9"/>
      <g stroke="#ffd166" stroke-width="1.3" stroke-linecap="round">
        <line x1="8" y1="1.3" x2="8" y2="2.9"/><line x1="8" y1="13.1" x2="8" y2="14.7"/>
        <line x1="1.3" y1="8" x2="2.9" y2="8"/><line x1="13.1" y1="8" x2="14.7" y2="8"/>
        <line x1="3.3" y1="3.3" x2="4.4" y2="4.4"/><line x1="11.6" y1="11.6" x2="12.7" y2="12.7"/>
        <line x1="12.7" y1="3.3" x2="11.6" y2="4.4"/><line x1="4.4" y1="11.6" x2="3.3" y2="12.7"/>
      </g>
    </svg>`;
  }
  if (id === "rain") {
    return `<svg class="weather-icon" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.2 10.2h7.6a2.3 2.3 0 0 0 .3-4.6A3.4 3.4 0 0 0 5.5 4.8a2.7 2.7 0 0 0-1.3 5.4Z" fill="#cbd5e1" stroke="#334155" stroke-width="0.8"/>
      <g stroke="#67dcff" stroke-width="1.3" stroke-linecap="round">
        <line x1="5.6" y1="11.5" x2="4.7" y2="14.1"/>
        <line x1="8.7" y1="11.5" x2="7.8" y2="14.1"/>
        <line x1="11.6" y1="11.5" x2="10.7" y2="14.1"/>
      </g>
    </svg>`;
  }
  if (id === "fog") {
    return `<svg class="weather-icon" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2.2" y="3.5" width="9.8" height="2" rx="1" fill="#e2e8f0"/>
      <rect x="4" y="7" width="10.2" height="2" rx="1" fill="#cbd5e1"/>
      <rect x="1.8" y="10.5" width="9.4" height="2" rx="1" fill="#94a3b8"/>
    </svg>`;
  }
  return `<svg class="weather-icon" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M2 5.5h8.2a1.6 1.6 0 1 0-1.3-2.5" fill="none" stroke="#f0c27b" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M1.5 9h10.8a1.6 1.6 0 1 1-1.2 2.6" fill="none" stroke="#d99a4e" stroke-width="1.4" stroke-linecap="round"/>
    <circle cx="13.2" cy="5.8" r="1" fill="#f5d5a3"/>
    <circle cx="4.5" cy="12.6" r="1" fill="#e6b97a"/>
  </svg>`;
}

// Lọc bỏ các mảnh sáng lẻ/chấm watermark ✦ tách rời (và mỏm thừa bất đối xứng ở góc dưới-phải) trên khung thẻ
function stripDetachedArtifactsFromImage(imgData, dw, dh) {
  const data = imgData.data;
  const total = dw * dh;
  const solidThresh = 45;
  const labels = new Int32Array(total);
  const queue = new Int32Array(total);
  const areas = [0];
  const sumX = [0];
  const sumY = [0];
  let curLabel = 0;

  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      const idx = y * dw + x;
      if (labels[idx] !== 0 || data[idx * 4 + 3] <= solidThresh) continue;

      curLabel += 1;
      let head = 0;
      let tail = 0;
      queue[tail++] = idx;
      labels[idx] = curLabel;
      let cnt = 0;
      let sx = 0;
      let sy = 0;

      while (head < tail) {
        const cur = queue[head++];
        const cx = cur % dw;
        const cy = (cur - cx) / dw;
        cnt += 1;
        sx += cx;
        sy += cy;

        if (cx > 0) {
          const n = cur - 1;
          if (labels[n] === 0 && data[n * 4 + 3] > solidThresh) {
            labels[n] = curLabel;
            queue[tail++] = n;
          }
        }
        if (cx + 1 < dw) {
          const n = cur + 1;
          if (labels[n] === 0 && data[n * 4 + 3] > solidThresh) {
            labels[n] = curLabel;
            queue[tail++] = n;
          }
        }
        if (cy > 0) {
          const n = cur - dw;
          if (labels[n] === 0 && data[n * 4 + 3] > solidThresh) {
            labels[n] = curLabel;
            queue[tail++] = n;
          }
        }
        if (cy + 1 < dh) {
          const n = cur + dw;
          if (labels[n] === 0 && data[n * 4 + 3] > solidThresh) {
            labels[n] = curLabel;
            queue[tail++] = n;
          }
        }
      }

      areas.push(cnt);
      sumX.push(sx);
      sumY.push(sy);
    }
  }

  let maxArea = 0;
  for (let lid = 1; lid <= curLabel; lid++) {
    if (areas[lid] > maxArea) maxArea = areas[lid];
  }
  if (maxArea <= 0) return false;

  const kept = new Uint8Array(curLabel + 1);
  let removedAny = false;
  for (let lid = 1; lid <= curLabel; lid++) {
    const meanX = sumX[lid] / areas[lid];
    const meanY = sumY[lid] / areas[lid];
    const inBottomRight = meanX > dw * 0.65 && meanY > dh * 0.65;
    const minKeep = maxArea * (inBottomRight ? 0.12 : 0.05);
    if (areas[lid] >= minKeep) {
      kept[lid] = 1;
    } else {
      removedAny = true;
    }
  }

  if (removedAny) {
    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const idx = y * dw + x;
        const lid = labels[idx];
        if (lid > 0 && !kept[lid]) {
          data[idx * 4 + 3] = 0;
          // Xóa luôn viền mờ bán trong suốt (bán kính 2px) quanh mảnh bị loại mà không chạm khung chính
          for (let dy = -2; dy <= 2; dy++) {
            const ny = y + dy;
            if (ny < 0 || ny >= dh) continue;
            for (let dx = -2; dx <= 2; dx++) {
              const nx = x + dx;
              if (nx < 0 || nx >= dw) continue;
              const nIdx = ny * dw + nx;
              if (!kept[labels[nIdx]] && data[nIdx * 4 + 3] < 120) {
                data[nIdx * 4 + 3] = 0;
              }
            }
          }
        }
      }
    }
  }

  // Dự phòng trường hợp chấm ✦ dính sát viền góc dưới-phải qua 1-2px bóng mờ
  let minX = dw, minY = dh, maxX = -1, maxY = -1;
  for (let y = 0; y < dh; y++) {
    for (let x = 0; x < dw; x++) {
      if (data[(y * dw + x) * 4 + 3] > 60) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX >= minX && maxY >= minY) {
    const boxW = maxX - minX + 1;
    const boxH = maxY - minY + 1;

    // Quét từ đáy lên: nếu hàng chỉ có mảnh hẹp nằm hẳn ở góc phải (không có chân đối xứng bên trái) -> xóa
    const cutLimitY = maxY - Math.floor(boxH * 0.16);
    for (let y = maxY; y > cutLimitY; y--) {
      let rMin = -1, rMax = -1;
      for (let x = minX; x <= maxX; x++) {
        if (data[(y * dw + x) * 4 + 3] > 60) {
          if (rMin === -1) rMin = x;
          rMax = x;
        }
      }
      if (rMin === -1) continue;
      if (rMin - minX > boxW * 0.72 && (rMax - rMin + 1) < boxW * 0.22) {
        for (let x = rMin; x <= rMax; x++) {
          data[(y * dw + x) * 4 + 3] = 0;
        }
        removedAny = true;
      } else {
        break;
      }
    }

    // Quét từ cạnh phải vào: nếu cột chỉ có mảnh hẹp nằm hẳn ở góc dưới -> xóa
    const cutLimitX = maxX - Math.floor(boxW * 0.16);
    for (let x = maxX; x > cutLimitX; x--) {
      let cMin = -1, cMax = -1;
      for (let y = minY; y <= maxY; y++) {
        if (data[(y * dw + x) * 4 + 3] > 60) {
          if (cMin === -1) cMin = y;
          cMax = y;
        }
      }
      if (cMin === -1) continue;
      if (cMin - minY > boxH * 0.72 && (cMax - cMin + 1) < boxH * 0.22) {
        for (let y = cMin; y <= cMax; y++) {
          data[(y * dw + x) * 4 + 3] = 0;
        }
        removedAny = true;
      } else {
        break;
      }
    }
  }

  return removedAny;
}

// Tự động cắt sát viền trong suốt thừa của ảnh UI (hỗ trợ lọc bỏ chấm ✦ cho khung thẻ)
function trimImageToDataUrl(src, options = {}) {
  const stripArtifacts = Boolean(options.stripArtifacts);
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) return resolve(null);

        const scale = Math.min(1, 1024 / Math.max(w, h));
        const dw = Math.max(1, Math.round(w * scale));
        const dh = Math.max(1, Math.round(h * scale));

        const off = document.createElement("canvas");
        off.width = dw;
        off.height = dh;
        const octx = off.getContext("2d");
        octx.drawImage(img, 0, 0, dw, dh);
        const imgData = octx.getImageData(0, 0, dw, dh);
        const data = imgData.data;

        let modified = false;
        if (stripArtifacts) {
          modified = stripDetachedArtifactsFromImage(imgData, dw, dh);
          if (modified) {
            octx.putImageData(imgData, 0, 0);
          }
        }

        let minX = dw, minY = dh, maxX = -1, maxY = -1;
        for (let y = 0; y < dh; y++) {
          for (let x = 0; x < dw; x++) {
            if (data[(y * dw + x) * 4 + 3] > 60) {
              if (x < minX) minX = x;
              if (y < minY) minY = y;
              if (x > maxX) maxX = x;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (maxX < minX || maxY < minY) return resolve(null);
        if (!modified && minX <= 2 && minY <= 2 && maxX >= dw - 3 && maxY >= dh - 3) {
          return resolve(null);
        }

        const cw = maxX - minX + 1;
        const ch = maxY - minY + 1;
        const out = document.createElement("canvas");
        out.width = cw;
        out.height = ch;
        const outCtx = out.getContext("2d");
        outCtx.drawImage(off, minX, minY, cw, ch, 0, 0, cw, ch);
        resolve(out.toDataURL("image/png"));
      } catch (e) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function autoTrimUiAssets() {
  const root = document.documentElement;
  const targets = [
    ["--ui-hud", ASSET_PATHS.ui?.hud, false],
    ["--ui-page", ASSET_PATHS.ui?.page, false],
    ["--ui-card", ASSET_PATHS.ui?.card, true],
    ["--ui-btn", ASSET_PATHS.ui?.button, false],
    ["--ui-btn-hide", ASSET_PATHS.ui?.buttonHide, false],
  ];
  targets.forEach(([cssVar, src, stripArtifacts]) => {
    if (!src) return;
    trimImageToDataUrl(src, { stripArtifacts }).then((dataUrl) => {
      if (dataUrl) {
        root.style.setProperty(cssVar, `url("${dataUrl}")`);
      }
    });
  });
}

function applyConfiguredUiAssets() {
  const root = document.documentElement;
  if (ASSET_PATHS.ui?.hud) root.style.setProperty("--ui-hud", `url("${ASSET_PATHS.ui.hud}")`);
  if (ASSET_PATHS.ui?.page) root.style.setProperty("--ui-page", `url("${ASSET_PATHS.ui.page}")`);
  if (ASSET_PATHS.ui?.card) root.style.setProperty("--ui-card", `url("${ASSET_PATHS.ui.card}")`);
  if (ASSET_PATHS.ui?.button) root.style.setProperty("--ui-btn", `url("${ASSET_PATHS.ui.button}")`);
  if (ASSET_PATHS.ui?.buttonHide) root.style.setProperty("--ui-btn-hide", `url("${ASSET_PATHS.ui.buttonHide}")`);

  const imgMap = [
    ["hud-coin-icon", ASSET_PATHS.icons?.coin],
    ["hud-gem-icon", ASSET_PATHS.icons?.gem],
    ["img-quick-shop", ASSET_PATHS.icons?.shop],
    ["img-quick-daily", ASSET_PATHS.icons?.daily],
    ["img-quick-rookie", ASSET_PATHS.icons?.rookie],
    ["img-quick-settings", ASSET_PATHS.icons?.settings],
    ["img-nav-upgrades", ASSET_PATHS.icons?.navUpgrades],
    ["img-nav-prestige", ASSET_PATHS.icons?.navPrestige],
    ["img-nav-quests", ASSET_PATHS.icons?.navQuests],
    ["img-nav-collection", ASSET_PATHS.icons?.navCollection],
  ];
  imgMap.forEach(([id, src]) => {
    const el = document.getElementById(id);
    if (el && src) el.src = src;
  });

  autoTrimUiAssets();
}

function getGiftCodesTable() {
  return GAME_CONFIG.giftCodes || {};
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function weekKey() {
  const d = new Date();
  const oneJan = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - oneJan) / 86400000) + oneJan.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${week}`;
}

function defaultState() {
  return {
    saveVersion: GAME_CONFIG.saveVersion,
    coins: 50,
    lifetimeCoins: 50,
    gems: 80,
    gachaTickets: 0,
    prestigeMult: 1.0,
    prestigeCount: 0,
    mapId: 1,
    highestMapId: 1,
    storyQuestIdx: 0,
    offlineUpgraded8h: false,
    nodes: {
      scavenge: { lvl: 1 },
      convoy: { lvl: 1 },
      shelter: { lvl: 1 },
    },
    queues: {
      scrap: 0,
      shelter: 0,
    },
    ownedGacha: {},
    gachaLevels: {},
    equippedSlots: { scavenge: null, convoy: null, shelter: null },
    dailyLogin: { streak: 0, lastClaimDate: "" },
    rookie14: { claimedDays: 0, lastClaimDate: "" },
    usedCodes: [],
    dailyCounters: {
      date: todayKey(),
      hireFreeRollsUsed: 0,
      hireAdRollsUsed: 0,
      itemFreeRollsUsed: 0,
      itemAdRollsUsed: 0,
      upgradesToday: 0,
      rollsToday: 0,
      adsToday: 0,
      claimed: [],
    },
    weeklyCounters: {
      week: weekKey(),
      upgradesWeek: 0,
      rollsWeek: 0,
      prestigeWeek: 0,
      claimed: [],
    },
    lastSeen: Date.now(),
  };
}

function loadState() {
  const base = defaultState();
  try {
    const raw = localStorage.getItem(GAME_CONFIG.saveKey);
    if (!raw) return base;
    const saved = JSON.parse(raw);
    const mapId = saved.mapId || 1;

    const rawOwned = { ...(saved.ownedGacha || {}) };
    const rawLevels = { ...(saved.gachaLevels || {}) };
    for (const [id, count] of Object.entries(rawOwned)) {
      if (count > 0 && !rawLevels[id]) {
        rawLevels[id] = 1;
        rawOwned[id] = Math.max(0, count - 1);
      }
    }

    const dc = { ...base.dailyCounters, ...(saved.dailyCounters || {}) };
    if (saved.dailyCounters && saved.dailyCounters.freeRollsUsed && dc.hireFreeRollsUsed === 0) {
      dc.hireFreeRollsUsed = saved.dailyCounters.freeRollsUsed;
    }
    if (saved.dailyCounters && saved.dailyCounters.adRollsUsed && dc.hireAdRollsUsed === 0) {
      dc.hireAdRollsUsed = saved.dailyCounters.adRollsUsed;
    }

    return {
      ...base,
      ...saved,
      saveVersion: GAME_CONFIG.saveVersion,
      mapId,
      highestMapId: Math.max(mapId, saved.highestMapId || 1),
      storyQuestIdx: Number.isFinite(saved.storyQuestIdx) ? saved.storyQuestIdx : 0,
      nodes: { ...base.nodes, ...(saved.nodes || {}) },
      queues: { ...base.queues, ...(saved.queues || {}) },
      ownedGacha: rawOwned,
      gachaLevels: rawLevels,
      equippedSlots: { ...base.equippedSlots, ...(saved.equippedSlots || {}) },
      dailyLogin: { ...base.dailyLogin, ...(saved.dailyLogin || {}) },
      rookie14: { ...base.rookie14, ...(saved.rookie14 || {}) },
      usedCodes: Array.isArray(saved.usedCodes) ? [...saved.usedCodes] : [],
      dailyCounters: dc,
      weeklyCounters: { ...base.weeklyCounters, ...(saved.weeklyCounters || {}) },
    };
  } catch (e) {
    return base;
  }
}

let state = loadState();
let activeDrawerTab = null;
let questSubTab = "daily";
let collectionSubTab = "hire";
let buyMode = "1";
let focusedUpgradeKey = null;
let focusClearTimer = null;
let isResetting = false;
let isRollingGacha = false;
let giftCodeFeedback = { text: "", ok: false };
let toastTimer = null;

function resetCycleCountersIfNeeded() {
  const tk = todayKey();
  if (state.dailyCounters.date !== tk) {
    state.dailyCounters = {
      date: tk,
      hireFreeRollsUsed: 0,
      hireAdRollsUsed: 0,
      itemFreeRollsUsed: 0,
      itemAdRollsUsed: 0,
      upgradesToday: 0,
      rollsToday: 0,
      adsToday: 0,
      claimed: [],
    };
  }
  const wk = weekKey();
  if (state.weeklyCounters.week !== wk) {
    state.weeklyCounters = { week: wk, upgradesWeek: 0, rollsWeek: 0, prestigeWeek: 0, claimed: [] };
  }
}
resetCycleCountersIfNeeded();

function saveState() {
  if (isResetting) return;
  state.lastSeen = Date.now();
  try {
    localStorage.setItem(GAME_CONFIG.saveKey, JSON.stringify(state));
  } catch (e) {}
}

function clearCacheAndRestart() {
  isResetting = true;
  audioManager.playUiClick();
  try {
    localStorage.removeItem(GAME_CONFIG.saveKey);
    if ("caches" in window) {
      caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
    }
  } catch (e) {}
  setTimeout(() => {
    window.location.reload();
  }, 150);
}

function fmt(num) {
  if (num >= 1e9) return (num / 1e9).toFixed(2) + "B";
  if (num >= 1e6) return (num / 1e6).toFixed(2) + "M";
  if (num >= 1e3) return (num / 1e3).toFixed(1) + "K";
  return Math.floor(num).toString();
}

function formatRewardHtml(coins = 0, gems = 0, tickets = 0, smallIcon = false) {
  const parts = [];
  if (coins > 0) parts.push(`${fmt(coins)} ${resIcon("coin", smallIcon)}`);
  if (gems > 0) parts.push(`${fmt(gems)} ${resIcon("gem", smallIcon)}`);
  if (tickets > 0) parts.push(`${tickets} ${resIcon("ticket", smallIcon)}`);
  return parts.join(" + ");
}

function showToast(html) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.innerHTML = html;
  el.classList.add("show");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("show");
  }, 2100);
}

function getLocalizedMapName(map) {
  if (!map) return "";
  return i18n.getLang() === "en" && map.nameEn ? map.nameEn : map.name;
}

function getLocalizedItemName(item) {
  if (!item) return "";
  return i18n.getLang() === "en" && item.nameEn ? item.nameEn : item.name;
}

function getLocalizedRarity(rarity) {
  const cfg = RARITY_CONFIG[rarity] || RARITY_CONFIG.common;
  return i18n.getLang() === "en" ? cfg.labelEn : cfg.label;
}

function getLocalizedNode(key) {
  const cfg = GAME_CONFIG.nodes[key];
  const isEn = i18n.getLang() === "en";
  return {
    name: isEn && cfg.nameEn ? cfg.nameEn : cfg.name,
    role: isEn && cfg.roleEn ? cfg.roleEn : cfg.role,
  };
}

function applyStaticTranslations() {
  document.documentElement.lang = i18n.getLang();
  document.title = t("pageTitle");

  const mapText = [
    ["lbl-quick-shop", "quickShop"],
    ["lbl-quick-daily", "quickDaily"],
    ["lbl-quick-rookie", "quickRookie"],
    ["lbl-quick-settings", "quickSettings"],
    ["lbl-nav-upgrades", "navUpgrades"],
    ["lbl-nav-prestige", "navPrestige"],
    ["lbl-nav-quests", "navQuests"],
    ["lbl-nav-collection", "navCollection"],
    ["lbl-world-base", "nodeShelterName"],
    ["lbl-world-scrap", "nodeScavengeName"],
    ["lbl-world-convoy", "nodeConvoyName"],
    ["base-slow", "slowTag"],
    ["scrap-slow", "slowTag"],
    ["convoy-slow", "slowTag"],
    ["lbl-queue-base", "queueShelter"],
    ["lbl-queue-scrap", "queueScrap"],
    ["lbl-tap-upgrade", "tapToUpgrade"],
  ];
  mapText.forEach(([id, key]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t(key);
  });
}

// ---- BỘ SƯU TẬP (HIRE & ITEM + NÂNG SAO TỪ 5 BẢN TRÙNG) ----
function getDupReq() {
  return GAME_CONFIG.collection?.duplicatesPerUpgrade ?? 5;
}

function getItemLevel(itemId) {
  return state.gachaLevels[itemId] || 0;
}

function getItemDupCount(itemId) {
  return state.ownedGacha[itemId] || 0;
}

function getItemBonus(item, lvl = getItemLevel(item.id)) {
  if (lvl <= 0) return 0;
  return Number((item.bonusVal * lvl).toFixed(2));
}

function hasUpgradeableInCategory(category = null) {
  const req = getDupReq();
  return GACHA_POOL.some((item) => {
    if (category && item.category !== category) return false;
    return getItemLevel(item.id) > 0 && getItemDupCount(item.id) >= req;
  });
}

function getCategoryFreeRollsLeft(category) {
  const cfg = GAME_CONFIG.collection[category];
  const usedKey = category === "hire" ? "hireFreeRollsUsed" : "itemFreeRollsUsed";
  return Math.max(0, cfg.dailyFreeRolls - (state.dailyCounters[usedKey] || 0));
}

function getCategoryAdRollsLeft(category) {
  const cfg = GAME_CONFIG.collection[category];
  const usedKey = category === "hire" ? "hireAdRollsUsed" : "itemAdRollsUsed";
  return Math.max(0, cfg.dailyAdRolls - (state.dailyCounters[usedKey] || 0));
}

function getGachaTotalBonus() {
  let bonus = 0;
  for (const item of GACHA_POOL) {
    const lvl = getItemLevel(item.id);
    if (lvl > 0) bonus += item.bonusVal * lvl;
  }
  return Number(bonus.toFixed(2));
}

function getGachaTotalMult() {
  return 1 + getGachaTotalBonus();
}

function getTotalMult() {
  return state.prestigeMult * getGachaTotalMult();
}

// ---- QUẢN LÝ PRESTIGE & MAP ----
function getCurrentMap() {
  return GAME_CONFIG.maps.find((m) => m.id === state.mapId) || GAME_CONFIG.maps[0];
}

function getMaxMapId() {
  return GAME_CONFIG.maps.reduce((mx, m) => Math.max(mx, m.id), 1);
}

function getMapReqPrestige(map) {
  if (!map) return 0;
  return Number.isFinite(map.prestigeReq) ? map.prestigeReq : Math.max(0, map.id - 1);
}

function getMapUnlockCost(map) {
  if (!map || map.id <= 1) return 0;
  if (Number.isFinite(map.unlockCostCoins)) return map.unlockCostCoins;
  const prevIdx = Math.max(0, getMapReqPrestige(map) - 1);
  return Math.floor(getPrestigeReqCoins(prevIdx) * 0.7);
}

function getNodeRates() {
  const map = getCurrentMap();
  const mult = map.valueMult * getTotalMult();
  const nS = GAME_CONFIG.nodes.scavenge;
  const nC = GAME_CONFIG.nodes.convoy;
  const nH = GAME_CONFIG.nodes.shelter;

  const scavengeRate = (nS.baseOutput * Math.pow(nS.outputGrowth, state.nodes.scavenge.lvl - 1) * mult) / nS.cycleSeconds;
  const convoyRate = (nC.baseCapacity * Math.pow(nC.capacityGrowth, state.nodes.convoy.lvl - 1) * mult) / nC.cycleSeconds;
  const shelterRate = (nH.baseRate * Math.pow(nH.rateGrowth, state.nodes.shelter.lvl - 1) * mult) / nH.cycleSeconds;

  const minRate = Math.min(scavengeRate, convoyRate, shelterRate);
  const maxRate = Math.max(scavengeRate, convoyRate, shelterRate);
  const hasBottleneck = maxRate > 0 && minRate < maxRate * 0.985;

  const bottlenecks = {
    scavenge: hasBottleneck && scavengeRate <= minRate * 1.01,
    convoy: hasBottleneck && convoyRate <= minRate * 1.01,
    shelter: hasBottleneck && shelterRate <= minRate * 1.01,
  };

  return { scavengeRate, convoyRate, shelterRate, effectiveRate: minRate, bottlenecks };
}

function calcMultiUpgrade(key, currentLvl, costMult, mode, coins) {
  if (mode === "max") {
    let total = 0;
    let count = 0;
    for (let i = 0; i < 500; i++) {
      const c = getUpgradeCost(key, currentLvl + i, costMult);
      if (total + c <= coins) {
        total += c;
        count += 1;
      } else {
        break;
      }
    }
    if (count === 0) {
      return { count: 0, totalCost: getUpgradeCost(key, currentLvl, costMult), displayCount: 1, canBuy: false };
    }
    return { count, totalCost: total, displayCount: count, canBuy: true };
  }
  const n = Number(mode) || 1;
  let total = 0;
  for (let i = 0; i < n; i++) {
    total += getUpgradeCost(key, currentLvl + i, costMult);
  }
  return { count: n, totalCost: total, displayCount: n, canBuy: coins >= total };
}

// ---- NHIỆM VỤ LUỒNG GAME ----
function getStoryQuest(idx) {
  const maxMapId = getMaxMapId();
  const fixed = [
    { type: "node_lvl", targetKey: "scavenge", target: 2, labelKey: "storyUpScavenge", coins: 80, gems: 5, tickets: 0 },
    { type: "node_lvl", targetKey: "convoy", target: 2, labelKey: "storyUpConvoy", coins: 100, gems: 5, tickets: 0 },
    { type: "node_lvl", targetKey: "shelter", target: 2, labelKey: "storyUpShelter", coins: 120, gems: 5, tickets: 0 },
    { type: "node_lvl", targetKey: "scavenge", target: 5, labelKey: "storyUpScavenge", coins: 350, gems: 10, tickets: 0 },
    { type: "node_lvl", targetKey: "convoy", target: 5, labelKey: "storyUpConvoy", coins: 400, gems: 10, tickets: 0 },
    { type: "node_lvl", targetKey: "shelter", target: 5, labelKey: "storyUpShelter", coins: 450, gems: 10, tickets: 1 },
    { type: "node_lvl", targetKey: "scavenge", target: 10, labelKey: "storyUpScavenge", coins: 900, gems: 15, tickets: 0 },
    { type: "node_lvl", targetKey: "convoy", target: 10, labelKey: "storyUpConvoy", coins: 1000, gems: 15, tickets: 0 },
    { type: "node_lvl", targetKey: "shelter", target: 10, labelKey: "storyUpShelter", coins: 1200, gems: 20, tickets: 1 },
    { type: "prestige", target: 1, labelKey: "storyPrestige", labelVars: { n: 1 }, coins: 1500, gems: 30, tickets: 1 },
    maxMapId >= 2
      ? { type: "map", target: 2, labelKey: "storyMap", labelVars: { n: 2 }, coins: 2000, gems: 35, tickets: 1 }
      : { type: "lifetime", target: getPrestigeReqCoins(1), labelKey: "storyLifetime", coins: 2000, gems: 35, tickets: 1 },
  ];

  if (idx < fixed.length) return fixed[idx];

  const extra = idx - fixed.length;
  const cycle = Math.floor(extra / 5);
  const step = extra % 5;
  const targetLvl = 15 + cycle * 10;
  const targetPrestige = 2 + cycle;
  const targetMap = 3 + cycle;
  const scale = Math.pow(2.2, cycle);

  if (step === 0) return { type: "node_lvl", targetKey: "scavenge", target: targetLvl, labelKey: "storyUpScavenge", coins: Math.floor(2500 * scale), gems: 15 + cycle * 5, tickets: 0 };
  if (step === 1) return { type: "node_lvl", targetKey: "convoy", target: targetLvl, labelKey: "storyUpConvoy", coins: Math.floor(2800 * scale), gems: 15 + cycle * 5, tickets: 0 };
  if (step === 2) return { type: "node_lvl", targetKey: "shelter", target: targetLvl, labelKey: "storyUpShelter", coins: Math.floor(3200 * scale), gems: 20 + cycle * 5, tickets: 1 };
  if (step === 3) return { type: "prestige", target: targetPrestige, labelKey: "storyPrestige", labelVars: { n: targetPrestige }, coins: Math.floor(4500 * scale), gems: 30 + cycle * 10, tickets: 1 };
  if (targetMap <= maxMapId) {
    return { type: "map", target: targetMap, labelKey: "storyMap", labelVars: { n: targetMap }, coins: Math.floor(6000 * scale), gems: 35 + cycle * 10, tickets: 1 };
  }
  return { type: "lifetime", target: getPrestigeReqCoins(targetPrestige), labelKey: "storyLifetime", coins: Math.floor(6000 * scale), gems: 35 + cycle * 10, tickets: 1 };
}

function getStoryQuestStatus() {
  const q = getStoryQuest(state.storyQuestIdx);
  let cur = 0;
  let progressText = "";

  if (q.type === "node_lvl") {
    cur = state.nodes[q.targetKey]?.lvl || 1;
    progressText = `${Math.min(cur, q.target)}/${q.target}`;
  } else if (q.type === "prestige") {
    cur = state.prestigeCount;
    progressText = `${Math.min(cur, q.target)}/${q.target}`;
  } else if (q.type === "map") {
    cur = state.highestMapId;
    progressText = `${Math.min(cur, q.target)}/${q.target}`;
  } else {
    cur = state.lifetimeCoins;
    progressText = `${fmt(Math.min(cur, q.target))}/${fmt(q.target)}`;
  }

  const pct = Math.min(100, (cur / Math.max(1, q.target)) * 100);
  const done = cur >= q.target;
  const label = t(q.labelKey, q.labelVars || {});
  const rewardHtml = formatRewardHtml(q.coins, q.gems, q.tickets, true);

  return { q, label, cur, progressText, pct, done, rewardHtml };
}

function renderStoryQuestBar() {
  const bar = document.getElementById("story-quest-bar");
  const titleEl = document.getElementById("sq-title");
  const progEl = document.getElementById("sq-progress");
  const rewardEl = document.getElementById("sq-reward");
  const fillEl = document.getElementById("sq-fill");
  if (!bar) return;

  const st = getStoryQuestStatus();
  titleEl.textContent = st.done ? `✓ ${st.label}` : st.label;
  progEl.textContent = st.progressText;
  fillEl.style.width = `${st.pct}%`;

  if (st.done) {
    bar.classList.remove("pending");
    bar.classList.add("ready");
    rewardEl.innerHTML = t("storyClaimNow", { reward: st.rewardHtml });
  } else {
    bar.classList.remove("ready");
    bar.classList.add("pending");
    if (st.q.type === "prestige") {
      const req = getPrestigeReqCoins(state.prestigeCount);
      rewardEl.innerHTML = t("storyNeedPrestige", {
        cur: fmt(Math.min(state.lifetimeCoins, req)),
        req: `${fmt(req)} ${resIcon("coin", true)}`,
        reward: st.rewardHtml,
      });
    } else if (st.q.type === "map") {
      const mapObj = GAME_CONFIG.maps.find((m) => m.id === st.q.target);
      const cost = mapObj ? getMapUnlockCost(mapObj) : 0;
      const pReq = mapObj ? getMapReqPrestige(mapObj) : st.q.target - 1;
      rewardEl.innerHTML = t("storyNeedMap", {
        p: pReq,
        cost: `${fmt(cost)} ${resIcon("coin", true)}`,
        reward: st.rewardHtml,
      });
    } else {
      rewardEl.innerHTML = t("storyRewardHint", { reward: st.rewardHtml });
    }
  }
}

function handleStoryQuestClick() {
  const st = getStoryQuestStatus();
  if (st.done) {
    state.storyQuestIdx += 1;
    state.coins += st.q.coins || 0;
    state.lifetimeCoins += st.q.coins || 0;
    state.gems += st.q.gems || 0;
    state.gachaTickets += st.q.tickets || 0;
    audioManager.playClaim();
    showToast(t("toastClaimed", { reward: st.rewardHtml }));
    saveState();
    updateHud();
    if (activeDrawerTab) renderDrawer();
    return;
  }

  if (st.q.type === "node_lvl") {
    openUpgradeFocus(st.q.targetKey);
  } else {
    openDrawer("map");
  }
}

// Tính thu nhập Offline khi mới mở game
function checkOfflineEarnings() {
  const now = Date.now();
  const elapsedSec = Math.floor((now - (state.lastSeen || now)) / 1000);
  if (elapsedSec < 30) return;
  const capHours = state.offlineUpgraded8h ? GAME_CONFIG.offline.upgradedHours : GAME_CONFIG.offline.freeHours;
  const usedSec = Math.min(elapsedSec, capHours * 3600);
  const { effectiveRate } = getNodeRates();
  const earned = Math.floor(usedSec * effectiveRate * GAME_CONFIG.offline.efficiency);
  if (earned > 0) {
    state.coins += earned;
    state.lifetimeCoins += earned;
    showModal(
      t("offlineTitle"),
      t("offlineDesc", {
        mins: Math.floor(usedSec / 60),
        cap: capHours,
        amount: `${fmt(earned)} ${resIcon("coin")}`,
      }),
      [{
        label: t("claimBtn"),
        cls: "btn",
        onClick: () => {
          audioManager.playClaim();
          closeModal();
        },
      }]
    );
  }
}

// ---- MODAL & MOCK QC 3 GIÂY ----
const modalOverlay = document.getElementById("modal-overlay");
const modalBox = document.getElementById("modal-box");
const modalTitle = document.getElementById("modal-title");
const modalDesc = document.getElementById("modal-desc");
const modalActions = document.getElementById("modal-actions");

function showModal(title, descHtml, buttons = [], extraClass = "") {
  modalBox.className = extraClass ? extraClass : "";
  modalTitle.textContent = title;
  modalDesc.innerHTML = descHtml;
  modalActions.innerHTML = "";
  buttons.forEach((b) => {
    const el = document.createElement("button");
    el.className = b.cls || "btn";
    el.innerHTML = b.label;
    el.onclick = b.onClick;
    modalActions.appendChild(el);
  });
  modalOverlay.classList.add("open");
}

function closeModal() {
  modalBox.className = "";
  modalOverlay.classList.remove("open");
}

function playMockAd(onReward) {
  let remain = GAME_CONFIG.collection.adDurationSeconds;
  state.dailyCounters.adsToday += 1;
  audioManager.playUiClick();
  showModal(t("adTitle"), t("adCountdown", { sec: remain }), []);
  const timer = setInterval(() => {
    remain -= 1;
    if (remain <= 0) {
      clearInterval(timer);
      closeModal();
      onReward();
      saveState();
      updateHud();
      if (activeDrawerTab) renderDrawer();
    } else {
      modalDesc.innerHTML = t("adCountdown", { sec: remain });
    }
  }, 1000);
}

// ---- HUD, NÚT ÂM THANH & CHẤM BÁO ----
function syncMuteQuickButton() {
  const s = audioManager.getSettings();
  const btn = document.getElementById("btn-quick-mute");
  const img = document.getElementById("img-quick-mute");
  const label = document.getElementById("mute-label");
  if (!btn || !img || !label) return;
  const muted = !s.enabled || s.masterVol <= 0;
  img.src = muted ? ASSET_PATHS.ui.soundOff : ASSET_PATHS.ui.soundOn;
  label.textContent = muted ? t("soundOff") : t("soundOn");
  btn.classList.toggle("muted", muted);
}

function syncActiveButtons() {
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === activeDrawerTab);
  });
  const quickMap = {
    shop: "btn-quick-shop",
    daily: "btn-quick-daily",
    rookie: "btn-quick-rookie",
    settings: "btn-quick-settings",
  };
  Object.entries(quickMap).forEach(([tab, id]) => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("active", activeDrawerTab === tab);
  });
}

function updateHud() {
  const map = getCurrentMap();
  const totalMult = getTotalMult();
  const reqCoins = getPrestigeReqCoins(state.prestigeCount);
  const gain = getPrestigeGain(state.lifetimeCoins, state.prestigeCount);

  document.getElementById("hud-coins").textContent = fmt(state.coins);
  document.getElementById("hud-gems").textContent = fmt(state.gems);
  document.getElementById("hud-mult").textContent =
    state.lifetimeCoins >= reqCoins && gain > 0
      ? `x${totalMult.toFixed(1)} → +${gain.toFixed(1)}x`
      : `x${totalMult.toFixed(1)}`;

  const { scavengeRate, convoyRate, shelterRate, bottlenecks } = getNodeRates();

  const canUpScav = state.coins >= getUpgradeCost("scavenge", state.nodes.scavenge.lvl, map.costMult);
  const canUpConv = state.coins >= getUpgradeCost("convoy", state.nodes.convoy.lvl, map.costMult);
  const canUpShel = state.coins >= getUpgradeCost("shelter", state.nodes.shelter.lvl, map.costMult);

  document.getElementById("stat-scavenge-rate").textContent = `${fmt(scavengeRate)}/s`;
  document.getElementById("stat-scrap-queue").textContent = fmt(state.queues.scrap);
  document.getElementById("scrap-lv").textContent = t("levelShort", { lvl: state.nodes.scavenge.lvl });
  document.getElementById("world-scrap-stat").classList.toggle("can-upgrade", canUpScav);
  document.getElementById("world-scrap-stat").classList.toggle("is-slow", bottlenecks.scavenge);

  document.getElementById("stat-convoy-rate").textContent = `${fmt(convoyRate)}/s`;
  document.getElementById("convoy-lv").textContent = t("levelShort", { lvl: state.nodes.convoy.lvl });
  document.getElementById("world-convoy-stat").classList.toggle("can-upgrade", canUpConv);
  document.getElementById("world-convoy-stat").classList.toggle("is-slow", bottlenecks.convoy);

  document.getElementById("stat-shelter-rate").textContent = `${fmt(shelterRate)}/s`;
  document.getElementById("stat-shelter-queue").textContent = fmt(state.queues.shelter);
  document.getElementById("base-lv").textContent = t("levelShort", { lvl: state.nodes.shelter.lvl });
  document.getElementById("world-base-stat").classList.toggle("can-upgrade", canUpShel);
  document.getElementById("world-base-stat").classList.toggle("is-slow", bottlenecks.shelter);

  document.getElementById("dot-upgrades").style.display =
    (canUpScav || canUpConv || canUpShel) ? "block" : "none";

  const rookieBtn = document.getElementById("btn-quick-rookie");
  if (state.rookie14.claimedDays >= 14) rookieBtn.classList.add("hidden");
  else rookieBtn.classList.remove("hidden");

  const tk = todayKey();
  document.getElementById("dot-daily").style.display = state.dailyLogin.lastClaimDate !== tk ? "block" : "none";
  document.getElementById("dot-rookie").style.display =
    state.rookie14.claimedDays < 14 && state.rookie14.lastClaimDate !== tk ? "block" : "none";

  const dotCol = document.getElementById("dot-gacha");
  const canStarUp = hasUpgradeableInCategory(null);
  const hasFreeOrTicket =
    getCategoryFreeRollsLeft("hire") > 0 ||
    getCategoryFreeRollsLeft("item") > 0 ||
    state.gachaTickets > 0;

  if (canStarUp) {
    dotCol.style.display = "block";
    dotCol.classList.add("green");
  } else if (hasFreeOrTicket) {
    dotCol.style.display = "block";
    dotCol.classList.remove("green");
  } else {
    dotCol.style.display = "none";
    dotCol.classList.remove("green");
  }

  const anyQuestReady =
    GAME_CONFIG.dailyQuests.some((q) => !state.dailyCounters.claimed.includes(q.id) && state.dailyCounters[q.type] >= q.target) ||
    GAME_CONFIG.weeklyQuests.some((q) => !state.weeklyCounters.claimed.includes(q.id) && state.weeklyCounters[q.type] >= q.target);
  document.getElementById("dot-quests").style.display = anyQuestReady ? "block" : "none";

  renderStoryQuestBar();
  syncMuteQuickButton();
}

// ---- DRAWER ----
const appEl = document.getElementById("app");
const drawer = document.getElementById("drawer");
const drawerTitle = document.getElementById("drawer-title");
const drawerBody = document.getElementById("drawer-body");

function syncDrawerChrome(tab) {
  const isOpen = Boolean(tab);
  appEl.classList.toggle("drawer-open", isOpen);
  drawer.className = isOpen ? `open drawer-tab-${tab}` : "";
}

function openDrawer(tab) {
  if (activeDrawerTab === tab && drawer.classList.contains("open")) {
    closeDrawer();
    return;
  }
  activeDrawerTab = tab;
  syncDrawerChrome(tab);
  audioManager.playTabOpen(tab);
  syncActiveButtons();
  drawerBody.scrollTop = 0;
  renderDrawer();
}

// Cuộn nội bộ trong #drawer-body (thay scrollIntoView để chặn hẳn lỗi giật nhún khung game)
function scrollDrawerCardIntoView(nodeKey) {
  const targetCard = drawerBody.querySelector(`[data-node-card="${nodeKey}"]`);
  if (!targetCard) return;

  const bodyRect = drawerBody.getBoundingClientRect();
  const cardRect = targetCard.getBoundingClientRect();
  const viewTop = drawerBody.scrollTop;
  const relTop = cardRect.top - bodyRect.top + viewTop;
  const relBottom = cardRect.bottom - bodyRect.top + viewTop;
  const viewBottom = viewTop + drawerBody.clientHeight;
  let nextScroll = viewTop;

  if (relTop < viewTop) {
    nextScroll = Math.max(0, relTop - 6);
  } else if (relBottom > viewBottom) {
    nextScroll = Math.max(0, relBottom - drawerBody.clientHeight + 10);
  }

  if (Math.abs(nextScroll - viewTop) > 1) {
    drawerBody.scrollTo({ top: nextScroll, behavior: "smooth" });
  }
}

function openUpgradeFocus(nodeKey) {
  if (document.activeElement && document.activeElement.classList?.contains("world-stat")) {
    document.activeElement.blur();
  }

  focusedUpgradeKey = nodeKey;
  if (focusClearTimer) clearTimeout(focusClearTimer);
  focusClearTimer = setTimeout(() => {
    focusedUpgradeKey = null;
  }, 1600);

  if (activeDrawerTab === "upgrades" && drawer.classList.contains("open")) {
    audioManager.playUiClick();
    renderDrawer();
  } else {
    activeDrawerTab = "upgrades";
    syncDrawerChrome("upgrades");
    audioManager.playTabOpen("upgrades");
    syncActiveButtons();
    drawerBody.scrollTop = 0;
    renderDrawer();
  }

  requestAnimationFrame(() => scrollDrawerCardIntoView(nodeKey));
}

function closeDrawer() {
  if (!activeDrawerTab && !drawer.classList.contains("open")) return;
  activeDrawerTab = null;
  syncDrawerChrome(null);
  audioManager.playTabClose();
  syncActiveButtons();
}

document.getElementById("drawer-close").onclick = closeDrawer;
document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => openDrawer(btn.dataset.tab);
});
document.getElementById("btn-quick-shop").onclick = () => openDrawer("shop");
document.getElementById("btn-quick-daily").onclick = () => openDrawer("daily");
document.getElementById("btn-quick-rookie").onclick = () => openDrawer("rookie");
document.getElementById("btn-quick-settings").onclick = () => openDrawer("settings");
document.getElementById("btn-quick-mute").onclick = () => {
  audioManager.toggleMaster();
  syncMuteQuickButton();
  if (activeDrawerTab === "settings") renderDrawer();
};
document.getElementById("story-quest-bar").onclick = handleStoryQuestClick;

document.getElementById("world-base-stat").onclick = () => openUpgradeFocus("shelter");
document.getElementById("world-scrap-stat").onclick = () => openUpgradeFocus("scavenge");
document.getElementById("world-convoy-stat").onclick = () => openUpgradeFocus("convoy");

function executePrestige(gain) {
  state.prestigeMult = Number((state.prestigeMult + gain).toFixed(2));
  state.prestigeCount += 1;
  state.weeklyCounters.prestigeWeek += 1;
  state.coins = 50;
  state.lifetimeCoins = 50;
  state.mapId = 1;
  state.nodes = { scavenge: { lvl: 1 }, convoy: { lvl: 1 }, shelter: { lvl: 1 } };
  state.queues = { scrap: 0, shelter: 0 };
  audioManager.playPrestige();
  saveState();
  updateHud();
  if (activeDrawerTab) renderDrawer();
  showModal(
    t("prestigeDoneTitle"),
    t("prestigeDoneDesc", {
      gain: gain.toFixed(1),
      mult: getTotalMult().toFixed(1),
      count: state.prestigeCount,
    }),
    [{
      label: t("prestigeStartNew"),
      cls: "btn",
      onClick: () => {
        audioManager.playUiClick();
        closeModal();
      },
    }],
    "modal-rarity-mythic"
  );
}

function renderDrawer() {
  drawerBody.innerHTML = "";
  const map = getCurrentMap();

  if (activeDrawerTab === "upgrades") {
    drawerTitle.textContent = t("titleUpgrades");

    const modeBar = document.createElement("div");
    modeBar.className = "buy-mode-bar";
    ["1", "5", "10", "max"].forEach((id) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `buy-mode-btn ${buyMode === id ? "active" : ""}`;
      btn.textContent = id === "max" ? "xMAX" : `x${id}`;
      btn.onclick = () => {
        audioManager.playUiClick();
        buyMode = id;
        renderDrawer();
      };
      modeBar.appendChild(btn);
    });
    drawerBody.appendChild(modeBar);

    const rates = getNodeRates();
    const list = [
      { key: "scavenge", rateText: `${fmt(rates.scavengeRate)}/s`, slow: rates.bottlenecks.scavenge },
      { key: "convoy", rateText: `${fmt(rates.convoyRate)}/s`, slow: rates.bottlenecks.convoy },
      { key: "shelter", rateText: `${fmt(rates.shelterRate)}/s`, slow: rates.bottlenecks.shelter },
    ];
    list.forEach(({ key, rateText, slow }) => {
      const nodeLoc = getLocalizedNode(key);
      const lvl = state.nodes[key].lvl;
      const calc = calcMultiUpgrade(key, lvl, map.costMult, buyMode, state.coins);

      const card = document.createElement("div");
      card.className = `card card-stack ${focusedUpgradeKey === key ? "card-focus" : ""}`;
      card.setAttribute("data-node-card", key);
      card.innerHTML = `
        <div class="card-title">${nodeLoc.name} (${t("levelFull", { lvl })}) ${slow ? `<span style="color:#ff9c9c;font-size:10px;">· ${t("slowestTag")}</span>` : ""}</div>
        <div class="card-sub">${nodeLoc.role} · ${t("rateLabel")} <b>${rateText}</b></div>
        <button class="btn btn-wide" type="button" ${calc.canBuy ? "" : "disabled"}>
          <span>${t("upgradeBtn", { n: calc.displayCount })}</span>
          <span>·</span>
          <span>${fmt(calc.totalCost)} ${resIcon("coin", true)}</span>
        </button>
      `;
      card.querySelector("button").onclick = () => {
        if (!calc.canBuy || calc.count <= 0) return;
        state.coins -= calc.totalCost;
        state.nodes[key].lvl += calc.count;
        state.dailyCounters.upgradesToday += calc.count;
        state.weeklyCounters.upgradesWeek += calc.count;
        audioManager.playUpgrade(state.nodes[key].lvl);
        saveState();
        updateHud();
        renderDrawer();
      };
      drawerBody.appendChild(card);
    });
  } else if (activeDrawerTab === "map") {
    drawerTitle.textContent = t("titlePrestige");
    const reqCoins = getPrestigeReqCoins(state.prestigeCount);
    const gain = getPrestigeGain(state.lifetimeCoins, state.prestigeCount);
    const nextMap = GAME_CONFIG.maps.find((m) => m.id === state.mapId + 1);

    const infoCard = document.createElement("div");
    infoCard.className = "card card-stack";
    infoCard.innerHTML = `
      <div class="card-title">${getLocalizedMapName(map)} (${t("mapCountLabel", { id: map.id, max: getMaxMapId() })})</div>
      <div class="card-sub">
        ${t("currentMultLine", { mult: getTotalMult().toFixed(1), count: state.prestigeCount })}<br>
        ${t("highestMapLine", { id: state.highestMapId })}
      </div>
    `;
    drawerBody.appendChild(infoCard);

    if (nextMap) {
      const alreadyUnlocked = nextMap.id <= state.highestMapId;
      const reqPrestige = getMapReqPrestige(nextMap);
      const unlockCost = alreadyUnlocked ? 0 : getMapUnlockCost(nextMap);
      const okPrestige = state.prestigeCount >= reqPrestige;
      const okCoins = state.coins >= unlockCost;
      const canEnter = alreadyUnlocked ? true : (okPrestige && okCoins);
      const nextName = getLocalizedMapName(nextMap);

      const nextCard = document.createElement("div");
      nextCard.className = "card card-stack";
      nextCard.innerHTML = `
        <div class="card-title">${alreadyUnlocked ? t("reenterMap", { name: nextName }) : t("unlockMap", { name: nextName })}</div>
        <div class="card-sub">
          ${alreadyUnlocked
            ? `<span class="cond-ok">${t("mapUnlockedForever")}</span>`
            : `<span class="${okPrestige ? "cond-ok" : "cond-no"}">${t("condPrestige", { icon: okPrestige ? "✓" : "✗", cur: state.prestigeCount, req: reqPrestige })}</span><br>
               <span class="${okCoins ? "cond-ok" : "cond-no"}">${t("condCoins", { icon: okCoins ? "✓" : "✗", cur: fmt(state.coins), req: `${fmt(unlockCost)} ${resIcon("coin", true)}` })}</span>`
          }
        </div>
        <button class="btn btn-wide" type="button" ${canEnter ? "" : "disabled"}>
          ${alreadyUnlocked
            ? `<span>${t("enterMapBtn")}</span>`
            : `<span>${t("unlockMapBtn")}</span><span>·</span><span>${fmt(unlockCost)} ${resIcon("coin", true)}</span>`
          }
        </button>
      `;
      nextCard.querySelector("button").onclick = () => {
        if (!canEnter) return;
        if (!alreadyUnlocked) {
          state.coins -= unlockCost;
          state.highestMapId = Math.max(state.highestMapId, nextMap.id);
          showToast(t("toastMapUnlocked", { name: nextName }));
        }
        state.mapId = nextMap.id;
        audioManager.playMapUnlock();
        saveState();
        updateHud();
        renderDrawer();
      };
      drawerBody.appendChild(nextCard);
    }

    if (state.mapId > 1) {
      const prevCard = document.createElement("div");
      prevCard.className = "card card-stack";
      prevCard.innerHTML = `
        <div class="card-title">${t("prevMapTitle")}</div>
        <div class="card-sub">${t("prevMapDesc", { id: state.mapId - 1 })}</div>
        <button class="btn secondary btn-wide" type="button">${t("prevMapBtn")}</button>
      `;
      prevCard.querySelector("button").onclick = () => {
        state.mapId -= 1;
        audioManager.playUiClick();
        saveState();
        updateHud();
        renderDrawer();
      };
      drawerBody.appendChild(prevCard);
    }

    const canPrestige = state.lifetimeCoins >= reqCoins && gain > 0;
    const pPct = Math.min(100, (state.lifetimeCoins / Math.max(1, reqCoins)) * 100);
    const pCard = document.createElement("div");
    pCard.className = "card card-stack";
    pCard.innerHTML = `
      <div class="card-title">${t("prestigeCardTitle", { n: state.prestigeCount + 1 })}</div>
      <div class="card-sub">
        ${t("prestigeCardDesc", {
          cur: fmt(Math.min(state.lifetimeCoins, reqCoins)),
          req: `${fmt(reqCoins)} ${resIcon("coin", true)}`,
          gain: (gain > 0 ? gain : GAME_CONFIG.prestige.multPerStep).toFixed(1),
        })}
      </div>
      <div class="progress-bar"><div class="progress-fill" style="width:${pPct}%;background:${canPrestige ? "#80ed99" : "var(--accent)"};"></div></div>
      <button class="btn btn-wide" type="button" ${canPrestige ? "" : "disabled"}>${t("prestigeBtn")}</button>
    `;
    pCard.querySelector("button").onclick = () => {
      if (!canPrestige) return;
      audioManager.playUiClick();
      showModal(
        t("prestigeConfirmTitle"),
        t("prestigeConfirmDesc", { gain: gain.toFixed(1), highest: state.highestMapId }),
        [
          {
            label: t("cancelBtn"),
            cls: "btn secondary",
            onClick: () => {
              audioManager.playUiClick();
              closeModal();
            },
          },
          {
            label: t("prestigeConfirmBtn"),
            cls: "btn",
            onClick: () => {
              closeModal();
              executePrestige(gain);
            },
          },
        ]
      );
    };
    drawerBody.appendChild(pCard);
  } else if (activeDrawerTab === "quests") {
    drawerTitle.textContent = t("titleQuests");
    const subTabs = document.createElement("div");
    subTabs.className = "sub-tabs";
    subTabs.innerHTML = `
      <button class="sub-tab ${questSubTab === "daily" ? "active" : ""}" type="button">${t("subDaily")}</button>
      <button class="sub-tab ${questSubTab === "weekly" ? "active" : ""}" type="button">${t("subWeekly")}</button>
    `;
    subTabs.children[0].onclick = () => {
      audioManager.playUiClick();
      questSubTab = "daily";
      renderDrawer();
    };
    subTabs.children[1].onclick = () => {
      audioManager.playUiClick();
      questSubTab = "weekly";
      renderDrawer();
    };
    drawerBody.appendChild(subTabs);

    const list = questSubTab === "daily" ? GAME_CONFIG.dailyQuests : GAME_CONFIG.weeklyQuests;
    const bag = questSubTab === "daily" ? state.dailyCounters : state.weeklyCounters;

    list.forEach((q) => {
      const cur = Math.min(bag[q.type] || 0, q.target);
      const claimed = bag.claimed.includes(q.id);
      const ready = cur >= q.target && !claimed;
      const pct = Math.min(100, (cur / q.target) * 100);
      const qTitle = i18n.getLang() === "en" && q.titleEn ? q.titleEn : q.title;
      const card = document.createElement("div");
      card.className = "card card-stack";
      card.innerHTML = `
        <div class="card-title">${qTitle}</div>
        <div class="card-sub">${cur}/${q.target} · ${t("questRewardLabel")} ${formatRewardHtml(q.rewardCoins, q.rewardGems, 0, true)}</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${ready ? "#80ed99" : "var(--accent)"};"></div></div>
        <button class="btn btn-wide" type="button" ${ready ? "" : "disabled"}>${claimed ? t("claimedBtn") : t("claimBtn")}</button>
      `;
      card.querySelector("button").onclick = () => {
        if (!ready) return;
        bag.claimed.push(q.id);
        state.coins += q.rewardCoins;
        state.lifetimeCoins += q.rewardCoins;
        state.gems += q.rewardGems;
        audioManager.playClaim();
        saveState();
        updateHud();
        renderDrawer();
      };
      drawerBody.appendChild(card);
    });
  } else if (activeDrawerTab === "gacha") {
    drawerTitle.textContent = t("titleCollection");

    const hireUp = hasUpgradeableInCategory("hire");
    const itemUp = hasUpgradeableInCategory("item");
    const hireFree = getCategoryFreeRollsLeft("hire");
    const itemFree = getCategoryFreeRollsLeft("item");

    const subTabs = document.createElement("div");
    subTabs.className = "sub-tabs";
    subTabs.innerHTML = `
      <button class="sub-tab ${collectionSubTab === "hire" ? "active" : ""}" type="button">
        <span>${t("subHire")}</span>
        ${hireUp ? '<span class="badge-dot green"></span>' : (hireFree > 0 ? '<span class="badge-dot"></span>' : "")}
      </button>
      <button class="sub-tab ${collectionSubTab === "item" ? "active" : ""}" type="button">
        <span>${t("subItem")}</span>
        ${itemUp ? '<span class="badge-dot green"></span>' : (itemFree > 0 ? '<span class="badge-dot"></span>' : "")}
      </button>
    `;
    subTabs.children[0].onclick = () => {
      audioManager.playUiClick();
      collectionSubTab = "hire";
      renderDrawer();
    };
    subTabs.children[1].onclick = () => {
      audioManager.playUiClick();
      collectionSubTab = "item";
      renderDrawer();
    };
    drawerBody.appendChild(subTabs);

    const cat = collectionSubTab;
    const catCfg = GAME_CONFIG.collection[cat];
    const freeLeft = getCategoryFreeRollsLeft(cat);
    const adLeft = getCategoryAdRollsLeft(cat);
    const dupReq = getDupReq();
    const freeUsedKey = cat === "hire" ? "hireFreeRollsUsed" : "itemFreeRollsUsed";
    const adUsedKey = cat === "hire" ? "hireAdRollsUsed" : "itemAdRollsUsed";

    const rollCard = document.createElement("div");
    rollCard.className = "card card-stack";
    rollCard.innerHTML = `
      <div class="card-title">${cat === "hire" ? t("rollTitleHire") : t("rollTitleItem")}</div>
      <div class="card-sub">
        ${t("rollSubLine", {
          tickets: `${state.gachaTickets} ${resIcon("ticket", true)}`,
          free: freeLeft,
          ad: adLeft,
          adMax: catCfg.dailyAdRolls,
        })}<br>
        ${t("collectionBonusSummary", { bonus: getGachaTotalBonus().toFixed(2), req: dupReq })}
      </div>
      <div class="roll-actions-grid">
        <button class="btn" id="btn-roll-free" type="button">
          ${state.gachaTickets > 0 ? `${t("useTicketBtn")} ${resIcon("ticket", true)}` : t("freeRollBtn")}
        </button>
        <button class="btn ad-btn" id="btn-roll-ad" type="button">${t("watchAdBtn")}</button>
        <button class="btn gem-btn" id="btn-roll-gem" type="button">${catCfg.rollCostGems} ${resIcon("gem", true)}</button>
      </div>
    `;

    const doRoll = () => {
      if (isRollingGacha) return;
      isRollingGacha = true;
      const item = rollFromGachaPool(cat);
      const rarity = RARITY_CONFIG[item.rarity] ? item.rarity : "common";
      const rarityLabel = getLocalizedRarity(rarity);
      const itemName = getLocalizedItemName(item);

      let isNewUnlock = false;
      if (getItemLevel(item.id) <= 0) {
        state.gachaLevels[item.id] = 1;
        isNewUnlock = true;
      } else {
        state.ownedGacha[item.id] = (state.ownedGacha[item.id] || 0) + 1;
      }

      state.dailyCounters.rollsToday += 1;
      state.weeklyCounters.rollsWeek += 1;
      saveState();
      updateHud();
      if (activeDrawerTab === "gacha") renderDrawer();

      const spinDuration = 650;
      audioManager.playGachaSpin(spinDuration);
      showModal(
        t("rollingTitle"),
        cat === "hire" ? t("rollingDescHire") : t("rollingDescItem"),
        [],
        "gacha-spinning"
      );

      setTimeout(() => {
        isRollingGacha = false;
        audioManager.playGachaReveal(rarity);
        const dupNow = getItemDupCount(item.id);
        const curBonus = getItemBonus(item).toFixed(2);
        const statusLine = isNewUnlock
          ? `<span class="cond-ok">${t("rollNewBadge")}</span>`
          : t("rollDupBadge", { cur: dupNow, req: dupReq });

        showModal(
          t("rollResultTitle"),
          `<b class="rarity-${rarity}">${itemName} (${rarityLabel})</b><br>${statusLine}<br>${t("rollBonusLine", { bonus: curBonus })}`,
          [{
            label: t("closeBtn"),
            cls: "btn",
            onClick: () => {
              audioManager.playUiClick();
              closeModal();
            },
          }],
          `modal-rarity-${rarity}`
        );
        updateHud();
        if (activeDrawerTab === "gacha") renderDrawer();
      }, spinDuration);
    };

    const btnFree = rollCard.querySelector("#btn-roll-free");
    btnFree.disabled = isRollingGacha || (state.gachaTickets <= 0 && freeLeft <= 0);
    btnFree.onclick = () => {
      if (isRollingGacha) return;
      if (state.gachaTickets > 0) state.gachaTickets -= 1;
      else if (freeLeft > 0) state.dailyCounters[freeUsedKey] = (state.dailyCounters[freeUsedKey] || 0) + 1;
      else return;
      doRoll();
    };

    const btnAd = rollCard.querySelector("#btn-roll-ad");
    btnAd.disabled = isRollingGacha || adLeft <= 0;
    btnAd.onclick = () => {
      if (isRollingGacha || adLeft <= 0) return;
      playMockAd(() => {
        state.dailyCounters[adUsedKey] = (state.dailyCounters[adUsedKey] || 0) + 1;
        doRoll();
      });
    };

    const btnGem = rollCard.querySelector("#btn-roll-gem");
    btnGem.disabled = isRollingGacha || state.gems < catCfg.rollCostGems;
    btnGem.onclick = () => {
      if (isRollingGacha || state.gems < catCfg.rollCostGems) return;
      state.gems -= catCfg.rollCostGems;
      doRoll();
    };
    drawerBody.appendChild(rollCard);

    const grid = document.createElement("div");
    grid.className = "relic-grid";
    GACHA_POOL.filter((item) => item.category === cat).forEach((item) => {
      const lvl = getItemLevel(item.id);
      const dup = getItemDupCount(item.id);
      const canUp = lvl > 0 && dup >= dupReq;
      const curBonus = getItemBonus(item, lvl);
      const nextBonus = getItemBonus(item, lvl + 1);
      const pct = Math.min(100, (dup / dupReq) * 100);
      const itemName = getLocalizedItemName(item);

      const card = document.createElement("div");
      card.className = `relic-card ${lvl > 0 ? "owned" : "locked"} ${canUp ? "can-star-up" : ""}`;
      card.innerHTML = `
        <div class="relic-top-row">
          <div class="relic-svg-box">${item.svg}</div>
          <div style="min-width:0;flex:1;">
            <div style="font-weight:bold;" class="rarity-${item.rarity}">${itemName}</div>
            <div class="card-sub">
              ${lvl > 0
                ? `<b>Lv.${lvl}</b> · +${curBonus.toFixed(2)}x`
                : `${t("itemLockedText")} (+${item.bonusVal}x)`
              }
            </div>
          </div>
        </div>
        ${lvl > 0 ? `
          <div>
            <div class="card-sub" style="display:flex;justify-content:space-between;margin-top:0;">
              <span>${t("itemDupProgress", { cur: dup, req: dupReq })}</span>
              ${canUp ? `<span class="cond-ok">→ +${nextBonus.toFixed(2)}x</span>` : ""}
            </div>
            <div class="progress-bar" style="height:5px;margin-top:3px;">
              <div class="progress-fill" style="width:${pct}%;background:${canUp ? "#38d96c" : "var(--accent)"};"></div>
            </div>
            ${canUp ? `<button class="btn upgrade-star-btn" type="button">${t("itemUpgradeBtn")} (Lv.${lvl + 1})</button>` : ""}
          </div>
        ` : ""}
      `;

      const upBtn = card.querySelector(".upgrade-star-btn");
      if (upBtn) {
        upBtn.onclick = () => {
          if (getItemDupCount(item.id) < dupReq) return;
          state.ownedGacha[item.id] -= dupReq;
          state.gachaLevels[item.id] = lvl + 1;
          audioManager.playUpgrade(state.gachaLevels[item.id] + 4);
          showToast(t("itemUpgradedToast", {
            name: itemName,
            lvl: state.gachaLevels[item.id],
            bonus: getItemBonus(item).toFixed(2),
          }));
          saveState();
          updateHud();
          renderDrawer();
        };
      }
      grid.appendChild(card);
    });
    drawerBody.appendChild(grid);
  } else if (activeDrawerTab === "shop") {
    drawerTitle.textContent = t("titleShop");
    const offCard = document.createElement("div");
    offCard.className = "card card-stack";
    offCard.innerHTML = `
      <div class="card-title">${t("shopOfflineTitle")}</div>
      <div class="card-sub">${state.offlineUpgraded8h ? t("shopOfflineDone") : t("shopOfflineDesc")}</div>
      ${state.offlineUpgraded8h ? "" : `
        <div class="btn-row-equal">
          <button class="btn gem-btn" id="buy-8h-gem" type="button">${GAME_CONFIG.offline.unlockCostGems} ${resIcon("gem", true)}</button>
          <button class="btn ad-btn" id="buy-8h-ad" type="button">${t("watchAdBtn")}</button>
        </div>
      `}
    `;
    if (!state.offlineUpgraded8h) {
      offCard.querySelector("#buy-8h-gem").disabled = state.gems < GAME_CONFIG.offline.unlockCostGems;
      offCard.querySelector("#buy-8h-gem").onclick = () => {
        if (state.gems < GAME_CONFIG.offline.unlockCostGems) return;
        state.gems -= GAME_CONFIG.offline.unlockCostGems;
        state.offlineUpgraded8h = true;
        audioManager.playClaim();
        saveState();
        updateHud();
        renderDrawer();
      };
      offCard.querySelector("#buy-8h-ad").onclick = () => {
        playMockAd(() => {
          state.offlineUpgraded8h = true;
          audioManager.playClaim();
        });
      };
    }
    drawerBody.appendChild(offCard);

    const coinCard = document.createElement("div");
    coinCard.className = "card card-stack";
    coinCard.innerHTML = `
      <div class="card-title">${t("shopEmergencyTitle")}</div>
      <div class="card-sub">${t("shopEmergencyDesc")}</div>
      <button class="btn ad-btn btn-wide" type="button">${t("shopEmergencyBtn")}</button>
    `;
    coinCard.querySelector("button").onclick = () => {
      playMockAd(() => {
        const gain = Math.max(200, Math.floor(getNodeRates().effectiveRate * 300));
        state.coins += gain;
        state.lifetimeCoins += gain;
        audioManager.playClaim();
        showModal(
          t("modalGotCoinsTitle"),
          t("modalGotCoinsDesc", { amount: `${fmt(gain)} ${resIcon("coin")}` }),
          [{
            label: t("okBtn"),
            cls: "btn",
            onClick: () => {
              audioManager.playUiClick();
              closeModal();
            },
          }]
        );
      });
    };
    drawerBody.appendChild(coinCard);
  } else if (activeDrawerTab === "daily") {
    drawerTitle.textContent = t("titleDaily");
    const tk = todayKey();
    const canClaim = state.dailyLogin.lastClaimDate !== tk;
    const nextIdx = state.dailyLogin.streak % GAME_CONFIG.dailyLoginRewards.length;
    GAME_CONFIG.dailyLoginRewards.forEach((r, idx) => {
      const card = document.createElement("div");
      card.className = "card card-compact";
      const isToday = idx === nextIdx && canClaim;
      card.innerHTML = `
        <div class="card-row">
          <div class="card-title">${t("dayPrefix", { day: r.day })} +${formatRewardHtml(r.coins, r.gems, r.gachaTickets, false)}</div>
          <button class="btn day-btn" type="button" ${isToday ? "" : "disabled"}>${isToday ? t("claimBtn") : "—"}</button>
        </div>
      `;
      card.querySelector("button").onclick = () => {
        if (!isToday) return;
        state.dailyLogin.streak += 1;
        state.dailyLogin.lastClaimDate = tk;
        state.coins += r.coins;
        state.lifetimeCoins += r.coins;
        state.gems += r.gems;
        state.gachaTickets += r.gachaTickets;
        audioManager.playClaim();
        saveState();
        updateHud();
        renderDrawer();
      };
      drawerBody.appendChild(card);
    });
  } else if (activeDrawerTab === "rookie") {
    drawerTitle.textContent = t("titleRookie");
    const tk = todayKey();
    const canClaim = state.rookie14.claimedDays < 14 && state.rookie14.lastClaimDate !== tk;
    GAME_CONFIG.rookie14Rewards.forEach((r, idx) => {
      const claimed = idx < state.rookie14.claimedDays;
      const isNext = idx === state.rookie14.claimedDays && canClaim;
      const card = document.createElement("div");
      card.className = "card card-compact";
      card.innerHTML = `
        <div class="card-row">
          <div class="card-title">${t("dayPrefix", { day: r.day })} +${formatRewardHtml(r.coins, r.gems, r.gachaTickets, false)} ${r.day === 7 || r.day === 14 ? "⭐" : ""}</div>
          <button class="btn day-btn" type="button" ${isNext ? "" : "disabled"}>${claimed ? t("claimedBtn") : isNext ? t("claimBtn") : t("lockedBtn")}</button>
        </div>
      `;
      card.querySelector("button").onclick = () => {
        if (!isNext) return;
        state.rookie14.claimedDays += 1;
        state.rookie14.lastClaimDate = tk;
        state.coins += r.coins;
        state.lifetimeCoins += r.coins;
        state.gems += r.gems;
        state.gachaTickets += r.gachaTickets;
        audioManager.playClaim();
        saveState();
        updateHud();
        renderDrawer();
      };
      drawerBody.appendChild(card);
    });
  } else if (activeDrawerTab === "settings") {
    drawerTitle.textContent = t("titleSettings");
    const s = audioManager.getSettings();
    const curLang = i18n.getLang();

    const langCard = document.createElement("div");
    langCard.className = "card card-stack";
    langCard.innerHTML = `
      <div class="card-title">${t("langCardTitle")}</div>
      <div class="card-sub">${t("langCardDesc")}</div>
      <div class="btn-row-equal">
        <button class="btn ${curLang === "vi" ? "" : "secondary"}" id="btn-lang-vi" type="button">Tiếng Việt (VI)</button>
        <button class="btn ${curLang === "en" ? "" : "secondary"}" id="btn-lang-en" type="button">English (EN)</button>
      </div>
    `;
    const switchLang = (lang) => {
      if (i18n.getLang() === lang) return;
      audioManager.playUiClick();
      i18n.setLang(lang);
      giftCodeFeedback = { text: "", ok: false };
      applyStaticTranslations();
      renderWeatherSvg();
      updateHud();
      renderDrawer();
    };
    langCard.querySelector("#btn-lang-vi").onclick = () => switchLang("vi");
    langCard.querySelector("#btn-lang-en").onclick = () => switchLang("en");
    drawerBody.appendChild(langCard);

    const audioCard = document.createElement("div");
    audioCard.className = "card card-audio";
    audioCard.innerHTML = `
      <div class="card-row">
        <div>
          <div class="card-title">${t("audioCardTitle")}</div>
          <div class="card-sub">${t("audioCardDesc")}</div>
        </div>
        <button class="btn secondary mini-btn" id="btn-reset-audio" type="button">${t("resetAudioBtn")}</button>
      </div>
    `;
    audioCard.querySelector("#btn-reset-audio").onclick = () => {
      audioManager.resetSettings();
      audioManager.playUiClick();
      syncMuteQuickButton();
      renderDrawer();
    };

    const channels = [
      { label: t("audioMaster"), volKey: "masterVol", toggleKey: "enabled", preview: true },
      { label: t("audioBgm"), volKey: "bgmVol", toggleKey: "bgmEnabled", preview: false },
      { label: t("audioSfx"), volKey: "sfxVol", toggleKey: "sfxEnabled", preview: true },
      { label: t("audioWeather"), volKey: "weatherVol", toggleKey: "weatherEnabled", preview: false },
    ];

    channels.forEach((ch) => {
      const row = document.createElement("div");
      row.className = "audio-row";
      const pct = Math.round(s[ch.volKey] * 100);
      const isOn = s[ch.toggleKey];
      row.innerHTML = `
        <div class="audio-row-head">
          <span class="audio-label">${ch.label}</span>
          <div class="audio-controls">
            <span class="audio-pct">${pct}%</span>
            <button class="btn mini-btn ${isOn ? "" : "secondary"}" type="button">${isOn ? t("soundOn") : t("soundOff")}</button>
          </div>
        </div>
        <input class="volume-slider" type="range" min="0" max="100" value="${pct}" />
      `;
      const pctEl = row.querySelector(".audio-pct");
      const toggleBtn = row.querySelector("button");
      const slider = row.querySelector("input");

      toggleBtn.onclick = () => {
        audioManager.unlock();
        const cur = audioManager.getSettings();
        const nextVal = !cur[ch.toggleKey];
        audioManager.setSettings({ [ch.toggleKey]: nextVal });
        toggleBtn.textContent = nextVal ? t("soundOn") : t("soundOff");
        toggleBtn.classList.toggle("secondary", !nextVal);
        if (nextVal) audioManager.playUiClick();
        syncMuteQuickButton();
      };

      slider.oninput = (e) => {
        audioManager.unlock();
        const val = Number(e.target.value);
        pctEl.textContent = `${val}%`;
        const patch = { [ch.volKey]: val / 100 };
        if (val > 0 && !audioManager.getSettings()[ch.toggleKey]) {
          patch[ch.toggleKey] = true;
          toggleBtn.textContent = t("soundOn");
          toggleBtn.classList.remove("secondary");
        }
        audioManager.setSettings(patch);
        if (ch.preview && val > 0) audioManager.playPreviewTick();
        syncMuteQuickButton();
      };

      audioCard.appendChild(row);
    });
    drawerBody.appendChild(audioCard);

    const codeCard = document.createElement("div");
    codeCard.className = "card card-compact";
    codeCard.innerHTML = `
      <div class="card-title">${t("codeCardTitle")}</div>
      <div class="card-sub">${t("codeCardDesc", { count: state.usedCodes.length })}</div>
      <div class="code-row">
        <input class="code-input" id="gift-code-input" type="text" autocomplete="off" spellcheck="false" placeholder="${t("codePlaceholder")}" />
        <button class="btn mini-btn" id="btn-redeem-code" type="button">${t("codeRedeemBtn")}</button>
      </div>
      <div class="code-msg ${giftCodeFeedback.ok ? "ok" : "err"}" id="gift-code-msg">${escapeHtml(giftCodeFeedback.text)}</div>
    `;

    const inputEl = codeCard.querySelector("#gift-code-input");
    const msgEl = codeCard.querySelector("#gift-code-msg");
    const redeemBtn = codeCard.querySelector("#btn-redeem-code");

    const submitCode = () => {
      const code = inputEl.value.trim().toUpperCase();
      if (!code) {
        giftCodeFeedback = { text: t("codeEmptyErr"), ok: false };
        msgEl.className = "code-msg err";
        msgEl.textContent = giftCodeFeedback.text;
        audioManager.playError();
        return;
      }

      const codesTable = getGiftCodesTable();
      const reward = codesTable[code];
      if (!reward) {
        giftCodeFeedback = { text: t("codeInvalidErr", { code }), ok: false };
        msgEl.className = "code-msg err";
        msgEl.textContent = giftCodeFeedback.text;
        audioManager.playError();
        return;
      }

      if (state.usedCodes.includes(code)) {
        giftCodeFeedback = { text: t("codeUsedErr", { code }), ok: false };
        msgEl.className = "code-msg err";
        msgEl.textContent = giftCodeFeedback.text;
        audioManager.playError();
        return;
      }

      const addCoins = reward.coins || 0;
      const addGems = reward.gems || 0;
      const addTickets = reward.gachaTickets || 0;

      state.usedCodes.push(code);
      state.coins += addCoins;
      state.lifetimeCoins += addCoins;
      state.gems += addGems;
      state.gachaTickets += addTickets;
      giftCodeFeedback = { text: t("codeOkMsg", { code }), ok: true };

      audioManager.playClaim();
      saveState();
      updateHud();
      renderDrawer();
      showModal(
        t("codeModalTitle"),
        t("codeModalDesc", {
          code: escapeHtml(code),
          reward: formatRewardHtml(addCoins, addGems, addTickets, false),
        }),
        [{
          label: t("claimBtn"),
          cls: "btn",
          onClick: () => {
            audioManager.playUiClick();
            closeModal();
          },
        }]
      );
    };

    redeemBtn.onclick = submitCode;
    inputEl.onkeydown = (e) => {
      if (e.key === "Enter") submitCode();
    };
    drawerBody.appendChild(codeCard);

    const resetCard = document.createElement("div");
    resetCard.className = "card card-stack";
    resetCard.innerHTML = `
      <div class="card-title">${t("cacheCardTitle")}</div>
      <div class="card-sub">${t("cacheCardDesc")}</div>
      <button class="btn danger-btn btn-wide" id="btn-reset-cache" type="button">${t("cacheBtn")}</button>
    `;
    resetCard.querySelector("#btn-reset-cache").onclick = () => {
      audioManager.playUiClick();
      showModal(
        t("cacheConfirmTitle"),
        t("cacheConfirmDesc"),
        [
          {
            label: t("cancelBtn"),
            cls: "btn secondary",
            onClick: () => {
              audioManager.playUiClick();
              closeModal();
            },
          },
          {
            label: t("cacheConfirmBtn"),
            cls: "btn danger-btn",
            onClick: clearCacheAndRestart,
          },
        ]
      );
    };
    drawerBody.appendChild(resetCard);
  }
}

// ---- HIỆU ỨNG LUỒNG HÀNG HÓA (BÃI -> XE -> CĂN CỨ) & CHỮ +XU ----
const cargoParticles = [];
const floatingCoins = [];
let spawnToTruckTimer = 0.25;
let spawnToBaseTimer = 0.55;
let coinTextTimer = 0;
let coinTextAccum = 0;
let lastHitRects = {
  shelter: { x: 8, y: 260, w: 114, h: 130 },
  scavenge: { x: 308, y: 260, w: 114, h: 130 },
  convoy: { x: 95, y: 580, w: 240, h: 250 },
};

function updateFlowEffects(dt, rates, soldNow) {
  coinTextAccum += soldNow;
  coinTextTimer += dt;

  if (coinTextTimer >= 1.1) {
    coinTextTimer = 0;
    if (coinTextAccum >= 1) {
      const b = lastHitRects.shelter;
      floatingCoins.push({
        text: `+${fmt(coinTextAccum)}`,
        x: b.x + b.w * 0.5 + (Math.random() - 0.5) * 18,
        y: b.y + 8,
        age: 0,
        dur: 1.15,
      });
      coinTextAccum = 0;
    }
  }

  const scrapInterval = Math.max(0.45, Math.min(0.9, 1.0 - Math.log10(rates.convoyRate + 1) * 0.14));
  spawnToTruckTimer -= dt;
  if (spawnToTruckTimer <= 0 && rates.convoyRate > 0) {
    spawnToTruckTimer = scrapInterval;
    const s = lastHitRects.scavenge;
    const c = lastHitRects.convoy;
    cargoParticles.push({
      kind: "scrap",
      sx: s.x + s.w * 0.35,
      sy: s.y + s.h * 0.65,
      cx: (s.x + c.x + c.w * 0.5) * 0.5 + 36,
      cy: (s.y + s.h * 0.7 + c.y + c.h * 0.45) * 0.5 - 24,
      ex: c.x + c.w * 0.58,
      ey: c.y + c.h * 0.48,
      age: 0,
      dur: 1.25,
    });
  }

  const baseInterval = Math.max(0.48, Math.min(0.95, 1.05 - Math.log10(rates.shelterRate + 1) * 0.14));
  spawnToBaseTimer -= dt;
  if (spawnToBaseTimer <= 0 && rates.shelterRate > 0) {
    spawnToBaseTimer = baseInterval;
    const c = lastHitRects.convoy;
    const b = lastHitRects.shelter;
    cargoParticles.push({
      kind: "supply",
      sx: c.x + c.w * 0.42,
      sy: c.y + c.h * 0.48,
      cx: (b.x + b.w * 0.65 + c.x + c.w * 0.5) * 0.5 - 36,
      cy: (b.y + b.h * 0.7 + c.y + c.h * 0.45) * 0.5 - 24,
      ex: b.x + b.w * 0.65,
      ey: b.y + b.h * 0.65,
      age: 0,
      dur: 1.25,
    });
  }

  for (let i = cargoParticles.length - 1; i >= 0; i--) {
    cargoParticles[i].age += dt;
    if (cargoParticles[i].age >= cargoParticles[i].dur) {
      cargoParticles.splice(i, 1);
    }
  }

  for (let i = floatingCoins.length - 1; i >= 0; i--) {
    floatingCoins[i].age += dt;
    if (floatingCoins[i].age >= floatingCoins[i].dur) {
      floatingCoins.splice(i, 1);
    }
  }
}

// ---- VÒNG LẶP SẢN XUẤT IDLE ----
let lastTick = performance.now();
let hudTimer = 0;

function gameTick(now) {
  const dt = Math.min(1, (now - lastTick) / 1000);
  lastTick = now;
  const rates = getNodeRates();

  state.queues.scrap += rates.scavengeRate * dt;
  const moved = Math.min(state.queues.scrap, rates.convoyRate * dt);
  state.queues.scrap -= moved;
  state.queues.shelter += moved;

  const sold = Math.min(state.queues.shelter, rates.shelterRate * dt);
  state.queues.shelter -= sold;
  state.coins += sold;
  state.lifetimeCoins += sold;

  updateFlowEffects(dt, rates, sold);
  renderCanvas(now / 1000);

  hudTimer += dt;
  if (hudTimer >= 0.25) {
    hudTimer = 0;
    updateHud();
  }
  requestAnimationFrame(gameTick);
}

// ---- VẼ CANVAS (Góc nhìn từ sau xe) & SVG THỜI TIẾT ----
const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const weatherSvg = document.getElementById("weather-svg");

const imageCache = {};
const trimCache = {};
let lastStatTopPct = "";
let lastConvoyTopPct = "";

canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const cx = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const cy = ((e.clientY - rect.top) / rect.height) * canvas.height;

  const hit = (r) => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h;
  if (hit(lastHitRects.shelter)) openUpgradeFocus("shelter");
  else if (hit(lastHitRects.scavenge)) openUpgradeFocus("scavenge");
  else if (hit(lastHitRects.convoy)) openUpgradeFocus("convoy");
});

// Cắt sát viền trong suốt thừa (ngưỡng alpha > 80 & tối thiểu 2 pixel/dòng để bỏ quầng mờ sót lại)
function computeTrimBounds(img) {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const full = { sx: 0, sy: 0, sw: w, sh: h };
  if (!w || !h) return full;

  try {
    const scale = Math.min(1, 512 / Math.max(w, h));
    const sw = Math.max(1, Math.round(w * scale));
    const sh = Math.max(1, Math.round(h * scale));
    const off = document.createElement("canvas");
    off.width = sw;
    off.height = sh;
    const octx = off.getContext("2d");
    octx.drawImage(img, 0, 0, sw, sh);
    const data = octx.getImageData(0, 0, sw, sh).data;

    const rowCounts = new Uint16Array(sh);
    const colCounts = new Uint16Array(sw);
    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        if (data[(y * sw + x) * 4 + 3] > 80) {
          rowCounts[y] += 1;
          colCounts[x] += 1;
        }
      }
    }

    let minX = -1, maxX = -1, minY = -1, maxY = -1;
    for (let y = 0; y < sh; y++) {
      if (rowCounts[y] >= 2) {
        if (minY === -1) minY = y;
        maxY = y;
      }
    }
    for (let x = 0; x < sw; x++) {
      if (colCounts[x] >= 2) {
        if (minX === -1) minX = x;
        maxX = x;
      }
    }
    if (minX === -1 || minY === -1 || maxX < minX || maxY < minY) return full;

    const sx = Math.max(0, Math.floor(minX / scale));
    const sy = Math.max(0, Math.floor(minY / scale));
    const ex = Math.min(w, Math.ceil((maxX + 1) / scale));
    const ey = Math.min(h, Math.ceil((maxY + 1) / scale));
    return { sx, sy, sw: Math.max(1, ex - sx), sh: Math.max(1, ey - sy) };
  } catch (e) {
    return full;
  }
}

function getImage(src, useTrim = false) {
  if (!src) return null;
  if (!imageCache[src]) {
    const img = new Image();
    img.onload = () => {
      if (useTrim) trimCache[src] = computeTrimBounds(img);
    };
    img.src = src;
    imageCache[src] = img;
  }
  const img = imageCache[src];
  if (img.complete && img.naturalWidth > 0) {
    if (useTrim && !trimCache[src]) trimCache[src] = computeTrimBounds(img);
    return img;
  }
  return null;
}

function drawTrimmed(img, src, dx, dy, dw, dh) {
  const b = trimCache[src];
  if (b) {
    ctx.drawImage(img, b.sx, b.sy, b.sw, b.sh, dx, dy, dw, dh);
  } else {
    ctx.drawImage(img, dx, dy, dw, dh);
  }
}

const WEATHERS = [
  { id: "clear", labelKey: "weatherClear" },
  { id: "rain", labelKey: "weatherRain" },
  { id: "fog", labelKey: "weatherFog" },
  { id: "dust", labelKey: "weatherDust" },
];
let currentWeather = WEATHERS[0];

function renderWeatherSvg() {
  const rawLabel = t(currentWeather.labelKey);
  const cleanLabel = rawLabel.replace(/^[^\p{L}\p{N}]+/u, "").trim() || rawLabel;
  document.getElementById("hud-weather").innerHTML =
    `${getWeatherIconSvg(currentWeather.id)}<span>${escapeHtml(cleanLabel)}</span>`;
  audioManager.setWeather(currentWeather.id);

  if (currentWeather.id === "clear") {
    weatherSvg.innerHTML = "";
    return;
  }
  if (currentWeather.id === "rain") {
    let linesA = "";
    let linesB = "";
    for (let i = 0; i < 42; i++) {
      const x = (i * 37) % 430;
      const y = (i * 89) % 932;
      linesA += `<line x1="${x}" y1="${y}" x2="${x - 10}" y2="${y + 30}" stroke="rgba(180,220,255,0.45)" stroke-width="1.5"/>`;
      linesB += `<line x1="${x}" y1="${y - 932}" x2="${x - 10}" y2="${y + 30 - 932}" stroke="rgba(180,220,255,0.45)" stroke-width="1.5"/>`;
    }
    weatherSvg.innerHTML = `
      <rect width="430" height="932" fill="rgba(40,65,95,0.14)"/>
      <g>
        ${linesA}${linesB}
        <animateTransform attributeName="transform" type="translate" from="0 0" to="0 932" dur="1.05s" repeatCount="indefinite"/>
      </g>
    `;
  } else if (currentWeather.id === "fog") {
    weatherSvg.innerHTML = `
      <rect width="430" height="932" fill="rgba(210,215,220,0.22)">
        <animate attributeName="opacity" values="0.72;1;0.72" dur="5.5s" repeatCount="indefinite"/>
      </rect>
    `;
  } else if (currentWeather.id === "dust") {
    let dotsA = "";
    let dotsB = "";
    for (let i = 0; i < 30; i++) {
      const x = (i * 53) % 430;
      const y = (i * 71) % 932;
      dotsA += `<rect x="${x}" y="${y}" width="10" height="2" fill="rgba(235,195,120,0.48)"/>`;
      dotsB += `<rect x="${x - 430}" y="${y}" width="10" height="2" fill="rgba(235,195,120,0.48)"/>`;
    }
    weatherSvg.innerHTML = `
      <rect width="430" height="932" fill="rgba(195,145,75,0.17)"/>
      <g>
        ${dotsA}${dotsB}
        <animateTransform attributeName="transform" type="translate" from="0 0" to="430 0" dur="2.2s" repeatCount="indefinite"/>
      </g>
    `;
  }
}

setInterval(() => {
  currentWeather = WEATHERS[Math.floor(Math.random() * WEATHERS.length)];
  renderWeatherSvg();
}, 25000);

function drawFlowOverlay() {
  cargoParticles.forEach((p) => {
    const tNorm = Math.min(1, p.age / p.dur);
    const inv = 1 - tNorm;
    const x = inv * inv * p.sx + 2 * inv * tNorm * p.cx + tNorm * tNorm * p.ex;
    const y = inv * inv * p.sy + 2 * inv * tNorm * p.cy + tNorm * tNorm * p.ey;
    const alpha = Math.sin(tNorm * Math.PI);

    ctx.save();
    ctx.globalAlpha = Math.max(0.2, Math.min(1, alpha * 1.15));
    const size = p.kind === "scrap" ? 9 : 8;
    ctx.fillStyle = "#181512";
    ctx.fillRect(x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2);
    ctx.fillStyle = p.kind === "scrap" ? "#f6ad55" : "#63b3ed";
    ctx.fillRect(x - size / 2, y - size / 2, size, size);
    ctx.fillStyle = p.kind === "scrap" ? "#ffe3b3" : "#d0ebff";
    ctx.fillRect(x - size / 2 + 1, y - size / 2 + 1, 3, 3);
    ctx.restore();
  });

  ctx.save();
  ctx.font = 'bold 13px "Courier New", Courier, monospace';
  ctx.textAlign = "center";
  floatingCoins.forEach((fc) => {
    const tNorm = fc.age / fc.dur;
    const y = fc.y - tNorm * 38;
    ctx.globalAlpha = Math.max(0, 1 - Math.pow(tNorm, 1.8));
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#141210";
    ctx.strokeText(fc.text, fc.x, y);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(fc.text, fc.x, y);
  });
  ctx.restore();
}

function renderCanvas(timeSec) {
  const map = getCurrentMap();
  const pal = GAME_CONFIG.palettes[map.palette] || GAME_CONFIG.palettes.desert;
  const w = canvas.width;
  const h = canvas.height;
  const horizonY = h * 0.245;

  const customRoadSrc = ASSET_PATHS.roadsByMapId?.[map.id] || ASSET_PATHS.roadsByPalette?.[map.palette] || "";
  const customRoad = getImage(customRoadSrc, false);

  ctx.imageSmoothingEnabled = false;
  if (customRoad) {
    ctx.drawImage(customRoad, 0, 0, w, h);

    const scroll = (timeSec * 0.8) % 1;
    const vanishX = w * 0.50;
    const vanishY = horizonY;

    ctx.save();
    ctx.lineCap = "butt";
    for (let i = 0; i < 9; i++) {
      const ratio = (i + scroll) / 9;
      const p1 = Math.pow(ratio, 2.2);
      const p2 = Math.pow(Math.min(1, ratio + 0.055), 2.2);

      const y1 = vanishY + p1 * (h - vanishY);
      const y2 = vanishY + p2 * (h - vanishY);
      const alpha = Math.min(0.95, 0.30 + ratio * 0.70);

      ctx.strokeStyle = `rgba(245, 204, 88, ${alpha * 0.9})`;
      ctx.lineWidth = 2 + p1 * 7;
      ctx.beginPath();
      ctx.moveTo(vanishX, y1);
      ctx.lineTo(vanishX, y2);
      ctx.stroke();

      const left1 = vanishX - (0.02 + p1 * 0.55) * w;
      const left2 = vanishX - (0.02 + p2 * 0.55) * w;
      const right1 = vanishX + (0.02 + p1 * 0.55) * w;
      const right2 = vanishX + (0.02 + p2 * 0.55) * w;

      ctx.strokeStyle = `rgba(255, 248, 220, ${alpha})`;
      ctx.lineWidth = 2.5 + p1 * 7.5;
      ctx.beginPath();
      ctx.moveTo(left1, y1);
      ctx.lineTo(left2, y2);
      ctx.moveTo(right1, y1);
      ctx.lineTo(right2, y2);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, horizonY);

    ctx.fillStyle = pal.ground;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    ctx.fillStyle = pal.road;
    ctx.beginPath();
    ctx.moveTo(w * 0.44, horizonY);
    ctx.lineTo(w * 0.56, horizonY);
    ctx.lineTo(w * 0.96, h);
    ctx.lineTo(w * 0.04, h);
    ctx.closePath();
    ctx.fill();
  }

  // ---- CĂN CỨ (TRÁI) & BÃI THU GOM (PHẢI) ----
  const siteWidth = 114;
  const siteMaxH = 136;
  const siteBottomY = h * 0.415;

  function drawSite(img, src, isRight, fallbackAccent) {
    const boxX = isRight ? w - siteWidth - 8 : 8;
    if (img) {
      const b = trimCache[src] || { sw: img.naturalWidth, sh: img.naturalHeight };
      const ratio = b.sh / (b.sw || 1);
      let drawW = siteWidth;
      let drawH = drawW * ratio;
      if (drawH > siteMaxH) {
        drawH = siteMaxH;
        drawW = drawH / (ratio || 1);
      }
      const drawX = boxX + (siteWidth - drawW) / 2;
      const drawY = siteBottomY - drawH;
      drawTrimmed(img, src, drawX, drawY, drawW, drawH);
      return { x: drawX, y: drawY, w: drawW, h: drawH };
    } else {
      const fw = 56, fh = 52;
      const fx = boxX + (siteWidth - fw) / 2;
      const fy = siteBottomY - fh;
      ctx.fillStyle = isRight ? "#4f4338" : "#3b342e";
      ctx.fillRect(fx, fy, fw, fh);
      ctx.fillStyle = fallbackAccent;
      ctx.fillRect(fx + 4, fy + 8, fw - 8, isRight ? 12 : 8);
      return { x: fx, y: fy, w: fw, h: fh };
    }
  }

  const baseSrc = ASSET_PATHS.basesByMapId?.[map.id] || "";
  const scrapSrc = ASSET_PATHS.scrapyardsByMapId?.[map.id] || "";
  lastHitRects.shelter = drawSite(getImage(baseSrc, true), baseSrc, false, pal.accent);
  lastHitRects.scavenge = drawSite(getImage(scrapSrc, true), scrapSrc, true, "#8a5a36");

  // Đặt 2 bảng số sát ngay dưới chân công trình
  const statTopPct = `${((siteBottomY + 4) / h) * 100}%`;
  if (lastStatTopPct !== statTopPct) {
    lastStatTopPct = statTopPct;
    const elBaseStat = document.getElementById("world-base-stat");
    const elScrapStat = document.getElementById("world-scrap-stat");
    if (elBaseStat) elBaseStat.style.top = statTopPct;
    if (elScrapStat) elScrapStat.style.top = statTopPct;
  }

  // ---- XE THEO MAP (dịch lên trên vừa mép thanh HUD dưới 100px) ----
  const truckSrc = ASSET_PATHS.vehiclesByMapId?.[map.id] || ASSET_PATHS.vehicle || "";
  const truckImg = getImage(truckSrc, true);
  const bob = Math.sin(timeSec * 14) * 2;
  const truckW = w * 0.56;
  const truckBounds = truckImg && trimCache[truckSrc]
    ? trimCache[truckSrc]
    : truckImg
      ? { sw: truckImg.naturalWidth, sh: truckImg.naturalHeight }
      : null;
  const truckH = truckBounds && truckBounds.sw
    ? truckW * (truckBounds.sh / truckBounds.sw)
    : truckW;
  const tx = (w - truckW) / 2;
  const ty = h - truckH - h * 0.118 + bob;
  lastHitRects.convoy = { x: tx, y: ty, w: truckW, h: truckH };

  const rawConvoyY = Math.max(siteBottomY + 74, Math.min(h - 178, ty - bob - 60));
  const convoyTopPct = `${(rawConvoyY / h) * 100}%`;
  if (lastConvoyTopPct !== convoyTopPct) {
    lastConvoyTopPct = convoyTopPct;
    const elConvoyStat = document.getElementById("world-convoy-stat");
    if (elConvoyStat) elConvoyStat.style.top = convoyTopPct;
  }

  const dustOffset = Math.sin(timeSec * 14) * 4;
  ctx.fillStyle = "rgba(225, 190, 135, 0.35)";
  ctx.fillRect(tx + truckW * 0.14 + dustOffset, ty + truckH - truckH * 0.06, truckW * 0.18, 9);
  ctx.fillRect(tx + truckW * 0.68 - dustOffset, ty + truckH - truckH * 0.06, truckW * 0.18, 9);

  if (truckImg) {
    drawTrimmed(truckImg, truckSrc, tx, ty, truckW, truckH);
  } else {
    const sx = truckW / 96;
    const sy = truckH / 96;
    ctx.fillStyle = "#181512";
    ctx.fillRect(tx + 8 * sx, ty + 62 * sy, 16 * sx, 22 * sy);
    ctx.fillRect(tx + 72 * sx, ty + 62 * sy, 16 * sx, 22 * sy);
    ctx.fillStyle = "#5c574d";
    ctx.fillRect(tx + 4 * sx, ty + 24 * sy, 88 * sx, 44 * sy);
    ctx.strokeStyle = "#181512";
    ctx.lineWidth = 3;
    ctx.strokeRect(tx + 4 * sx, ty + 24 * sy, 88 * sx, 44 * sy);
    ctx.fillStyle = "#8c5733";
    ctx.fillRect(tx + 12 * sx, ty + 32 * sy, 72 * sx, 18 * sy);
    ctx.fillStyle = "#ff4d4f";
    ctx.fillRect(tx + 12 * sx, ty + 54 * sy, 12 * sx, 8 * sy);
    ctx.fillRect(tx + 72 * sx, ty + 54 * sy, 12 * sx, 8 * sy);
    ctx.fillStyle = "#7a664c";
    ctx.fillRect(tx + 24 * sx, ty + 4 * sy, 48 * sx, 22 * sy);
    ctx.strokeRect(tx + 24 * sx, ty + 4 * sy, 48 * sx, 22 * sy);
  }

  drawFlowOverlay();
}

// ---- KHỞI CHẠY ----
applyConfiguredUiAssets();
applyStaticTranslations();
renderWeatherSvg();
updateHud();
checkOfflineEarnings();
setInterval(saveState, 5000);
window.addEventListener("beforeunload", saveState);
requestAnimationFrame(gameTick);
