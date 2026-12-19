// i18n.js - Từ điển song ngữ Việt / Anh cho "Cao Tốc Sinh Tồn"

const LANG_STORAGE_KEY = "cts_lang_v1";

const DICT = {
  vi: {
    pageTitle: "Cao Tốc Sinh Tồn — Pixel Idle",

    // Nút cột trái/phải & Thanh điều hướng dưới
    quickShop: "Cửa hàng",
    quickDaily: "Điểm danh",
    quickRookie: "14 Ngày",
    quickSettings: "Cài đặt",
    soundOn: "Bật",
    soundOff: "Tắt",
    navUpgrades: "Nâng cấp",
    navPrestige: "Prestige",
    navQuests: "Nhiệm vụ",
    navCollection: "Bộ sưu tập",

    // 3 thẻ ngoài màn hình chính
    nodeScavengeName: "Bãi thu gom",
    nodeConvoyName: "Xe tải",
    nodeShelterName: "Căn cứ",
    slowTag: "Chậm!",
    slowestTag: "Chậm nhất",
    queueShelter: "Kho chờ:",
    queueScrap: "Chờ chở:",
    tapToUpgrade: "Chạm để nâng cấp",
    levelShort: "Lv.{lvl}",
    levelFull: "Cấp {lvl}",
    rateLabel: "Hiệu suất:",
    upgradeBtn: "Nâng +{n}",

    // Thời tiết
    weatherClear: "☀️ Quang",
    weatherRain: "🌧️ Mưa",
    weatherFog: "🌫️ Sương",
    weatherDust: "💨 Bão bụi",

    // Thanh nhiệm vụ luồng game
    storyUpScavenge: "Nâng Bãi thu gom",
    storyUpConvoy: "Nâng Xe tải",
    storyUpShelter: "Nâng Căn cứ",
    storyPrestige: "Prestige lần {n}",
    storyMap: "Mở khóa Đoạn {n}",
    storyLifetime: "Tích lũy Xu lượt này",
    storyClaimNow: "Bấm nhận ngay: +{reward}",
    storyNeedPrestige: "Mốc Prestige: {cur}/{req} · +{reward}",
    storyNeedMap: "Cần {p} Prestige + {cost} · +{reward}",
    storyRewardHint: "Thưởng: +{reward} (chạm mở nhanh)",
    toastClaimed: "Đã nhận: +{reward}",

    // Tiêu đề các trang trong bảng trượt
    titleUpgrades: "Nâng cấp",
    titlePrestige: "Prestige",
    titleQuests: "Nhiệm vụ",
    titleCollection: "Bộ sưu tập",
    titleShop: "Cửa hàng",
    titleDaily: "Điểm danh hằng ngày",
    titleRookie: "Tân thủ 14 ngày",
    titleSettings: "Cài đặt",

    // Trang Prestige & Bản đồ
    mapCountLabel: "Map {id}/{max}",
    currentMultLine: "Hệ số hiện tại: <b>x{mult}</b> · Đã Prestige: <b>{count} lần</b>",
    highestMapLine: "Map cao nhất đã mở: <b>Đoạn {id}</b>",
    reenterMap: "Vào lại {name}",
    unlockMap: "Mở khóa {name}",
    mapUnlockedForever: "✓ Đã mở vĩnh viễn · Vào lại miễn phí",
    condPrestige: "{icon} Prestige: {cur}/{req} lần",
    condCoins: "{icon} Xu mở đường: {cur}/{req}",
    enterMapBtn: "Vào Map",
    unlockMapBtn: "Mở khóa",
    toastMapUnlocked: "Đã mở vĩnh viễn {name}!",
    prevMapTitle: "Quay về Đoạn trước",
    prevMapDesc: "Về lại Đoạn {id} nếu muốn nâng cấp giá rẻ hơn.",
    prevMapBtn: "Lùi Map",
    prestigeCardTitle: "Prestige (Lần {n})",
    prestigeCardDesc: "Mốc lượt này: <b>{cur}/{req}</b> (tổng Xu kiếm được, tiêu tiền vẫn tính).<br>Thưởng: <b>+{gain}x</b> vĩnh viễn · Giữ Map đã mở.",
    prestigeBtn: "Prestige",
    prestigeConfirmTitle: "Xác nhận Prestige?",
    prestigeConfirmDesc: "Reset về Đoạn 1 (50 Xu, các cấp xe về Lv.1) để nhận:<br><b>+{gain}x</b> thu nhập vĩnh viễn & +1 lượt Prestige.<br><br>Giữ nguyên: Kim cương, Bộ sưu tập, Nhiệm vụ, Mã code và Map đã mở (Đoạn {highest}).",
    prestigeConfirmBtn: "Prestige ngay",
    prestigeDoneTitle: "Prestige thành công! ✨",
    prestigeDoneDesc: "Nhận thêm <b>+{gain}x</b> thu nhập vĩnh viễn!<br>Tổng hệ số mới: <b>x{mult}</b> (Lần {count})<br><br>Các Map đã mở vẫn được giữ vĩnh viễn (vào lại miễn phí).",
    prestigeStartNew: "Bắt đầu lượt mới",

    // Trang Nhiệm vụ ngày/tuần
    subDaily: "Hằng ngày",
    subWeekly: "Hằng tuần",
    questRewardLabel: "Thưởng:",

    // Trang Bộ sưu tập (Hire & Vật phẩm)
    subHire: "Nhân vật (Hire)",
    subItem: "Vật phẩm",
    rollTitleHire: "Chiêu mộ Nhân vật (Hire)",
    rollTitleItem: "Mở rương Vật phẩm",
    rollSubLine: "Vé: <b>{tickets}</b> · Free: <b>{free}</b> · QC: <b>{ad}/{adMax}</b>",
    collectionBonusSummary: "Tổng cộng dồn: <b>+{bonus}x</b> · Đủ <b>{req}</b> bản trùng để Nâng ★",
    useTicketBtn: "Dùng 1",
    freeRollBtn: "Quay Free",
    watchAdBtn: "Xem QC 3s",
    rollingTitle: "Đang mở tiếp tế...",
    rollingDescHire: "📻 Đang liên lạc chiêu mộ nhân sự...",
    rollingDescItem: "📦 Đang giải mã vật phẩm...",
    rollResultTitle: "Kết quả!",
    rollNewBadge: "★ Mở khóa mới! (Lv.1)",
    rollDupBadge: "Bản trùng tích lũy: {cur}/{req}",
    rollBonusLine: "Hiệu ứng hiện tại: <b>+{bonus}x</b> thu nhập",
    itemLockedText: "Chưa sở hữu",
    itemDupProgress: "Bản trùng: {cur}/{req}",
    itemUpgradeBtn: "Nâng ★",
    itemUpgradedToast: "Đã nâng {name} lên Lv.{lvl} (+{bonus}x)!",

    // Trang Cửa hàng & Điểm danh
    shopOfflineTitle: "Mở rộng Offline 4h → 8h",
    shopOfflineDone: "Đã mở khóa trần 8 tiếng!",
    shopOfflineDesc: "Tăng giới hạn tự gom tiền offline lên 8 tiếng.",
    shopEmergencyTitle: "Gói Xu Khẩn Cấp",
    shopEmergencyDesc: "Xem QC 3s nhận ngay 5 phút sản lượng.",
    shopEmergencyBtn: "QC 3s",
    modalGotCoinsTitle: "Nhận Xu!",
    modalGotCoinsDesc: "Bạn nhận được <b>+{amount}</b>.",
    dayPrefix: "Ngày {day}:",

    // Trang Cài đặt
    langCardTitle: "🌐 Ngôn ngữ / Language",
    langCardDesc: "Chuyển đổi ngay giữa Tiếng Việt và English.",
    audioCardTitle: "🔊 Âm thanh game",
    audioCardDesc: "Nhạc nền chill tổng hợp trực tiếp — không bản quyền.",
    resetAudioBtn: "Mặc định",
    audioMaster: "Âm lượng tổng",
    audioBgm: "Nhạc nền (Chill)",
    audioSfx: "Hiệu ứng (SFX)",
    audioWeather: "Thời tiết",
    codeCardTitle: "🎟️ Nhập mã quà tặng (Code)",
    codeCardDesc: "Đã nhập thành công: <b>{count}</b> mã.",
    codePlaceholder: "VD: TANTHU2026",
    codeRedeemBtn: "Đổi mã",
    codeEmptyErr: "Vui lòng nhập mã code!",
    codeInvalidErr: "Mã \"{code}\" không hợp lệ hoặc đã hết hạn!",
    codeUsedErr: "Mã \"{code}\" đã được sử dụng trước đó!",
    codeOkMsg: "Đã nhận thưởng từ mã {code}!",
    codeModalTitle: "Nhập code thành công! 🎉",
    codeModalDesc: "Mã: <b>{code}</b><br>Phần thưởng: {reward}",
    cacheCardTitle: "🗑️ Xóa cache & Chơi lại",
    cacheCardDesc: "Xóa dữ liệu lưu game trên trình duyệt và bắt đầu lại từ đầu.",
    cacheBtn: "Chơi lại",
    cacheConfirmTitle: "Xác nhận xóa cache?",
    cacheConfirmDesc: "Toàn bộ Xu, Kim cương, cấp xe, bản đồ, Bộ sưu tập và mã code đã nhập sẽ bị xóa vĩnh viễn để chơi lại từ đầu.<br><br>(Cài đặt âm thanh & ngôn ngữ vẫn được giữ nguyên.)",
    cacheConfirmBtn: "Xóa & Chơi lại",

    // Offline, QC & Nút chung
    offlineTitle: "Thu nhập Offline",
    offlineDesc: "Bạn rời đi <b>{mins} phút</b> (trần {cap}h).<br>Nhận được <b>+{amount}</b>!",
    adTitle: "Đang xem quảng cáo...",
    adCountdown: "Nhận thưởng sau <b>{sec}s</b>...",
    claimBtn: "Nhận",
    claimedBtn: "Đã nhận",
    lockedBtn: "Khóa",
    closeBtn: "Đóng",
    cancelBtn: "Hủy",
    okBtn: "OK",
  },

  en: {
    pageTitle: "Survival Highway — Pixel Idle",

    quickShop: "Shop",
    quickDaily: "Daily",
    quickRookie: "14 Days",
    quickSettings: "Settings",
    soundOn: "On",
    soundOff: "Off",
    navUpgrades: "Upgrades",
    navPrestige: "Prestige",
    navQuests: "Quests",
    navCollection: "Collection",

    nodeScavengeName: "Scrapyard",
    nodeConvoyName: "Convoy",
    nodeShelterName: "Shelter",
    slowTag: "Slow!",
    slowestTag: "Bottleneck",
    queueShelter: "Stock:",
    queueScrap: "Queue:",
    tapToUpgrade: "Tap to upgrade",
    levelShort: "Lv.{lvl}",
    levelFull: "Lv.{lvl}",
    rateLabel: "Rate:",
    upgradeBtn: "Up +{n}",

    weatherClear: "☀️ Clear",
    weatherRain: "🌧️ Rain",
    weatherFog: "🌫️ Fog",
    weatherDust: "💨 Dust",

    storyUpScavenge: "Upgrade Scrapyard",
    storyUpConvoy: "Upgrade Convoy",
    storyUpShelter: "Upgrade Shelter",
    storyPrestige: "Prestige #{n}",
    storyMap: "Unlock Stage {n}",
    storyLifetime: "Earn Run Coins",
    storyClaimNow: "Tap to claim: +{reward}",
    storyNeedPrestige: "Prestige goal: {cur}/{req} · +{reward}",
    storyNeedMap: "Need {p} Prestige + {cost} · +{reward}",
    storyRewardHint: "Reward: +{reward} (tap to open)",
    toastClaimed: "Claimed: +{reward}",

    titleUpgrades: "Upgrades",
    titlePrestige: "Prestige",
    titleQuests: "Quests",
    titleCollection: "Collection",
    titleShop: "Shop",
    titleDaily: "Daily Check-in",
    titleRookie: "14-Day Rookie",
    titleSettings: "Settings",

    mapCountLabel: "Map {id}/{max}",
    currentMultLine: "Total mult: <b>x{mult}</b> · Prestiges: <b>{count}</b>",
    highestMapLine: "Highest unlocked: <b>Stage {id}</b>",
    reenterMap: "Enter {name}",
    unlockMap: "Unlock {name}",
    mapUnlockedForever: "✓ Permanently unlocked · Free entry",
    condPrestige: "{icon} Prestige: {cur}/{req}",
    condCoins: "{icon} Unlock cost: {cur}/{req}",
    enterMapBtn: "Enter",
    unlockMapBtn: "Unlock",
    toastMapUnlocked: "Permanently unlocked {name}!",
    prevMapTitle: "Previous Stage",
    prevMapDesc: "Return to Stage {id} for cheaper upgrades.",
    prevMapBtn: "Back",
    prestigeCardTitle: "Prestige (#{n})",
    prestigeCardDesc: "Run goal: <b>{cur}/{req}</b> (lifetime coins this run; spending still counts).<br>Reward: <b>+{gain}x</b> permanent · Unlocked maps stay.",
    prestigeBtn: "Prestige",
    prestigeConfirmTitle: "Confirm Prestige?",
    prestigeConfirmDesc: "Reset to Stage 1 (50 Coins, Lv.1 nodes) to gain:<br><b>+{gain}x</b> permanent income & +1 Prestige.<br><br>Kept: Gems, Collection, Quests, Codes & unlocked maps (up to Stage {highest}).",
    prestigeConfirmBtn: "Prestige Now",
    prestigeDoneTitle: "Prestige Complete! ✨",
    prestigeDoneDesc: "Gained <b>+{gain}x</b> permanent multiplier!<br>New total mult: <b>x{mult}</b> (Run #{count})<br><br>All unlocked maps remain free to re-enter.",
    prestigeStartNew: "Start New Run",

    subDaily: "Daily",
    subWeekly: "Weekly",
    questRewardLabel: "Reward:",

    subHire: "Hire (Crew)",
    subItem: "Items",
    rollTitleHire: "Recruit Crew (Hire)",
    rollTitleItem: "Open Item Crate",
    rollSubLine: "Tickets: <b>{tickets}</b> · Free: <b>{free}</b> · Ads: <b>{ad}/{adMax}</b>",
    collectionBonusSummary: "Total bonus: <b>+{bonus}x</b> · Collect <b>{req}</b> dupes to Star Up",
    useTicketBtn: "Use 1",
    freeRollBtn: "Free Roll",
    watchAdBtn: "Ad 3s",
    rollingTitle: "Opening Supply...",
    rollingDescHire: "📻 Calling in new survivor...",
    rollingDescItem: "📦 Decoding salvaged gear...",
    rollResultTitle: "Result!",
    rollNewBadge: "★ New Unlock! (Lv.1)",
    rollDupBadge: "Duplicates stored: {cur}/{req}",
    rollBonusLine: "Current bonus: <b>+{bonus}x</b> income",
    itemLockedText: "Locked",
    itemDupProgress: "Dupes: {cur}/{req}",
    itemUpgradeBtn: "Star Up ★",
    itemUpgradedToast: "Upgraded {name} to Lv.{lvl} (+{bonus}x)!",

    shopOfflineTitle: "Expand Offline Cap 4h → 8h",
    shopOfflineDone: "8-hour offline cap unlocked!",
    shopOfflineDesc: "Increase automatic offline earnings cap to 8 hours.",
    shopEmergencyTitle: "Emergency Coin Pack",
    shopEmergencyDesc: "Watch a 3s ad for 5 minutes of income.",
    shopEmergencyBtn: "Ad 3s",
    modalGotCoinsTitle: "Coins Received!",
    modalGotCoinsDesc: "You received <b>+{amount}</b>.",
    dayPrefix: "Day {day}:",

    langCardTitle: "🌐 Language / Ngôn ngữ",
    langCardDesc: "Switch immediately between Vietnamese and English.",
    audioCardTitle: "🔊 Game Audio",
    audioCardDesc: "Built-in royalty-free chill synth soundtrack.",
    resetAudioBtn: "Default",
    audioMaster: "Master Volume",
    audioBgm: "Chill BGM",
    audioSfx: "Sound Effects (SFX)",
    audioWeather: "Weather Ambience",
    codeCardTitle: "🎟️ Redeem Gift Code",
    codeCardDesc: "Redeemed codes: <b>{count}</b>.",
    codePlaceholder: "E.g. TANTHU2026",
    codeRedeemBtn: "Redeem",
    codeEmptyErr: "Please enter a code!",
    codeInvalidErr: "Code \"{code}\" is invalid or expired!",
    codeUsedErr: "Code \"{code}\" has already been redeemed!",
    codeOkMsg: "Redeemed rewards from {code}!",
    codeModalTitle: "Code Redeemed! 🎉",
    codeModalDesc: "Code: <b>{code}</b><br>Rewards: {reward}",
    cacheCardTitle: "🗑️ Clear Cache & Restart",
    cacheCardDesc: "Erase saved browser game data and start fresh.",
    cacheBtn: "Restart",
    cacheConfirmTitle: "Clear Game Cache?",
    cacheConfirmDesc: "All Coins, Gems, levels, maps, Collection items, and redeemed codes will be permanently erased.<br><br>(Audio & language settings will be kept.)",
    cacheConfirmBtn: "Erase & Restart",

    offlineTitle: "Offline Earnings",
    offlineDesc: "You were away for <b>{mins} min</b> ({cap}h cap).<br>Earned <b>+{amount}</b>!",
    adTitle: "Watching Ad...",
    adCountdown: "Reward in <b>{sec}s</b>...",
    claimBtn: "Claim",
    claimedBtn: "Claimed",
    lockedBtn: "Locked",
    closeBtn: "Close",
    cancelBtn: "Cancel",
    okBtn: "OK",
  },
};

class I18nManager {
  constructor() {
    this.lang = this.loadLang();
  }

  loadLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "vi" || saved === "en") return saved;
    } catch (e) {}
    return "vi";
  }

  getLang() {
    return this.lang;
  }

  setLang(lang) {
    if (lang !== "vi" && lang !== "en") return;
    this.lang = lang;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch (e) {}
  }

  t(key, vars = {}) {
    const table = DICT[this.lang] || DICT.vi;
    let str = table[key] ?? DICT.vi[key] ?? key;
    if (vars && typeof vars === "object") {
      str = str.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : `{${k}}`));
    }
    return str;
  }
}

export const i18n = new I18nManager();
