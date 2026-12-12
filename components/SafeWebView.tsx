import { Linking } from 'react-native';
import { WebView, type WebViewProps } from 'react-native-webview';
import { decideNavigation, type WebSurface } from '../lib/webViewPolicy';

type Props = Omit<WebViewProps, 'source' | 'injectedJavaScript' | 'injectedJavaScriptBeforeContentLoaded'> & {
  uri: string;
  surface: WebSurface;
  /** Return false to cancel an allowlisted navigation, such as a thank-you page. */
  onAllowed?: (url: string) => boolean;
};

/**
 * Loads only an allowlisted https origin. Cookies stay in this WebView
 * (`sharedCookiesEnabled` is off) so checkout cookies are not written into
 * the app's shared cookie jar. No script is injected.
 */
export function SafeWebView({ uri, surface, onAllowed, ...rest }: Props) {
  if (decideNavigation(uri, { surface, isTopFrame: true }) !== 'allow') return null;
  return (
    <WebView
      {...rest}
      source={{ uri }}
      originWhitelist={['https://*']}
      sharedCookiesEnabled={false}
      thirdPartyCookiesEnabled={surface === 'checkout'}
      javaScriptEnabled
      domStorageEnabled
      setSupportMultipleWindows={false}
      javaScriptCanOpenWindowsAutomatically={false}
      onShouldStartLoadWithRequest={(request) => {
        const decision = decideNavigation(request.url, { surface, isTopFrame: request.isTopFrame });
        if (decision === 'external') {
          Linking.openURL(request.url).catch(() => {});
          return false;
        }
        if (decision !== 'allow') return false;
        if (onAllowed && onAllowed(request.url) === false) return false;
        return true;
      }}
      onOpenWindow={(event) => {
        const target = event.nativeEvent.targetUrl;
        if (target) Linking.openURL(target).catch(() => {});
      }}
    />
  );
}
