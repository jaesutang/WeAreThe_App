import Constants, { ExecutionEnvironment } from 'expo-constants';
import { GoogleAuthProvider, signInWithCredential, type UserCredential } from 'firebase/auth';

import { auth } from './firebase';

// OAuth client for the iOS app registered in Firebase
// (GoogleService-Info.plist → CLIENT_ID). Client IDs are public identifiers.
const IOS_CLIENT_ID =
  '182599228935-85au65r03o41gckmpphkpdlp1ukps9uk.apps.googleusercontent.com';

/**
 * Native Google Sign-In is not bundled in Expo Go; it needs a development
 * build. Use email sign-in while testing in Expo Go.
 */
export const isGoogleSignInAvailable =
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

let configured = false;

// Required lazily so that merely importing this file does not crash Expo Go,
// where the native module is missing.
function getGoogleSignin() {
  const mod: typeof import('@react-native-google-signin/google-signin') = require('@react-native-google-signin/google-signin');
  if (!configured) {
    mod.GoogleSignin.configure({ iosClientId: IOS_CLIENT_ID });
    configured = true;
  }
  return mod;
}

/** Returns null when the user cancels the Google dialog. */
export async function signInWithGoogle(): Promise<UserCredential | null> {
  if (!isGoogleSignInAvailable) {
    throw new Error('Google 로그인은 개발용 빌드에서만 사용할 수 있습니다.');
  }
  const { GoogleSignin, isSuccessResponse } = getGoogleSignin();
  await GoogleSignin.hasPlayServices();
  const response = await GoogleSignin.signIn();
  if (!isSuccessResponse(response)) return null;

  const { idToken } = response.data;
  if (!idToken) throw new Error('Google 로그인 토큰을 받지 못했습니다.');
  return signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
}

export async function signOutFromGoogle() {
  if (!isGoogleSignInAvailable) return;
  try {
    await getGoogleSignin().GoogleSignin.signOut();
  } catch {
    // Not signed in with Google; nothing to clear.
  }
}
