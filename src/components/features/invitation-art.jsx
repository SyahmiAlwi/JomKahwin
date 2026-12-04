// @ts-nocheck
/* Invitation designs — copied verbatim from the design artifact (INV_THEMES, fonts, InvMotif, InvOrn, InvCover). */
import React from "react";
import { SongketStrip } from "@/components/ui/songket-strip";

const INV_THEMES = {
  blush: {
    name: 'Blush',
    page: 'radial-gradient(ellipse at top, #F8E9E4 0%, #F3DED8 55%, #E4ECE1 100%)',
    pageColor: '#F3DED8',
    card: '#FDF5F2',
    cover: 'linear-gradient(180deg, #F8E9E4 0%, #FDF5F2 100%)',
    coverColor: '#F8E9E4',
    ink: '#4A3539',
    muted: '#7A6168',
    accent: '#9C4D63',
    soft: '#9DB59A',
    softFill: '#C3D3BE',
    label: '#6F8A6C',
    line: 'rgba(157,181,154,0.35)',
    band: '#9C4D63',
    bandInk: '#FDF5F2',
    bandSoft: '#F3DED8',
    bandLine: 'rgba(195,211,190,0.5)',
    rsvpBg: '#F8E9E4',
    field: '#FFFFFF',
    btn: '#9C4D63',
    btnInk: '#FDF5F2',
    border: 'rgba(157,181,154,0.5)',
    motif: 'arch',
    names: 'italic'
  },
  sage: {
    name: 'Taman Sage',
    page: 'radial-gradient(ellipse at top, #EEF3EB 0%, #E4ECE1 60%, #F3DED8 100%)',
    pageColor: '#E4ECE1',
    card: '#F7FAF5',
    cover: 'linear-gradient(180deg, #E6EEE3 0%, #F7FAF5 100%)',
    coverColor: '#E6EEE3',
    ink: '#33403A',
    muted: '#5F6E66',
    accent: '#566F53',
    soft: '#D4738A',
    softFill: '#F3DED8',
    label: '#A8566C',
    line: 'rgba(111,138,108,0.3)',
    band: '#6F8A6C',
    bandInk: '#F7FAF5',
    bandSoft: '#E6EEE3',
    bandLine: 'rgba(247,250,245,0.45)',
    rsvpBg: '#EEF3EB',
    field: '#FFFFFF',
    btn: '#566F53',
    btnInk: '#F7FAF5',
    border: 'rgba(111,138,108,0.4)',
    motif: 'leaves',
    names: 'italic'
  },
  songket: {
    name: 'Songket Malam',
    page: 'radial-gradient(ellipse at top, #4A2A38 0%, #2E1A24 70%, #22131B 100%)',
    pageColor: '#2E1A24',
    card: '#3A2230',
    cover: 'linear-gradient(180deg, #4A2A3B 0%, #3A2230 100%)',
    coverColor: '#4A2A3B',
    ink: '#F8E9E4',
    muted: '#D9C2C8',
    accent: '#F3C9D2',
    soft: '#C3D3BE',
    softFill: '#9DB59A',
    label: '#C3D3BE',
    line: 'rgba(195,211,190,0.25)',
    band: '#F3DED8',
    bandInk: '#3A2230',
    bandSoft: '#7A6168',
    bandLine: 'rgba(58,34,48,0.25)',
    rsvpBg: '#44283A',
    field: '#FDF5F2',
    btn: '#F3C9D2',
    btnInk: '#3A2230',
    border: 'rgba(195,211,190,0.35)',
    motif: 'songket',
    names: 'italic'
  },
  ivory: {
    name: 'Ivory Minimal',
    page: '#EDE7E3',
    pageColor: '#EDE7E3',
    card: '#FFFDFB',
    cover: '#FFFDFB',
    coverColor: '#FFFDFB',
    ink: '#2E1F24',
    muted: '#6B5E62',
    accent: '#2E1F24',
    soft: '#B4687D',
    softFill: '#F3DED8',
    label: '#9C4D63',
    line: 'rgba(46,31,36,0.12)',
    band: '#2E1F24',
    bandInk: '#FFFDFB',
    bandSoft: '#D9C2C8',
    bandLine: 'rgba(255,253,251,0.3)',
    rsvpBg: '#F7F2EF',
    field: '#FFFFFF',
    btn: '#2E1F24',
    btnInk: '#FFFDFB',
    border: 'rgba(46,31,36,0.15)',
    motif: 'minimal',
    names: 'caps'
  },
  mihrab: {
    name: 'Mihrab Zamrud',
    page: 'radial-gradient(ellipse at top, #2C5248 0%, #1C3530 70%, #142723 100%)',
    pageColor: '#1C3530',
    card: '#FBF7EF',
    cover: 'linear-gradient(180deg, #F6EFE2 0%, #FBF7EF 100%)',
    coverColor: '#F6EFE2',
    ink: '#1F332E',
    muted: '#5C6B66',
    accent: '#1F4A40',
    soft: '#B8955A',
    softFill: '#E6D3AE',
    label: '#9A7A43',
    line: 'rgba(184,149,90,0.35)',
    band: '#1F4A40',
    bandInk: '#FBF7EF',
    bandSoft: '#E6D3AE',
    bandLine: 'rgba(230,211,174,0.4)',
    rsvpBg: '#F3ECDD',
    field: '#FFFFFF',
    btn: '#1F4A40',
    btnInk: '#FBF7EF',
    border: 'rgba(184,149,90,0.45)',
    motif: 'mihrab',
    names: 'italic'
  },
  bunga: {
    name: 'Bunga Cat Air',
    page: 'radial-gradient(ellipse at top, #FBEDE8 0%, #F6E1DC 60%, #EEF0E6 100%)',
    pageColor: '#F6E1DC',
    card: '#FFFCFA',
    cover: 'linear-gradient(180deg, #FFF6F2 0%, #FFFCFA 100%)',
    coverColor: '#FFF6F2',
    ink: '#4B3A3C',
    muted: '#806C6E',
    accent: '#B0596E',
    soft: '#E39AA6',
    softFill: '#F6D3D3',
    label: '#8AA383',
    line: 'rgba(227,154,166,0.35)',
    band: '#C8798A',
    bandInk: '#FFFCFA',
    bandSoft: '#FBE3E3',
    bandLine: 'rgba(255,252,250,0.45)',
    rsvpBg: '#FFF1EE',
    field: '#FFFFFF',
    btn: '#B0596E',
    btnInk: '#FFFCFA',
    border: 'rgba(227,154,166,0.45)',
    motif: 'watercolor',
    names: 'italic'
  },
  terakota: {
    name: 'Terakota Boho',
    page: 'radial-gradient(ellipse at top, #F3E6D6 0%, #EBD7C2 65%, #E2C9B0 100%)',
    pageColor: '#EBD7C2',
    card: '#FBF5EC',
    cover: 'linear-gradient(180deg, #F4E6D3 0%, #FBF5EC 100%)',
    coverColor: '#F4E6D3',
    ink: '#4A2F25',
    muted: '#7D6153',
    accent: '#B0583A',
    soft: '#D69A6E',
    softFill: '#EBCDB0',
    label: '#7F8B5E',
    line: 'rgba(176,88,58,0.25)',
    band: '#B0583A',
    bandInk: '#FBF5EC',
    bandSoft: '#F4E6D3',
    bandLine: 'rgba(251,245,236,0.4)',
    rsvpBg: '#F5EADC',
    field: '#FFFFFF',
    btn: '#B0583A',
    btnInk: '#FBF5EC',
    border: 'rgba(176,88,58,0.3)',
    motif: 'boho',
    names: 'caps'
  },
  sampul: {
    name: 'Sampul Vintaj',
    page: 'radial-gradient(ellipse at top, #E9DFD0 0%, #DCCDB8 65%, #CFBDA4 100%)',
    pageColor: '#DCCDB8',
    card: '#FAF6EE',
    cover: 'linear-gradient(180deg, #EFE5D4 0%, #FAF6EE 100%)',
    coverColor: '#EFE5D4',
    ink: '#2A3247',
    muted: '#5D6273',
    accent: '#2F3B5C',
    soft: '#A63D40',
    softFill: '#E3D3BC',
    label: '#A63D40',
    line: 'rgba(47,59,92,0.2)',
    band: '#2F3B5C',
    bandInk: '#FAF6EE',
    bandSoft: '#E3D3BC',
    bandLine: 'rgba(250,246,238,0.35)',
    rsvpBg: '#F2EBDF',
    field: '#FFFFFF',
    btn: '#2F3B5C',
    btnInk: '#FAF6EE',
    border: 'rgba(47,59,92,0.25)',
    motif: 'envelope',
    names: 'italic'
  }
};
const INV_ORDER = ['blush', 'sage', 'songket', 'ivory', 'mihrab', 'bunga', 'terakota', 'sampul'];
const invTheme = k => INV_THEMES[k] || INV_THEMES.blush;
const NAME_FONTS = {
  asal: ['Bodoni Moda', "'Bodoni Moda', Georgia, serif"],
  cormorant: ['Cormorant Garamond', "'Cormorant Garamond', Georgia, serif"],
  playfair: ['Playfair Display', "'Playfair Display', Georgia, serif"],
  cinzel: ['Cinzel', "'Cinzel', Georgia, serif"],
  amiri: ['Amiri', "'Amiri', Georgia, serif"],
  vibes: ['Great Vibes', "'Great Vibes', cursive", 'script'],
  pinyon: ['Pinyon Script', "'Pinyon Script', cursive", 'script']
};
const BODY_FONTS = {
  asal: ['Jost', "'Jost', system-ui, sans-serif"],
  lora: ['Lora', "'Lora', Georgia, serif"],
  montserrat: ['Montserrat', "'Montserrat', system-ui, sans-serif"],
  quicksand: ['Quicksand', "'Quicksand', system-ui, sans-serif"]
};
const invFontStyle = (nf, bf) => {
  const n = NAME_FONTS[nf] || NAME_FONTS.asal,
    b = BODY_FONTS[bf] || BODY_FONTS.asal;
  return {
    '--serif': n[1],
    '--sans': b[1],
    fontFamily: b[1]
  };
};
const invFontClass = nf => (NAME_FONTS[nf] || [])[2] === 'script' ? 'inv-script' : '';
function InvMotif({
  th,
  top = true,
  compact
}) {
  if (th.motif === 'arch') return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 200 60",
    width: "100%",
    height: "60",
    preserveAspectRatio: "xMidYMin meet",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      top: 0,
      left: 0
    }
  }, /*#__PURE__*/React.createElement("path", {
    d: "M0 0h200v18c-30 0-40 22-100 22S30 18 0 18z",
    fill: th.accent,
    opacity: "0.92"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 18c30 0 40 22 100 22s70-22 100-22",
    fill: "none",
    stroke: th.softFill,
    strokeWidth: "1"
  }));
  if (th.motif === 'leaves') return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 400 90",
    width: "100%",
    height: "90",
    preserveAspectRatio: "xMidYMin slice",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      top: 0,
      left: 0
    }
  }, /*#__PURE__*/React.createElement("g", {
    fill: "none",
    stroke: th.accent,
    strokeWidth: "1.4",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M-10 70 C60 20 120 10 200 14 C280 10 340 20 410 70"
  })), [30, 70, 110, 150, 250, 290, 330, 370].map((x, i) => {
    const y = 14 + Math.abs(200 - x) * 0.22;
    const r = i < 4 ? -35 : 35;
    return /*#__PURE__*/React.createElement("g", {
      key: x,
      transform: `translate(${x} ${y}) rotate(${r})`
    }, /*#__PURE__*/React.createElement("path", {
      d: "M0 0 C6 -10 16 -12 22 -4 C14 0 6 2 0 0z",
      fill: th.softFill,
      stroke: th.accent,
      strokeWidth: "0.8"
    }), /*#__PURE__*/React.createElement("path", {
      d: "M0 0 C-6 10 -16 12 -22 4 C-14 0 -6 -2 0 0z",
      fill: th.coverColor,
      stroke: th.accent,
      strokeWidth: "0.8"
    }));
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "200",
    cy: "14",
    r: "5",
    fill: th.soft
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "188",
    cy: "18",
    r: "3",
    fill: th.softFill
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "212",
    cy: "18",
    r: "3",
    fill: th.softFill
  }));
  if (th.motif === 'songket') return /*#__PURE__*/React.createElement("div", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0
    }
  }, /*#__PURE__*/React.createElement(SongketStrip, {
    height: 18,
    color: th.softFill,
    accent: th.accent
  }), /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 200 40",
    width: "100%",
    height: "40",
    preserveAspectRatio: "xMidYMin meet",
    style: {
      display: 'block'
    }
  }, /*#__PURE__*/React.createElement("path", {
    d: "M70 0 L100 26 L130 0",
    fill: "none",
    stroke: th.soft,
    strokeWidth: "1"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M85 0 L100 13 L115 0",
    fill: th.softFill,
    opacity: "0.5"
  })));
  if (th.motif === 'mihrab') return /*#__PURE__*/React.createElement("div", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none'
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: 14,
      left: 14,
      right: 14,
      bottom: 14,
      border: `1.5px solid ${th.soft}`,
      borderRadius: '50% 50% 10px 10px / 120px 120px 10px 10px'
    }
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: 20,
      left: 20,
      right: 20,
      bottom: 20,
      border: `0.75px solid ${th.line}`,
      borderRadius: '50% 50% 8px 8px / 114px 114px 8px 8px'
    }
  }), /*#__PURE__*/React.createElement("svg", {
    width: "34",
    height: "34",
    viewBox: "-17 -17 34 34",
    style: {
      position: 'absolute',
      top: 2,
      left: '50%',
      marginLeft: -17
    }
  }, /*#__PURE__*/React.createElement("rect", {
    x: "-10",
    y: "-10",
    width: "20",
    height: "20",
    fill: th.coverColor,
    stroke: th.soft,
    strokeWidth: "1.2"
  }), /*#__PURE__*/React.createElement("rect", {
    x: "-10",
    y: "-10",
    width: "20",
    height: "20",
    fill: "none",
    stroke: th.soft,
    strokeWidth: "1.2",
    transform: "rotate(45)"
  }), /*#__PURE__*/React.createElement("circle", {
    r: "3.5",
    fill: th.accent
  })));
  if (th.motif === 'watercolor') return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 400 120",
    width: "100%",
    height: "120",
    preserveAspectRatio: "xMidYMin slice",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      top: 0,
      left: 0
    }
  }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("filter", {
    id: "wc-blur",
    x: "-30%",
    y: "-30%",
    width: "160%",
    height: "160%"
  }, /*#__PURE__*/React.createElement("feGaussianBlur", {
    stdDeviation: "9"
  }))), /*#__PURE__*/React.createElement("g", {
    filter: "url(#wc-blur)",
    opacity: "0.75"
  }, /*#__PURE__*/React.createElement("ellipse", {
    cx: "40",
    cy: "10",
    rx: "80",
    ry: "45",
    fill: "#F6C9CC"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "370",
    cy: "0",
    rx: "90",
    ry: "50",
    fill: "#F9D9C8"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "120",
    cy: "-10",
    rx: "60",
    ry: "35",
    fill: "#DCE6D2"
  }), /*#__PURE__*/React.createElement("ellipse", {
    cx: "300",
    cy: "30",
    rx: "50",
    ry: "26",
    fill: "#DCE6D2"
  })), [[46, 26, 1], [96, 14, 0.7], [338, 22, 1], [292, 10, 0.7]].map(([x, y, s], i) => /*#__PURE__*/React.createElement("g", {
    key: i,
    transform: `translate(${x} ${y}) scale(${s})`
  }, [0, 72, 144, 216, 288].map(r => /*#__PURE__*/React.createElement("ellipse", {
    key: r,
    rx: "7",
    ry: "13",
    cy: "-11",
    fill: i % 2 ? '#F2B8BE' : '#E7909E',
    opacity: "0.85",
    transform: `rotate(${r})`
  })), /*#__PURE__*/React.createElement("circle", {
    r: "4.5",
    fill: "#F5D6A0"
  }))), /*#__PURE__*/React.createElement("g", {
    fill: "none",
    stroke: "#8AA383",
    strokeWidth: "1.3",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M70 30 C90 46 110 50 136 46"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M330 34 C310 50 290 54 262 50"
  })), [[104, 46, -20], [124, 48, 10], [276, 50, 20], [296, 52, -10]].map(([x, y, r], i) => /*#__PURE__*/React.createElement("ellipse", {
    key: i,
    cx: x,
    cy: y,
    rx: "7",
    ry: "3",
    fill: "#A9BD9F",
    transform: `rotate(${r} ${x} ${y})`
  })));
  if (th.motif === 'boho') return /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 400 100",
    width: "100%",
    height: "100",
    preserveAspectRatio: "xMidYMin meet",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      top: 0,
      left: 0
    }
  }, /*#__PURE__*/React.createElement("g", {
    fill: "none",
    strokeWidth: "5",
    strokeLinecap: "round"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M168 64 a32 32 0 0 1 64 0",
    stroke: th.accent
  }), /*#__PURE__*/React.createElement("path", {
    d: "M156 64 a44 44 0 0 1 88 0",
    stroke: th.soft
  }), /*#__PURE__*/React.createElement("path", {
    d: "M144 64 a56 56 0 0 1 112 0",
    stroke: th.softFill
  })), /*#__PURE__*/React.createElement("circle", {
    cx: "200",
    cy: "64",
    r: "12",
    fill: th.soft,
    opacity: "0.6"
  }), /*#__PURE__*/React.createElement("g", {
    stroke: th.label,
    strokeWidth: "1",
    fill: "none",
    strokeLinecap: "round",
    opacity: "0.8"
  }, [0, 1, 2, 3, 4, 5, 6].map(i => /*#__PURE__*/React.createElement("path", {
    key: 'l' + i,
    d: `M${100 - i * 3} ${70 - i * 6} q${-10 - i} -6 ${-22 - i * 2} -2`
  })), /*#__PURE__*/React.createElement("path", {
    d: "M100 74 L82 30"
  }), [0, 1, 2, 3, 4, 5, 6].map(i => /*#__PURE__*/React.createElement("path", {
    key: 'r' + i,
    d: `M${300 + i * 3} ${70 - i * 6} q${10 + i} -6 ${22 + i * 2} -2`
  })), /*#__PURE__*/React.createElement("path", {
    d: "M300 74 L318 30"
  })));
  if (th.motif === 'envelope') return /*#__PURE__*/React.createElement("div", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      inset: 0,
      pointerEvents: 'none'
    }
  }, /*#__PURE__*/React.createElement("svg", {
    viewBox: "0 0 400 90",
    width: "100%",
    height: compact ? 44 : 70,
    preserveAspectRatio: "none",
    style: {
      position: 'absolute',
      top: 0,
      left: 0
    }
  }, /*#__PURE__*/React.createElement("path", {
    d: "M0 0 H400 V8 L200 84 L0 8 Z",
    fill: "#E3D3BC"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 8 L200 84 L400 8",
    fill: "none",
    stroke: th.line,
    strokeWidth: "1.5"
  })), /*#__PURE__*/React.createElement("svg", {
    width: compact ? 36 : 54,
    height: compact ? 36 : 54,
    viewBox: "-27 -27 54 54",
    style: {
      position: 'absolute',
      top: compact ? 22 : 40,
      left: '50%',
      marginLeft: compact ? -18 : -27
    }
  }, /*#__PURE__*/React.createElement("path", {
    d: "M0 -24 C8 -26 12 -20 18 -18 C24 -14 22 -8 25 -2 C27 6 22 10 20 16 C16 23 8 22 2 25 C-6 27 -10 22 -16 20 C-23 16 -22 8 -25 2 C-27 -6 -22 -10 -20 -16 C-16 -23 -8 -22 0 -24Z",
    fill: th.soft
  }), /*#__PURE__*/React.createElement("circle", {
    r: "15",
    fill: "none",
    stroke: "rgba(255,255,255,0.35)",
    strokeWidth: "1.2"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M0 -7 C3 -12 11 -9 8 -3 L0 6 L-8 -3 C-11 -9 -3 -12 0 -7Z",
    fill: "rgba(255,255,255,0.55)"
  })), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      top: 10,
      right: 10,
      width: 38,
      height: 46,
      border: `1.5px dashed ${th.accent}`,
      opacity: 0.35,
      borderRadius: 3
    }
  }));
  return /*#__PURE__*/React.createElement("div", {
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      top: 22,
      left: 26,
      right: 26,
      bottom: 22,
      border: `1px solid ${th.line}`,
      pointerEvents: 'none'
    }
  });
}
function InvOrn({
  th
}) {
  if (th.motif === 'minimal') return /*#__PURE__*/React.createElement("div", {
    style: {
      width: 40,
      height: 1,
      background: th.soft,
      margin: '0 auto'
    }
  });
  return /*#__PURE__*/React.createElement("svg", {
    width: "120",
    height: "16",
    viewBox: "0 0 120 16",
    "aria-hidden": "true",
    style: {
      display: 'block',
      margin: '0 auto'
    }
  }, /*#__PURE__*/React.createElement("g", {
    fill: "none",
    stroke: th.soft,
    strokeWidth: "1"
  }, /*#__PURE__*/React.createElement("path", {
    d: "M0 8h44M76 8h44"
  }), /*#__PURE__*/React.createElement("path", {
    d: "M48 8l6-6 6 6-6 6z",
    fill: th.softFill
  }), /*#__PURE__*/React.createElement("path", {
    d: "M60 8l6-6 6 6-6 6z"
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "44",
    cy: "8",
    r: "1.5",
    fill: th.soft
  }), /*#__PURE__*/React.createElement("circle", {
    cx: "76",
    cy: "8",
    r: "1.5",
    fill: th.soft
  })));
}
const invNameStyle = (th, size) => th.names === 'caps' ? {
  fontSize: size * 0.72,
  fontWeight: 500,
  letterSpacing: size * 0.06,
  textTransform: 'uppercase',
  color: th.accent,
  lineHeight: 1.05
} : {
  fontSize: size,
  fontStyle: 'italic',
  fontWeight: 500,
  color: th.accent,
  lineHeight: 1
};

// Small cover used by the design picker and the tab preview
function InvCover({
  th,
  bride,
  groom,
  dateText,
  venue,
  compact
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      background: th.cover,
      backgroundColor: th.coverColor,
      color: th.ink,
      textAlign: 'center',
      padding: th.motif === 'envelope' ? compact ? '64px 12px 22px' : '110px 20px 26px' : th.motif === 'mihrab' ? compact ? '56px 12px 22px' : '62px 20px 26px' : compact ? '46px 12px 22px' : '58px 20px 26px',
      overflow: 'hidden'
    }
  }, /*#__PURE__*/React.createElement(InvMotif, {
    th: th,
    compact: compact
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: compact ? 8.5 : 11,
      letterSpacing: 2.4,
      textTransform: 'uppercase',
      color: th.label,
      fontWeight: 600
    }
  }, "Walimatul Urus"), /*#__PURE__*/React.createElement("div", {
    className: "serif",
    style: {
      ...invNameStyle(th, compact ? 22 : 34),
      marginTop: compact ? 8 : 12
    }
  }, bride, " ", /*#__PURE__*/React.createElement("span", {
    style: {
      color: th.soft,
      fontStyle: 'normal'
    }
  }, "&"), " ", groom), dateText && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: compact ? 10.5 : 13,
      color: th.ink,
      marginTop: compact ? 8 : 10
    }
  }, dateText), venue && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: 12,
      color: th.muted,
      marginTop: 2
    }
  }, venue));
}


export { INV_THEMES, INV_ORDER, invTheme, NAME_FONTS, BODY_FONTS, invFontStyle, invFontClass, InvMotif, InvOrn, invNameStyle, InvCover };
