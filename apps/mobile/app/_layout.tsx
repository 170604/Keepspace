import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/context/AuthContext';
import { colors, typography } from '../src/theme/tokens';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: '#FFFDFB',
            },
            headerTintColor: colors.burgundy,
            headerTitleStyle: {
              fontWeight: typography.weights.extrabold,
              fontSize: typography.sizes.lg,
              color: colors.textPrimary,
            },
            headerShadowVisible: false,
            contentStyle: {
              backgroundColor: colors.background,
            },
          }}
        >
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="(auth)/login" options={{ title: 'Sign In', headerBackTitle: 'Back' }} />
          <Stack.Screen name="(auth)/register" options={{ title: 'Create Account', headerBackTitle: 'Back' }} />
          <Stack.Screen name="(auth)/forgot-password" options={{ title: 'Reset Password', headerBackTitle: 'Back' }} />
          <Stack.Screen name="(auth)/confirm-email" options={{ title: 'Verify Email', headerBackTitle: 'Back' }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="listing/[id]" options={{ title: 'Storage Space Details', headerBackTitle: 'Marketplace' }} />
          <Stack.Screen name="booking/[id]" options={{ title: 'Book Storage Space', headerBackTitle: 'Details' }} />
          <Stack.Screen name="booking/detail/[id]" options={{ title: 'Booking Details', headerBackTitle: 'Bookings' }} />
          <Stack.Screen name="host/onboarding" options={{ title: 'Host KYC Verification', headerBackTitle: 'Host Hub' }} />
          <Stack.Screen name="host/create-listing" options={{ title: 'List a Storage Space', headerBackTitle: 'Host Hub' }} />
          <Stack.Screen name="inventory/[bookingId]" options={{ title: 'Storage Inventory', headerBackTitle: 'Back' }} />
          <Stack.Screen name="handover/[bookingId]" options={{ title: 'Physical Handover', headerBackTitle: 'Back' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
