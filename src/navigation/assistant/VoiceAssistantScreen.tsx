import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, Pressable, TouchableOpacity, StatusBar, AppState, BackHandler, PermissionsAndroid, Text } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Mic, MicOff, Edit2 } from 'lucide-react-native';
import Animated, { 
  runOnJS,
  useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing, withSpring, withDelay
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpeechRecognizer } from '../../modules/SpeechRecognizer';

const VoiceVisualizer = ({ isRecording }: { isRecording: boolean }) => {
  const bars = [0, 1, 2, 3, 4, 5, 6]; // 7 bars for the wave

  return (
    <View style={styles.waveContainer}>
      {bars.map((i) => {
        const scaleY = useSharedValue(1);
        
        useEffect(() => {
          if (isRecording) {
            scaleY.value = withDelay(
              i * 150, // stagger the animation
              withRepeat(
                withTiming(2.5, { duration: 400, easing: Easing.inOut(Easing.ease) }),
                -1, true
              )
            );
          } else {
            scaleY.value = withSpring(1);
          }
        }, [isRecording, scaleY]);

        const animatedStyle = useAnimatedStyle(() => ({
          transform: [{ scaleY: scaleY.value }],
          opacity: isRecording ? 1 : 0.4,
        }));

        return <Animated.View key={i} style={[styles.bar, animatedStyle]} />;
      })}
    </View>
  );
};

export const VoiceAssistantScreen = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  
  // Start the card 500 pixels off-screen at the bottom
  const translateY = useSharedValue(500);

  // Setup Speech Recognizer Listeners
  useEffect(() => {
    const onStart = SpeechRecognizer.addListener('onSpeechStart', () => setIsRecording(true));
    const onEnd = SpeechRecognizer.addListener('onSpeechEnd', () => setIsRecording(false));
    const onError = SpeechRecognizer.addListener('onSpeechError', (e) => {
      console.log('Speech error:', e);
      setIsRecording(false);
    });
    const onPartial = SpeechRecognizer.addListener('onSpeechPartialResults', (e) => {
      console.log('Live Transcript:', e.text);
      setTranscript(e.text);
    });
    const onResults = SpeechRecognizer.addListener('onSpeechResults', (e) => {
      console.log('Final Transcript:', e.text);
      setTranscript(e.text);
      setIsRecording(false);
    });

    return () => {
      onStart.remove();
      onEnd.remove();
      onError.remove();
      onPartial.remove();
      onResults.remove();
      SpeechRecognizer.destroy();
    };
  }, []);

  const requestMicPermission = async () => {
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: 'Microphone Permission',
          message: 'Assistant needs access to your microphone to hear you.',
          buttonNeutral: 'Ask Me Later',
          buttonNegative: 'Cancel',
          buttonPositive: 'OK',
        },
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (err) {
      console.warn(err);
      return false;
    }
  };

  const toggleListening = async () => {
    if (isRecording) {
      SpeechRecognizer.stopListening();
      setIsRecording(false);
    } else {
      const hasPermission = await requestMicPermission();
      if (hasPermission) {
        setTranscript('');
        SpeechRecognizer.startListening();
      }
    }
  };

  const triggerAnimation = useCallback(() => {
    translateY.value = 500; // Reset to bottom
    // Reduce delay to 50ms so it appears almost instantly but still animates
    translateY.value = withDelay(50, withSpring(0, { damping: 30, stiffness: 160 }));
  }, [translateY]);

  const handleExit = useCallback(() => {
    if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      BackHandler.exitApp();
    }
  }, [navigation]);

  const dismiss = useCallback(() => {
    // Fast exit animation
    translateY.value = withTiming(500, { duration: 200 }, (finished) => {
      if (finished) {
        runOnJS(handleExit)();
      }
    });
  }, [handleExit, translateY]);

  // Intercept the physical Android back button/gesture to play the exit animation
  useEffect(() => {
    const onBackPress = () => {
      dismiss();
      return true; // Prevent default instant-exit
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [dismiss]);

  // Run animation when the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      triggerAnimation();
      return () => {
        translateY.value = 500; // hide when unfocused
      };
    }, [triggerAnimation, translateY])
  );

  // Run animation when the OS brings the app to the foreground (power button intent)
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'active') {
        triggerAnimation();
      } else if (nextAppState === 'background' || nextAppState === 'inactive') {
        translateY.value = 500; // hide when backgrounded
      }
    });

    return () => subscription.remove();
  }, [triggerAnimation, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }]
  }));

  return (
    <View style={styles.container}>
      <StatusBar translucent backgroundColor="transparent" barStyle="light-content" />
      {/* Tap outside to dismiss */}
      <Pressable style={StyleSheet.absoluteFill} onPress={dismiss} />
      
      {/* The Floating Assistant Card */}
      <Animated.View 
        style={[styles.panel, { marginBottom: Math.max(insets.bottom, 16) + 16 }, animatedStyle]}
      >
        {/* Transcript Display */}
        {transcript ? (
          <Text style={styles.transcriptText}>{transcript}</Text>
        ) : null}

        <View style={styles.rowContainer}>
          {/* Left: Microphone */}
          <View style={styles.leftSection}>
            <TouchableOpacity 
              style={[styles.iconButton, isRecording ? styles.micActive : null]}
              onPress={toggleListening}
            >
              {isRecording ? <MicOff color="#fff" size={20} /> : <Mic color="#5f6368" size={20} />}
            </TouchableOpacity>
          </View>

          {/* Center: Wave Animation */}
          <View style={styles.centerContainer}>
            <VoiceVisualizer isRecording={isRecording} />
          </View>

          {/* Right: Actions */}
          <View style={styles.rightSection}>
            <TouchableOpacity style={styles.iconButton}>
              <Edit2 color="#5f6368" size={20} />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end', 
    backgroundColor: 'transparent',
  },
  panel: {
    backgroundColor: '#ffffff',
    borderRadius: 24, // Card shape instead of extreme pill
    flexDirection: 'column', // Changed to column to stack transcript on top
    paddingHorizontal: 20,
    paddingVertical: 24, // Taller height
    marginHorizontal: 16, // Takes up more width
    // Soft, floating shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 16,
  },
  rowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  transcriptText: {
    fontSize: 18,
    color: '#202124',
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: '500',
  },
  leftSection: {
    alignItems: 'center',
  },
  rightSection: {
    alignItems: 'center',
  },
  iconButton: { 
    padding: 14, // Adjusted for smaller icons
    borderRadius: 24, 
    backgroundColor: '#f1f3f4',
  },
  micActive: { 
    backgroundColor: '#ea4335' 
  },
  centerContainer: { 
    flex: 1, 
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40, // Reserve height for the scaling bars
  },
  bar: {
    width: 5,
    height: 16,
    borderRadius: 3,
    backgroundColor: '#4285F4', 
  },
});
