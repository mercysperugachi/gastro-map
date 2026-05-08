import React, { useState } from 'react';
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

export default function AddDishScreen() {
  const { control, handleSubmit, reset, formState: { errors } } = useForm();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Animación del botón (Reanimated)
  const scale = useSharedValue(1);
  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const onPressIn = () => { scale.value = withSpring(0.95); };
  const onPressOut = () => { scale.value = withSpring(1); };

  // --- FUNCIONES DE CÁMARA Y GALERÍA ---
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

  // --- FUNCIÓN PRINCIPAL DE REGISTRO ---
  const onSubmit = async (data: any) => {
    if (!photoUri) {
      return Alert.alert('Falta imagen', 'Por favor toma una foto o elige una de la galería.');
    }

    setLoading(true);
    try {
      // 1. Capturar GPS exacto al presionar (Rúbrica)
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('Permiso de ubicación denegado');
      
      const location = await Location.getCurrentPositionAsync({});
      const geocode = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      // 2. Obtener usuario actual para el namespace
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No hay sesión activa');

      // 3. Crear el objeto del plato
      const newDish: Dish = {
        id: Date.now().toString(),
        user_id: user.id,
        name: data.name,
        photo_uri: photoUri,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        city: geocode[0]?.city || 'Desconocida',
        country: geocode[0]?.country || 'Desconocido',
        created_at: new Date().toISOString(),
      };

      // 4. Guardar en AsyncStorage (Persistencia)
      const storageKey = `dishes_${user.id}`;
      const existingDishesStr = await AsyncStorage.getItem(storageKey);
      const existingDishes = existingDishesStr ? JSON.parse(existingDishesStr) : [];
      
      // Agregar al inicio de la lista (Rúbrica)
      const updatedDishes = [newDish, ...existingDishes];
      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedDishes));

      // 5. Limpiar formulario y salir
      reset();
      setPhotoUri(null);
      Alert.alert('¡Éxito!', 'Plato registrado con ubicación.');
      router.back(); // Volver al Home

    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView className="flex-1 bg-white p-6">
      <Text className="text-3xl font-bold text-[#006491] mb-6 text-center">Registrar Plato</Text>

      {/* Input de Nombre del plato */}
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

      {/* Botones de Foto (Azul Dominos) */}
      <View className="flex-row justify-between mb-6 mt-4">
        <TouchableOpacity onPress={() => pickImage(true)} className="flex-1 bg-[#006491] p-4 rounded-xl mr-2">
          <Text className="text-white text-center font-bold">Usar Cámara</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => pickImage(false)} className="flex-1 bg-[#006491] p-4 rounded-xl ml-2">
          <Text className="text-white text-center font-bold">Galería</Text>
        </TouchableOpacity>
      </View>

      {/* Preview de la foto */}
      {/* Preview de la foto con ESTILOS EN LÍNEA para asegurar que se vea */}
      {photoUri && (
        <Image 
          source={{ uri: photoUri }} 
          style={{ width: '100%', height: 256, borderRadius: 12, marginBottom: 24 }}
          contentFit="cover" 
          transition={500}
        />
      )}

      {/* Botón de Submit Animado (Rojo Dominos) */}
      <Animated.View style={animatedButtonStyle}>
        <TouchableOpacity 
          className="bg-[#E31837] py-4 rounded-xl flex-row justify-center items-center"
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          onPress={handleSubmit(onSubmit)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-white text-center font-bold text-lg">REGISTRAR (Capturar GPS)</Text>
          )}
        </TouchableOpacity>
      </Animated.View>
    </ScrollView>
  );
}