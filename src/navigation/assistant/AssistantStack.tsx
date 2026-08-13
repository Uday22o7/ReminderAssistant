import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { VoiceAssistantScreen } from './VoiceAssistantScreen';

const Stack = createNativeStackNavigator();

export const AssistantStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: 'transparent' } }}>
      <Stack.Screen name="VoiceAssistant" component={VoiceAssistantScreen} />
    </Stack.Navigator>
  );
};
