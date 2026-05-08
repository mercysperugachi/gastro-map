1. Contexto y Objetivo del ProyectoDesarrollar una aplicación móvil llamada Gastro Map (o Food Spot) para una startup de tecnología gastronómica.  La aplicación permite a los usuarios registrar platos consumidos, asociándolos a su ubicación geográfica y persistiéndolos de forma segura por usuario.  2. Stack Tecnológico ObligatorioFramework: React Native + Expo   Lenguaje: TypeScript   Autenticación: Supabase Authentication   Almacenamiento: AsyncStorage (o Supabase) para los platos   Estilos: Uniwind   Animaciones: React Native Reanimated y React Native Gesture Handler   Formularios: React Hook Forms o TanStack Forms   Gestión de Estado (Extra): TanStack Query   3. Tipado Requerido (TypeScript)
Toda la lógica de platos debe basarse en esta estructura:  TypeScriptexport type Dish = {
  id: string;
  user_id: string;
  name: string;
  photo_uri: string | null;
  city: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};
4. Requerimientos Funcionales por MóduloMódulo 1: AutenticaciónCrear pantallas de Login (Email/Contraseña) y Registro (Email/Contraseña/Confirmar Contraseña).  Validar que las contraseñas coincidan antes del envío.  Implementar navegación condicional: Redirigir a "Home" al iniciar sesión y a "Login" al cerrar sesión.  La función de cerrar sesión debe limpiar la sesión de Supabase.  Módulo 2 y 3: Gestión y Registro de PlatosAl abrir Home, cargar los platos desde AsyncStorage/Supabase y mostrarlos en una lista, agregando los nuevos al inicio.  Formulario de registro: Permitir tomar foto con la cámara o seleccionar de la galería.  Capturar latitud, longitud, ciudad y país mediante el GPS del dispositivo exactamente al presionar "Registrar".  Validar que ningún campo esté vacío; limpiar el formulario exitosamente tras el registro usando React Hook Forms/TanStack Forms.  Almacenar usando el user_id de Supabase como clave para garantizar la privacidad de los datos.  