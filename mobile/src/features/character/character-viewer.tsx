import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

/** Same model and viewer the web app uses (We-are-the-Asset repository). */
export const DEFAULT_CHARACTER_MODEL =
  'https://cdn.jsdelivr.net/gh/jaesutang/We-are-the-Asset@main/man_anim.glb';

const MODEL_VIEWER_SCRIPT =
  'https://ajax.googleapis.com/ajax/libs/model-viewer/3.4.0/model-viewer.min.js';

interface Props {
  src?: string;
  /** Let the user rotate and zoom the model. Turn off inside scroll views. */
  interactive?: boolean;
  /** Hex colour applied to the model's base colour. */
  tint?: string;
  style?: StyleProp<ViewStyle>;
}

const escapeAttr = (value: string) => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function html(src: string, interactive: boolean, tint?: string) {
  return `<!doctype html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<script type="module" src="${MODEL_VIEWER_SCRIPT}"></script>
<style>
  html, body { margin: 0; height: 100%; background: transparent; overflow: hidden; }
  model-viewer { width: 100%; height: 100%; background: transparent; --progress-bar-height: 0; }
</style>
</head>
<body>
<model-viewer
  src="${escapeAttr(src)}"
  alt="3D 캐릭터"
  auto-rotate
  autoplay
  ${interactive ? 'camera-controls disable-pan' : ''}
  environment-image="neutral"
  shadow-intensity="1"
  interaction-prompt="none"></model-viewer>
<script>
  var viewer = document.querySelector('model-viewer');
  var tint = ${tint ? JSON.stringify(tint) : 'null'};
  viewer.addEventListener('load', function () {
    if (tint) {
      var r = parseInt(tint.slice(1, 3), 16) / 255;
      var g = parseInt(tint.slice(3, 5), 16) / 255;
      var b = parseInt(tint.slice(5, 7), 16) / 255;
      viewer.model.materials.forEach(function (m) {
        m.pbrMetallicRoughness.setBaseColorFactor([r, g, b, 1]);
      });
    }
    window.ReactNativeWebView && window.ReactNativeWebView.postMessage('loaded');
  });
</script>
</body>
</html>`;
}

/**
 * 3D character rendered by Google's <model-viewer> in a WebView, matching the
 * web app's character viewer (auto-rotate, idle animation).
 */
export function CharacterViewer({ src = DEFAULT_CHARACTER_MODEL, interactive = false, tint, style }: Props) {
  const [loaded, setLoaded] = useState(false);

  return (
    <View style={[styles.container, style]}>
      <WebView
        originWhitelist={['*']}
        source={{ html: html(src, interactive, tint), baseUrl: 'https://localhost/' }}
        style={styles.webview}
        containerStyle={styles.webview}
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        pointerEvents={interactive ? 'auto' : 'none'}
        onMessage={(event) => {
          if (event.nativeEvent.data === 'loaded') setLoaded(true);
        }}
      />
      {!loaded && (
        <View style={styles.loading} pointerEvents="none">
          <ActivityIndicator color="#ff6600" />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: 'hidden' },
  webview: { flex: 1, backgroundColor: 'transparent' },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
