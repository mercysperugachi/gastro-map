import React from 'react';
import { View, Text, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { supabase } from '../services/supabase';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import DishCard from '../components/DishCard';
import { Dish } from '../types/types';
import AntDesign from '@expo/vector-icons/AntDesign';

export default function HomeScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();

  // IMPLEMENTACIÓN DE TANSTACK QUERY
  const { data: dishes, isLoading } = useQuery({
    queryKey: ['dishes'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [];
      const storageKey = `dishes_${user.id}`;
      const storedDishes = await AsyncStorage.getItem(storageKey);
      return storedDishes ? JSON.parse(storedDishes) : [];
    }
  });

  const handleDelete = async (id: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const storageKey = `dishes_${user.id}`;
      const updatedDishes = (dishes || []).filter((dish: any) => dish.id !== id);
      await AsyncStorage.setItem(storageKey, JSON.stringify(updatedDishes));
      // Le decimos a TanStack Query que recargue los datos
      queryClient.invalidateQueries({ queryKey: ['dishes'] });
    }
  };

  const onLogout = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <View className="flex-1 bg-gray-50 p-6">
      <Text className="text-3xl font-bold text-[#006491] mb-6 mt-10">Mis Platos</Text>

      <TouchableOpacity 
        className="bg-[#006491] py-4 rounded-xl mb-6"
        onPress={() => router.push('/add-dish')}
      >
        <Text className="text-white text-center font-bold text-lg"><AntDesign name="plus" size={24} color="red" /> NUEVO PLATO</Text>
      </TouchableOpacity>

      {/* Manejo automático del estado de carga gracias a TanStack */}
      {isLoading ? (
        <ActivityIndicator size="large" color="#006491" style={{ marginTop: 20 }} />
      ) : (
        <FlatList
          data={dishes}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <DishCard dish={item} onDelete={handleDelete} />}
          ListEmptyComponent={<Text className="text-center text-gray-400 mt-10">No tienes platos registrados.</Text>}
          showsVerticalScrollIndicator={false}
        />
      )}

      <TouchableOpacity className="mt-4 py-4" onPress={onLogout}>
        <Text className="text-[#E31837] text-center font-bold text-lg">Cerrar Sesión</Text>
      </TouchableOpacity>
    </View>
  );
}