import { ExecutionMethod } from "appwrite";
import { appwriteConfig, functions } from "./appwrite";

interface sendPushMessageProps {
  title: string,
  body: string,
  scheduleAt?: string,
}

/**
 * Permet d'envoyer une notification à l'utilisateur actuellement connecté
 * @param title le titre de la notification
 * @param body le contenu de la notification
 * @param scheduleAt la data à laquelle elle sera envoyée
 * @returns
 */
export const sendPushMessage = async ( { title, body, scheduleAt }: sendPushMessageProps ) => {
  const execution = await functions.createExecution( {
    functionId: appwriteConfig.pushNotificationFunctionId,
    body: JSON.stringify( {
      title,
      body,
      scheduleAt
    } ),
    async: false,
    method: ExecutionMethod.POST,
    headers: { "content-type": "application/json" },
  } );

  if ( execution.status !== "completed" || execution.responseStatusCode >= 400 ) {
    throw new Error(
      execution.errors ||
        execution.responseBody ||
        "Push notification function failed"
    );
  }
};