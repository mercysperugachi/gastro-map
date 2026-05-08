import React from 'react';
import { View, Text, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { supabase } from '../services/supabase';
import { useRouter } from 'expo-router';

export default function RegisterScreen() {
  const { control, handleSubmit, watch, formState: { errors } } = useForm();
  const router = useRouter();
  const password = watch('password');

  const onRegister = async (data: any) => {

    const { error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
    });

    if (error) {
      console.log("Error de Supabase:", error.message);
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Éxito', 'Usuario creado correctamente.');
      router.replace('/login');
    }
  };

  // Agrega esta nueva función para cachar errores del formulario
  const onValidationFail = (errores: any) => {
    console.log("El formulario bloqueó el envío por estos errores:", errores);
  };

  return (
    <View className="flex-1 justify-center p-6 bg-white">
      <Text className="text-3xl font-bold text-[#006491] mb-8 text-center">Crear Cuenta</Text>
      
      <Controller
        control={control}
        name="email"
        rules={{ required: 'El email es obligatorio', pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Email inválido' } }}
        render={({ field: { onChange, value } }) => (
          <TextInput
            placeholder="Correo electrónico"
            className="border-b border-gray-300 py-3 mb-4 text-lg"
            onChangeText={onChange}
            value={value}
            autoCapitalize="none"
          />
        )}
      />
      {errors.email && <Text className="text-red-500 mb-2">{errors.email.message as string}</Text>}

      <Controller
        control={control}
        name="password"
        rules={{ required: 'La contraseña es obligatoria', minLength: { value: 6, message: 'Mínimo 6 caracteres' } }}
        render={({ field: { onChange, value } }) => (
          <TextInput
            placeholder="Contraseña"
            className="border-b border-gray-300 py-3 mb-4 text-lg"
            secureTextEntry
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.password && <Text className="text-red-500 mb-2">{errors.password.message as string}</Text>}

      <Controller
        control={control}
        name="confirmPassword"
        rules={{
          required: 'Debe confirmar la contraseña',
          validate: (value) => value === password || 'Las contraseñas no coinciden'
        }}
        render={({ field: { onChange, value } }) => (
          <TextInput
            placeholder="Confirmar Contraseña"
            className="border-b border-gray-300 py-3 mb-4 text-lg"
            secureTextEntry
            onChangeText={onChange}
            value={value}
          />
        )}
      />
      {errors.confirmPassword && <Text className="text-red-500 mb-4">{errors.confirmPassword.message as string}</Text>}

      <TouchableOpacity 
        className="bg-[#E31837] py-4 rounded-xl"
        onPress={handleSubmit(onRegister, onValidationFail)} 
      >
        <Text className="text-white text-center font-bold text-lg">REGISTRARSE</Text>
      </TouchableOpacity>
      
      <TouchableOpacity onPress={() => router.push('/login')} className="mt-4">
        <Text className="text-center text-[#006491]">¿Ya tienes cuenta? Inicia sesión</Text>
      </TouchableOpacity>
    </View>
  );
}