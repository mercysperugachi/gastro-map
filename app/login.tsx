import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { supabase } from '../services/supabase';
import { useRouter } from 'expo-router';

export default function LoginScreen() {
  const { control, handleSubmit, formState: { errors } } = useForm();
  const router = useRouter();

  const onLogin = async (data: any) => {
    const { error } = await supabase.auth.signInWithPassword({
      email: data.email,
      password: data.password,
    });

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      router.replace('/home');
    }
  };

  return (
    <View className="flex-1 justify-center p-6 bg-white">
      <Text className="text-4xl font-bold text-[#006491] mb-2 text-center">Gastro Map</Text>
      <Text className="text-gray-500 mb-10 text-center">Inicia sesión para continuar</Text>
      
      <Controller
        control={control}
        name="email"
        rules={{ required: 'El email es obligatorio', pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Email inválido' } }}
        render={({ field: { onChange, value } }) => (
          <TextInput
            placeholder="Correo electrónico"
            className="bg-gray-100 p-4 rounded-xl mb-2 text-lg"
            onChangeText={onChange}
            value={value}
            autoCapitalize="none"
          />
        )}
      />
      {errors.email && <Text className="text-[#E31837] mb-4">{errors.email.message as string}</Text>}

      <Controller
        control={control}
        name="password"
        rules={{ required: 'La contraseña es obligatoria', minLength: { value: 6, message: 'Mínimo 6 caracteres' } }}
        render={({ field: { onChange, value } }) => (
          <TextInput
            placeholder="Contraseña"
            className="bg-gray-100 p-4 rounded-xl mb-6 text-lg"
            secureTextEntry
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.password && <Text className="text-[#E31837] mb-6">{errors.password.message as string}</Text>}

      <TouchableOpacity 
        className="bg-[#006491] py-4 rounded-xl shadow-md"
        onPress={handleSubmit(onLogin)}
      >
        <Text className="text-white text-center font-bold text-lg">INICIAR SESIÓN</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => router.push('/register')} className="mt-6">
        <Text className="text-center text-gray-600">
          ¿No tienes cuenta? <Text className="text-[#E31837] font-bold">Regístrate aquí</Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}