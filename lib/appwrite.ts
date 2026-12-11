import {
  Account,
  Avatars,
  Client,
  Functions,
  Messaging,
  Push,
  Storage,
  TablesDB
} from "react-native-appwrite";
import "react-native-url-polyfill/auto";

export const appwriteConfig = {
  endpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT!,
  projectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID!,
  platform: "com.mael_rltt.calitrackts",
  databaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID!,
  bucketId: process.env.EXPO_PUBLIC_APPWRITE_BUCKET_ID!,
  userCollectionId: process.env.EXPO_PUBLIC_APPWRITE_USER_COLLECTION_ID!,
  goalCollectionId: process.env.EXPO_PUBLIC_APPWRITE_GOAL_COLLECTION_ID!,
  weekCollectionId:
		process.env.EXPO_PUBLIC_APPWRITE_WEEK_COLLECTION_ID!,
  trainingCollectionId:
		process.env.EXPO_PUBLIC_APPWRITE_TRAINING_COLLECTION_ID!,
  exerciseCollectionId:
		process.env.EXPO_PUBLIC_APPWRITE_EXERCISE_COLLECTION_ID!,
  seriesCollectionId: process.env.EXPO_PUBLIC_APPWRITE_SERIES_COLLECTION_ID!,
  sessionCollectionId: process.env.EXPO_PUBLIC_APPWRITE_SESSION_COLLECTION_ID!,
  performanceCollectionId: process.env.EXPO_PUBLIC_APPWRITE_PERFORMANCE_COLLECTION_ID!,
  deleteAccountFunctionId: process.env.EXPO_PUBLIC_APPWRITE_DELETE_ACCOUNT_FUNCTION_ID!,
  pushNotificationFunctionId: process.env.EXPO_PUBLIC_APPWRITE_PUSH_NOTIFICATION_FUNCTION_ID!,
  pushProviderId: process.env.EXPO_PUBLIC_APPWRITE_PUSH_PROVIDER_ID!,
  newsTopicId: process.env.EXPO_PUBLIC_NEWS_TOPIC_ID!,
};

export const client = new Client();

client
  .setEndpoint( appwriteConfig.endpoint )
  .setProject( appwriteConfig.projectId )
  .setPlatform( appwriteConfig.platform );

export const account = new Account( client );
export const tablesDB = new TablesDB( client );
export const avatars = new Avatars( client );
export const storage = new Storage( client );
export const functions = new Functions( client );

export const push = new Push( client );
export const messaging = new Messaging( client );