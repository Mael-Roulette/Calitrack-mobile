import { Text, View } from "react-native";
import CustomButton from "../ui/CustomButton";

interface UsageTrainingSectionProps {
  // Props pour la gestion de l'état de l'écran
  isKeepAwakeAvailable: boolean,
  isKeepAwakeActive: boolean,
  toggleKeepAwake: () => Promise<void>,

  // Props pour la gestion des notifications de l'entrainement
  isRestSoundActive: boolean,
  toggleRestSound: () => Promise<void>
}

export default function UsageTrainingSection ( {
  isKeepAwakeAvailable,
  isKeepAwakeActive,
  toggleKeepAwake,
  isRestSoundActive,
  toggleRestSound
}: UsageTrainingSectionProps ) {
  return (
    <View>
      <View>
        <Text className="title-2 mb-1">État de l&apos;écran : </Text>
        {!isKeepAwakeAvailable ? (
          <Text className="text-red-500 mb-2">
            Cette fonctionnalité n&apos;est pas prise en charge sur cet appareil.
          </Text>
        ) : (
          <>
            <Text className="indicator-text mb-2">
              Pendant vos entraînements, l&apos;écran restera allumé afin d&apos;éviter la mise en veille automatique.
            </Text>
            <CustomButton
              title={ isKeepAwakeActive ? "Actif" : "Non actif" }
              onPress={ toggleKeepAwake }
              variant={ isKeepAwakeActive ? "secondary" : "primary" }
            />
          </>
        )}

      </View>

      <View className="mt-8">
        <Text className="title-2 mb-1">Son de fin de repos : </Text>
        <Text className="indicator-text mb-2">
          Un signal sonore sera joué à la fin de chaque période de repos si cette option est activée.
        </Text>
        <CustomButton
          title={ isRestSoundActive ? "Actif" : "Non actif" }
          onPress={ toggleRestSound }
          variant={ isRestSoundActive ? "secondary" : "primary" }
        />
      </View>
    </View>
  );
}