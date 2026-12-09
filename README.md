# WeAreThe App

실외 런닝(GPS), 크루 실시간 지도, 3D 캐릭터 관리, 실내 런닝(Unity) 연동용 QR 소환을 제공하는 런닝 앱입니다.

## 구성

| 폴더 | 내용 |
|---|---|
| `web/` | Google AI Studio에서 만든 기존 웹앱 (React + Vite + Firebase). 네이티브 앱으로 옮기는 동안 기능 참고용으로 둡니다. |
| `mobile/` | 네이티브 앱 (Expo / React Native). 앞으로 개발은 여기서 합니다. |

관련 저장소:
- [jaesutang/WeAreThe](https://github.com/jaesutang/WeAreThe): 실내 런닝 Unity 프로젝트
- [jaesutang/We-are-the-Asset](https://github.com/jaesutang/We-are-the-Asset): 캐릭터 3D 모델 (GLB)

## 웹앱 실행 (`web/`)

```bash
cd web
npm install
npm run dev
```
