import { ExecutionMethod } from "appwrite";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { ID } from "react-native-appwrite";
import { account, appwriteConfig, functions, messaging, push } from "./appwrite";

const KEY = "push_registration";

export async function registerForPush () {
  if ( Platform.OS === "android" ) {
    await Notifications.setNotificationChannelAsync( "rest-timer", {
      name: "Rest timer",
      importance: Notifications.AndroidImportance.HIGH,
    } );
  }

  const { status } = await Notifications.requestPermissionsAsync();
  if ( status !== "granted" ) return;

  const { data: token } = await Notifications.getDevicePushTokenAsync();

  const saved = await SecureStore.getItemAsync( KEY );
  const prev = saved ? JSON.parse( saved ) : null;

  if ( prev?.token === token ) return;

  push.subscribe( () => {}, {
    notifyInForeground: true
  } );

  let targetId: string;
  if ( prev?.targetId ) {
    const t = await account.updatePushTarget( {
      targetId: prev.targetId,
      identifier: token,
    } );
    targetId = t.$id;
  } else {
    const t = await account.createPushTarget( {
      targetId: ID.unique(),
      identifier: token,
      providerId: appwriteConfig.pushProviderId,
    } );
    targetId = t.$id;

    await messaging.createSubscriber( {
      topicId: appwriteConfig.newsTopicId,
      subscriberId: ID.unique(),
      targetId,
    } );
  }

  await SecureStore.setItemAsync( KEY, JSON.stringify( { token, targetId } ) );
}

export async function unregisterPush () {
  try {
    push.close();

    const saved = await SecureStore.getItemAsync( KEY );
    const targetId = saved ? JSON.parse( saved ).targetId : null;

    if ( targetId ) {
      await account.deletePushTarget( { targetId } );
    }
  } catch ( e ) {
    console.warn( "Push cleanup failed", e );
  } finally {
    await SecureStore.deleteItemAsync( KEY );
  }
}

interface sendPushMessageProps {
  title: string,
  body: string,
  scheduledAt?: string,
}

/**
 * Permet d'envoyer une notification à l'utilisateur actuellement connecté
 * @param title le titre de la notification
 * @param body le contenu de la notification
 * @param scheduledAt la data à laquelle elle sera envoyée
 * @returns
 */
export const sendPushMessage = async ( { title, body, scheduledAt }: sendPushMessageProps ) => {
  await functions.createExecution( {
    functionId: appwriteConfig.pushNotificationFunctionId,
    body: JSON.stringify( { title, body, scheduledAt } ),
    async: true,
    method: ExecutionMethod.POST,
    headers: { "content-type": "application/json" },
  } );
};