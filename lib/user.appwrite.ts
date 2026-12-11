import { resetAllStores } from "@/store/index.store";
import { CreateUserParams, SignInParams, User } from "@/types";
import { ID, Query } from "react-native-appwrite";
import {
  account,
  appwriteConfig,
  avatars,
  functions,
  push,
  tablesDB
} from "./appwrite";
import { deleteFile, getFileIdFromUrl } from "./bucket.appwrite";
import { unregisterPush } from "./notification.appwrite";

/**
 * Permet de créer un nouvel utilisateur
 * @param param0 - email, password, name
 * @returns {Promise<User>} - Document de l'utilisateur créé
 * @throws {Error} - Si l'utilisateur n'a pas pu être créé
 */
export const createUser = async ( {
  email,
  password,
  name,
}: CreateUserParams ): Promise<User> => {
  try {
    const newAccount = await account.create( { userId: ID.unique(), email, password, name } );
    if ( !newAccount ) throw Error( "Erreur lors de la création du compte." );

    await signIn( { email, password } );

    const avatarUrl = avatars.getInitialsURL( name );

    const newUser = await tablesDB.createRow<User>( {
      databaseId: appwriteConfig.databaseId,
      tableId: appwriteConfig.userCollectionId,
      rowId: ID.unique(),
      data: { email, name, accountId: newAccount.$id, avatar: avatarUrl, roles: [ "user" ] } as any,
    } );

    return newUser;
  } catch ( e ) {
    throw new Error( e as string );
  }
};

/**
 * Permet de se connecter avec un email et un mot de passe
 * @param param0 - email, password
 * @returns {Promise<void>} - Si la connexion a réussi
 * @throws {Error} - Si la connexion a échoué
 */
export const signIn = async ( { email, password }: SignInParams ): Promise<void> => {
  try {
    await account.createEmailPasswordSession( { email, password } );
  } catch ( e ) {
    throw new Error( e as string );
  }
};

/**
 * Permet de récupérer l'utilisateur actuellement connecté
 * @returns {Promise<User>} - L'utilisateur actuellement connecté
 * @throws {Error} - Si l'utilisateur n'a pas pu être récupéré
 */
export const getCurrentUser = async (): Promise<User> => {
  try {
    const currentAccount = await account.get();
    if ( !currentAccount ) throw Error;

    const currentUser = await tablesDB.listRows<User>( {
      databaseId: appwriteConfig.databaseId,
      tableId: appwriteConfig.userCollectionId,
      queries: [ Query.equal( "accountId", currentAccount.$id ) ]
    } );

    return currentUser.rows[ 0 ];
  } catch ( e ) {
    throw new Error( e as string );
  }
};

export const updateUser = async (
  data: Partial<User>,
  password?: string
): Promise<User> => {
  try {
    const currentUser = await getCurrentUser();

    if ( data.email ) {
      const usersWithEmail = await tablesDB.listRows( {
        databaseId: appwriteConfig.databaseId,
        tableId: appwriteConfig.userCollectionId,
        queries: [ Query.equal( "email", data.email ) ],
      } );
      const emailUsedByOther = usersWithEmail.rows.some(
        ( user: any ) => user.$id !== currentUser.$id
      );
      if ( emailUsedByOther ) {
        throw new Error( "Cet email est déjà utilisé par un autre utilisateur." );
      }
    }

    if ( data.name ) {
      await account.updateName( { name: data.name } );
    }

    if ( data.email && password ) {
      await account.updateEmail( { email: data.email, password } );
    }

    // Si on change l'avatar, on supprime l'ancien fichier du bucket
    if ( data.avatar && currentUser.avatar ) {
      const oldFileId = getFileIdFromUrl( currentUser.avatar );
      if ( oldFileId ) {
        await deleteFile( oldFileId );
      }
    }

    const updatedUser = await tablesDB.updateRow<User>( {
      databaseId: appwriteConfig.databaseId,
      tableId: appwriteConfig.userCollectionId,
      rowId: currentUser.$id,
      data,
    } );

    return updatedUser;
  } catch ( e ) {
    throw new Error( e as string );
  }
};

/**
 * Permet à l'utilisateur de supprimer définitivement son compte
 * @returns {Promise<void>} - Si la suppression a réussi
 * @throws {Error} - Si la suppression a échoué
 */
export const deleteAccount = async (): Promise<void> => {
  try {
    const currentUser = await getCurrentUser();

    const execution = await functions.createExecution( {
      functionId: appwriteConfig.deleteAccountFunctionId,
      body: JSON.stringify( { userId: currentUser.$id } ),
      async: false
    } );

    if ( execution.status !== "completed" ) {
      throw new Error( ( execution as any ).stderr || "Delete function failed" );
    }

    push.close();

    await tablesDB.deleteRow( {
      databaseId: appwriteConfig.databaseId,
      tableId: appwriteConfig.userCollectionId,
      rowId: currentUser.$id
    } );
  } catch ( e ) {
    throw new Error( ( e as string ) || "Failed to delete account" );
  }
};

/**
 * Permet de se déconnecter de la session actuelle
 * @returns {Promise<void>} - Si la déconnexion a réussi
 * @throws {Error} - Si la déconnexion a échoué
 */
export const logout = async (): Promise<void> => {
  try {
    unregisterPush();
    await account.deleteSession( { sessionId: "current" } );
    resetAllStores();
  } catch ( e ) {
    throw new Error( ( e as string ) || "Failed to logout" );
  }
};
