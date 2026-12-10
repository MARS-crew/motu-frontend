const themeColors = require('./src/constants/themeColors.json');
const plugin = require('tailwindcss/plugin');

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      boxShadow: {
        'security-toast': '0px 6px 16px rgba(0, 0, 0, 0.16)',
        'floating-button': '0px 4px 10px rgba(0, 0, 0, 0.12)',
        'listing-metrics-panel': '0px 6px 8px rgba(0, 0, 0, 0.08)',
        'listing-panel': '0px 4px 6px rgba(0, 0, 0, 0.06)',
      },
      borderRadius: { 'auth-input': '12px', 'auth-notice': '10px' },
      fontSize: {
        topbar: '17px',
        'segment-tab': ['12px', { lineHeight: '18px' }],
      },
      // 폰에서 rem이 14px로 계산되어도 디자인 수치가 유지되도록 px로 등록합니다.
      spacing: {
        'header-logo': '30px',
        'segment-tab': '34px',
        'segment-inset': '4px',
      },
      // 공통 색상·폰트는 여기에 등록합니다.
      colors: themeColors,
      fontFamily: {
        pretendard: ['Pretendard-Regular'],
        'pretendard-medium': ['Pretendard-Medium'],
        'pretendard-semibold': ['Pretendard-SemiBold'],
        'pretendard-bold': ['Pretendard-Bold'],
      },
    },
  },
  plugins: [
    plugin(({ addUtilities }) => {
      addUtilities({
        '.text-no-font-padding': { '-rn-include-font-padding': 'false' },
        '.text-vertical-center': { '-rn-text-align-vertical': 'center' },
        '.text-vertical-top': { '-rn-text-align-vertical': 'top' },
      });
    }),
  ],
};
