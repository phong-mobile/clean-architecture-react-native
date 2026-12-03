import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import React from 'react';
import { MainRoute } from '../config/routes';
import type { MainTabParamList } from '../config/types';
import { MainPlaceholderScreen } from '../screens/PlaceholderScreens';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainNavigator() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      {/* Replace MainPlaceholderScreen with your project main tabs */}
      <Tab.Screen name={MainRoute.Placeholder} component={MainPlaceholderScreen} />
    </Tab.Navigator>
  );
}
