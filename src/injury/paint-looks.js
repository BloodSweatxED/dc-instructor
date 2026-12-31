// How each body part looks in the painted style, and what each topic changes.
// See paint.js for what the words mean.
const FLESH = { color: 0xb8665a, grain: 0.7, fibre: 1.1, wet: 0.35 };
const BAND = { color: 0xe9e4d8, grain: 0.75, fibre: 1.5, wet: 0.35 };
const BOWEL = { color: 0xe3a892, wet: 0.7, vessel: 0.25, grain: 0.12, fibre: 0.4 };
const LINING = { color: 0xe39c8e, wet: 0.7, vessel: 0.3 };
const NERVE = { color: 0xefcf5f, grain: 0.5, fibre: 1.6, wet: 0.4, fine: true };
const VEIN = { color: 0x5f82b8, wet: 0.6, fine: true };
const ARTERY = { color: 0xc4453a, wet: 0.6, fine: true };
const PIPE = { color: 0xdfe6e4, grain: 0.5, fibre: 1.2, wet: 0.5 };
const DISC = { color: 0xb9d0d6, wet: 0.5, grain: 0.3 };
const DUCT = { color: 0x86a65a, wet: 0.6, fine: true };
const SKIN = { color: 0xeab995, wet: 0.1, pores: 0.12 };
export const BONE = { color: 0xeadbb6, pores: 0.7, wet: 0.12, grain: 0.1, fibre: 0.5 };

export const LOOKS = {
  skin: SKIN, ear: SKIN,
  muscle: FLESH, cuff: FLESH, cuff_rest: FLESH, deltoid: FLESH, calf: FLESH, cape: FLESH, wall: FLESH, diaphragm: FLESH,
  achilles: BAND, front_strap: BAND, low_strap: BAND, straps: BAND, acl: BAND, pcl: BAND, inner: BAND, outer: BAND, tendon: BAND, strap: BAND, joint: BAND,
  pads: DISC, discs: DISC, disc: DISC,
  nerve: NERVE, roots: NERVE, balance: NERVE,
  vein: VEIN, up_vein: VEIN, aorta: { ...ARTERY, fine: false }, vessels: { ...ARTERY, color: 0xd9a24a }, arteries: ARTERY, carotids: ARTERY,
  heart: { color: 0xb5504a, wet: 0.7, vessel: 0.4, grain: 0.2 }, lungs: { color: 0xdf9c94, wet: 0.5, vessel: 0.15 },
  airway: PIPE, windpipe: PIPE, tubes: { color: 0xf6e3d6, wet: 0.5, fine: true },
  brain: { color: 0xe6b7a9, wet: 0.6, vessel: 0.35 }, stem: { color: 0xecc9b4, wet: 0.5 }, eyes: { color: 0xf5f2ea, wet: 0.9 },
  nose: LINING, sinus: LINING, throat: LINING, palate: LINING, tonsils: LINING,
  tongue: { color: 0xcf7a72, wet: 0.5, pores: 0.8, grain: 0.3 }, flap: { color: 0xecd0ba, wet: 0.5 },
  canal: { color: 0xecc3a6, wet: 0.2 }, eardrum: { color: 0xf1e6d2, wet: 0.6 }, middle_ear: { color: 0xecdcc6, wet: 0.4 },
  ear_bones: { color: 0xf0e4c6, wet: 0.2, fine: true }, inner_ear: { color: 0xa9c6d6, wet: 0.5 }, ear_tube: { color: 0xe8b79c, wet: 0.4, fine: true },
  food_tube: { ...LINING, grain: 0.4 }, stomach: { ...BOWEL, color: 0xe5a394 }, small_bowel: { ...BOWEL, color: 0xeab6a0 },
  duodenum: BOWEL, pouch: BOWEL, rising: BOWEL, across: BOWEL, falling: BOWEL, bend: BOWEL, end: BOWEL, appendix: BOWEL,
  liver: { color: 0x9c4b3e, wet: 0.7, pores: 0.4 }, gallbladder: { ...DUCT, fine: false, wet: 0.8, vessel: 0.2 }, ducts: DUCT, pancreas: { color: 0xe8cb98, wet: 0.4, pores: 0.8 },
  kidneys: { color: 0xb35a46, wet: 0.7, vessel: 0.2 }, ureters: { color: 0xe8cb98, wet: 0.5, fine: true }, bladder: { color: 0xe8cb98, wet: 0.6, vessel: 0.3 },
};

const hide = { skip: true };
const solid = { full: true };
// The lungs, sliced from side to side, so what is inside shows.
const LUNGS = { full: true, calm: true, cut: { n: [0, 0, 1], d: -22, color: 0xf0c3b8 } };
const CHEST = { lungs: LUNGS, ribs: hide, rib: hide, breastbone: hide };
// Only the back of the big shoulder muscle, so the joint shows in front of it.
const BEHIND = { full: true, cut: { n: [-0.33, 0.11, 0.94], d: 27, color: 0xc77a6b } };

// A part's `full` is the strength that counts as solid paint. True means the
// strength it normally has in this topic.
// `windows` are the openings cut in the skin: where, and how wide and tall. Any
// view without one gets a round window at the sore spot, `deep` mm further in.
export const TOPICS = {
  chest_pain: { parts: CHEST },
  high_bp: { parts: CHEST },
  asthma: { parts: { lungs: LUNGS }, airway: true, windows: { close: { at: [0, 1300, 60], r: [128, 143] } } },
  rib_injury: { windows: { whole: { at: [-62, 1258, 40], r: [118, 136] }, close: { at: [-132, 1224, 10], r: [80, 80] } } },
  headache: { parts: { eyes: hide }, windows: { whole: { at: [-62, 1666, 20], r: [76, 62] } } },
  dizzy: { windows: { whole: { at: [-24, 1622, -10], r: [84, 126] } } },
  uti: { windows: { whole: { at: [0, 1000, 60], r: [116, 215] }, close: { at: [0, 866, 10], r: [66, 48] } } },
  leg_clot: { parts: { bones: solid }, windows: { whole: { at: [-76, 860, -10], r: [54, 640] }, leg: { at: [-83, 440, -20], r: [44, 330] } } },
  sciatica: { parts: { spine: { full: 0.7 }, discs: { full: 0.5 } }, windows: { whole: { at: [-58, 760, -20], r: [66, 330] } } },
  hernia: { parts: { wall: solid }, deep: 52, windows: { whole: { at: [4, 1036, 60], r: [118, 216] } } },
  shoulder_strain: { parts: { deltoid: BEHIND, ribs: solid }, windows: { close: { at: [-168, 1402, -32], r: [80, 80] } } },
  shoulder_dislocation: { parts: { deltoid: BEHIND, ribs: solid } },
  broken_collarbone: { parts: { ribs: solid } },
};
