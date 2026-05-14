import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { WebView } from 'react-native-webview';

// Función matemática (Haversine) para calcular la distancia en Km
const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371; // Radio de la Tierra en km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return (R * c).toFixed(2);
};

export default function DishMapScreen() {
  const { name, lat, lng } = useLocalSearchParams();
  const router = useRouter();
  
  const [userLoc, setUserLoc] = useState<{ latitude: number, longitude: number } | null>(null);
  const [distance, setDistance] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permiso denegado', 'No podemos mostrar la distancia sin acceso a tu ubicación.');
          setLoading(false);
          return;
        }

        const location = await Location.getCurrentPositionAsync({});
        setUserLoc(location.coords);

        // Calcular distancia
        const distKm = calculateDistance(
          location.coords.latitude,
          location.coords.longitude,
          Number(lat),
          Number(lng)
        );
        setDistance(distKm);
      } catch (error) {
        console.error("Error obteniendo ubicación:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <View className="flex-1 justify-center items-center bg-white">
        <ActivityIndicator size="large" color="#006491" />
        <Text className="mt-4 text-gray-500">Cargando mapa y ubicación...</Text>
      </View>
    );
  }

  // HTML que se inyectará en el WebView con Leaflet
  const mapHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
      <style>
        body { padding: 0; margin: 0; }
        html, body, #map { height: 100%; width: 100%; }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        // Usamos parseFloat y comillas para asegurar que no se rompa si el dato llega raro
        const dishLat = parseFloat('${lat}');
        const dishLng = parseFloat('${lng}');
        const userLat = ${userLoc ? userLoc.latitude : 'null'};
        const userLng = ${userLoc ? userLoc.longitude : 'null'};

        // Validar que tenemos las coordenadas del plato antes de iniciar el mapa
        if (!isNaN(dishLat) && !isNaN(dishLng)) {
          const map = L.map('map').setView([dishLat, dishLng], 14);
          
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap contributors'
          }).addTo(map);

          L.marker([dishLat, dishLng]).addTo(map)
            .bindPopup('<b>${name}</b><br>Ubicación del plato').openPopup();

          if (userLat !== null && userLng !== null) {
            L.marker([userLat, userLng]).addTo(map)
              .bindPopup('Tu ubicación actual');

            const latlngs = [
              [userLat, userLng],
              [dishLat, dishLng]
            ];
            
            const polyline = L.polyline(latlngs, {color: 'red', weight: 4}).addTo(map);
            map.fitBounds(polyline.getBounds(), { padding: [50, 50] });
          }
        } else {
          document.getElementById('map').innerHTML = '<h3 style="text-align:center; margin-top:20px; font-family:sans-serif;">Error: Coordenadas del plato no válidas</h3>';
        }
      </script>
    </body>
    </html>
  `;

  return (
    <View className="flex-1 bg-white">
      {/* Cabecera personalizada */}
      <View className="pt-14 pb-4 px-6 bg-[#006491] rounded-b-3xl z-10 shadow-md">
        <TouchableOpacity onPress={() => router.back()} className="mb-4">
          <Text className="text-white text-lg font-bold">← Volver</Text>
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-white mb-2">{name}</Text>
        
        {/* Renderizado de la distancia solicitada */}
        {distance && (
          <View className="bg-[#E31837] p-3 rounded-xl mt-2 flex-row justify-center items-center shadow-sm">
            <Text className="text-white font-bold text-lg">
              Estás a {distance} km de distancia
            </Text>
          </View>
        )}
      </View>

      {/* Mapa Leaflet */}
      <WebView
        originWhitelist={['*']}
        source={{ html: mapHtml }}
        style={{ flex: 1, marginTop: -20 }}
      />
    </View>
  );
}