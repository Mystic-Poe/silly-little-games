import React from 'react';
import {StatusBar} from 'react-native';
import {NavigationContainer, DefaultTheme} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {GestureHandlerRootView} from 'react-native-gesture-handler';

import HomeGrid from './screens/HomeGrid';
import NoteDetail from './screens/NoteDetail';
import Canvas from './screens/Canvas';
import QuickCapture from './screens/QuickCapture';
import {palette} from './theme';

export type RootStackParamList = {
  Home: undefined;
  Detail: {noteId: string};
  Canvas: undefined;
  Capture: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: palette.bgTop,
    card: palette.bgBottom,
    text: palette.text,
    border: 'transparent',
    primary: palette.accents[4]!,
  },
};

export default function App() {
  return (
    <GestureHandlerRootView style={{flex: 1}}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor={palette.bgTop} />
        <NavigationContainer theme={navTheme}>
          <Stack.Navigator
            screenOptions={{
              headerStyle: {backgroundColor: palette.bgTop},
              headerTintColor: palette.text,
              contentStyle: {backgroundColor: palette.bgTop},
            }}>
            <Stack.Screen
              name="Home"
              component={HomeGrid}
              options={{title: 'notes'}}
            />
            <Stack.Screen
              name="Detail"
              component={NoteDetail}
              options={{title: ''}}
            />
            <Stack.Screen
              name="Canvas"
              component={Canvas}
              options={{title: 'spark'}}
            />
            <Stack.Screen
              name="Capture"
              component={QuickCapture}
              options={{presentation: 'modal', title: 'capture'}}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
