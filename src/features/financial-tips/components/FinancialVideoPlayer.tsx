import { applicationId } from 'expo-application';
import { useEffect, useMemo, useRef } from 'react';
import { AppState, Platform, StyleSheet, View, useWindowDimensions } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import type { PlayerFailure } from '@/features/financial-tips/viewmodels/useFinancialTipsViewModel';

export function buildPlayerHtml(videoId: string, origin: string): string {
  return `<!doctype html>
<html><head><meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="referrer" content="strict-origin-when-cross-origin">
<style>html,body{margin:0;width:100%;height:100%;background:#000}#player{width:100%;height:100%}</style>
</head><body><div id="player"></div><script>
var player;
function send(type,value){window.ReactNativeWebView.postMessage(JSON.stringify({type:type,value:value}));}
window.onYouTubeIframeAPIReady=function(){
  try {
    player=new YT.Player('player',{
      width:'100%',height:'100%',videoId:${JSON.stringify(videoId)},
      playerVars:{autoplay:0,controls:1,playsinline:1,origin:${JSON.stringify(origin)}},
      events:{
        onReady:function(){send('ready');},
        onStateChange:function(event){send('state',event.data);},
        onError:function(event){send('error',event.data);}
      }
    });
  } catch(error){send('initialization');}
};
var script=document.createElement('script');
script.src='https://www.youtube.com/iframe_api';
script.onerror=function(){send('network');};
document.head.appendChild(script);
document.addEventListener('visibilitychange',function(){if(document.hidden&&player&&player.pauseVideo)player.pauseVideo();});
window.addEventListener('pagehide',function(){if(player&&player.destroy)player.destroy();});
</script></body></html>`;
}

interface FinancialVideoPlayerProps {
  videoId: string;
  requestKey: string;
  onReady: (key: string) => void;
  onStateChange: (key: string, state: number) => void;
  onError: (key: string, code: PlayerFailure) => void;
}

export default function FinancialVideoPlayer({ videoId, requestKey, onReady, onStateChange, onError }: FinancialVideoPlayerProps) {
  const webView = useRef<WebView<object>>(null);
  const { width } = useWindowDimensions();
  const origin = applicationId ? `https://${applicationId.toLowerCase()}` : null;
  const source = useMemo(() => origin ? { html: buildPlayerHtml(videoId, origin), baseUrl: origin } : undefined, [videoId, origin]);

  useEffect(() => {
    if (Platform.OS === 'web') onError(requestKey, 'unsupported');
    else if (!origin) onError(requestKey, 'identity');
    const listener = AppState.addEventListener('change', (state) => {
      if (state !== 'active') webView.current?.injectJavaScript('if(window.player&&player.pauseVideo)player.pauseVideo();true;');
    });
    return () => listener.remove();
  }, [origin, requestKey, onError]);

  function receiveMessage(event: WebViewMessageEvent) {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      if (!message || typeof message !== 'object') return;
      if (message.type === 'ready') onReady(requestKey);
      else if (message.type === 'state' && typeof message.value === 'number') onStateChange(requestKey, message.value);
      else if (message.type === 'error' && typeof message.value === 'number') onError(requestKey, message.value);
      else if (message.type === 'network' || message.type === 'initialization') onError(requestKey, message.type);
    } catch {}
  }

  if (!source || Platform.OS === 'web') return null;

  return (
    <View style={{ minWidth: 200, height: Math.max(200, (width - 48) * 9 / 16) }}>
      <WebView<object>
        ref={webView}
        source={source}
        originWhitelist={['*']}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        allowsFullscreenVideo
        allowsPictureInPictureMediaPlayback={false}
        mediaPlaybackRequiresUserAction
        scrollEnabled={false}
        onMessage={receiveMessage}
        onError={() => onError(requestKey, 'network')}
        onHttpError={() => onError(requestKey, 'network')}
        onContentProcessDidTerminate={() => onError(requestKey, 'initialization')}
        onRenderProcessGone={() => onError(requestKey, 'initialization')}
        style={styles.player}
      />
    </View>
  );
}

const styles = StyleSheet.create({ player: { flex: 1, backgroundColor: '#000000' } });
