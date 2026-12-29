export const shapes = {
  cloud: {
    thought: {
      swell: 8,
      dots: [
        { radius: 6.4, x: 44.4, y: 15, aspect: 1, delay: 0 },
        { radius: 10.5, x: 66.5, y: 5, aspect: 1, delay: 50 },
      ],
    },
    speech: { upper: -10, lower: 15 },
    cry: {},
  },
  wing: {
    thought: {
      swell: 9,
      height: -3,
      dots: [
        { radius: 6.4, x: 42.4, y: 15, aspect: 1, delay: 0 },
        { radius: 10.5, x: 65.5, y: 5, aspect: 1, delay: 50 },
      ],
    },
    speech: { height: -6 },
    cry: {},
  },
  milk: { thought: {}, speech: { upper: -10, lower: 15 }, cry: {} },
  heart: {
    thought: {
      height: -8,
      textX: 0,
      textY: 3,
      dots: [
        { radius: 6.4, x: 47.4, y: 15, aspect: 1, delay: 0 },
        { radius: 10.5, x: 70.5, y: 5, aspect: 1, delay: 50 },
      ],
    },
    speech: { height: -8, width: -12 },
    cry: {},
  },
  honey: { thought: { height: -6 }, speech: { height: -4 }, cry: {} },
  memo: { thought: {}, speech: {}, cry: {} },
  pant: { thought: { height: -6, swell: 9 }, speech: { upper: -10 }, cry: {} },
  dizzy: { thought: { height: -5 }, speech: { height: -3 }, cry: {} },
  pulse: { thought: { height: -3 }, speech: {}, cry: {} },
  splash: { thought: {}, speech: {}, cry: {} },
  avalanche: { thought: {}, speech: {}, cry: {} },
  breach: { thought: {}, speech: {}, cry: {} },
  overload: { thought: {}, speech: {}, cry: {} },
  rupture: { thought: {}, speech: {}, cry: {} },
  bleed: { thought: {}, speech: {}, cry: {} },
  nectar: { thought: {}, speech: {}, cry: {} },
  burst: { thought: {}, speech: {}, cry: {} },
  gasp: { thought: {}, speech: {}, cry: {} },
}
