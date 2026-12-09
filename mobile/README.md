# WeAreThe 네이티브 앱 (Expo)

Expo SDK 58 / Expo Router 기반입니다. 화면은 `src/app/`에 있습니다.

## 개발 서버

```bash
npm install
npx expo start
```

## 확인

```bash
npx tsc --noEmit
npx expo lint
```

백그라운드 GPS처럼 네이티브 모듈이 필요한 기능은 Expo Go로 테스트할 수 없습니다. 개발용 빌드(`npx eas-cli@latest build --profile development`)로 확인합니다.
