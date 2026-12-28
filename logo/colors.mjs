// Color sets for the TS ribbon. Each part runs from its first color to its last.
//   bar: the T's top    fold: the dark turn at the corner    curve: the S    tail: the S's foot    stem: the T's leg
//   shade: the shadow side of [stem, bar, fold, curve, tail]    glow: the light around it when it is lit
// "blue" is the logo. Its cyan and amber are the ones Blue the dog is drawn with.
const cool = c => Array(5).fill(c);
export default {
  blue: { bar: '#9af3ff #37dcf5 #17a6f0', fold: '#a84300 #ff9a1f', curve: '#5fe8fb #37dcf5 #1296ea', tail: '#ff8a1f #ffc63b #ffe48a', stem: '#0b3f7a #1590d8 #37dcf5 #8df0ff', shade: ['#0a55b8', '#0a55b8', '#ff5a00', '#0a55b8', '#ff5a00'], glow: '#37dcf5' },
  pink: { bar: '#6ff3ff #13c9ff #4a6bff', fold: '#1c077b #621ec9', curve: '#ff6af2 #ff1dcf #c31df0', tail: '#8a2bff #3f8bff #5ff4ff', stem: '#1c077b #621ec9 #ff1dcf #ff86ec', shade: cool('#5a00a0'), glow: '#e04bff' },
  lime: { bar: '#d4ff4a #4dffa0 #13dcd8', fold: '#02384a #0a8f9c', curve: '#3dffc8 #13d5f0 #1294ff', tail: '#1294ff #2fe0e8 #b4ffc0', stem: '#02384a #0a9fb0 #2bf5a8 #d4ff4a', shade: cool('#007a8a'), glow: '#3dffb4' },
  ultraviolet: { bar: '#e2b8ff #a85cff #6a35ff', fold: '#1c0660 #4a1fd0', curve: '#d08dff #963dff #5a1ff0', tail: '#5a2bff #a070ff #eacfff', stem: '#1c0660 #5523dc #9d50ff #dcaeff', shade: cool('#3a0aa8'), glow: '#9a50ff' },
  sunset: { bar: '#ffc63b #ff9a4d #ff6a7a', fold: '#2a1170 #b06cf5', curve: '#f0509f #f8757a #ffc63b', tail: '#b06cf5 #d05ecb #f0509f', stem: '#2a1170 #5b2bd6 #b06cf5 #f0509f', shade: ['#1a0436', '#d6004f', '#1a0436', '#d6004f', '#1a0436'], glow: '#ff7a6a' },
  electric: { bar: '#6ff3ff #13c9ff #1a6dff', fold: '#06126b #1a3fe0', curve: '#4fe9ff #12a5ff #0f52f5', tail: '#1a5dff #23c4ff #9dfcff', stem: '#06126b #1650f0 #13c9ff #7df5ff', shade: cool('#0a1fb0'), glow: '#1fa8ff' },
  hotpink: { bar: '#ffa8f0 #ff3ad0 #ff1d8f', fold: '#4a0640 #b0108a', curve: '#ff6adc #ff1da8 #e00080', tail: '#e0007a #ff4aa0 #ffbfe0', stem: '#4a0640 #b8108a #ff2db4 #ff9ae0', shade: cool('#a0006a'), glow: '#ff3ab8' },
  green: { bar: '#f0ff5a #a4ff2e #2eec6a', fold: '#033d2a #0a9a55', curve: '#c4ff3a #45f268 #0cc46c', tail: '#0fbf6a #6dff4a #f0ff6a', stem: '#033d2a #0aa558 #5aff5a #e8ff5a', shade: cool('#008a3c'), glow: '#5aff5a' },
  violet: { bar: '#6ff3ff #13b9ff #4a5bff', fold: '#14066b #4a22d8', curve: '#8fa0ff #7a4bff #5a1ff0', tail: '#6a2bff #3f9bff #7df5ff', stem: '#14066b #4a22d8 #7a5bff #4fd8ff', shade: cool('#2a0ab0'), glow: '#6a7bff' },
  vividmotion: { bar: '#13c9ff #1294ff #3a4bff', fold: '#1c077b #621ec9', curve: '#ff3af3 #ff1dcf #d600a3', tail: '#e10064 #ff5a62 #fcc98f', stem: '#1c077b #8a1fd8 #f01fc0 #ff5f59', shade: ['#8a0070', '#0a0a8c', '#0a0a8c', '#5a0078', '#ff2e00'], glow: '#d23bff' },
};
