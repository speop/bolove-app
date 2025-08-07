import React from 'react';
import { Slot } from 'expo-router';
import { ApplicationProvider, Layout } from '@ui-kitten/components';
import * as eva from '@eva-design/eva';
import { SocketProvider } from '@/services/socketService';
import { ImageBackground, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {PushNotificationProvider} from "@/providers/pushNotification/pushNotificationProvider";
import logger from '@/lib/logger';
import {LocationProvider} from "@/providers/locationProvider/locationProvider";

export default function RootLayout() {
    const insets = useSafeAreaInsets();

    return (
        <ApplicationProvider {...eva} theme={eva.dark}>
            <LocationProvider>
                <SocketProvider>
                    <PushNotificationProvider>
                        <ImageBackground
                            source={require('@/assets/images/pozadi.png')}
                            style={[styles.background, { paddingTop: insets.top }]}
                            resizeMode="cover">
                            <Layout style={styles.container}>
                                <Slot />
                            </Layout>
                        </ImageBackground>
                    </PushNotificationProvider>
                </SocketProvider>
            </LocationProvider>
        </ApplicationProvider>
    );
}

const styles = StyleSheet.create({
    background: {
        flex: 1,
    },
    container: {
        flex: 1,
        backgroundColor: 'transparent',
    },
});
