import React, { useEffect, useMemo, useState } from "react";

/** ---------- Helpers ---------- */
const STAT_DEFS = [
  { id: "Body", label: "Body" },
  { id: "Mind", label: "Mind" },
  { id: "Spirit", label: "Spirit" },
  { id: "Craft", label: "Craft" },
  { id: "Social", label: "Social" },
];

const EQUIP_SLOTS = [
  { id: "head", label: "Head" },
  { id: "torso", label: "Torso" },
  { id: "feet", label: "Feet" },
  { id: "tool", label: "Tool" },
  { id: "accessory", label: "Accessory" },
];

const getDateKey = () => new Date().toISOString().slice(0, 10);

function xpToLevel(xp) {
  return Math.floor(Math.sqrt(xp / 60)) + 1;
}
function getHpPenalty(hp, maxHp) {
  const ratio = hp / maxHp;
  if (ratio < 0.25) return 0.25;
  if (ratio < 0.5) return 0.1;
  return 0;
}
function randomFromArray(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function pickRandomUnique(arr, count, filterFn = () => true) {
  const pool = arr.filter(filterFn);
  const result = [];
  const used = new Set();
  while (result.length < count && used.size < pool.length) {
    const idx = Math.floor(Math.random() * pool.length);
    if (!used.has(idx)) {
      used.add(idx);
      result.push(pool[idx]);
    }
  }
  return result;
}

/** ---------- Catalogs ---------- */
const ITEM_CATALOG = [
  {
    id: "headphones_focus",
    name: "Noise-Cancelling Headphones",
    slot: "head",
    description: "+10% XP on Mind & Craft quests.",
    xpMultiplier: { Mind: 0.1, Craft: 0.1 },
    cost: 200,
  },
  {
    id: "training_hoodie",
    name: "Training Hoodie",
    slot: "torso",
    description: "+15% XP on Body quests.",
    xpMultiplier: { Body: 0.15 },
    cost: 250,
  },
  {
    id: "running_shoes",
    name: "Running Shoes",
    slot: "feet",
    description: "+20% XP on Body quests tagged as runs.",
    xpMultiplier: { Body: 0.2 },
    cost: 260,
    tag: "run",
  },
  {
    id: "daily_planner",
    name: "Daily Planner",
    slot: "tool",
    description: "+10% XP on Craft (school/YouTube) quests.",
    xpMultiplier: { Craft: 0.1 },
    cost: 220,
  },
  {
    id: "minimalist_watch",
    name: "Minimalist Watch",
    slot: "accessory",
    description: "+5% XP on all quests.",
    globalXpMultiplier: 0.05,
    cost: 320,
  },
];

const POTION_CATALOG = [
  { id: "small_health", name: "Health Potion", description: "Restore 30 HP.", hpRestore: 30, cost: 50 },
  { id: "big_health", name: "Greater Health Potion", description: "Restore 60 HP.", hpRestore: 60, cost: 90 },
  { id: "xp_boost", name: "XP Elixir", description: "+25% XP for your next 5 completed quests.", xpBoostMultiplier: 0.25, durationQuests: 5, cost: 200 },
];

/** ---------- Quest Pools ---------- */
const GUILD_QUEST_POOL = [
  { id: "drink_water", title: "Hydrate Early", description: "Drink at least 1L of water before noon.", difficulty: "easy", source: "guild", statRewards: { Body: 8 }, coinReward: 4 },
  { id: "journal_3_sentences", title: "Micro Journal", description: "Write 3 honest sentences about how you feel.", difficulty: "easy", source: "guild", statRewards: { Spirit: 8 }, coinReward: 4 },
  { id: "send_message", title: "Reach Out", description: "Send a kind message to someone you care about.", difficulty: "easy", source: "guild", statRewards: { Social: 8 }, coinReward: 4 },
  { id: "walk_10min", title: "Short Walk", description: "Go for a 10-minute walk outside.", difficulty: "easy", source: "guild", statRewards: { Body: 8, Spirit: 4 }, coinReward: 4 },
  { id: "deep_work_45", title: "Deep Focus", description: "Do 45 minutes of deep work with no distractions.", difficulty: "medium", source: "guild", statRewards: { Mind: 15, Craft: 10 }, coinReward: 8 },
  { id: "workout_30", title: "Solid Workout", description: "Do at least 30 minutes of real training.", difficulty: "medium", source: "guild", statRewards: { Body: 18 }, coinReward: 10 },
  { id: "read_20_pages", title: "Study Session", description: "Read 20 pages of a meaningful book.", difficulty: "medium", source: "guild", statRewards: { Mind: 18 }, coinReward: 8 },
  { id: "create_30min", title: "Creative Push", description: "Spend 30 minutes on YouTube / creative work.", difficulty: "medium", source: "guild", statRewards: { Craft: 18 }, coinReward: 9 },
  { id: "run_5k", title: "5K Run", description: "Complete a 5K run today.", difficulty: "hard", source: "guild", statRewards: { Body: 40 }, coinReward: 18, tags: ["run"] },
  { id: "triple_focus", title: "Three Focus Blocks", description: "Do three 25-minute focus blocks today.", difficulty: "hard", source: "guild", statRewards: { Mind: 30, Craft: 20 }, coinReward: 18 },
  { id: "cook_meal", title: "Cook a Real Meal", description: "Cook a healthy meal from scratch.", difficulty: "hard", source: "guild", statRewards: { Body: 25, Spirit: 10 }, coinReward: 16 },
];

const NPC_QUEST_POOL = [
  { id: "npc_healer_rest", title: "The Healer's Request", npc: "Healer", description: "No screens for 30 minutes before bed tonight.", difficulty: "easy", source: "npc", statRewards: { Spirit: 15 }, coinReward: 10, hpEffect: 10 },
  { id: "npc_mentor_notes", title: "The Mentor's Challenge", npc: "Mentor", description: "Read 10 pages and write 3 bullet-point takeaways.", difficulty: "medium", source: "npc", statRewards: { Mind: 20, Craft: 10 }, coinReward: 15 },
  { id: "npc_neighbor_clean", title: "The Neighbor's Mess", npc: "Neighbor", description: "Do 15 minutes of tidying your space.", difficulty: "easy", source: "npc", statRewards: { Body: 8, Spirit: 8 }, coinReward: 10 },
  { id: "npc_artist_create", title: "The Artist's Spark", npc: "Artist", description: "Spend 20 minutes creating (writing, music, drawing).", difficulty: "medium", source: "npc", statRewards: { Craft: 20, Spirit: 10 }, coinReward: 18 },
];

/** ---------- State ---------- */
function generateDailyGuildQuests() {
  const easy = pickRandomUnique(GUILD_QUEST_POOL, 3, q => q.difficulty === "easy");
  const medium = pickRandomUnique(GUILD_QUEST_POOL, 2, q => q.difficulty === "medium");
  const hard = pickRandomUnique(GUILD_QUEST_POOL, 1, q => q.difficulty === "hard");
  return [...easy, ...medium, ...hard];
}
function maybeGenerateNpcQuest() {
  return Math.random() < 0.4 ? randomFromArray(NPC_QUEST_POOL) : null;
}
function createDefaultState() {
  return {
    stats: STAT_DEFS.map(s => ({ name: s.id, xp: 0, level: 1 })),
    hp: 100,
    maxHp: 100,
    coins: 0,
    inventory: { items: [], potions: [] },
    equipped: { head: null, torso: null, feet: null, tool: null, accessory: null },
    activeGuildQuests: generateDailyGuildQuests(),
    completedQuestIdsToday: [],
    activeNpcQuest: maybeGenerateNpcQuest(),
    activeBoosts: [],
    lastDateKey: getDateKey(),
  };
}
const STORAGE_KEY = "lifequest_rpg_state_v1";
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    const today = getDateKey();
    if (parsed.lastDateKey !== today) {
      parsed.activeGuildQuests = generateDailyGuildQuests();
      parsed.completedQuestIdsToday = [];
      parsed.activeNpcQuest = maybeGenerateNpcQuest();
      parsed.lastDateKey = today;
    }
    return { ...createDefaultState(), ...parsed };
  } catch {
    return createDefaultState();
  }
}
function saveState(state) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
}

/** ---------- UI Pieces ---------- */
function StatBar({ stat }) {
  const nextLevelXp = xpToLevel(stat.xp + 1) * xpToLevel(stat.xp + 1) * 60;
  const currentLevelXp = (stat.level - 1) * (stat.level - 1) * 60;
  const span = nextLevelXp - currentLevelXp || 1;
  const progress = Math.max(0, Math.min(100, ((stat.xp - currentLevelXp) / span) * 100));
  return (
    <div className="stat-row">
      <div style={{ width: 80 }}>{stat.name}</div>
      <div className="progress-bar">
        <div className="progress-inner" style={{ width: progress + "%" }}></div>
      </div>
      <div style={{ fontSize: 12, width: 80, textAlign: "right" }}>
        Lv {stat.level} · {stat.xp} XP
      </div>
    </div>
  );
}

function Dashboard({ state, effectiveXpMultiplier }) {
  const hpRatio = state.hp / state.maxHp;
  let hpLabel = "Balanced";
  if (hpRatio < 0.25) hpLabel = "Burned Out";
  else if (hpRatio < 0.5) hpLabel = "Tired";
  const penalty = getHpPenalty(state.hp, state.maxHp);

  return (
    <div className="card">
      <div className="flex-between" style={{ marginBottom: 8 }}>
        <div>
          <h2>LifeQuest: Character</h2>
          <div className="muted">Ari the Adventurer · Realm of Daily Discipline</div>
        </div>
        <div className="pill"><span>🪙</span><span>{state.coins} coins</span></div>
      </div>

      <div style={{ marginBottom: 8 }}>
        <div className="flex-between" style={{ marginBottom: 4 }}>
          <span className="small">Health</span>
          <span className="small">{state.hp} / {state.maxHp}</span>
        </div>
        <div className="hp-bar-outer">
          <div className="hp-bar-inner" style={{ width: Math.max(0, Math.min(100, hpRatio * 100)) + "%" }}></div>
        </div>
        <div className="flex-between" style={{ marginTop: 4 }}>
          <span className="hp-status">{hpLabel}</span>
          <span className="small">Global XP multiplier: <strong>{Math.round(effectiveXpMultiplier * 100)}%</strong></span>
        </div>
        {penalty > 0 && (
          <div className="small danger-text">
            Fatigue: XP reduced by {Math.round(penalty * 100)}%. Use rest quests or potions!
          </div>
        )}
      </div>

      <div style={{ marginTop: 12 }}>
        <h3>Stats</h3>
        {state.stats.map(stat => <StatBar key={stat.name} stat={stat} />)}
      </div>
    </div>
  );
}

function GuildBoard({ state, onCompleteQuest, effectiveXpMultiplier }) {
  const todayQuests = state.activeGuildQuests || [];
  const completed = new Set(state.completedQuestIdsToday || []);
  const difficultyColor = diff =>
    diff === "easy" ? "rgba(52,211,153,0.16)" :
    diff === "medium" ? "rgba(96,165,250,0.16)" :
    "rgba(248,113,113,0.16)";

  return (
    <div className="card">
      <div className="flex-between">
        <div>
          <h3>Adventurer's Guild – Today's Board</h3>
          <div className="muted">Daily side quests with small to solid rewards.</div>
        </div>
        <span className="tag">Daily</span>
      </div>

      <div style={{ marginTop: 8 }} className="quest-list">
        {todayQuests.map(q => {
          const isDone = completed.has(q.id);
          const baseXp = Object.values(q.statRewards || {}).reduce((a,b)=>a+b,0) || 0;
          const estimatedXp = Math.round(baseXp * effectiveXpMultiplier);
          return (
            <div key={q.id} className="quest-row" style={{ borderColor: isDone ? "rgba(74,222,128,0.7)" : undefined }}>
              <div>
                <div className="quest-title">{q.title} {isDone && <span className="success-text">✓</span>}</div>
                <div className="quest-meta">{q.description}</div>
                <div style={{ marginTop: 4 }} className="flex-wrap">
                  <span className="pill" style={{ background: difficultyColor(q.difficulty) }}>
                    {q.difficulty === "easy" ? "🌱 Easy" : q.difficulty === "medium" ? "🔥 Medium" : "💀 Hard"}
                  </span>
                  <span className="pill">⭐ ~{estimatedXp} XP</span>
                  <span className="pill">🪙 {q.coinReward}</span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <button disabled={isDone} onClick={() => onCompleteQuest(q, { isGuild: true })}>
                  {isDone ? "Completed" : "Complete Quest"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="toolbar">
        <span className="small muted">New board appears automatically each new day (based on your system date).</span>
      </div>
    </div>
  );
}

function NpcPanel({ state, onCompleteQuest, effectiveXpMultiplier }) {
  const q = state.activeNpcQuest;
  if (!q) {
    return (
      <div className="card">
        <div className="flex-between">
          <h3>NPC Requests</h3><span className="tag">Random</span>
        </div>
        <div className="muted">No NPC needs your help right now. Check back tomorrow for a random encounter.</div>
      </div>
    );
  }
  const baseXp = Object.values(q.statRewards || {}).reduce((a,b)=>a+b,0) || 0;
  const estimatedXp = Math.round(baseXp * effectiveXpMultiplier);
  return (
    <div className="card">
      <div className="flex-between">
        <div>
          <h3>NPC Quest – {q.npc}</h3>
          <div className="muted">A random person in your world needs help.</div>
        </div>
        <span className="tag">Event</span>
      </div>

      <div style={{ marginTop: 8 }}>
        <div className="quest-title">{q.title}</div>
        <div className="quest-meta">{q.description}</div>
        <div style={{ marginTop: 6 }} className="flex-wrap">
          <span className="pill">⭐ ~{estimatedXp} XP</span>
          <span className="pill">🪙 {q.coinReward}</span>
          {q.hpEffect && <span className="pill">❤️ {q.hpEffect > 0 ? "+" + q.hpEffect : q.hpEffect} HP</span>}
        </div>
        <div style={{ marginTop: 8 }}>
          <button onClick={() => onCompleteQuest(q, { isNpc: true })}>Complete NPC Quest</button>
        </div>
      </div>
    </div>
  );
}

function ShopPanel({ state, onBuyItem, onBuyPotion }) {
  const ownedItems = new Set(state.inventory.items);
  const coins = state.coins;
  const availableItems = ITEM_CATALOG.filter(item => !ownedItems.has(item.id));
  const potions = POTION_CATALOG;

  return (
    <div className="card">
      <div className="flex-between">
        <div>
          <h3>Shop</h3>
          <div className="muted">Spend hard-earned coins on potions & tools to boost your grind.</div>
        </div>
        <div className="pill"><span>🪙</span><span>{coins}</span></div>
      </div>

      <h4 style={{ marginTop: 8 }}>Potions</h4>
      <div className="shop-grid">
        {potions.map(p => {
          const invEntry = state.inventory.potions.find(pp => pp.potionId === p.id) || {};
          const quantity = invEntry.quantity || 0;
          return (
            <div key={p.id} className="shop-item">
              <div style={{ fontWeight: 600 }}>{p.name}</div>
              <div className="small">{p.description}</div>
              <div className="flex-between" style={{ marginTop: 4 }}>
                <span className="small">🪙 {p.cost}</span>
                <span className="small">Owned: {quantity}</span>
              </div>
              <button className="btn-secondary" disabled={coins < p.cost} onClick={() => onBuyPotion(p)}>Buy</button>
            </div>
          );
        })}
      </div>

      <h4 style={{ marginTop: 12 }}>Gear</h4>
      {availableItems.length === 0 ? (
        <div className="muted small">You own all current gear. Future patch: more loot 😈</div>
      ) : (
        <div className="shop-grid">
          {availableItems.map(item => (
            <div key={item.id} className="shop-item">
              <div style={{ fontWeight: 600 }}>{item.name}</div>
              <div className="small muted">{item.slot.toUpperCase()}</div>
              <div className="small">{item.description}</div>
              <div className="flex-between" style={{ marginTop: 4 }}>
                <span className="small">🪙 {item.cost}</span>
              </div>
              <button className="btn-secondary" disabled={coins < item.cost} onClick={() => onBuyItem(item)}>Buy</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function InventoryPanel({ state, onEquipItem, onUsePotion }) {
  const itemsOwned = state.inventory.items.map(id => ITEM_CATALOG.find(i => i.id === id)).filter(Boolean);
  const potionsOwned = state.inventory.potions
    .map(entry => {
      const def = POTION_CATALOG.find(p => p.id === entry.potionId);
      if (!def || !entry.quantity) return null;
      return { ...def, quantity: entry.quantity };
    })
    .filter(Boolean);
  const equippedMap = state.equipped;

  return (
    <div className="card">
      <div className="flex-between">
        <h3>Inventory & Equipment</h3><span className="tag">Build</span>
      </div>

      <h4 style={{ marginTop: 8 }}>Equipped</h4>
      <div className="equip-grid">
        {EQUIP_SLOTS.map(slot => {
          const itemId = equippedMap[slot.id];
          const item = itemsOwned.find(i => i.id === itemId) || ITEM_CATALOG.find(i => i.id === itemId);
          return (
            <div key={slot.id} className="equip-slot">
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{slot.label}</div>
              {item ? (
                <div className="small">
                  <div>{item.name}</div>
                  <div className="muted">{item.description}</div>
                </div>
              ) : (
                <div className="muted small">Empty slot</div>
              )}
            </div>
          );
        })}
      </div>

      <h4 style={{ marginTop: 8 }}>Items</h4>
      {itemsOwned.length === 0 ? (
        <div className="muted small">You don't own any gear yet. Earn coins, hit the shop, then equip your build.</div>
      ) : (
        <div className="shop-grid">
          {itemsOwned.map(item => (
            <div key={item.id} className="shop-item">
              <div style={{ fontWeight: 600 }}>{item.name}</div>
              <div className="small muted">{item.slot.toUpperCase()}</div>
              <div className="small">{item.description}</div>
              <button className="btn-secondary" onClick={() => onEquipItem(item)} disabled={equippedMap[item.slot] === item.id}>
                {equippedMap[item.slot] === item.id ? "Equipped" : "Equip"}
              </button>
            </div>
          ))}
        </div>
      )}

      <h4 style={{ marginTop: 8 }}>Potions</h4>
      {potionsOwned.length === 0 ? (
        <div className="muted small">No potions in your bag. Buy some at the shop for emergencies or big push days.</div>
      ) : (
        <div className="shop-grid">
          {potionsOwned.map(p => (
            <div key={p.id} className="shop-item">
              <div style={{ fontWeight: 600 }}>{p.name}</div>
              <div className="small">{p.description}</div>
              <div className="flex-between" style={{ marginTop: 4 }}>
                <span className="small">Owned: {p.quantity}</span>
                <button onClick={() => onUsePotion(p)}>Use</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ActiveBoosts({ boosts }) {
  if (!boosts || boosts.length === 0) return null;
  const xpBoosts = boosts.filter(b => b.type === "xp");
  if (xpBoosts.length === 0) return null;
  return (
    <div style={{ marginTop: 4, display: "flex", gap: 6, flexWrap: "wrap" }}>
      {xpBoosts.map((b, idx) => (
        <span key={idx} className="xp-boost-badge">
          XP +{Math.round(b.multiplier * 100)}% · {b.remainingQuests} quests left
        </span>
      ))}
    </div>
  );
}

/** ---------- App ---------- */
export default function App() {
  const [state, setState] = useState(() => loadState());
  useEffect(() => { saveState(state); }, [state]);

  const coinGrindNote = "Grind-style: coins come slow, but big pushes & NPC quests pay well.";

  const effectiveXpMultiplier = useMemo(() => {
    let mul = 1;
    const equippedItems = Object.values(state.equipped)
      .map(id => ITEM_CATALOG.find(i => i.id === id))
      .filter(Boolean);
    const globalFromGear = equippedItems.reduce((sum, item) => sum + (item.globalXpMultiplier || 0), 0) || 0;
    mul += globalFromGear;
    const boostMul = (state.activeBoosts || []).filter(b => b.type === "xp").reduce((s,b)=>s+(b.multiplier||0),0) || 0;
    mul += boostMul;
    const penalty = getHpPenalty(state.hp, state.maxHp);
    mul *= (1 - penalty);
    return mul;
  }, [state.equipped, state.activeBoosts, state.hp, state.maxHp]);

  function updateStatsWithQuest(prevStats, quest, xpMultiplier, equippedItems) {
    const statRewards = quest.statRewards || {};
    const statMap = {};
    prevStats.forEach(s => (statMap[s.name] = { ...s }));
    const gearStatBonus = {};
    equippedItems.forEach(item => {
      if (item.xpMultiplier) {
        for (const statName in item.xpMultiplier) {
          gearStatBonus[statName] = (gearStatBonus[statName] || 0) + item.xpMultiplier[statName];
        }
      }
    });
    for (const statName in statRewards) {
      const base = statRewards[statName] || 0;
      let totalMul = xpMultiplier + (gearStatBonus[statName] || 0);
      if (!isFinite(totalMul) || totalMul <= 0) totalMul = xpMultiplier;
      const gained = Math.max(1, Math.round(base * totalMul));
      if (statMap[statName]) statMap[statName].xp += gained;
    }
    return Object.values(statMap).map(stat => ({ ...stat, level: xpToLevel(stat.xp) }));
  }

  function handleCompleteQuest(quest, options = {}) {
    setState(prev => {
      const completedSet = new Set(prev.completedQuestIdsToday || []);
      if (completedSet.has(quest.id) && options.isGuild) return prev;

      const equippedItems = Object.values(prev.equipped)
        .map(id => ITEM_CATALOG.find(i => i.id === id))
        .filter(Boolean);

      let mul = 1;
      const globalFromGear = equippedItems.reduce((sum, item) => sum + (item.globalXpMultiplier || 0), 0) || 0;
      mul += globalFromGear;
      const boostMul = (prev.activeBoosts || []).filter(b => b.type === "xp").reduce((s,b)=>s+(b.multiplier||0),0) || 0;
      mul += boostMul;
      const penalty = getHpPenalty(prev.hp, prev.maxHp);
      mul *= (1 - penalty);

      const newStats = updateStatsWithQuest(prev.stats, quest, mul, equippedItems);

      let hp = Math.max(0, Math.min(prev.maxHp, prev.hp + (quest.hpEffect || 0)));
      let coins = prev.coins + (quest.coinReward || 0);

      const activeBoosts = (prev.activeBoosts || [])
        .map(b => ({ ...b, remainingQuests: b.remainingQuests - 1 }))
        .filter(b => b.remainingQuests > 0);

      if (options.isGuild) completedSet.add(quest.id);

      return {
        ...prev,
        stats: newStats,
        hp, coins,
        activeBoosts,
        completedQuestIdsToday: Array.from(completedSet),
        activeNpcQuest: options.isNpc ? null : prev.activeNpcQuest,
      };
    });
  }

  function handleBuyItem(item) {
    setState(prev => {
      if (prev.coins < item.cost) return prev;
      if (prev.inventory.items.includes(item.id)) return prev;
      return {
        ...prev,
        coins: prev.coins - item.cost,
        inventory: { ...prev.inventory, items: [...prev.inventory.items, item.id] },
      };
    });
  }
  function handleBuyPotion(potion) {
    setState(prev => {
      if (prev.coins < potion.cost) return prev;
      const existing = prev.inventory.potions.find(p => p.potionId === potion.id);
      const newPotions = existing
        ? prev.inventory.potions.map(p => p.potionId === potion.id ? { ...p, quantity: p.quantity + 1 } : p)
        : [...prev.inventory.potions, { potionId: potion.id, quantity: 1 }];
      return {
        ...prev,
        coins: prev.coins - potion.cost,
        inventory: { ...prev.inventory, potions: newPotions },
      };
    });
  }
  function handleEquipItem(item) {
    setState(prev => ({ ...prev, equipped: { ...prev.equipped, [item.slot]: item.id } }));
  }
  function handleUsePotion(potion) {
    setState(prev => {
      const entry = prev.inventory.potions.find(p => p.potionId === potion.id);
      if (!entry || entry.quantity <= 0) return prev;

      let hp = prev.hp;
      if (potion.hpRestore) hp = Math.max(0, Math.min(prev.maxHp, prev.hp + potion.hpRestore));

      let activeBoosts = prev.activeBoosts || [];
      if (potion.xpBoostMultiplier) {
        activeBoosts = [...activeBoosts, { type: "xp", multiplier: potion.xpBoostMultiplier, remainingQuests: potion.durationQuests || 5 }];
      }

      const newPotions = prev.inventory.potions
        .map(p => p.potionId === potion.id ? { ...p, quantity: p.quantity - 1 } : p)
        .filter(p => p.quantity > 0);

      return { ...prev, hp, activeBoosts, inventory: { ...prev.inventory, potions: newPotions } };
    });
  }
  function handleManualNewDay() {
    setState(prev => ({
      ...prev,
      activeGuildQuests: generateDailyGuildQuests(),
      completedQuestIdsToday: [],
      activeNpcQuest: maybeGenerateNpcQuest(),
      lastDateKey: getDateKey(),
    }));
  }

  return (
    <div className="app-root">
      <h1 style={{ marginBottom: 8 }}>LifeQuest RPG – MVP</h1>
      <div className="muted small" style={{ marginBottom: 12 }}>
        Track real life as an RPG: complete quests, earn XP & coins, buy gear, stay healthy.
        <br /><span className="small">{coinGrindNote}</span>
      </div>

      <div className="layout">
        <div>
          <Dashboard state={state} effectiveXpMultiplier={effectiveXpMultiplier} />
          <InventoryPanel state={state} onEquipItem={handleEquipItem} onUsePotion={handleUsePotion} />
        </div>
        <div>
          <GuildBoard state={state} onCompleteQuest={handleCompleteQuest} effectiveXpMultiplier={effectiveXpMultiplier} />
          <NpcPanel state={state} onCompleteQuest={handleCompleteQuest} effectiveXpMultiplier={effectiveXpMultiplier} />
          <ShopPanel state={state} onBuyItem={handleBuyItem} onBuyPotion={handleBuyPotion} />
          <div className="card">
            <div className="flex-between">
              <h3>System Tools</h3><span className="tag">Debug</span>
            </div>
            <div className="toolbar">
              <button className="btn-secondary" onClick={handleManualNewDay}>Force New Day / New Board</button>
              <button
                className="btn-secondary"
                onClick={() => {
                  if (!confirm("Reset ALL progress?")) return;
                  localStorage.removeItem("lifequest_rpg_state_v1");
                  window.location.reload();
                }}
              >
                Reset All Progress
              </button>
            </div>
            <ActiveBoosts boosts={state.activeBoosts} />
          </div>
        </div>
      </div>
    </div>
  );
}