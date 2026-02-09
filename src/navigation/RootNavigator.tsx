import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from './types';

import LoaderScreen from '../screens/LoaderScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import HomeScreen from '../screens/HomeScreen';

import DailyArcadeScreen from '../screens/DailyArcadeScreen';

import AboutAppScreen from '../screens/AboutAppScreen';
import FishermanSlangScreen from '../screens/FishermanSlangScreen';
import FishMarketScreen from '../screens/FishMarketScreen';
import ThoughtsScreen from '../screens/ThoughtsScreen';

import FishStoryScreen from '../screens/FishStoryScreen';
import FishAdviceScreen from '../screens/FishAdviceScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      <Stack.Screen name="Loader" component={LoaderScreen} />
      <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />

      <Stack.Screen
        name="DailyArcade"
        component={DailyArcadeScreen}
        options={{
          gestureEnabled: false,
          fullScreenGestureEnabled: false,
        }}
      />

      <Stack.Screen name="FishermanSlang" component={FishermanSlangScreen} />
      <Stack.Screen name="FishMarket" component={FishMarketScreen} />

      <Stack.Screen
        name="Story"
        component={FishStoryScreen}
        options={{ gestureEnabled: false, fullScreenGestureEnabled: false }}
      />
      <Stack.Screen
        name="Advice"
        component={FishAdviceScreen}
        options={{ gestureEnabled: false, fullScreenGestureEnabled: false }}
      />

      <Stack.Screen name="Thoughts" component={ThoughtsScreen} />
      <Stack.Screen name="AboutApp" component={AboutAppScreen} />
    </Stack.Navigator>
  );
}
