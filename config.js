// config.js - Cấu hình trung tâm cho game Idle 9:16 "Cao Tốc Sinh Tồn"
// Chỉnh toàn bộ đường dẫn ảnh, số liệu cân bằng, Prestige, Bộ sưu tập & Gift Code tại đây.

export const ASSET_PATHS = {
  // Ảnh dự phòng nếu một map chưa khai báo riêng
  vehicle: "./assets/vehicles/truck_rear 1.png",

  // Icon nút bấm & tiền tệ (khớp chính xác thư mục assets/icons)
  icons: {
    shop: "./assets/icons/shop.png",
    daily: "./assets/icons/daily.png",
    rookie: "./assets/icons/rookie.png",
    settings: "./assets/icons/setting.png",
    navUpgrades: "./assets/icons/nav-upgrades.png",
    navPrestige: "./assets/icons/nav-map.png",
    navQuests: "./assets/icons/nav-quests.png",
    navCollection: "./assets/icons/nav-collection.png",

    // Tiền tệ không nền (dùng chính cạnh số/chữ khắp game)
    coin: "./assets/icons/money-nobackground.png",
    gem: "./assets/icons/diamon-nobackground.png",
    ticket: "./assets/icons/ticket-nobackground.png",

    // Tiền tệ có khung sắt (giữ sẵn để tái sử dụng sau này)
    coinFramed: "./assets/icons/money.png",
    gemFramed: "./assets/icons/diamon.png",
    ticketFramed: "./assets/icons/ticket.png",
  },

  // Khung giao diện & nút âm thanh (khớp chính xác thư mục assets/ui)
  ui: {
    hud: "./assets/ui/hud.png",
    page: "./assets/ui/page.png",
    card: "./assets/ui/Text-dialogue-box.png",
    button: "./assets/ui/button.png",
    buttonHide: "./assets/ui/button_hide.png",
    soundOn: "./assets/ui/sound-on.png",
    soundOff: "./assets/ui/sound-off.png",
  },

  roadsByPalette: {
    city: "./assets/roads/road_city 1.png",
    mountain: "./assets/roads/road_ moutian 2.png",
    desert: "./assets/roads/road_desert 3.png",
    deep: "./assets/roads/road_deep 4.png",
    beach: "./assets/roads/road_beach 5.png",
    hot: "./assets/roads/road_hot 6.png",
    snow: "./assets/roads/road_snow 7.png",
    acid: "./assets/roads/road_axit 8.png",
    hell: "./assets/roads/road_hell 9.png",
  },

  // 9 đường dẫn map hiện tại
  roadsByMapId: {
    1: "./assets/roads/road_city 1.png",
    2: "./assets/roads/road_ moutian 2.png", // Giữ đúng khoảng trắng sau "road_" và chữ "moutian"
    3: "./assets/roads/road_desert 3.png",
    4: "./assets/roads/road_deep 4.png",
    5: "./assets/roads/road_beach 5.png",
    6: "./assets/roads/road_hot 6.png",
    7: "./assets/roads/road_snow 7.png",
    8: "./assets/roads/road_axit 8.png",
    9: "./assets/roads/road_hell 9.png",
  },

  // 9 xe theo map: Bán tải (1-3) -> Van (4-6) -> Tải 1.5 tấn (7-9)
  vehiclesByMapId: {
    1: "./assets/vehicles/truck_rear 1.png",
    2: "./assets/vehicles/truck_rear 2.png",
    3: "./assets/vehicles/truck_rear 3.png",
    4: "./assets/vehicles/truck_van 1.png",
    5: "./assets/vehicles/truck_van 2.png",
    6: "./assets/vehicles/truck_van 3.png",
    7: "./assets/vehicles/truck_truck 1.png",
    8: "./assets/vehicles/truck_truck 2.png",
    9: "./assets/vehicles/truck_truck 3.png",
  },

  // 3 căn cứ chia đều mỗi 3 map 1 cấp độ
  basesByMapId: {
    1: "./assets/bases/base_1.png",
    2: "./assets/bases/base_1.png",
    3: "./assets/bases/base_1.png",
    4: "./assets/bases/base_2.png",
    5: "./assets/bases/base_2.png",
    6: "./assets/bases/base_2.png",
    7: "./assets/bases/base_3.png",
    8: "./assets/bases/base_3.png",
    9: "./assets/bases/base_3.png",
  },

  // 3 bãi phế liệu xen kẽ đều (thư mục Collections viết hoa chữ C)
  scrapyardsByMapId: {
    1: "./assets/Collections/base_trash 1.png",
    2: "./assets/Collections/base_trash 2.png",
    3: "./assets/Collections/base_trash 3.png",
    4: "./assets/Collections/base_trash 1.png",
    5: "./assets/Collections/base_trash 2.png",
    6: "./assets/Collections/base_trash 3.png",
    7: "./assets/Collections/base_trash 1.png",
    8: "./assets/Collections/base_trash 2.png",
    9: "./assets/Collections/base_trash 3.png",
  },
};

export const GAME_CONFIG = {
  saveKey: "cao_toc_sinh_ton_v2",
  saveVersion: 3,

  // Thu nhập offline: mặc định 4 tiếng miễn phí, mở khóa lên 8 tiếng trong Cửa hàng
  offline: {
    freeHours: 4,
    upgradedHours: 8,
    efficiency: 0.7,
    unlockCostGems: 120,
  },

  // Bộ sưu tập (tách riêng giá & hạn mức ngày cho Hire và Vật phẩm)
  collection: {
    adDurationSeconds: 3,
    duplicatesPerUpgrade: 5, // Đủ 5 bản trùng -> bật thông báo xanh nâng sao
    hire: {
      rollCostGems: 60,
      dailyFreeRolls: 1,
      dailyAdRolls: 5,
    },
    item: {
      rollCostGems: 40,
      dailyFreeRolls: 1,
      dailyAdRolls: 5,
    },
  },

  // 3 mắt xích sản xuất
  nodes: {
    scavenge: {
      id: "scavenge",
      name: "Bãi thu gom",
      nameEn: "Scrapyard",
      role: "Khai thác phế liệu",
      roleEn: "Salvage scrap",
      baseOutput: 10,
      cycleSeconds: 2.0,
      baseCost: 15,
      costGrowth: 1.135,
      outputGrowth: 1.11,
    },
    convoy: {
      id: "convoy",
      name: "Đoàn xe trung chuyển",
      nameEn: "Transport Convoy",
      role: "Vận chuyển hàng",
      roleEn: "Haul cargo",
      baseCapacity: 12,
      cycleSeconds: 2.4,
      baseCost: 22,
      costGrowth: 1.14,
      capacityGrowth: 1.12,
    },
    shelter: {
      id: "shelter",
      name: "Cổng trú ẩn",
      nameEn: "Shelter Gate",
      role: "Tiêu thụ & đổi xu",
      roleEn: "Process & sell",
      baseRate: 12,
      cycleSeconds: 2.0,
      baseCost: 28,
      costGrowth: 1.14,
      rateGrowth: 1.12,
    },
  },

  // Công thức Prestige lũy tiến (mở khóa theo mốc Xu tích lũy lượt hiện tại, không bị khóa theo map)
  prestige: {
    reqCoinsBase: 5000,   // Lần 1: 5K, Lần 2: 16K, Lần 3: 51.2K...
    reqCoinsGrowth: 3.2,
    multPerStep: 0.5,     // Cộng tối thiểu +0.5x mỗi lần Prestige
  },

  // Bảng màu dự phòng khớp từng môi trường đường
  palettes: {
    city: { name: "Ngoại ô thành phố", skyTop: "#7d7252", skyBottom: "#c4b07e", ground: "#8c7f62", road: "#4a4844", line: "#e3b34c", accent: "#e59a38" },
    mountain: { name: "Đèo núi đá", skyTop: "#6f6c5a", skyBottom: "#b3a588", ground: "#786f5b", road: "#474440", line: "#e3b34c", accent: "#c9964f" },
    desert: { name: "Sa mạc cũ", skyTop: "#a68553", skyBottom: "#d6b67c", ground: "#c9964f", road: "#4a4844", line: "#e3b34c", accent: "#e59a38" },
    deep: { name: "Hầm ngầm sâu", skyTop: "#142426", skyBottom: "#2a4547", ground: "#223333", road: "#2b3233", line: "#7cc2b8", accent: "#63b3ed" },
    beach: { name: "Bờ biển hoang", skyTop: "#426a7a", skyBottom: "#d9b47e", ground: "#4f7a85", road: "#454642", line: "#ffd166", accent: "#7cc2b8" },
    hot: { name: "Vùng dung nham", skyTop: "#47211a", skyBottom: "#9e4823", ground: "#3b231d", road: "#332a28", line: "#ff9b42", accent: "#e85d3f" },
    snow: { name: "Núi tuyết trắng", skyTop: "#7d92a3", skyBottom: "#cfdbe3", ground: "#c2ced6", road: "#494d52", line: "#f4f7f8", accent: "#90cdf4" },
    acid: { name: "Khe axit độc", skyTop: "#545920", skyBottom: "#a8ad3f", ground: "#484d22", road: "#32332a", line: "#b5f249", accent: "#a3e635" },
    hell: { name: "Hành lang địa ngục", skyTop: "#240d0c", skyBottom: "#6e1c14", ground: "#2e1514", road: "#261c1b", line: "#ff6b6b", accent: "#ef4444" },
  },

  // 9 map (mở map mới cần đủ lượt Prestige + trả Xu mở đường 1 lần vĩnh viễn)
  maps: [
    { id: 1, name: "Đoạn 01: Ngoại Ô Thành Phố", nameEn: "Stage 01: City Outskirts", palette: "city", prestigeReq: 0, unlockCostCoins: 0, valueMult: 1, costMult: 1 },
    { id: 2, name: "Đoạn 02: Đèo Núi Đá", nameEn: "Stage 02: Rocky Pass", palette: "mountain", prestigeReq: 1, unlockCostCoins: 3500, valueMult: 1.75, costMult: 1.6 },
    { id: 3, name: "Đoạn 03: Sa Mạc Cũ", nameEn: "Stage 03: Old Desert", palette: "desert", prestigeReq: 2, unlockCostCoins: 11200, valueMult: 3.1, costMult: 2.7 },
    { id: 4, name: "Đoạn 04: Hầm Ngầm Sâu", nameEn: "Stage 04: Deep Tunnel", palette: "deep", prestigeReq: 3, unlockCostCoins: 35800, valueMult: 5.5, costMult: 4.5 },
    { id: 5, name: "Đoạn 05: Bờ Biển Hoang", nameEn: "Stage 05: Desolate Coast", palette: "beach", prestigeReq: 4, unlockCostCoins: 114600, valueMult: 9.8, costMult: 7.8 },
    { id: 6, name: "Đoạn 06: Vùng Dung Nham", nameEn: "Stage 06: Lava Zone", palette: "hot", prestigeReq: 5, unlockCostCoins: 367000, valueMult: 17.5, costMult: 13.5 },
    { id: 7, name: "Đoạn 07: Núi Tuyết Trắng", nameEn: "Stage 07: Frost Peak", palette: "snow", prestigeReq: 6, unlockCostCoins: 1174000, valueMult: 32, costMult: 24 },
    { id: 8, name: "Đoạn 08: Khe Axit Độc", nameEn: "Stage 08: Acid Gorge", palette: "acid", prestigeReq: 7, unlockCostCoins: 3758000, valueMult: 58, costMult: 42 },
    { id: 9, name: "Đoạn 09: Hành Lang Địa Ngục", nameEn: "Stage 09: Hell Corridor", palette: "hell", prestigeReq: 8, unlockCostCoins: 12025000, valueMult: 105, costMult: 75 },
  ],

  // Mã quà tặng (tự thêm/sửa tại đây)
  giftCodes: {
    TANTHU2026: { coins: 1000, gems: 50, gachaTickets: 2 },
    CAOTOC888: { coins: 2500, gems: 80, gachaTickets: 1 },
    CHILLVIBES: { coins: 1500, gems: 30, gachaTickets: 3 },
  },

  // Điểm danh hằng ngày (lặp vòng 7 ngày)
  dailyLoginRewards: [
    { day: 1, coins: 150, gems: 0, gachaTickets: 0 },
    { day: 2, coins: 0, gems: 10, gachaTickets: 0 },
    { day: 3, coins: 500, gems: 0, gachaTickets: 0 },
    { day: 4, coins: 0, gems: 15, gachaTickets: 0 },
    { day: 5, coins: 1200, gems: 0, gachaTickets: 0 },
    { day: 6, coins: 0, gems: 25, gachaTickets: 0 },
    { day: 7, coins: 0, gems: 0, gachaTickets: 1 },
  ],

  // Điểm danh tân thủ 14 ngày
  rookie14Rewards: [
    { day: 1, coins: 200, gems: 0, gachaTickets: 0 },
    { day: 2, coins: 0, gems: 15, gachaTickets: 0 },
    { day: 3, coins: 600, gems: 0, gachaTickets: 0 },
    { day: 4, coins: 0, gems: 20, gachaTickets: 0 },
    { day: 5, coins: 1500, gems: 0, gachaTickets: 0 },
    { day: 6, coins: 0, gems: 25, gachaTickets: 0 },
    { day: 7, coins: 0, gems: 0, gachaTickets: 1 },
    { day: 8, coins: 3000, gems: 0, gachaTickets: 0 },
    { day: 9, coins: 0, gems: 30, gachaTickets: 0 },
    { day: 10, coins: 5000, gems: 0, gachaTickets: 0 },
    { day: 11, coins: 0, gems: 40, gachaTickets: 0 },
    { day: 12, coins: 10000, gems: 0, gachaTickets: 0 },
    { day: 13, coins: 0, gems: 50, gachaTickets: 0 },
    { day: 14, coins: 0, gems: 0, gachaTickets: 2 },
  ],

  // Nhiệm vụ hằng ngày & hằng tuần
  dailyQuests: [
    { id: "dq_upgrade", title: "Nâng cấp dây chuyền 5 lần", titleEn: "Upgrade nodes 5 times", type: "upgradesToday", target: 5, rewardCoins: 300, rewardGems: 10 },
    { id: "dq_gacha", title: "Quay Bộ sưu tập 1 lần", titleEn: "Roll Collection 1 time", type: "rollsToday", target: 1, rewardCoins: 200, rewardGems: 10 },
    { id: "dq_ad", title: "Xem QC nhận thưởng 1 lần", titleEn: "Watch 1 reward ad", type: "adsToday", target: 1, rewardCoins: 250, rewardGems: 15 },
  ],
  weeklyQuests: [
    { id: "wq_upgrade", title: "Nâng cấp dây chuyền 40 lần", titleEn: "Upgrade nodes 40 times", type: "upgradesWeek", target: 40, rewardCoins: 3000, rewardGems: 50 },
    { id: "wq_gacha", title: "Quay Bộ sưu tập 7 lần", titleEn: "Roll Collection 7 times", type: "rollsWeek", target: 7, rewardCoins: 2000, rewardGems: 60 },
    { id: "wq_prestige", title: "Prestige 1 lần", titleEn: "Prestige 1 time", type: "prestigeWeek", target: 1, rewardCoins: 5000, rewardGems: 80 },
  ],
};

export function getUpgradeCost(nodeKey, level, mapCostMult = 1) {
  const n = GAME_CONFIG.nodes[nodeKey];
  return Math.floor(n.baseCost * Math.pow(n.costGrowth, Math.max(0, level - 1)) * mapCostMult);
}

export function getPrestigeReqCoins(prestigeCount = 0) {
  const { reqCoinsBase, reqCoinsGrowth } = GAME_CONFIG.prestige;
  return Math.floor(reqCoinsBase * Math.pow(reqCoinsGrowth, Math.max(0, prestigeCount)));
}

export function getPrestigeGain(lifetimeCoins, prestigeCount = 0) {
  const req = getPrestigeReqCoins(prestigeCount);
  if (lifetimeCoins < req) return 0;
  const { multPerStep } = GAME_CONFIG.prestige;
  const raw = Math.sqrt(lifetimeCoins / Math.max(1, req)) * multPerStep;
  return Math.max(multPerStep, Number(raw.toFixed(1)));
}
