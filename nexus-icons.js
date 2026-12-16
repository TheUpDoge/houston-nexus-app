/* ============================================================
   HOUSTON NEXUS — nexus-icons.js : phosphor line icons
   NXI("id") -> inline <svg>. 48x48 grid, stroke = currentColor.
   `f` class = filled spot of light. Add one by adding a line.
   ============================================================ */
(function (root) {
"use strict";
var P = {
/* --- intents and statuses --- */
hit:'<path d="M9 39 27 21M24 15l9 9M27 12l9 9M30 18l9-9"/><path d="M6 33l3 3M12 39l3 3" opacity=".6"/>',
all:'<circle cx="24" cy="24" r="4" class="f"/><path d="M24 4v9M24 35v9M4 24h9M35 24h9M10 10l6 6M32 32l6 6M38 10l-6 6M16 32l-6 6"/>',
mark:'<circle cx="24" cy="24" r="13"/><path d="M24 5v11M24 32v11M5 24h11M32 24h11"/><circle cx="24" cy="24" r="2.4" class="f"/>',
keep:'<path d="M11 13h26M11 39h26M13 13v26M19.500 13v26M28.500 13v26M35 13v26"/><path d="M24 13V7"/><circle cx="24" cy="6" r="2"/>',
hush:'<path d="M8 25c5-6 10-7 13-5l3 1.500L27 20c3-2 8-1 13 5-6 8-11 10-16 10S14 33 8 25Z"/><path d="M15 20v10M21 21v11M27 21v11M33 20v10"/>',
brace:'<path d="M5 25C6 13 14 7 24 7s18 6 19 18c-3-3-7-3-9.500 0-2.500-3-7-3-9.500 0-2.500-3-7-3-9.500 0C12 22 8 22 5 25Z"/><path d="M24 7V4M24 25v14c0 5 7 5 7 0"/>',
wind:'<path d="M24 24c0-3 5-3 5 1 0 6-11 6-11-2 0-10 17-10 17 3 0 14-24 14-24-4C11 9 25 5 35 10"/><path d="M35 10l-7-3M35 10l-4 6"/>',
quiet:'<path d="M24 8c-7 0-10 5-10 12v8l-4 6h28l-4-6v-8c0-7-3-12-10-12Z"/><path d="M20 38c1 4 7 4 8 0M24 8V5"/>',
none:'<circle cx="12" cy="24" r="2.500" class="f"/><circle cx="24" cy="24" r="2.500" class="f"/><circle cx="36" cy="24" r="2.500" class="f"/>',
steel:'<path d="M10 38 33 15l5-8-8 5L7 35M14 30l5 5M8 40l-3 3"/>',
volt:'<path d="M27 4 11 27h11l-3 17 18-25H25Z"/>',
hum:'<path d="M4 24h5l4-11 6 24 6-31 6 31 5-18 3 5h5"/>',
guard:'<path d="M24 5 9 11v12c0 10 6 16 15 20 9-4 15-10 15-20V11Z"/><path d="M24 12v23" opacity=".6"/>',
heal:'<path d="M19 7h10v12h12v10H29v12H19V29H7V19h12Z"/>',
tick:'<path d="M24 6v36"/>',
run:'<path d="M28 6h12v36H28M5 24h24M21 15l9 9-9 9"/>',
pockets:'<path d="M10 17c0-9 28-9 28 0v21c0 3-2 5-5 5H15c-3 0-5-2-5-5Z"/><path d="M18 11c0-7 12-7 12 0M15 27h18v9H15ZM24 27v4"/>',
eye:'<path d="M4 24c6-10 13-14 20-14s14 4 20 14c-6 10-13 14-20 14S10 34 4 24Z"/><circle cx="24" cy="24" r="7"/><circle cx="24" cy="24" r="2.400" class="f"/>',
map:'<path d="M6 12l12-5 12 5 12-5v29l-12 5-12-5-12 5Z"/><path d="M18 7v29M30 12v29" opacity=".6"/><circle cx="24" cy="22" r="2.400" class="f"/>',
menu:'<path d="M8 14h32M8 24h32M8 34h20"/>',
lock:'<path d="M12 21h24v20H12ZM17 21v-6c0-10 14-10 14 0v6"/><path d="M24 29v5"/>',
close:'<path d="M11 11l26 26M37 11 11 37"/>',
people:'<circle cx="17" cy="16" r="7"/><path d="M5 41c0-11 5-15 12-15s12 4 12 15"/><path d="M31 10c8 1 8 12 1 13M34 27c6 1 9 6 9 14"/>',
creds:'<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="12.500" opacity=".6"/><path d="M24 17v14" stroke-width="4"/>',
/* --- gear --- */
fists:'<path d="M12 20v-5c0-4 6-4 6 0v-2c0-4 6-4 6 0v1c0-4 6-4 6 0v3c0-3 6-3 6 1v9c0 8-5 14-12 14S12 37 12 30Z"/><path d="M12 24c5-3 9-1 12 3M18 15v6M24 14v7M30 16v6"/>',
baton:'<path d="M8 40l9-9M14 28l6 6M17 31 37 11"/><path d="M33 7l8 8M38 4l1 4M44 10l-4-1M41 5l3-2" opacity=".75"/><path d="M6 38l4 4"/>',
knife:'<path d="M6 42l10-10M13 29l6 6M16 32 38 6c2 10-4 18-19 29"/><path d="M36 12c-3 7-8 13-15 19" opacity=".5"/>',
hook:'<path d="M9 43 27 21c2-3 1-6 4-10 4-5 11-1 9 5-1 4-5 5-7 3"/><path d="M12 35l5 4M15 31l5 4"/><path d="M6 14c3-3 3-6 0-9M12 17c5-5 5-10 0-15" opacity=".6"/>',
plate:'<path d="M17 6 7 12l3 11 4-1v20h20V22l4 1 3-11-10-6c-2 5-12 5-14 0Z"/><path d="M18 19h12M18 25h12M18 31h12M18 37h12M24 12v30" opacity=".7"/>',
cloak:'<path d="M24 5c-7 0-10 5-10 11L6 43h9l2-6 3 6h8l3-6 2 6h9l-8-27c0-6-3-11-10-11Z"/><path d="M18 17c2 5 10 5 12 0M24 21v20" stroke-dasharray="2 3"/>',
slicker:'<path d="M18 5c2 4 10 4 12 0l9 8-3 9-4-2v23H16V20l-4 2-3-9Z"/><path d="M24 9v34M28 18v0M28 26v0M28 34v0" stroke-width="2.600"/><path d="M6 33c-2 3-2 5 0 6 2-1 2-3 0-6ZM43 28c-2 3-2 5 0 6 2-1 2-3 0-6Z" opacity=".7"/>',
kevlar:'<path d="M16 6c1 7 15 7 16 0l5 3v9c-4 2-4 7 0 9v15H11V27c4-2 4-7 0-9V9Z"/><path d="M14 30l10-5 10 5M14 36l10-5 10 5" opacity=".7"/>',
adrenal:'<path d="M14 7h20M24 7v7M17 14h14v19c0 4-14 4-14 0Z"/><path d="M24 37v8M17 20h14"/><path d="M20 27h3l1-3 2 6 1-3h2" opacity=".85"/>',
hackdeck:'<path d="M5 14h38v22H5Z"/><path d="M10 19h17v9H10ZM31 20h3M36 20h3M31 25h3M36 25h3M10 32h29"/><path d="M13 23l3 2-3 2M18 27h4" opacity=".8"/>',
scanner:'<path d="M14 18h20v25H14Z"/><path d="M18 22h12v9H18ZM20 37h8"/><path d="M15 12c5-5 13-5 18 0M10 8c8-8 20-8 28 0" opacity=".75"/><circle cx="24" cy="26" r="1.800" class="f"/>',
cuff:'<path d="M30 8c-12-3-20 6-19 17 1 10 11 18 21 14"/><path d="M30 14c-8-2-13 4-12 11 0 7 7 12 13 10M30 8v6M32 39l-1-4"/><circle cx="14" cy="17" r="1.800" class="f"/>',
rosary:'<path d="M24 34C10 32 8 8 24 6c16 2 14 26 0 28Z" stroke-dasharray="1 4.200" stroke-width="3.600"/><path d="M24 34v10M20 38h8"/>',
knots:'<path d="M6 24c0-8 10-8 14-2l8 8c4 4 14 2 14-6s-10-8-14-2l-8 8c-4 6-14 4-14-6Z"/>',
chrome:'<circle cx="24" cy="30" r="8"/><circle cx="10" cy="20" r="4.500"/><circle cx="19" cy="11" r="4.500"/><circle cx="30" cy="11" r="4.500"/><circle cx="38" cy="20" r="4.500"/><path d="M20 28c1-2 3-3 5-3" opacity=".8"/>',
bandana:'<path d="M5 13c12 5 26 5 38 0L24 41Z"/><path d="M5 13l-2 6M43 13l2 6M18 21h0M30 21h0M24 27h0M24 34h0" stroke-width="3"/>',
bell:'<path d="M24 10c-8 0-11 6-11 13v8l-4 5h30l-4-5v-8c0-7-3-13-11-13Z"/><circle cx="24" cy="39" r="3.500" class="f"/><path d="M24 10V6M6 18c-2 4-2 8 0 12M42 18c2 4 2 8 0 12" opacity=".7"/>',
/* --- supplies --- */
stim:'<path d="M30 5l13 13M36 11l-5 5M12 25l15-15 11 11-15 15ZM17 30 5 43"/><path d="M19 18l4 4M15 22l3 3" opacity=".8"/>',
kit:'<path d="M5 15h38v25H5ZM17 15V9h14v6"/><path d="M21 21h6v4h4v6h-4v4h-6v-4h-4v-6h4Z"/>',
boudin:'<path d="M9 29c-4 5 1 12 7 9 11-5 20-13 24-23 2-7-6-10-10-5-5 7-12 14-21 19Z"/><path d="M7 38l-3 3M40 10l4-3M18 26l5 5M25 20l5 5" opacity=".8"/>',
coffee:'<path d="M14 17h20v22c0 3-2 4-4 4H18c-2 0-4-1-4-4ZM13 11h22v6H13Z"/><path d="M14 26h20M20 7c-2-2 2-3 0-5M28 7c-2-2 2-3 0-5" opacity=".85"/>',
salt:'<path d="M15 17h18v23H15ZM14 10h20v7H14Z"/><path d="M26 20l-6 9h5l-2 8 7-10h-5Z"/><path d="M8 14l-4-3M40 14l4-3M8 24H4M44 24h-4" opacity=".7"/>',
tone:'<path d="M16 12h16v29H16ZM16 12c0-4 16-4 16 0"/><circle cx="24" cy="26" r="6"/><circle cx="24" cy="26" r="2" class="f"/><path d="M38 19c4 4 4 10 0 14M10 19c-4 4-4 10 0 14" opacity=".75"/>',
cell:'<path d="M15 12h18v30H15ZM20 12V7h8v5"/><path d="M15 34h18M15 27h18M15 20h18" opacity=".6"/><path d="M19 38h10M19 31h10" stroke-width="3.200"/>',
/* --- pieces --- */
static_fragment_2:'<path d="M14 6h20v36H14Z"/><path d="M14 14h20M14 34h20M19 14v20M29 14v20"/><path d="M24 19v10" stroke-width="3.500"/>',
static_fragment_3:'<path d="M8 17h32L34 40H14Z"/><path d="M24 17V8M14 8h20M16 25h16M18 32h12"/><circle cx="24" cy="8" r="2.200" class="f"/>',
static_fragment_4:'<path d="M9 41 24 6l15 35M15 28h18"/><circle cx="24" cy="6" r="2.200" class="f"/>',
static_fragment_5:'<path d="M24 41C8 30 6 20 11 14c5-5 11-2 13 3 2-5 8-8 13-3 5 6 3 16-13 27Z"/><path d="M13 25h6l3-5 4 9 3-4h6" opacity=".85"/>',
static_fragment_6:'<path d="M24 4c-2 10-13 14-13 26 0 8 6 13 13 13s13-5 13-13C37 18 26 14 24 4Z"/><path d="M18 31c0 4 3 6 6 6" opacity=".8"/>',
core:'<path d="M13 9c0-5 22-5 22 0v30c0 5-22 5-22 0Z"/><path d="M13 9c0 5 22 5 22 0M13 18c0 5 22 5 22 0M13 30c0 5 22 5 22 0"/><circle cx="24" cy="27" r="2.600" class="f"/>',
mouth:'<path d="M5 24c7-9 14-11 19-7 5-4 12-2 19 7-7 12-13 15-19 15S12 36 5 24Z"/><path d="M5 24c9 3 29 3 38 0M24 4v7M14 6l3 6M34 6l-3 6"/>',
/* --- papers --- */
marrow_photo:'<path d="M8 8h32v34H8ZM12 12h24v20H12Z"/><path d="M12 32l9-9 6 5 4-3 5 4M28 18h4" opacity=".85"/>',
marlowe_card:'<path d="M6 13h36v23H6Z"/><path d="M12 21h14M12 27h9M33 30h4" /><path d="M6 36l4 4h36V17l-4-4" opacity=".4"/>',
helix_sensor_pass:'<path d="M11 10h26v32H11ZM20 10V6h8v4"/><path d="M17 20c5-5 9-5 14 0M20 25c3-3 5-3 8 0M16 34h16"/><circle cx="24" cy="29" r="1.700" class="f"/>',
saints_favor_1:'<path d="M10 23c0-6 8-6 11-1l6 5c3 3 11 2 11-4s-8-6-11-1l-6 5c-3 5-11 2-11-4Z"/><path d="M6 8h36v33H6Z" opacity=".55"/>',
quiet_key:'<circle cx="15" cy="17" r="9"/><circle cx="15" cy="17" r="3"/><path d="M22 23l19 19M33 34l5-5M38 39l4-4"/>',
plant_tag:'<path d="M14 8h20l6 8v25H8V16Z"/><circle cx="24" cy="15" r="3"/><path d="M15 25h18M15 31h18M15 36h10" opacity=".8"/>',
kids_card:'<path d="M6 10h36v29H6Z"/><path d="M14 25c0-5 6-5 9-1l4 3c3 3 8 1 8-3s-5-5-8-2l-4 4c-3 4-9 3-9-1Z"/>',
bike:'<circle cx="11" cy="32" r="7.500"/><circle cx="37" cy="32" r="7.500"/><path d="M11 32l8-13h11l7 13M19 19l6 13h12M30 19l-2-6h-5M16 15h7"/>',
/* --- salvage --- */
cell_baton:'<path d="M16 15h16v24H16ZM20 15v-5h8v5"/><path d="M25 19l-5 8h5l-2 8 7-10h-5Z"/>',
servo:'<circle cx="24" cy="24" r="8"/><circle cx="24" cy="24" r="2.500" class="f"/><path d="M24 5v8M24 35v8M5 24h8M35 24h8M11 11l6 6M31 31l6 6M37 11l-6 6M17 31l-6 6" stroke-width="3"/>',
lens:'<circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="10"/><path d="M17 20c2-3 5-4 8-4" /><path d="M36 36l6 6" opacity=".7"/>',
badge:'<path d="M12 12h24v30H12ZM21 12V6h6v6"/><circle cx="24" cy="23" r="5"/><path d="M16 36c1-6 15-6 16 0"/>',
copper:'<ellipse cx="24" cy="13" rx="14" ry="5.500"/><path d="M10 13v21c0 7 28 7 28 0V13M10 20c0 7 28 7 28 0M10 27c0 7 28 7 28 0M38 34l5 6"/>',
parcel:'<path d="M6 15l18-8 18 8v19l-18 8-18-8ZM6 15l18 8 18-8M24 23v19"/>'
};
root.NXI = function (id, cls) { return '<svg class="nxi' + (cls ? " " + cls : "") + '" viewBox="0 0 48 48" aria-hidden="true">' + (P[id] || P.parcel) + "</svg>"; };
root.NXI.has = function (id) { return !!P[id]; };
})(window);
