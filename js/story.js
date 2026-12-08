'use strict';
// DIE KRÄFTE DES WALROSSES – Geschichte (8 Kapitel), Kräfte, Formen, Gegner, Bosse.
// Ziel-Typen: talk (NPC ansprechen), kill (n Gegner einer Art), reach (Ort erreichen), collect (Kristalle), boss (Boss besiegen), trial (n Gegner beliebig)
window.KD = {
  POWERS: {
    stoss: { n: '🦭 Walross-Stoß', key: 'Q', cost: 20, cd: 1.2, desc: 'Sprint nach vorn – trifft alles auf dem Weg.' },
    atem: { n: '❄️ Eis-Atem', key: 'R', cost: 30, cd: 2.5, desc: 'Eiskegel vor dir: Schaden und Einfrieren.' },
    welle: { n: '🌊 Flut-Welle', key: 'T', cost: 45, cd: 5, desc: 'Druckwelle rund um dich.' },
    schild: { n: '🛡️ Speck-Schild', key: 'G', cost: 40, cd: 12, desc: '3 Sekunden unverwundbar.' }
  },
  FORMS: {
    normal: { n: '🙂 Normal', dmg: 1, spd: 1, size: 1, tint: null },
    eis: { n: '🧊 Eis-Form', dmg: 1.4, spd: 1.2, size: 1, tint: '#9ad8ff', desc: '+40 % Schaden, schneller, Eis-Atem doppelt so stark.' },
    titan: { n: '🗿 Titan-Form', dmg: 2.2, spd: 0.85, size: 1.8, tint: '#c8a070', desc: '+120 % Schaden, riesig, Stoß wirft alles um.' }
  },
  ENEMIES: {
    krabbe: { n: 'Hafen-Krabbe', hp: 30, dmg: 6, spd: 3.2, xp: 10, col: '#d0502a', region: 'hafen' },
    wolf: { n: 'Frost-Wolf', hp: 70, dmg: 11, spd: 5, xp: 22, col: '#c8d8e8', region: 'eis' },
    golem: { n: 'Lava-Golem', hp: 150, dmg: 18, spd: 2.6, xp: 40, col: '#5a2a1a', region: 'vulkan' }
  },
  BOSSES: {
    grimmel: { n: 'Riesenkrabbe Grimmel', hp: 600, dmg: 16, col: '#b03a1a', s: 3, x: -95, z: 120 },
    bernhard: { n: 'Frost-Bernhard', hp: 1500, dmg: 24, col: '#6a8ab0', s: 3.2, x: -20, z: -140 },
    viktor: { n: 'Magma-Viktor', hp: 3200, dmg: 32, col: '#8a3a1a', s: 3.6, x: 125, z: -20 },
    schatten: { n: 'DER SCHATTEN-WALROSS', hp: 7000, dmg: 40, col: '#1a1428', s: 5, x: 0, z: -12, final: true }
  },
  REGIONS: { hafen: '⚓ Walross-Hafen', eis: '❄️ Eiswald', vulkan: '🌋 Glutberg', mitte: '⛩️ Schrein der Gezeiten' },
  NPC: {
    nina: { n: 'Nina', x: -70, z: 95, top: '#c03a6a', hair: '#e0b040' },
    pusha: { n: 'Pusha', x: -30, z: -95, dog: true },
    carolina: { n: 'Carolina', x: 8, z: 8, top: '#3a8a6a', hair: '#2a1a10' }
  },
  CRYSTALS: [[95, 25], [150, -55], [105, -75]],
  CHAPTERS: [
    { n: 'Kapitel 1: Das Erwachen', steps: [
      { t: 'talk', npc: 'nina', txt: 'Sprich mit Nina am Hafen', say: ['Maxi! Du hast den leuchtenden Stoßzahn angefasst… und jetzt glühen deine Hände blau.', 'Das ist die Kraft der alten Walrosse. Sie wählt nur alle hundert Jahre jemanden aus.', 'Die Krabben am Strand sind plötzlich wild geworden. Probier deine Kraft aus: drück Q (oder den 🦭-Knopf) für den WALROSS-STOSS!'], give: { power: 'stoss' } },
      { t: 'kill', e: 'krabbe', n: 5, txt: 'Besiege 5 Hafen-Krabben' } ] },
    { n: 'Kapitel 2: Der Hafen bebt', steps: [
      { t: 'talk', npc: 'nina', txt: 'Erzähl Nina von den Krabben', say: ['Gut gemacht! Aber das waren nur die Kleinen.', 'Im alten Dock sitzt GRIMMEL, die Riesenkrabbe. Sie hat den Schatten gesehen, der die Tiere verrückt macht.', 'Besiege sie – dann wird die Kraft in dir stärker.'] },
      { t: 'boss', b: 'grimmel', txt: 'Besiege Riesenkrabbe Grimmel im alten Dock', give: { form: 'eis' }, after: ['Grimmel flüstert, bevor sie ins Meer flieht: „Der Schatten… kommt aus dem Eiswald…“', '🧊 Neue Form: EIS-FORM! Wechsle mit Taste 2 oder dem Form-Knopf.'] } ] },
    { n: 'Kapitel 3: Ins Eis', steps: [
      { t: 'reach', x: -30, z: -90, r: 12, txt: 'Geh in den Eiswald (Norden)' },
      { t: 'talk', npc: 'pusha', txt: 'Sprich mit Pusha, dem Riesenhund', say: ['WUFF! (Pusha wedelt so heftig, dass Schnee von den Bäumen fällt.)', 'Pusha bläst dir eiskalten Atem ins Gesicht – und plötzlich kannst du es auch!', '❄️ Neue Kraft: EIS-ATEM (Taste R). Die Frost-Wölfe hier sind vom Schatten besessen.'], give: { power: 'atem' } },
      { t: 'kill', e: 'wolf', n: 6, txt: 'Befreie den Eiswald: besiege 6 Frost-Wölfe' } ] },
    { n: 'Kapitel 4: Frost-Bernhard', steps: [
      { t: 'boss', b: 'bernhard', txt: 'Besiege Frost-Bernhard am Eissee', give: { power: 'welle' }, after: ['Bernhard taut auf und blinzelt: „Ich war… eingefroren? Danke, Maxi.“', '„Der Schatten ist zum Glutberg im Osten gezogen. Nimm meine Flut-Welle mit!“', '🌊 Neue Kraft: FLUT-WELLE (Taste T).'] } ] },
    { n: 'Kapitel 5: Feuer im Osten', steps: [
      { t: 'reach', x: 85, z: -10, r: 14, txt: 'Reise zum Glutberg (Osten)' },
      { t: 'collect', n: 3, txt: 'Finde die 3 Walross-Kristalle am Glutberg' } ] },
    { n: 'Kapitel 6: Magma-Viktor', steps: [
      { t: 'boss', b: 'viktor', txt: 'Besiege Magma-Viktor im Krater', give: { power: 'schild' }, after: ['Die drei Kristalle leuchten – Viktors Lava-Panzer zerspringt.', '„Ich wollte nur… Wärme… Aber der Schatten hat mir zu viel gegeben.“', '🛡️ Neue Kraft: SPECK-SCHILD (Taste G) – 3 Sekunden unverwundbar.'] } ] },
    { n: 'Kapitel 7: Die Titan-Form', steps: [
      { t: 'talk', npc: 'carolina', txt: 'Geh zum Schrein der Gezeiten in der Mitte', say: ['Du bist weit gekommen, Maxi. Ich bin Carolina, Hüterin des Schreins.', 'Der Schatten-Walross wartet unter dem Schrein. Gegen ihn brauchst du die letzte Form.', 'Beweise dich: besiege 10 besessene Wesen, egal wo auf der Insel.'] },
      { t: 'trial', n: 10, txt: 'Prüfung: besiege 10 Gegner', give: { form: 'titan' }, after: ['🗿 Neue Form: TITAN-FORM (Taste 3)! Du bist jetzt so groß wie ein Haus.'] } ] },
    { n: 'Kapitel 8: Der Schatten-Walross', steps: [
      { t: 'talk', npc: 'carolina', txt: 'Sag Carolina, dass du bereit bist', say: ['Dann los. Ich öffne das Siegel.', 'Denk daran: Speck-Schild gegen seine Schattenwellen, Titan-Form für maximalen Schaden.'] },
      { t: 'boss', b: 'schatten', txt: 'Besiege den SCHATTEN-WALROSS am Schrein', after: ['Der Schatten zerfällt in tausend glitzernde Tropfen.', 'Alle Tiere der Insel kommen zur Ruhe. Nina, Pusha, Bernhard, Viktor und Carolina jubeln dir zu.', '🏆 ENDE – Du bist der neue Hüter der Walross-Kräfte! Du kannst frei weiterspielen und Level sammeln.'] } ] }
  ]
};
