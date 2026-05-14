import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { useForm, Controller } from 'react-hook-form';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../services/supabase';
import { useRouter } from 'expo-router';
import { Dish } from '../types/types';
import { WebView } from 'react-native-webview';
import Entypo from '@expo/vector-icons/Entypo';

export default function AddDishScreen() {
  const { control, handleSubmit, reset, formState: { errors } } = useForm();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{lat: number, lng: number} | null>(null);
  const webviewRef = useRef<WebView>(null);
  const router = useRouter();

  const scale = useSharedValue(1);
  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => { scale.value = withSpring(0.95); };
  const onPressOut = () => { scale.value = withSpring(1); };

  const pickImage = async (useCamera: boolean) => {
    let result;
    if (useCamera) {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return Alert.alert('Error', 'Se requiere permiso de cámara');
      result = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    } else {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return Alert.alert('Error', 'Se requiere permiso de galería');
      result = await ImagePicker.launchImageLibraryAsync({ quality: 0.5 });
    }

    if (!result.canceled) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  // Función para obtener GPS real y mover el pin en el mapa
  const getCurrentGPS = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return Alert.alert('Permiso denegado', 'Se requiere acceso a la ubicación');
      
      Alert.alert('Buscando...', 'Obteniendo tu ubicación exacta');
      const location = await Location.getCurrentPositionAsync({});
      const newLoc = { lat: location.coords.latitude, lng: location.coords.longitude };
      setSelectedLocation(newLoc);

      // Le decimos al mapa web que mueva el marcador
      const script = `
        marker.setLatLng([${newLoc.lat}, ${newLoc.lng}]);
        map.setView([${newLoc.lat}, ${newLoc.lng}], 16);
        true;
      `;
      //inyectar codigo javascript en el mapa web y que el marcador de Leaflet se mueva a ese punto
      webviewRef.current?.injectJavaScript(script);
    } catch (error) {
      Alert.alert('Error', 'No se pudo obtener la ubicación');
    }
  };

  const onSubmit = async (data: any) => {
    if (!photoUri) {
      return Alert.alert('Falta imagen', 'Por favor toma una foto o elige una de la galería.');
    }
    if (!selectedLocation) {
      return Alert.alert('Falta ubicación', 'Por favor usa tu ubicación actual o selecciona un punto en el mapa.');
    }

    setLoading(true);
    try {
      const geocode = await Location.reverseGeocodeAsync({
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lng,
      });

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No hay sesión activa');

      const newDish: Dish = {
        id: Date.now().toString(),
        user_id: user.id,
        name: data.name,
        photo_uri: photoUri,
        latitude: selectedLocation.lat,
        longitude: selectedLocation.lng,
        city: geocode[0]?.city || 'Desconocida',
        country: geocode[0]?.country || 'Desconocido',
        created_at: new Date().toISOString(),
      };

      const storageKey = `dishes_${user.id}`;
      const existingDishesStr = await AsyncStorage.getItem(storageKey);
      const existingDishes = existingDishesStr ? JSON.parse(existingDishesStr) : [];
      
      const updatedDishes = [newDish, ...existingDishes];
      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedDishes));

      reset();
      setPhotoUri(null);
      setSelectedLocation(null);
      Alert.alert('¡Éxito!', 'Plato registrado correctamente.');
      router.back(); 

    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  // Mapa embebido con interacciones para clics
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
        // Centro inicial del mapa
        const map = L.map('map').setView([-0.2106, -78.4891], 15);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap'
        }).addTo(map);
        
        let marker = L.marker([-0.2106, -78.4891]).addTo(map);

        // Si el usuario toca el mapa, movemos el marcador y avisamos a React Native
        map.on('click', function(e) {
          const lat = e.latlng.lat;
          const lng = e.latlng.lng;
          marker.setLatLng([lat, lng]);
          window.ReactNativeWebView.postMessage(JSON.stringify({ lat: lat, lng: lng }));
        });
      </script>
    </body>
    </html>
  `;

  return (
    <ScrollView className="flex-1 bg-white p-6" nestedScrollEnabled={true}>
      <Text className="text-3xl font-bold text-[#006491] mb-6 text-center mt-6">Registrar Plato</Text>

      <Controller
        control={control}
        name="name"
        rules={{ required: 'El nombre del plato es obligatorio', minLength: { value: 2, message: 'Mínimo 2 caracteres' } }}
        render={({ field: { onChange, value } }) => (
          <TextInput
            placeholder="¿Qué estás comiendo?"
            className="border border-gray-300 p-4 rounded-xl mb-2 text-lg bg-gray-50"
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.name && <Text className="text-[#E31837] mb-4">{errors.name.message as string}</Text>}

      <View className="flex-row justify-between mb-4 mt-2">
        <TouchableOpacity onPress={() => pickImage(true)} className="flex-1 bg-[#006491] p-4 rounded-xl mr-2">
          <Text className="text-white text-center font-bold">Usar Cámara</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => pickImage(false)} className="flex-1 bg-[#006491] p-4 rounded-xl ml-2">
          <Text className="text-white text-center font-bold">Galería</Text>
        </TouchableOpacity>
      </View>

      {photoUri && (
        <Image 
          source={{ uri: photoUri }} 
          style={{ width: '100%', height: 200, borderRadius: 12, marginBottom: 16 }}
          contentFit="cover" 
          transition={500}
        />
      )}

      {/* SECCIÓN DE UBICACIÓN MANUAL / GPS */}
      <View className="mb-6 bg-gray-100 p-4 rounded-xl">
        <Text className="font-bold text-[#006491] mb-2 text-lg">Ubicación del Plato</Text>
        
        <TouchableOpacity onPress={getCurrentGPS} className="bg-[#10b981] py-3 rounded-xl mb-4">
          <Text className="text-white text-center font-bold"><Entypo name="location" size={24} color="black" /> Obtener mi ubicación actual</Text>
        </TouchableOpacity>

        <Text className="text-gray-600 mb-2 text-center">O selecciona un punto en el mapa:</Text>
        
        <View style={{ height: 250, borderRadius: 12, overflow: 'hidden' }}>
          <WebView
            ref={webviewRef}
            originWhitelist={['*']}
            source={{ html: mapHtml }}
            onMessage={(event) => {
              try {
                const data = JSON.parse(event.nativeEvent.data);
                if (data.lat && data.lng) {
                  setSelectedLocation({ lat: data.lat, lng: data.lng });
                }
              } catch (e) {}
            }}
          />
        </View>

        {selectedLocation && (
          <Text className="text-center text-xs text-gray-500 mt-2">
            Coordenadas listas para guardar.
          </Text>
        )}
      </View>

      <Animated.View style={animatedButtonStyle}>
        <TouchableOpacity 
          className="bg-[#E31837] py-4 rounded-xl flex-row justify-center items-center mb-10"
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          onPress={handleSubmit(onSubmit)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-white text-center font-bold text-lg">REGISTRAR PLATO</Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );
}