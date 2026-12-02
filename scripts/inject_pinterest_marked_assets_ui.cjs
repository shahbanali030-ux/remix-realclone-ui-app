const fs = require('fs');

const panelFile = 'src/components/VipNobleAdminPanel.tsx';
let content = fs.readFileSync(panelFile, 'utf8');

const startMarker = '              {false && (';
const endMarker = '              )}\n\n              {/* CARD 1: TIER HEADER & ECONOMIC PRICING */}';

const sIdx = content.indexOf(startMarker);
const eIdx = content.indexOf(endMarker);

if (sIdx === -1 || eIdx === -1) {
  console.error('Markers not found!');
  process.exit(1);
}

const newSection = `              {/* ================================================================= */}
              {/* PINTEREST MARKED ASSETS MAPPING (VIP 1 TO VIP 8)                 */}
              {/* Asset Link Source: https://pin.it/1Rg2lBlrX                       */}
              {/* 1. Royal Winged Arch & Full Frame URL                             */}
              {/* 2. Chat Bubble URL                                                */}
              {/* 3. Announcement / Entrance Banner URL                             */}
              {/* ================================================================= */}
              <section className="bg-gradient-to-br from-[#101726] via-[#121B2F] to-[#0D1322] border-2 border-amber-400/80 rounded-2xl p-6 sm:p-7 shadow-2xl relative overflow-hidden">
                {/* Decorative Accent Glow */}
                <div
                  className="absolute -right-20 -top-20 w-72 h-72 rounded-full blur-3xl opacity-25 pointer-events-none"
                  style={{ backgroundColor: currentTierConfig.themeAccentColor || '#F59E0B' }}
                />

                {/* Section Header */}
                <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-5 border-b border-slate-800 relative z-10">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md flex items-center gap-1.5">
                        <span>📌</span> Marked Assets Mapping (VIP 1 to VIP 8)
                      </span>
                      <a
                        href={PINTEREST_PIN_SOURCE_LINK}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-bold text-sky-400 hover:text-sky-300 underline flex items-center gap-1 bg-sky-950/40 px-2.5 py-1 rounded-full border border-sky-700/50"
                        title="Open original Pinterest asset pin in new tab"
                      >
                        <span>🔗</span> Source: {PINTEREST_PIN_SOURCE_LINK}
                      </a>
                    </div>

                    <h2 className="text-base sm:text-lg font-black text-white mt-2 flex items-center gap-2">
                      Royal Winged Arch & Full Frame • Chat Bubble • Announcement Banner
                    </h2>
                    <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
                      Configure and permanently save direct image links for the 3 marked items from the Pinterest reference.
                      <strong className="text-amber-300"> All 3D animal medals, VIP titles, avatar frames, and the 14-privilege grid remain 100% untouched and safe.</strong>
                    </p>

                    {/* Safety Guarantee Badges */}
                    <div className="flex items-center gap-2 flex-wrap mt-2.5 text-[10.5px]">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ 3D Animal Medals Untouched
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ VIP Titles Safe
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ Avatar Frames Safe
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                        🛡️ 14-Privilege Grid Safe
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                        💾 Permanent LocalStorage Save
                      </span>
                    </div>
                  </div>

                  {/* Master Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(false)}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:opacity-95 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/25 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <span>💾</span> Save for VIP {activeTier}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(true)}
                      className="px-4 py-2.5 rounded-xl bg-[#1E293B] hover:bg-[#2B394E] text-amber-300 font-black text-xs border border-amber-500/30 active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                      title="Apply these exact 3 marked asset URLs to ALL 8 VIP Tiers permanently"
                    >
                      <span>🌐</span> Apply To ALL 8 Tiers
                    </button>
                    <button
                      type="button"
                      onClick={handleResetMarkedAssetsDefault}
                      className="px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs border border-slate-700 active:scale-95 transition-all cursor-pointer"
                      title="Reset back to sliced Pinterest reference asset defaults"
                    >
                      🔄 Reset Default
                    </button>
                  </div>
                </div>

                {/* Sub-Tier Quick Switcher directly inside this section */}
                <div className="flex items-center gap-2 py-3 overflow-x-auto no-scrollbar border-b border-slate-800/80">
                  <span className="text-[11px] font-black uppercase text-slate-400 shrink-0">
                    Active Tier:
                  </span>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
                    const tNum = num as VipTierLevel;
                    const isCur = activeTier === tNum;
                    return (
                      <button
                        key={tNum}
                        type="button"
                        onClick={() => setActiveTier(tNum)}
                        className={\`px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer shrink-0 \${
                          isCur
                            ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                            : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                        }\`}
                      >
                        VIP {tNum}
                      </button>
                    );
                  })}
                </div>

                {/* 3 Input Cards Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-5">
                  {/* ================= 1. ROYAL WINGED ARCH & FULL FRAME ================= */}
                  <div className="bg-[#0C111C] border border-slate-800 rounded-xl p-4.5 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                          <span>🦅</span> 1. Royal Winged Arch & Full Frame URL
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-extrabold bg-amber-500/20 text-amber-300">
                          VIP {activeTier}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                        Top wing arch banner and full outer side/bottom border frame (from Pinterest link: https://pin.it/1Rg2lBlrX).
                      </p>

                      {/* URL Input */}
                      <label className="block text-[10.5px] font-bold text-slate-300 uppercase tracking-wide mb-1">
                        Permanent Image URL
                      </label>
                      <input
                        type="text"
                        value={currentArchFrameUrl}
                        onChange={(e) => setCurrentArchFrameUrl(e.target.value)}
                        placeholder="https://... or /pinterest_arch_frame_gold.png"
                        className="w-full px-3 py-2 rounded-lg bg-[#141B2B] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono transition-colors"
                      />

                      {/* File Upload & Presets */}
                      <div className="flex items-center gap-2 flex-wrap mt-2.5">
                        <button
                          type="button"
                          onClick={() => archFrameFileInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1"
                        >
                          <span>📁</span> Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentArchFrameUrl('/pinterest_arch_frame_gold.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200 border border-slate-700 cursor-pointer"
                        >
                          Gold Arch
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentArchFrameUrl('/pinterest_arch_frame_red.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-rose-300 border border-slate-700 cursor-pointer"
                        >
                          Red Arch
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentArchFrameUrl('/pinterest_arch_frame_green.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300 border border-slate-700 cursor-pointer"
                        >
                          Green Arch
                        </button>
                        {currentArchFrameUrl && (
                          <button
                            type="button"
                            onClick={() => setCurrentArchFrameUrl('')}
                            className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-[10px] font-bold text-rose-300 cursor-pointer"
                          >
                            ✕ Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
                        <span>Live Preview (Frame & Arch):</span>
                        <span className="font-mono text-[9px] text-slate-500 truncate max-w-[150px]">
                          {currentArchFrameUrl ? 'Asset Attached' : 'No URL'}
                        </span>
                      </div>
                      <div className="w-full h-32 rounded-lg bg-gradient-to-b from-[#0B0F19] to-[#06080F] border border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        {currentArchFrameUrl ? (
                          <img
                            src={currentArchFrameUrl}
                            alt="Arch Frame Preview"
                            className="max-h-full max-w-full object-contain filter drop-shadow-[0_4px_12px_rgba(245,158,11,0.35)]"
                          />
                        ) : (
                          <div className="text-center text-slate-500 text-xs">
                            <span>🦅</span>
                            <div className="text-[10.5px] mt-1">No Frame URL set</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ================= 2. CHAT BUBBLE ================= */}
                  <div className="bg-[#0C111C] border border-slate-800 rounded-xl p-4.5 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                          <span>💬</span> 2. Chat Bubble URL
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-extrabold bg-amber-500/20 text-amber-300">
                          VIP {activeTier}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                        Custom luxury VIP chat bubble asset for room dialogue and private chats (from https://pin.it/1Rg2lBlrX).
                      </p>

                      {/* URL Input */}
                      <label className="block text-[10.5px] font-bold text-slate-300 uppercase tracking-wide mb-1">
                        Permanent Image URL
                      </label>
                      <input
                        type="text"
                        value={currentChatBubbleUrl}
                        onChange={(e) => setCurrentChatBubbleUrl(e.target.value)}
                        placeholder="https://... or /pinterest_chat_bubble_gold.png"
                        className="w-full px-3 py-2 rounded-lg bg-[#141B2B] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono transition-colors"
                      />

                      {/* File Upload & Presets */}
                      <div className="flex items-center gap-2 flex-wrap mt-2.5">
                        <button
                          type="button"
                          onClick={() => chatBubbleFileInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1"
                        >
                          <span>📁</span> Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentChatBubbleUrl('/pinterest_chat_bubble_gold.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200 border border-slate-700 cursor-pointer"
                        >
                          Gold Bubble
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentChatBubbleUrl('/pinterest_chat_bubble_red.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-rose-300 border border-slate-700 cursor-pointer"
                        >
                          Red Bubble
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentChatBubbleUrl('/pinterest_chat_bubble_green.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300 border border-slate-700 cursor-pointer"
                        >
                          Green Bubble
                        </button>
                        {currentChatBubbleUrl && (
                          <button
                            type="button"
                            onClick={() => setCurrentChatBubbleUrl('')}
                            className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-[10px] font-bold text-rose-300 cursor-pointer"
                          >
                            ✕ Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
                        <span>Live Preview (Chat Dialogue):</span>
                        <span className="font-mono text-[9px] text-slate-500 truncate max-w-[150px]">
                          {currentChatBubbleUrl ? 'Asset Attached' : 'No URL'}
                        </span>
                      </div>
                      <div className="w-full h-32 rounded-lg bg-gradient-to-b from-[#0B0F19] to-[#06080F] border border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        {currentChatBubbleUrl ? (
                          <div className="relative max-w-full flex items-center justify-center">
                            <img
                              src={currentChatBubbleUrl}
                              alt="Chat Bubble Preview"
                              className="max-h-20 max-w-full object-contain filter drop-shadow-md"
                            />
                            <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
                              <span className="text-[11px] font-bold text-white drop-shadow">
                                VIP {activeTier}: Hello! 👑
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center text-slate-500 text-xs">
                            <span>💬</span>
                            <div className="text-[10.5px] mt-1">No Chat Bubble URL set</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* ================= 3. ANNOUNCEMENT / ENTRANCE BANNER ================= */}
                  <div className="bg-[#0C111C] border border-slate-800 rounded-xl p-4.5 flex flex-col justify-between shadow-lg">
                    <div>
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-800/80">
                        <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                          <span>📢</span> 3. Announcement / Entrance Banner URL
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded font-extrabold bg-amber-500/20 text-amber-300">
                          VIP {activeTier}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 mb-3 leading-relaxed">
                        Bottom room announcement banner ("Jack entered the room") from Pinterest link: https://pin.it/1Rg2lBlrX.
                      </p>

                      {/* URL Input */}
                      <label className="block text-[10.5px] font-bold text-slate-300 uppercase tracking-wide mb-1">
                        Permanent Image URL
                      </label>
                      <input
                        type="text"
                        value={currentAnnounceBannerUrl}
                        onChange={(e) => setCurrentAnnounceBannerUrl(e.target.value)}
                        placeholder="https://... or /pinterest_announce_banner_gold.png"
                        className="w-full px-3 py-2 rounded-lg bg-[#141B2B] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono transition-colors"
                      />

                      {/* File Upload & Presets */}
                      <div className="flex items-center gap-2 flex-wrap mt-2.5">
                        <button
                          type="button"
                          onClick={() => announceBannerFileInputRef.current?.click()}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-[11px] font-bold cursor-pointer transition-all flex items-center gap-1"
                        >
                          <span>📁</span> Upload File
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentAnnounceBannerUrl('/pinterest_announce_banner_gold.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-amber-200 border border-slate-700 cursor-pointer"
                        >
                          Gold Banner
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentAnnounceBannerUrl('/pinterest_announce_banner_red.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-rose-300 border border-slate-700 cursor-pointer"
                        >
                          Red Banner
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentAnnounceBannerUrl('/pinterest_announce_banner_green.png')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-bold text-emerald-300 border border-slate-700 cursor-pointer"
                        >
                          Green Banner
                        </button>
                        {currentAnnounceBannerUrl && (
                          <button
                            type="button"
                            onClick={() => setCurrentAnnounceBannerUrl('')}
                            className="px-2 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-[10px] font-bold text-rose-300 cursor-pointer"
                          >
                            ✕ Clear
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Live Preview Box */}
                    <div className="mt-4 pt-3 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold text-slate-400 mb-1.5 flex items-center justify-between">
                        <span>Live Preview (Room Entrance):</span>
                        <span className="font-mono text-[9px] text-slate-500 truncate max-w-[150px]">
                          {currentAnnounceBannerUrl ? 'Asset Attached' : 'No URL'}
                        </span>
                      </div>
                      <div className="w-full h-32 rounded-lg bg-gradient-to-b from-[#0B0F19] to-[#06080F] border border-slate-800 flex items-center justify-center p-2 relative overflow-hidden">
                        {currentAnnounceBannerUrl ? (
                          <div className="relative w-full max-w-xs flex items-center justify-center">
                            <img
                              src={currentAnnounceBannerUrl}
                              alt="Announcement Banner Preview"
                              className="max-h-20 w-auto object-contain filter drop-shadow-md"
                            />
                            <div className="absolute inset-0 flex items-center justify-center px-4 pointer-events-none">
                              <span className="text-[10.5px] font-black text-amber-200 tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
                                👑 VIP {activeTier} Lord entered the room
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="text-center text-slate-500 text-xs">
                            <span>📢</span>
                            <div className="text-[10.5px] mt-1">No Banner URL set</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Quick Save Footer */}
                <div className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-400 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>
                      Live Mobile Preview is listening for changes. Click <strong>Save</strong> to commit permanently.
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(false)}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 font-black text-xs shadow-md active:scale-95 transition-all cursor-pointer"
                    >
                      💾 Save VIP {activeTier} Assets
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveMarkedAssets(true)}
                      className="px-4 py-2 rounded-xl bg-[#1E293B] hover:bg-[#2B394E] text-amber-300 font-extrabold text-xs border border-amber-500/30 active:scale-95 transition-all cursor-pointer"
                    >
                      🌐 Save to ALL 8 Tiers
                    </button>
                  </div>
                </div>
              </section>`;

const updated = content.slice(0, sIdx) + newSection + content.slice(eIdx + '              )}'.length);
fs.writeFileSync(panelFile, updated, 'utf8');
console.log('Successfully injected Pinterest Marked Assets Mapping section into VipNobleAdminPanel.tsx!');
