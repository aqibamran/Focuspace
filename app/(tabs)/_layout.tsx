// app/(tabs)/_layout.tsx — the floating pill tab bar (Home / Progress).
import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../src/theme/ThemeContext';
import { Icon, IconName } from '../../src/components/Icon';
import { Text, Pressable } from 'react-native';

function TabButton({
  label,
  icon,
  focused,
  onPress,
}: {
  label: string;
  icon: IconName;
  focused: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 7,
        paddingVertical: 11,
        borderRadius: 999,
        backgroundColor: focused ? t.colors.primaryTint : 'transparent',
      }}
    >
      <Icon name={icon} size={22} color={focused ? t.colors.primary : t.colors.inkFaint} />
      <Text style={{ fontFamily: t.type.bodySemiBold, fontSize: 13, color: focused ? t.colors.primary : t.colors.inkFaint }}>
        {label}
      </Text>
    </Pressable>
  );
}

export default function TabsLayout() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      tabBar={({ state, navigation }) => {
        const tabs: { name: string; label: string; icon: IconName }[] = [
          { name: 'index', label: 'Home', icon: 'home' },
          { name: 'progress', label: 'Progress', icon: 'chart' },
        ];
        return (
          <View
            style={{
              position: 'absolute',
              left: 18,
              right: 18,
              bottom: insets.bottom > 0 ? insets.bottom : 16,
              flexDirection: 'row',
              gap: 6,
              padding: 7,
              backgroundColor: t.colors.surface,
              borderWidth: 1,
              borderColor: t.colors.line,
              borderRadius: 999,
              shadowColor: '#000',
              shadowOpacity: 0.12,
              shadowRadius: 18,
              shadowOffset: { width: 0, height: 6 },
              elevation: 8,
            }}
          >
            {tabs.map((tab, i) => (
              <TabButton
                key={tab.name}
                label={tab.label}
                icon={tab.icon}
                focused={state.index === i}
                onPress={() => navigation.navigate(tab.name as never)}
              />
            ))}
          </View>
        );
      }}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="progress" />
    </Tabs>
  );
}
