// difference-forge.js — the catalogue of every sneaky change the Twin Moons
// Night Market can hide, and which of them each scene actually uses.
// Coordinates live in panel space: both market panels are PANEL_W x PANEL_H,
// and scene-painter.js draws the matching feature at exactly these spots.

export const PANEL_W = 584;
export const PANEL_H = 500;

// One anchor = one drawable feature the painter knows how to alter.
// kind describes the trick: recolour, vanish, resize, swap a glyph, recount.
export const DIFFERENCE_ANCHORS = {
  moonCrater:     { x: 500, y: 68,  r: 24, kind: 'recount', label: 'an extra crater on the big moon' },
  smallMoonRing:  { x: 92,  y: 62,  r: 32, kind: 'vanish',  label: 'the small moon loses its ring' },
  starCluster:    { x: 205, y: 48,  r: 27, kind: 'recount', label: 'extra stars gather overhead' },
  lanternColor:   { x: 150, y: 165, r: 25, kind: 'recolour', label: 'one lantern burns teal, not amber' },
  lanternMissing: { x: 354, y: 176, r: 25, kind: 'vanish',  label: 'a lantern is gone from the string' },
  lanternSize:    { x: 434, y: 165, r: 27, kind: 'resize',  label: 'one lantern swells larger' },
  flagColor:      { x: 54,  y: 196, r: 23, kind: 'recolour', label: 'the rooftop flag changes colour' },
  windowLit:      { x: 500, y: 244, r: 23, kind: 'recolour', label: 'a window goes dark' },
  leftWindow:     { x: 72,  y: 244, r: 23, kind: 'recolour', label: 'the left window lights up' },
  awningBand:     { x: 292, y: 297, r: 32, kind: 'recolour', label: 'the middle awning stripes shift hue' },
  leftAwningBand: { x: 110, y: 297, r: 32, kind: 'recolour', label: 'the left awning stripes shift hue' },
  rightAwningBand:{ x: 474, y: 297, r: 32, kind: 'recolour', label: 'the right awning stripes shift hue' },
  signGlyph:      { x: 292, y: 345, r: 23, kind: 'glyph',   label: 'the hanging sign swaps moon for star' },
  goodsMissing:   { x: 103, y: 348, r: 21, kind: 'vanish',  label: 'one bottle leaves the left counter' },
  goodsColor:     { x: 151, y: 348, r: 21, kind: 'recolour', label: 'a bottle changes its brew colour' },
  centerMissing:  { x: 238, y: 348, r: 21, kind: 'vanish',  label: 'one ware leaves the middle counter' },
  toyColor:       { x: 511, y: 348, r: 21, kind: 'recolour', label: 'a ware on the right changes colour' },
  jarHeight:      { x: 480, y: 346, r: 23, kind: 'resize',  label: 'one jar grows taller' },
  bannerGlyph:    { x: 406, y: 312, r: 24, kind: 'glyph',   label: 'the tall banner glyph changes' },
  smokePuffs:     { x: 550, y: 120, r: 30, kind: 'recount', label: 'the chimney puffs once more' },
  birdMissing:    { x: 252, y: 152, r: 21, kind: 'vanish',  label: 'the roof bird has flown' },
  parasolDots:    { x: 46,  y: 326, r: 29, kind: 'pattern', label: 'the parasol loses its dots' },
  herbMissing:    { x: 196, y: 326, r: 21, kind: 'vanish',  label: 'a herb bundle is missing' },
  roundWindow:    { x: 292, y: 198, r: 25, kind: 'glyph',   label: 'the clock-window hands move' },
  catCollar:      { x: 512, y: 448, r: 25, kind: 'vanish',  label: 'the market cat loses its collar bell' },
  catTail:        { x: 548, y: 466, r: 21, kind: 'pattern', label: 'the cat curls its tail the other way' },
  flowerCount:    { x: 66,  y: 448, r: 25, kind: 'recount', label: 'extra blossoms open in the pot' },
  crateCount:     { x: 268, y: 446, r: 27, kind: 'recount', label: 'another crate joins the stack' },
  rugDiamond:     { x: 360, y: 480, r: 27, kind: 'recolour', label: 'the rug diamond changes colour' },
  bulbColor:      { x: 494, y: 396, r: 19, kind: 'recolour', label: 'one string bulb glows green' },
  kettleColor:    { x: 356, y: 350, r: 21, kind: 'recolour', label: 'the kettle turns violet' },
  barrelBand:     { x: 442, y: 462, r: 23, kind: 'recolour', label: 'the barrel hoop changes metal' },
  puddleGlow:     { x: 196, y: 482, r: 25, kind: 'recolour', label: 'the puddle reflects a different moon' },
  paperCrane:     { x: 186, y: 196, r: 21, kind: 'recolour', label: 'the paper crane changes colour' },
};

// Eight named corners of the market. Difference counts climb 5 -> 12 and the
// painter makes each trick subtler as the scenes advance.
export const SCENES = [
  { name: 'Lantern Row',       tagline: 'Warm up under the first string of lights',
    anchors: ['lanternColor', 'goodsMissing', 'flagColor', 'catCollar', 'flowerCount'] },
  { name: 'Potion Alley',      tagline: 'Bubbling brews and a bird with secrets',
    anchors: ['moonCrater', 'awningBand', 'goodsColor', 'birdMissing', 'crateCount', 'windowLit'] },
  { name: 'Koi Canal',         tagline: 'Reflections lie; count everything twice',
    anchors: ['smallMoonRing', 'lanternMissing', 'signGlyph', 'jarHeight', 'parasolDots', 'rugDiamond', 'leftWindow'] },
  { name: 'Clocktower Steps',  tagline: 'The clock-window never tells the same time twice',
    anchors: ['starCluster', 'roundWindow', 'herbMissing', 'kettleColor', 'bannerGlyph', 'catTail', 'puddleGlow', 'lanternSize'] },
  { name: 'Spice Bazaar',      tagline: 'Nine small betrayals among the saffron',
    anchors: ['leftAwningBand', 'centerMissing', 'smokePuffs', 'bulbColor', 'flowerCount', 'goodsColor', 'flagColor', 'barrelBand', 'paperCrane'] },
  { name: 'Rooftop Gardens',   tagline: 'Blossom, rooftops, and ten quiet changes',
    anchors: ['moonCrater', 'lanternColor', 'birdMissing', 'herbMissing', 'catCollar', 'awningBand', 'jarHeight', 'starCluster', 'crateCount', 'windowLit'] },
  { name: 'Firefly Docks',     tagline: 'Eleven differences drift with the lantern boats',
    anchors: ['smallMoonRing', 'lanternMissing', 'signGlyph', 'parasolDots', 'kettleColor', 'bannerGlyph', 'rugDiamond', 'leftWindow', 'toyColor', 'smokePuffs', 'catTail'] },
  { name: 'The Twin Moons Fair', tagline: 'The final fair: twelve of the sneakiest shifts',
    anchors: ['lanternSize', 'roundWindow', 'goodsMissing', 'centerMissing', 'bulbColor', 'paperCrane', 'rightAwningBand', 'puddleGlow', 'barrelBand', 'flowerCount', 'moonCrater', 'herbMissing'] },
];

// The full difference list for one scene, ready for hit-testing and painting.
export function differencesForScene(sceneIndex) {
  return SCENES[sceneIndex].anchors.map((anchorKey) => {
    const anchor = DIFFERENCE_ANCHORS[anchorKey];
    return { id: anchorKey, ...anchor };
  });
}

export const TOTAL_DIFFERENCES = SCENES.reduce((sum, scene) => sum + scene.anchors.length, 0);

// Seconds on the lantern clock: generous early, tight once tricks shrink.
export function secondsForScene(sceneIndex) {
  return 78 + SCENES[sceneIndex].anchors.length * 9;
}
