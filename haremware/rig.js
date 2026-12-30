// Where faces, necks and lights are in each picture, in the picture's own pixels. Made together with the face sheets (art/<who>-face.webp).
// cols: cells in a row of the sheet, the first one with the eyes closed, then two for each of `moods` (at rest, speaking). closed: moods that need no blinking.
export const MOODS = ['', 'joy', 'sad', 'oh', 'shy', 'mad', 'soft', 'smug'];
export const RIG = {
  cora: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 330.8, waist: 615.4, faces: [{box: [233.1, 133.1, 146.9], eyes: [274.6, 186.2, 332.3, 213.1], head: [301.5, 200.0, 101.5, 110.8], neck: [286.2, 286.2]}], halo: 1, glow: [[308, 62, 115, 0.95, [0.25, 0.75, 1]]]},
    scene: {size: [1600, 912], cols: 11, moods: [0, 1, 2, 4, 6], closed: [], chest: 470, waist: 880, faces: [{box: [703, 160, 263], eyes: [784, 289, 892, 263], head: [845, 230, 165, 190], neck: [870, 400]}], fx: 1, drift: [['snow'], ['steam', 363, 300, 1]]},
  },
  zenna: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 330.8, waist: 584.6, faces: [{box: [260.8, 123.1, 162.3], eyes: [311.5, 209.2, 376.9, 186.2], head: [363.1, 184.6, 101.5, 116.9], neck: [363.1, 292.3]}]},
    scene: {size: [1600, 912], cols: 11, moods: [0, 1, 3, 4, 7], closed: [], chest: 560, waist: 900, faces: [{box: [914, 180, 305], eyes: [1014, 336, 1131, 284], head: [1080, 270, 175, 210], neck: [1120, 470]}], fx: 2, wind: 5, glow: [[336, 206, 620, 0.75, [1, 0.62, 0.22], 'rise']]},
  },
  matera: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 307.7, waist: 523.1, faces: [{box: [226.2, 118.5, 130.8], eyes: [263.1, 166.2, 316.9, 176.2], head: [273.8, 166.2, 89.2, 110.8], neck: [273.8, 246.2]}]},
    scene: {size: [1600, 912], cols: 11, moods: [0, 2, 3, 4, 6], closed: [], chest: 500, waist: 900, faces: [{box: [984, 118, 297], eyes: [1079, 276, 1198, 230], head: [1170, 220, 170, 210], neck: [1190, 420]}], fx: 3, drift: [['embers', 95, 530], ['steam', 490, 345, 0.9]], glow: [[130, 760, 900, 0.42, [1, 0.55, 0.2], 'fire']]},
  },
  raye: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 315.4, waist: 615.4, faces: [{box: [228.5, 101.5, 143.8], eyes: [269.2, 156.9, 326.9, 178.5], head: [280.0, 163.1, 92.3, 110.8], neck: [286.2, 258.5]}], glow: [[537, 289, 92, 0.35, [0.1, 0.9, 0.6], 'fire']]},
    scene: {size: [1600, 912], cols: 15, moods: [0, 1, 3, 4, 5, 6, 7], closed: [], chest: 650, waist: 910, faces: [{box: [745, 167, 430], eyes: [870, 347, 1049, 347], head: [955, 330, 210, 240], neck: [985, 560]}], glow: [[265, 130, 620, 0.55, [0.1, 1, 0.85], 'neon'], [60, 760, 420, 0.35, [0.1, 1, 0.85], 'fire']]},
  },
  tessa: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 353.8, waist: 646.2, faces: [{box: [243.8, 183.1, 96.9], eyes: [264.6, 201.5, 318.5, 201.5], head: [295.4, 161.5, 95.4, 132.3], neck: [292.3, 270.8]}]},
    scene: {size: [1600, 912], cols: 15, moods: [0, 1, 2, 3, 4, 6, 7], closed: [], chest: 560, waist: 900, faces: [{box: [549, 197, 310], eyes: [651, 378, 771, 315], head: [715, 300, 180, 210], neck: [770, 480]}], fx: 1, drift: [['dust', 470, 250, 700, '#a8e8ff']]},
  },
  rami: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 376.9, waist: 646.2, faces: [{box: [133.8, 169.2, 153.1], eyes: [179.2, 236.2, 243.1, 230.8], head: [209.2, 230.8, 83.1, 123.1], neck: [215.4, 326.2]}, {box: [346.9, 163.1, 162.3], eyes: [394.6, 235.4, 462.3, 230.8], head: [424.6, 230.8, 83.1, 123.1], neck: [427.7, 326.2]}]},
    scene: {size: [1600, 912], cols: 13, moods: [0, 1, 2, 3, 4, 5], closed: [], chest: 500, waist: 800, faces: [{box: [412, 158, 281], eyes: [495, 291, 612, 282], head: [560, 240, 150, 180], neck: [570, 410]}, {box: [877, 180, 254], eyes: [951, 289, 1057, 289], head: [1010, 240, 150, 180], neck: [1010, 410]}], drift: [['dust', 240, 190, 420]], glow: [[290, 190, 520, 0.4, [1, 0.8, 0.45], 'fire']]},
  },
  noa: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 353.8, waist: 615.4, faces: [{box: [294.6, 153.8, 122.3], eyes: [329.2, 195.4, 376.9, 215.4], head: [326.2, 212.3, 89.2, 101.5], neck: [301.5, 295.4], mark: -1}], wind: 2.2, fan: [527.7, 192.3, 88.5, 162.3, -0.12, 3.25, 0.4]},
    scene: {size: [1600, 912], cols: 15, moods: [0, 1, 2, 3, 4, 6, 7], closed: [], chest: 480, waist: 880, faces: [{box: [565, 162, 266], eyes: [647, 291, 756, 263], head: [720, 210, 175, 195], neck: [800, 400]}], wind: 9, drift: [['leaves']], glow: [[305, 215, 420, 0.5, [1, 0.75, 0.4], 'rise']]},
  },
  volta: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 300.0, waist: 538.5, faces: [{box: [246.9, 124.6, 124.6], eyes: [282.3, 170.8, 332.3, 189.2], head: [295.4, 153.8, 101.5, 104.6], neck: [301.5, 233.8], mark: -1}]},
    scene: {size: [1600, 912], cols: 13, moods: [0, 1, 2, 3, 4, 5], closed: [], chest: 500, waist: 880, faces: [{box: [745, 135, 267], eyes: [825, 256, 936, 241], head: [900, 230, 155, 185], neck: [900, 420]}], fx: 4, drift: [['steam', 352, 440, 1.2]], glow: [[255, 170, 430, 0.42, [1, 0.78, 0.3], 'fire'], [1540, 180, 420, 0.3, [1, 0.4, 0.2], 'fire']]},
  },
  hedda: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 361.5, waist: 630.8, faces: [{box: [241.5, 149.2, 179.2], eyes: [294.6, 230.0, 369.2, 222.3], head: [341.5, 203.1, 95.4, 113.8], neck: [341.5, 313.8]}]},
    scene: {size: [1600, 912], cols: 13, moods: [0, 1, 2, 4, 6, 7], closed: [], chest: 520, waist: 900, faces: [{box: [958, 156, 302], eyes: [1055, 315, 1175, 265], head: [1120, 240, 165, 195], neck: [1200, 420]}], fx: 4, drift: [['dust', 300, 420, 320, '#ffcf9a']], glow: [[425, 500, 430, 0.5, [1, 0.6, 0.22], 'fire']]},
  },
  nanda: {
    stand: {size: [640, 935], cols: 17, moods: [0, 1, 2, 3, 4, 5, 6, 7], closed: [], chest: 330.8, waist: 600.0, faces: [{box: [227.7, 131.5, 182.3], eyes: [282.3, 216.2, 357.7, 203.8], head: [332.3, 181.5, 101.5, 116.9], neck: [338.5, 301.5]}]},
    scene: {size: [1600, 912], cols: 13, moods: [0, 1, 3, 4, 5, 6], closed: [], chest: 480, waist: 880, faces: [{box: [688, 96, 327], eyes: [782, 237, 918, 247], head: [870, 220, 180, 200], neck: [890, 400]}], fx: 1, wind: 7, drift: [['stars']]},
  },
};
