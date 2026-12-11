import CustomButton from "@/components/ui/CustomButton";
import { STORAGE_KEYS } from "@/constants/storageKeys";
import { getBoolean } from "@/utils/local-storage";
import {
  clearRestTimerState,
  getRemainingSeconds,
  getRestTimerState,
  saveRestTimerState,
} from "@/utils/restTimer";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useAudioPlayer } from "expo-audio";
import * as Notifications from "expo-notifications";
import { useEffect, useRef, useState } from "react";
import { AppState, AppStateStatus, ScrollView, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

const SIZE = 256;
const STROKE_WIDTH = 8;
const RADIUS = ( SIZE - STROKE_WIDTH ) / 2;
const CIRCUMFERENCE = RADIUS * 2 * Math.PI;
const CENTER = SIZE / 2;

interface SessionRestProps {
  restTime: number; // en secondes
  onRestComplete: () => void;
  nextExercise: string;
}

const SessionRest = ( { restTime, onRestComplete, nextExercise }: SessionRestProps ) => {
  const [ timeRemaining, setTimeRemaining ] = useState( restTime );
  const [ isRunning, setIsRunning ] = useState( true );
  const [ tempTime, setTempTime ] = useState<number>( restTime );

  const audioSource = require( "@/assets/audios/rest-timer-1.mp3" );
  const player = useAudioPlayer( audioSource );

  const endTimeRef = useRef( Date.now() + restTime * 1000 );

  const notificationIdRef = useRef<string | null>( null );
  const isRunningRef = useRef( isRunning );
  isRunningRef.current = isRunning;

  const cancelNotification = async () => {
    if ( notificationIdRef.current ) {
      await Notifications.cancelScheduledNotificationAsync( notificationIdRef.current );
      notificationIdRef.current = null;
    }
  };

  const scheduleRestNotification = async ( seconds: number ) => {
    await cancelNotification();
    if ( seconds <= 0 ) return;

    notificationIdRef.current = await Notifications.scheduleNotificationAsync( {
      content: {
        title: "Le repos est terminé !",
        body: `C'est l'heure de retourner s'entraîner, c'est parti pour : ${nextExercise}.`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max( 1, Math.round( seconds ) ),
        channelId: "rest-timer",
      },
    } );
  };

  useEffect( () => {
    const endTime = Date.now() + restTime * 1000;

    endTimeRef.current = endTime;

    setTimeRemaining( restTime );
    setIsRunning( true );

    saveRestTimerState( endTime );
    scheduleRestNotification( restTime );

    return () => {
      clearRestTimerState();
      cancelNotification();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ restTime ] );

  useEffect( () => {
    if ( !isRunning ) return;

    const interval = setInterval( async () => {
      const remaining = getRemainingSeconds( endTimeRef.current );

      setTimeRemaining( remaining );

      if ( remaining <= 0 ) {
        setIsRunning( false );
        await cancelNotification();

        const soundEnabled = await getBoolean( STORAGE_KEYS.REST_SOUND_ENABLED, false );
        if ( soundEnabled ) {
          player.play();
        }
      }
    }, 1000 );

    return () => clearInterval( interval );
  }, [ isRunning, player ] );

  useEffect( () => {
    const handleAppStateChange = async ( state: AppStateStatus ) => {
      if ( state !== "active" ) return;
      if ( !isRunningRef.current ) return;

      const stored = await getRestTimerState();
      const remaining = getRemainingSeconds( stored?.endTime ?? endTimeRef.current );
      setTimeRemaining( remaining );
      setIsRunning( remaining > 0 );

      if ( remaining <= 0 ) {
        await cancelNotification();
        clearRestTimerState();
      }
    };

    const sub = AppState.addEventListener( "change", handleAppStateChange );
    return () => sub.remove();
  }, [ nextExercise ] );

  const toggleTimer = () => {
    if ( !isRunning ) {
      const endTime = Date.now() + tempTime * 1000;
      endTimeRef.current = endTime;
      saveRestTimerState( endTime );
      scheduleRestNotification( tempTime );
    } else {
      setTempTime( getRemainingSeconds( endTimeRef.current ) );
      cancelNotification();
    }

    setIsRunning( !isRunning );
  };

  const skipRest = () => {
    setTimeRemaining( 0 );
    setIsRunning( false );
    cancelNotification();
    clearRestTimerState();
    onRestComplete();
  };

  const handleContinue = () => {
    cancelNotification();
    clearRestTimerState();
    onRestComplete();
  };

  const formatTime = ( seconds: number ) => {
    const mins = Math.floor( seconds / 60 );
    const secs = seconds % 60;
    return `${String( mins ).padStart( 2, "0" )}:${String( secs ).padStart( 2, "0" )}`;
  };

  const progress = ( restTime - timeRemaining ) / restTime;
  const strokeDashoffset = CIRCUMFERENCE - progress * CIRCUMFERENCE;

  const rotateTransform = `rotate(-90, ${CENTER}, ${CENTER})`;

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1 px-5">
        <View className="flex-row justify-center items-center gap-3 mt-2 mb-8">
          <Ionicons name="time-outline" size={ 40 } color="#FC7942" />
          <Text className="title text-center">Temps de repos</Text>
        </View>

        <View className="items-center justify-center">
          <View style={ { width: SIZE, height: SIZE } }>
            <Svg width={ SIZE } height={ SIZE }>
              <Circle
                cx={ CENTER }
                cy={ CENTER }
                r={ RADIUS }
                stroke="#132541"
                strokeWidth={ STROKE_WIDTH }
                strokeOpacity={ 0.1 }
                fill="none"
              />

              <Circle
                cx={ CENTER }
                cy={ CENTER }
                r={ RADIUS }
                stroke="#FC7942"
                strokeWidth={ STROKE_WIDTH }
                strokeDasharray={ CIRCUMFERENCE }
                strokeDashoffset={ strokeDashoffset }
                strokeLinecap="round"
                fill="none"
                transform={ rotateTransform }
              />
            </Svg>

            <View className="absolute inset-0 items-center justify-center">
              <Text className="text-6xl font-sbold text-primary">
                {formatTime( timeRemaining )}
              </Text>
              <Text className="text-primary-100 font-sregular text-base mt-2">
                {timeRemaining === 0 ? "Repos terminé !" : "restantes"}
              </Text>
            </View>
          </View>
        </View>

        {nextExercise && (
          <View className="items-center mt-8">
            <Text className="label-text">Prochain exercice</Text>
            <Text className="text-lg-custom mt-1">{nextExercise}</Text>
          </View>
        )}
      </ScrollView>

      <View className="w-full gap-3 px-5 pb-5">
        {timeRemaining > 0 ? (
          <>
            <CustomButton
              title={ isRunning ? "Pause" : "Reprendre" }
              variant="secondary"
              onPress={ toggleTimer }
            />
            <CustomButton title="Passer le repos" onPress={ skipRest } />
          </>
        ) : (
          <CustomButton title="Continuer" onPress={ handleContinue } />
        )}
      </View>
    </View>
  );
};

export default SessionRest;