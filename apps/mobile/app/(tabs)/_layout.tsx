import { Ionicons } from '@expo/vector-icons';
import { textos, tokens } from '@apatapo/shared';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { fuente } from '../../src/ui/fuentes';

type Icono = ComponentProps<typeof Ionicons>['name'];

/** Ícono relleno en la pestaña activa y de contorno en las demás. */
const icono =
  (nombre: Icono) =>
  ({ color, size, focused }: { color: unknown; size: number; focused: boolean }) => (
    <Ionicons
      name={focused ? nombre : (`${nombre}-outline` as Icono)}
      color={typeof color === 'string' ? color : undefined}
      size={size}
    />
  );

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.color.acento,
        tabBarStyle: { backgroundColor: tokens.color.tarjeta, borderTopColor: tokens.color.borde },
        tabBarInactiveTintColor: tokens.color.textoSecundario,
        tabBarLabelStyle: { fontSize: tokens.tipografia.pequena, fontFamily: fuente.semi },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: textos.inicio.tab, tabBarIcon: icono('footsteps') }}
      />
      <Tabs.Screen name="mapa" options={{ title: textos.mapa.tab, tabBarIcon: icono('map') }} />
      <Tabs.Screen
        name="desafios"
        options={{ title: textos.desafios.tab, tabBarIcon: icono('trophy') }}
      />
      <Tabs.Screen
        name="perfil"
        options={{ title: textos.perfil.tab, tabBarIcon: icono('person') }}
      />
    </Tabs>
  );
}
