// data-gacha.js - Danh sách Bộ sưu tập tách riêng 2 nhóm: Nhân vật (hire) & Vật phẩm (item)
// Đủ cả 4 phẩm chất (Thường / Hiếm / Sử thi / Thần thoại) cho mỗi nhóm.

export const RARITY_CONFIG = {
  common: { label: "Thường", labelEn: "Common", rate: 0.60, color: "#e2e8f0" },
  rare:   { label: "Hiếm", labelEn: "Rare", rate: 0.27, color: "#63b3ed" },
  epic:   { label: "Sử thi", labelEn: "Epic", rate: 0.10, color: "#c4a7ff" },
  mythic: { label: "Thần thoại", labelEn: "Mythic", rate: 0.03, color: "#f6ad55" },
};

export const GACHA_POOL = [
  // ---- NHÓM NHÂN VẬT (HIRE) ----
  {
    id: "char_scav_01",
    category: "hire",
    name: "Thợ Nhặt Phế Liệu",
    nameEn: "Scrap Scavenger",
    rarity: "common",
    slot: "scavenge",
    bonusType: "mult",
    bonusVal: 0.25,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <rect x="7" y="4" width="10" height="8" fill="#4f483f" stroke="#181512" stroke-width="1.5"/>
      <rect x="8" y="6" width="8" height="4" fill="#c79e72"/>
      <rect x="9" y="7" width="2" height="2" fill="#181512"/>
      <rect x="13" y="7" width="2" height="2" fill="#181512"/>
      <rect x="6" y="12" width="12" height="8" fill="#6b5b47" stroke="#181512" stroke-width="1.5"/>
      <rect x="10" y="14" width="4" height="4" fill="#9c7a4e"/>
    </svg>`,
  },
  {
    id: "char_driver_01",
    category: "hire",
    name: "Tài Xế Bão Cát",
    nameEn: "Duststorm Driver",
    rarity: "rare",
    slot: "convoy",
    bonusType: "mult",
    bonusVal: 0.55,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <rect x="7" y="4" width="10" height="3" fill="#7d5836" stroke="#181512" stroke-width="1.5"/>
      <rect x="8" y="7" width="8" height="5" fill="#d1a679" stroke="#181512" stroke-width="1.5"/>
      <rect x="8" y="7" width="8" height="2" fill="#3a5266"/>
      <rect x="6" y="12" width="12" height="8" fill="#544434" stroke="#181512" stroke-width="1.5"/>
      <rect x="9" y="14" width="6" height="4" fill="#8c6d48"/>
    </svg>`,
  },
  {
    id: "char_mech_01",
    category: "hire",
    name: "Kỹ Sư Cơ Khí",
    nameEn: "Wasteland Mechanic",
    rarity: "epic",
    slot: "convoy",
    bonusType: "mult",
    bonusVal: 1.15,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <rect x="6" y="4" width="12" height="4" fill="#5a4e42" stroke="#181512" stroke-width="1.5"/>
      <rect x="8" y="5" width="3" height="2" fill="#b794f4"/>
      <rect x="13" y="5" width="3" height="2" fill="#b794f4"/>
      <rect x="8" y="8" width="8" height="4" fill="#cfa47a" stroke="#181512" stroke-width="1.5"/>
      <rect x="5" y="12" width="14" height="8" fill="#3d4954" stroke="#181512" stroke-width="1.5"/>
      <rect x="15" y="13" width="3" height="6" fill="#a0988e" stroke="#181512" stroke-width="1"/>
    </svg>`,
  },
  {
    id: "char_boss_01",
    category: "hire",
    name: "Chỉ Huy Thiết Giáp",
    nameEn: "Armored Commander",
    rarity: "mythic",
    slot: "shelter",
    bonusType: "mult",
    bonusVal: 2.2,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <rect x="6" y="3" width="12" height="9" fill="#5c4b3c" stroke="#181512" stroke-width="2"/>
      <rect x="8" y="7" width="8" height="2" fill="#f6ad55"/>
      <rect x="4" y="12" width="16" height="9" fill="#423b34" stroke="#181512" stroke-width="2"/>
      <rect x="8" y="14" width="8" height="5" fill="#8c5830"/>
      <rect x="11" y="15" width="2" height="3" fill="#ffd166"/>
    </svg>`,
  },

  // ---- NHÓM VẬT PHẨM (ITEMS) ----
  {
    id: "item_tire_01",
    category: "item",
    name: "Lốp Xe Gia Cố",
    nameEn: "Reinforced Tire",
    rarity: "common",
    slot: "convoy",
    bonusType: "mult",
    bonusVal: 0.20,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <circle cx="12" cy="12" r="8" fill="#3a3632" stroke="#181512" stroke-width="2"/>
      <circle cx="12" cy="12" r="4" fill="#70665b" stroke="#181512" stroke-width="1.5"/>
      <rect x="11" y="5" width="2" height="2" fill="#181512"/>
      <rect x="11" y="17" width="2" height="2" fill="#181512"/>
      <rect x="5" y="11" width="2" height="2" fill="#181512"/>
      <rect x="17" y="11" width="2" height="2" fill="#181512"/>
    </svg>`,
  },
  {
    id: "item_fuel_01",
    category: "item",
    name: "Can Xăng Gỉ",
    nameEn: "Rusted Jerrycan",
    rarity: "rare",
    slot: "convoy",
    bonusType: "mult",
    bonusVal: 0.45,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <rect x="6" y="6" width="12" height="14" fill="#5e704f" stroke="#181512" stroke-width="2"/>
      <rect x="8" y="3" width="5" height="3" fill="#434f38" stroke="#181512" stroke-width="1.5"/>
      <rect x="9" y="10" width="6" height="6" fill="#455439"/>
      <rect x="13" y="4" width="4" height="2" fill="#8f5d38"/>
    </svg>`,
  },
  {
    id: "item_radio_01",
    category: "item",
    name: "Bộ Đàm Quân Sự",
    nameEn: "Military Radio",
    rarity: "epic",
    slot: "shelter",
    bonusType: "mult",
    bonusVal: 1.0,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <rect x="15" y="2" width="2" height="6" fill="#787067" stroke="#181512" stroke-width="1"/>
      <rect x="6" y="7" width="12" height="14" fill="#4f544a" stroke="#181512" stroke-width="2"/>
      <rect x="8" y="9" width="8" height="4" fill="#80ed99" stroke="#181512" stroke-width="1"/>
      <rect x="8" y="15" width="3" height="3" fill="#2c2925"/>
      <rect x="13" y="15" width="3" height="3" fill="#d97736"/>
    </svg>`,
  },
  {
    id: "item_core_01",
    category: "item",
    name: "Lõi Năng Lượng Cũ",
    nameEn: "Relic Power Core",
    rarity: "mythic",
    slot: "shelter",
    bonusType: "mult",
    bonusVal: 2.0,
    avatar: "",
    svg: `<svg viewBox="0 0 24 24" width="36" height="36" shape-rendering="crispEdges">
      <rect x="6" y="4" width="12" height="16" fill="#4d463e" stroke="#181512" stroke-width="2"/>
      <rect x="8" y="7" width="8" height="10" fill="#232c33" stroke="#181512" stroke-width="1.5"/>
      <rect x="10" y="9" width="4" height="6" fill="#4cc9f0"/>
      <rect x="11" y="10" width="2" height="4" fill="#fff3bf"/>
      <rect x="5" y="6" width="2" height="3" fill="#f6ad55"/>
      <rect x="17" y="15" width="2" height="3" fill="#f6ad55"/>
    </svg>`,
  },
];

export function rollFromGachaPool(category = null) {
  const basePool = category ? GACHA_POOL.filter((i) => i.category === category) : GACHA_POOL;
  if (!basePool.length) return GACHA_POOL[0];

  const r = Math.random();
  let chosenRarity = "common";
  if (r < RARITY_CONFIG.mythic.rate) chosenRarity = "mythic";
  else if (r < RARITY_CONFIG.mythic.rate + RARITY_CONFIG.epic.rate) chosenRarity = "epic";
  else if (r < RARITY_CONFIG.mythic.rate + RARITY_CONFIG.epic.rate + RARITY_CONFIG.rare.rate) chosenRarity = "rare";

  const rarityPool = basePool.filter((i) => i.rarity === chosenRarity);
  if (rarityPool.length) {
    return rarityPool[Math.floor(Math.random() * rarityPool.length)];
  }
  return basePool[Math.floor(Math.random() * basePool.length)];
}
