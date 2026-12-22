// Shared Nightfall shop geometry and first-person solids, in metres [left, back, right, front].
// In Walk07 a single retail blocker filled the empty rear lane. Match each visible item's outline.
export const displayIslands = [
  { x:-1.59, z:-6.26, lengthScale:1 },
  { x:-.04, z:-6.26, lengthScale:1 },
  { x:1.51, z:-5.385, lengthScale:.54 },
];
export const stockDeck = { left:-3.47, right:-.08, z:-8.70 };
export const coolerCenters = [1.28,2.46];
export const coolerZ = -7.46;
export const freezer = { x:3.64, z:-7.43 };
export const marketSolids = [
  [-7.10,-6.29,-2.91,-5.45],                        // checkout millwork and top
  [-7.475,-9.116,-3.442,-8.191],                   // built-in prep cabinets and handles
  [stockDeck.left,stockDeck.z-.322,stockDeck.right,-8.253], // separate back stock shelves
  ...coolerCenters.map(x=>[x-.585,coolerZ-.47,x+.585,coolerZ+.863]),
  [freezer.x-.584,freezer.z-.495,freezer.x+.584,freezer.z+.559],
  ...displayIslands.map(({x,z,lengthScale:l})=>[x-.35,z-.797*l,x+.35,z+.815*l]),
];
