// Edit this file to change spots. Degrees are compass bearings. How each one breaks is in ocean.js, under BREAKS.
// facing: the way the beach looks out. open: the slice of ocean it can see, left to right.
// size: [starts working, sweet from, sweet to, heavy] in feet of surf. Heavy adds a warning, it never sinks the rating.
// lift: how much of a wave the bottom hands over, for [short, long] periods. Flat beaches wear it down, steep bars and river mouths focus it.
// tide: [low, high] best part of the tide, 0 = low, 1 = high.
export const SPOTS=[
 {id:'higgins',short:'higgins',name:'higgins beach',town:'Scarborough',lat:43.561,lon:-70.276,zone:'north',facing:165,open:[120,205],lift:[.95,1],size:[1,2.5,6,9],tide:[0,.65],note:'Holds a southeast swell best and sits out of the north wind. High tide flattens it.'},
 {id:'scarborough',short:'scarborough',name:'scarborough beach',town:'Scarborough',lat:43.545,lon:-70.308,zone:'north',facing:115,open:[65,165],lift:[.92,.97],size:[1,2.5,5.5,8],tide:[.1,.75],note:'Wants east in the swell. A straight south swell has to wrap around Prouts Neck first.'},
 {id:'pinepoint',short:'pp',name:'pine point',town:'Scarborough',lat:43.541,lon:-70.337,zone:'north',facing:140,open:[105,190],lift:[.85,.86],size:[1,2.5,5,7.5],tide:[0,.5],note:'Flat sand by the rivermouth, mostly lefts. Wants southeast swell and low tide.'},
 {id:'oob',short:'oob',name:'old orchard',town:'Old Orchard Beach',lat:43.515,lon:-70.374,zone:'north',facing:115,open:[70,150],lift:[.78,.84],size:[1,2.5,6,9],tide:[0,.7],note:'Northeast and southeast swells, with west wind to hold it up. Better toward low.'},
 {id:'fortunes',short:'fortunes',name:'fortunes rocks',town:'Biddeford',lat:43.432,lon:-70.371,zone:'north',facing:130,open:[65,185],lift:[1,1.07],size:[1.2,3,6.5,9],tide:[0,1],note:'Steep, fast and heavy on the sand. Works on any tide.'},
 {id:'goochs',name:'gooch’s',town:'Kennebunk',lat:43.346,lon:-70.480,zone:'south',facing:165,open:[125,205],lift:[.92,1.1],size:[1.2,3,7,10],tide:[.1,.8],note:'South swell and northwest wind. Quick drops, often hollow.'},
 {id:'ogunquit',short:'rivermouth',name:'ogunquit rivermouth',town:'Ogunquit',lat:43.249,lon:-70.594,zone:'south',facing:105,open:[50,165],lift:[.95,1.07],size:[1.2,2.5,6.5,9],tide:[.05,.7],note:'The sandbar moves with every storm. South to southeast swells line it up.'},
 {id:'shortsands',name:'short sands',town:'York',lat:43.175,lon:-70.608,zone:'south',facing:62,open:[15,120],lift:[.85,1.06],size:[1.5,3,6,8.5],tide:[.15,.8],note:'A small cove tucked behind the Nubble. Likes northeast or east swell and southwest wind.'},
 {id:'longsands',name:'long sands',town:'York',lat:43.160,lon:-70.619,zone:'south',facing:102,open:[55,170],lift:[.95,.92],size:[1,2,5,8],tide:[.05,.7],note:'Open to nearly everything, wind included. Closes out when it gets big.'},
];
// Where the wave model, the wind forecast and the tide are read from.
export const FEED={
 zones:{north:{wave:[43.45,-70.2],wind:[43.56,-70.28],buoy:'44007'},south:{wave:[43.15,-70.45],wind:[43.17,-70.61],buoy:'44007'}},
 tide:'8418150',alerts:'MEZ023,MEZ024',
 buoys:{'44007':'Portland, 12 miles southeast','44098':'Jeffreys Ledge, off the New Hampshire line'}
};
