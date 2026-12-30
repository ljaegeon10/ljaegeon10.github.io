// The other pictures of each one's day together. at: the line of the last story that brings one up (its first words) and which: 1 and 2 are the pictures, 0 is the keepsake again.
// pics: where head and neck are, and what moves, as in rig.js. These have no faces to change.
export default {
  cora: {
    at: [['컵을 쥔 손끝이', 1], ['쿨러를 바꿨습니다', 0], ['Cora가 웃는다', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 620, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [776, 280, 260, 290], neck: [776, 584]}], fx: 1, drift: [['snow'], ['steam', 485, 430, 1.3]]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 700, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [800, 340, 270, 320], neck: [800, 676]}], fx: 1, drift: [['snow']]},
    ],
  },
  zenna: {
    at: [['갈매기 두 마리가', 1], ['이겼다… 이겼어!', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 600, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [740, 330, 230, 250], neck: [960, 490]}], fx: 2, wind: 4, glow: [[390, 525, 480, 0.45, [1, 0.75, 0.35]]]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 600, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [768, 300, 190, 230], neck: [768, 542]}], fx: 2, wind: 6, glow: [[1037, 288, 300, 0.35, [1, 0.7, 0.35]]]},
    ],
  },
  matera: {
    at: [['담요 속은 정말로', 1], ['그게 자랑이었어', 0], ['장작이 탁 튄다', 2], ['후후. 내일 아침에는', 1]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 500, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [730, 440, 380, 300], neck: [1060, 560]}], fx: 3, glow: [[1400, 180, 420, 0.45, [1, 0.6, 0.22], 'fire']], drift: [['dust', 300, 200, 420]]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 700, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [800, 330, 230, 290], neck: [800, 634]}], fx: 3, glow: [[1540, 330, 400, 0.45, [1, 0.6, 0.22], 'fire']], drift: [['steam', 495, 312, 1.3]]},
    ],
  },
  raye: {
    at: [['노래가 끝난다', 1], ['좋아해. 신입이라서도', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 620, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [950, 230, 190, 230], neck: [950, 472]}], glow: [[240, 440, 420, 0.45, [1, 0.35, 0.6], 'neon']]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 640, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [795, 300, 240, 290], neck: [795, 604]}], glow: [[300, 110, 380, 0.5, [1, 0.3, 0.9], 'neon']]},
    ],
  },
  tessa: {
    at: [['연설문을 준비했다', 1], ['고양이가 냐아', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 680, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [865, 370, 240, 290], neck: [865, 674]}], fx: 1},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 680, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [805, 330, 230, 280], neck: [805, 624]}], fx: 1, drift: [['dust', 470, 250, 700, '#a8e8ff']]},
    ],
  },
  rami: {
    at: [['Rami: 양보하려고', 1], ['두 사람이 숨을 맞춘다', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 600, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [586, 320, 190, 230], neck: [586, 562]}, {box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [1080, 310, 190, 230], neck: [1080, 552]}], glow: [[95, 480, 420, 0.4, [1, 0.8, 0.45], 'fire']], drift: [['dust', 60, 230, 420]]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 640, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [660, 340, 170, 270], neck: [660, 624]}, {box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [985, 340, 170, 270], neck: [985, 624]}], glow: [[85, 460, 420, 0.4, [1, 0.8, 0.45], 'fire']], drift: [['dust', 50, 230, 420]]},
    ],
  },
  noa: {
    at: [['증거를 늘어놓을게요', 1], ['바람이 은빛 머리카락을', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 520, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [625, 230, 180, 220], neck: [625, 461]}], wind: 9, glow: [[1325, 245, 380, 0.2, [1, 0.8, 0.55]]], drift: [['leaves']]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 640, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [810, 340, 210, 290], neck: [810, 644]}], wind: 9, glow: [[1250, 200, 700, 0.35, [1, 0.8, 0.4]]], drift: [['leaves']]},
    ],
  },
  volta: {
    at: [['반쯤 먹었을 때', 1], ['나는 목소리도 크고', 0], ['으아아. 다 들었어', 2], ['어? 방금 뭐라고', 0]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 460, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [935, 220, 140, 190], neck: [935, 420]}], fx: 4, glow: [[1430, 80, 460, 0.45, [1, 0.75, 0.3], 'fire'], [260, 220, 300, 0.3, [1, 0.75, 0.3], 'fire']], drift: [['steam', 412, 320, 1.2]]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 680, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [860, 250, 260, 320], neck: [860, 586]}], fx: 4, glow: [[1510, 130, 460, 0.45, [1, 0.75, 0.3], 'fire'], [250, 220, 300, 0.3, [1, 0.75, 0.3], 'fire']], drift: [['steam', 215, 235, 1.2], ['steam', 795, 195, 1]]},
    ],
  },
  hedda: {
    at: [['빗소리만 한참', 1], ['대답은 천천히', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 640, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [780, 360, 200, 270], neck: [780, 644]}], fx: 4, glow: [[130, 480, 430, 0.5, [1, 0.6, 0.22], 'fire']], drift: [['dust', 50, 320, 320, '#ffcf9a']]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 640, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [690, 440, 260, 290], neck: [900, 560]}], fx: 4, glow: [[145, 440, 460, 0.5, [1, 0.6, 0.22], 'fire']], drift: [['dust', 60, 340, 320, '#ffcf9a']]},
    ],
  },
  nanda: {
    at: [['바람에 분홍색', 1], ['타세요! 집까지', 2]],
    pics: [
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 580, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [785, 270, 190, 220], neck: [785, 501]}], fx: 1, wind: 8, drift: [['stars']]},
      {size: [1600, 912], cols: 1, moods: [0], closed: [0], chest: 640, waist: 912, faces: [{box: [-99, -99, 1], eyes: [0, 0, 1, 0], head: [630, 270, 210, 230], neck: [600, 500]}], fx: 1, wind: 8, drift: [['stars']]},
    ],
  },
};
