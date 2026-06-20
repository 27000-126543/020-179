/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        manga: {
          deep: '#2D1B69',
          deepLight: '#3D2B8F',
          neon: '#FF3D8A',
          neonDark: '#D42A6E',
          yellow: '#FFE66D',
          mint: '#4ECDC4',
          gray: '#6B5B95',
          paper: '#F5F0E8',
          ink: '#1A1236',
        }
      },
      fontFamily: {
        display: ['"ZCOOL KuaiLe"', '"ZCOOL QingKe HuangYou"', '"PingFang SC"', 'sans-serif'],
        body: ['"PingFang SC"', '"Microsoft YaHei"', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-hero': 'linear-gradient(135deg, #2D1B69 0%, #4A2E8C 50%, #FF3D8A 100%)',
        'gradient-card': 'linear-gradient(160deg, #3D2B8F 0%, #2D1B69 100%)',
        'gradient-neon': 'linear-gradient(135deg, #FF3D8A 0%, #FFE66D 100%)',
        'grain': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E\")",
      },
      boxShadow: {
        'neon': '0 0 20px rgba(255, 61, 138, 0.5), 0 0 40px rgba(255, 61, 138, 0.2)',
        'card-3d': '8px 8px 0 #1A1236, 12px 12px 30px rgba(0,0,0,0.3)',
        'sticker': '3px 3px 0 rgba(26,18,54,0.3), 6px 6px 15px rgba(0,0,0,0.15)',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shake: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        confetti: {
          '0%': { transform: 'translateY(-20px) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(100vh) rotate(720deg)', opacity: '0' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255, 61, 138, 0.4)' },
          '50%': { boxShadow: '0 0 40px rgba(255, 61, 138, 0.8)' },
        },
      },
      animation: {
        float: 'float 3s ease-in-out infinite',
        shake: 'shake 0.6s ease-in-out infinite',
        confetti: 'confetti 3s linear forwards',
        pulseGlow: 'pulseGlow 2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
