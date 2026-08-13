import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppStack } from './src/navigation/app/AppStack';
import { AssistantStack } from './src/navigation/assistant/AssistantStack';

function App() {
  // TODO: Replace with actual initial props from Kotlin indicating if launched via ACTION_ASSIST
  const [isAssistantLaunch, setIsAssistantLaunch] = useState(true); 

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        {isAssistantLaunch ? <AssistantStack /> : <AppStack />}
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;
