/**
 * RN entry point. Two registrations:
 *  - 'notes'        — the normal app (home grid, detail, canvas)
 *  - 'QuickCapture' — a separate component the native overlay bubble launches
 *                     so tapping the bubble opens the capture sheet directly.
 */
import 'react-native-gesture-handler';
import {AppRegistry} from 'react-native';
import App from './src/App';
import QuickCaptureRoot from './src/screens/QuickCaptureRoot';
import {name as appName} from './app.json';

AppRegistry.registerComponent(appName, () => App);
AppRegistry.registerComponent('QuickCapture', () => QuickCaptureRoot);
