import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

const { SpeechRecognizerModule } = NativeModules;

let eventEmitter: NativeEventEmitter | null = null;

if (Platform.OS === 'android' && SpeechRecognizerModule) {
  eventEmitter = new NativeEventEmitter(SpeechRecognizerModule);
}

export const SpeechRecognizer = {
  startListening: () => {
    if (Platform.OS === 'android') {
      SpeechRecognizerModule.startListening();
    }
  },
  stopListening: () => {
    if (Platform.OS === 'android') {
      SpeechRecognizerModule.stopListening();
    }
  },
  destroy: () => {
    if (Platform.OS === 'android') {
      SpeechRecognizerModule.destroy();
    }
  },
  addListener: (eventName: string, callback: (event: any) => void) => {
    if (eventEmitter) {
      return eventEmitter.addListener(eventName, callback);
    }
    return { remove: () => {} };
  }
};
