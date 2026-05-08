/** @type {import('tailwindcss').Config} */
module.exports = {
  // Asegúrate de incluir las rutas a todos tus componentes y pantallas
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        // Puedes agregar los colores de tu marca aquí si lo deseas
        gastroBlue: '#006491',
        gastroRed: '#E31837',
      }
    },
  },
  plugins: [],
}