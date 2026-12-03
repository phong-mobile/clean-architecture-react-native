import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { AuthRoute } from '../config/routes';
import type { AuthStackParamList } from '../config/types';
import { AuthPlaceholderScreen } from '../screens/PlaceholderScreens';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {/* Replace AuthPlaceholderScreen with your project Login / Register screens */}
      <Stack.Screen name={AuthRoute.Placeholder} component={AuthPlaceholderScreen} />
    </Stack.Navigator>
  );
}
