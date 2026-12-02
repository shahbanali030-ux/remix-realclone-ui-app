import { resolveAssetUrl } from '../utils/assetRegistry';

export type MedalRankTier = 'S' | 'A' | 'B' | 'C';
export type MedalTabCategory = 'achievement' | 'event' | 'customize';

export type MedalArtVariant =
  | 'image_webp'
  | 'svg_star_pioneer_c'
  | 'svg_emerald_lv10_b'
  | 'svg_emerald_lv60_b'
  | 'svg_royal_bond_b'
  | 'svg_amethyst_charm_b'
  | 'svg_family_trophy_b'
  | 'svg_noble_crown_a'
  | 'svg_sapphire_sovereign_s'
  | 'svg_solar_overlord_s'
  | 'svg_gift_weekly_top10_b'
  | 'svg_crimson_vanguard_c'
  | 'svg_abyssal_helm_a'
  | 'svg_rose_sovereign_c';

export interface MedalKitItemDef {
  id: string;
  name: string;
  category: MedalTabCategory;
  rank: MedalRankTier;
  artVariant: MedalArtVariant;
  imageUrl?: string;
  requirementLabel: string;
  isCustomAdmin?: boolean;
  createdAt?: number;
}

export interface ResolvedMedalItem extends MedalKitItemDef {
  isUnlocked: boolean;
  isGrantedByAdmin: boolean;
  isEquipped: boolean;
  progressCurrent: number;
  progressTarget: number;
  progressText: string;
}

export interface UserMedalEvalStats {
  uid: string;
  userLevel: number;
  expPoints: number;
  vipLevel: number;
  charmScore: number;
  fansCount: number;
  hasFamily: boolean;
  hasCpPartner: boolean;
  checkInStreak: number;
  isGiftWeeklyTop10?: boolean;
  isRoomWeeklyTop10?: boolean;
}

export interface ResolvedMedalKitState {
  uid: string;
  allMedals: ResolvedMedalItem[];
  achievementMedals: ResolvedMedalItem[];
  eventMedals: ResolvedMedalItem[];
  customizeMedals: ResolvedMedalItem[];
  unlockedMedals: ResolvedMedalItem[];
  showcaseSlots: (ResolvedMedalItem | null)[]; // Strictly 10 slots (2 rows x 5 cols)
  showcaseMedals: ResolvedMedalItem[];
  rankCounts: Record<MedalRankTier, number>; // Real unlocked counts per S / A / B / C
}

interface StoredUserMedalKitRecord {
  grantedMedalIds: string[];
  equippedSlotIds: string[];
  unequippedManualIds: string[];
  updatedAt: number;
}

const USER_MEDAL_STORAGE_PREFIX = 'waki_real_medal_kit_v1_';
const ADMIN_CUSTOM_MEDALS_KEY = 'waki_admin_custom_medals_v1';
const RANKING_STORAGE_KEY = 'yami_star_real_ranking_v3';
export const MAX_SHOWCASE_MEDAL_SLOTS = 10;

/**
 * Exact 6 `Achievement medal` items from the reference video in 1:1 order:
 * 1. King of Games (B)   | 2. King of Wealth (C)
 * 3. King of Level (B)   | 4. King of Charm (B)
 * 5. King of Invitation (B) | 6. King of Activeness (S)
 */
export const BUILTIN_ACHIEVEMENT_MEDALS: MedalKitItemDef[] = [
  {
    id: 'ach_01',
    name: 'King of Games',
    category: 'achievement',
    rank: 'B',
    artVariant: 'image_webp',
    imageUrl: '/assets/medals/ach_01.webp',
    requirementLabel: 'Reach LV.5 or earn 250,000 Game EXP',
  },
  {
    id: 'ach_02',
    name: 'King of Wealth',
    category: 'achievement',
    rank: 'C',
    artVariant: 'image_webp',
    imageUrl: '/assets/medals/ach_02.webp',
    requirementLabel: 'Unlock VIP 1 or reach 150,000 Wealth EXP',
  },
  {
    id: 'ach_03',
    name: 'King of Level',
    category: 'achievement',
    rank: 'B',
    artVariant: 'image_webp',
    imageUrl: '/assets/medals/ach_03.webp',
    requirementLabel: 'Reach User Level LV.60',
  },
  {
    id: 'ach_04',
    name: 'King of Charm',
    category: 'achievement',
    rank: 'B',
    artVariant: 'image_webp',
    imageUrl: '/assets/medals/ach_04.webp',
    requirementLabel: 'Reach 50,000 Real Charm Score',
  },
  {
    id: 'ach_05',
    name: 'King of Invitation',
    category: 'achievement',
    rank: 'B',
    artVariant: 'image_webp',
    imageUrl: '/assets/medals/ach_05.webp',
    requirementLabel: 'Invite 10 Real Fans or form a CP Bond',
  },
  {
    id: 'ach_06',
    name: 'King of Activeness',
    category: 'achievement',
    rank: 'S',
    artVariant: 'image_webp',
    imageUrl: '/assets/medals/ach_06.webp',
    requirementLabel: 'Complete 7-Day Check-In Streak or VIP 3',
  },
];

/**
 * Complete 1:1 `Event medal` catalog from the reference video in exact top-to-bottom scroll order
 * (`Lost Civilization-Europe` -> ... -> `कमल पदक`).
 * Tuple format: `[assetCode, exactTitle, rankTier]`
 */
const RAW_EVENT_MEDAL_TUPLES: readonly [string, string, MedalRankTier][] = [
  ['001', 'Lost Civilization-Europe', 'A'],
  ['002', '2026-INDONESA I', 'A'],
  ['003', 'Brave Master', 'A'],
  ['004', 'CrownHeartVow-III', 'A'],
  ['005', 'Wealth star Lv.2', 'B'],
  ['006', 'Rocket Lv.3', 'A'],
  ['007', 'TOP3 CP Medal', 'B'],
  ['008', '২০২৬ স্বাধীনতা দিবস পদক', 'C'],
  ['009', '95th Saudi National Day', 'B'],
  ['010', 'Senior Sponsor Medal', 'C'],
  ['011', 'Eid al Adha-TOP2', 'A'],
  ['012', 'Independence Day 2025-medali', 'A'],
  ['013', 'Mech Flames', 'A'],
  ['014', 'Green Car', 'C'],
  ['015', '2026-Egypt III', 'A'],
  ['016', '2026-Egypt II', 'A'],
  ['017', 'Philanthropist (blue)', 'B'],
  ['018', 'Annual Allies(I)', 'A'],
  ['019', 'Charm Daily TOP3', 'B'],
  ['020', 'Weekly Star TOP3', 'A'],
  ['021', 'Sky Overlord-III', 'S'],
  ['022', 'Lost Civilization TOP1-Europe', 'A'],
  ['023', 'Star Chart-Purple', 'C'],
  ['024', 'Ramadan mubarak-Green', 'A'],
  ['025', 'Charity family-Green', 'A'],
  ['026', 'Rapid Abyss', 'A'],
  ['027', 'Emerald Wings', 'B'],
  ['028', 'Wealth star SS', 'S'],
  ['029', 'Gift Weekly TOP10', 'B'],
  ['030', 'Ruby Monarch Crest', 'A'],
  ['031', 'Super Sponsor Medal', 'B'],
  ['032', 'Jungle Overlord - Gold', 'S'],
  ['033', 'Top1-2025 Global Family', 'S'],
  ['034', 'TOP1 CP Medal', 'S'],
  ['035', 'Oil King (Bronze)', 'A'],
  ['036', 'Gift Star TOP1', 'S'],
  ['037', 'Mech Flames TOP3', 'A'],
  ['038', 'Ramadan mubarak-Blue', 'A'],
  ['039', 'Family Alliance TOP1', 'A'],
  ['040', 'Saudi Arabia National Day 2025', 'A'],
  ['041', 'Gift Rankings Weekly TOP10', 'C'],
  ['042', 'Happy New Year 2026', 'S'],
  ['043', 'Little Eagle', 'C'],
  ['044', '2025-Top3 Region Family', 'B'],
  ['045', 'Monthly Top3 Medal', 'C'],
  ['046', 'Room Monthly TOP1', 'S'],
  ['047', 'Family Hero II', 'A'],
  ['048', 'Charm Weekly TOP3', 'A'],
  ['049', 'SS Leader Medal', 'A'],
  ['050', 'Charm Monthly TOP10', 'A'],
  ['051', 'Football Festival IV', 'A'],
  ['052', 'Leaning Tower of Pisa', 'A'],
  ['053', 'Gamer Monthly TOP1', 'S'],
  ['054', 'Night Wolf', 'B'],
  ['055', 'Lost Civilization TOP2', 'A'],
  ['056', 'TOP1 CP Medal', 'S'],
  ['057', 'Annual Allies', 'A'],
  ['058', 'Sapphire Wings', 'A'],
  ['059', 'Pact of Guardians', 'C'],
  ['060', 'Gift Weekly TOP6', 'A'],
  ['061', 'Senior Brave', 'B'],
  ['062', 'Honor Astronaut', 'A'],
  ['063', 'Monthly Top1 Medal', 'C'],
  ['064', 'TOP2 Warrior', 'A'],
  ['065', 'Charity sponsor-Red', 'A'],
  ['066', 'Stonehenge', 'C'],
  ['067', 'Weekly Star TOP2', 'S'],
  ['068', 'Petra', 'B'],
  ['069', 'Rocket Lv.2', 'A'],
  ['070', 'Brave wariorIII', 'B'],
  ['071', 'Daily Rankings Reward TOP', 'A'],
  ['072', "2025 Annual Recharge Honor- King's Medal", 'S'],
  ['073', 'Room Weekly TOP3', 'A'],
  ['074', 'Sovereign Fortune Crown', 'S'],
  ['075', 'Star World', 'C'],
  ['076', 'Green Star Glory', 'B'],
  ['077', 'Football Family(copper)', 'A'],
  ['078', 'Wealth star S', 'S'],
  ['079', 'TOP 2 CP in PetRescue', 'B'],
  ['080', 'Top1 Captain', 'S'],
  ['081', 'Wealth star Lv.6', 'A'],
  ['082', 'Star Leader Medal', 'B'],
  ['083', 'Eid mubarak(red)', 'B'],
  ['084', 'Truelove Medal', 'C'],
  ['086', 'المملكة العربية السعودية', 'A'],
  ['087', 'Charm Weekly TOP10', 'B'],
  ['088', 'CrownHeartVow', 'A'],
  ['089', 'Family Castle-Gold', 'A'],
  ['090', 'Monthly Top Medal', 'C'],
  ['091', '2024 Annual CP TOP1', 'A'],
  ['092', 'Angkor Wat', 'A'],
  ['093', 'Charm Daily TOP6', 'C'],
  ['094', 'Unicorn', 'B'],
  ['095', 'Top2 Grower', 'A'],
  ['096', 'Sky Overlord-I', 'B'],
  ['097', 'Philanthropist (green)', 'B'],
  ['098', 'Gift Monthly TOP3', 'A'],
  ['099', 'Gift Daily TOP1', 'A'],
  ['100', 'Huy chương-Hùng Vương', 'A'],
  ['101', 'Top3-2025 Global Family', 'A'],
  ['102', 'TOP1 Annual CP-2025', 'S'],
  ['103', 'Charm Monthly TOP20', 'B'],
  ['104', 'SSS Leader Medal', 'S'],
  ['105', "2025 Gift Recipient Honor - King's Medal", 'S'],
  ['106', 'Family Castle-Purple', 'A'],
  ['107', 'TOP2 Horse Racing', 'A'],
  ['108', 'Century Wedding-III', 'A'],
  ['109', 'Flame Lion City', 'A'],
  ['110', 'Room Weekly TOP6', 'A'],
  ['111', 'Gamer Monthly TOP6', 'A'],
  ['112', 'jewelry collector-TOP2', 'B'],
  ['113', 'Lost Civilization TOP3-Europe', 'A'],
  ['114', 'TOP2 CP Medal', 'A'],
  ['115', 'Charm Weekly TOP6', 'A'],
  ['116', 'Amethyst Wings', 'C'],
  ['117', 'Lost Civilization TOP3', 'A'],
  ['118', 'Brave wariorIIII', 'B'],
  ['119', 'Wealth star Lv.3', 'B'],
  ['120', 'TOP2 CP Medal', 'A'],
  ['121', '2025-Bingkai potret peringatan', 'B'],
  ['122', 'Jungle Overlord - Silver', 'A'],
  ['123', 'Star Chart-Bronze', 'C'],
  ['124', 'Eid al Adha-TOP3', 'A'],
  ['125', 'Auction King(V)', 'A'],
  ['126', 'Gamer Monthly TOP3', 'A'],
  ['127', 'Sky Eagle Alliance', 'S'],
  ['128', 'Super Leader Medal', 'B'],
  ['130', 'Lost Civilization TOP2-Europe', 'A'],
  ['131', 'Sky Overlord-II', 'A'],
  ['132', '2026-INDONESA III', 'A'],
  ['133', 'jewelry collector-TOP1', 'B'],
  ['134', 'Top2-2025 Global Family', 'A'],
  ['135', '2025 Annual Recharge Honor - Imperial Medal', 'S'],
  ['136', 'Family Alliance TOP2', 'A'],
  ['137', 'Medal C', 'C'],
  ['138', 'Family Monthly TOP3', 'A'],
  ['139', 'Wealth star Lv.5', 'B'],
  ['140', 'Rocket Lv.5', 'S'],
  ['141', 'Gift Star TOP3', 'B'],
  ['142', 'Top1 Grower', 'A'],
  ['143', 'Notre Dame Cathedral', 'B'],
  ['144', 'Golden Football', 'B'],
  ['145', 'Crocodile', 'B'],
  ['146', 'TOP1 Horse Racing', 'A'],
  ['147', 'Eid al Adha', 'B'],
  ['148', 'TOP 1 CP in PetRescue', 'A'],
  ['149', 'Great Wall', 'B'],
  ['150', 'Eid al-Adha(Blue)', 'B'],
  ['151', 'Charm Monthly TOP3', 'A'],
  ['152', 'Shadow Marsh', 'C'],
  ['153', 'Ramadan mubarak-Red', 'S'],
  ['154', 'Family Hero I', 'A'],
  ['155', 'Auction King(III)', 'A'],
  ['156', 'Lost Civilization', 'B'],
  ['157', 'Star Sponsor Medal', 'B'],
  ['158', 'Romantic Fireworks-II', 'A'],
  ['159', 'Weekly Recharge C', 'C'],
  ['160', 'Captain', 'B'],
  ['161', 'Roman Colosseum', 'B'],
  ['162', 'TOP2 Annual CP-2025', 'S'],
  ['163', 'Royal Kick', 'B'],
  ['164', 'Gift Daily TOP3', 'B'],
  ['165', 'TOP1 fighter', 'A'],
  ['166', 'Family Hero III', 'A'],
  ['167', 'Jungle Overlord - Bronze', 'A'],
  ['168', 'Football Festival', 'A'],
  ['169', 'PetRescue', 'C'],
  ['170', 'Purple Star Crown', 'B'],
  ['171', 'Lv.4 Guardian', 'C'],
  ['172', 'Game Rankings Weekly TOP1', 'A'],
  ['173', '2025 Global Family', 'B'],
  ['174', 'Việt Nam(silver)', 'A'],
  ['175', 'TOP3 Warrior', 'A'],
  ['176', '2025 Global Family II', 'B'],
  ['177', 'Monthly Top2 Medal', 'C'],
  ['178', 'CrystalHeartBond', 'C'],
  ['179', 'Family Castle-Green', 'A'],
  ['180', 'Flame Unicorn', 'B'],
  ['181', 'CrownHeartVow-I', 'A'],
  ['182', 'TOP1 Annual Allies', 'S'],
  ['183', 'Lion', 'B'],
  ['184', 'Ramadan 2026', 'B'],
  ['185', 'Weekly Recharge B', 'C'],
  ['186', 'TOP4~6 CP Medal', 'C'],
  ['187', 'Year Honor - King-level Medal', 'S'],
  ['188', 'Battle for the Mine-TOP3', 'A'],
  ['189', 'Persepolis', 'A'],
  ['190', 'Top3 Grower', 'A'],
  ['191', 'Eid mubarak(purple)', 'B'],
  ['192', 'Gift Monthly TOP10', 'A'],
  ['193', 'Battle for the Mine-TOP1', 'S'],
  ['194', 'TOP 3 CP in PetRescue', 'B'],
  ['195', 'Gamer Monthly TOP10', 'B'],
  ['196', 'Senior Leader Medal', 'C'],
  ['197', 'Excellent Shareholders', 'B'],
  ['198', '2024 Annual CP TOP2', 'A'],
  ['199', 'Family Alliance TOP3', 'A'],
  ['200', 'Việt Nam(gold)', 'A'],
  ['201', 'Gold Sneakers', 'B'],
  ['202', 'Wealth star Lv.1', 'C'],
  ['203', 'Room Weekly TOP10', 'B'],
  ['204', 'Top2 Captain', 'A'],
  ['205', 'Truelove Medal', 'C'],
  ['206', 'Football Family(Iron)', 'A'],
  ['207', 'Gift Star', 'C'],
  ['208', 'Room Rankings Daily TOP1', 'C'],
  ['209', 'Lv.5 Guardian', 'B'],
  ['210', 'Auction King(IV)', 'A'],
  ['211', 'Battle for the Mine-TOP2', 'S'],
  ['212', 'Fire lion', 'B'],
  ['213', 'Lunar Glow', 'B'],
  ['214', 'Sand Fox Fortress', 'A'],
  ['215', 'Cyber Diamond', 'B'],
  ['216', '2025 Gift Recipient Honor - Imperial Medal', 'S'],
  ['217', 'TOP3 CP Medal', 'B'],
  ['218', 'Family Castle-Blue', 'A'],
  ['219', 'Top3 Captain', 'A'],
  ['220', 'Gold Car', 'B'],
  ['221', 'المملكة العربية السعودية', 'A'],
  ['222', 'Amethyst Regal Crest', 'B'],
  ['223', 'TOP3 Horse Racing', 'A'],
  ['224', 'Happy ramadan', 'C'],
  ['225', 'Eid al-Adha- Medal', 'B'],
  ['226', 'Vietnam Independence Day', 'C'],
  ['227', 'Century Wedding-IV', 'A'],
  ['228', 'Intermediate Brave', 'C'],
  ['229', 'Century Wedding-I', 'A'],
  ['230', 'jewelry collector-TOP3', 'B'],
  ['231', 'Top1 Astronaut', 'A'],
  ['232', 'Excellent Star', 'B'],
  ['233', 'Charity family-Purple', 'A'],
  ['234', 'Room Daily TOP1', 'S'],
  ['235', 'TOP3 fighter', 'A'],
  ['236', 'Jungle Overlord - Iron', 'A'],
  ['237', 'Brave warrior', 'B'],
  ['238', 'Football Festival III', 'A'],
  ['239', 'TOP1 Warrior', 'A'],
  ['240', 'Football Family Medal', 'B'],
  ['241', 'Ruby Wings', 'S'],
  ['242', '2025 CP Honor - King-level Medal', 'S'],
  ['243', 'Oil King (Silver)', 'A'],
  ['244', 'Green Mist Shield', 'C'],
  ['245', 'Family Monthly TOP20', 'B'],
  ['246', '2025-Top2 Region Family', 'A'],
  ['247', '2024 Annual CP', 'A'],
  ['248', '2026-Egypt I', 'A'],
  ['249', 'Weekly Recharge A', 'C'],
  ['250', 'Oil King (Gold)', 'A'],
  ['251', 'Junior Brave', 'C'],
  ['252', 'Horse racing warrior-Sapphire', 'B'],
  ['253', 'Cup Victory', 'C'],
  ['254', 'Honor Grower', 'A'],
  ['255', 'Honor fighter', 'A'],
  ['256', 'Mech Flames TOP2', 'A'],
  ['257', 'Việt Nam(copper)', 'A'],
  ['258', 'SSS Sponsor Medal', 'S'],
  ['259', 'Horse racing warrior-Silver', 'C'],
  ['260', 'Copper Car', 'C'],
  ['261', 'Room Weekly TOP1', 'S'],
  ['262', '2025 CP Honor - Imperial Medal', 'S'],
  ['263', 'Room Rankings Daily TOP6', 'C'],
  ['264', 'Eid mubarak-2026', 'B'],
  ['265', 'Star Chart-Gold', 'B'],
  ['266', 'Eid al Adha-TOP1', 'S'],
  ['267', 'Temple of Artemis', 'A'],
  ['268', 'Auction King(I)', 'A'],
  ['269', 'Rocket Lv.1', 'B'],
  ['270', 'Taj Mahal', 'B'],
  ['271', 'Top3 Astronaut', 'A'],
  ['272', 'TOP3 Annual Allies', 'A'],
  ['273', 'Annual CP-2025(II)', 'A'],
  ['274', 'Gift Weekly TOP3', 'A'],
  ['275', 'Lost Civilization TOP1', 'S'],
  ['276', 'Divine Dragon', 'A'],
  ['277', 'Borobudur', 'A'],
  ['278', 'Football Festival II', 'A'],
  ['279', 'Room Rankings Daily TOP3', 'C'],
  ['280', 'Blue Car', 'C'],
  ['281', 'Auction King(II)', 'A'],
  ['282', 'Charity sponsor-Gold', 'A'],
  ['283', 'TOP4~6 CP Medal', 'C'],
  ['284', 'CrownHeartVow-II', 'A'],
  ['285', 'Watch', 'B'],
  ['286', 'Charity family-Blue', 'A'],
  ['287', 'Mech Flames TOP1', 'A'],
  ['288', 'TOP3 Annual CP-2025', 'S'],
  ['289', '2024 Annual CP TOP3', 'A'],
  ['290', 'Football Family(gold)', 'A'],
  ['291', 'Gift Monthly TOP20', 'B'],
  ['292', 'Romantic Fireworks-I', 'B'],
  ['293', 'Family Hero IV', 'A'],
  ['294', 'Gift Daily TOP6', 'C'],
  ['295', 'Medal B', 'B'],
  ['296', 'Family Monthly TOP10', 'A'],
  ['297', 'Eagle', 'B'],
  ['298', 'TOP2 fighter', 'A'],
  ['299', 'Top2 Astronaut', 'A'],
  ['300', 'Eid mubarak(green)', 'B'],
  ['301', 'Weekly Star TOP1', 'S'],
  ['302', 'Room Daily TOP3', 'A'],
  ['303', 'Battle for the Mine', 'B'],
  ['304', '2025-Top1 Region Family', 'S'],
  ['305', 'Charm Daily TOP1', 'A'],
  ['306', 'Gift Rankings Monthly TOP120', 'C'],
  ['307', 'Eid al-Adha(Green)', 'B'],
  ['308', 'TOP2 Annual Allies', 'S'],
  ['309', 'Cosmic Aura', 'B'],
  ['310', 'Charm Weekly TOP1', 'S'],
  ['311', 'Honor - Emperor-level Medal', 'S'],
  ['312', 'Ramadan mubarak-Purple', 'A'],
  ['313', 'Purple gorgeous', 'B'],
  ['314', 'Gift Weekly TOP1', 'S'],
  ['315', 'Jewelry Collector TOP3', 'C'],
  ['316', 'Jewelry Collector TOP1', 'B'],
  ['317', 'Family Hero (Silver)', 'C'],
  ['318', 'Family Hero (Bronze)', 'C'],
  ['319', 'Family Hero (Gold)', 'C'],
  ['320', 'Monthly Top2 Sponsor', 'S'],
  ['321', 'Monthly Top3 Sponsor', 'S'],
  ['322', 'Wealth star SSS', 'S'],
  ['323', 'Monthly Top Sponsor', 'A'],
  ['324', 'Monthly Top1 Sponsor', 'S'],
  ['325', 'Space Travel Lv.3', 'C'],
  ['326', 'Space Travel Lv.4', 'S'],
  ['327', 'Space Travel Lv.1', 'C'],
  ['328', 'Space Travel Lv.2', 'C'],
  ['329', 'God of War TOP3', 'C'],
  ['330', 'God of War TOP2', 'B'],
  ['331', 'God of War TOP1', 'B'],
  ['332', 'Eternal Love-Purple', 'A'],
  ['333', 'Eternal Love-Red', 'A'],
  ['334', 'Eternal Love-Silver Purple', 'A'],
  ['335', 'Eternal Love-Blue', 'A'],
  ['336', 'Super BD Leader Medal', 'S'],
  ['337', 'BD Manager Medal', 'A'],
  ['338', 'Gift Rankings Monthly TOP1', 'S'],
  ['339', 'Gift Rankings Monthly TOP3', 'A'],
  ['340', 'Gift Rankings Monthly TOP10', 'B'],
  ['341', 'Gold Shining Star', 'A'],
  ['342', 'Rocket Lv.5', 'A'],
  ['343', 'Rocket Lv.4', 'B'],
  ['344', 'Rocket Lv.3', 'B'],
  ['345', 'Weekly Recharge Medal-C', 'C'],
  ['346', '2024 Global Family TOP1', 'S'],
  ['347', '2024 Regional Family TOP1', 'B'],
  ['350', 'Weekly Recharge Medal-A', 'A'],
  ['351', '2024 Regional Family TOP3', 'B'],
  ['352', '2024 Global Family TOP3', 'B'],
  ['353', 'Weekly Recharge Medal-S', 'S'],
  ['354', 'Flame Pact', 'S'],
  ['355', 'Best Friend TOP10', 'B'],
  ['356', 'شرف الميدلية السعودية', 'B'],
  ['357', 'Best Friend TOP1', 'S'],
  ['358', 'Best Friend TOP6', 'A'],
  ['359', '23 Nisan Madalyası', 'B'],
  ['360', 'Best Friend TOP3', 'A'],
  ['361', 'Yami Family Anniversary Medal', 'B'],
  ['362', 'Room Rankings Weekly TOP1', 'A'],
  ['363', 'Room Rankings Weekly TOP3', 'B'],
  ['364', 'Room Rankings Weekly TOP6', 'C'],
  ['366', 'Blue Shining Star', 'A'],
  ['367', 'Purple Shining Star', 'B'],
  ['368', 'Room Rankings Monthly TOP1', 'A'],
  ['369', 'Room Rankings Monthly TOP3', 'B'],
  ['370', 'Room Rankings Monthly TOP10', 'C'],
  ['371', 'Room Rankings Monthly TOP20', 'C'],
  ['372', 'Love Period', 'B'],
  ['374', 'Heartbeat', 'C'],
  ['375', 'Gift Rankings Weekly TOP1', 'A'],
  ['376', 'Certified Admin', 'B'],
  ['377', 'Certified Volunteer', 'B'],
  ['378', 'Certified Coinseller', 'B'],
  ['379', 'Family Leader', 'C'],
  ['380', 'Senior Family Leader', 'C'],
  ['381', 'Star Family Leader', 'C'],
  ['382', 'SSuper Famliy Leader', 'B'],
  ['383', 'SSSuper Famliy Leader', 'A'],
  ['384', 'SSSSuper Famliy Leader', 'A'],
  ['385', 'SSSSSSuper Famliy Leader', 'A'],
  ['386', 'Family Sponsor', 'C'],
  ['387', 'Senior Family Sponsor', 'C'],
  ['423', 'Star Family Sponsor', 'A'],
  ['424', 'Top Family Sponsor', 'B'],
  ['388', 'Super Family Sponsor', 'B'],
  ['389', 'SSuper Family Sponsor', 'B'],
  ['390', 'SSSuper Family Sponsor', 'A'],
  ['391', 'SSSSuper Family Sponsor', 'A'],
  ['392', 'SSSSSuper Family Sponsor', 'A'],
  ['393', 'SSSuper Gamer', 'S'],
  ['394', 'SSuper Gamer', 'A'],
  ['395', 'Super Gamer', 'A'],
  ['396', 'Star Gamer', 'B'],
  ['397', 'Gamer', 'B'],
  ['398', 'Bright Lucky Star-Red', 'S'],
  ['399', 'Bright lucky star-Purple', 'A'],
  ['400', 'Bright Lucky Star-Blue', 'A'],
  ['401', 'Lucky star certification', 'B'],
  ['402', '2024 Regional Sponsor TOP3', 'B'],
  ['403', '2024 Global Sponsor', 'B'],
  ['404', '2024 Regional Sponsor TOP1', 'A'],
  ['405', '2024 Global Sponsor TOP1', 'S'],
  ['406', '2024 Regional Sponsor TOP2', 'B'],
  ['407', '2024 Global Sponsor TOP2', 'A'],
  ['408', '2024 Global Sponsor TOP3', 'B'],
  ['409', '2025-Top1 Global Sponsor', 'S'],
  ['410', '2025-Top2 Global Sponsor', 'S'],
  ['411', '2025-Top3 Global Sponsor', 'S'],
  ['412', '2025-Global Sponsor', 'A'],
  ['413', '2025-Global SponsorII', 'A'],
  ['414', '2025-Top1 Region Sponsor', 'S'],
  ['415', '2025-Top2 Region Sponsor', 'A'],
  ['416', '2025-Top3 Region Sponsor', 'B'],
  ['417', 'Lv.1 Spaceship-medal', 'B'],
  ['418', 'Lv.2 Spaceship-medal', 'B'],
  ['419', 'Lv.3 Spaceship-medal', 'A'],
  ['420', 'Lv.4 Spaceship-medal', 'A'],
  ['421', 'Mecha Medal', 'B'],
  ['422', 'कमल पदक', 'A'],
];

export const BUILTIN_EVENT_MEDALS: MedalKitItemDef[] = RAW_EVENT_MEDAL_TUPLES.map(
  ([code, name, rank]) => ({
    id: `evt_${code}`,
    name,
    category: 'event',
    rank,
    artVariant: 'image_webp',
    imageUrl: `/assets/medals/evt_${code}.webp`,
    requirementLabel:
      code === '029' || code === '041'
        ? 'Rank in Weekly Gift Leaderboard TOP 10'
        : code === '203'
        ? 'Host a Weekly TOP 10 Voice Room'
        : `Official ${name} Event Honor`,
  })
);

function emitMedalKitUpdated(isLocalMutation = false): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('waki-medal-kit-updated'));
    window.dispatchEvent(new CustomEvent('waki-user-profiles-updated'));
    if (isLocalMutation) {
      window.dispatchEvent(new CustomEvent('waki-medal-kit-mutated'));
    }
  }
}

function normalizeUid(uid: string | undefined | null): string {
  const cleaned = String(uid || '').trim();
  return cleaned || 'guest';
}

function loadUserMedalRecord(uid: string): StoredUserMedalKitRecord {
  const safeUid = normalizeUid(uid);
  if (safeUid === 'guest' || safeUid === '00000000') {
    return {
      grantedMedalIds: [],
      equippedSlotIds: [],
      unequippedManualIds: [],
      updatedAt: 0,
    };
  }
  try {
    const raw = localStorage.getItem(`${USER_MEDAL_STORAGE_PREFIX}${safeUid}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredUserMedalKitRecord>;
      return {
        grantedMedalIds: Array.isArray(parsed.grantedMedalIds)
          ? parsed.grantedMedalIds.filter((x): x is string => typeof x === 'string')
          : [],
        equippedSlotIds: Array.isArray(parsed.equippedSlotIds)
          ? parsed.equippedSlotIds.filter((x): x is string => typeof x === 'string')
          : [],
        unequippedManualIds: Array.isArray(parsed.unequippedManualIds)
          ? parsed.unequippedManualIds.filter((x): x is string => typeof x === 'string')
          : [],
        updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    grantedMedalIds: [],
    equippedSlotIds: [],
    unequippedManualIds: [],
    updatedAt: 0,
  };
}

function saveUserMedalRecord(uid: string, record: StoredUserMedalKitRecord): void {
  const safeUid = normalizeUid(uid);
  if (safeUid === 'guest' || safeUid === '00000000') return;
  try {
    localStorage.setItem(
      `${USER_MEDAL_STORAGE_PREFIX}${safeUid}`,
      JSON.stringify({
        ...record,
        equippedSlotIds: record.equippedSlotIds.slice(0, MAX_SHOWCASE_MEDAL_SLOTS),
        updatedAt: Date.now(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function getLocalUserMedalSyncPayload(uid: string): {
  grantedMedalIds: string[];
  equippedMedalIds: string[];
  unequippedManualMedalIds: string[];
} {
  const rec = loadUserMedalRecord(uid);
  const sanitizeIdList = (arr: string[], maxLen: number) =>
    Array.from(
      new Set(
        arr
          .map((x) => String(x || '').trim())
          .filter((x) => x.length >= 1 && x.length <= 64)
      )
    ).slice(0, maxLen);

  return {
    grantedMedalIds: sanitizeIdList(rec.grantedMedalIds, 250),
    equippedMedalIds: sanitizeIdList(rec.equippedSlotIds, MAX_SHOWCASE_MEDAL_SLOTS),
    unequippedManualMedalIds: sanitizeIdList(rec.unequippedManualIds, 250),
  };
}

export function ingestCloudUserMedals(
  uid: string,
  cloud: {
    grantedMedalIds?: string[];
    equippedMedalIds?: string[];
    unequippedManualMedalIds?: string[];
  }
): void {
  const safeUid = normalizeUid(uid);
  if (!safeUid || safeUid === 'guest' || safeUid === '00000000') return;
  const hasCloudArrays =
    Array.isArray(cloud.grantedMedalIds) ||
    Array.isArray(cloud.equippedMedalIds) ||
    Array.isArray(cloud.unequippedManualMedalIds);
  if (!hasCloudArrays) return;

  const localRec = loadUserMedalRecord(safeUid);
  const mergedGranted = Array.from(
    new Set([
      ...(Array.isArray(cloud.grantedMedalIds) ? cloud.grantedMedalIds : []),
      ...localRec.grantedMedalIds,
    ])
  )
    .map((x) => String(x || '').trim())
    .filter((x) => x.length >= 1 && x.length <= 64)
    .slice(0, 250);

  const nextEquipped = (
    Array.isArray(cloud.equippedMedalIds) && cloud.equippedMedalIds.length > 0
      ? cloud.equippedMedalIds
      : localRec.equippedSlotIds
  )
    .map((x) => String(x || '').trim())
    .filter((x) => x.length >= 1 && x.length <= 64)
    .slice(0, MAX_SHOWCASE_MEDAL_SLOTS);

  const nextManual = (
    Array.isArray(cloud.unequippedManualMedalIds)
      ? cloud.unequippedManualMedalIds
      : localRec.unequippedManualIds
  )
    .map((x) => String(x || '').trim())
    .filter((x) => x.length >= 1 && x.length <= 64)
    .slice(0, 250);

  const sameArr = (a: string[], b: string[]) =>
    a.length === b.length && a.every((v, i) => v === b[i]);

  if (
    sameArr(localRec.grantedMedalIds, mergedGranted) &&
    sameArr(localRec.equippedSlotIds, nextEquipped) &&
    sameArr(localRec.unequippedManualIds, nextManual)
  ) {
    return;
  }

  saveUserMedalRecord(safeUid, {
    grantedMedalIds: mergedGranted,
    equippedSlotIds: nextEquipped,
    unequippedManualIds: nextManual,
    updatedAt: Date.now(),
  });
  emitMedalKitUpdated(false);
}

export function loadCustomMedalDefinitions(): MedalKitItemDef[] {
  try {
    const raw = localStorage.getItem(ADMIN_CUSTOM_MEDALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is MedalKitItemDef =>
            Boolean(item && typeof item.id === 'string' && typeof item.name === 'string')
        );
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

function saveCustomMedalDefinitions(defs: MedalKitItemDef[]): void {
  try {
    localStorage.setItem(ADMIN_CUSTOM_MEDALS_KEY, JSON.stringify(defs));
  } catch {
    // ignore storage errors
  }
}

export function checkRealWeeklyTop10Flags(uid: string): {
  isGiftWeeklyTop10: boolean;
  isRoomWeeklyTop10: boolean;
} {
  const safeUid = normalizeUid(uid);
  if (!safeUid || safeUid === 'guest' || safeUid === '00000000') {
    return { isGiftWeeklyTop10: false, isRoomWeeklyTop10: false };
  }
  try {
    const raw = localStorage.getItem(RANKING_STORAGE_KEY);
    if (!raw) {
      return { isGiftWeeklyTop10: false, isRoomWeeklyTop10: false };
    }
    const parsed = JSON.parse(raw) as {
      userGiftMap?: Record<string, { uid?: string; weekly?: number }>;
      roomScores?: Record<
        string,
        { roomId?: string; hostUid?: string; weekly?: number }
      >;
    };

    let isGiftWeeklyTop10 = false;
    if (parsed.userGiftMap && typeof parsed.userGiftMap === 'object') {
      const giftRanked = Object.values(parsed.userGiftMap)
        .filter((u) => u && typeof u.weekly === 'number' && u.weekly > 0)
        .sort((a, b) => (b.weekly || 0) - (a.weekly || 0))
        .slice(0, 10);
      isGiftWeeklyTop10 = giftRanked.some((u) => u.uid === safeUid);
    }

    let isRoomWeeklyTop10 = false;
    const expectedRoomId = `room-user-${safeUid.replace(/[^0-9A-Za-z]/g, '')}`;
    if (parsed.roomScores && typeof parsed.roomScores === 'object') {
      const roomRanked = Object.values(parsed.roomScores)
        .filter((r) => r && typeof r.weekly === 'number' && r.weekly > 0)
        .sort((a, b) => (b.weekly || 0) - (a.weekly || 0))
        .slice(0, 10);
      isRoomWeeklyTop10 = roomRanked.some(
        (r) => r.hostUid === safeUid || r.roomId === expectedRoomId
      );
    }

    return { isGiftWeeklyTop10, isRoomWeeklyTop10 };
  } catch {
    return { isGiftWeeklyTop10: false, isRoomWeeklyTop10: false };
  }
}

export function readRealUserCheckInStreak(uid: string): number {
  const safeUid = normalizeUid(uid);
  if (!safeUid || safeUid === 'guest' || safeUid === '00000000') return 0;
  try {
    const raw = localStorage.getItem(`waki_checkin_streak_${safeUid}`);
    if (raw !== null) {
      const n = parseInt(raw, 10);
      if (Number.isFinite(n) && n >= 0) return n;
    }
  } catch {
    // ignore
  }
  return 0;
}

function evaluateSingleMedalUnlock(
  def: MedalKitItemDef,
  stats: UserMedalEvalStats,
  grantedSet: Set<string>,
  weeklyFlags: { isGiftWeeklyTop10: boolean; isRoomWeeklyTop10: boolean }
): {
  isUnlocked: boolean;
  isGrantedByAdmin: boolean;
  progressCurrent: number;
  progressTarget: number;
  progressText: string;
} {
  const isGrantedByAdmin = grantedSet.has(def.id);

  switch (def.id) {
    case 'ach_01': {
      // King of Games
      const lvl = Math.max(0, stats.userLevel);
      const unlocked = isGrantedByAdmin || lvl >= 5 || stats.expPoints >= 250000;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 5 : Math.min(5, lvl),
        progressTarget: 5,
        progressText: unlocked ? 'Unlocked' : `LV.${lvl} / LV.5`,
      };
    }
    case 'ach_02': {
      // King of Wealth
      const vip = Math.max(0, stats.vipLevel);
      const unlocked = isGrantedByAdmin || vip >= 1 || stats.expPoints >= 150000;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 1 : 0,
        progressTarget: 1,
        progressText: unlocked ? 'Unlocked' : 'VIP 0 / VIP 1',
      };
    }
    case 'ach_03': {
      // King of Level (60)
      const cur = Math.min(60, Math.max(0, stats.userLevel));
      const unlocked = isGrantedByAdmin || stats.userLevel >= 60;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 60 : cur,
        progressTarget: 60,
        progressText: unlocked ? 'Unlocked' : `LV.${stats.userLevel} / LV.60`,
      };
    }
    case 'ach_04': {
      // King of Charm
      const charm = Math.max(0, stats.charmScore);
      const unlocked = isGrantedByAdmin || charm >= 50000;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 50000 : Math.min(50000, charm),
        progressTarget: 50000,
        progressText: unlocked
          ? 'Unlocked'
          : `${charm.toLocaleString()} / 50,000 Charm`,
      };
    }
    case 'ach_05': {
      // King of Invitation
      const fans = Math.max(0, stats.fansCount);
      const unlocked = isGrantedByAdmin || stats.hasCpPartner || fans >= 10;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 10 : Math.min(10, fans),
        progressTarget: 10,
        progressText: unlocked ? 'Unlocked' : `${fans}/10 Fans or CP Bond`,
      };
    }
    case 'ach_06': {
      // King of Activeness
      const streak = Math.max(0, stats.checkInStreak);
      const vip = Math.max(0, stats.vipLevel);
      const unlocked = isGrantedByAdmin || streak >= 7 || vip >= 3;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 7 : Math.min(7, streak),
        progressTarget: 7,
        progressText: unlocked ? 'Unlocked' : `${streak}/7 Check-In Days`,
      };
    }
    case 'evt_029':
    case 'evt_041': {
      const unlocked =
        isGrantedByAdmin ||
        Boolean(stats.isGiftWeeklyTop10) ||
        weeklyFlags.isGiftWeeklyTop10;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 1 : 0,
        progressTarget: 1,
        progressText: unlocked ? 'Weekly Gift TOP 10' : 'Locked • Weekly Gift TOP 10',
      };
    }
    case 'evt_203': {
      const unlocked =
        isGrantedByAdmin ||
        Boolean(stats.isRoomWeeklyTop10) ||
        weeklyFlags.isRoomWeeklyTop10;
      return {
        isUnlocked: unlocked,
        isGrantedByAdmin,
        progressCurrent: unlocked ? 1 : 0,
        progressTarget: 1,
        progressText: unlocked ? 'Weekly Room TOP 10' : 'Locked • Weekly Room TOP 10',
      };
    }
    default: {
      return {
        isUnlocked: isGrantedByAdmin,
        isGrantedByAdmin,
        progressCurrent: isGrantedByAdmin ? 1 : 0,
        progressTarget: 1,
        progressText: isGrantedByAdmin ? 'Official Honor Granted' : def.requirementLabel,
      };
    }
  }
}

export function resolveUserMedalKit(stats: UserMedalEvalStats): ResolvedMedalKitState {
  const safeUid = normalizeUid(stats.uid);
  const record = loadUserMedalRecord(safeUid);
  const customDefs = loadCustomMedalDefinitions();
  const weeklyFlags = checkRealWeeklyTop10Flags(safeUid);
  const grantedSet = new Set(record.grantedMedalIds);
  const manualUnequippedSet = new Set(record.unequippedManualIds);

  const combinedDefs: MedalKitItemDef[] = [
    ...BUILTIN_ACHIEVEMENT_MEDALS,
    ...BUILTIN_EVENT_MEDALS,
    ...customDefs,
  ].map((def) => ({
    ...def,
    imageUrl: def.imageUrl ? resolveAssetUrl(def.imageUrl) : undefined,
  }));

  const prelimItems = combinedDefs.map((def) => {
    const evalRes = evaluateSingleMedalUnlock(def, stats, grantedSet, weeklyFlags);
    return {
      ...def,
      ...evalRes,
      isEquipped: false,
    };
  });

  const unlockedMap = new Map<string, ResolvedMedalItem>();
  for (const item of prelimItems) {
    if (item.isUnlocked) {
      unlockedMap.set(item.id, item);
    }
  }

  // Keep valid equipped IDs that are still unlocked, and auto-fill newly unlocked medals
  // (unless manually removed by the user) up to MAX_SHOWCASE_MEDAL_SLOTS (10).
  const activeEquippedIds: string[] = [];
  for (const eqId of record.equippedSlotIds) {
    if (
      unlockedMap.has(eqId) &&
      !activeEquippedIds.includes(eqId) &&
      activeEquippedIds.length < MAX_SHOWCASE_MEDAL_SLOTS
    ) {
      activeEquippedIds.push(eqId);
    }
  }

  const rankOrderWeight: Record<MedalRankTier, number> = { S: 4, A: 3, B: 2, C: 1 };
  const unlockedSortedByRank = [...unlockedMap.values()].sort(
    (a, b) => rankOrderWeight[b.rank] - rankOrderWeight[a.rank]
  );

  for (const unlockedItem of unlockedSortedByRank) {
    if (activeEquippedIds.length >= MAX_SHOWCASE_MEDAL_SLOTS) break;
    if (
      !activeEquippedIds.includes(unlockedItem.id) &&
      !manualUnequippedSet.has(unlockedItem.id)
    ) {
      activeEquippedIds.push(unlockedItem.id);
    }
  }

  const equippedSet = new Set(activeEquippedIds);
  const allMedals: ResolvedMedalItem[] = prelimItems.map((it) => ({
    ...it,
    isEquipped: equippedSet.has(it.id),
  }));

  const byId = new Map(allMedals.map((m) => [m.id, m]));
  const showcaseMedals: ResolvedMedalItem[] = activeEquippedIds
    .map((id) => byId.get(id))
    .filter((m): m is ResolvedMedalItem => Boolean(m));

  const showcaseSlots: (ResolvedMedalItem | null)[] = Array.from(
    { length: MAX_SHOWCASE_MEDAL_SLOTS },
    (_, idx) => showcaseMedals[idx] || null
  );

  const unlockedMedals = allMedals.filter((m) => m.isUnlocked);
  const rankCounts: Record<MedalRankTier, number> = {
    S: 0,
    A: 0,
    B: 0,
    C: 0,
  };
  for (const m of unlockedMedals) {
    rankCounts[m.rank] += 1;
  }

  return {
    uid: safeUid,
    allMedals,
    achievementMedals: allMedals.filter((m) => m.category === 'achievement'),
    eventMedals: allMedals.filter((m) => m.category === 'event'),
    customizeMedals: allMedals.filter((m) => m.category === 'customize'),
    unlockedMedals,
    showcaseSlots,
    showcaseMedals,
    rankCounts,
  };
}

export function toggleWearMedalInShowcase(
  uid: string,
  medalId: string,
  currentShowcaseIds: string[]
): { ok: boolean; equipped: boolean; message: string } {
  const safeUid = normalizeUid(uid);
  if (!safeUid || safeUid === 'guest' || safeUid === '00000000') {
    return { ok: false, equipped: false, message: 'Please sign in first' };
  }

  const record = loadUserMedalRecord(safeUid);
  const baseEquipped = Array.from(new Set(currentShowcaseIds));
  const isCurrentlyWorn = baseEquipped.includes(medalId);

  if (isCurrentlyWorn) {
    const nextEquipped = baseEquipped.filter((id) => id !== medalId);
    const nextManual = Array.from(new Set([...record.unequippedManualIds, medalId]));
    saveUserMedalRecord(safeUid, {
      ...record,
      equippedSlotIds: nextEquipped,
      unequippedManualIds: nextManual,
    });
    emitMedalKitUpdated(true);
    return { ok: true, equipped: false, message: 'Removed from My medal showcase' };
  }

  if (baseEquipped.length >= MAX_SHOWCASE_MEDAL_SLOTS) {
    return {
      ok: false,
      equipped: false,
      message: 'My medal showcase is full (10/10). Remove one medal first.',
    };
  }

  const nextEquipped = [...baseEquipped, medalId];
  const nextManual = record.unequippedManualIds.filter((id) => id !== medalId);
  saveUserMedalRecord(safeUid, {
    ...record,
    equippedSlotIds: nextEquipped,
    unequippedManualIds: nextManual,
  });
  emitMedalKitUpdated(true);
  return { ok: true, equipped: true, message: 'Equipped in My medal showcase' };
}

export function grantOrRevokeMedalForUser(
  targetUid: string,
  medalId: string,
  grant: boolean
): { ok: boolean; message: string } {
  const safeUid = normalizeUid(targetUid);
  if (!safeUid || safeUid === 'guest' || safeUid === '00000000') {
    return { ok: false, message: 'Enter a valid 8-digit User UID' };
  }
  const record = loadUserMedalRecord(safeUid);
  const grantedSet = new Set(record.grantedMedalIds);

  if (grant) {
    grantedSet.add(medalId);
    const nextManual = record.unequippedManualIds.filter((id) => id !== medalId);
    const nextEquipped = record.equippedSlotIds.includes(medalId)
      ? record.equippedSlotIds
      : record.equippedSlotIds.length < MAX_SHOWCASE_MEDAL_SLOTS
      ? [...record.equippedSlotIds, medalId]
      : record.equippedSlotIds;
    saveUserMedalRecord(safeUid, {
      grantedMedalIds: Array.from(grantedSet),
      equippedSlotIds: nextEquipped,
      unequippedManualIds: nextManual,
      updatedAt: Date.now(),
    });
    emitMedalKitUpdated(true);
    return { ok: true, message: `Permanent medal granted to UID ${safeUid}` };
  } else {
    grantedSet.delete(medalId);
    saveUserMedalRecord(safeUid, {
      grantedMedalIds: Array.from(grantedSet),
      equippedSlotIds: record.equippedSlotIds.filter((id) => id !== medalId),
      unequippedManualIds: record.unequippedManualIds.filter((id) => id !== medalId),
      updatedAt: Date.now(),
    });
    emitMedalKitUpdated(true);
    return { ok: true, message: `Medal revoked from UID ${safeUid}` };
  }
}

export function addCustomMedalDefinition(params: {
  name: string;
  category: MedalTabCategory;
  rank: MedalRankTier;
  imageUrl: string;
  requirementLabel?: string;
  autoGrantUid?: string;
}): MedalKitItemDef {
  const cleanName = params.name.trim().slice(0, 36) || 'Custom Honor';
  const newDef: MedalKitItemDef = {
    id: `custom_medal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    category: params.category,
    rank: params.rank,
    artVariant: 'image_webp',
    imageUrl: params.imageUrl,
    requirementLabel: params.requirementLabel?.trim() || 'Exclusive Custom Medal Honor',
    isCustomAdmin: true,
    createdAt: Date.now(),
  };

  const existing = loadCustomMedalDefinitions();
  saveCustomMedalDefinitions([newDef, ...existing]);

  if (params.autoGrantUid && params.autoGrantUid.trim()) {
    grantOrRevokeMedalForUser(params.autoGrantUid.trim(), newDef.id, true);
  } else {
    emitMedalKitUpdated();
  }
  return newDef;
}

export function deleteCustomMedalDefinition(medalId: string): void {
  const existing = loadCustomMedalDefinitions();
  const filtered = existing.filter((d) => d.id !== medalId);
  saveCustomMedalDefinitions(filtered);
  emitMedalKitUpdated();
}
