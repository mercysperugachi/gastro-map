import React from 'react';
import { View, Text,TouchableOpacity,Alert } from 'react-native';
import { Image } from 'expo-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useSharedValue, useAnimatedStyle, withSpring, runOnJS, FadeInDown, FadeOutLeft } from 'react-native-reanimated';
import { Dish } from '../types/types';
import { useRouter } from 'expo-router';
import Entypo from '@expo/vector-icons/Entypo';

export default function DishCard({ dish, onDelete }: { dish: Dish, onDelete: (id: string) => void }) {
  const translateX = useSharedValue(0);

  // Lógica del Swipe con Gesture Handler
  const pan = Gesture.Pan()
    .activeOffsetX([-10, 10]) // Evita que el swipe interfiera con el scroll vertical
    .onChange((event) => {
      // Solo permitimos deslizar hacia la izquierda
      if (event.translationX < 0) {
        translateX.value = event.translationX;
      }
    })
    .onEnd((event) => {
      // Si deslizó suficiente, eliminamos el plato
      if (event.translationX < -100) {
        translateX.value = withSpring(-500); // Lo sacamos volando de la pantalla
        runOnJS(onDelete)(dish.id);
      } else {
        translateX.value = withSpring(0); // Si no, regresa a su lugar
      }
    });

  const rStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }]
  }));

  // iniciar enrutador
  const router = useRouter();

  return (
    // Animaciones de entrada y salida 
    <Animated.View entering={FadeInDown} exiting={FadeOutLeft} className="mb-4 relative">
      
      {/* Fondo rojo que se ve al deslizar */}
      <View className="absolute right-0 top-0 bottom-0 bg-[#E31837] justify-center px-6 rounded-xl w-full">
        <Text className="text-white font-bold text-right">Eliminar</Text>
      </View>

      <GestureDetector gesture={pan}>
        <Animated.View style={rStyle} className="bg-white p-4 rounded-xl shadow border border-gray-200">
          <Text className="font-bold text-xl text-[#006491] mb-2">{dish.name}</Text>
          {dish.photo_uri && (
            <Image 
              source={{ uri: dish.photo_uri }} 
              style={{ width: '100%', height: 160, borderRadius: 8, marginBottom: 8 }}
              contentFit="cover"
              transition={300}
            />
          )}
          <Text className="text-gray-500 font-bold"><Entypo name="location" size={24} color="red" /> {dish.city}, {dish.country}</Text>
          <TouchableOpacity 
            className="bg-[#006491] py-3 mt-4 rounded-xl flex-row justify-center items-center"
            onPress={() => {
            // 1. Validamos que el plato realmente tenga coordenadas guardadas
              if (dish.latitude !== null && dish.longitude !== null) {
            // 2. Usamos "as any" al final para satisfacer el tipado estricto de Expo Router
               router.push(`/dish-map?name=${encodeURIComponent(dish.name)}&lat=${dish.latitude}&lng=${dish.longitude}` as any);
              } else {
                Alert.alert("Ubicación no disponible", "Este plato no tiene coordenadas registradas.");
            }
            }}
          >
            <Text className="text-white text-center font-bold">Ver ubicación</Text>
          </TouchableOpacity>
        </Animated.View>
      </GestureDetector>
      
    </Animated.View>
  );
}